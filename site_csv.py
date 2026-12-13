"""Write the CSV shown on the website: country/state/city merged into one location column.

Usage: python3 site_csv.py MERGED_CSV OUT_CSV  (index.csv itself keeps the separate columns)
"""
import csv
import sys


def location(row):
    # Country + city; state only when there is no city. Country first so flags line up.
    parts = [row.get("country") or "", row.get("city") or row.get("state") or ""]
    parts = [p.strip() for p in parts if p and p.strip()]
    return ", ".join(dict.fromkeys(parts))


def main(src, dst):
    with open(src, newline="") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        fields = [c for c in reader.fieldnames if c not in ("country", "state", "city")]
    fields.insert(fields.index("score") if "score" in fields else len(fields), "location")
    with open(dst, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({**row, "location": location(row)})


if __name__ == "__main__":
    main(*sys.argv[1:])
