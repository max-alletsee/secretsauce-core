"""Outside-in: the AI Call Log must account for every token the provider bills.

Runs the production app (build_app + lifespan + httpx). Only the provider's HTTP
endpoint is replaced; for Gemini the real google-genai SDK parses the stubbed
REST body, so usage parsing runs exactly as in production.
"""
import json

import httpx
import pytest

from test_ai_call_log_runtime import stub_provider_transport
from test_ui_household_runtime import runtime

DRAFT = {"title": "Imported Soup", "ingredients": [{"name": "Leek"}], "steps": [{"instruction": "Simmer."}]}

# generateContent REST body for a thinking model: totalTokenCount covers prompt,
# visible output and thoughts; thoughts are billed at the output rate.
GEMINI_USAGE = {
    "promptTokenCount": 4213,
    "candidatesTokenCount": 612,
    "thoughtsTokenCount": 1850,
    "totalTokenCount": 4213 + 612 + 1850,
    "promptTokensDetails": [{"modality": "TEXT", "tokenCount": 4213}],
}


def _gemini_generate_content(request: httpx.Request) -> httpx.Response:
    assert request.url.path.endswith(":generateContent"), request.url
    return httpx.Response(200, json={
        "candidates": [{
            "content": {"role": "model", "parts": [{"text": json.dumps(DRAFT)}]},
            "finishReason": "STOP",
            "index": 0,
        }],
        "usageMetadata": GEMINI_USAGE,
        "modelVersion": "gemini-3.8-flash",
        "responseId": "stub",
    })


def stub_gemini_transport(monkeypatch, handler=_gemini_generate_content) -> None:
    """Give every genai.Client an httpx client whose transport is `handler`."""
    from google import genai
    from google.genai import types

    real_client = genai.Client

    def client_with_stub_transport(**kwargs):
        http_options = types.HttpOptions(
            httpx_async_client=httpx.AsyncClient(transport=httpx.MockTransport(handler))
        )
        return real_client(**kwargs, http_options=http_options)

    monkeypatch.setattr(genai, "Client", client_with_stub_transport)


async def _usage(client) -> dict:
    response = await client.get("/api/x/core-ai-provider/usage")
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.parametrize("route, body", [
    ("parse-text", {"text": "Leek soup: simmer leeks."}),
    ("parse-image", {"image_base64": "aGVsbG8=", "mime_type": "image/jpeg"}),
])
async def test_gemini_recipe_import_logs_every_billed_token(tmp_path, monkeypatch, route, body):
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        await _configure_gemini(client)

        response = await client.post(f"/api/x/core-recipe-importer/{route}", json=body)
        assert response.status_code == 200, response.text

        [row] = (await _usage(client))["recent_calls"]
        logged = row["input_tokens"] + row["output_tokens"]
        assert logged == GEMINI_USAGE["totalTokenCount"], (
            f"logged in={row['input_tokens']} out={row['output_tokens']} (sum {logged}) "
            f"but Gemini billed {GEMINI_USAGE['totalTokenCount']}"
        )
        assert row["output_tokens"] == GEMINI_USAGE["candidatesTokenCount"] + GEMINI_USAGE["thoughtsTokenCount"]


async def _configure_gemini(client) -> None:
    response = await client.put(
        "/api/x/core-ai-provider/settings",
        json={"provider": "gemini", "gemini_api_key": "test-key"},
    )
    assert response.status_code == 200, response.text


async def test_billed_gemini_call_with_unreadable_answer_still_logs_its_tokens(tmp_path, monkeypatch):
    def truncated_answer(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={
            "candidates": [{
                "content": {"role": "model", "parts": [{"text": '{"title": "Imported So'}]},
                "finishReason": "MAX_TOKENS",
                "index": 0,
            }],
            "usageMetadata": GEMINI_USAGE,
        })

    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch, truncated_answer)
        response = await client.put("/api/x/core-ai-provider/settings", json={
            "provider": "gemini", "gemini_api_key": "test-key",
            "prices": {"gemini-3.8-flash": {"input": 1.0, "output": 10.0}},
        })
        assert response.status_code == 200, response.text

        response = await client.post("/api/x/core-recipe-importer/parse-text", json={"text": "Leek soup"})
        assert response.status_code == 500, response.text

        [row] = (await _usage(client))["recent_calls"]
        assert row["status"] == "error"
        assert row["input_tokens"] + row["output_tokens"] == GEMINI_USAGE["totalTokenCount"]
        billed_out = GEMINI_USAGE["candidatesTokenCount"] + GEMINI_USAGE["thoughtsTokenCount"]
        assert row["estimated_cost_usd"] == round((GEMINI_USAGE["promptTokenCount"] * 1.0 + billed_out * 10.0) / 1_000_000, 6)


# OpenRouter chat completion usage: completion_tokens already include reasoning,
# and `cost` is what OpenRouter charged, in credits (USD).
OPENROUTER_USAGE = {
    "prompt_tokens": 4213,
    "completion_tokens": 2462,
    "total_tokens": 6675,
    "prompt_tokens_details": {"cached_tokens": 0},
    "completion_tokens_details": {"reasoning_tokens": 1850},
    "cost": 0.0123,
}


def _openrouter_chat_completion(request: httpx.Request) -> httpx.Response:
    assert request.url.path.endswith("/chat/completions"), request.url
    return httpx.Response(200, json={
        "choices": [{"message": {"role": "assistant", "content": json.dumps(DRAFT)}, "finish_reason": "stop"}],
        "usage": OPENROUTER_USAGE,
    })


async def test_openrouter_recipe_import_logs_the_cost_openrouter_reports(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        stub_provider_transport(monkeypatch, app, _openrouter_chat_completion)
        response = await client.put("/api/x/core-ai-provider/settings", json={
            "provider": "openrouter",
            "openrouter_api_key": "test-key",
            "models": {"default": "google/gemini-3-flash-preview"},
        })
        assert response.status_code == 200, response.text

        response = await client.post("/api/x/core-recipe-importer/parse-text", json={"text": "Leek soup"})
        assert response.status_code == 200, response.text

        usage = await _usage(client)
        [row] = usage["recent_calls"]
        assert (row["input_tokens"], row["output_tokens"]) == (4213, 2462)
        assert row["estimated_cost_usd"] == OPENROUTER_USAGE["cost"]
        assert usage["month_cost_usd"] == OPENROUTER_USAGE["cost"]
