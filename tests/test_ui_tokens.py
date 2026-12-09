"""UI sources may only use PrimeVue theme tokens that actually exist.

PrimeVue 4 defines the suffixed radius tokens (--p-border-radius-none/-xs/-sm/
-md/-lg/-xl) and role tokens such as --p-content-border-radius, but no plain
--p-border-radius. `var(--p-border-radius)` therefore resolves to nothing and
renders square corners in every theme.
"""
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
UI_SOURCE_DIRS = [
    ROOT / "shell" / "src",
    *sorted((ROOT / "shell" / "packages").glob("*/src")),
    *sorted((ROOT / "secretsauce" / "plugins" / "core").glob("*/ui/src")),
]
UI_FILES = sorted(
    path
    for directory in UI_SOURCE_DIRS
    for path in directory.rglob("*")
    if path.suffix in {".vue", ".ts", ".css"}
)
UNDEFINED_RADIUS = re.compile(r"var\(\s*--p-border-radius\s*[,)]")


def test_ui_sources_are_found():
    assert len(UI_FILES) > 20


@pytest.mark.parametrize("path", UI_FILES, ids=lambda p: p.relative_to(ROOT).as_posix())
def test_no_undefined_border_radius_token(path: Path):
    lines = path.read_text(encoding="utf-8").splitlines()
    hits = [number for number, line in enumerate(lines, 1) if UNDEFINED_RADIUS.search(line)]
    assert not hits, (
        f"var(--p-border-radius) is not defined by PrimeVue 4; "
        f"use var(--p-content-border-radius) (lines {hits})"
    )
