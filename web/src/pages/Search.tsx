import { useLabels } from "../interfaceLanguage";
import { useEffect, useRef, useState } from "react";
import { query } from "../api";
import { useResource } from "../hooks";
import { useNavigation } from "../navigation";
import type { Filters as FilterValues, Page, SearchHit } from "../types";
import { EvidenceRail } from "../components/Evidence";
import { Filters, filterName } from "../components/Filters";
import { HighlightText } from "../components/Highlight";
import { Empty, Notice, Timestamp } from "../components/UI";
export function Search({
  text,
  searchRevision = 0,
}: {
  text: string;
  searchRevision?: number;
}) {
  const t = useLabels();
  const [filters, setFilters] = useState<FilterValues>({ q: text });
  const { go, showEvidence } = useNavigation();
  const result = useResource<{
    items: SearchHit[];
    mode: string;
    warning: { error_kind: string; detail: string } | null;
  }>(filters.q ? query("/search", filters) : null);
  const activeQuery = typeof filters.q === "string" ? filters.q : "";
  const lastRefresh = useRef(searchRevision);
  useEffect(() => {
    if (lastRefresh.current !== searchRevision) {
      lastRefresh.current = searchRevision;
      result.refresh();
    }
  }, [searchRevision]);
  const open = (hit: SearchHit) => {
    if (hit.entity_type === "message" && hit.evidence[0])
      showEvidence(hit.evidence[0]);
    else {
      const page = (
        {
          conversation: "conversations",
          knowledge: "knowledge",
          memory: "memories",
        } as Record<string, Page>
      )[hit.entity_type];
      if (page) go({ page, id: hit.id });
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t("搜索", "Search")}</h1>
          <p>
            {t(
              "检索原始消息、知识和当前生效的记忆。",
              "Search original messages, knowledge and active memories.",
            )}
          </p>
        </div>
      </div>
      <Filters
        value={filters}
        onChange={setFilters}
        fields={[
          "semantic",
          "entity_type",
          "type",
          "source",
          "tag",
          "project_id",
          "dates",
        ]}
      />
      <Notice error={result.error} busy={result.busy} />
      {result.data && (
        <>
          <p className="meta results-summary">
            {result.data.mode === "hybrid"
              ? t("文字 + 语义混合检索", "Hybrid search")
              : t("文字检索", "Text search")}{" "}
            · <strong className="tabular">{result.data.items.length}</strong>{" "}
            {t("项结果", "results")}
          </p>
          {result.data.warning && (
            <p className="warning" role="status">
              {t(
                "语义检索不可用，已回退文字检索：",
                "Semantic search unavailable. Using text search.",
              )}
              {result.data.warning.error_kind} · {result.data.warning.detail}
            </p>
          )}
          {result.data.items.map((hit) => (
            <article
              key={`${hit.entity_type}-${hit.id}`}
              className={
                hit.evidence.length > 0
                  ? "search-result has-evidence"
                  : "search-result"
              }
            >
              <div className="search-result-main">
                <button className="row-title" onClick={() => open(hit)}>
                  {hit.title}
                </button>
                <p className="meta search-result-meta">
                  <span className={`chip chip-entity chip-${hit.entity_type}`}>
                    {filterName(hit.entity_type, t)}
                  </span>
                  <span>{hit.source}</span>
                  <span aria-hidden="true">·</span>
                  <Timestamp value={hit.created_at} />
                </p>
                <p className="excerpt">
                  <HighlightText text={hit.excerpt} query={activeQuery} />
                </p>
                {hit.match_kind && (
                  <details className="match-trace">
                    <summary>
                      {
                        {
                          phrase: t("完整短语", "Exact phrase"),
                          tokens: t("部分词项", "Partial match"),
                          semantic: t("语义相似", "Semantic match"),
                        }[hit.match_kind]
                      }
                      {" · "}
                      {
                        {
                          current: t("引用可用", "Citations current"),
                          stale: t(
                            "全部引用过期，已降低排序",
                            "All citations outdated. Ranked lower.",
                          ),
                          mixed: t("部分引用过期", "Some citations outdated"),
                          none: t("无消息引用", "No message citations"),
                        }[hit.evidence_state ?? "none"]
                      }
                    </summary>
                    <p className="meta tabular">
                      {t("文字", "Text")} {hit.text_score?.toFixed(2)}{" "}
                      {t("· 语义", "· Semantic")}{" "}
                      {hit.semantic_score?.toFixed(2) ?? "未参与"}{" "}
                      {t("· 排序分", "· Rank score")} {hit.score.toFixed(2)}
                    </p>
                    <p className="meta">
                      {t(
                        "分数用于排序。请打开原文核对内容，过期引用须重新确认。",
                        "Scores determine order. Open the source to verify content and recheck outdated quotes.",
                      )}
                    </p>
                  </details>
                )}
              </div>
              {hit.evidence.length > 0 && (
                <EvidenceRail
                  evidence={hit.evidence}
                  highlightQuery={activeQuery}
                />
              )}
            </article>
          ))}
          {!result.data.items.length && (
            <Empty>
              {t(
                "没有匹配资料。可以缩短关键词或清除筛选。",
                "No results. Shorten your query or clear the filters.",
              )}
            </Empty>
          )}
        </>
      )}
      {!filters.q && (
        <Empty>
          {t("输入文字开始搜索。", "Type a search term to get started.")}
        </Empty>
      )}
    </>
  );
}
