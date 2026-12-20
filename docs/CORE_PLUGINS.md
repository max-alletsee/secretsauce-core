# Core Plugins Reference

SecretSauce Core ships with a suite of built-in plugins running in-process with the FastAPI kernel and Vue 3 frontend shell. All core plugins strictly follow the `core-` naming standard across directory names, manifest metadata, API route prefixes, and SQLite database tables.

---

## 1. Core Plugin Standard & Conventions

All core plugins located at `secretsauce/plugins/core/` follow uniform architectural rules:

1. **Directory Name:** `secretsauce/plugins/core/core-<name>/`
2. **Plugin ID & Name:** `PLUGIN["id"] = "core-<name>"`, `PLUGIN["name"] = "core-<name>"`
3. **Core Flag:** `PLUGIN["core"] = True`
4. **Route Prefix:** `/api/x/core-<name>`
5. **Database Tables:** `plugin_core_<name>_*`
6. **Frontend Package:** `@secretsauce/plugin-core-<name>`
7. **Bundle Output:** `<plugin>/ui/dist/` copied to `<plugin>/ui.js` and `<plugin>/ui.css`

### Active Core Plugins Catalog

| Plugin ID | Description | Dependencies | Table(s) |
|---|---|---|---|
| `core-recipes` | Base recipes repository, scaling, tags, and multilingual groups | None | (Core noun tables) |
| `core-members` | Household members, avatar management, and dietary restrictions | None | (Core noun tables) |
| `core-timeline` | Live vertical day feed, default/extra/skipped day slots, meal dialogs, and cooked status tracking | None | `plugin_core_timeline_day_slots` plus core `timeline_entries` noun table |
| `core-ratings` | Household member upvotes/downvotes on cooked Timeline Entries, recipe score mirroring and the recipe list's "Top rated" sort | None | `plugin_core_ratings_scores` |
| `core-recurring` | Weekly recurring meal rules (recipes and notes) with explicit timeline approval | `core-timeline?` (optional) | `plugin_core_recurring_rules`, `plugin_core_recurring_materialized` |
| `core-shortlist` | Household recipe shortlist / favorites filter | None | `plugin_core_shortlist_entries` |
| `core-units` | Unit conversion and measurement standardization engine | None | In-memory unit tables |
| `core-ai-provider` | Multi-LLM provider driver (Gemini, OpenAI, OpenRouter), budget controls & usage tracking | None | `plugin_core_ai_provider_usage` |
| `core-recipe-importer` | AI-assisted extraction from Web URLs, raw text, or photos | `core-ai-provider` | `plugin_core_recipe_importer_history` |
| `core-translator` | Multilingual recipe translation preserving measurements and terminology | `core-ai-provider` | `plugin_core_translator_history` |
| `core-meal-planner-ai` | Smart meal candidate suggestion pool generation without locking schedule | `core-ai-provider` | `plugin_core_meal_planner_plans`, `plugin_core_meal_planner_suggestions` |
| `core-customize-recipe` | Flexible AI and unit-aware recipe customization with inline diffing and customizable shorthand prompts | `core-ai-provider`, `core-units?` (optional) | None (plugin config) |
| `core-shopping-list` | Dynamic shopping list aggregation with serving scaling, staples, and manual items | None | `plugin_core_shopping_list_staples`, `plugin_core_shopping_list_items`, `plugin_core_shopping_list_checked_state` |

---

## UI and scheduling contracts

Core UI plugins use the host's global PrimeVue controls and shared `ss` context (see [Shell Architecture](SHELL_ARCHITECTURE.md) and [Plugin Developer Guide](PLUGIN_DEVELOPER_GUIDE.md)); they do not install private design systems. All four light presets cover recipe list/detail/editor/import, Timeline dialogs and inline cooked ratings, Shopping, and Settings/member/recurring forms.

- **Recipes:** card/grid search and shortlist filter, real ingredient/step editors, explicit recipe intents, AI extraction preview before saving. Shortlist controls do not accidentally navigate the card. Cover images use the assets API with `entity_type=recipe`, the recipe **group id** as `entity_id`, and `slot=cover`. Editor/detail/list resolve cover metadata instead of assuming a `cover_asset_id` Recipe API field. Save a new recipe before adding its cover; uploads save immediately and independently of form edits. Optional media loading falls back to recipe text when asset metadata is unavailable offline. Recipe-group deletion and normal asset GC retain their existing cleanup responsibilities.
- **Members:** picker in the header and reactive Settings section with editable portion size/preferences; no custom color picker. Avatars derive a stable palette color from member ids; stored `avatar_color` remains accepted for backward compatibility. The final member cannot be deleted (409).
- **Timeline:** initially today−2 through today+6, with expandable past summaries (`✓` prefix on cooked meals and 4-day backward step via `"Show 4 earlier days"`), explicit earlier/more controls, ordered household slots, additional day-only slots, skipped empty defaults, and inline Add meal/Add another meal (defaulting to `status: 'cooked'` when adding on a past day and `'planned'` on today/future days). Recipe search, shortlist, servings and quick notes share the Add dialog. Cooked status (`Mark as cooked` / `Unmark as cooked`), moving entries across days and Meal Slots (`Move meal` with inline calendar, dynamic slot occupancy dot, un-skipping skipped slots, and past/future cooked status defaults), recurrence badges, and inline member **Ratings** (`timeline.entry.footer` on cooked entries) are rendered directly on Timeline Entry cards. Legacy strings map case-insensitively to canonical ids first, then labels; unmatched strings remain visible in synthetic slots. Household/event/slot changes refresh the feed; large windows use bounded API chunks. Phone planning widgets are collapsed accordion panels, not a column crowding the feed.
- **Day slots:** schema 1 stores overrides keyed by `(date, meal_type)`; defaults come from household configuration. `core-timeline` registers a `TimelineSlotsService` as `ctx.services.get('core-timeline')`, exposing `slots_for(from_date, to_date, conn=None)`. Slots are `{ id, label, kind: 'default' | 'extra', skipped }`. HTTP routes require a session cookie, validate strict ISO dates and ranges up to 92 inclusive days, and push `core-timeline:slots-changed` only after commit. See [API Reference](API_REFERENCE.md) for write conflicts and deletion semantics.
- **Recurring:** schema 3 supports both recipe rules and note rules (`entry_type = 'recipe' | 'note'`) with customizable `servings` (defaulting to the total `serving_ratio` across household members). Rules do not automatically insert `schedule_entries` and there is no background loop. Instead, `core-recurring` mounts `RecurringMealsWidget` in `timeline.sidebar` (to view, create, edit, and delete rules) and renders pending occurrences as inline ghost suggestions in `timeline.slot.suggestions` for today and future unskipped slots (`GET /api/x/core-recurring/suggestions`). Users explicitly approve (`POST /api/x/core-recurring/rules/{id}/approve`) or dismiss (`POST /api/x/core-recurring/rules/{id}/dismiss`) each occurrence; approved entries keep `origin = 'plugin:core-recurring'` and the `pi-replay` badge, stay marked as handled if later removed from the timeline, and remain untouched if the rule is later edited or deleted. Editing a rule clears future dismissals (`date >= today`) so the updated rule is suggested on upcoming dates.

These behaviors are covered by real lifespan/HTTP/background tests and compiled-bundle browser tests; the theme matrix also checks page/console errors and 390px overflow.

---

## 2. AI & Productivity Plugins

### 2.1 `core-ai-provider`

Unified AI abstraction service registered as `k.services.get("core-ai-provider")`.

#### Capabilities
- **Multi-Driver Architecture:**
  - `gemini`: Native SDK integration using `google.genai` (`google-genai>=1.0.0`), default model: `gemini-3.8-flash`.
  - `openai`: Direct JSON Schema structured output with `gpt-4o-mini` or custom models.
  - `openrouter`: Flexible multi-model gateway via OpenRouter HTTP API.
- **Unified Interface:**
  ```python
  await ai_svc.complete(
      schema=MyPydanticModel,
      prompt="Extract recipe details...",
      images=[{"base64": "...", "mime_type": "image/jpeg"}], # optional multimodal input
      call_type="recipe_import",
      calling_plugin="core-recipe-importer",
  )
  ```
- **Usage & Budget Controls:**
  - Records every AI Call in `plugin_core_ai_provider_usage`: billed input and output tokens (Gemini thinking tokens count as output), cost in USD, model, status, timestamp and calling plugin. A call that was billed but whose answer couldn't be parsed is still logged with its tokens and cost, as `error`.
  - Cost is what the provider reports (OpenRouter), else tokens × the Model's price: the household's own `prices` setting, else OpenRouter's list price for it, also when Gemini or OpenAI serve the Model directly (`gemini-3.8-flash` is looked up as `google/gemini-3.8-flash`, `gpt-4o-mini` as `openai/gpt-4o-mini`). A Model with no price is logged with a `NULL` cost and counted in `month_unpriced_calls` instead of as $0.
  - The price list is OpenRouter's public `GET https://openrouter.ai/api/v1/models` (no key; USD per token), kept in `plugin_core_ai_provider_price_list`. A `refresh-prices` job downloads it when it is missing or older than a day, checked at startup, on `GET /prices` and after AI Calls; a failed download keeps the previous list. Set `SECRETSAUCE_AI_PRICE_LIST_URL` to another URL, or to an empty value to never download it (the test suites do).
  - Optional monthly budget enforcement (`enforce_budget = True`, `monthly_budget = 10.00`). If monthly usage exceeds budget, requests raise HTTP 402 / `BudgetExceededError`. Unpriced calls don't count toward the budget.
  - Each AI Call may take up to 90 seconds (`AI_CALL_TIMEOUT_SECONDS`); a longer one is logged as `error` and fails with HTTP 504 `ai_timeout`. The shell's API client gives up after 30 seconds, so UI code that calls an AI route passes `{ timeoutMs: AI_REQUEST_TIMEOUT_MS }` (from `@secretsauce/ui`) to `ss.api.post`.

#### Endpoints
- `GET /api/x/core-ai-provider/settings`: Retrieve active AI provider, models, own `prices` and budget configuration.
- `PUT /api/x/core-ai-provider/settings`: Update settings (active provider, api keys, models, `prices` as `{model: {input, output}}` in USD per 1M tokens, budget caps).
- `GET /api/x/core-ai-provider/prices`: OpenRouter's price for each configured Model, `{source: "openrouter", updated_at, defaults: {model: {input, output} | null}}`.
- `GET /api/x/core-ai-provider/usage`: Aggregate cost and tokens, `month_unpriced_calls`, cost per plugin and the 20 most recent AI Calls.
- `POST /api/x/core-ai-provider/test`: Validate provider connectivity with a ping prompt.

---

### 2.2 `core-recipe-importer`

Extracts structured recipes from unstructured inputs and automatically drafts or saves them to the recipe noun.

#### Features
- **URL Scraper & Parser:** Fetches webpage HTML, cleans scripts and styles, and uses AI schema completion to extract structured ingredients, steps, and metadata.
- **Raw Text Parser:** Parses free-form text, emails, or pasted notes into standardized recipes.
- **Image / OCR Parser:** Analyzes cookbook photos, screenshots, and handwritten recipe cards using multimodal vision models.
- **Background Jobs:** Long-running web scraping can run asynchronously via `ctx.jobs.register("import-url")`.

#### Endpoints
- `POST /api/x/core-recipe-importer/parse-url`: `{ url: str, auto_save?: bool }`
- `POST /api/x/core-recipe-importer/parse-text`: `{ text: str, auto_save?: bool }`
- `POST /api/x/core-recipe-importer/parse-image`: `{ image_base64: str, mime_type?: str, auto_save?: bool }`
- `GET /api/x/core-recipe-importer/history`: Audit log of previous imports.

---

### 2.3 `core-translator`

Provides multilingual recipe localization while maintaining recipe group linkage.

#### Features
- **Recipe Group Synced Localization:** Recipes in SecretSauce belong to a `group_id`. Translations are saved under the *same* `group_id` with a distinct `language` code (e.g., `es`, `fr`, `de`), allowing members to toggle between languages seamlessly.
- **Accurate Culinary Translation:** Preserves metric/imperial units and culinary terms.
- **Background Bulk Translation:** Includes `translate-all` and `translate-recipe` background jobs.

#### Endpoints
- `POST /api/x/core-translator/translate`: `{ recipe_id: str, target_language: str }`
- `POST /api/x/core-translator/translate-all`: `{ target_language: str }`
- `GET /api/x/core-translator/history`: Translation execution log.

---

### 2.4 `core-meal-planner-ai`

AI-assisted meal planning that honors household restrictions and creates flexible candidate pools.

#### Design Principles
- **Unassigned Candidate Suggestion Pool:** The planner **does not** automatically lock meals to fixed calendar dates. Instead, it generates an unassigned candidate pool of suggestions.
- **Family Context Aware:** Reads library recipes and member dietary restrictions to formulate suggestions with explicit reasoning and confidence scores.
- **Explicit User Commitment:** Users review candidate cards in the candidate pool, choose an assigned date / meal slot, and click "Add to Schedule", which commits the entry into `schedule_entries`.
- **Dismissal Flow:** Users can dismiss unsuited suggestions.

#### Endpoints
- `POST /api/x/core-meal-planner-ai/generate`: `{ days?: int, meal_types?: str[], start_date?: str, prompt?: str } (default meal types: `["dinner"]`)`. Start dates and resulting horizons are validated before outbound AI work or persistence.
- `GET /api/x/core-meal-planner-ai/plans`: List past meal plan runs.
- `GET /api/x/core-meal-planner-ai/plans/{plan_id}`: Inspect specific plan suggestions.
- `POST /api/x/core-meal-planner-ai/suggestions/{id}/accept`: `{ date: str, meal_type: str, servings?: float }`
- `POST /api/x/core-meal-planner-ai/suggestions/{id}/dismiss`: Dismiss suggestion.

The planner widget resolves the selected day's Timeline slots (including dates outside its initial loaded window), uses canonical slot ids, refreshes on slot changes, and excludes skipped slots. Acceptance remains atomic and single-use. The **Meal slot** used to generate suggestions lists every household default slot plus today's extra slots; because a plan spans several days, a default slot skipped only today stays a choice.

---

### 2.5 `core-shopping-list`

Dynamic shopping list aggregator aggregating scheduled meals, servings scaling, pantry staples, and custom manual items.

#### Features
- **Serving-Scaled Meal Aggregation:**
  - Inspects scheduled meals across a date range (`from_date` to `to_date`).
  - Fetches recipe ingredients and multiplies quantities by `servings_override / default_servings`.
  - Aggregates duplicate ingredients across meals into a single entry with combined quantity and itemized source breakdowns.
- **Pantry Staples Engine:**
  - Maintains household pantry staples in `plugin_core_shopping_list_staples`.
  - Staples with `always_include = 1` are automatically injected into the shopping list.
- **Categorization:** Categorizes items into `Produce`, `Dairy & Eggs`, `Meat & Seafood`, `Pantry`, `Bakery`, and `Other`.
- **Idempotent Checkbox Toggling:**
  - Checkbox states are stored by item key in `plugin_core_shopping_list_checked_state`.
  - Toggles use idempotent POST requests compatible with offline outbox queuing.
- **Manual Items:** Users can add and remove one-off ad-hoc items.

#### Endpoints
- `GET /api/x/core-shopping-list`: Query aggregated list (`?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD`).
- `POST /api/x/core-shopping-list/toggle`: Idempotent toggle (`{ key: str, checked: bool }`).
- `GET /api/x/core-shopping-list/staples`: List pantry staples.
- `POST /api/x/core-shopping-list/staples`: Create pantry staple (`{ name, default_quantity, unit, always_include }`).
- `DELETE /api/x/core-shopping-list/staples/{id}`: Delete pantry staple.
- `POST /api/x/core-shopping-list/items`: Add manual shopping item.
- `DELETE /api/x/core-shopping-list/items/{id}`: Remove manual item.
