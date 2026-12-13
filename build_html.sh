#!/usr/bin/env bash
# Local build of index.html, mirrors the deploy workflow build step (keep in sync).
# Usage: build_html.sh [merged_csv]  (default: index.csv, rewritten in place)
set -euo pipefail
cd "$(dirname "$0")"
merged=${1:-index.csv}

python3 - "$merged" <<'EOF'
import csv, sys

def score(row):
    fields = ['author', 'topics', 'pages', 'country', 'state', 'city']
    return sum(1 for f in fields if (row.get(f) or '').strip())

# Load index.csv (generated, has score column)
with open('index.csv', newline='') as f:
    reader = csv.DictReader(f)
    slash_rows = {r['domain']: r for r in reader}

# Load slashindex.csv (manual entries, no score column)
with open('slashindex.csv', newline='') as f:
    reader = csv.DictReader(f, skipinitialspace=True)
    for r in reader:
        r['score'] = str(score(r))
        slash_rows[r['domain']] = r  # manual entries override

# Author equal to the domain is a scrape fallback, not a name.
for r in slash_rows.values():
    if (r.get('author') or '').strip().lower() == r['domain'].lower():
        r['author'] = ''
        r['score'] = str(score(r))

fields = ['domain', 'author', 'topics', 'pages', 'country', 'state', 'city', 'score']
with open(sys.argv[1], 'w', newline='') as f:
    writer = csv.DictWriter(f, fieldnames=fields, extrasaction='ignore')
    writer.writeheader()
    writer.writerows(slash_rows.values())
EOF

mkdir -p _site
python3 build_pages.py "$merged" _site

view="$(mktemp -d)/index.csv"
python3 site_csv.py "$merged" "$view"

uvx csvtotable \
  --overwrite \
  --title "SlashIndex" \
  --export \
  --description-html "@description.html" \
  --js link-domains.js \
  "$view" _site/index.html

# csvtotable has no <head> hook: inject meta/favicon after <title>.
python3 - <<'EOF'
from pathlib import Path
page = Path('_site/index.html')
html = page.read_text()
assert '</title>' in html
page.write_text(html.replace('</title>', '</title>\n' + Path('head.html').read_text(), 1))
EOF
