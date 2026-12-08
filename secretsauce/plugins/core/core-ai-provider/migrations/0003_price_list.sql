-- The last OpenRouter price list downloaded, the default price of every Model it lists.
CREATE TABLE IF NOT EXISTS plugin_core_ai_provider_price_list (
    model TEXT PRIMARY KEY,               -- OpenRouter model id, e.g. google/gemini-3.8-flash
    input_usd_per_mtok REAL NOT NULL,
    output_usd_per_mtok REAL NOT NULL,
    fetched_at TEXT NOT NULL
);
