"""Validate the canonical glossary and generate the UI and read-only JSON API."""
import html
import json
import re
import shutil
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "catalogue.json"
OUT = ROOT / "dist"


def validate(catalogue):
    for collection in ("terms", "sources", "groups"):
        items = catalogue[collection]
        ids = [item["id"] for item in items]
        if len(ids) != len(set(ids)) or not all(re.fullmatch(r"[a-z0-9-]+", key) for key in ids):
            raise ValueError(f"Repeated or invalid {collection} identifier")
    ids = {item["id"] for item in catalogue["terms"]}
    groups = {item["id"] for item in catalogue["groups"]}
    sources = {item["id"] for item in catalogue["sources"]}
    for src in catalogue["sources"]:
        if not src["url"].startswith(("https://", "method.html#")):
            raise ValueError(src["id"])
    for term in catalogue["terms"]:
        if (term["group"] not in groups or not term["sourceIds"]
                or not set(term["sourceIds"]) <= sources
                or not all(term.get(f) for f in ("title", "definition", "example"))):
            raise ValueError(term["id"])
    adjacent = {key: set() for key in ids}
    unique = set()
    for edge in catalogue["edges"]:
        left, right = edge["from"], edge["to"]
        key = (left, edge["relation"], right)
        if left == right or left not in ids or right not in ids or not edge["relation"] or key in unique:
            raise ValueError(key)
        unique.add(key)
        adjacent[left].add(right)
        adjacent[right].add(left)
    seen = set()
    pending = [next(iter(ids))]
    while pending:
        key = pending.pop()
        if key not in seen:
            seen.add(key)
            pending.extend(adjacent[key] - seen)
    if seen != ids:
        raise ValueError(f"Disconnected terms: {sorted(ids-seen)}")


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def make_mindmap(catalogue):
    terms = catalogue["terms"]
    groups = catalogue["groups"]
    counts = Counter(t["group"] for t in terms)
    total = sum((counts[g["id"]] + 1) * 35 + 32 for g in groups) + 76
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 {total}" width="1060" height="{total}" role="group" aria-label="Полная карта глоссария VoiceTutor">',
             '<style>text{font-family:Inter,Arial,sans-serif;fill:#f1eef8}a:hover rect,a:focus rect{stroke:#d9b8ff;stroke-width:2.5}</style>',
             f'<rect width="1060" height="{total}" fill="#10101e"/>',
             '<text x="30" y="42" font-size="26" font-weight="bold">Глоссарий VoiceTutor</text>',
             '<text x="30" y="68" font-size="15">Иерархия разделов и терминов. Выберите термин, чтобы открыть определение.</text>']
    y = 108
    last_header = y
    for group in groups:
        members = sorted((t for t in terms if t["group"] == group["id"]), key=lambda x: x["title"].casefold())
        accent = {"speech": "#72d3db", "tutoring": "#e9abce", "metrics": "#b79bff", "design": "#efbd75", "data": "#88b4ff"}[group["id"]]
        parts.append(f'<path d="M 45 {last_header} V {y} H 80" stroke="#8268a9" stroke-width="2" fill="none"/>')
        parts.append(f'<circle cx="45" cy="{y}" r="5" fill="{accent}"/><a href="index.html#map/group/{group["id"]}"><rect x="80" y="{y-18}" width="330" height="36" rx="9" fill="#2c2341" stroke="{accent}"/><text x="93" y="{y+6}" font-size="18" font-weight="bold">{html.escape(group["title"])}</text></a>')
        last_header = y
        for i, term in enumerate(members):
            ty = y + 35 * (i + 1)
            parts.append(f'<path d="M 410 {y} H 435 V {ty} H 470" stroke="#5c4c74" fill="none"/><a href="index.html#term/{term["id"]}"><rect x="470" y="{ty-14}" width="545" height="29" rx="6" fill="#1b1b2c" stroke="#474156"/><text x="482" y="{ty+5}" font-size="16">{html.escape(term["title"])}</text></a>')
        y += 35 * (len(members) + 1) + 32
    return "\n".join(parts + ["</svg>"])


def build():
    catalogue = json.loads(DATA.read_text(encoding="utf-8"))
    validate(catalogue)
    # Only this generated directory is replaced.
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "web", OUT, ignore=shutil.ignore_patterns("header.html"))
    header = (ROOT / "web" / "header.html").read_text(encoding="utf-8").strip()
    for filename, home in (("index.html", ""), ("method.html", "index.html")):
        target = OUT / filename
        markup = target.read_text(encoding="utf-8")
        target.write_text(markup.replace("__APP_HEADER__", header.replace("__HOME__", home)), encoding="utf-8")
    inline = json.dumps(catalogue, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    page = OUT / "index.html"
    page.write_text(page.read_text(encoding="utf-8").replace("__CATALOGUE__", inline), encoding="utf-8")
    api = OUT / "api" / "v1"
    for name in ("terms", "sources", "groups"):
        write_json(api / (name + ".json"), catalogue[name])
    for term in catalogue["terms"]:
        write_json(api / "terms" / (term["id"] + ".json"), term)
    for group in catalogue["groups"]:
        members = [term for term in catalogue["terms"] if term["group"] == group["id"]]
        write_json(api / "groups" / (group["id"] + ".json"), members)
    nodes = [{key: term[key] for key in ("id", "title", "group")} for term in catalogue["terms"]]
    write_json(api / "graph.json", {"nodes": nodes, "edges": catalogue["edges"]})
    write_json(api / "health.json", {"status": "ok", "version": catalogue["version"], "terms": len(nodes)})
    (OUT / "mindmap.svg").write_text(make_mindmap(catalogue), encoding="utf-8")
    print(f'{len(nodes)} terms, {len(catalogue["edges"])} directed edges, {len(catalogue["sources"])} sources')


if __name__ == "__main__":
    build()

