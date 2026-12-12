import pytest
from recallnest.search import SearchService, source_excerpt, evidence_state


def test_normalized_match_outranks_stale_and_retains_original_source():
    svc = SearchService(None, None)
    raw = "段落 " * 600 + "ﬁle　３２" + " 结尾" * 600
    base = dict(title="示例", entity_type="knowledge", source="local", project_id=None,
                type="note", tags=[], created_at="2026-01-01")
    svc.documents = lambda: [
        dict(base, id="a", text="file 32", evidence=[dict(stale=True)]),
        dict(base, id="z", text=raw, evidence=[dict(stale=False)]),
    ]
    one, two = svc.search("FILE  32")["items"]
    assert one["match_kind"] == "phrase"
    assert one["id"] == "z" and two["evidence_state"] == "stale"
    assert "ﬁle　３２" in one["excerpt"] and one["excerpt"] in raw
    assert not any(key.startswith("_") for key in one)
    assert evidence_state([{"stale": True}, {"stale": False}]) == "mixed"
    assert source_excerpt(raw, "") == raw[:1000]
    with pytest.raises(ValueError):
        svc.search("\u200b")
