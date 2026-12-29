import { useLabels } from "../interfaceLanguage";
import { useEffect, useState } from "react";
import { api, entityPath, query } from "../api";
import { useAction, useResource } from "../hooks";
import { useNavigation } from "../navigation";
import type { Conversation, Evidence, Message } from "../types";
import { Field, History, Modal, Notice, Timestamp } from "./UI";
import { HighlightText } from "./Highlight";
import { SafeMarkdown } from "./SafeMarkdown";
export function EvidenceRail({
  evidence,
  highlightQuery,
}: {
  evidence: Evidence[];
  highlightQuery?: string;
}) {
  const t = useLabels();
  const { showEvidence } = useNavigation();
  const [copied, setCopied] = useState<"success" | "failed">();
  return (
    <aside
      className="evidence-rail"
      aria-label={t("来源证据", "Source evidence")}
    >
      <div className="evidence-rail-header">
        <h3>{t("来源证据", "Source evidence")}</h3>
        {evidence.length > 0 && (
          <span className="count-pill tabular">{evidence.length}</span>
        )}
      </div>
      {!evidence.length && (
        <p className="meta evidence-empty">
          {t(
            "手写条目暂无引用，可在编辑时添加真实原文。",
            "No citations yet. Add a source when editing this item.",
          )}
        </p>
      )}
      {evidence.map((item, i) => (
        <div className={`citation ${item.stale ? "is-stale" : ""}`} key={i}>
          <p
            className={
              item.stale ? "citation-status warning" : "citation-status meta"
            }
          >
            {item.stale
              ? t("历史证据 · 源文已更新", "Historical quote · Source updated")
              : t("原文引用", "Source quote")}{" "}
            {t("· 版本", "· Version")} {item.message_version ?? "当前"}
          </p>
          <blockquote className="citation-quote">
            {highlightQuery ? (
              <HighlightText text={item.quote} query={highlightQuery} />
            ) : (
              item.quote
            )}
          </blockquote>
          <div className="citation-actions">
            <button className="btn-evidence" onClick={() => showEvidence(item)}>
              {t("查看原始消息", "View original message")}
            </button>
          </div>
          <details className="citation-details">
            <summary>{t("引用标识", "Citation IDs")}</summary>
            <p className="identifier">
              {t("对话：", "Conversation:")}
              {item.conversation_id || t("未知", "Unknown")}
              <br />
              {t("消息：", "Message:")}
              {item.message_id}
            </p>
            <button
              className="btn-sm"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(item));
                  setCopied("success");
                } catch {
                  setCopied("failed");
                }
              }}
            >
              {t("复制证据标识", "Copy evidence IDs")}
            </button>
          </details>
        </div>
      ))}
      {copied && (
        <p role="status" className="meta citation-copied">
          {copied === "failed"
            ? t(
                "复制不可用，可选中标识手动复制。",
                "Select the IDs and copy them manually.",
              )
            : t("证据标识已复制", "Copied evidence IDs")}
        </p>
      )}
    </aside>
  );
}
export function EvidenceEditor({
  value,
  onChange,
}: {
  value: Evidence[];
  onChange: (value: Evidence[]) => void;
}) {
  const t = useLabels();
  const conversations = useResource<{ items: Conversation[] }>(
    "/conversations",
  );
  const [conversation, setConversation] = useState("");
  const detail = useResource<Conversation>(
    conversation ? entityPath("conversations", conversation) : null,
  );
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState("");
  const [quote, setQuote] = useState("");
  const selected = detail.data?.messages.find((m) => m.id === message);
  const source =
    selected?.versions.find((v) => v.version === Number(version)) || selected;
  const valid = !!source && !!quote.trim() && source.content.includes(quote);
  return (
    <details className="evidence-editor">
      <summary>编辑原文引用（{value.length}）</summary>
      {value.map((item, i) => (
        <div className="citation" key={i}>
          <blockquote>{item.quote}</blockquote>
          <p className="identifier">
            {item.message_id} · v{item.message_version}
          </p>
          <button
            type="button"
            onClick={() => onChange(value.filter((_, j) => i !== j))}
          >
            {t("移除此引用", "Remove citation")}
          </button>
        </div>
      ))}
      <Field label={t("引用来源对话", "Source conversation")}>
        <select
          value={conversation}
          onChange={(e) => {
            setConversation(e.target.value);
            setMessage("");
            setVersion("");
            setQuote("");
          }}
        >
          <option value="">{t("选择真实来源", "Select a source")}</option>
          {conversations.data?.items.map((c) => (
            <option value={c.id} key={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </Field>
      <Notice error={conversations.error || detail.error} busy={detail.busy} />
      <Field label={t("引用消息", "Source message")}>
        <select
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setVersion("");
            setQuote("");
          }}
        >
          <option value="">{t("选择消息", "Select message")}</option>
          {detail.data?.messages.map((m) => (
            <option key={m.id} value={m.id}>
              {m.role}：{m.content.slice(0, 70)}
            </option>
          ))}
        </select>
      </Field>
      {selected && (
        <>
          <Field label={t("引用版本", "Source version")}>
            <select
              value={version || String(selected.version)}
              onChange={(e) => {
                setVersion(e.target.value);
                setQuote("");
              }}
            >
              {selected.versions.map((v) => (
                <option key={v.version} value={v.version}>
                  {t("版本", "Version")} {v.version}
                  {v.version === selected.version
                    ? t("（当前）", " (current)")
                    : t("（历史）", " (historical)")}
                </option>
              ))}
            </select>
          </Field>
          <pre className="source-text">{source?.content}</pre>
          <Field
            label={t(
              "引用原文（必须与所选版本逐字一致）",
              "Exact quote from the selected version",
            )}
          >
            <textarea
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
            />
          </Field>
          {quote && !valid && (
            <p className="warning">
              {t(
                "引用必须是所选原文的精确片段。",
                "Use an exact excerpt of the selected version.",
              )}
            </p>
          )}
          <button
            type="button"
            disabled={!valid}
            onClick={() => {
              if (source)
                onChange([
                  ...value,
                  {
                    conversation_id: conversation,
                    message_id: message,
                    message_version: source.version,
                    quote,
                  },
                ]);
              setQuote("");
            }}
          >
            {t("添加引用", "Add citation")}
          </button>
        </>
      )}
    </details>
  );
}
export function MessageView({
  message,
  initialVersion,
}: {
  message: Message;
  initialVersion?: number | null;
}) {
  const t = useLabels();
  const [version, setVersion] = useState(initialVersion || message.version);
  const selected =
    message.versions.find((v) => v.version === version) || message;
  return (
    <article
      className={`message message-${selected.role}`}
      id={`message-${message.id}`}
    >
      <div className="message-meta">
        <strong className={`role-badge role-${selected.role}`}>
          {(
            {
              user: t("用户", "User"),
              assistant: t("助手", "Assistant"),
              tool: t("工具", "Tool"),
              system: t("系统来源", "System"),
              developer: t("开发者来源", "Developer"),
            } as Record<string, string>
          )[selected.role] || selected.role}
        </strong>
        <span>
          <Timestamp value={selected.timestamp} />
        </span>
        <Field label={t("消息版本", "Message version")}>
          <select
            value={version}
            onChange={(e) => setVersion(Number(e.target.value))}
          >
            {message.versions.map((v) => (
              <option key={v.version} value={v.version}>
                {t("版本", "Version")} {v.version}
                {v.version === message.version
                  ? t("（最新）", " (latest)")
                  : t("（历史）", " (historical)")}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {version !== message.version && (
        <p className="warning">
          {t(
            "正在查看历史版本；最新版本仍保留在版本选择器中。",
            "Viewing an earlier version. Select the latest version from the list to compare.",
          )}
        </p>
      )}
      <SafeMarkdown text={selected.content} />
      <details>
        <summary>
          {t("消息标识与原始记录", "Message IDs and original record")}
        </summary>
        {selected.role === "user" &&
          selected.timestamp &&
          version === message.version && (
            <p className="identifier">
              {t("SelfDiff 选取参数", "SelfDiff selection")}{" "}
              <code>
                --message {message.id}@{version}
              </code>
            </p>
          )}
        <p className="identifier">
          {t("内部消息 ID：", "Message ID:")}
          {message.id}
          <br />
          {t("外部 ID：", "External ID:")}
          {message.external_id}
        </p>
        <pre>
          {JSON.stringify(
            { raw: selected.raw, metadata: selected.metadata },
            null,
            2,
          )}
        </pre>
      </details>
    </article>
  );
}
export function SourceViewer({
  evidence,
  onClose,
}: {
  evidence: Evidence;
  onClose: () => void;
}) {
  const t = useLabels();
  const [branch, setBranch] = useState("");
  const resource = useResource<Conversation>(
    evidence.conversation_id
      ? query(entityPath("conversations", evidence.conversation_id), { branch })
      : null,
  );
  const action = useAction();
  const message = resource.data?.messages.find(
    (m) => m.id === evidence.message_id,
  );
  const [all, setAll] = useState(false);
  useEffect(() => {
    setBranch("");
    setAll(false);
  }, [evidence]);
  return (
    <Modal
      title={t("原始对话与证据", "Original conversation and evidence")}
      onClose={onClose}
    >
      <p className={evidence.stale ? "warning" : "meta"}>
        {evidence.stale
          ? t(
              "源消息已变化，引用指向保留的历史版本。",
              "The message changed. This quote refers to an earlier version.",
            )
          : t("精确引用版本", "Exact quoted version")}{" "}
        v{evidence.message_version}
      </p>
      <blockquote>{evidence.quote}</blockquote>
      <Notice
        busy={resource.busy || action.busy}
        error={resource.error || action.error}
      />
      {resource.data && (
        <>
          <h3>{resource.data.title}</h3>
          <p className="meta">
            {resource.data.source} {t("· 修订", "· Revision")}{" "}
            {resource.data.revision}
          </p>
          {message ? (
            <MessageView
              key={`${message.id}-${evidence.message_version}`}
              message={message}
              initialVersion={evidence.message_version}
            />
          ) : (
            <p role="alert">
              {t("未找到引用消息。", "Source message not found.")}
            </p>
          )}
          <Field label={t("查看对话分支", "Conversation branch")}>
            <select
              value={branch || resource.data.current_node || ""}
              onChange={(e) => setBranch(e.target.value)}
            >
              {resource.data.branches.map((b) => (
                <option key={b.leaf_id} value={b.leaf_id}>
                  {b.external_id}
                </option>
              ))}
            </select>
          </Field>
          <div className="actions">
            <button
              disabled={action.busy || !branch}
              onClick={() =>
                action.run(async () => {
                  await api.patch(
                    entityPath("conversations", resource.data!.id),
                    { current_node: branch },
                  );
                  resource.refresh();
                })
              }
            >
              {t("设为当前分支", "Use this branch")}
            </button>
            <button onClick={() => setAll((v) => !v)}>
              {all
                ? t("收起完整对话", "Collapse conversation")
                : t("查看完整对话", "View full conversation")}
            </button>
          </div>
          {all &&
            resource.data.active_message_ids.map((id) => {
              const item = resource.data!.messages.find((m) => m.id === id);
              return item ? <MessageView key={item.id} message={item} /> : null;
            })}
          <History history={resource.data.raw_versions} />
        </>
      )}
    </Modal>
  );
}
