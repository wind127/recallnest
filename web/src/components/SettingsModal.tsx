import { useLabels } from "../interfaceLanguage";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useAction, useResource } from "../hooks";
import type { ProviderSettings } from "../types";
import { Field, Modal, Notice } from "./UI";
export function SettingsModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useLabels();
  const resource = useResource<ProviderSettings>("/settings");
  const action = useAction();
  const alive = useRef(true);
  const [form, setForm] = useState({
    base_url: "",
    chat_model: "",
    embedding_model: "",
    api_key: "",
  });
  const [saved, setSaved] = useState<ProviderSettings>();
  const [clear, setClear] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  useEffect(() => {
    if (resource.data) {
      setSaved(resource.data);
      setForm({
        base_url: resource.data.base_url,
        chat_model: resource.data.chat_model,
        embedding_model: resource.data.embedding_model,
        api_key: "",
      });
    }
  }, [resource.data]);
  const change = (key: keyof typeof form, value: string) => {
    setForm({ ...form, [key]: value });
    setDirty(true);
    setNotice("");
  };
  const save = () =>
    action.run(async () => {
      // A blank field keeps the stored key unless the user explicitly clears it.
      const { api_key, ...settings } = form;
      const body = clear
        ? { ...settings, api_key: "" }
        : api_key
          ? form
          : settings;
      const data = await api.post<ProviderSettings>("/settings", body);
      if (alive.current) {
        setSaved(data);
        setForm({ ...form, api_key: "" });
        setClear(false);
        setDirty(false);
        setNotice(
          t(
            "设置已保存。连接需重新测试。",
            "Saved. Test the connection again.",
          ),
        );
        onSaved();
      }
    });
  const test = () =>
    action.run(async () => {
      const data = await api.post<{ connection_verified: boolean }>(
        "/settings/test",
      );
      if (alive.current) {
        setSaved((s) =>
          s ? { ...s, connection_verified: data.connection_verified } : s,
        );
        setNotice("");
      }
    });
  const reindex = () =>
    action.run(async () => {
      setNotice(
        t(
          "正在重新索引，保持窗口打开…",
          "Rebuilding the index. Keep this window open…",
        ),
      );
      const data = await api.post<{
        indexed: number;
        skipped_changed: number;
        status: string;
      }>("/search/reindex");
      if (alive.current)
        setNotice(
          `索引${data.status === "completed" ? "完成" : data.status}：${data.indexed} 项，跳过已变化 ${data.skipped_changed} 项。`,
        );
    });
  return (
    <Modal title={t("模型设置", "Model settings")} onClose={onClose}>
      <p>
        {t(
          "使用兼容 OpenAI 的本地或远程服务。基础导入、检索、编辑和复习无需模型。",
          "Use a local or remote OpenAI-compatible service. Import, text search, editing and review work without a model.",
        )}
      </p>
      <Notice error={resource.error || action.error} busy={resource.busy} />
      {saved && (
        <>
          <p className={saved.model_configured ? "meta" : "warning"}>
            {saved.model_configured
              ? t("模型字段已配置", "Model configured")
              : t("模型尚未配置", "No model configured")}{" "}
            ·{" "}
            <span>
              {saved.connection_verified && !dirty
                ? t("连接已验证", "Connection verified")
                : t("连接未验证", "Connection not verified")}
            </span>
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            aria-busy={action.busy}
          >
            <fieldset disabled={action.busy}>
              <Field label={t("服务 Base URL", "Base URL")}>
                <input
                  type="url"
                  value={form.base_url}
                  onChange={(e) => change("base_url", e.target.value)}
                  placeholder="http://127.0.0.1:1234/v1"
                  maxLength={2048}
                />
              </Field>
              <p className="meta">
                {t(
                  "填入完整 API 路径（通常含 /v1），模型名采用服务实际提供的名称。",
                  "Include the API path, usually /v1. Use the exact model name from your provider.",
                )}
              </p>
              <Field label={t("对话模型", "Chat model")}>
                <input
                  value={form.chat_model}
                  onChange={(e) => change("chat_model", e.target.value)}
                  maxLength={200}
                />
              </Field>
              <Field
                label={t("向量模型（可选）", "Embedding model (optional)")}
              >
                <input
                  value={form.embedding_model}
                  onChange={(e) => change("embedding_model", e.target.value)}
                  maxLength={200}
                />
              </Field>
              <Field label={t("API 密钥", "API key")}>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.api_key}
                  onChange={(e) => change("api_key", e.target.value)}
                  placeholder={
                    saved.has_api_key
                      ? t(
                          "已保存密钥；留空保留",
                          "Leave blank to keep saved key",
                        )
                      : t(
                          "留空使用无密钥服务",
                          "Leave blank for a service without authentication",
                        )
                  }
                  maxLength={4096}
                  disabled={clear}
                />
              </Field>
              <label className="check">
                <input
                  type="checkbox"
                  checked={clear}
                  onChange={(e) => {
                    setClear(e.target.checked);
                    setDirty(true);
                    setNotice("");
                  }}
                />
                {t("清除已保存的密钥", "Clear saved key")}
              </label>
              <p className="meta">
                {t(
                  "密钥保存在本地服务设置文件，界面只显示是否存在。留空保留已有密钥。",
                  "Keys are stored in the local settings file. Only the presence of a key is shown. Leave blank to keep the existing key.",
                )}
              </p>
              <div className="actions">
                <button className="primary" type="submit">
                  {t("保存设置", "Save settings")}
                </button>
                <button
                  type="button"
                  onClick={test}
                  disabled={dirty || !saved.model_configured}
                >
                  {t("测试已保存的连接", "Test saved connection")}
                </button>
              </div>
              {dirty && (
                <p className="meta">
                  {t(
                    "有未保存的更改，请先保存再测试。",
                    "Save changes before testing.",
                  )}
                </p>
              )}
              <hr />
              <h3>{t("语义检索索引", "Semantic index")}</h3>
              <p>
                {t(
                  "向量模型可选。修改源资料或模型后，手动重新索引；失败时文字检索仍可用。",
                  "Embeddings are optional. Rebuild the index after source or model changes. Text search still works if indexing fails.",
                )}
              </p>
              <button
                type="button"
                onClick={reindex}
                disabled={dirty || !saved.embedding_model || !saved.base_url}
              >
                {t("重新索引", "Rebuild index")}
              </button>
            </fieldset>
          </form>
          <Notice busy={action.busy} />
          {notice && <p role="status">{notice}</p>}
        </>
      )}
    </Modal>
  );
}
