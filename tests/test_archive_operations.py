"""Database work must stay bounded when reading or replaying long threads."""
from collections import Counter
import sqlite3

import pytest


def chain(size, external_id="thread"):
    return {
        "source": "fixture", "external_id": external_id, "title": "Archive",
        "raw": {"source_only": "not part of the list"}, "metadata": {"label": "demo"},
        "messages": [
            {"id": str(i), "role": "user", "content": f"item {i}", "parent_id": str(i - 1) if i else None}
            for i in range(size)
        ],
    }


@pytest.fixture
def operations(repo, monkeypatch):
    counts = Counter()
    connect = repo.db.connect

    def record(action, table, column, *_):
        if action == sqlite3.SQLITE_READ:
            counts[(table, column)] += 1
        return sqlite3.SQLITE_OK

    def traced():
        connection = connect()
        connection.set_trace_callback(lambda sql: counts.update([sql.split()[0].upper()]))
        connection.set_authorizer(record)
        return connection

    monkeypatch.setattr(repo.db, "connect", traced)
    return counts


def test_duplicate_import_does_not_rewrite_parent_links(repo, operations):
    source = chain(1200)
    cid = repo.import_conversations([source])["conversation_ids"][0]
    assert operations["UPDATE"] == 1  # The conversation revision, no parent rewrites.
    before = repo.get_conversation(cid)
    assert len(before["active_message_ids"]) == 1200
    operations.clear()
    replay = repo.import_conversations([source])
    assert replay["duplicates"] == 1 and replay["duplicate_messages"] == 1200
    assert operations["UPDATE"] == operations["INSERT"] == operations["DELETE"] == 0
    assert repo.get_conversation(cid) == before


def test_history_queries_do_not_grow_per_message(repo, operations):
    short, long = chain(1, "short"), chain(100)
    first, second = repo.import_conversations([short, long])["conversation_ids"]
    long["messages"][80]["content"] = "new version"
    long["messages"][50]["parent_id"] = "0"
    repo.import_conversations([long])
    operations.clear()
    assert repo.get_conversation(first)["message_count"] == 1
    queries = operations["SELECT"]
    operations.clear()
    detail = repo.get_conversation(second)
    assert operations["SELECT"] == queries
    assert [v["content"] for v in detail["messages"][80]["versions"]] == ["item 80", "new version"]
    assert [b["external_id"] for b in detail["branches"]] == ["49", "99"]
    assert [len(b["message_ids"]) for b in detail["branches"]] == [50, 51]
    assert detail["active_message_ids"] == detail["branches"][1]["message_ids"]
    assert sum(len(m["versions"]) for m in detail["messages"]) == 102


def test_list_does_not_read_raw_conversation_payloads(repo, operations):
    cid = repo.import_conversations([chain(3)])["conversation_ids"][0]
    operations.clear()
    [item] = repo.list_conversations(q="item 1")
    assert not operations[("conversations", "raw")]
    assert item["metadata"] == {"label": "demo"} and item["message_count"] == 3
    detail = repo.get_conversation(cid)
    assert item == {key: value for key, value in detail.items()
                    if key not in {"raw", "raw_versions", "messages", "branches", "active_message_ids"}}


def test_partial_reparent_checks_existing_ancestors_and_rolls_back(repo):
    source = chain(12)
    source["messages"].reverse()  # Parents can follow their children in a source export.
    cid = repo.import_conversations([source])["conversation_ids"][0]
    before = repo.get_conversation(cid)
    assert len(before["branches"][0]["message_ids"]) == 12
    source["messages"] = [dict(source["messages"][-1], parent_id="11")]
    with pytest.raises(ValueError, match="cycle"):
        repo.import_conversations([chain(2, "earlier"), source])
    assert [item["id"] for item in repo.list_conversations()] == [cid]
    assert repo.get_conversation(cid) == before
    assert len(repo.list_jobs()) == 1
