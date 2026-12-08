"""Outside-in: an AI Call is priced from the household's own price, else OpenRouter's public price list.

Runs the production app; only outbound HTTP is stubbed: Gemini through its SDK
(see test_ai_usage_accounting_runtime), and the plugin's own httpx calls, which
serve a recorded copy of OpenRouter's /api/v1/models. Prices are USD per 1M tokens.
"""
import json
from pathlib import Path

import httpx
import pytest

from secretsauce.testing import make_kernel
from test_ai_call_log_runtime import _eventually, stub_provider_transport
from test_ai_usage_accounting_runtime import GEMINI_USAGE, _usage, stub_gemini_transport
from test_ui_household_runtime import runtime

PRICE_LIST_URL = "https://openrouter.ai/api/v1/models"
# Recorded from GET https://openrouter.ai/api/v1/models on 2026-12-08: 4 of its 471 models,
# including a router model whose price is listed as -1.
RECORDED_PRICE_LIST = json.loads((Path(__file__).parent / "fixtures" / "openrouter-models.json").read_text(encoding="utf-8"))

BILLED_IN = GEMINI_USAGE["promptTokenCount"]
BILLED_OUT = GEMINI_USAGE["candidatesTokenCount"] + GEMINI_USAGE["thoughtsTokenCount"]


def _cost(input_price: float, output_price: float) -> float:
    return round((BILLED_IN * input_price + BILLED_OUT * output_price) / 1_000_000, 6)


class PriceListServer:
    """Stands in for openrouter.ai and counts how often the price list is downloaded."""

    def __init__(self, status: int = 200, body: object = RECORDED_PRICE_LIST):
        self.status, self.body, self.downloads = status, body, 0

    def __call__(self, request: httpx.Request) -> httpx.Response:
        assert (request.method, str(request.url)) == ("GET", PRICE_LIST_URL), request
        self.downloads += 1
        if isinstance(self.body, str):
            return httpx.Response(self.status, text=self.body)
        return httpx.Response(self.status, json=self.body)


async def _prices(client) -> dict:
    response = await client.get("/api/x/core-ai-provider/prices")
    assert response.status_code == 200, response.text
    return response.json()


async def serve_price_list(monkeypatch, app, client, server: PriceListServer | None = None) -> PriceListServer:
    """Point the plugin at a recorded OpenRouter price list, and wait until its job has downloaded it."""
    server = server or PriceListServer()
    monkeypatch.setenv("SECRETSAUCE_AI_PRICE_LIST_URL", PRICE_LIST_URL)
    stub_provider_transport(monkeypatch, app, server)

    async def downloaded():
        return (await _prices(client))["updated_at"]

    await _eventually(downloaded)
    return server


async def _put_settings(client, **settings):
    return await client.put(
        "/api/x/core-ai-provider/settings",
        json={"provider": "gemini", "gemini_api_key": "test-key", **settings},
    )


async def _import_one_recipe(client) -> dict:
    response = await client.post("/api/x/core-recipe-importer/parse-text", json={"text": "Leek soup"})
    assert response.status_code == 200, response.text
    [row] = (await _usage(client))["recent_calls"]
    return row


async def test_direct_gemini_call_is_priced_from_openrouters_price_list(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        assert (await _put_settings(client, models={"default": "gemini-3.5-flash-lite"})).status_code == 200
        await serve_price_list(monkeypatch, app, client)

        row = await _import_one_recipe(client)

        assert row["estimated_cost_usd"] == _cost(0.30, 2.50)


async def test_price_set_in_ai_settings_overrides_the_price_list(tmp_path, monkeypatch):
    prices = {"gemini-3.8-flash": {"input": 1.0, "output": 10.0}}
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        await serve_price_list(monkeypatch, app, client)
        response = await _put_settings(client, prices=prices)
        assert response.status_code == 200, response.text
        assert response.json()["prices"] == prices
        assert (await client.get("/api/x/core-ai-provider/settings")).json()["prices"] == prices

        row = await _import_one_recipe(client)

        assert row["estimated_cost_usd"] == _cost(1.0, 10.0)
        assert (await _usage(client))["month_cost_usd"] == round(_cost(1.0, 10.0), 4)


async def test_call_to_a_model_the_price_list_lacks_is_logged_without_a_cost(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        assert (await _put_settings(client, models={"default": "gemini-lab-experiment"})).status_code == 200
        await serve_price_list(monkeypatch, app, client)

        row = await _import_one_recipe(client)

        assert row["estimated_cost_usd"] is None
        assert (row["input_tokens"], row["output_tokens"]) == (BILLED_IN, BILLED_OUT)
        usage = await _usage(client)
        assert usage["month_unpriced_calls"] == 1
        assert usage["month_cost_usd"] == 0.0
        assert usage["total_cost_usd"] == 0.0
        assert usage["breakdown_by_plugin"] == [
            {"calling_plugin": "core-recipe-importer", "cost": 0.0, "call_count": 1}
        ]


@pytest.mark.parametrize("prices", [
    "cheap",
    {"gemini-3.8-flash": {"input": -1, "output": 3}},
    {"gemini-3.8-flash": {"input": "free", "output": 3}},
    {"gemini-3.8-flash": {"input": True, "output": 3}},
    {"gemini-3.8-flash": {"input": 1}},
    {"gemini-3.8-flash": 1.5},
    {" ": {"input": 1, "output": 3}},
])
async def test_invalid_prices_are_rejected_and_nothing_is_saved(tmp_path, prices):
    async with runtime(tmp_path) as (app, client):
        assert (await _put_settings(client, monthly_budget=10.0)).status_code == 200
        before = (await client.get("/api/x/core-ai-provider/settings")).json()

        response = await _put_settings(client, monthly_budget=99.0, prices=prices)

        assert response.status_code == 422, response.text
        assert response.json()["error"]["code"] == "validation"
        assert (await client.get("/api/x/core-ai-provider/settings")).json() == before


@pytest.mark.parametrize("provider, models, defaults", [
    ("gemini", {"default": "gemini-3.8-flash", "lab": "gemini-lab-experiment"},
     {"gemini-3.8-flash": {"input": 0.825, "output": 4.125}, "gemini-lab-experiment": None}),
    ("openai", {"default": "gpt-4o-mini"},
     {"gpt-4o-mini": {"input": 0.15, "output": 0.6}}),
    # Router models list a price of -1 (it depends on the model they pick), so they have none.
    ("openrouter", {"default": "openai/gpt-4o-mini", "auto": "~unbiased/pareto-latest"},
     {"openai/gpt-4o-mini": {"input": 0.15, "output": 0.6}, "~unbiased/pareto-latest": None}),
])
async def test_prices_route_gives_each_configured_model_its_openrouter_price(tmp_path, monkeypatch, provider, models, defaults):
    async with runtime(tmp_path) as (app, client):
        response = await client.put("/api/x/core-ai-provider/settings", json={"provider": provider, "models": models})
        assert response.status_code == 200, response.text
        await serve_price_list(monkeypatch, app, client)

        prices = await _prices(client)

        assert prices["source"] == "openrouter"
        assert prices["defaults"] == defaults


async def test_price_list_is_downloaded_once_not_on_every_request(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        await _put_settings(client)
        server = await serve_price_list(monkeypatch, app, client)

        for _ in range(3):
            await _prices(client)
        await _import_one_recipe(client)

        assert server.downloads == 1


async def test_nothing_is_downloaded_when_the_price_list_url_is_empty(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        server = PriceListServer()
        stub_provider_transport(monkeypatch, app, server)  # SECRETSAUCE_AI_PRICE_LIST_URL stays "" (conftest)

        prices = await _prices(client)

        assert prices["updated_at"] is None
        assert prices["defaults"] == {"gemini-3.8-flash": None}
        assert server.downloads == 0


@pytest.mark.parametrize("failing", [
    PriceListServer(status=503, body={"error": "unavailable"}),
    PriceListServer(body="<html>not json</html>"),
    PriceListServer(body={"data": [m for m in RECORDED_PRICE_LIST["data"] if m["id"] == "~unbiased/pareto-latest"]}),
])
async def test_failed_download_keeps_the_previous_price_list(tmp_path, monkeypatch, failing):
    monkeypatch.setenv("SECRETSAUCE_AI_PRICE_LIST_URL", PRICE_LIST_URL)
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")
        await svc.update_settings({"models": {"default": "gemini-3.8-flash"}})
        transport = {"handler": PriceListServer()}

        class _StubbedHttpx:
            @staticmethod
            def AsyncClient(**kwargs):
                return httpx.AsyncClient(transport=httpx.MockTransport(lambda r: transport["handler"](r)), **kwargs)

        monkeypatch.setitem(type(svc).complete.__globals__, "httpx", _StubbedHttpx)
        await svc.refresh_price_list()
        before = (await svc.price_for("gemini-3.8-flash"), await svc.price_list_updated_at())

        transport["handler"] = failing
        with pytest.raises(Exception):
            await svc.refresh_price_list()

        assert (await svc.price_for("gemini-3.8-flash"), await svc.price_list_updated_at()) == before
        assert before[0] == {"input": 0.825, "output": 4.125}
