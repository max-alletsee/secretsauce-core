import json
from pathlib import Path
from unittest.mock import AsyncMock, patch
import pytest
from secretsauce.testing import make_kernel


MOCK_PLAN_OUTPUT = {
    "title": "3-Day Healthy Dinners",
    "suggestions": [
        {
            "recipe_id": "placeholder_rec_1",
            "recipe_title": "Tofu Stir-fry",
            "meal_type": "dinner",
            "suggested_date": None,  # unassigned pool
            "reasoning": "High protein, quick weeknight meal",
            "confidence": 0.95,
        },
        {
            "recipe_id": "placeholder_rec_2",
            "recipe_title": "Lentil Soup",
            "meal_type": "dinner",
            "suggested_date": None,  # unassigned pool
            "reasoning": "Nutritious and comforting",
            "confidence": 0.88,
        },
    ],
}


@pytest.mark.asyncio
async def test_meal_planner_discovery_and_schema(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        p = await k.plugins.get_plugin("core-meal-planner-ai")
        assert p is not None
        assert p["state"] == "active"
        assert p["name"] == "core-meal-planner-ai"
        assert "core-ai-provider" in p.get("requires", [])

        table = await k.db.fetch_one(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='plugin_core_meal_planner_plans'"
        )
        assert table is not None

        table_sug = await k.db.fetch_one(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='plugin_core_meal_planner_suggestions'"
        )
        assert table_sug is not None


@pytest.mark.asyncio
async def test_generate_meal_plan_candidate_pool_and_accept(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        ai_svc = k.services.get("core-ai-provider")
        assert ai_svc is not None

        # 1. Create a recipe
        rec_res = await k.client.post(
            "/api/recipes",
            json={
                "title": "Tofu Stir-fry",
                "language": "en",
                "ingredients": [{"name": "firm tofu", "quantity": 400, "unit": "g"}],
                "steps": [{"instruction": "Stir fry in wok"}],
            },
        )
        assert rec_res.status_code == 201
        rec = rec_res.json()

        mock_data = {
            "title": "3-Day Healthy Dinners",
            "suggestions": [
                {
                    "recipe_id": rec["id"],
                    "recipe_title": "Tofu Stir-fry",
                    "meal_type": "dinner",
                    "suggested_date": None,
                    "reasoning": "High protein, quick weeknight meal",
                    "confidence": 0.95,
                }
            ],
        }

        # 2. Call generate
        with patch.object(ai_svc, "complete", new_callable=AsyncMock) as mock_complete:
            mock_complete.return_value = mock_data

            res = await k.client.post(
                "/api/x/core-meal-planner-ai/generate",
                json={"days": 3, "prompt": "Vegetarian high-protein"},
            )
            assert res.status_code == 200, res.text
            data = res.json()
            assert data["title"] == "3-Day Healthy Dinners"
            assert len(data["suggestions"]) == 1
            sug = data["suggestions"][0]
            assert sug["status"] == "suggested"
            assert sug["suggested_date"] is None  # Unassigned candidate pool!
            sug_id = sug["id"]

        # 3. Accept suggestion with date
        acc_res = await k.client.post(
            f"/api/x/core-meal-planner-ai/suggestions/{sug_id}/accept",
            json={"date": "2026-09-21", "meal_type": "dinner"},
        )
        assert acc_res.status_code == 200, acc_res.text
        acc_data = acc_res.json()
        assert acc_data["status"] == "accepted"
        assert acc_data.get("timeline_entry_id") is not None

        # Verify entry exists in timeline with no AI note
        sched_entries = await k.timeline.list_entries(from_date="2026-09-21", to_date="2026-09-21")
        assert len(sched_entries) == 1
        assert sched_entries[0]["recipe_id"] == rec["id"]
        assert sched_entries[0]["note"] is None

        # 4. Dismiss another suggestion test
        # Create plan with 2nd suggestion
        with patch.object(ai_svc, "complete", new_callable=AsyncMock) as mock_complete:
            mock_complete.return_value = mock_data
            res2 = await k.client.post(
                "/api/x/core-meal-planner-ai/generate",
                json={"days": 1},
            )
            sug2_id = res2.json()["suggestions"][0]["id"]

        dis_res = await k.client.post(f"/api/x/core-meal-planner-ai/suggestions/{sug2_id}/dismiss")
        assert dis_res.status_code == 200
        assert dis_res.json()["status"] == "dismissed"

        # 5. Verify GET /plans and GET /plans/{plan_id}
        plans_res = await k.client.get("/api/x/core-meal-planner-ai/plans")
        assert plans_res.status_code == 200
        assert len(plans_res.json()) >= 1

        get_res = await k.client.get(f"/api/x/core-meal-planner-ai/plans/{data['id']}")
        assert get_res.status_code == 200
        assert len(get_res.json()["suggestions"]) == 1


async def _plan_with(k, suggestions):
    ai_svc = k.services.get("core-ai-provider")
    with patch.object(ai_svc, "complete", new_callable=AsyncMock) as mock_complete:
        mock_complete.return_value = {"title": "Plan", "suggestions": suggestions}
        res = await k.client.post("/api/x/core-meal-planner-ai/generate", json={"days": 1})
    assert res.status_code == 200, res.text
    return res.json()


@pytest.mark.asyncio
async def test_accept_is_atomic_and_only_once(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        rec = (await k.client.post("/api/recipes", json={"title": "Dal", "language": "en"})).json()
        plan = await _plan_with(
            k,
            [
                {"recipe_id": rec["id"], "recipe_title": "Dal"},
                {"recipe_id": "invented_en", "recipe_title": "Hallucinated"},
            ],
        )
        assert [s["recipe_id"] for s in plan["suggestions"]] == [rec["id"]]
        sug_id = plan["suggestions"][0]["id"]
        url = f"/api/x/core-meal-planner-ai/suggestions/{sug_id}/accept"

        # A failing schedule write leaves the suggestion untouched.
        bad = await k.client.post(url, json={"date": "2026-09-21", "meal_type": ""})
        assert bad.status_code == 422
        row = await k.db.fetch_one(
            "SELECT status FROM plugin_core_meal_planner_suggestions WHERE id = ?", (sug_id,)
        )
        assert row["status"] == "suggested"

        assert (await k.client.post(url, json={"date": "2026-09-21"})).status_code == 200
        again = await k.client.post(url, json={"date": "2026-09-22"})
        assert again.status_code == 409
        entries = await k.timeline.list_entries(from_date="2026-09-21", to_date="2026-09-22")
        assert len(entries) == 1


@pytest.mark.asyncio
async def test_meal_planner_generate_model_key_resolves_through_ai_provider(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        cfg_res = await k.client.get("/api/plugins/core-meal-planner-ai/config")
        assert cfg_res.status_code == 200
        assert cfg_res.json() == {
            "generate_model_key": "decision",
            "condense_model_key": "default",
        }

        rec = (await k.client.post("/api/recipes", json={"title": "Dal", "language": "en"})).json()
        assert (
            await k.client.put(
                "/api/x/core-ai-provider/settings",
                json={
                    "provider": "openai",
                    "openai_api_key": "sk-test",
                    "models": {"default": "gpt-4o-mini", "fast": "gpt-4o-nano"},
                },
            )
        ).status_code == 200
        assert (
            await k.client.put(
                "/api/plugins/core-meal-planner-ai/config",
                json={"generate_model_key": "fast"},
            )
        ).status_code == 200

        ai_svc = k.services.get("core-ai-provider")
        seen_models: list[str] = []

        async def fake_outbound(base_url, api_key, model, schema, prompt, images=None):
            seen_models.append(model)
            return json.dumps({
                "title": "Fast Plan",
                "suggestions": [{"recipe_id": rec["id"], "recipe_title": "Dal"}],
            }), 20, 10, None

        with patch.object(ai_svc, "_complete_openai_compatible", side_effect=fake_outbound):
            res = await k.client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})
            assert res.status_code == 200

        assert seen_models == ["gpt-4o-nano"]


@pytest.mark.asyncio
async def test_decision_cap_255_excludes_planned_and_recent_first_then_samples(tmp_path: Path):
    from datetime import date, timedelta
    import json
    from secretsauce.util import now_iso

    async with make_kernel(tmp_path, auto_setup=True) as k:
        ai_svc = k.services.get("core-ai-provider")
        await ai_svc.update_settings({
            "provider": "gemini",
            "gemini_api_key": "gm-test",
            "models": {"default": "gemini-3.8-flash", "decision": "gemini-decision-1"},
            "model_classes": {"default": "llm", "decision": "decision"},
        })

        # Seed 265 recipes directly in DB for speed
        now = now_iso()
        async with k.db.transaction() as tx:
            for i in range(265):
                gid = f"grp-{i:03d}"
                rid = f"{gid}_en"
                await tx.execute(
                    """
                    INSERT INTO recipes (id, group_id, language, revision, title, ingredients, steps, tags, created_at, updated_at, origin)
                    VALUES (?, ?, 'en', 1, ?, ?, ?, '[]', ?, ?, 'member')
                    """,
                    (
                        rid,
                        gid,
                        f"Recipe {i:03d}",
                        json.dumps([{"name": f"Ingredient {i}", "quantity": 100, "unit": "g"}]),
                        json.dumps([{"instruction": f"Cook recipe {i} gently."}]),
                        now,
                        now,
                    ),
                )

        # Exclude 3 recipes via future planned and 2 via cooked within last 10 days; keep 1 cooked 15 days ago eligible
        future_day = (date.today() + timedelta(days=2)).isoformat()
        recent_day = (date.today() - timedelta(days=5)).isoformat()
        old_day = (date.today() - timedelta(days=15)).isoformat()
        excluded_ids = {f"grp-{i:03d}_en" for i in range(5)}
        for i in range(3):
            await k.timeline.create_entry(
                {"date": future_day, "meal_type": "dinner", "recipe_id": f"grp-{i:03d}_en", "status": "planned"}
            )
        for i in range(3, 5):
            await k.timeline.create_entry(
                {"date": recent_day, "meal_type": "dinner", "recipe_id": f"grp-{i:03d}_en", "status": "cooked"}
            )
        await k.timeline.create_entry(
            {"date": old_day, "meal_type": "dinner", "recipe_id": "grp-005_en", "status": "cooked"}
        )

        captured_criteria: dict[str, str] = {}

        async def fake_decide_gemini(api_key, model, state, questions):
            captured_criteria.update(questions["meal_choice"]["criteria"])
            keys = list(captured_criteria.keys())
            probs = {k_id: round(1.0 / (idx + 2), 6) for idx, k_id in enumerate(keys)}
            return (
                {
                    "meal_choice": {
                        "type": "choice",
                        "choice": keys[0],
                        "probabilities": probs,
                        "confidence": probs[keys[0]],
                    }
                },
                500,
                0,
            )

        with patch.object(ai_svc, "_decide_gemini", side_effect=fake_decide_gemini):
            res = await k.client.post("/api/x/core-meal-planner-ai/generate", json={"days": 5})
            assert res.status_code == 200, res.text
            data = res.json()

        assert len(captured_criteria) == 255
        assert not (set(captured_criteria.keys()) & excluded_ids)
        assert len(data["suggestions"]) == 255
        # Deterministic fallback used immediately for uncached steps
        sample_view = next(iter(captured_criteria.values()))
        assert "Instructions: Cook recipe" in sample_view


@pytest.mark.asyncio
async def test_single_eligible_recipe_skips_decision_api_and_step_edit_recondenses(tmp_path: Path):
    from secretsauce.testing import drain_events

    async with make_kernel(tmp_path, auto_setup=True) as k:
        ai_svc = k.services.get("core-ai-provider")
        await ai_svc.update_settings({
            "provider": "gemini",
            "gemini_api_key": "gm-test",
            "models": {"default": "gemini-3.8-flash", "decision": "gemini-decision-1"},
            "model_classes": {"default": "llm", "decision": "decision"},
        })

        rec = (
            await k.client.post(
                "/api/recipes",
                json={
                    "title": "Solo Omelette",
                    "language": "en",
                    "steps": [{"instruction": "Whisk eggs and cook in butter."}],
                },
            )
        ).json()

        # Single eligible recipe bypasses decision model call
        with patch.object(ai_svc, "_decide_gemini", new_callable=AsyncMock) as mock_decide:
            res = await k.client.post("/api/x/core-meal-planner-ai/generate", json={"days": 3})
            assert res.status_code == 200, res.text
            data = res.json()
            assert data["mode"] == "decision"
            assert [s["recipe_id"] for s in data["suggestions"]] == [rec["id"]]
            assert mock_decide.await_count == 0

        # Non-step update does NOT enqueue a new condensation job; step update DOES
        await drain_events(k)
        jobs_before = await k.db.read_all(
            "SELECT * FROM jobs WHERE plugin_id = 'core-meal-planner-ai' AND job_type = 'condense-recipe-instructions'"
        )
        assert len(jobs_before) == 1

        # Edit title only (steps unchanged)
        upd1_res = await k.client.patch(
            f"/api/recipes/{rec['id']}",
            json={
                "revision": rec["revision"],
                "title": "Fluffy Solo Omelette",
                "steps": [{"instruction": "Whisk eggs and cook in butter."}],
            },
        )
        assert upd1_res.status_code == 200, upd1_res.text
        upd1 = upd1_res.json()
        await drain_events(k)
        jobs_after_title = await k.db.read_all(
            "SELECT * FROM jobs WHERE plugin_id = 'core-meal-planner-ai' AND job_type = 'condense-recipe-instructions'"
        )
        assert len(jobs_after_title) == 1

        # Edit steps -> enqueues new condensation job
        upd2_res = await k.client.patch(
            f"/api/recipes/{rec['id']}",
            json={
                "revision": upd1["revision"],
                "title": "Fluffy Solo Omelette",
                "steps": [{"instruction": "Whisk eggs with herbs, fold with cheese in pan."}],
            },
        )
        assert upd2_res.status_code == 200, upd2_res.text
        upd2 = upd2_res.json()
        await drain_events(k)
        jobs_after_steps = await k.db.read_all(
            "SELECT * FROM jobs WHERE plugin_id = 'core-meal-planner-ai' AND job_type = 'condense-recipe-instructions'"
        )
        assert len(jobs_after_steps) == 2

        # Clearing steps removes cached entry
        await k.db.write(
            "INSERT OR REPLACE INTO plugin_core_meal_planner_condensed_instructions (recipe_id, revision, condensed_instructions, updated_at) VALUES (?, ?, 'Old', '2026-01-01T00:00:00Z')",
            (rec["id"], upd2["revision"]),
        )
        upd3_res = await k.client.patch(
            f"/api/recipes/{rec['id']}",
            json={"revision": upd2["revision"], "title": "Fluffy Solo Omelette", "steps": []},
        )
        assert upd3_res.status_code == 200, upd3_res.text
        await drain_events(k)
        cached = await k.db.read_one(
            "SELECT * FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
            (rec["id"],),
        )
        assert cached is None


