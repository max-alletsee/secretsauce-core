"""Outside-in runtime tests for the AI Call Log (which Model answered each AI Call, and why).

Runs the production app (build_app + lifespan + httpx). Only the outbound provider
HTTP transport is replaced, so model resolution, fallbacks, budget checks, error
handling, persistence and the /usage route all run as in production.
"""
import asyncio
import json
import logging

import httpx
import pytest

from secretsauce.errors import ValidationError
from test_ui_household_runtime import runtime

AI_LOGGER = "secretsauce.plugin.core-ai-provider"

RESPONSES_BY_SCHEMA = {
    "RecipeAdaptationResponse": {"title": "Vegan Pasta", "adaptation_summary": "Swapped butter for olive oil."},
    "RecipeTranslationSchema": {"title": "Pasta (de)"},
    "RecipeDraftSchema": {"title": "Imported Soup"},
    "CondensedInstructionsSchema": {"condensed_instructions": "Boil and serve."},
}

RECIPE = {"title": "Pasta", "language": "en", "ingredients": [{"name": "Butter"}], "steps": [{"instruction": "Boil."}]}


def _chat_completion(request: httpx.Request) -> httpx.Response:
    body = json.loads(request.content)
    schema_title = body["response_format"]["json_schema"]["schema"]["title"]
    if schema_title == "MealPlanSchema":
        library = json.loads(body["messages"][0]["content"].split("Available recipes in library: ", 1)[1].split("\n", 1)[0])
        content = {"title": "Plan", "suggestions": [{"recipe_id": r["id"], "recipe_title": r["title"]} for r in library]}
    else:
        content = RESPONSES_BY_SCHEMA[schema_title]
    return httpx.Response(
        200,
        json={"choices": [{"message": {"content": json.dumps(content)}}], "usage": {"prompt_tokens": 11, "completion_tokens": 7}},
    )


def stub_provider_transport(monkeypatch, app, handler=_chat_completion) -> None:
    """Route the AI provider's outbound HTTP through `handler` instead of the network."""
    svc = app.state.kernel.services.get("core-ai-provider")
    real_async_client = httpx.AsyncClient
    transport = httpx.MockTransport(handler)

    class _StubbedHttpx:
        @staticmethod
        def AsyncClient(**kwargs):
            return real_async_client(transport=transport, **kwargs)

    monkeypatch.setitem(type(svc).complete.__globals__, "httpx", _StubbedHttpx)


async def _configure_openai(client, **extra):
    settings = {"provider": "openai", "openai_api_key": "test-key", "models": {"default": "gpt-4o-mini"}, **extra}
    response = await client.put("/api/x/core-ai-provider/settings", json=settings)
    assert response.status_code == 200, response.text


async def _recent_calls(client, call_type: str) -> list[dict]:
    response = await client.get("/api/x/core-ai-provider/usage")
    assert response.status_code == 200, response.text
    return [row for row in response.json()["recent_calls"] if row["call_type"] == call_type]


async def _eventually(predicate, *, timeout: float = 5.0):
    async with asyncio.timeout(timeout):
        while True:
            value = await predicate()
            if value:
                return value
            await asyncio.sleep(0.02)


def _log_lines(caplog, level: int) -> list[str]:
    return [r.getMessage() for r in caplog.records if r.name == AI_LOGGER and r.levelno == level]


async def test_successful_ai_call_is_logged_with_requested_key_model_and_ok_status(tmp_path, monkeypatch, caplog):
    caplog.set_level(logging.INFO, logger=AI_LOGGER)
    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app)
        await _configure_openai(client)

        response = await client.post("/api/x/core-customize-recipe/customize", json={"custom_prompt": "Make it vegan", "recipe": RECIPE})
        assert response.status_code == 200, response.text

        [row] = await _recent_calls(client, "customize_recipe")
        assert row["calling_plugin"] == "core-customize-recipe"
        assert row["model_key"] == "default"
        assert row["model"] == "gpt-4o-mini"
        assert row["status"] == "ok"
        assert (row["input_tokens"], row["output_tokens"]) == (11, 7)
        assert (
            "ai call plugin=core-customize-recipe type=customize_recipe requested=default used=gpt-4o-mini status=ok"
            in _log_lines(caplog, logging.INFO)
        )


async def test_meal_planner_without_decision_model_logs_fallback_to_default_llm(tmp_path, monkeypatch, caplog):
    caplog.set_level(logging.INFO, logger=AI_LOGGER)
    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app)
        await _configure_openai(client)  # no 'decision' Model Key configured
        assert (await client.post("/api/recipes", json={"title": "Ramen", "language": "en"})).status_code == 201

        response = await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})
        assert response.status_code == 200, response.text
        assert response.json()["mode"] == "llm"

        [row] = await _recent_calls(client, "meal_plan_generate")
        assert row["calling_plugin"] == "core-meal-planner-ai"
        assert row["model_key"] == "decision"
        assert row["model"] == "gpt-4o-mini"
        assert row["status"] == "fallback_unknown_key"
        assert (
            "ai call plugin=core-meal-planner-ai type=meal_plan_generate requested=decision used=gpt-4o-mini status=fallback_unknown_key"
            in _log_lines(caplog, logging.WARNING)
        )


async def test_decision_class_key_on_llm_path_logs_class_mismatch_fallback(tmp_path, monkeypatch, caplog):
    caplog.set_level(logging.INFO, logger=AI_LOGGER)
    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app)
        await _configure_openai(
            client,
            models={"default": "gpt-4o-mini", "jev": "typesafe/jev-1.14"},
            model_classes={"default": "llm", "jev": "decision"},
        )
        config = (await client.get("/api/plugins/core-customize-recipe/config")).json()
        assert (await client.put("/api/plugins/core-customize-recipe/config", json={**config, "adapt_model_key": "jev"})).status_code == 200

        response = await client.post("/api/x/core-customize-recipe/customize", json={"custom_prompt": "Make it vegan", "recipe": RECIPE})
        assert response.status_code == 200, response.text

        [row] = await _recent_calls(client, "customize_recipe")
        assert (row["model_key"], row["model"], row["status"]) == ("jev", "gpt-4o-mini", "fallback_class_mismatch")
        assert (
            "ai call plugin=core-customize-recipe type=customize_recipe requested=jev used=gpt-4o-mini status=fallback_class_mismatch"
            in _log_lines(caplog, logging.WARNING)
        )


BLOCKING_SETTINGS = {
    "blocked_no_key": {"openai_api_key": ""},
    "blocked_budget": {"enforce_budget": True, "monthly_budget": 0},
}


async def _customize(client):
    return await client.post("/api/x/core-customize-recipe/customize", json={"custom_prompt": "Make it vegan", "recipe": RECIPE})


async def _generate_with_decision_model(client):
    for title in ("Soup", "Salad"):
        assert (await client.post("/api/recipes", json={"title": title, "language": "en"})).status_code == 201
    return await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})


@pytest.mark.parametrize("status", sorted(BLOCKING_SETTINGS))
@pytest.mark.parametrize(
    ("trigger", "call_type", "model_key", "model"),
    [
        (_customize, "customize_recipe", "default", "gpt-4o-mini"),
        (_generate_with_decision_model, "meal_plan_generate", "decision", "gpt-6-luna"),
    ],
    ids=["llm", "decision"],
)
async def test_ai_call_that_never_goes_out_is_logged_as_blocked(
    tmp_path, monkeypatch, caplog, status, trigger, call_type, model_key, model
):
    caplog.set_level(logging.INFO, logger=AI_LOGGER)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    sent: list[httpx.Request] = []

    def must_not_be_sent(request):
        sent.append(request)
        return _chat_completion(request)

    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app, must_not_be_sent)
        await _configure_openai(
            client,
            models={"default": "gpt-4o-mini", "decision": "gpt-6-luna"},
            model_classes={"default": "llm", "decision": "decision"},
            **BLOCKING_SETTINGS[status],
        )

        response = await trigger(client)
        assert response.status_code >= 500, response.text

        [row] = await _recent_calls(client, call_type)
        assert (row["model_key"], row["model"], row["status"]) == (model_key, model, status)
        assert (row["input_tokens"], row["output_tokens"], row["estimated_cost_usd"]) == (0, 0, 0)
        assert not [r for r in sent if r.url.path.endswith(("/chat/completions", "/decisions"))]
        assert any(f"requested={model_key} used={model} status={status}" in line for line in _log_lines(caplog, logging.WARNING))


@pytest.mark.parametrize(
    ("trigger", "call_type", "model_key", "model"),
    [
        (_customize, "customize_recipe", "default", "gpt-4o-mini"),
        (_generate_with_decision_model, "meal_plan_generate", "decision", "gpt-6-luna"),
    ],
    ids=["llm", "decision"],
)
async def test_provider_failure_is_logged_as_error_and_still_raised(
    tmp_path, monkeypatch, caplog, trigger, call_type, model_key, model
):
    caplog.set_level(logging.INFO, logger=AI_LOGGER)

    def provider_down(request):
        if json.loads(request.content).get("model") == model:
            return httpx.Response(502, text="upstream down")
        return _chat_completion(request)

    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app, provider_down)
        await _configure_openai(
            client,
            models={"default": "gpt-4o-mini", "decision": "gpt-6-luna"},
            model_classes={"default": "llm", "decision": "decision"},
        )

        response = await trigger(client)
        assert response.status_code >= 500

        [row] = await _recent_calls(client, call_type)
        assert (row["model_key"], row["model"], row["status"]) == (model_key, model, "error")
        assert (row["input_tokens"], row["output_tokens"], row["estimated_cost_usd"]) == (0, 0, 0)
        assert (
            f"ai call plugin={row['calling_plugin']} type={call_type} requested={model_key} used={model} status=error"
            in _log_lines(caplog, logging.ERROR)
        )


async def _create_recipe(client) -> dict:
    response = await client.post("/api/recipes", json=RECIPE)
    assert response.status_code == 201, response.text
    return response.json()


async def _translate(client):
    recipe = await _create_recipe(client)
    return await client.post("/api/x/core-translator/translate", json={"recipe_id": recipe["id"], "target_language": "de"})


async def _import_text(client):
    return await client.post("/api/x/core-recipe-importer/parse-text", json={"text": "Soup: boil water, add salt."})


async def _generate_with_default_llm(client):
    await _create_recipe(client)
    return await client.post("/api/x/core-meal-planner-ai/generate", json={"days": 2})


async def _condense_in_background(client):
    await _create_recipe(client)  # the recipe event enqueues a condensation job
    return None


@pytest.mark.parametrize(
    ("trigger", "calling_plugin", "call_type", "model_key", "status"),
    [
        (_customize, "core-customize-recipe", "customize_recipe", "default", "ok"),
        (_translate, "core-translator", "recipe_translate", "default", "ok"),
        (_import_text, "core-recipe-importer", "recipe_import_text", "default", "ok"),
        (_generate_with_default_llm, "core-meal-planner-ai", "meal_plan_generate", "decision", "fallback_unknown_key"),
        (_condense_in_background, "core-meal-planner-ai", "recipe_condense_instructions", "default", "ok"),
    ],
    ids=["customize", "translate", "import", "plan", "condense"],
)
async def test_every_ai_caller_lands_in_the_ai_call_log(
    tmp_path, monkeypatch, trigger, calling_plugin, call_type, model_key, status
):
    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app)
        await _configure_openai(client)

        response = await trigger(client)
        if response is not None:
            assert response.status_code == 200, response.text

        async def logged():
            return await _recent_calls(client, call_type)

        [row] = await _eventually(logged)
        assert (row["calling_plugin"], row["model_key"], row["model"], row["status"]) == (
            calling_plugin, model_key, "gpt-4o-mini", status,
        )


async def test_usage_rows_recorded_before_the_call_log_existed_still_list(tmp_path):
    async with runtime(tmp_path) as (app, client):
        await app.state.kernel.db.write(
            """
            INSERT INTO plugin_core_ai_provider_usage
            (id, timestamp, calling_plugin, provider, model, call_type, input_tokens, output_tokens, estimated_cost_usd)
            VALUES ('legacy', '2026-01-01T00:00:00Z', 'core-translator', 'gemini', 'gemini-2.5-flash', 'legacy_call', 10, 5, 0.001)
            """
        )

        [row] = await _recent_calls(client, "legacy_call")
        assert (row["model"], row["model_key"], row["status"]) == ("gemini-2.5-flash", None, "ok")


async def test_decide_with_unconfigured_decision_key_is_logged_as_blocked(tmp_path, monkeypatch, caplog):
    caplog.set_level(logging.INFO, logger=AI_LOGGER)
    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app)
        await _configure_openai(client)  # no 'decision' Model Key configured
        ai_svc = app.state.kernel.services.get("core-ai-provider")

        with pytest.raises(ValidationError, match="Decision model 'decision' is not configured"):
            await ai_svc.decide(
                state="Dinner",
                questions={"pick": {"type": "choice", "instructions": "Pick", "criteria": {"a": "A", "b": "B"}}},
                call_type="pick_dinner",
                calling_plugin="some-plugin",
            )

        [row] = await _recent_calls(client, "pick_dinner")
        assert (row["calling_plugin"], row["model_key"], row["model"], row["status"]) == (
            "some-plugin", "decision", "", "blocked_no_decision_model",
        )
        assert (
            "ai call plugin=some-plugin type=pick_dinner requested=decision used=- status=blocked_no_decision_model"
            in _log_lines(caplog, logging.WARNING)
        )
