"""Build a profile page per user-submitted blog: <domain>.html, plus profiles.js, sitemap.xml, robots.txt.

Usage: python3 build_pages.py MERGED_CSV OUT_DIR  (OUT_DIR = site root, next to index.html)
Submitted domains come from slashindex.csv; their data and "similar blogs"
come from MERGED_CSV (index.csv merged with slashindex.csv).
"""
import csv
import json
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).parent
SITE = "https://slashindex.fyi"
# Needs a dot, so <domain>.html can never clash with index.html or other site files.
SAFE_DOMAIN = re.compile(r"^[a-z0-9-]+(\.[a-z0-9-]+)+$")
SIMILAR = 8


def split(value):
    return [v.strip() for v in (value or "").split(",") if v.strip()]


def similar(row, rows):
    topics = {t.lower() for t in split(row["topics"])}
    if not topics:
        return []
    scored = []
    for other in rows:
        if other["domain"] == row["domain"]:
            continue
        overlap = len(topics & {t.lower() for t in split(other["topics"])})
        if overlap:
            same_country = bool(row["country"]) and other["country"] == row["country"]
            scored.append((overlap, same_country, int(other.get("score") or 0), other["domain"], other))
    scored.sort(key=lambda s: s[:4], reverse=True)
    return [s[4] for s in scored[:SIMILAR]]


def render(row, rows, submitted, favicon):
    domain = row["domain"]
    name = row["author"] or domain
    e = escape
    location = ", ".join(v for v in (row["city"], row["state"], row["country"]) if v)
    pages = "".join(
        f'<li><a href="https://{e(domain)}/{e(p)}">/{e(p)}</a></li>' for p in dict.fromkeys(split(row["pages"]))
    )
    topics = "".join(
        f'<a class="chip" href="index.html?q={e(t)}">{e(t)}</a>' for t in split(row["topics"])
    )
    sims = "".join(
        f'<li><a href="{e(o["domain"]) + ".html" if o["domain"] in submitted else "https://" + e(o["domain"])}">'
        f'{e(o["domain"])}</a> <span class="muted">{e(o["author"])}</span></li>'
        for o in similar(row, rows)
    )
    desc = f"{name}: personal blog at {domain}" + (f" about {', '.join(split(row['topics'])[:4])}" if row["topics"] else "") + "."
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(name)} ({e(domain)}) · SlashIndex</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{SITE}/{e(domain)}.html">
<meta property="og:title" content="{e(name)} · SlashIndex">
<meta property="og:description" content="{e(desc)}">
{favicon}
<style>
:root {{ --paper: #fff; --ink: #1f2328; --muted: #656d76; --rule: #e6e8eb; --accent: #1d4ed8; --hover: #f3f4f6; }}
@media (prefers-color-scheme: dark) {{ :root {{ --paper: #0f1216; --ink: #e6e8eb; --muted: #9aa4af; --rule: #252a32; --accent: #6b9bff; --hover: #1b2027; }} }}
body {{ margin: 0; background: var(--paper); color: var(--ink); font: 16px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }}
a {{ color: var(--accent); text-decoration: none; }} a:hover {{ text-decoration: underline; }}
nav {{ position: sticky; top: 0; display: flex; align-items: center; justify-content: space-between; height: 3.25rem; padding: 0 24px; background: var(--paper); border-bottom: 1px solid var(--rule); box-shadow: 0 1px 4px rgba(0,0,0,.06); }}
nav .brand {{ display: inline-flex; align-items: center; gap: .5rem; font-weight: 700; font-size: 1.2rem; }}
nav .brand img {{ width: 22px; height: 22px; }}
nav .links {{ display: flex; gap: 1.75rem; font-size: .9rem; }}
nav .links a {{ color: var(--ink); opacity: .8; }} nav .links a.cta {{ color: var(--accent); opacity: 1; font-weight: 600; }}
main {{ max-width: 44rem; margin: 0 auto; padding: 2rem 24px 3rem; }}
h1 {{ margin: 0; font-size: 1.75rem; line-height: 1.2; }}
.site {{ font-size: 1.05rem; }}
.muted {{ color: var(--muted); }}
section {{ margin-top: 1.75rem; }}
h2 {{ margin: 0 0 .5rem; font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }}
.chip {{ display: inline-block; margin: 0 .35rem .35rem 0; padding: .15rem .6rem; border-radius: 999px; background: var(--hover); color: var(--ink); font-size: .875rem; }}
ul {{ margin: 0; padding-left: 1.1rem; }}
.visit {{ display: inline-block; margin-top: 1rem; padding: .45rem 1rem; border-radius: 6px; background: var(--accent); color: var(--paper); font-weight: 600; }}
.visit:hover {{ text-decoration: none; opacity: .9; }}
</style>
</head>
<body>
<nav>
  <a class="brand" href="index.html"><img src="{favicon_href(favicon)}" alt="">SlashIndex</a>
  <span class="links"><a class="cta" href="https://forms.gle/Vd8Y8U5EUJhEBaFG8">Add your blog</a><a href="https://github.com/AvilPage/SlashIndex.fyi">GitHub</a></span>
</nav>
<main>
  <h1>{e(name)}</h1>
  <div class="site"><a href="https://{e(domain)}">{e(domain)}</a>{f' <span class="muted">· {e(location)}</span>' if location else ''}</div>
  <a class="visit" href="https://{e(domain)}">Visit blog</a>
  {f'<section><h2>Topics</h2>{topics}</section>' if topics else ''}
  {f'<section><h2>Slash pages</h2><ul>{pages}</ul></section>' if pages else ''}
  {f'<section><h2>Similar blogs</h2><ul>{sims}</ul></section>' if sims else ''}
  <section class="muted" style="font-size:.875rem">Listed on <a href="index.html">SlashIndex</a>, a directory of personal blogs. Something wrong? <a href="https://github.com/AvilPage/SlashIndex.fyi/issues">Report an issue</a>.</section>
</main>
</body>
</html>
"""


def favicon_href(favicon):
    return re.search(r'href="([^"]+)"', favicon).group(1)


def main(merged_csv, out_dir):
    with open(merged_csv, newline="") as f:
        rows = [r for r in csv.DictReader(f) if r.get("domain")]
    with open(ROOT / "slashindex.csv", newline="") as f:
        submitted = {r["domain"].strip() for r in csv.DictReader(f, skipinitialspace=True)}
    submitted = {d for d in submitted if SAFE_DOMAIN.match(d)}  # domain becomes a file name
    favicon = next(l for l in (ROOT / "head.html").read_text().splitlines() if 'rel="icon"' in l)
    by_domain = {r["domain"]: r for r in rows}

    out = Path(out_dir)
    out.mkdir(exist_ok=True)
    built = sorted(d for d in submitted if d in by_domain)
    for domain in built:
        (out / f"{domain}.html").write_text(render(by_domain[domain], rows, submitted, favicon))
    # Read by link-domains.js to add profile links in the table.
    (out / "profiles.js").write_text(f"window.SI_PROFILES = {json.dumps(built)};\n")
    urls = [f"{SITE}/"] + [f"{SITE}/{d}.html" for d in built]
    (out / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{escape(u)}</loc></url>\n" for u in urls)
        + "</urlset>\n"
    )
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n")
    print(f"Built {len(built)} profile page(s) in {out}")


if __name__ == "__main__":
    main(*sys.argv[1:])
