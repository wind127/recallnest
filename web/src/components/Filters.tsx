import { useLabels } from "../interfaceLanguage";
import { useResource } from "../hooks";
import type { Filters as FilterValues, Project } from "../types";
import { Field } from "./UI";
export function ProjectSelect({
  value,
  onChange,
  label = "项目",
  all = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  all?: boolean;
}) {
  const t = useLabels();
  const { data } = useResource<{ items: Project[] }>("/projects");
  return (
    <Field label={label === "项目" ? t(label, "Project") : label}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">
          {all ? t("全部项目", "All projects") : t("未关联", "No project")}
        </option>
        {data?.items.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function Filters({
  value,
  onChange,
  fields = [],
  dateKind = "创建日期",
}: {
  value: FilterValues;
  onChange: (value: FilterValues) => void;
  fields?: string[];
  dateKind?: string;
}) {
  const t = useLabels();
  const set = (key: string, v: string | boolean) =>
    onChange({ ...value, [key]: v });
  const options: Record<string, [string, string[]]> = {
    entity_type: [
      t("对象", "Entity"),
      ["conversation", "message", "knowledge", "memory"],
    ],
    category: [
      t("类别", "Category"),
      ["preference", "background", "goal", "state", "constraint"],
    ],
    status: [
      t("状态", "Status"),
      ["candidate", "confirmed", "rejected", "expired", "superseded"],
    ],
    paused: [t("暂停状态", "Pause status"), ["true", "false"]],
  };
  const checkKeys = ["favorite", "unresolved", "semantic", "due"];
  const inputFields = fields.filter(
    (key) => key !== "dates" && !checkKeys.includes(key),
  );
  const toggles = fields.filter((key) => checkKeys.includes(key));
  return (
    <div className="filters">
      <div className="filters-grid">
        <Field label={t("筛选文字", "Filter text")}>
          <input
            value={String(value.q || "")}
            onChange={(e) => set("q", e.target.value)}
            placeholder={t("标题、正文或关键词", "Title, text or keywords")}
          />
        </Field>
        {inputFields.map((key) =>
          key === "project_id" ? (
            <ProjectSelect
              all
              key={key}
              value={String(value[key] || "")}
              onChange={(v) => set(key, v)}
            />
          ) : options[key] ? (
            <Field key={key} label={options[key][0]}>
              <select
                value={String(value[key] ?? "")}
                onChange={(e) => set(key, e.target.value)}
              >
                <option value="">{t("全部", "All")}</option>
                {options[key][1].map((v) => (
                  <option key={v} value={v}>
                    {filterName(v, t)}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field
              key={key}
              label={
                key === "source"
                  ? t("来源", "Source")
                  : key === "type"
                    ? t("类型", "Type")
                    : t("标签", "Tag")
              }
            >
              <input
                value={String(value[key] || "")}
                onChange={(e) => set(key, e.target.value)}
              />
            </Field>
          ),
        )}
        {fields.includes("dates") && (
          <div className="filters-dates">
            <Field label={t(`${dateKind}自（UTC）`, "From (UTC)")}>
              <input
                type="date"
                value={String(value.date_from || "")}
                onChange={(e) => set("date_from", e.target.value)}
              />
            </Field>
            <Field
              label={t(
                `${dateKind}至（UTC，含当天）`,
                "Through (UTC, inclusive)",
              )}
            >
              <input
                type="date"
                value={String(value.date_to || "")}
                onChange={(e) => set("date_to", e.target.value)}
              />
            </Field>
          </div>
        )}
        {toggles.length === 0 && (
          <div className="filters-inline-action">
            <button className="btn-clear-filters" onClick={() => onChange({})}>
              {t("清除筛选", "Clear filters")}
            </button>
          </div>
        )}
      </div>
      {toggles.length > 0 && (
        <div className="filters-footer">
          <div className="filters-toggles">
            {toggles.map((key) => (
              <label className="check" key={key}>
                <input
                  type="checkbox"
                  checked={value[key] === true}
                  onChange={(e) => set(key, e.target.checked ? true : "")}
                />
                <span>
                  {
                    {
                      favorite: t("仅收藏", "Favorites"),
                      unresolved: t("仅待解决", "Unresolved"),
                      semantic: t("语义混合搜索", "Hybrid search"),
                      due: t("仅到期卡片", "Due cards"),
                    }[key]
                  }
                </span>
              </label>
            ))}
          </div>
          <button className="btn-clear-filters" onClick={() => onChange({})}>
            {t("清除筛选", "Clear filters")}
          </button>
        </div>
      )}
    </div>
  );
}
export const names: Record<string, string> = {
  note: "笔记",
  summary: "摘要",
  topic: "主题",
  qa: "问答",
  decision: "决策",
  unresolved: "待解决",
  candidate: "待确认",
  confirmed: "已确认",
  rejected: "已拒绝",
  expired: "已过期",
  superseded: "已替代",
  preference: "偏好",
  background: "背景",
  goal: "目标",
  state: "当前状态",
  constraint: "约束",
  active: "进行中",
  paused: "暂停",
  completed: "已完成",
  archived: "归档",
  again: "忘记了",
  hard: "吃力",
  good: "记得",
  easy: "很轻松",
  conversation: "对话",
  message: "消息",
  knowledge: "知识",
  memory: "记忆",
  true: "已暂停",
  false: "未暂停",
};

export function filterName(key: string, t: (zh: string, en: string) => string) {
  const value = names[key] || key;
  return t(
    value,
    key === "true"
      ? "Paused"
      : key === "false"
        ? "Active"
        : key.charAt(0).toUpperCase() + key.slice(1),
  );
}
