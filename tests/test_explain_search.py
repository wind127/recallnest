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


@pytest.mark.parametrize("length", [600, 1000, 2600])
def test_message_evidence_contains_the_tail_match(length):
    raw = "内容" * (length // 2) + "项目　Ａ７"
    evidence = {"message_id": "m", "quote": raw[:500], "stale": False}
    service = SearchService(None, None)
    service.documents = lambda: [
        dict(id="m", entity_type="message", title="记录", text=raw, source="local",
             project_id=None, type="message", tags=[], created_at="2026-01-01", evidence=[evidence])
    ]
    hit = service.search("项目 a7")["items"][0]
    quote = hit["evidence"][0]["quote"]
    assert "项目　Ａ７" in quote
    assert quote in hit["excerpt"] and hit["excerpt"] in raw
    assert len(quote) <= 500 and len(hit["excerpt"]) <= 1000
    assert evidence["quote"] == raw[:500]
