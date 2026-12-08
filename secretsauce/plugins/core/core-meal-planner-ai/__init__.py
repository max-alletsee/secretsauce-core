from datetime import date, datetime, timedelta, timezone
import json
import random
import re
from typing import Any
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, model_validator
from secretsauce.errors import ConflictError, NotFoundError, SecretSauceError
from secretsauce.plugins.context import PluginContext, current_ctx

MAX_DECISION_CHOICES = 255
RECENT_COOKED_DAYS = 10

PLUGIN = {
    "id": "core-meal-planner-ai",
    "name": "core-meal-planner-ai",
    "version": "1.0.0",
    "description": "Smart meal planning and candidate suggestion pool generation using AI and household preferences",
    "schema": 2,
    "requires": ["core-ai-provider", "core-timeline?"],
    "ui": "ui.js",
    "config_schema": {
        "type": "object",
        "properties": {
            "generate_model_key": {"type": "string", "default": "decision"},
            "condense_model_key": {"type": "string", "default": "default"},
        },
    },
}

router = APIRouter(prefix="/api/x/core-meal-planner-ai", tags=["core-meal-planner-ai"])


class AIUnavailableError(SecretSauceError):
    code = "unavailable"
    status_code = 503


class SuggestionSchema(BaseModel):
    recipe_id: str
    recipe_title: str
    meal_type: str = "dinner"
    suggested_date: str | None = None


class MealPlanSchema(BaseModel):
    title: str
    suggestions: list[SuggestionSchema] = Field(default_factory=list)


class CondensedInstructionsSchema(BaseModel):
    condensed_instructions: str


class GeneratePlanRequest(BaseModel):
    days: int = Field(default=7, ge=1, le=31)
    start_date: str | None = None
    prompt: str | None = None
    meal_types: list[str] = Field(default_factory=lambda: ["dinner"])

    @model_validator(mode="after")
    def validate_window(self):
        try:
            start = date.fromisoformat(self.start_date) if self.start_date is not None else date.today()
            if self.start_date is not None and start.isoformat() != self.start_date:
                raise ValueError()
            start + timedelta(days=self.days - 1)
        except (ValueError, OverflowError):
            raise ValueError("Expected an ISO calendar date and valid planning horizon") from None
        return self


class AcceptSuggestionRequest(BaseModel):
    date: str
    meal_type: str = "dinner"
    servings: float | None = None


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _extract_step_texts(steps: Any) -> list[str]:
    if isinstance(steps, str):
        try:
            steps = json.loads(steps)
        except Exception:
            steps = [steps] if steps.strip() else []
    if not isinstance(steps, list):
        return []
    texts: list[str] = []
    for step in steps:
        if isinstance(step, dict):
            raw = step.get("instruction") or step.get("text") or ""
        elif isinstance(step, str):
            raw = step
        else:
            raw = ""
        cleaned = re.sub(r"\s+", " ", str(raw)).strip()
        if cleaned:
            texts.append(cleaned)
    return texts


def _deterministic_condense_instructions(steps: Any, max_chars: int = 240) -> str:
    texts = _extract_step_texts(steps)
    if not texts:
        return ""
    joined = " ".join(texts)
    if len(joined) <= max_chars:
        return joined
    clipped = joined[: max_chars - 1].rsplit(" ", 1)[0].rstrip(" ,;:")
    return f"{clipped}…" if clipped else f"{joined[: max_chars - 1]}…"


def _total_cook_time_minutes(recipe: dict[str, Any]) -> int | None:
    total = recipe.get("total_time_minutes")
    if total is not None:
        try:
            val = int(total)
            if val > 0:
                return val
        except (TypeError, ValueError):
            pass
    prep = recipe.get("prep_time_minutes")
    cook = recipe.get("cook_time_minutes")
    parts: list[int] = []
    for raw in (prep, cook):
        if raw is not None:
            try:
                val = int(raw)
                if val > 0:
                    parts.append(val)
            except (TypeError, ValueError):
                pass
    return sum(parts) if parts else None


def _ingredient_names(recipe: dict[str, Any]) -> list[str]:
    ingredients = recipe.get("ingredients") or []
    if isinstance(ingredients, str):
        try:
            ingredients = json.loads(ingredients)
        except Exception:
            ingredients = []
    names: list[str] = []
    seen: set[str] = set()
    if isinstance(ingredients, list):
        for item in ingredients:
            if isinstance(item, dict):
                raw = item.get("name") or ""
            elif isinstance(item, str):
                raw = item
            else:
                raw = ""
            cleaned = re.sub(r"\s+", " ", str(raw)).strip()
            key = cleaned.lower()
            if cleaned and key not in seen:
                seen.add(key)
                names.append(cleaned)
    return names


def _format_recipe_decision_view(recipe: dict[str, Any], condensed_instructions: str | None) -> str:
    parts: list[str] = [str(recipe.get("title") or "").strip()]
    total_time = _total_cook_time_minutes(recipe)
    if total_time is not None:
        parts.append(f"{total_time} min")
    names = _ingredient_names(recipe)
    if names:
        parts.append(f"Ingredients: {', '.join(names)}")
    instructions = (condensed_instructions or "").strip()
    if instructions:
        parts.append(f"Instructions: {instructions}")
    return " | ".join(p for p in parts if p)


async def _complete_with_default_fallback(
    ctx: PluginContext, ai_svc: Any, model_key: str, **complete_kwargs: Any
) -> Any:
    """Ask `model_key` for a completion; if that call fails, ask the `default` model once.

    No retry when the failed call was already served by the default model: the key is
    `default`, isn't configured (the provider served `default`), or maps to the same model.
    """
    try:
        return await ai_svc.complete(model_key=model_key, **complete_kwargs)
    except Exception as exc:
        if not await _served_by_other_than_default(ai_svc, model_key):
            raise
        ctx.log.warning("Model key '%s' failed; falling back to the default model: %s", model_key, exc)
    return await ai_svc.complete(model_key="default", **complete_kwargs)


async def _served_by_other_than_default(ai_svc: Any, model_key: str) -> bool:
    if model_key == "default" or not hasattr(ai_svc, "get_model_definition"):
        return False
    chosen = await ai_svc.get_model_definition(model_key)
    default = await ai_svc.get_model_definition("default")
    return chosen is not None and chosen["model_class"] == "llm" and chosen["model"] != (default or {}).get("model")


def _rank_by_decision(
    answers: dict[str, Any], candidates: list[dict[str, Any]]
) -> list[tuple[dict[str, Any], float]]:
    """Candidates ordered by the decision model's probabilities, best first.

    Raises ValueError when the answer gives no candidate any weight, so the caller can fall back.
    """
    answer = answers.get("meal_choice") or {}
    raw_probs = answer.get("probabilities") or {}
    probs: dict[str, float] = {
        str(k): float(v) for k, v in raw_probs.items()
    } if isinstance(raw_probs, dict) else {}
    if not probs and answer.get("choice"):
        probs[str(answer["choice"])] = float(answer.get("confidence") or 1.0)
    if not any(probs.get(r["id"], 0.0) > 0 for r in candidates):
        raise ValueError("Decision answer chose none of the candidate recipes")
    return sorted(
        [(r, probs.get(r["id"], 0.0)) for r in candidates],
        key=lambda item: (-item[1], str(item[0].get("title", "")).lower(), item[0]["id"]),
    )


async def _suggestion(ctx: PluginContext, suggestion_id: str, conn: Any = None) -> dict[str, Any]:
    row = await ctx.db.read_one(
        "SELECT * FROM plugin_core_meal_planner_suggestions WHERE id = ?", (suggestion_id,), conn=conn
    )
    if row is None:
        raise NotFoundError("Suggestion not found")
    return dict(row)


async def _list_all_recipes(ctx: PluginContext) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    offset = 0
    page_size = 500
    while True:
        page = await ctx.recipes.list_recipes(limit=page_size, offset=offset)
        batch = page.get("items", []) if isinstance(page, dict) else list(page)
        items.extend(batch)
        total = page.get("total", len(items)) if isinstance(page, dict) else len(items)
        if not batch or len(items) >= total:
            break
        offset += len(batch)
    return items


async def _excluded_recipe_group_ids(ctx: PluginContext, today: date) -> set[str]:
    today_str = today.isoformat()
    cutoff_str = (today - timedelta(days=RECENT_COOKED_DAYS)).isoformat()
    rows = await ctx.db.read_all(
        """
        SELECT DISTINCT r.group_id
        FROM timeline_entries te
        JOIN recipes r ON r.id = te.recipe_id
        WHERE te.recipe_id IS NOT NULL
          AND (
            (te.status = 'planned' AND te.date >= ?)
            OR (te.status = 'cooked' AND te.date >= ?)
          )
        """,
        (today_str, cutoff_str),
    )
    return {row["group_id"] for row in rows if row.get("group_id")}


async def _enqueue_condense_job_if_needed(
    ctx: PluginContext, recipe_id: str, revision: int | None
) -> str | None:
    pending = await ctx.db.read_all(
        """
        SELECT input FROM jobs
        WHERE plugin_id = ? AND job_type = 'condense-recipe-instructions' AND status IN ('pending', 'running')
        """,
        (ctx.plugin_id,),
    )
    for row in pending:
        raw_input = row.get("input")
        try:
            parsed = json.loads(raw_input) if isinstance(raw_input, str) else raw_input
        except Exception:
            parsed = None
        if isinstance(parsed, dict) and parsed.get("recipe_id") == recipe_id:
            if revision is None or parsed.get("revision") == revision:
                return None
    return await ctx.jobs.create(
        "condense-recipe-instructions",
        {"recipe_id": recipe_id, "revision": revision},
    )


async def condense_recipe_instructions(
    ctx: PluginContext, recipe_id: str, expected_revision: int | None = None
) -> dict[str, Any]:
    try:
        recipe = await ctx.recipes.get_recipe(recipe_id)
    except NotFoundError:
        await ctx.db.write(
            "DELETE FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
            (recipe_id,),
        )
        return {"status": "deleted", "recipe_id": recipe_id}

    revision = int(recipe.get("revision", 1))
    step_texts = _extract_step_texts(recipe.get("steps"))
    if not step_texts:
        await ctx.db.write(
            "DELETE FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
            (recipe_id,),
        )
        return {"status": "empty", "recipe_id": recipe_id}

    cached = await ctx.db.read_one(
        "SELECT revision, condensed_instructions FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
        (recipe_id,),
    )
    if cached and int(cached["revision"]) == revision:
        return {
            "status": "cached",
            "recipe_id": recipe_id,
            "condensed_instructions": cached["condensed_instructions"],
        }

    ai_svc = ctx.services.get("core-ai-provider") or ctx.services.get("ai")
    if not ai_svc:
        return {"status": "skipped", "reason": "ai_unavailable", "recipe_id": recipe_id}

    language = recipe.get("language") or "en"
    steps_block = "\n".join(f"{i + 1}. {text}" for i, text in enumerate(step_texts))
    prompt = (
        f"Condense the following recipe instructions into 1-2 short, information-dense sentences "
        f"in language '{language}', capturing the main cooking methods, key steps, and complexity "
        "without repeating exact ingredient quantities.\n\n"
        f"Title: {recipe.get('title', '')}\n"
        f"Steps:\n{steps_block}"
    )

    condense_key = ctx.config.get("condense_model_key") or "default"
    try:
        result = await _complete_with_default_fallback(
            ctx,
            ai_svc,
            condense_key,
            schema=CondensedInstructionsSchema,
            prompt=prompt,
            call_type="recipe_condense_instructions",
            calling_plugin="core-meal-planner-ai",
        )
    except Exception as exc:
        ctx.log.info("Skipping instruction condensation for %s: %s", recipe_id, exc)
        return {"status": "skipped", "reason": str(exc), "recipe_id": recipe_id}

    if isinstance(result, str):
        result = json.loads(result)
    condensed = re.sub(r"\s+", " ", str(result.get("condensed_instructions") or "")).strip()
    if not condensed:
        condensed = _deterministic_condense_instructions(recipe.get("steps"))

    await ctx.db.write(
        """
        INSERT INTO plugin_core_meal_planner_condensed_instructions
        (recipe_id, revision, condensed_instructions, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(recipe_id) DO UPDATE SET
            revision = excluded.revision,
            condensed_instructions = excluded.condensed_instructions,
            updated_at = excluded.updated_at
        """,
        (recipe_id, revision, condensed, _now_iso()),
    )
    return {
        "status": "condensed",
        "recipe_id": recipe_id,
        "revision": revision,
        "condensed_instructions": condensed,
    }


async def _load_condensed_cache(
    ctx: PluginContext, recipe_ids: list[str]
) -> dict[str, dict[str, Any]]:
    if not recipe_ids:
        return {}
    placeholders = ",".join("?" * len(recipe_ids))
    rows = await ctx.db.read_all(
        f"SELECT recipe_id, revision, condensed_instructions "
        f"FROM plugin_core_meal_planner_condensed_instructions "
        f"WHERE recipe_id IN ({placeholders})",
        recipe_ids,
    )
    return {row["recipe_id"]: dict(row) for row in rows}


@router.post("/generate")
async def generate_plan_endpoint(req: GeneratePlanRequest, ctx: PluginContext = Depends(current_ctx)):
    ai_svc = ctx.services.get("core-ai-provider") or ctx.services.get("ai")
    if not ai_svc:
        raise AIUnavailableError("AI Provider service ('core-ai-provider') is not available")

    configured_key = ctx.config.get("generate_model_key") or "decision"
    model_def = (
        await ai_svc.get_model_definition(configured_key)
        if hasattr(ai_svc, "get_model_definition")
        else None
    )
    use_decision = model_def is not None and model_def.get("model_class") == "decision"
    mode = "decision" if use_decision else "llm"

    all_recipes = await _list_all_recipes(ctx)
    excluded_groups = await _excluded_recipe_group_ids(ctx, date.today())
    eligible_recipes = [r for r in all_recipes if r["group_id"] not in excluded_groups]

    now = _now_iso()
    if not eligible_recipes:
        empty_reason = "no_recipes" if not all_recipes else "all_excluded"
        message = (
            "Add some recipes to your library before generating meal suggestions."
            if empty_reason == "no_recipes"
            else f"All recipes are already planned for upcoming days or were cooked within the last {RECENT_COOKED_DAYS} days."
        )
        return {
            "id": None,
            "title": f"{req.days}-Day Meal Plan Candidates",
            "start_date": req.start_date,
            "prompt": req.prompt,
            "suggestions": [],
            "created_at": now,
            "mode": mode,
            "empty_reason": empty_reason,
            "message": message,
        }

    members_info = [
        {
            "name": m.get("name"),
            "dietary_restrictions": m.get("dietary_restrictions", []),
            "allergies": m.get("allergies", []),
            "disliked_ingredients": m.get("disliked_ingredients", []),
            "favorite_cuisines": m.get("favorite_cuisines", []),
        }
        for m in await ctx.members.list_members()
    ]

    primary_meal_type = req.meal_types[0] if req.meal_types else "dinner"
    plan_id = str(uuid.uuid4())
    saved_suggestions: list[dict[str, Any]] = []

    # Stays None when the decision model can't serve the plan; the LLM path below then
    # asks the default model.
    ranked_candidates: list[tuple[dict[str, Any], float]] | None = None
    if use_decision:
        if len(eligible_recipes) == 1:
            ranked_candidates = [(eligible_recipes[0], 1.0)]
        else:
            candidates = (
                random.sample(eligible_recipes, MAX_DECISION_CHOICES)
                if len(eligible_recipes) > MAX_DECISION_CHOICES
                else list(eligible_recipes)
            )
            cache = await _load_condensed_cache(ctx, [r["id"] for r in candidates])
            criteria: dict[str, str] = {}
            for recipe in candidates:
                cached_row = cache.get(recipe["id"])
                if cached_row and int(cached_row["revision"]) == int(recipe.get("revision", 1)):
                    condensed_text = cached_row["condensed_instructions"]
                else:
                    condensed_text = _deterministic_condense_instructions(recipe.get("steps"))
                    if _extract_step_texts(recipe.get("steps")):
                        await _enqueue_condense_job_if_needed(
                            ctx, recipe["id"], int(recipe.get("revision", 1))
                        )
                criteria[recipe["id"]] = _format_recipe_decision_view(recipe, condensed_text)

            state = {
                "meal_slots": req.meal_types,
                "days": req.days,
                "user_guidance": req.prompt or "",
                "household_members": members_info,
            }
            questions = {
                "meal_choice": {
                    "type": "choice",
                    "instructions": (
                        "Choose the best matching recipe for the household's meal plan "
                        "given the requested meal slot, user guidance, and household member preferences."
                    ),
                    "criteria": criteria,
                }
            }
            try:
                answers = await ai_svc.decide(
                    state=state,
                    questions=questions,
                    call_type="meal_plan_generate",
                    calling_plugin="core-meal-planner-ai",
                    model_key=configured_key,
                )
                ranked_candidates = _rank_by_decision(answers, candidates)
            except Exception as exc:
                ctx.log.warning(
                    "Decision model key '%s' failed; falling back to the default model: %s", configured_key, exc
                )

    if ranked_candidates is not None:
        title = f"{req.days}-Day Meal Plan Candidates"
        async with ctx.db.transaction() as tx:
            await tx.execute(
                """
                INSERT INTO plugin_core_meal_planner_plans (id, title, start_date, prompt, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (plan_id, title, req.start_date, req.prompt, now),
            )
            for idx, (recipe, prob) in enumerate(ranked_candidates):
                suggestion = {
                    "id": str(uuid.uuid4()),
                    "plan_id": plan_id,
                    "recipe_id": recipe["id"],
                    "recipe_title": recipe["title"],
                    "meal_type": primary_meal_type,
                    "suggested_date": None,
                    "reasoning": None,
                    "confidence": float(prob),
                    "status": "suggested",
                    "rank_order": idx,
                    "created_at": now,
                }
                await tx.execute(
                    """
                    INSERT INTO plugin_core_meal_planner_suggestions
                    (id, plan_id, recipe_id, recipe_title, meal_type, suggested_date, reasoning, confidence, status, rank_order, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    tuple(
                        suggestion[k]
                        for k in (
                            "id",
                            "plan_id",
                            "recipe_id",
                            "recipe_title",
                            "meal_type",
                            "suggested_date",
                            "reasoning",
                            "confidence",
                            "status",
                            "rank_order",
                            "created_at",
                        )
                    ),
                )
                saved_suggestions.append(suggestion)

        return {
            "id": plan_id,
            "title": title,
            "start_date": req.start_date,
            "prompt": req.prompt,
            "suggestions": saved_suggestions,
            "created_at": now,
            "mode": "decision",
        }

    # LLM path: an LLM key was chosen, the chosen key isn't configured, or the decision model failed.
    library = {r["id"]: r for r in eligible_recipes}
    recipes_summary = [
        {"id": r["id"], "title": r["title"], "tags": r.get("tags", [])} for r in eligible_recipes
    ]

    start = date.fromisoformat(req.start_date) if req.start_date else date.today()
    end = start + timedelta(days=req.days - 1)
    timeline = ctx.services.get("core-timeline")
    if timeline:
        resolved = await timeline.slots_for(start.isoformat(), end.isoformat())
        available_slots = {
            day: [slot["id"] for slot in slots if not slot["skipped"]]
            for day, slots in resolved.items()
        }
    else:
        defaults = [slot["id"] for slot in (await ctx.household.get_config())["meal_types"]]
        available_slots = {
            (start + timedelta(days=offset)).isoformat(): defaults for offset in range(req.days)
        }

    ai_prompt = (
        "You are an expert household meal planning assistant.\n"
        "Generate a candidate suggestion pool of meals. IMPORTANT: do not strictly lock meals to fixed dates; "
        "provide an unassigned candidate suggestion pool (suggested_date should be null/omitted) "
        "so the household can pick and schedule what fits best.\n\n"
        f"Planning parameters: {req.days} days, meal types: {req.meal_types}.\n"
        f"Available slots by date: {json.dumps(available_slots)}\n"
        f"User guidance: {req.prompt or 'None'}\n"
        f"Household members: {json.dumps(members_info)}\n"
        f"Available recipes in library: {json.dumps(recipes_summary)}\n\n"
        "Only suggest recipes from the library, by their id. "
        "Return structured meal plan candidates ordered from best match to least match."
    )

    # Pass a chosen LLM key even when it isn't defined: the provider then serves 'default'
    # itself and records that fallback in the AI Call Log.
    result = await _complete_with_default_fallback(
        ctx,
        ai_svc,
        "default" if use_decision else configured_key,
        schema=MealPlanSchema,
        prompt=ai_prompt,
        call_type="meal_plan_generate",
        calling_plugin="core-meal-planner-ai",
    )
    if not isinstance(result, dict):
        result = json.loads(result)

    title = result.get("title") or f"{req.days}-Day Meal Plan Candidates"

    async with ctx.db.transaction() as tx:
        await tx.execute(
            """
            INSERT INTO plugin_core_meal_planner_plans (id, title, start_date, prompt, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (plan_id, title, req.start_date, req.prompt, now),
        )
        for idx, s in enumerate(result.get("suggestions", [])):
            recipe = library.get(s.get("recipe_id"))
            if recipe is None:
                ctx.log.info("Dropping suggestion for unknown recipe %r", s.get("recipe_id"))
                continue
            suggestion = {
                "id": str(uuid.uuid4()),
                "plan_id": plan_id,
                "recipe_id": recipe["id"],
                "recipe_title": s.get("recipe_title") or recipe["title"],
                "meal_type": s.get("meal_type") or primary_meal_type,
                "suggested_date": s.get("suggested_date"),
                "reasoning": None,
                "confidence": None,
                "status": "suggested",
                "rank_order": idx,
                "created_at": now,
            }
            await tx.execute(
                """
                INSERT INTO plugin_core_meal_planner_suggestions
                (id, plan_id, recipe_id, recipe_title, meal_type, suggested_date, reasoning, confidence, status, rank_order, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                tuple(
                    suggestion[k]
                    for k in (
                        "id",
                        "plan_id",
                        "recipe_id",
                        "recipe_title",
                        "meal_type",
                        "suggested_date",
                        "reasoning",
                        "confidence",
                        "status",
                        "rank_order",
                        "created_at",
                    )
                ),
            )
            saved_suggestions.append(suggestion)

    return {
        "id": plan_id,
        "title": title,
        "start_date": req.start_date,
        "prompt": req.prompt,
        "suggestions": saved_suggestions,
        "created_at": now,
        "mode": "llm",
    }


@router.post("/backfill-condensed")
async def backfill_condensed_endpoint(ctx: PluginContext = Depends(current_ctx)):
    job_id = await ctx.jobs.create("backfill-condensed-instructions", {})
    return {"job_id": job_id, "status": "pending"}


@router.get("/plans")
async def list_plans_endpoint(ctx: PluginContext = Depends(current_ctx)):
    return await ctx.db.fetch_all(
        "SELECT * FROM plugin_core_meal_planner_plans ORDER BY created_at DESC LIMIT 20"
    )


@router.get("/plans/{plan_id}")
async def get_plan_endpoint(plan_id: str, ctx: PluginContext = Depends(current_ctx)):
    plan = await ctx.db.fetch_one("SELECT * FROM plugin_core_meal_planner_plans WHERE id = ?", (plan_id,))
    if not plan:
        raise NotFoundError("Plan not found")
    plan["suggestions"] = await ctx.db.fetch_all(
        "SELECT * FROM plugin_core_meal_planner_suggestions WHERE plan_id = ? ORDER BY rank_order ASC, rowid ASC",
        (plan_id,),
    )
    return plan


@router.post("/suggestions/{suggestion_id}/accept")
async def accept_suggestion_endpoint(
    suggestion_id: str, req: AcceptSuggestionRequest, ctx: PluginContext = Depends(current_ctx)
):
    # The schedule entry and the suggestion's status commit together or not at all.
    async with ctx.db.transaction() as tx:
        sug = await _suggestion(ctx, suggestion_id, conn=tx)
        if sug["status"] != "suggested":
            raise ConflictError(f"Suggestion is already {sug['status']}", current=sug)
        entry = await ctx.timeline.create_entry(
            {
                "date": req.date,
                "meal_type": req.meal_type,
                "recipe_id": sug["recipe_id"],
                "title": sug["recipe_title"],
                "servings_override": req.servings,
                "note": None,
            },
            conn=tx,
        )
        await tx.execute(
            """
            UPDATE plugin_core_meal_planner_suggestions
            SET status = 'accepted', timeline_entry_id = ?
            WHERE id = ?
            """,
            (entry["id"], suggestion_id),
        )
    sug.update(status="accepted", timeline_entry_id=entry["id"])
    return sug


@router.post("/suggestions/{suggestion_id}/dismiss")
async def dismiss_suggestion_endpoint(suggestion_id: str, ctx: PluginContext = Depends(current_ctx)):
    async with ctx.db.transaction() as tx:
        sug = await _suggestion(ctx, suggestion_id, conn=tx)
        await tx.execute(
            "UPDATE plugin_core_meal_planner_suggestions SET status = 'dismissed' WHERE id = ?",
            (suggestion_id,),
        )
    sug["status"] = "dismissed"
    return sug


async def setup(ctx: PluginContext):
    ctx.router(router)

    async def condense_recipe_job(input_data: dict[str, Any], handle: Any = None) -> dict[str, Any]:
        recipe_id = input_data["recipe_id"]
        revision = input_data.get("revision")
        if handle:
            await handle.set_progress(10, f"Condensing instructions for {recipe_id}")
        result = await condense_recipe_instructions(ctx, recipe_id, expected_revision=revision)
        if handle:
            await handle.set_progress(100, "Done")
        return result

    async def backfill_condensed_job(input_data: dict[str, Any], handle: Any = None) -> dict[str, Any]:
        rows = await ctx.db.read_all("SELECT id, revision, steps FROM recipes")
        cached_rows = await ctx.db.read_all(
            "SELECT recipe_id, revision FROM plugin_core_meal_planner_condensed_instructions"
        )
        cached = {r["recipe_id"]: int(r["revision"]) for r in cached_rows}
        targets = [
            r
            for r in rows
            if _extract_step_texts(r.get("steps")) and cached.get(r["id"]) != int(r["revision"])
        ]
        total = len(targets)
        condensed_count = 0
        for idx, row in enumerate(targets):
            if handle and await handle.is_cancelled():
                break
            res = await condense_recipe_instructions(ctx, row["id"], expected_revision=int(row["revision"]))
            if res.get("status") == "condensed":
                condensed_count += 1
            if handle:
                await handle.set_progress(int(((idx + 1) / max(total, 1)) * 100))
        return {"total_missing": total, "condensed_count": condensed_count}

    ctx.jobs.register("condense-recipe-instructions", condense_recipe_job)
    ctx.jobs.register("backfill-condensed-instructions", backfill_condensed_job)

    async def on_recipe_created(event) -> None:
        recipe_id = event.entity_id
        after = (event.data or {}).get("after") or {}
        if recipe_id and _extract_step_texts(after.get("steps")):
            await _enqueue_condense_job_if_needed(ctx, recipe_id, event.revision)

    async def on_recipe_updated(event) -> None:
        recipe_id = event.entity_id
        if not recipe_id:
            return
        before = (event.data or {}).get("before") or {}
        after = (event.data or {}).get("after") or {}
        before_steps = _extract_step_texts(before.get("steps"))
        after_steps = _extract_step_texts(after.get("steps"))
        if before_steps == after_steps:
            return
        if not after_steps:
            await ctx.db.write(
                "DELETE FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
                (recipe_id,),
            )
            return
        await _enqueue_condense_job_if_needed(ctx, recipe_id, event.revision)

    async def on_recipe_deleted(event) -> None:
        recipe_id = event.entity_id
        if recipe_id:
            await ctx.db.write(
                "DELETE FROM plugin_core_meal_planner_condensed_instructions WHERE recipe_id = ?",
                (recipe_id,),
            )

    ctx.on("recipe:created", on_recipe_created)
    ctx.on("recipe:updated", on_recipe_updated)
    ctx.on("recipe:deleted", on_recipe_deleted)
