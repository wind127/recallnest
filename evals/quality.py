"""Run fixed offline probes. Only synthetic case IDs and decisions are emitted."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
from contextlib import closing
from hashlib import sha256
import sqlite3
from tempfile import TemporaryDirectory

sys.path.insert(0, str(ROOT / "src"))
from recallnest.selection import select_for_selfdiff

MID = "12345678-1234-1234-1234-123456789abc"
CID = "22222222-1234-1234-1234-123456789abc"
WHEN = "2026-02-01T00:00:00+00:00"
CASES = [
    ("current", True, {}),
    ("deduplicated", True, {"twice": True}),
    ("microseconds", True, {"timestamp": "2026-02-01T00:00:00.123456+00:00"}),
    ("maximum-text", True, {"text": "甲" * 20000}),
    ("preserved-spacing", True, {"text": "  我先调试。  "}),
    ("unusable-conversation-id", False, {"cid": "invalid"}),
    ("assistant", False, {"role": "assistant"}),
    ("stale-version", False, {"version": 2}),
    ("undated", False, {"timestamp": None}),
    ("blank", False, {"text": " "}),
]


def probe(options):
    row = dict(cid=CID, version=1, timestamp=WHEN, role="user", text="我先验证。", twice=False)
    row.update(options)
    with TemporaryDirectory() as folder:
        root = Path(folder)
        with closing(sqlite3.connect(root / "recallnest.sqlite3")) as db:
            db.execute("CREATE TABLE messages(conversation_id, id, version, timestamp, role, content)")
            db.execute("INSERT INTO messages VALUES(?,?,?,?,?,?)",
                       (row["cid"], MID, row["version"], row["timestamp"], row["role"], row["text"]))
            db.commit()
        path = root / "selected.json"
        refs = [MID + "@1"] * (2 if row["twice"] else 1)
        try:
            preview = select_for_selfdiff(root, refs)
            result = select_for_selfdiff(root, refs, path, preview["selection_sha256"])
        except ValueError:
            if path.exists():
                raise AssertionError("Rejected export created a file")
            return False
        raw = path.read_bytes()
        if sha256(raw).hexdigest() != result["selection_sha256"] or result != dict(preview, written=True):
            raise AssertionError("Output changed after preview")
        if result["message_count"] != 1 or json.loads(raw)["messages"][0]["text"] != row["text"]:
            raise AssertionError("Excerpt lost or duplicated")
        return True


def main():
    rows = []
    for name, expected, *args in CASES:
        row = dict(id=name, expected=expected)
        try:
            observed = probe(*args)
            if type(observed) is not bool:
                raise TypeError("Expected a binary decision")
            row["actual"] = observed
        except Exception as error:
            row.update(actual=None, error=type(error).__name__)
        rows.append(row)
    failures = [row["id"] for row in rows if row["actual"] != row["expected"]]
    print(json.dumps(dict(suite="recallnest", version=1, cases=rows, failures=failures), indent=2))
    return int(bool(failures))


if __name__ == "__main__":
    sys.exit(main())
