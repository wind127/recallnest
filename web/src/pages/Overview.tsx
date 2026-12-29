import { useLabels } from "../interfaceLanguage";
import { useEffect, useState } from "react";
import { api, entityPath } from "../api";
import { useAction, useResource } from "../hooks";
import { useNavigation } from "../navigation";
import type { Job, Knowledge, ReviewCard } from "../types";
import { Empty, Notice, Timestamp } from "../components/UI";
const jobNames: Record<string, string> = {
  queued: "等待整理",
  running: "正在整理",
  completed: "整理完成",
  failed: "整理失败",
};
export function Overview({
  onImport,
  codexMode = false,
}: {
  onImport: () => void;
  codexMode?: boolean;
}) {
  const t = useLabels();
  const stats = useResource<Record<string, number>>("/stats");
  const knowledge = useResource<{ items: Knowledge[] }>("/knowledge");
  const reviews = useResource<{ items: ReviewCard[] }>("/reviews?due=true");
  const jobs = useResource<{ items: Job[] }>("/jobs");
  const action = useAction();
  const { go } = useNavigation();
  const [progress, setProgress] = useState("");
  const refresh = () => {
    stats.refresh();
    knowledge.refresh();
    reviews.refresh();
    jobs.refresh();
  };
  const pending = jobs.data?.items.some((job) =>
    ["queued", "running"].includes(job.status),
  );
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => {
      jobs.refresh();
      stats.refresh();
      knowledge.refresh();
      reviews.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [pending]);
  const operate = (job: Job, retry = false) =>
    action.run(async () => {
      if (retry) await api.post(entityPath("jobs", job.id) + "/retry");
      await api.post(entityPath("jobs", job.id) + "/run");
      refresh();
    });
  const batch = () =>
    action.run(async () => {
      const failed =
        jobs.data?.items.filter((job) => job.status === "failed") || [];
      const errors: string[] = [];
      for (let i = 0; i < failed.length; i++) {
        setProgress(`重试整理 ${i + 1} / ${failed.length}`);
        try {
          await api.post(entityPath("jobs", failed[i].id) + "/retry");
          await api.post(entityPath("jobs", failed[i].id) + "/run");
        } catch {
          errors.push(failed[i].id);
        }
      }
      setProgress(
        `批量重试完成，共 ${failed.length} 项${errors.length ? `，请求失败 ${errors.length} 项` : ""}。请检查各任务最终状态。`,
      );
      refresh();
    });
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t("概览", "Overview")}</h1>
          <p>
            {t(
              "让每次对话留下可查阅的知识，也留下下一次复习。",
              "Find what you learned and plan your next review.",
            )}
          </p>
        </div>
        <button className="primary" onClick={onImport}>
          {t("导入对话", "Import")}
        </button>
      </div>
      <Notice busy={stats.busy} error={stats.error} />
      {stats.data && (
        <>
          <dl className="stats-strip">
            {(
              [
                ["conversations", t("对话", "Conversations")],
                ["messages", t("消息", "Messages")],
                ["knowledge", t("知识", "Knowledge")],
                ["confirmed_memories", t("已确认记忆", "Confirmed memories")],
                ["due_reviews", t("到期复习", "Reviews due")],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{stats.data![key]}</dd>
              </div>
            ))}
          </dl>
          {stats.data.conversations === 0 && (
            <Empty>
              <h2>{t("还没有对话档案", "Your archive is empty")}</h2>
              <p>
                {codexMode
                  ? t(
                      "导入历史对话，或在 Codex 中保存当前对话。",
                      "Import a conversation or save the current one in Codex.",
                    )
                  : t(
                      "导入历史对话，或开始一次新的对话。",
                      "Import a conversation or start a new one.",
                    )}
              </p>
              <div className="actions">
                <button onClick={onImport}>
                  {t("选择导入文件", "Choose file to import")}
                </button>
                <button onClick={() => go({ page: "conversations" })}>
                  {codexMode
                    ? t("查看对话档案", "View archive")
                    : t("开始新对话", "Start conversation")}
                </button>
                <button
                  disabled={action.busy}
                  onClick={() =>
                    action.run(async () => {
                      await api.post("/demo");
                      refresh();
                    })
                  }
                >
                  {t("载入明确标记的合成示例", "Load synthetic samples")}
                </button>
              </div>
              <p className="meta">
                {t(
                  "合成示例不调用模型，用于体验资料、证据与复习流程。",
                  "Explore the archive, quotes and reviews without a model.",
                )}
              </p>
            </Empty>
          )}
        </>
      )}
      <div className="overview-reading">
        <section>
          <h2>{t("最近的知识", "Recent knowledge")}</h2>
          <Notice busy={knowledge.busy} error={knowledge.error} />
          {knowledge.data?.items.slice(0, 5).map((note) => (
            <div className="document-row" key={note.id}>
              <button
                className="row-title"
                onClick={() => go({ page: "knowledge", id: note.id })}
              >
                {note.title}
              </button>
              <p>{note.summary}</p>
              <p className="meta">
                <Timestamp value={note.created_at} />
              </p>
            </div>
          ))}
          {knowledge.data && !knowledge.data.items.length && (
            <p className="meta">
              {t(
                "暂无知识。导入对话后运行整理，或手动新建。",
                "Import and organize conversations or add an entry manually.",
              )}
            </p>
          )}
        </section>
        <section className="next-review">
          <h2>{t("下一次复习", "Next review")}</h2>
          <Notice busy={reviews.busy} error={reviews.error} />
          {reviews.data?.items[0] ? (
            <div className="next-review-card">
              <h3>{reviews.data.items[0].question}</h3>
              <p className="meta">
                {t("到期：", "Due")}
                <Timestamp value={reviews.data.items[0].due_at} />
              </p>
              <button
                className="btn-accent-subtle"
                onClick={() =>
                  go({ page: "review", id: reviews.data!.items[0].id })
                }
              >
                {t("开始复习", "Start review")}
              </button>
            </div>
          ) : (
            <p className="meta">{t("当前没有到期卡片。", "No cards due.")}</p>
          )}
        </section>
      </div>
      <section className="jobs">
        <div className="section-heading">
          <h2>{t("整理任务", "Organization tasks")}</h2>
          <div className="actions">
            <button disabled={action.busy} onClick={() => jobs.refresh()}>
              {t("刷新任务", "Refresh tasks")}
            </button>
            <button
              disabled={
                codexMode ||
                action.busy ||
                !jobs.data?.items.some((job) => job.status === "failed")
              }
              onClick={batch}
            >
              {t("批量重试失败整理", "Retry failed tasks")}
            </button>
          </div>
        </div>
        {codexMode && (
          <p className="meta">
            回到 Codex 输入「用 $recallnest
            整理待处理会话」。这里查看结果、复习和确认记忆；整理会随 Codex
            使用消耗现有额度。
          </p>
        )}
        <Notice error={jobs.error || action.error} busy={action.busy} />
        {progress && <p role="status">{progress}</p>}
        {jobs.data && jobs.data.items.length > 0 && (
          <div className="jobs-list">
            {jobs.data.items.map((job) => (
              <div className="job-row" key={job.id}>
                <div>
                  <strong className={`chip chip-job-${job.status}`}>
                    {t(jobNames[job.status] || job.status, job.status)}
                  </strong>
                  <p className="meta">
                    尝试 {job.attempts} 次 ·{" "}
                    <button
                      className="text-button"
                      onClick={() =>
                        go({ page: "conversations", id: job.conversation_id })
                      }
                    >
                      {t("来源对话", "Source conversation")}
                    </button>
                  </p>
                  {job.error_kind && (
                    <p className="warning">
                      {job.error_kind}：{job.error}
                    </p>
                  )}
                  {job.next_attempt_at && (
                    <p className="meta">
                      {t("下次自动尝试：", "Next attempt")}
                      <Timestamp value={job.next_attempt_at} />
                    </p>
                  )}
                  {job.disposition && (
                    <p className="meta">
                      {(
                        {
                          extracted: t("已由模型整理", "Organized by model"),
                          codex: t("已由 Codex 整理并保存", "Saved by Codex"),
                          synthetic_skipped: t(
                            "合成示例：未调用模型",
                            "Synthetic example. No model called.",
                          ),
                          superseded: t(
                            "源资料已更新，结果已舍弃",
                            "Source changed. Results discarded.",
                          ),
                          no_new_text: t("没有新的非空文本", "No new text"),
                        } as Record<string, string>
                      )[job.disposition] || job.disposition}
                    </p>
                  )}
                  {job.result && (
                    <p className="meta tabular">
                      {t("知识", "Knowledge")} {job.result.knowledge} · 记忆{" "}
                      {job.result.memories} · 复习 {job.result.reviews} ·
                      处理消息 {job.result.processed_messages}
                    </p>
                  )}
                </div>
                <div className="actions">
                  {!codexMode && job.status === "queued" && (
                    <button disabled={action.busy} onClick={() => operate(job)}>
                      {t("运行整理", "Organize")}
                    </button>
                  )}
                  {!codexMode && job.status === "failed" && (
                    <button
                      disabled={action.busy}
                      onClick={() => operate(job, true)}
                    >
                      {t("重试整理", "Retry")}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {jobs.data && !jobs.data.items.length && (
          <p className="meta">{t("暂无整理任务。", "No tasks.")}</p>
        )}
      </section>
    </>
  );
}
