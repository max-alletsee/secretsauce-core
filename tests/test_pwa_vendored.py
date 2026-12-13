import hashlib
import json
import re
from pathlib import Path

import httpx
import pytest

from secretsauce.app import build_app
from secretsauce.testing import make_kernel


def _parse_importmap(html: str) -> dict[str, str]:
    match = re.search(
        r'<script\s+type="importmap">\s*(\{.*?\})\s*</script>',
        html,
        re.DOTALL,
    )
    assert match is not None, f"Missing importmap in HTML: {html}"
    return json.loads(match.group(1))["imports"]


@pytest.mark.asyncio
async def test_pwa_vendored_static_assets(tmp_path: Path):
    async with make_kernel(tmp_path, auto_setup=True) as k:
        # 1. Root index.html serving
        res_root = await k.client.get("/")
        assert res_root.status_code == 200
        assert "window.__SS__" in res_root.text
        assert "@secretsauce/units" in res_root.text
        assert res_root.headers["cache-control"] == "no-cache"

        # 2. Service worker serving
        res_sw = await k.client.get("/sw.js")
        assert res_sw.status_code == 200
        assert res_sw.headers["content-type"].startswith("text/javascript")
        assert res_sw.headers["cache-control"] == "no-cache"
        assert "__SS_PRECACHE__" not in res_sw.text  # replaced by json payload

        # 3. Static icon serving
        res_icon = await k.client.get("/static/icons/icon-192.png")
        assert res_icon.status_code == 200
        assert res_icon.headers["cache-control"] == "public, max-age=31536000, immutable"

        # 4. Vendor files: unversioned URLs must revalidate (never immutable);
        #    content-versioned URLs from the importmap are immutable.
        imports = _parse_importmap(res_root.text)
        for specifier in ("vue", "pinia", "vue-router", "@secretsauce/ui", "@secretsauce/units"):
            url = imports[specifier]
            assert "?v=" in url, f"Expected versioned importmap URL for {specifier}, got {url}"
            res_versioned = await k.client.get(url)
            assert res_versioned.status_code == 200
            assert res_versioned.headers["cache-control"] == "public, max-age=31536000, immutable"
            expected_v = hashlib.sha256(res_versioned.content).hexdigest()[:16]
            assert url.endswith(f"?v={expected_v}"), f"Hash mismatch for {specifier}: {url}"
            assert url in res_sw.text, f"SW precache missing versioned vendor URL {url}"

        res_vendor = await k.client.get("/static/vendor/secretsauce-ui.js")
        assert res_vendor.status_code == 200
        assert res_vendor.headers["cache-control"] == "no-cache"

        res_vendor_units = await k.client.get("/static/vendor/secretsauce-units.js")
        assert res_vendor_units.status_code == 200
        assert res_vendor_units.headers["cache-control"] == "no-cache"

        # 5. Manifest serving
        res_manifest = await k.client.get("/manifest.webmanifest")
        assert res_manifest.status_code == 200
        data = res_manifest.json()
        assert len(data["icons"]) == 3


@pytest.mark.asyncio
async def test_importmap_vendor_version_changes_with_file_content(tmp_path: Path, monkeypatch):
    """Outside-in production wiring: editing a vendor file busts its importmap URL."""
    monkeypatch.setenv("SECRETSAUCE_DATA_DIR", str(tmp_path / "data"))
    monkeypatch.setenv("SECRETSAUCE_AI_PRICE_LIST_URL", "")
    app = build_app()
    vendor_ui = Path("secretsauce/static/vendor/secretsauce-ui.js")
    original = vendor_ui.read_bytes()
    try:
        async with app.router.lifespan_context(app):
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                before = _parse_importmap((await client.get("/")).text)["@secretsauce/ui"]
                assert "?v=" in before

                vendor_ui.write_bytes(original + b"\n// bumped\n")
                after = _parse_importmap((await client.get("/")).text)["@secretsauce/ui"]
                assert "?v=" in after
                assert after != before
    finally:
        vendor_ui.write_bytes(original)
