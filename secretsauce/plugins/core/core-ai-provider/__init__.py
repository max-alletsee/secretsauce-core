import asyncio
import base64
from datetime import datetime, timedelta, timezone
import json
import logging
import math
import os
from typing import Any
import uuid

from fastapi import APIRouter, Depends
import httpx
from pydantic import BaseModel
from secretsauce.plugins.context import PluginContext, current_ctx
from secretsauce.errors import SecretSauceError, ValidationError
from secretsauce.secrets import MASK_STRING

DEFAULT_MODEL = "gemini-3.8-flash"
# The shell waits for two of these per AI request (AI_REQUEST_TIMEOUT_MS): the meal planner may retry once.
AI_CALL_TIMEOUT_SECONDS = 90
MODEL_CLASSES = ("llm", "decision")

# AI Call Log status codes: how the requested Model Key was (or wasn't) served.
STATUS_OK = "ok"
STATUS_FALLBACK_UNKNOWN_KEY = "fallback_unknown_key"
STATUS_FALLBACK_CLASS_MISMATCH = "fallback_class_mismatch"
STATUS_BLOCKED_BUDGET = "blocked_budget"
STATUS_BLOCKED_NO_KEY = "blocked_no_key"
STATUS_BLOCKED_NO_DECISION_MODEL = "blocked_no_decision_model"
STATUS_ERROR = "error"
# Fallbacks and blocked calls log at WARNING (the default).
_STATUS_LOG_LEVELS = {STATUS_OK: logging.INFO, STATUS_ERROR: logging.ERROR}

PLUGIN = {
    "id": "core-ai-provider",
    "name": "core-ai-provider",
    "version": "1.0.0",
    "description": "Multi-provider AI service abstraction (Google GenAI, OpenAI, OpenRouter) with budget control",
    "core": True,
    "schema": 3,
    "ui": "ui.js",
    "config_schema": {
        "type": "object",
        "properties": {
            "provider": {
                "type": "string",
                "enum": ["gemini", "openai", "openrouter"],
                "default": "gemini",
            },
            "models": {
                "type": "object",
                "additionalProperties": {"type": "string"},
                "default": {"default": DEFAULT_MODEL},
            },
            "model_classes": {
                "type": "object",
                "additionalProperties": {"type": "string", "enum": list(MODEL_CLASSES)},
                "default": {"default": "llm"},
            },
            "model": {
                "type": "string",
                "default": DEFAULT_MODEL,
            },
            "gemini_api_key": {"type": "string", "secret": True},
            "openai_api_key": {"type": "string", "secret": True},
            "openrouter_api_key": {"type": "string", "secret": True},
            "enforce_budget": {"type": "boolean", "default": False},
            "monthly_budget": {"type": "number", "default": 10.0},
            "prices": {
                "type": "object",
                "description": "Per-Model prices in USD per 1M tokens; override the built-in prices",
                "additionalProperties": {
                    "type": "object",
                    "properties": {
                        "input": {"type": "number", "minimum": 0},
                        "output": {"type": "number", "minimum": 0},
                    },
                    "required": ["input", "output"],
                },
                "default": {},
            },
        }
    },
}

router = APIRouter(prefix="/api/x/core-ai-provider", tags=["core-ai-provider"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class AIUnavailableError(SecretSauceError):
    code = "unavailable"
    status_code = 503


class AITimeoutError(SecretSauceError):
    code = "ai_timeout"
    status_code = 504

    def __init__(self) -> None:
        super().__init__(
            f"The AI model took longer than {AI_CALL_TIMEOUT_SECONDS:g} seconds to answer. "
            "Try again, or choose a faster model in the AI settings."
        )


class BudgetExceededError(RuntimeError):
    """The household's monthly AI budget would be exceeded."""


# Default prices come from OpenRouter's public model list, also for Models served
# directly by Gemini or OpenAI; a household's own `prices` setting overrides them.
PRICE_LIST_URL_ENV = "SECRETSAUCE_AI_PRICE_LIST_URL"
OPENROUTER_PRICE_LIST_URL = "https://openrouter.ai/api/v1/models"
PRICE_LIST_MAX_AGE = timedelta(days=1)
PRICE_LIST_RETRY_AFTER = timedelta(hours=1)
# OpenRouter lists Models as "<author>/<model>"; Gemini and OpenAI name them without the author.
OPENROUTER_AUTHORS = {"gemini": "google", "openai": "openai"}


def price_list_url() -> str:
    """Where the price list is downloaded from; an empty SECRETSAUCE_AI_PRICE_LIST_URL turns downloads off."""
    return os.environ.get(PRICE_LIST_URL_ENV, OPENROUTER_PRICE_LIST_URL)


def price_list_id(provider: str, model: str) -> str:
    """The id OpenRouter lists `model` under when `provider` serves it."""
    author = OPENROUTER_AUTHORS.get(provider)
    return f"{author}/{model.removeprefix('models/')}" if author else model


def parse_price_list(data: Any) -> dict[str, tuple[float, float]]:
    """OpenRouter's /models response as {model id: (input, output) in USD per 1M tokens}.

    OpenRouter prices are USD per token, as strings. Router models list -1 (the price
    depends on the model they pick) and are left out, like entries without a price.
    """
    prices: dict[str, tuple[float, float]] = {}
    for model in (data.get("data") if isinstance(data, dict) else None) or []:
        if not isinstance(model, dict) or not isinstance(model.get("id"), str):
            continue
        pricing = model.get("pricing")
        try:
            per_token = (float(pricing["prompt"]), float(pricing["completion"]))
        except (KeyError, TypeError, ValueError):
            continue
        if all(math.isfinite(price) and price >= 0 for price in per_token):
            prices[model["id"]] = (round(per_token[0] * 1_000_000, 6), round(per_token[1] * 1_000_000, 6))
    return prices


def _parse_iso(timestamp: str) -> datetime:
    return datetime.strptime(timestamp, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


SECRET_KEYS = ("gemini_api_key", "openai_api_key", "openrouter_api_key")
ENV_FALLBACKS = {
    "gemini_api_key": "GEMINI_API_KEY",
    "openai_api_key": "OPENAI_API_KEY",
    "openrouter_api_key": "OPENROUTER_API_KEY",
}


def mask_settings(settings: dict[str, Any]) -> dict[str, Any]:
    masked = dict(settings)
    for key in SECRET_KEYS:
        masked[key] = MASK_STRING if masked.get(key) else ""
    return masked


def _validate_models(raw_models: Any) -> dict[str, str]:
    if not isinstance(raw_models, dict):
        raise ValidationError("models must be a key/value object")
    cleaned: dict[str, str] = {}
    for k, v in raw_models.items():
        if not isinstance(k, str) or not isinstance(v, str):
            raise ValidationError("Model keys and model names must be strings")
        key = k.strip()
        val = v.strip()
        if not key or not val:
            raise ValidationError("Model keys and model names must not be empty")
        if key in cleaned:
            raise ValidationError(f"Duplicate model key: '{key}'")
        cleaned[key] = val
    if "default" not in cleaned:
        raise ValidationError("The 'default' fallback model key is required")
    return cleaned


def _validate_model_classes(raw_classes: Any, models: dict[str, str]) -> dict[str, str]:
    if raw_classes is None:
        raw_classes = {}
    if not isinstance(raw_classes, dict):
        raise ValidationError("model_classes must be a key/value object")
    validated_raw: dict[str, str] = {}
    for k, v in raw_classes.items():
        if not isinstance(k, str) or not isinstance(v, str):
            raise ValidationError("Model class keys and values must be strings")
        key = k.strip()
        cls = v.strip().lower()
        if cls not in MODEL_CLASSES:
            raise ValidationError(f"Invalid model class '{v}' for key '{key}'; must be one of {MODEL_CLASSES}")
        if key == "default" and cls != "llm":
            raise ValidationError("The 'default' model key must use class 'llm'")
        if key == "decision" and cls != "decision":
            raise ValidationError("The 'decision' model key must use class 'decision'")
        validated_raw[key] = cls

    resolved: dict[str, str] = {}
    for key in models:
        if key == "default":
            resolved[key] = "llm"
        elif key == "decision":
            resolved[key] = "decision"
        else:
            resolved[key] = validated_raw.get(key, "llm")
    return resolved


def _validate_prices(raw_prices: Any) -> dict[str, dict[str, float]]:
    if not isinstance(raw_prices, dict):
        raise ValidationError("prices must map model names to an input and an output price")
    cleaned: dict[str, dict[str, float]] = {}
    for model, price in raw_prices.items():
        name = model.strip() if isinstance(model, str) else ""
        if not name:
            raise ValidationError("Price model names must not be empty")
        if not isinstance(price, dict) or "input" not in price or "output" not in price:
            raise ValidationError(f"The price for '{name}' needs an input and an output price")
        sides: dict[str, float] = {}
        for side in ("input", "output"):
            value = price[side]
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
                raise ValidationError(f"The {side} price for '{name}' must be a number of at least 0")
            sides[side] = float(value)
        cleaned[name] = sides
    return cleaned


class AIService:
    def __init__(self, ctx: PluginContext):
        self.ctx = ctx
        self._price_list_requested_at: datetime | None = None

    async def get_settings(self) -> dict[str, Any]:
        """Stored settings (secrets decrypted by the kernel), schema defaults applied."""
        settings = dict(self.ctx.config)
        raw_models = settings.get("models")
        models: dict[str, str] = {}
        if isinstance(raw_models, dict):
            models = {
                str(k).strip(): str(v).strip()
                for k, v in raw_models.items()
                if str(k).strip() and str(v).strip()
            }
        legacy_model = settings.get("model")
        if isinstance(legacy_model, str) and legacy_model.strip():
            trimmed_legacy = legacy_model.strip()
            if "default" not in models or (
                models == {"default": DEFAULT_MODEL} and trimmed_legacy != DEFAULT_MODEL
            ):
                models["default"] = trimmed_legacy
        models.setdefault("default", DEFAULT_MODEL)

        raw_classes = settings.get("model_classes")
        model_classes: dict[str, str] = {}
        for key in models:
            if key == "default":
                model_classes[key] = "llm"
            elif key == "decision":
                model_classes[key] = "decision"
            elif isinstance(raw_classes, dict) and raw_classes.get(key) in MODEL_CLASSES:
                model_classes[key] = str(raw_classes[key])
            else:
                model_classes[key] = "llm"

        settings["models"] = models
        settings["model_classes"] = model_classes
        settings["model"] = models["default"]
        settings["monthly_budget"] = float(settings.get("monthly_budget", 10.0))
        settings["prices"] = settings.get("prices") if isinstance(settings.get("prices"), dict) else {}
        return settings

    async def update_settings(self, updates: dict[str, Any]) -> dict[str, Any]:
        """Persists updates; secret fields are encrypted at rest by the kernel."""
        cleaned = {
            k: v for k, v in updates.items()
            if not (k in SECRET_KEYS and v == MASK_STRING)
        }
        current = await self.get_settings()
        if "models" in cleaned:
            models = _validate_models(cleaned["models"])
            cleaned["models"] = models
            cleaned["model"] = models["default"]
        elif "model" in cleaned:
            raw_model = cleaned["model"]
            if not isinstance(raw_model, str) or not raw_model.strip():
                raise ValidationError("Model name must not be empty")
            models = dict(current.get("models") or {"default": DEFAULT_MODEL})
            models["default"] = raw_model.strip()
            cleaned["models"] = models
            cleaned["model"] = models["default"]
        else:
            models = dict(current.get("models") or {"default": DEFAULT_MODEL})

        if "model_classes" in cleaned or "models" in cleaned:
            base_classes = cleaned.get("model_classes") if "model_classes" in cleaned else current.get("model_classes")
            cleaned["model_classes"] = _validate_model_classes(base_classes, models)

        if "prices" in cleaned:
            cleaned["prices"] = _validate_prices(cleaned["prices"])

        await self.ctx.save_config(cleaned)
        return await self.get_settings()

    async def price_for(self, model: str) -> dict[str, float] | None:
        """The price (USD per 1M tokens) a call to `model` is charged at, or None if it has none."""
        return await self._price(await self.get_settings(), model)

    async def _price(self, settings: dict[str, Any], model: str) -> dict[str, float] | None:
        own = (settings.get("prices") or {}).get(model)
        if own:
            return {"input": float(own["input"]), "output": float(own["output"])}
        return await self.list_price(settings.get("provider", "gemini"), model)

    async def list_price(self, provider: str, model: str) -> dict[str, float] | None:
        """OpenRouter's price for `model` as served by `provider`, from the last downloaded price list."""
        row = await self.ctx.db.read_one(
            "SELECT input_usd_per_mtok, output_usd_per_mtok FROM plugin_core_ai_provider_price_list WHERE model = ?",
            (price_list_id(provider, model),),
        )
        return {"input": row["input_usd_per_mtok"], "output": row["output_usd_per_mtok"]} if row else None

    async def _call_cost(
        self, settings: dict[str, Any], model: str, in_tokens: int, out_tokens: int, reported_cost: float | None
    ) -> float | None:
        """What the call cost in USD: the provider's own figure, else tokens × price, else None (no price)."""
        if reported_cost is not None:
            return float(reported_cost)
        price = await self._price(settings, model)
        if price is None:
            return None
        return round((in_tokens * price["input"] + out_tokens * price["output"]) / 1_000_000, 6)

    async def price_list_updated_at(self) -> str | None:
        row = await self.ctx.db.read_one("SELECT MAX(fetched_at) AS fetched_at FROM plugin_core_ai_provider_price_list")
        return row["fetched_at"] if row else None

    async def refresh_price_list(self) -> int:
        """Download OpenRouter's price list and replace the stored one; on any failure the old list stays."""
        url = price_list_url()
        if not url:
            return 0
        async with httpx.AsyncClient(timeout=30.0) as http_client:
            resp = await http_client.get(url)
            if resp.status_code >= 400:
                raise RuntimeError(f"Price list download failed ({resp.status_code})")
            prices = parse_price_list(resp.json())
        if not prices:
            raise RuntimeError("The downloaded price list has no usable prices")
        await self.store_price_list(prices)
        return len(prices)

    async def store_price_list(self, prices: dict[str, tuple[float, float]]) -> None:
        """Replace the stored price list ({OpenRouter model id: (input, output) USD per 1M tokens}) at once."""
        fetched_at = _now_iso()
        async with self.ctx.db.transaction() as tx:
            await tx.execute("DELETE FROM plugin_core_ai_provider_price_list")
            await tx.executemany(
                "INSERT INTO plugin_core_ai_provider_price_list "
                "(model, input_usd_per_mtok, output_usd_per_mtok, fetched_at) VALUES (?, ?, ?, ?)",
                [(model, price_in, price_out, fetched_at) for model, (price_in, price_out) in prices.items()],
            )

    async def refresh_price_list_if_stale(self) -> None:
        """Queue a download when the price list is missing or older than a day (at most one per hour)."""
        if not price_list_url():
            return
        now = datetime.now(timezone.utc)
        if self._price_list_requested_at and now - self._price_list_requested_at < PRICE_LIST_RETRY_AFTER:
            return
        updated_at = await self.price_list_updated_at()
        if updated_at and now - _parse_iso(updated_at) < PRICE_LIST_MAX_AGE:
            return
        self._price_list_requested_at = now
        await self.ctx.jobs.create("refresh-prices", {})

    async def get_model_definition(self, model_key: str) -> dict[str, str] | None:
        settings = await self.get_settings()
        models = settings.get("models") or {}
        if model_key not in models:
            return None
        model_classes = settings.get("model_classes") or {}
        return {
            "key": model_key,
            "model": models[model_key],
            "model_class": model_classes.get(model_key, "llm"),
        }

    async def _record_call(
        self,
        calling_plugin: str,
        call_type: str,
        provider: str,
        model_key: str,
        model: str,
        status: str,
        *,
        in_tokens: int = 0,
        out_tokens: int = 0,
        cost: float | None = 0.0,
    ) -> None:
        """Append one AI Call to the AI Call Log and the server log.

        `cost` is None when the provider billed the call but no price is known for its Model.
        """
        await self.ctx.db.write(
            """
            INSERT INTO plugin_core_ai_provider_usage
            (id, timestamp, calling_plugin, provider, model, model_key, status, call_type,
             input_tokens, output_tokens, estimated_cost_usd)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (str(uuid.uuid4()), _now_iso(), calling_plugin, provider, model, model_key, status, call_type,
             in_tokens, out_tokens, cost),
        )
        self.ctx.log.log(
            _STATUS_LOG_LEVELS.get(status, logging.WARNING),
            "ai call plugin=%s type=%s requested=%s used=%s status=%s",
            calling_plugin, call_type, model_key, model or "-", status,
        )

    async def _ensure_can_send(
        self,
        settings: dict[str, Any],
        provider: str,
        calling_plugin: str,
        call_type: str,
        model_key: str,
        model: str,
    ) -> None:
        """Raise, and log the AI Call as blocked, if it must not go out to the provider."""
        key_name = {"gemini": "gemini_api_key", "openai": "openai_api_key", "openrouter": "openrouter_api_key"}.get(provider)
        if key_name and not self._api_key(settings, key_name):
            await self._record_call(calling_plugin, call_type, provider, model_key, model, STATUS_BLOCKED_NO_KEY)
            raise AIUnavailableError(f"AI isn’t set up yet: configure a key for {provider}")
        try:
            await self.check_budget()
        except BudgetExceededError:
            await self._record_call(calling_plugin, call_type, provider, model_key, model, STATUS_BLOCKED_BUDGET)
            raise

    def _api_key(self, settings: dict[str, Any], key: str) -> str:
        # The environment is a fallback read at call time; it is never copied into the database.
        return settings.get(key) or os.environ.get(ENV_FALLBACKS[key], "")

    async def check_budget(self, prospective_cost: float = 0.0) -> None:
        settings = await self.get_settings()
        if not settings.get("enforce_budget"):
            return
        limit = float(settings.get("monthly_budget", 10.0))
        now = datetime.now(timezone.utc)
        month_prefix = now.strftime("%Y-%m")
        row = await self.ctx.db.read_one(
            "SELECT SUM(estimated_cost_usd) as month_spend FROM plugin_core_ai_provider_usage WHERE timestamp LIKE ?",
            (f"{month_prefix}%",),
        )
        current_spend = float(row["month_spend"] or 0.0) if row else 0.0
        if current_spend + prospective_cost >= limit:
            raise BudgetExceededError(
                f"AI budget exceeded: monthly limit of ${limit:.2f} reached (current month spend: ${current_spend:.2f})"
            )

    async def complete(
        self,
        schema: type[BaseModel] | dict[str, Any] | None,
        prompt: str,
        images: list[dict[str, Any]] | None = None,
        call_type: str = "generic",
        calling_plugin: str = "core-ai-provider",
        model_key: str = "default",
    ) -> dict[str, Any] | str:
        settings = await self.get_settings()
        provider = settings.get("provider", "gemini")
        models = settings.get("models") or {}
        model_classes = settings.get("model_classes") or {}
        default_model = models.get("default") or settings.get("model") or DEFAULT_MODEL
        if model_key not in models:
            model, status = default_model, STATUS_FALLBACK_UNKNOWN_KEY
        elif model_classes.get(model_key, "llm") != "llm":
            model, status = default_model, STATUS_FALLBACK_CLASS_MISMATCH
        else:
            model, status = models[model_key], STATUS_OK
        await self._ensure_can_send(settings, provider, calling_plugin, call_type, model_key, model)

        try:
            async with asyncio.timeout(AI_CALL_TIMEOUT_SECONDS):
                text, in_tokens, out_tokens, reported_cost = await self._send_completion(
                    settings, provider, model, schema, prompt, images
                )
        except Exception as exc:
            await self._record_call(calling_plugin, call_type, provider, model_key, model, STATUS_ERROR)
            if isinstance(exc, TimeoutError):
                raise AITimeoutError() from exc
            raise

        # The provider has billed the call by now, even if its answer turns out unreadable.
        usage = {
            "in_tokens": in_tokens,
            "out_tokens": out_tokens,
            "cost": await self._call_cost(settings, model, in_tokens, out_tokens, reported_cost),
        }
        try:
            result = _parse_completion(schema, text)
        except Exception:
            await self._record_call(calling_plugin, call_type, provider, model_key, model, STATUS_ERROR, **usage)
            raise
        await self._record_call(calling_plugin, call_type, provider, model_key, model, status, **usage)
        await self.refresh_price_list_if_stale()
        return result

    async def _send_completion(
        self,
        settings: dict[str, Any],
        provider: str,
        model: str,
        schema: type[BaseModel] | dict[str, Any] | None,
        prompt: str,
        images: list[dict[str, Any]] | None,
    ) -> tuple[str, int, int, float | None]:
        """Returns the answer text, input tokens, output tokens and the provider-reported cost (if any)."""
        if provider == "gemini":
            return await self._complete_gemini(
                api_key=self._api_key(settings, "gemini_api_key"),
                model=model,
                schema=schema,
                prompt=prompt,
                images=images,
            )
        if provider in ("openai", "openrouter"):
            base_url = "https://openrouter.ai/api/v1" if provider == "openrouter" else "https://api.openai.com/v1"
            return await self._complete_openai_compatible(
                base_url=base_url,
                api_key=self._api_key(settings, f"{provider}_api_key"),
                model=model,
                schema=schema,
                prompt=prompt,
                images=images,
            )
        raise ValueError(f"Unsupported AI provider: {provider}")

    async def decide(
        self,
        state: Any,
        questions: dict[str, dict[str, Any]],
        call_type: str = "decision",
        calling_plugin: str = "core-ai-provider",
        model_key: str = "decision",
    ) -> dict[str, dict[str, Any]]:
        settings = await self.get_settings()
        provider = settings.get("provider", "gemini")
        models = settings.get("models") or {}
        model_classes = settings.get("model_classes") or {}
        if model_key not in models or model_classes.get(model_key) != "decision":
            await self._record_call(
                calling_plugin, call_type, provider, model_key, "", STATUS_BLOCKED_NO_DECISION_MODEL
            )
            raise ValidationError(f"Decision model '{model_key}' is not configured")
        model = models[model_key]
        await self._ensure_can_send(settings, provider, calling_plugin, call_type, model_key, model)

        try:
            async with asyncio.timeout(AI_CALL_TIMEOUT_SECONDS):
                answers, in_tokens, out_tokens, reported_cost = await self._send_decision(
                    settings, provider, model, state, questions
                )
        except Exception as exc:
            await self._record_call(calling_plugin, call_type, provider, model_key, model, STATUS_ERROR)
            if isinstance(exc, TimeoutError):
                raise AITimeoutError() from exc
            raise

        cost = await self._call_cost(settings, model, in_tokens, out_tokens, reported_cost)
        await self._record_call(
            calling_plugin, call_type, provider, model_key, model, STATUS_OK,
            in_tokens=in_tokens, out_tokens=out_tokens, cost=cost,
        )
        await self.refresh_price_list_if_stale()
        return answers

    async def _send_decision(
        self,
        settings: dict[str, Any],
        provider: str,
        model: str,
        state: Any,
        questions: dict[str, dict[str, Any]],
    ) -> tuple[dict[str, dict[str, Any]], int, int, float | None]:
        """Returns answers, input tokens, output tokens and the provider-reported cost (if any)."""
        if provider == "openrouter":
            return await self._decide_openrouter(
                api_key=self._api_key(settings, "openrouter_api_key"),
                model=model,
                state=state,
                questions=questions,
            )
        if provider == "gemini":
            send = self._decide_gemini
        elif provider == "openai":
            send = self._decide_openai
        else:
            raise ValueError(f"Unsupported AI provider: {provider}")
        answers, in_tokens, out_tokens = await send(
            api_key=self._api_key(settings, f"{provider}_api_key"),
            model=model,
            state=state,
            questions=questions,
        )
        return answers, in_tokens, out_tokens, None

    async def _decide_gemini(
        self,
        api_key: str,
        model: str,
        state: Any,
        questions: dict[str, dict[str, Any]],
    ) -> tuple[dict[str, dict[str, Any]], int, int]:
        input_value = state if isinstance(state, str) else json.dumps(state, ensure_ascii=False)
        formatted_questions: dict[str, dict[str, Any]] = {}
        for q_id, q in questions.items():
            q_copy: dict[str, Any] = {
                "type": q["type"],
                "instructions": q["instructions"],
            }
            if "criteria" in q and q["criteria"] is not None:
                criteria = q["criteria"]
                if q["type"] == "noul" and isinstance(criteria, dict):
                    mapped: dict[str, str] = {}
                    if "true_description" in criteria:
                        mapped["true_description"] = str(criteria["true_description"])
                    elif "true" in criteria:
                        mapped["true_description"] = str(criteria["true"])
                    if "false_description" in criteria:
                        mapped["false_description"] = str(criteria["false_description"])
                    elif "false" in criteria:
                        mapped["false_description"] = str(criteria["false"])
                    if mapped:
                        q_copy["criteria"] = mapped
                else:
                    q_copy["criteria"] = criteria
            formatted_questions[q_id] = q_copy

        payload = {
            "model": model,
            "input": input_value,
            "questions": formatted_questions,
        }
        headers = {
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=AI_CALL_TIMEOUT_SECONDS) as http_client:
            resp = await http_client.post(
                "https://generativelanguage.googleapis.com/v1beta/decisions",
                json=payload,
                headers=headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"Gemini Decisions API error ({resp.status_code}): {resp.text}")
            data = resp.json()

        answers = data.get("answers")
        if not isinstance(answers, dict):
            raise RuntimeError("Gemini Decisions API returned no answers")
        usage = data.get("usage") or {}
        in_tokens = int(usage.get("total_input_tokens") or usage.get("input_tokens") or max(len(input_value) // 4, 1))
        out_tokens = int(usage.get("total_output_tokens") or usage.get("output_tokens") or 0)
        return answers, in_tokens, out_tokens

    async def _decide_openrouter(
        self,
        api_key: str,
        model: str,
        state: Any,
        questions: dict[str, dict[str, Any]],
    ) -> tuple[dict[str, dict[str, Any]], int, int, float | None]:
        formatted_questions: dict[str, dict[str, Any]] = {}
        for q_id, q in questions.items():
            q_copy: dict[str, Any] = {
                "type": q["type"],
                "instructions": q["instructions"],
            }
            if "criteria" in q and q["criteria"] is not None:
                criteria = q["criteria"]
                if q["type"] == "noul" and isinstance(criteria, dict):
                    mapped: dict[str, str] = {}
                    if "true" in criteria:
                        mapped["true"] = str(criteria["true"])
                    elif "true_description" in criteria:
                        mapped["true"] = str(criteria["true_description"])
                    if "false" in criteria:
                        mapped["false"] = str(criteria["false"])
                    elif "false_description" in criteria:
                        mapped["false"] = str(criteria["false_description"])
                    if mapped:
                        q_copy["criteria"] = mapped
                else:
                    q_copy["criteria"] = criteria
            formatted_questions[q_id] = q_copy

        payload = {
            "model": model,
            "state": state,
            "questions": formatted_questions,
        }
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=AI_CALL_TIMEOUT_SECONDS) as http_client:
            resp = await http_client.post(
                "https://openrouter.ai/api/alpha/decisions",
                json=payload,
                headers=headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"OpenRouter Decisions API error ({resp.status_code}): {resp.text}")
            data = resp.json()

        answers = data.get("answers")
        if not isinstance(answers, dict):
            raise RuntimeError("OpenRouter Decisions API returned no answers")
        usage = data.get("usage") or {}
        raw_state = state if isinstance(state, str) else json.dumps(state, ensure_ascii=False)
        in_tokens = int(usage.get("input_tokens") or usage.get("prompt_tokens") or max(len(raw_state) // 4, 1))
        out_tokens = int(usage.get("output_tokens") or usage.get("completion_tokens") or 0)
        reported_cost = float(usage["cost"]) if usage.get("cost") is not None else None
        return answers, in_tokens, out_tokens, reported_cost

    async def _decide_openai(
        self,
        api_key: str,
        model: str,
        state: Any,
        questions: dict[str, dict[str, Any]],
    ) -> tuple[dict[str, dict[str, Any]], int, int]:
        input_value = state if isinstance(state, str) else json.dumps(state, ensure_ascii=False)
        formatted_questions: list[dict[str, Any]] = []
        question_order: list[str] = []
        for q_id, q in questions.items():
            question_order.append(q_id)
            q_type = q["type"]
            if q_type == "noul":
                formatted_questions.append({
                    "type": "predicate",
                    "name": q_id,
                    "instructions": q["instructions"],
                })
            elif q_type == "choice":
                criteria = q.get("criteria") or {}
                formatted_questions.append({
                    "type": "choice",
                    "name": q_id,
                    "instructions": q["instructions"],
                    "choices": [
                        {"value": str(opt_key), "description": str(opt_desc)}
                        for opt_key, opt_desc in criteria.items()
                    ],
                })
            elif q_type == "score":
                criteria = q.get("criteria") or []
                formatted_questions.append({
                    "type": "score",
                    "name": q_id,
                    "instructions": q["instructions"],
                    "levels": [
                        {"label": str(idx), "description": str(desc)}
                        for idx, desc in enumerate(criteria)
                    ],
                })
            else:
                raise ValidationError(f"Unsupported decision question type: {q_type}")

        payload = {
            "model": model,
            "input": input_value,
            "questions": formatted_questions,
        }
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=AI_CALL_TIMEOUT_SECONDS) as http_client:
            resp = await http_client.post(
                "https://api.openai.com/v1/decisions",
                json=payload,
                headers=headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"OpenAI Decisions API error ({resp.status_code}): {resp.text}")
            data = resp.json()

        raw_answers = data.get("answers")
        if not isinstance(raw_answers, list):
            raise RuntimeError("OpenAI Decisions API returned no answers")

        normalized: dict[str, dict[str, Any]] = {}
        for idx, ans in enumerate(raw_answers):
            q_id = ans.get("name") or (question_order[idx] if idx < len(question_order) else str(idx))
            ans_type = ans.get("type")
            if ans_type == "refusal":
                raise RuntimeError(f"OpenAI Decisions API refused question '{q_id}'")
            if ans_type == "predicate":
                prob = float(ans.get("probability", 0.0))
                normalized[q_id] = {
                    "type": "noul",
                    "noul": prob,
                    "confidence": max(prob, 1.0 - prob),
                }
            elif ans_type == "choice":
                probs_raw = ans.get("probabilities") or {}
                if isinstance(probs_raw, list):
                    probs = {
                        str(item["value"]): float(item["probability"])
                        for item in probs_raw
                        if isinstance(item, dict) and "value" in item
                    }
                elif isinstance(probs_raw, dict):
                    probs = {str(k): float(v) for k, v in probs_raw.items()}
                else:
                    probs = {}
                normalized[q_id] = {
                    "type": "choice",
                    "choice": str(ans.get("choice", "")),
                    "probabilities": probs,
                    "confidence": float(ans.get("confidence", 0.0)),
                }
            elif ans_type == "score":
                probs_raw = ans.get("probabilities") or {}
                if isinstance(probs_raw, list):
                    probs = {
                        str(i): float(item["probability"] if isinstance(item, dict) else item)
                        for i, item in enumerate(probs_raw)
                    }
                elif isinstance(probs_raw, dict):
                    probs = {str(k): float(v) for k, v in probs_raw.items()}
                else:
                    probs = {}
                src_criteria = questions.get(q_id, {}).get("criteria") or []
                legend = {str(i): str(d) for i, d in enumerate(src_criteria)}
                normalized[q_id] = {
                    "type": "score",
                    "score": float(ans.get("score", 0.0)),
                    "probabilities": probs,
                    "legend": ans.get("legend") or legend,
                    "confidence": float(ans.get("confidence", 0.0)),
                }
            else:
                normalized[q_id] = ans

        usage = data.get("usage") or {}
        in_tokens = int(usage.get("input_tokens") or usage.get("prompt_tokens") or max(len(input_value) // 4, 1))
        out_tokens = int(usage.get("output_tokens") or usage.get("completion_tokens") or 0)
        return normalized, in_tokens, out_tokens

    async def _complete_gemini(
        self,
        api_key: str,
        model: str,
        schema: type[BaseModel] | dict[str, Any] | None,
        prompt: str,
        images: list[dict[str, Any]] | None = None,
    ) -> tuple[str, int, int, float | None]:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)

        contents = []
        if images:
            for img in images:
                if "bytes" in img:
                    contents.append(
                        types.Part.from_bytes(data=img["bytes"], mime_type=img.get("mime_type", "image/jpeg"))
                    )
                elif "base64" in img:
                    raw_bytes = base64.b64decode(img["base64"])
                    contents.append(
                        types.Part.from_bytes(data=raw_bytes, mime_type=img.get("mime_type", "image/jpeg"))
                    )
        contents.append(prompt)

        config_kwargs: dict[str, Any] = {}
        if schema is not None:
            config_kwargs["response_mime_type"] = "application/json"
            config_kwargs["response_schema"] = schema

        config = types.GenerateContentConfig(**config_kwargs) if config_kwargs else None

        response = await client.aio.models.generate_content(
            model=model,
            contents=contents,
            config=config,
        )

        text = response.text or ""
        in_tokens = 0
        out_tokens = 0
        if hasattr(response, "usage_metadata") and response.usage_metadata:
            usage = response.usage_metadata
            in_tokens = usage.prompt_token_count or 0
            # Thinking models bill their thoughts at the output rate, but
            # candidates_token_count covers only the visible answer.
            out_tokens = (usage.candidates_token_count or 0) + (usage.thoughts_token_count or 0)
        if not in_tokens:
            in_tokens = max(len(prompt) // 4, 1)
        if not out_tokens:
            out_tokens = max(len(text) // 4, 1)
        return text, in_tokens, out_tokens, None

    async def _complete_openai_compatible(
        self,
        base_url: str,
        api_key: str,
        model: str,
        schema: type[BaseModel] | dict[str, Any] | None,
        prompt: str,
        images: list[dict[str, Any]] | None = None,
    ) -> tuple[str, int, int, float | None]:
        messages: list[dict[str, Any]] = []

        if not images:
            messages.append({"role": "user", "content": prompt})
        else:
            content_parts: list[dict[str, Any]] = [{"type": "text", "text": prompt}]
            for img in images:
                mime_type = img.get("mime_type", "image/jpeg")
                if "base64" in img:
                    b64_str = img["base64"]
                elif "bytes" in img:
                    b64_str = base64.b64encode(img["bytes"]).decode("utf-8")
                else:
                    continue
                content_parts.append({
                    "type": "image_url",
                    "image_url": {"url": f"data:{mime_type};base64,{b64_str}"},
                })
            messages.append({"role": "user", "content": content_parts})

        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
        }

        if schema is not None:
            if isinstance(schema, type) and issubclass(schema, BaseModel):
                json_schema = schema.model_json_schema()
            elif isinstance(schema, dict):
                json_schema = schema
            else:
                json_schema = None

            if json_schema:
                payload["response_format"] = {
                    "type": "json_schema",
                    "json_schema": {
                        "name": "structured_output",
                        "schema": json_schema,
                    },
                }

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient(timeout=AI_CALL_TIMEOUT_SECONDS) as http_client:
            resp = await http_client.post(
                f"{base_url.rstrip('/')}/chat/completions",
                json=payload,
                headers=headers,
            )
            if resp.status_code >= 400:
                raise RuntimeError(f"AI provider error ({resp.status_code}): {resp.text}")
            data = resp.json()

        choice = data.get("choices", [{}])[0]
        text = choice.get("message", {}).get("content", "")
        usage = data.get("usage", {})
        in_tokens = usage.get("prompt_tokens") or max(len(prompt) // 4, 1)
        out_tokens = usage.get("completion_tokens") or max(len(text) // 4, 1)
        # OpenRouter reports what it charged for every call; OpenAI does not.
        reported_cost = float(usage["cost"]) if usage.get("cost") is not None else None
        return text, in_tokens, out_tokens, reported_cost


def _parse_completion(schema: type[BaseModel] | dict[str, Any] | None, text: str) -> dict[str, Any] | str:
    if schema is None:
        return text
    if isinstance(schema, type) and issubclass(schema, BaseModel):
        return schema.model_validate_json(text).model_dump()
    return json.loads(text)


def _service(ctx: PluginContext) -> AIService:
    return ctx.services.get("core-ai-provider")


@router.get("/settings")
async def get_settings_endpoint(ctx: PluginContext = Depends(current_ctx)):
    return mask_settings(await _service(ctx).get_settings())


@router.put("/settings")
async def update_settings_endpoint(data: dict[str, Any], ctx: PluginContext = Depends(current_ctx)):
    return mask_settings(await _service(ctx).update_settings(data))


@router.get("/usage")
async def get_usage_endpoint(ctx: PluginContext = Depends(current_ctx)):
    db = ctx.db
    now = datetime.now(timezone.utc)
    month_prefix = now.strftime("%Y-%m")

    tot_row = await db.read_one(
        "SELECT SUM(estimated_cost_usd) as total, SUM(input_tokens) as total_in, SUM(output_tokens) as total_out FROM plugin_core_ai_provider_usage"
    )
    # Calls to a Model without a price have a NULL cost: they count as unpriced, not as $0.
    month_row = await db.read_one(
        """
        SELECT SUM(estimated_cost_usd) as total,
               SUM(CASE WHEN estimated_cost_usd IS NULL THEN 1 ELSE 0 END) as unpriced
        FROM plugin_core_ai_provider_usage WHERE timestamp LIKE ?
        """,
        (f"{month_prefix}%",),
    )
    breakdown_rows = await db.read_all(
        """
        SELECT calling_plugin, COALESCE(SUM(estimated_cost_usd), 0.0) as cost, COUNT(*) as call_count
        FROM plugin_core_ai_provider_usage
        GROUP BY calling_plugin
        ORDER BY cost DESC
        """
    )
    recent_rows = await db.read_all(
        "SELECT * FROM plugin_core_ai_provider_usage ORDER BY timestamp DESC, rowid DESC LIMIT 20"
    )

    return {
        "total_cost_usd": round(float(tot_row["total"] or 0.0), 4) if tot_row else 0.0,
        "month_cost_usd": round(float(month_row["total"] or 0.0), 4) if month_row else 0.0,
        "month_unpriced_calls": int(month_row["unpriced"] or 0) if month_row else 0,
        "total_input_tokens": int(tot_row["total_in"] or 0) if tot_row else 0,
        "total_output_tokens": int(tot_row["total_out"] or 0) if tot_row else 0,
        "breakdown_by_plugin": [dict(r) for r in breakdown_rows],
        "recent_calls": [dict(r) for r in recent_rows],
    }


@router.get("/prices")
async def get_prices_endpoint(ctx: PluginContext = Depends(current_ctx)):
    """OpenRouter's price (USD per 1M tokens) for each configured Model, or None if it lists none.

    The household's own prices, which override these, are in /settings.
    """
    service = _service(ctx)
    await service.refresh_price_list_if_stale()
    settings = await service.get_settings()
    provider = settings.get("provider", "gemini")
    return {
        "source": "openrouter",
        "updated_at": await service.price_list_updated_at(),
        "defaults": {
            model: await service.list_price(provider, model)
            for model in dict.fromkeys(settings["models"].values())
        },
    }


async def setup(ctx: PluginContext):
    service = AIService(ctx)
    ctx.services.register("core-ai-provider", service)
    ctx.services.register("ai", service)
    ctx.router(router)

    async def refresh_prices_job(input_data: dict[str, Any], handle: Any = None) -> dict[str, Any]:
        return {"models": await service.refresh_price_list()}

    ctx.jobs.register("refresh-prices", refresh_prices_job)
    await service.refresh_price_list_if_stale()
