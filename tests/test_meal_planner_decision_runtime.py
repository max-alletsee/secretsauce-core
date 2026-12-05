"""Outside-in runtime tests for decision-model meal planning and condensed instructions."""
import json
import asyncio
from datetime import date, timedelta
from unittest.mock import AsyncMock

import pytest

from test_ui_household_runtime import runtime


async def _eventually(predicate, *, timeout: float = 5.0):
    async with asyncio.timeout(timeout):
        while True:
            value = await predicate()
            if value:
                return value
            await asyncio.sleep(0.02)


async def test_decision_model_end_to_end_with_background_condensation_and_exclusions(
    tmp_path, monkeypatch
):
    """Production lifespan: event pump -> condensation job -> decision choice -> ranked SQLite plan -> accept without note."""
    async with runtime(tmp_path) as (app, client):
        kernel = app.state.kernel
        ai_svc = kernel.services.get("core-ai-provider")

        # Configure OpenRouter with default LLM + decision model (Jev)
        cfg_res = await client.put(
            "/api/x/core-ai-provider/settings",
            json={
                "provider": "openrouter",
                "openrouter_api_key": "test-or-key",
                "models": {
                    "default": "openai/gpt-4o-mini",
                    "decision": "typesafe/jev-1.14",
                },
                "model_classes": {
                    "default": "llm",
                    "decision": "decision",
                },
            },
        )
        assert cfg_res.status_code == 200, cfg_res.text

        # Patch only the outbound provider methods (never skip routes, events, or jobs).
        condensed_calls: list[str] = []

        async def fake_complete_openai(base_url, api_key, model, schema, prompt, images=None):
            condensed_calls.append(prompt)
            return json.dumps({"condensed_instructions": "Sauté aromatics and simmer until tender."}), 30, 12, None

        captured_decision: dict = {}

        async def fake_decide_openrouter(api_key, model, state, questions):
            captured_decision["model"] = model
            captured_decision["state"] = state
            captured_decision["questions"] = questions
            criteria = questions["meal_choice"]["criteria"]
            keys = list(criteria.keys())
            # Give deterministic probabilities across all candidates
            probs = {}
            for idx, key in enumerate(keys):
                probs[key] = round(0.5 if idx == len(keys) - 1 else 0.1 * (idx + 1), 4)
            top = max(probs, key=probs.get)
            return (
                {
                    "meal_choice": {
                        "type": "choice",
                        "choice": top,
                        "probabilities": probs,
                        "confidence": probs[top],
                    }
                },
                140,
                0,
                0.00005,
            )

        monkeypatch.setattr(ai_svc, "_complete_openai_compatible", fake_complete_openai)
        monkeypatch.setattr(ai_svc, "_decide_openrouter", fake_decide_openrouter)

        # Create 4 recipes: 2 eligible, 1 future-planned, 1 cooked within last 10 days
        r_pasta = (
            await client.post(
                "/api/recipes",
                json={
                    "title": "Lemon Garlic Pasta",
                    "language": "en",
                    "prep_time_minutes": 10,
                    "cook_time_minutes": 15,
                    "tags": ["secret-tag-must-not-appear"],
                    "ingredients": [
                        {"name": "Spaghetti", "quantity": 250, "unit": "g"},
                        {"name": "Garlic", "quantity": 3, "unit": "cloves"},
                        {"name": "Lemon", "quantity": 1, "unit": "whole"},
                    ],
                    "steps": [
                        {"instruction": "Boil spaghetti in salted water until al dente."},
                        {"instruction": "Toss with sautéed garlic, olive oil, and lemon juice."},
                    ],
                },
            )
        ).json()
        r_curry = (
            await client.post(
                "/api/recipes",
                json={
                    "title": "Chickpea Curry",
                    "language": "en",
                    "total_time_minutes": 35,
                    "ingredients": [
                        {"name": "Chickpeas", "quantity": 400, "unit": "g"},
                        {"name": "Coconut milk", "quantity": 400, "unit": "ml"},
                    ],
                    "steps": [{"instruction": "Simmer chickpeas with curry paste and coconut milk."}],
                },
            )
        ).json()
        r_planned = (
            await client.post(
                "/api/recipes",
                json={
                    "title": "Future Planned Soup",
                    "language": "en",
                    "ingredients": [{"name": "Carrots", "quantity": 300, "unit": "g"}],
                    "steps": [{"instruction": "Simmer carrots."}],
                },
            )
        ).json()
        r_recent = (
            await client.post(
                "/api/recipes",
                json={
                    "title": "Recently Cooked Tacos",
                    "language": "en",
                    "ingredients": [{"name": "Beans", "quantity": 200, "unit": "g"}],
                    "steps": [{"instruction": "Warm beans in tortillas."}],
                },
            )
        ).json()
        # Also add a German translation of r_recent and cook that translation 3 days ago
        r_recent_de = (
            await client.post(
                "/api/recipes",
                json={
                    "group_id": r_recent["group_id"],
                    "title": "Kürzlich gekochte Tacos",
                    "language": "de",
                    "ingredients": [{"name": "Bohnen"}],
                    "steps": [{"instruction": "Bohnen erwärmen."}],
                },
            )
        ).json()

        # Wait for the real background event pump + job runner to condense r_pasta and r_curry
        async def has_both_condensed():
            rows = await kernel.db.read_all(
                "SELECT recipe_id, condensed_instructions FROM plugin_core_meal_planner_condensed_instructions "
                "WHERE recipe_id IN (?, ?)",
                (r_pasta["id"], r_curry["id"]),
            )
            return len(rows) == 2

        await _eventually(has_both_condensed)

        # Schedule r_planned on a future day and mark r_recent_de cooked 3 days ago
        tomorrow = (date.today() + timedelta(days=1)).isoformat()
        three_days_ago = (date.today() - timedelta(days=3)).isoformat()
        assert (
            await client.post(
                "/api/timeline",
                json={"date": tomorrow, "meal_type": "dinner", "recipe_id": r_planned["id"], "status": "planned"},
            )
        ).status_code == 201
        assert (
            await client.post(
                "/api/timeline",
                json={"date": three_days_ago, "meal_type": "dinner", "recipe_id": r_recent_de["id"], "status": "cooked"},
            )
        ).status_code == 201

        # Generate meal suggestions
        gen_res = await client.post(
            "/api/x/core-meal-planner-ai/generate",
            json={"days": 2, "prompt": "Something cozy", "meal_types": ["dinner"]},
        )
        assert gen_res.status_code == 200, gen_res.text
        plan = gen_res.json()
        assert plan["mode"] == "decision"
        assert captured_decision["model"] == "typesafe/jev-1.14"

        # Verify excluded recipes are NOT in choice criteria (even though total <= 255)
        criteria = captured_decision["questions"]["meal_choice"]["criteria"]
        assert set(criteria.keys()) == {r_pasta["id"], r_curry["id"]}

        # Verify exact 4-field recipe view: title, total cook time, ingredient names only (no amounts/units), condensed instructions, NO tags
        pasta_view = criteria[r_pasta["id"]]
        assert "Lemon Garlic Pasta" in pasta_view
        assert "25 min" in pasta_view
        assert "Spaghetti, Garlic, Lemon" in pasta_view
        assert "250" not in pasta_view
        assert "cloves" not in pasta_view
        assert "Sauté aromatics and simmer until tender." in pasta_view
        assert "secret-tag-must-not-appear" not in pasta_view

        # Verify full ranked list persisted in SQLite ordered by probability descending
        assert len(plan["suggestions"]) == 2
        probs = [s["confidence"] for s in plan["suggestions"]]
        assert probs == sorted(probs, reverse=True)
        for s in plan["suggestions"]:
            assert s["reasoning"] is None

        reloaded = (await client.get(f"/api/x/core-meal-planner-ai/plans/{plan['id']}")).json()
        assert [s["recipe_id"] for s in reloaded["suggestions"]] == [
            s["recipe_id"] for s in plan["suggestions"]
        ]

        # Accept top suggestion: Timeline Entry must have note=None (no "Accepted AI meal suggestion")
        top_id = plan["suggestions"][0]["id"]
        acc_res = await client.post(
            f"/api/x/core-meal-planner-ai/suggestions/{top_id}/accept",
            json={"date": (date.today() + timedelta(days=2)).isoformat(), "meal_type": "dinner"},
        )
        assert acc_res.status_code == 200, acc_res.text
        entry_id = acc_res.json()["timeline_entry_id"]
        entry = (await client.get(f"/api/timeline/{entry_id}")).json()
        assert entry["note"] is None

        # Deleting a recipe cleans up its condensed instruction cache row via real event pump
        assert (await client.delete(f"/api/recipes/{r_pasta['group_id']}")).status_code in (200, 204)

        async def pasta_cache_removed():
            row = await kernel.db.read_one(
                "SELECT 1 FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
                (r_pasta["id"],),
            )
            return row is None

        await _eventually(pasta_cache_removed)


async def test_decision_error_surfaces_instead_of_falling_back_to_llm(tmp_path, monkeypatch):
    """When a decision model IS configured and fails, surface the error — never silently call LLM."""
    async with runtime(tmp_path) as (app, client):
        ai_svc = app.state.kernel.services.get("core-ai-provider")
        assert (
            await client.put(
                "/api/x/core-ai-provider/settings",
                json={
                    "provider": "openai",
                    "openai_api_key": "test-key",
                    "models": {"default": "gpt-4o-mini", "decision": "gpt-6-luna"},
                    "model_classes": {"default": "llm", "decision": "decision"},
                },
            )
        ).status_code == 200

        for title in ("Soup", "Salad"):
            assert (await client.post("/api/recipes", json={"title": title, "language": "en"})).status_code == 201

        llm_mock = AsyncMock(side_effect=AssertionError("LLM must not be called when decision model fails"))
        decision_mock = AsyncMock(side_effect=RuntimeError("OpenAI Decisions API error (502): upstream down"))
        monkeypatch.setattr(ai_svc, "_complete_openai_compatible", llm_mock)
        monkeypatch.setattr(ai_svc, "_decide_openai", decision_mock)

        res = await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})
        assert res.status_code >= 500
        assert decision_mock.await_count == 1
        assert llm_mock.await_count == 0


async def test_fallback_to_llm_when_no_decision_model_configured_and_empty_pool(tmp_path, monkeypatch):
    """When no decision model is configured, fall back to default LLM; 0 eligible recipes skips AI call."""
    async with runtime(tmp_path) as (app, client):
        ai_svc = app.state.kernel.services.get("core-ai-provider")
        assert (
            await client.put(
                "/api/x/core-ai-provider/settings",
                json={"provider": "openai", "openai_api_key": "test-key"},
            )
        ).status_code == 200

        llm_calls: list[dict] = []

        async def fake_llm(base_url, api_key, model, schema, prompt, images=None):
            llm_calls.append({"model": model, "schema": schema.__name__, "prompt": prompt})
            if schema.__name__ == "MealPlanSchema":
                return json.dumps({"title": "Fallback Plan", "suggestions": [{"recipe_id": rec["id"], "recipe_title": rec["title"]}]}), 25, 10, None
            return json.dumps({"condensed_instructions": "Short summary."}), 10, 5, None

        monkeypatch.setattr(ai_svc, "_complete_openai_compatible", fake_llm)

        # 0 recipes -> skips AI call and returns clear message
        empty_res = await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})
        assert empty_res.status_code == 200, empty_res.text
        empty_data = empty_res.json()
        assert empty_data["suggestions"] == []
        assert empty_data["message"]
        assert len(llm_calls) == 0

        # Add 1 recipe -> falls back to default LLM cleanly with no reasoning/confidence
        rec = (await client.post("/api/recipes", json={"title": "Ramen", "language": "en"})).json()
        gen_res = await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})
        assert gen_res.status_code == 200, gen_res.text
        data = gen_res.json()
        assert data["mode"] == "llm"
        assert len(data["suggestions"]) == 1
        assert data["suggestions"][0]["reasoning"] is None
        assert data["suggestions"][0]["confidence"] is None

        # Mark that recipe cooked today -> now 0 eligible recipes -> skips AI call
        assert (
            await client.post(
                "/api/timeline",
                json={"date": date.today().isoformat(), "meal_type": "dinner", "recipe_id": rec["id"], "status": "cooked"},
            )
        ).status_code == 201
        before_calls = len(llm_calls)
        excluded_res = await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})
        assert excluded_res.status_code == 200
        assert excluded_res.json()["suggestions"] == []
        assert excluded_res.json()["empty_reason"] == "all_excluded"
        assert len(llm_calls) == before_calls


async def test_backfill_condensed_instructions_endpoint(tmp_path, monkeypatch):
    """Existing recipes without cached condensed instructions can be backfilled via the plugin endpoint."""
    async with runtime(tmp_path) as (app, client):
        kernel = app.state.kernel
        ai_svc = kernel.services.get("core-ai-provider")

        # Create a recipe BEFORE AI key is configured (so initial background job can't condense it)
        rec = (
            await client.post(
                "/api/recipes",
                json={
                    "title": "Backfill Stew",
                    "language": "en",
                    "steps": [{"instruction": "Brown beef, add broth and vegetables, simmer 1 hour."}],
                },
            )
        ).json()

        # Now configure AI and mock outbound LLM
        assert (
            await client.put(
                "/api/x/core-ai-provider/settings",
                json={"provider": "openai", "openai_api_key": "test-key"},
            )
        ).status_code == 200

        async def fake_llm(base_url, api_key, model, schema, prompt, images=None):
            return json.dumps({"condensed_instructions": "Brown beef and simmer with broth and veg for 1h."}), 20, 10, None

        monkeypatch.setattr(ai_svc, "_complete_openai_compatible", fake_llm)

        # Trigger backfill endpoint
        bf_res = await client.post("/api/x/core-meal-planner-ai/backfill-condensed")
        assert bf_res.status_code == 200, bf_res.text
        assert bf_res.json()["job_id"]

        async def cache_filled():
            row = await kernel.db.read_one(
                "SELECT condensed_instructions FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
                (rec["id"],),
            )
            return row["condensed_instructions"] if row else None

        summary = await _eventually(cache_filled)
        assert summary == "Brown beef and simmer with broth and veg for 1h."
