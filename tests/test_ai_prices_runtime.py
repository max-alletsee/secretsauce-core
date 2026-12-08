"""Outside-in: the AI Call Log prices each call from the household's prices or the built-in ones.

Runs the production app; only Gemini's HTTP endpoint is stubbed (see
test_ai_usage_accounting_runtime). Prices are USD per 1M tokens.
"""
import pytest

from secretsauce.testing import make_kernel
from test_ai_usage_accounting_runtime import GEMINI_USAGE, _usage, stub_gemini_transport
from test_ui_household_runtime import runtime

BILLED_IN = GEMINI_USAGE["promptTokenCount"]
BILLED_OUT = GEMINI_USAGE["candidatesTokenCount"] + GEMINI_USAGE["thoughtsTokenCount"]


def _cost(input_price: float, output_price: float) -> float:
    return round((BILLED_IN * input_price + BILLED_OUT * output_price) / 1_000_000, 6)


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


async def test_call_is_priced_from_the_built_in_price_of_its_model(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        assert (await _put_settings(client, models={"default": "gemini-3.5-flash-lite"})).status_code == 200

        row = await _import_one_recipe(client)

        assert row["estimated_cost_usd"] == _cost(0.30, 2.50)


async def test_price_set_in_ai_settings_overrides_the_built_in_price(tmp_path, monkeypatch):
    prices = {"gemini-3.8-flash": {"input": 1.0, "output": 10.0}}
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        response = await _put_settings(client, prices=prices)
        assert response.status_code == 200, response.text
        assert response.json()["prices"] == prices
        assert (await client.get("/api/x/core-ai-provider/settings")).json()["prices"] == prices

        row = await _import_one_recipe(client)

        assert row["estimated_cost_usd"] == _cost(1.0, 10.0)
        assert (await _usage(client))["month_cost_usd"] == round(_cost(1.0, 10.0), 4)


async def test_call_to_a_model_without_a_price_is_logged_without_a_cost(tmp_path, monkeypatch):
    async with runtime(tmp_path) as (app, client):
        stub_gemini_transport(monkeypatch)
        assert (await _put_settings(client, models={"default": "gemini-lab-experiment"})).status_code == 200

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


async def test_prices_route_lists_todays_built_in_prices(tmp_path):
    async with runtime(tmp_path) as (app, client):
        response = await client.get("/api/x/core-ai-provider/prices")
        assert response.status_code == 200, response.text
        built_in = response.json()["built_in"]
        assert built_in["gemini-3.5-flash-lite"] == {"input": 0.30, "output": 2.50}
        assert built_in["gpt-4o-mini"] == {"input": 0.15, "output": 0.60}
        assert set(built_in["gemini-3.8-flash"]) == {"input", "output"}


async def test_built_in_price_follows_the_published_price_change(tmp_path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        svc = k.services.get("core-ai-provider")
        assert await svc.price_for("gemini-3.8-flash", day="2026-12-31") == {"input": 0.75, "output": 3.75}
        assert await svc.price_for("gemini-3.8-flash", day="2027-01-01") == {"input": 1.50, "output": 7.50}
        assert await svc.price_for("gemini-lab-experiment", day="2027-01-01") is None

        await svc.update_settings({"prices": {"gemini-3.8-flash": {"input": 1.0, "output": 10.0}}})
        assert await svc.price_for("gemini-3.8-flash", day="2027-01-01") == {"input": 1.0, "output": 10.0}
