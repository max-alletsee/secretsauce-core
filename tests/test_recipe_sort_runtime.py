"""Outside-in tests for sorting the recipe list: GET /api/recipes?sort=..."""

import itertools
from contextlib import asynccontextmanager
from datetime import date, timedelta

import httpx
import pytest

from secretsauce.app import build_app
from secretsauce.config import Config
from secretsauce.nouns import recipes as recipes_module

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


@pytest.fixture(autouse=True)
def _no_ai_keys(monkeypatch):
    for var in ("GEMINI_API_KEY", "OPENAI_API_KEY", "OPENROUTER_API_KEY"):
        monkeypatch.delenv(var, raising=False)


@asynccontextmanager
async def runtime(tmp_path):
    app = build_app(data_dir=tmp_path, config=Config(cookie_secure="false"))
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app, raise_app_exceptions=False),
            base_url="http://testserver",
        ) as client:
            setup = await client.post(
                "/api/setup",
                json={
                    "household_name": "Sort Test Home",
                    "passphrase": "long enough",
                    "first_member": {"name": "Ann"},
                },
            )
            assert setup.status_code == 201, setup.text
            yield client


def _day(days_ago: int) -> str:
    return (date.today() - timedelta(days=days_ago)).isoformat()


async def _recipe(client, title, **fields):
    res = await client.post("/api/recipes", json={"title": title, "language": "en", **fields})
    assert res.status_code == 201, res.text
    return res.json()


async def _meal(client, recipe, days_ago, status="cooked"):
    res = await client.post(
        "/api/timeline",
        json={
            "date": _day(days_ago),
            "meal_type": "dinner",
            "recipe_id": recipe["id"],
            "status": status,
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


async def _list(client, **params):
    res = await client.get("/api/recipes", params={"limit": 200, **params})
    assert res.status_code == 200, res.text
    return res.json()["items"]


async def _titles(client, **params):
    return [item["title"] for item in await _list(client, **params)]


async def test_most_cooked_counts_cooked_meals_of_every_translation(tmp_path):
    async with runtime(tmp_path) as client:
        banana = await _recipe(client, "Banana bread")
        banana_de = await _recipe(client, "Bananenbrot", language="de", group_id=banana["group_id"])
        apple = await _recipe(client, "Apple pie")
        cherry = await _recipe(client, "Cherry tart")
        date_cake = await _recipe(client, "Date cake")

        await _meal(client, banana, 10)
        await _meal(client, banana_de, 5)
        planned = await _meal(client, banana, 3, status="planned")
        patched = await client.patch(
            f"/api/timeline/{planned['id']}",
            json={"revision": planned["revision"], "status": "cooked"},
        )
        assert patched.status_code == 200, patched.text
        await _meal(client, apple, 20)
        await _meal(client, date_cake, 2)
        await _meal(client, cherry, 4, status="planned")
        await _meal(client, cherry, 8, status="planned")
        note = await client.post(
            "/api/timeline",
            json={"date": _day(1), "meal_type": "dinner", "entry_type": "note",
                  "title": "Leftovers", "status": "cooked"},
        )
        assert note.status_code == 201, note.text

        items = await _list(client, sort="-times_cooked,-last_cooked")
        assert [i["title"] for i in items] == ["Banana bread", "Date cake", "Apple pie", "Cherry tart"]
        assert [i["times_cooked"] for i in items] == [3, 1, 1, 0]
        assert [i["last_cooked"] for i in items] == [_day(3), _day(2), _day(20), None]


async def test_not_cooked_lately_lists_never_cooked_recipes_first(tmp_path):
    async with runtime(tmp_path) as client:
        apple = await _recipe(client, "Apple pie")
        banana = await _recipe(client, "Banana bread")
        await _recipe(client, "Fig roll")
        await _recipe(client, "Cherry tart")
        await _meal(client, apple, 20)
        await _meal(client, banana, 2)

        assert await _titles(client, sort="last_cooked") == [
            "Cherry tart", "Fig roll", "Apple pie", "Banana bread",
        ]
        assert await _titles(client, sort="-last_cooked") == [
            "Banana bread", "Apple pie", "Cherry tart", "Fig roll",
        ]


async def test_newest_and_oldest_use_when_the_recipe_was_first_added(tmp_path, monkeypatch):
    ticks = (f"2026-01-01T00:00:{second:02d}Z" for second in itertools.count())
    monkeypatch.setattr(recipes_module, "now_iso", lambda: next(ticks))
    async with runtime(tmp_path) as client:
        old = await _recipe(client, "Old soup")
        await _recipe(client, "Mid salad")
        await _recipe(client, "New stew")
        await _recipe(client, "Alte Suppe", language="de", group_id=old["group_id"])

        assert await _titles(client, sort="-added_at") == ["New stew", "Mid salad", "Old soup"]
        assert await _titles(client, sort="added_at") == ["Old soup", "Mid salad", "New stew"]
        assert await _titles(client, sort="-added_at", lang="de") == [
            "New stew", "Mid salad", "Alte Suppe",
        ]
        # created_at keeps meaning the shown translation's own creation time.
        assert await _titles(client, sort="-created_at", lang="de") == [
            "Alte Suppe", "New stew", "Mid salad",
        ]


async def test_prep_time_puts_recipes_without_one_last(tmp_path):
    async with runtime(tmp_path) as client:
        await _recipe(client, "A none")
        await _recipe(client, "B thirty", prep_time_minutes=30)
        await _recipe(client, "C five", prep_time_minutes=5)
        await _recipe(client, "D zero", prep_time_minutes=0)
        await _recipe(client, "E five", prep_time_minutes=5)

        assert await _titles(client, sort="prep_time_minutes") == [
            "D zero", "C five", "E five", "B thirty", "A none",
        ]
        assert await _titles(client, sort="-prep_time_minutes") == [
            "B thirty", "C five", "E five", "D zero", "A none",
        ]


async def test_top_rated_sorts_by_recipe_score_and_returns_it(tmp_path):
    async with runtime(tmp_path) as client:
        members = (await client.get("/api/members")).json()
        ann = members[0]["id"] if isinstance(members, list) else members["items"][0]["id"]

        async def vote(recipe, score):
            meal = await _meal(client, recipe, 5)
            res = await client.put(
                "/api/x/core-ratings",
                json={"timeline_entry_id": meal["id"], "member_id": ann, "score": score},
            )
            assert res.status_code == 200, res.text

        apple = await _recipe(client, "Apple pie")
        banana = await _recipe(client, "Banana bread")
        cherry = await _recipe(client, "Cherry tart")
        await _recipe(client, "Date cake")
        elder = await _recipe(client, "Elder jelly")
        await vote(apple, 1)
        await vote(banana, 1)
        await vote(banana, 1)
        await vote(cherry, -1)
        await vote(elder, 1)

        items = await _list(client, sort="-core-ratings.score")
        assert [i["title"] for i in items] == [
            "Banana bread", "Apple pie", "Elder jelly", "Cherry tart", "Date cake",
        ]
        assert [i["attributes"] for i in items] == [
            {"core-ratings.score": 2},
            {"core-ratings.score": 1},
            {"core-ratings.score": 1},
            {"core-ratings.score": -1},
            {"core-ratings.score": None},
        ]
        assert all(i["attributes"] == {} for i in await _list(client, sort="title"))


async def test_list_carries_the_latest_cover_of_each_recipe(tmp_path):
    async with runtime(tmp_path) as client:
        covered = await _recipe(client, "Covered")
        await _recipe(client, "Plain")

        async def upload(slot):
            res = await client.post(
                "/api/assets",
                data={"entity_type": "recipe", "entity_id": covered["group_id"], "slot": slot},
                files={"file": ("photo.png", PNG, "image/png")},
            )
            assert res.status_code == 201, res.text
            return res.json()["id"]

        await upload("cover")
        latest = await upload("cover")
        await upload("primary")

        items = {i["title"]: i for i in await _list(client)}
        assert items["Covered"]["cover_asset_id"] == latest
        assert items["Plain"]["cover_asset_id"] is None


async def test_search_ranks_by_best_match_unless_a_sort_is_given(tmp_path):
    async with runtime(tmp_path) as client:
        await _recipe(client, "Tomato soup")
        await _recipe(client, "Pasta with tomato and basil", description="A tomato classic")
        await _recipe(client, "Zesty salad", description="tomato")
        await _recipe(client, "Bread")

        best = await _titles(client, q="tomato")
        assert sorted(best) == ["Pasta with tomato and basil", "Tomato soup", "Zesty salad"]
        assert await _titles(client, q="tomato", sort="relevance") == best

        least_relevant = next(i for i in await _list(client, q="tomato") if i["title"] == best[-1])
        await _meal(client, least_relevant, 3)
        await _meal(client, least_relevant, 2)
        ordered = await _titles(client, q="tomato", sort="-times_cooked")
        assert ordered[0] == best[-1]
        assert ordered[1:] == sorted(best[:-1])

        # Queries too short for the search index fall back to title order.
        assert await _titles(client, q="to", sort="relevance") == [
            "Pasta with tomato and basil", "Tomato soup",
        ]
        assert await _titles(client, q="to", sort="-title") == [
            "Tomato soup", "Pasta with tomato and basil",
        ]


async def test_random_order_is_stable_per_seed_and_survives_filters(tmp_path):
    async with runtime(tmp_path) as client:
        for n in range(12):
            await _recipe(client, f"R{n:02d}", tags=["even"] if n % 2 == 0 else [])

        first = await _titles(client, sort="random:1")
        assert await _titles(client, sort="random:1") == first
        assert first != sorted(first)
        assert sorted(first) == [f"R{n:02d}" for n in range(12)]
        assert await _titles(client, sort="random:2") != first

        evens = await _titles(client, sort="random:1", tag="even")
        assert evens == [title for title in first if int(title[1:]) % 2 == 0]


# Every sort key the server knows, in both directions where it has both.
PAGING_CASES = [
    ("title", None), ("-title", None),
    ("created_at", None), ("-created_at", None),
    ("updated_at", None), ("-updated_at", None),
    ("added_at", None), ("-added_at", None),
    ("times_cooked", None), ("-times_cooked", None),
    ("last_cooked", None), ("-last_cooked", None),
    ("prep_time_minutes", None), ("-prep_time_minutes", None),
    ("core-ratings.score", None), ("-core-ratings.score", None),
    ("relevance", "soup"),
    ("random:7", None), ("random:4294967295", None),
    # The sort strings the recipe list offers.
    ("-times_cooked,-last_cooked", None),
    ("-times_cooked,-last_cooked", "soup"),
]


async def test_every_sort_pages_through_every_recipe_exactly_once(tmp_path):
    keys = {sort.lstrip("-").split(":")[0] for case, _ in PAGING_CASES for sort in case.split(",")}
    keys.discard("core-ratings.score")
    assert keys == set(recipes_module.SORT_KEYS), "every sort key needs a paging case"

    async with runtime(tmp_path) as client:
        made = []
        for n in range(3):
            made.append(await _recipe(client, "Soup", prep_time_minutes=10))
        made.append(await _recipe(client, "Soup kitchen", prep_time_minutes=None))
        made.append(await _recipe(client, "Apple pie"))
        made.append(await _recipe(client, "Bean stew", prep_time_minutes=10))
        await _recipe(client, "Suppe", language="de", group_id=made[0]["group_id"])
        for n in range(5):
            made.append(await _recipe(client, f"Dish {n}"))
        for recipe in made[:4]:
            await _meal(client, recipe, 3)
        await _meal(client, made[5], 3)

        failures = []
        for sort, q in PAGING_CASES:
            params = {"sort": sort, **({"q": q} if q else {})}
            whole = await client.get("/api/recipes", params={**params, "limit": 200})
            if whole.status_code != 200:
                failures.append(f"{sort!r}: {whole.status_code} {whole.text}")
                continue
            expected = [i["group_id"] for i in whole.json()["items"]]
            paged = []
            for offset in range(0, len(expected) + 4, 4):
                page = await client.get("/api/recipes", params={**params, "limit": 4, "offset": offset})
                paged += [i["group_id"] for i in page.json()["items"]]
            if paged != expected or len(set(paged)) != len(paged):
                failures.append(f"{sort!r} q={q!r}: pages {paged} != whole {expected}")
            if q is None and len(expected) != len(made):
                failures.append(f"{sort!r}: {len(expected)} recipes, expected {len(made)}")
        assert failures == []


INVALID_SORTS = [
    ("nope", None),
    ("random", None),
    ("random:", None),
    ("random:abc", None),
    ("random:-1", None),
    ("random:4294967296", None),
    ("-random:1", None),
    ("-relevance", "soup"),
    ("relevance", None),
    ("relevance", "   "),
    ("title,title,title,title,title,title", None),
]


async def test_invalid_sorts_are_rejected_with_a_field_error(tmp_path):
    async with runtime(tmp_path) as client:
        await _recipe(client, "Soup")
        failures = []
        for sort, q in INVALID_SORTS:
            params = {"sort": sort, **({"q": q} if q is not None else {})}
            res = await client.get("/api/recipes", params=params)
            body = res.json()
            if res.status_code != 422 or "sort" not in body.get("error", {}).get("details", {}).get("fields", {}):
                failures.append(f"{sort!r} q={q!r}: {res.status_code} {res.text}")
        assert failures == []
