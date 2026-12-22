#!/usr/bin/env python3
"""Regenerate the app's Material Icons subset from the installed font package.

Requires FontTools with Brotli support. Run after adding an icon name to source.
The generated font keeps every ligature referenced by current source and the
historical built-in website catalogue, so exported link data remains compatible.
"""

from __future__ import annotations

import re
import subprocess
from pathlib import Path

from fontTools import agl, subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE_FONT = ROOT / "node_modules/@fontsource/material-icons/files/material-icons-latin-400-normal.woff2"
OUTPUT_FONT = ROOT / "src/assets/material-icons-subset.woff2"
OUTPUT_NAMES = ROOT / "src/data/materialIconNames.ts"
TOKEN = re.compile(r"(?<![\w])([a-z][a-z0-9]*(?:_[a-z0-9]+)*)(?![\w])")
HISTORICAL_FILES = (
    "src/data/itab.ts",
    "src/components/itab/addIconModalData.ts",
    "src/components/itab/sidebar/sidebarIcons.ts",
)


def icon_ligatures(font: TTFont) -> dict[str, list[tuple[str, object]]]:
    result: dict[str, list[tuple[str, object]]] = {}
    for lookup in font["GSUB"].table.LookupList.Lookup:
        if lookup.LookupType != 4:
            continue
        for subtable in lookup.SubTable:
            for base, ligatures in subtable.ligatures.items():
                for ligature in ligatures:
                    name = agl.toUnicode(base) + "".join(agl.toUnicode(x) for x in ligature.Component)
                    result.setdefault(name, []).append((base, ligature))
    return result


def source_text() -> str:
    texts = []
    for path in (ROOT / "src").rglob("*"):
        if path.suffix in {".vue", ".ts", ".js", ".json"}:
            texts.append(path.read_text(encoding="utf-8"))

    commits = subprocess.run(
        ["git", "log", "--all", "--format=%H", "--", *HISTORICAL_FILES],
        cwd=ROOT,
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    ).stdout.splitlines()
    for commit in set(commits):
        for path in HISTORICAL_FILES:
            result = subprocess.run(
                ["git", "show", f"{commit}:{path}"],
                cwd=ROOT,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            if result.returncode == 0:
                texts.append(result.stdout)
    return "\n".join(texts)


def main() -> None:
    if not SOURCE_FONT.is_file():
        raise SystemExit("Install npm dependencies before regenerating the icon font.")
    source = TTFont(SOURCE_FONT)
    ligatures = icon_ligatures(source)
    tokens = set(TOKEN.findall(source_text()))
    names = sorted(tokens & ligatures.keys())
    if not names:
        raise SystemExit("No Material Icons names were found in source.")

    font = TTFont(SOURCE_FONT)
    glyphs = {".notdef"}
    for lookup in font["GSUB"].table.LookupList.Lookup:
        if lookup.LookupType != 4:
            continue
        for subtable in lookup.SubTable:
            kept: dict[str, list[object]] = {}
            for base, entries in subtable.ligatures.items():
                matched = []
                for entry in entries:
                    name = agl.toUnicode(base) + "".join(agl.toUnicode(x) for x in entry.Component)
                    if name in names:
                        matched.append(entry)
                        glyphs.add(base)
                        glyphs.update(entry.Component)
                        glyphs.add(entry.LigGlyph)
                if matched:
                    kept[base] = matched
            subtable.ligatures = kept

    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["rlig"]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(glyphs=glyphs)
    subsetter.subset(font)
    font.flavor = "woff2"
    OUTPUT_FONT.parent.mkdir(parents=True, exist_ok=True)
    font.save(OUTPUT_FONT)

    entries = "".join(f"  {name!r},\n" for name in names).rstrip()
    OUTPUT_NAMES.write_text(
        "export const materialIconNames = new Set([\n" + entries + "\n])\n\n"
        + "export function isKnownMaterialIcon(value: unknown): value is string {\n"
        + "  return typeof value === 'string' && materialIconNames.has(value)\n"
        + "}\n",
        encoding="utf-8",
    )
    print(f"Wrote {len(names)} icon names and {OUTPUT_FONT.stat().st_size} font bytes.")


if __name__ == "__main__":
    main()
