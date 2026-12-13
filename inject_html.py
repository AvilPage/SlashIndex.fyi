"""Post-process the csvtotable page: head.html after <title>, nav.html after <body>.

Usage: python3 inject_html.py PAGE  (csvtotable has no head/body hooks)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent


def main(page_path):
    page = Path(page_path)
    html = page.read_text()
    head = (ROOT / "head.html").read_text()
    favicon = re.search(r'rel="icon" href="([^"]+)"', head).group(1)
    nav = (ROOT / "nav.html").read_text().replace("{{favicon}}", favicon)
    # Navbar brings its own h1; drop csvtotable's (same id, would duplicate).
    html, n = re.subn(r'<h1 class="csvtotable-title"[^>]*>.*?</h1>\n?', "", html, count=1)
    assert n == 1 and "</title>" in html and "<body>" in html, "csvtotable markup changed"
    html = html.replace("</title>", "</title>\n" + head, 1).replace("<body>", "<body>\n" + nav, 1)
    page.write_text(html)


if __name__ == "__main__":
    main(sys.argv[1])
