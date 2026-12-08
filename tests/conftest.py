import pytest


@pytest.fixture(autouse=True)
def _no_price_list_downloads(monkeypatch):
    """No test downloads OpenRouter's real price list; tests that need one serve a recorded copy."""
    monkeypatch.setenv("SECRETSAUCE_AI_PRICE_LIST_URL", "")
