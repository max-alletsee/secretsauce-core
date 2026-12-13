import hashlib
import json
from pathlib import Path
from typing import Any
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import FileResponse, HTMLResponse

import secretsauce
from secretsauce.auth import verify_session_cookie

router = APIRouter()

STATIC_DIR = Path(__file__).resolve().parent.parent.parent / "static"

_static_hash_cache: dict[Path, tuple[int, str]] = {}


def _static_file_hash(target: Path) -> str | None:
    """Short content hash of a static file, re-read only when mtime changes."""
    try:
        mtime_ns = target.stat().st_mtime_ns
    except FileNotFoundError:
        _static_hash_cache.pop(target, None)
        return None
    cached = _static_hash_cache.get(target)
    if cached is None or cached[0] != mtime_ns:
        digest = hashlib.sha256(target.read_bytes()).hexdigest()[:16]
        cached = (mtime_ns, digest)
        _static_hash_cache[target] = cached
    return cached[1]


def _vendor_url(norm_base: str, filename: str) -> str:
    file_hash = _static_file_hash(STATIC_DIR / "vendor" / filename)
    suffix = f"?v={file_hash}" if file_hash else ""
    return f"{norm_base}static/vendor/{filename}{suffix}"


def compute_precache_info() -> dict[str, Any]:
    if not STATIC_DIR.exists():
        return {"build": "dev", "files": []}
    files = []
    hasher = hashlib.sha256()
    for p in sorted(STATIC_DIR.rglob("*")):
        if p.is_file() and p.name != "sw.js" and p.name != "index.html":
            content = p.read_bytes()
            rel = "/" + p.relative_to(STATIC_DIR.parent).as_posix()
            if rel.startswith("/static/vendor/"):
                rel = f"{rel}?v={hashlib.sha256(content).hexdigest()[:16]}"
            files.append(rel)
            hasher.update(content)
    version = getattr(secretsauce, "__version__", "0.1.0")
    hasher.update(version.encode("utf-8"))
    return {"build": hasher.hexdigest()[:16], "files": files}


@router.get("/manifest.webmanifest")
async def get_manifest(request: Request) -> Response:
    kernel = getattr(request.app.state, "kernel", None)
    base_path = kernel.config.base_path if kernel else "/"
    if not base_path.endswith("/"):
        base_path += "/"

    household_name = None
    cookie = request.cookies.get("ss_session")
    if kernel and cookie:
        passphrase_info = await kernel.household.get_passphrase_info()
        if passphrase_info is not None:
            session_data = verify_session_cookie(
                cookie, kernel.key_manager, passphrase_info["passphrase_version"]
            )
            if session_data:
                cfg = await kernel.household.get_config()
                household_name = cfg.get("household_name")

    name = f"Secret Sauce – {household_name}" if household_name else "Secret Sauce"

    manifest_data = {
        "id": base_path,
        "name": name,
        "short_name": "Secret Sauce",
        "start_url": base_path,
        "scope": base_path,
        "display": "standalone",
        "background_color": "#faf7f2",
        "theme_color": "#c2410c",
        "icons": [
            {"src": f"{base_path}static/icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": f"{base_path}static/icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": f"{base_path}static/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
        "share_target": {
            "action": f"{base_path}share",
            "method": "GET",
            "params": {"title": "title", "text": "text", "url": "url"},
        },
    }
    return Response(
        content=json.dumps(manifest_data, indent=2),
        media_type="application/manifest+json",
        headers={"Cache-Control": "no-cache"},
    )


@router.get("/sw.js")
async def get_sw(request: Request) -> Response:
    sw_path = STATIC_DIR / "sw.js"
    if not sw_path.exists():
        content = "/* sw.js not found - development mode */"
    else:
        content = sw_path.read_text(encoding="utf-8")

    # Hashing every static file is done once at boot, not per request.
    kernel = getattr(request.app.state, "kernel", None)
    precache_data = (kernel.precache_info if kernel else None) or compute_precache_info()
    content = content.replace("__SS_PRECACHE__", json.dumps(precache_data))

    return Response(
        content=content,
        media_type="text/javascript",
        headers={"Cache-Control": "no-cache"},
    )


@router.get("/static/{file_path:path}")
async def get_static_file(file_path: str, request: Request) -> Response:
    if file_path == "sw.js" or file_path == "index.html" or ".." in file_path:
        raise HTTPException(status_code=404, detail="Not found")
    target = (STATIC_DIR / file_path).resolve()
    static_resolved = STATIC_DIR.resolve()
    try:
        target.relative_to(static_resolved)
    except ValueError:
        raise HTTPException(status_code=404, detail="Not found")

    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    # Unhashed vendor bundles change across releases; only cache them immutably
    # when requested with a content-version query param (as rendered in importmap).
    if file_path.startswith("vendor/") and not request.query_params.get("v"):
        cache_control = "no-cache"
    else:
        cache_control = "public, max-age=31536000, immutable"

    return FileResponse(
        target,
        headers={"Cache-Control": cache_control},
    )


@router.get("/assets/{file_path:path}")
async def get_asset_file_fallback(file_path: str, request: Request) -> Response:
    return await get_static_file(f"assets/{file_path}", request)


def render_index_html(kernel, base_path: str) -> str:
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        template = index_file.read_text(encoding="utf-8")
    else:
        template = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Secret Sauce</title>
  <script>__SS_INJECT__</script>
</head>
<body>
  <div id="app"></div>
</body>
</html>"""
    norm_base = base_path if base_path.endswith("/") else f"{base_path}/"
    if norm_base != "/":
        template = template.replace('href="/manifest.webmanifest"', f'href="{norm_base}manifest.webmanifest"')
        template = template.replace('href="/static/', f'href="{norm_base}static/')
        template = template.replace('src="/static/', f'src="{norm_base}static/')

    ss_meta = {
        "boot_id": kernel.boot_id if kernel else "dev",
        "base_path": base_path,
        "version": getattr(secretsauce, "__version__", "0.1.0"),
    }
    meta_tag = f"<script>window.__SS__ = {json.dumps(ss_meta)};</script>"
    import_map_tag = f"""<script type="importmap">
    {{
      "imports": {{
        "vue": "{_vendor_url(norm_base, 'vue.js')}",
        "pinia": "{_vendor_url(norm_base, 'pinia.js')}",
        "vue-router": "{_vendor_url(norm_base, 'vue-router.js')}",
        "@secretsauce/ui": "{_vendor_url(norm_base, 'secretsauce-ui.js')}",
        "@secretsauce/units": "{_vendor_url(norm_base, 'secretsauce-units.js')}"
      }}
    }}
    </script>"""
    combined_inject = f"{meta_tag}\n{import_map_tag}"

    if "<script>__SS_INJECT__</script>" in template:
        return template.replace("<script>__SS_INJECT__</script>", combined_inject)
    elif "__SS_INJECT__" in template:
        return template.replace("__SS_INJECT__", f"window.__SS__ = {json.dumps(ss_meta)};")
    elif "<head>" in template:
        return template.replace("<head>", f"<head>\n{combined_inject}")
    return f"{combined_inject}\n" + template
