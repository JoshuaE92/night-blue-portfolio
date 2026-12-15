"""Write assets/updates.json: the public "Update log" lines, taken from git history.

Only commits whose message starts with "log:" count, so the log shows
milestones you chose, not every tweak. Write one like:

    git commit -m "log: cat cards pop out and tilt"

The page (update-log.js) reads the JSON and shows the newest first. Runs in
the GitHub Action (.github/workflows/update-log.yml) and by hand:

    python3 tools/update_log.py                  # real log: commits
    python3 tools/update_log.py "Commit pet:"    # try another prefix (testing)

Output: [{"date": "12.15.26", "text": "cat cards pop out and tilt"}, ...] newest first.
"""
import json
import subprocess
import sys
from pathlib import Path

PREFIX = sys.argv[1] if len(sys.argv) > 1 else "log:"
LIMIT = 8
OUT = Path(__file__).resolve().parent.parent / "assets" / "updates.json"

# %ad with --date=format = the commit's date as MM.DD.YY; %x1f / %x1e are separators that can't appear in a message
raw = subprocess.run(
    ["git", "log", "--date=format:%m.%d.%y", "--pretty=format:%ad%x1f%s%x1e"],
    capture_output=True, text=True, check=True).stdout

entries = []
for rec in raw.split("\x1e"):
    rec = rec.strip()
    if not rec:
        continue
    date, _, subject = rec.partition("\x1f")
    if subject.lower().startswith(PREFIX.lower()):
        text = subject[len(PREFIX):].strip()
        if text:
            entries.append({"date": date, "text": text})
    if len(entries) >= LIMIT:
        break

OUT.write_text(json.dumps(entries, indent=1) + "\n")
print(f"wrote {len(entries)} entries to {OUT}")
