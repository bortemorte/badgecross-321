"""
Report the license status of every crest referenced in seed_teams.json.

Looks each file up on Wikimedia (imageinfo/extmetadata) and flags non-free ("fair use") crests.
Read-only: nothing is downloaded or written. Usage: python scripts/check_logo_licenses.py
"""
from __future__ import annotations

import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "BadgeCross321-DataBuilder/0.1 (open-source fan project)"


def api(host: str, titles: list[str]) -> dict:
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "formatversion": 2, "prop": "imageinfo",
        "iiprop": "extmetadata", "titles": "|".join(titles),
    })
    req = urllib.request.Request(f"https://{host}/w/api.php?{q}", headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    teams = json.loads((ROOT / "scripts/data/seed_teams.json").read_text(encoding="utf-8"))
    by_host: dict[str, dict[str, str]] = {}  # api host -> {File:title -> team id}
    for t in teams:
        parts = urllib.parse.urlparse(t.get("logoUrl", "")).path.split("/")  # /wikipedia/en/5/56/Name.svg
        if len(parts) < 5:
            continue
        host = "commons.wikimedia.org" if parts[1] == "commons" or parts[1] == "wikipedia" and parts[2] == "commons" else f"{parts[2]}.wikipedia.org"
        title = "File:" + urllib.parse.unquote(parts[-1]).replace("_", " ")
        by_host.setdefault(host, {})[title] = t["id"]

    free, nonfree, unknown = [], [], []
    for host, titles in by_host.items():
        items = list(titles)
        for i in range(0, len(items), 40):
            data = api(host, items[i:i + 40])
            q = data.get("query", {})
            alias = {n["from"]: n["to"] for n in q.get("normalized", [])}
            pages = {p["title"]: p for p in q.get("pages", [])}
            for title in items[i:i + 40]:
                team = titles[title]
                meta = (pages.get(alias.get(title, title), {}).get("imageinfo") or [{}])[0].get("extmetadata", {})
                lic = meta.get("LicenseShortName", {}).get("value", "")
                nonfree_flag = meta.get("NonFree", {}).get("value", "") == "true" or "fair use" in lic.lower()
                (nonfree if nonfree_flag else free if lic else unknown).append((team, lic or "?"))

    print(f"Free / public-domain-style license : {len(free)}")
    for t, l in sorted(free):
        print(f"   {t:<22} {l}")
    print(f"\nNON-FREE (fair use on Wikipedia only): {len(nonfree)}")
    for t, l in sorted(nonfree):
        print(f"   {t:<22} {l}")
    print(f"\nUnknown / not found: {len(unknown)}")
    for t, l in sorted(unknown):
        print(f"   {t}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
