"""Explicit, version-pinned excerpts for local SelfDiff imports."""
from contextlib import closing
import json
import re
import sqlite3

from .models import utc_iso


REFERENCE = re.compile(r"([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})@([1-9][0-9]{0,9})")


def select_for_selfdiff(data_dir, references, output=None):
    if not 1 <= len(references) <= 50:
        raise ValueError("Select 1 to 50 message references")
    if output and output.suffix.lower() != ".json":
        raise ValueError("Choose a new .json output file")
    selected = {}
    for reference in references:
        match = REFERENCE.fullmatch(reference)
        if not match or int(match[2]) > 2147483647:
            raise ValueError("Expected an internal message ID@VERSION")
        message_id, version = match[1], int(match[2])
        if selected.setdefault(message_id, version) != version:
            raise ValueError("Conflicting versions for one message")

    path = data_dir / "recallnest.sqlite3"
    if not path.is_file() or path.is_symlink():
        raise ValueError("Select an existing local RecallNest archive")
    messages = []
    try:
        with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as connection:
            connection.row_factory = sqlite3.Row
            connection.execute("BEGIN")
            for message_id, version in selected.items():
                row = connection.execute(
                    "SELECT conversation_id, id AS message_id, version, timestamp, role, content AS text "
                    "FROM messages WHERE id=? AND version=? AND role='user' AND length(content)<=20000",
                    (message_id, version),
                ).fetchone()
                if not row or not row["timestamp"] or utc_iso(row["timestamp"]) != row["timestamp"]:
                    raise ValueError("Select current, dated user messages of up to 20000 characters")
                if not row["text"].strip() or "\x00" in row["text"]:
                    raise ValueError("Invalid message text")
                messages.append(dict(row))
    except sqlite3.Error:
        raise ValueError("Cannot read the selected RecallNest archive") from None

    if output:
        payload = {"format": "recallnest.selection.v1", "messages": messages}
        with output.open("x", encoding="utf-8") as stream:
            json.dump(payload, stream, ensure_ascii=False, indent=2)
    return {
        "written": bool(output),
        "message_count": len(messages),
        "messages": [{key: row[key] for key in ("message_id", "version", "timestamp")} for row in messages],
    }
