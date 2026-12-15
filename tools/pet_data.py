"""Write assets/pet.json: daily GitHub contribution counts for Vivi, the commit pet.

Reads the public contributions calendar (the green squares on a GitHub
profile). No token needed, so it runs the same on your computer and in the
daily GitHub Action (.github/workflows/pet.yml).

    python3 tools/pet_data.py

Output shape (the widget reads this, so keep it stable):
    {"days": [{"date": "YYYY-MM-DD", "count": N}, ...], "updated": "ISO time"}
oldest -> newest, last 56 days (8 weeks = the 7x8 heat map).
"""
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

USER = "JoshuaE92"
URL = f"https://github.com/users/{USER}/contributions"
DAYS = 56
OUT = Path(__file__).resolve().parent.parent / "assets" / "pet.json"


def fetch(url):
    # curl instead of urllib, same as letterboxd.py: the python.org Python on
    # macOS often has no certificate bundle, so urllib fails on https.
    return subprocess.run(["curl", "-sSfL", "-A", "night-blue-portfolio pet", "--max-time", "30", url],
                          capture_output=True, text=True, check=True).stdout


def parse(html):
    # Each day is a cell: <td data-date="2026-12-14" id="contribution-day-component-0-0" ...>
    # Its count lives in a separate tooltip pointing at that id:
    # <tool-tip for="contribution-day-component-0-0" ...>3 contributions on December 14th.
    dates = {cell_id: date for date, cell_id in
             re.findall(r'data-date="(\d{4}-\d\d-\d\d)" id="([^"]+)"', html)}
    counts = {}
    for cell_id, text in re.findall(r'<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)', html):
        if cell_id not in dates:
            continue
        m = re.match(r"(\d+) contribution", text)
        counts[dates[cell_id]] = int(m.group(1)) if m else 0  # "No contributions on ..."
    return counts


def main():
    counts = parse(fetch(URL))
    if len(counts) < DAYS:
        # GitHub changed the page: fail loudly instead of writing empty data.
        sys.exit(f"only parsed {len(counts)} days, page format may have changed")
    days = [{"date": d, "count": counts[d]} for d in sorted(counts)[-DAYS:]]
    data = {"days": days, "updated": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    OUT.write_text(json.dumps(data, indent=1) + "\n")
    print(f"wrote {OUT.name}: {days[0]['date']} .. {days[-1]['date']}, "
          f"{sum(d['count'] for d in days)} contributions")


if __name__ == "__main__":
    main()
