import { useEffect, useState } from "react";
import { api, entityPath, query } from "../api";
import { useAction, useResource } from "../hooks";
import type { Filters as FilterValues, Memory } from "../types";
import { EvidenceRail } from "../components/Evidence";
import { EntityEditor } from "../components/EntityEditor";
import { Filters, names } from "../components/Filters";
import { Empty, History, Notice, Timestamp } from "../components/UI";
export function Memories({ initialId }: { initialId?: string } = {}) {
  const [filters, setFilters] = useState<FilterValues>({});
  const [selected, setSelected] = useState(initialId || "");
  const [reviewOnly, setReviewOnly] = useState(false);
  const [editing, setEditing] = useState<"new" | "edit">();
  useEffect(() => {
    setEditing(undefined);
  }, [selected, initialId]);
  const action = useAction();
  const list = useResource<{ items: Memory[] }>(query("/memories", filters));
  const context = useResource<{ items: Memory[] }>("/memories/context");
  const detail = useResource<Memory>(
    selected ? entityPath("memories", selected) : null,
  );
  useEffect(() => {
    if (initialId) setSelected(initialId);
  }, [initialId]);
  const reviewReasons = (item: Memory) => {
    const reasons = [];
    if (item.status === "candidate") reasons.push("待确认");
    if (item.evidence.some(e => e.stale)) reasons.push("引用过期");
    if (item.expires_at && Date.parse(item.expires_at) <= Date.now()) reasons.push("已到期");
    return reasons;
  };
  const visible = list.data?.items.filter(item => !reviewOnly || reviewReasons(item).length);
  const current = detail.data;
  const related = context.data?.items.filter(item =>
    current?.subject?.trim() && current.id !== item.id && current.category === item.category &&
    current.project_id === item.project_id &&
    current.subject.trim().normalize("NFKC").toLowerCase() === item.subject?.trim().normalize("NFKC").toLowerCase()
  ) ?? [];
  const update = (status: string) =>
    action.run(async () => {
      await api.patch(entityPath("memories", selected), { status });
      detail.refresh();
      list.refresh();
      context.refresh();
    });
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>我的记忆</h1>
          <p>亲自确认后，记忆才会用于个性化对话。</p>
        </div>
        <button className="primary" onClick={() => setEditing("new")}>
          新建记忆
        </button>
      </div>
      <div className="context-banner">
        <p className="context-summary">
          当前用于个性化的记忆：{context.data?.items.length ?? "…"} 条
        </p>
        <p className="meta">
          是否生效以服务返回的当前上下文为准。历史证据与状态变化始终保留。
        </p>
      </div>
      <Notice
        busy={context.busy || list.busy}
        error={context.error || list.error}
      />
      <Filters
        value={filters}
        onChange={(v) => {
          setFilters(v);
          setSelected("");
        }}
        fields={["status", "category"]}
      />
      <div className="workbench">
        <section className="document-list" aria-label="记忆列表">
          <label className="list-filter-toggle">
            <input
              type="checkbox"
              checked={reviewOnly}
              onChange={(event) => {
                setReviewOnly(event.target.checked);
                setSelected("");
              }}
            />
            <span>只看待确认、引用过期或已到期的记忆</span>
          </label>
          {["preference", "background", "goal", "state", "constraint"].map(
            (category) => {
              const items = visible?.filter((m) => m.category === category);
              return items?.length ? (
                <section key={category}>
                  <h2 className="group-heading">{names[category]}</h2>
                  {items.map((item) => {
                    const extraReasons = reviewReasons(item).filter(
                      (reason) => reason !== names[item.status],
                    );
                    const isActive = context.data?.items.some(
                      (m) => m.id === item.id,
                    );
                    return (
                      <div
                        key={item.id}
                        className={`document-row ${selected === item.id ? "selected" : ""}`}
                      >
                        <button
                          className="row-title"
                          onClick={() => setSelected(item.id)}
                        >
                          {item.content}
                        </button>
                        <p className="meta row-badges">
                          <span className={`chip chip-status-${item.status}`}>
                            {names[item.status]}
                          </span>
                          {item.subject && (
                            <span className="row-subject">{item.subject}</span>
                          )}
                          {extraReasons.map((reason) => (
                            <span className="chip chip-warn" key={reason}>
                              {reason}
                            </span>
                          ))}
                          {isActive && (
                            <span className="chip chip-active">当前生效</span>
                          )}
                        </p>
                      </div>
                    );
                  })}
                </section>
              ) : null;
            },
          )}
          {visible && !visible.length && (
            <Empty>{reviewOnly ? "当前筛选下没有待复核项。" : "暂无记忆。可手写候选，或导入对话后整理。"}</Empty>
          )}
        </section>
        <section className="reading-pane" aria-label="记忆详情">
          <Notice
            busy={detail.busy || action.busy}
            error={detail.error || action.error}
          />
          {detail.data ? (
            <>
              <div className="actions pane-toolbar triage-toolbar">
                <div className="triage-decisions">
                  {detail.data.status === "candidate" && (
                    <>
                      <button
                        className="primary btn-confirm"
                        disabled={action.busy}
                        onClick={() => update("confirmed")}
                      >
                        确认记忆
                      </button>
                      <button
                        className="btn-reject"
                        disabled={action.busy}
                        onClick={() => update("rejected")}
                      >
                        拒绝记忆
                      </button>
                    </>
                  )}
                  {["confirmed", "candidate"].includes(detail.data.status) && (
                    <button
                      className="btn-expire"
                      disabled={action.busy}
                      onClick={() => update("expired")}
                    >
                      使记忆过期
                    </button>
                  )}
                </div>
                <button
                  className="btn-edit-secondary"
                  onClick={() => setEditing("edit")}
                >
                  编辑记忆
                </button>
              </div>
              <div className="detail-with-evidence">
                <article className="memory-detail">
                  <div className="memory-header">
                    <h2>
                      {names[detail.data.category]}：
                      {detail.data.subject || "未指定主题"}
                    </h2>
                    <span className={`chip chip-status-${detail.data.status}`}>
                      {names[detail.data.status]}
                    </span>
                  </div>
                  <div className="memory-statement-card">
                    <p className="memory-content">{detail.data.content}</p>
                  </div>
                  {related.length > 0 && (
                    <aside className="related-memories">
                      <h3>同主题生效记忆</h3>
                      <p className="meta">
                        确认前请比较内容。这里只列同项目、同类别的同名主题，不会自动替换。
                      </p>
                      <div className="related-memory-list">
                        {related.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => setSelected(item.id)}
                          >
                            {item.content}
                          </button>
                        ))}
                      </div>
                    </aside>
                  )}
                  <div className="meta-facts">
                    <p className="meta">
                      状态：{names[detail.data.status]} · 来源：
                      {detail.data.source}
                    </p>
                    <p className="meta tabular">
                      生效：
                      <Timestamp value={detail.data.effective_at} />
                      <br />
                      过期：
                      {detail.data.expires_at ? (
                        <Timestamp value={detail.data.expires_at} />
                      ) : (
                        "未设置"
                      )}
                    </p>
                  </div>
                  {context.data && (
                    <p
                      className={
                        context.data.items.some((m) => m.id === selected)
                          ? "success"
                          : "meta context-inactive"
                      }
                    >
                      {context.data.items.some((m) => m.id === selected)
                        ? "当前用于个性化"
                        : "当前不在个性化上下文中"}
                    </p>
                  )}
                  {detail.data.supersedes && (
                    <button
                      onClick={() => setSelected(detail.data!.supersedes!)}
                    >
                      查看被替代的记忆
                    </button>
                  )}
                  <History history={detail.data.history} />
                </article>
                <EvidenceRail evidence={detail.data.evidence} />
              </div>
            </>
          ) : (
            !detail.busy && <Empty>选择一条记忆，核对原文、时间和状态。</Empty>
          )}
        </section>
      </div>
      {editing && (
        <EntityEditor
          kind="memories"
          entity={editing === "edit" ? detail.data : undefined}
          onClose={() => setEditing(undefined)}
          onSaved={(id) => {
            setEditing(undefined);
            setSelected(id);
            detail.refresh();
            list.refresh();
            context.refresh();
          }}
        />
      )}
    </>
  );
}
