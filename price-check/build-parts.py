#!/usr/bin/env python3
"""Rebuild the price book in ui/index.html from parts.csv.

parts.csv columns: name, category, low, high, aliases
  - low / high: rough used price in rand for a standard vehicle, good condition, 7–10 yrs old
  - aliases: extra search words, space separated (other names people use for the part)

Edit parts.csv (Excel or Google Sheets is fine, save as CSV), then run:
    python3 build-parts.py && python3 build-web.py
"""
import csv
import json
import pathlib
import sys

here = pathlib.Path(__file__).parent
ui = here / "ui" / "index.html"
START, END = "const P=", "];\nconst MAKES"

rows, seen, problems = [], set(), []
with open(here / "parts.csv", newline="", encoding="utf-8-sig") as f:
    for n, r in enumerate(csv.DictReader(f), start=2):
        name = (r.get("name") or "").strip()
        if not name:
            continue
        try:
            low, high = int(float(r["low"])), int(float(r["high"]))
        except (KeyError, TypeError, ValueError):
            problems.append(f"line {n}: '{name}' needs whole-number low and high prices")
            continue
        if low <= 0 or high < low:
            problems.append(f"line {n}: '{name}' has low {low} / high {high}")
            continue
        if name.lower() in seen:
            problems.append(f"line {n}: '{name}' is listed twice (kept the first)")
            continue
        seen.add(name.lower())
        rows.append([name, (r.get("category") or "Other").strip(), low, high, (r.get("aliases") or "").strip()])

if problems:
    print("Check these rows in parts.csv:\n  " + "\n  ".join(problems))
    if any("needs" in p or "has low" in p for p in problems):
        sys.exit(1)

src = ui.read_text(encoding="utf-8")
a = src.index(START) + len(START)
b = src.index(END) + 1
body = "[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]"
ui.write_text(src[:a] + body + src[b:], encoding="utf-8")
print(f"Price book: {len(rows)} parts in {len({r[1] for r in rows})} categories -> ui/index.html")
