from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch
from google.genai.types import GenerateContentResponseUsageMetadata as UsageMetadata
from pydantic import BaseModel
import pytest

from secretsauce.testing import make_kernel


class ItemSchema(BaseModel):
    title: str
    count: int


@pytest.mark.asyncio
async def test_core_ai_provider_boots_and_registers_service(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        p = await k.plugins.get_plugin("core-ai-provider")
        assert p is not None
        assert p["state"] == "active"
        assert p["name"] == "core-ai-provider"

        # Check migration created plugin_core_ai_provider_usage table
        table = await k.db.fetch_one(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='plugin_core_ai_provider_usage'"
        )
        assert table is not None

        # Verify service registered under both core-ai-provider and ai
        svc = k.services.get("core-ai-provider")
        assert svc is not None
        svc_alias = k.services.get("ai")
        assert svc_alias is not None
        assert hasattr(svc, "complete")


@pytest.mark.asyncio
async def test_gemini_driver_completion_with_schema(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")
        assert svc is not None

        await svc.update_settings({"gemini_api_key": "test-key", "prices": {"gemini-3.8-flash": {"input": 0.75, "output": 3.75}}})
        mock_response = MagicMock()
        mock_response.text = '{"title": "Pancake Recipe", "count": 4}'
        mock_response.usage_metadata = UsageMetadata(
            prompt_token_count=120,
            candidates_token_count=45,
            total_token_count=165,
        )

        mock_generate_content = AsyncMock(return_value=mock_response)
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = mock_generate_content

        with patch("google.genai.Client", return_value=mock_client):
            result = await svc.complete(
                schema=ItemSchema,
                prompt="Extract items",
                call_type="extract",
                calling_plugin="test-plugin",
            )

        assert isinstance(result, dict)
        assert result["title"] == "Pancake Recipe"
        assert result["count"] == 4

        # Verify usage logged in database
        row = await k.db.fetch_one(
            "SELECT * FROM plugin_core_ai_provider_usage WHERE calling_plugin = 'test-plugin'"
        )
        assert row is not None
        assert row["provider"] == "gemini"
        assert row["model"] == "gemini-3.8-flash"
        assert row["input_tokens"] == 120
        assert row["output_tokens"] == 45
        assert row["estimated_cost_usd"] == round((120 * 0.75 + 45 * 3.75) / 1_000_000, 6)


@pytest.mark.asyncio
async def test_budget_enforcement(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")
        assert svc is not None

        # Configure enforce_budget=True and a tiny monthly_budget
        await svc.update_settings({
            "enforce_budget": True,
            "monthly_budget": 0.005,
            "gemini_api_key": "test-key",
        })

        # Insert historical usage exceeding budget in the current month
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        await k.db.write(
            """
            INSERT INTO plugin_core_ai_provider_usage
            (id, timestamp, calling_plugin, provider, model, call_type, input_tokens, output_tokens, estimated_cost_usd)
            VALUES ('u1', ?, 'test', 'gemini', 'gemini-3.8-flash', 'test', 100000, 50000, 0.05)
            """,
            (now_iso,),
        )

        # Attempting completion should raise budget error
        with pytest.raises(RuntimeError, match="AI budget exceeded") as exc:
            await svc.complete(
                schema=None,
                prompt="Hello",
                call_type="chat",
                calling_plugin="test-plugin",
            )
        assert "budget exceeded" in str(exc.value).lower()


@pytest.mark.asyncio
async def test_ai_provider_usage_and_settings_api(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        client = k.client

        # 1. Check settings route
        settings_res = await client.get("/api/x/core-ai-provider/settings")
        assert settings_res.status_code == 200
        settings_data = settings_res.json()
        assert settings_data["models"] == {"default": "gemini-3.8-flash"}
        assert settings_data["model"] == "gemini-3.8-flash"
        assert settings_data["provider"] == "gemini"

        # 2. Update settings via PUT with multiple key/value model definitions
        put_res = await client.put(
            "/api/x/core-ai-provider/settings",
            json={
                "models": {
                    "default": "gemini-2.5-flash",
                    "smart": "gemini-2.5-pro",
                },
                "enforce_budget": True,
                "monthly_budget": 15.0,
            },
        )
        assert put_res.status_code == 200
        updated = put_res.json()
        assert updated["models"] == {
            "default": "gemini-2.5-flash",
            "smart": "gemini-2.5-pro",
        }
        assert updated["model"] == "gemini-2.5-flash"
        assert updated["enforce_budget"] is True
        assert updated["monthly_budget"] == 15.0

        # 3. Legacy PUT with 'model' bridges into models['default'] while keeping custom keys
        legacy_res = await client.put(
            "/api/x/core-ai-provider/settings",
            json={"model": "gemini-3.8-flash"},
        )
        assert legacy_res.status_code == 200
        assert legacy_res.json()["models"] == {
            "default": "gemini-3.8-flash",
            "smart": "gemini-2.5-pro",
        }

        # 4. Validation rejects missing 'default' or blank keys/values
        for bad_models in (
            {"smart": "gemini-2.5-pro"},
            {"default": "   "},
            {"default": "gemini-3.8-flash", "": "gemini-2.5-pro"},
            {"default": "gemini-3.8-flash", "smart": "  "},
        ):
            bad_res = await client.put(
                "/api/x/core-ai-provider/settings",
                json={"models": bad_models},
            )
            assert bad_res.status_code == 422

        # 5. Usage endpoint
        usage_res = await client.get("/api/x/core-ai-provider/usage")
        assert usage_res.status_code == 200
        usage_data = usage_res.json()
        assert "total_cost_usd" in usage_data
        assert "month_cost_usd" in usage_data
        assert "breakdown_by_plugin" in usage_data


@pytest.mark.asyncio
async def test_openai_and_openrouter_providers(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")

        # 1. Test OpenAI
        await svc.update_settings({
            "provider": "openai",
            "model": "gpt-4o-mini",
            "openai_api_key": "sk-mock-key",
        })

        mock_openai_response = {
            "choices": [{
                "message": {
                    "role": "assistant",
                    "content": '{"title": "OpenAI Recipe", "count": 2}',
                }
            }],
            "usage": {
                "prompt_tokens": 100,
                "completion_tokens": 50,
            },
        }

        with patch("httpx.AsyncClient.post") as mock_post:
            mock_resp = MagicMock()
            mock_resp.status_code = 200
            mock_resp.json.return_value = mock_openai_response
            mock_post.return_value = mock_resp

            res = await svc.complete(
                schema=ItemSchema,
                prompt="Parse recipe",
                call_type="openai_test",
                calling_plugin="test-plugin",
            )
            assert res["title"] == "OpenAI Recipe"
            assert res["count"] == 2
            assert "api.openai.com" in mock_post.call_args[0][0]

        # 2. Test OpenRouter
        await svc.update_settings({
            "provider": "openrouter",
            "model": "anthropic/claude-3.5-haiku",
            "openrouter_api_key": "sk-or-mock-key",
        })

        mock_or_response = {
            "choices": [{
                "message": {
                    "role": "assistant",
                    "content": "Raw string response",
                }
            }],
            "usage": {
                "prompt_tokens": 80,
                "completion_tokens": 20,
            },
        }

        with patch("httpx.AsyncClient.post") as mock_post:
            mock_resp = MagicMock()
            mock_resp.status_code = 200
            mock_resp.json.return_value = mock_or_response
            mock_post.return_value = mock_resp

            res_raw = await svc.complete(
                schema=None,
                prompt="Say hello",
                call_type="or_test",
                calling_plugin="test-plugin",
            )
            assert res_raw == "Raw string response"
            assert "openrouter.ai" in mock_post.call_args[0][0]


@pytest.mark.asyncio
async def test_budget_disabled_allows_overage(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")

        await svc.update_settings({
            "enforce_budget": False,
            "monthly_budget": 0.001,
            "gemini_api_key": "test-key",
        })

        # Insert high historical usage
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        await k.db.write(
            """
            INSERT INTO plugin_core_ai_provider_usage
            (id, timestamp, calling_plugin, provider, model, call_type, input_tokens, output_tokens, estimated_cost_usd)
            VALUES ('u2', ?, 'test', 'gemini', 'gemini-3.8-flash', 'test', 100000, 50000, 10.0)
            """,
            (now_iso,),
        )

        mock_response = MagicMock()
        mock_response.text = "OK"
        mock_response.usage_metadata = UsageMetadata(prompt_token_count=10, candidates_token_count=5)
        mock_client = MagicMock()
        mock_client.aio.models.generate_content = AsyncMock(return_value=mock_response)

        with patch("google.genai.Client", return_value=mock_client):
            # Should NOT raise an exception because enforce_budget is False
            res = await svc.complete(schema=None, prompt="Test", call_type="test")
            assert res == "OK"


@pytest.mark.asyncio
async def test_model_key_resolution_and_default_fallback(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        client = k.client
        svc = k.services.get("core-ai-provider")

        put_res = await client.put(
            "/api/x/core-ai-provider/settings",
            json={
                "provider": "openai",
                "openai_api_key": "sk-test-key",
                "models": {
                    "default": "gpt-4o-mini",
                    "smart": "gpt-4o",
                },
            },
        )
        assert put_res.status_code == 200

        seen_models: list[str] = []

        async def fake_openai_compatible(base_url, api_key, model, schema, prompt, images=None):
            seen_models.append(model)
            return "ok", 10, 5, None

        with patch.object(svc, "_complete_openai_compatible", side_effect=fake_openai_compatible):
            await svc.complete(
                schema=None,
                prompt="Use smart",
                call_type="smart_task",
                calling_plugin="test-plugin",
                model_key="smart",
            )
            await svc.complete(
                schema=None,
                prompt="Use deleted key",
                call_type="fallback_task",
                calling_plugin="test-plugin",
                model_key="deleted-key",
            )
            await svc.complete(
                schema=None,
                prompt="Use omitted key",
                call_type="default_task",
                calling_plugin="test-plugin",
            )

        assert seen_models == ["gpt-4o", "gpt-4o-mini", "gpt-4o-mini"]

        rows = await k.db.fetch_all(
            "SELECT call_type, model FROM plugin_core_ai_provider_usage WHERE calling_plugin = 'test-plugin' ORDER BY rowid ASC"
        )
        assert [(r["call_type"], r["model"]) for r in rows] == [
            ("smart_task", "gpt-4o"),
            ("fallback_task", "gpt-4o-mini"),
            ("default_task", "gpt-4o-mini"),
        ]


@pytest.mark.asyncio
async def test_model_classes_settings_and_validation(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        client = k.client

        # Defaults: default is llm, no decision model configured
        initial = (await client.get("/api/x/core-ai-provider/settings")).json()
        assert initial["models"] == {"default": "gemini-3.8-flash"}
        assert initial["model_classes"] == {"default": "llm"}

        # Configure default decision model + custom decision and llm models
        put_res = await client.put(
            "/api/x/core-ai-provider/settings",
            json={
                "models": {
                    "default": "gemini-3.8-flash",
                    "decision": "gemini-decision-1",
                    "fast": "gemini-2.5-flash-lite",
                    "jev": "typesafe/jev-1.14",
                },
                "model_classes": {
                    "default": "llm",
                    "decision": "decision",
                    "fast": "llm",
                    "jev": "decision",
                },
            },
        )
        assert put_res.status_code == 200, put_res.text
        saved = put_res.json()
        assert saved["models"]["decision"] == "gemini-decision-1"
        assert saved["model_classes"] == {
            "default": "llm",
            "decision": "decision",
            "fast": "llm",
            "jev": "decision",
        }

        # Validation rejects invalid class values or swapping reserved key classes
        for bad_payload in (
            {
                "models": {"default": "gemini-3.8-flash"},
                "model_classes": {"default": "decision"},
            },
            {
                "models": {"default": "gemini-3.8-flash", "decision": "gemini-decision-1"},
                "model_classes": {"default": "llm", "decision": "llm"},
            },
            {
                "models": {"default": "gemini-3.8-flash", "custom": "x"},
                "model_classes": {"default": "llm", "custom": "vision"},
            },
        ):
            bad_res = await client.put("/api/x/core-ai-provider/settings", json=bad_payload)
            assert bad_res.status_code == 422, bad_res.text


@pytest.mark.asyncio
async def test_decide_gemini_openrouter_openai_and_budget(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")
        assert hasattr(svc, "decide")

        # 1. Gemini Decisions (choice, noul, score)
        await svc.update_settings({
            "provider": "gemini",
            "gemini_api_key": "gm-key",
            "models": {"default": "gemini-3.8-flash", "decision": "gemini-decision-1"},
            "model_classes": {"default": "llm", "decision": "decision"},
        })

        gemini_payload = {
            "answers": {
                "pick": {
                    "type": "choice",
                    "choice": "r2",
                    "probabilities": {"r1": 0.2, "r2": 0.8},
                    "confidence": 0.8,
                },
                "ok": {"type": "noul", "noul": 0.91, "confidence": 0.91},
                "fit": {
                    "type": "score",
                    "score": 1.7,
                    "probabilities": {"0": 0.1, "1": 0.1, "2": 0.8},
                    "legend": {"0": "Low", "1": "Medium", "2": "High"},
                    "confidence": 0.8,
                },
            },
            "usage": {"total_input_tokens": 250, "total_output_tokens": 0},
        }
        with patch("httpx.AsyncClient.post") as mock_post:
            mock_resp = MagicMock()
            mock_resp.status_code = 200
            mock_resp.json.return_value = gemini_payload
            mock_post.return_value = mock_resp

            answers = await svc.decide(
                state={"prompt": "Quick dinner"},
                questions={
                    "pick": {"type": "choice", "instructions": "Pick best", "criteria": {"r1": "Soup", "r2": "Pasta"}},
                    "ok": {"type": "noul", "instructions": "Is fast?", "criteria": {"true": "Yes", "false": "No"}},
                    "fit": {"type": "score", "instructions": "How well?", "criteria": ["Low", "Medium", "High"]},
                },
                call_type="decision_test",
                calling_plugin="test-plugin",
                model_key="decision",
            )
            assert answers["pick"]["choice"] == "r2"
            assert answers["pick"]["probabilities"] == {"r1": 0.2, "r2": 0.8}
            assert answers["ok"]["noul"] == 0.91
            assert answers["fit"]["score"] == 1.7
            url = mock_post.call_args[0][0]
            body = mock_post.call_args.kwargs["json"]
            assert "generativelanguage.googleapis.com/v1beta/decisions" in url
            assert body["model"] == "gemini-decision-1"
            assert body["questions"]["ok"]["criteria"] == {
                "true_description": "Yes",
                "false_description": "No",
            }

        # 2. OpenRouter Decisions (Jev) — uses reported usage.cost
        await svc.update_settings({
            "provider": "openrouter",
            "openrouter_api_key": "or-key",
            "models": {"default": "openai/gpt-4o-mini", "decision": "typesafe/jev-1.14"},
            "model_classes": {"default": "llm", "decision": "decision"},
        })
        or_payload = {
            "model": "typesafe/jev-1.14",
            "answers": {
                "pick": {
                    "type": "choice",
                    "choice": "r1",
                    "probabilities": {"r1": 0.65, "r2": 0.35},
                    "confidence": 0.65,
                }
            },
            "usage": {"input_tokens": 300, "output_tokens": 0, "cost": 0.000126},
        }
        with patch("httpx.AsyncClient.post") as mock_post:
            mock_resp = MagicMock()
            mock_resp.status_code = 200
            mock_resp.json.return_value = or_payload
            mock_post.return_value = mock_resp

            answers = await svc.decide(
                state={"prompt": "Warm meal"},
                questions={"pick": {"type": "choice", "instructions": "Pick", "criteria": {"r1": "Soup", "r2": "Salad"}}},
                call_type="or_decision",
                calling_plugin="test-plugin",
                model_key="decision",
            )
            assert answers["pick"]["choice"] == "r1"
            assert "openrouter.ai/api/alpha/decisions" in mock_post.call_args[0][0]

        or_row = await k.db.fetch_one(
            "SELECT * FROM plugin_core_ai_provider_usage WHERE call_type = 'or_decision'"
        )
        assert or_row is not None
        assert or_row["input_tokens"] == 300
        assert or_row["output_tokens"] == 0
        assert abs(or_row["estimated_cost_usd"] - 0.000126) < 1e-9

        # 3. OpenAI Decisions — normalizes list-based questions/answers
        await svc.update_settings({
            "provider": "openai",
            "openai_api_key": "oa-key",
            "models": {"default": "gpt-4o-mini", "decision": "gpt-6-luna"},
            "model_classes": {"default": "llm", "decision": "decision"},
        })
        openai_payload = {
            "answers": [
                {
                    "type": "choice",
                    "name": "pick",
                    "choice": "r2",
                    "probabilities": [
                        {"value": "r1", "probability": 0.25},
                        {"value": "r2", "probability": 0.75},
                    ],
                    "confidence": 0.75,
                },
                {
                    "type": "predicate",
                    "name": "ok",
                    "probability": 0.88,
                },
            ],
            "usage": {"input_tokens": 180, "output_tokens": 0},
        }
        with patch("httpx.AsyncClient.post") as mock_post:
            mock_resp = MagicMock()
            mock_resp.status_code = 200
            mock_resp.json.return_value = openai_payload
            mock_post.return_value = mock_resp

            answers = await svc.decide(
                state="Dinner context",
                questions={
                    "pick": {"type": "choice", "instructions": "Pick one", "criteria": {"r1": "Soup", "r2": "Pasta"}},
                    "ok": {"type": "noul", "instructions": "Is quick?"},
                },
                call_type="openai_decision",
                calling_plugin="test-plugin",
                model_key="decision",
            )
            assert answers["pick"]["choice"] == "r2"
            assert answers["pick"]["probabilities"] == {"r1": 0.25, "r2": 0.75}
            assert answers["ok"]["type"] == "noul"
            assert answers["ok"]["noul"] == 0.88
            assert "api.openai.com/v1/decisions" in mock_post.call_args[0][0]
            sent = mock_post.call_args.kwargs["json"]
            assert isinstance(sent["questions"], list)
            assert sent["questions"][0]["choices"] == [
                {"value": "r1", "description": "Soup"},
                {"value": "r2", "description": "Pasta"},
            ]

        # 4. Budget enforcement blocks decide()
        await svc.update_settings({"enforce_budget": True, "monthly_budget": 0.00001})
        with pytest.raises(RuntimeError, match="AI budget exceeded"):
            await svc.decide(
                state="Dinner",
                questions={"pick": {"type": "choice", "instructions": "Pick", "criteria": {"r1": "A", "r2": "B"}}},
            )



