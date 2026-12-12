from hashlib import sha256
import json
import sqlite3
from contextlib import closing

import pytest

from recallnest.cli import main


@pytest.fixture
def selected(tmp_path, sample_bytes, capsys):
    source = tmp_path / "input.json"
    data = json.loads(sample_bytes)
    data["messages"].append({"role": "user", "id": "other", "content": "private-other"})
    data["messages"][0]["metadata"] = {"extra": "private-raw"}
    source.write_text(json.dumps(data), encoding="utf-8")
    assert main(["import", str(source), "--data-dir", str(tmp_path)]) == 0
    capsys.readouterr()
    with closing(sqlite3.connect(tmp_path / "recallnest.sqlite3")) as connection:
        ids = dict(connection.execute("SELECT external_id,id FROM messages"))
    return ["export-selfdiff", "--data-dir", str(tmp_path)], ids


def test_only_current_chosen_text_once(selected, tmp_path, capsys):
    command, ids = selected
    command += ["--message", ids["u1"] + "@1"] * 2
    output = tmp_path / "selection.json"
    assert main(command) == 0
    preview = capsys.readouterr().out
    assert json.loads(preview)["message_count"] == 1
    assert not json.loads(preview)["written"] and not output.exists() and "练习" not in preview
    command += ["--output", str(output)]
    assert main(command) == 0
    original = output.read_text(encoding="utf-8")
    assert all(value not in original for value in ("private-", "复习卡片", "conversation-1", "metadata", "title"))
    payload = json.loads(original)
    assert payload["format"] == "recallnest.selection.v1"
    message, = payload["messages"]
    assert set(message) == {"conversation_id", "message_id", "role", "version", "text", "timestamp"}
    assert message["message_id"] == ids["u1"] and message["version"] == 1
    assert message["timestamp"] == "2026-10-14T08:00:00+00:00" and "练习" in message["text"]
    assert main(command) == 1
    assert output.read_text(encoding="utf-8") == original


@pytest.mark.parametrize("key,version", [("a1", "1"), ("other", "1"), ("u1", "2"), ("u1", "0")])
def test_fail_closed_for_whole_selection(selected, tmp_path, capsys, key, version):
    command, ids = selected
    output = tmp_path / "selection.json"
    assert main(command + ["--message", ids["u1"] + "@1", "--message", ids[key] + "@" + version,
                           "--output", str(output)]) == 1
    result = capsys.readouterr()
    assert not result.out and "private" not in result.err and not output.exists()


def test_export_pins_preview_bytes(selected, tmp_path, capsys):
    command, ids = selected
    command += ["--message", ids["u1"] + "@1"]
    output = tmp_path / "verified.json"
    assert main(command) == 0
    preview = json.loads(capsys.readouterr().out)
    fingerprint = preview["selection_sha256"]
    command += ["--output", str(output), "--expect-sha256"]
    assert main(command + ["0" * 64]) == 1
    assert not output.exists()
    assert main(command + [fingerprint]) == 0
    result = json.loads(capsys.readouterr().out)
    assert result == dict(preview, written=True)
    assert sha256(output.read_bytes()).hexdigest() == fingerprint
    row, = json.loads(output.read_bytes())["messages"]
    assert result["messages"] == [{k: row[k] for k in ("conversation_id", "message_id", "timestamp", "version")}]
    assert "练习" not in str(result)


def test_missing_archive_stays_missing(tmp_path):
    assert main(["export-selfdiff", "--data-dir", str(tmp_path), "--message",
                 "12345678-1234-1234-1234-123456789abc@1"]) == 1
    assert not list(tmp_path.iterdir())
