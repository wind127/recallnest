import { useLabels } from "../interfaceLanguage";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useAction } from "../hooks";
import { Field, Modal, Notice } from "./UI";
type Preview = {
  conversations: number;
  messages: number;
  errors: number;
  non_text_blocks: number;
  warnings: string[];
  items: { title: string; source: string; messages: number }[];
};
type Imported = {
  imported: number;
  updated: number;
  duplicates: number;
  messages: number;
  edited_messages: number;
  duplicate_messages: number;
  errors: number;
  error_details?: unknown[];
};
export function ImportModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: () => void;
}) {
  const t = useLabels();
  const [file, setFile] = useState<File>();
  const [identity, setIdentity] = useState("");
  const [preview, setPreview] = useState<Preview>();
  const [result, setResult] = useState<Imported>();
  const revision = useRef(0);
  const alive = useRef(true);
  const action = useAction();
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const invalidate = () => {
    revision.current++;
    setPreview(undefined);
    setResult(undefined);
  };
  const inspect = () =>
    action.run(async () => {
      if (!file) return;
      const captured = revision.current;
      const data = await api.upload<Preview>("/import/preview", file, identity);
      if (alive.current && captured === revision.current) setPreview(data);
    });
  const confirm = () =>
    action.run(async () => {
      if (!file || !preview) return;
      const captured = revision.current;
      const data = await api.upload<Imported>("/import", file, identity);
      if (alive.current) {
        if (captured === revision.current) setResult(data);
        onImported();
      }
    });
  return (
    <Modal title={t("导入对话", "Import")} onClose={onClose}>
      <p>
        {t(
          "选择 ChatGPT、Codex 或 Markdown 导出。预览后确认写入本地档案。",
          "Choose a ChatGPT, Codex or Markdown export. Preview it before saving to your local archive.",
        )}
      </p>
      <Field label={t("对话文件", "Conversation file")}>
        <input
          type="file"
          accept=".json,.jsonl,.md,.markdown,.zip"
          onChange={(e) => {
            invalidate();
            setFile(e.target.files?.[0]);
          }}
          disabled={action.busy}
        />
      </Field>
      <Field label={t("来源标识", "Source label")}>
        <input
          value={identity}
          onChange={(e) => {
            invalidate();
            setIdentity(e.target.value);
          }}
          placeholder={t(
            "例如：个人账户、工作空间",
            "e.g. Personal account or work",
          )}
          disabled={action.busy}
        />
      </Field>
      <p className="meta">
        {t(
          "相同来源请使用稳定标识，避免与其他账户混淆。更换文件或标识后需重新预览。",
          "Use the same label for the same source. Preview again if you change the file or label.",
        )}
      </p>
      <div className="actions">
        <button onClick={inspect} disabled={!file || action.busy}>
          {t("预览文件", "Preview file")}
        </button>
        <button
          className="primary"
          onClick={confirm}
          disabled={!preview || action.busy || !!result}
        >
          {t("确认导入", "Confirm import")}
        </button>
      </div>
      <Notice error={action.error} busy={action.busy} />
      {preview && (
        <section aria-label={t("导入预览", "Import preview")}>
          <h3>{t("预览结果", "Preview")}</h3>
          <p>
            {t("对话", "Conversations")} {preview.conversations}{" "}
            {t("· 消息", "· Messages")} {preview.messages}{" "}
            {t("· 错误", "· Errors")} {preview.errors}{" "}
            {t("· 非文本内容", "· Non-text blocks")} {preview.non_text_blocks}
          </p>
          {preview.items.map((item, i) => (
            <div className="document-row" key={i}>
              <strong>{item.title}</strong>
              <p className="meta">
                {item.source} · {item.messages} {t("条消息", "messages")}
              </p>
            </div>
          ))}
          {preview.warnings.map((warning, i) => (
            <p className="warning" key={i}>
              {warning}
            </p>
          ))}
        </section>
      )}
      {result && (
        <p role="status" className="success">
          {t("新增对话", "New conversations")} {result.imported}
          {t("，更新", ", updated")} {result.updated}
          {t("，重复", ", duplicates")} {result.duplicates}
          {t("；新增消息", ". New messages")} {result.messages}
          {t("，编辑", ", edited")} {result.edited_messages}
          {t("，重复消息", ", duplicate messages")} {result.duplicate_messages}
          {t("，错误", ", errors")} {result.errors}。
        </p>
      )}
    </Modal>
  );
}
