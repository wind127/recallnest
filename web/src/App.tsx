import { InterfaceLanguage, useInterfaceLanguage } from "./interfaceLanguage";
import { useEffect, useRef, useState } from "react";
import { download } from "./api";
import { localZone } from "./dates";
import { useAction, useResource } from "./hooks";
import { Navigation, type Target } from "./navigation";
import type { Evidence, Page, ServiceStatus } from "./types";
import { ImportModal } from "./components/ImportModal";
import { SettingsModal } from "./components/SettingsModal";
import { SourceViewer } from "./components/Evidence";
import { Modal, Notice } from "./components/UI";
import { Overview } from "./pages/Overview";
import { Knowledge } from "./pages/Knowledge";
import { Conversations } from "./pages/Conversations";
import { Projects } from "./pages/Projects";
import { Review } from "./pages/Review";
import { Memories } from "./pages/Memories";
import { Search } from "./pages/Search";
const pageNames: Record<string, string> = {
  overview: "Overview",
  knowledge: "Knowledge",
  conversations: "Chats",
  projects: "Projects",
  review: "Review",
  memories: "Memories",
};
const pages: [Page, string][] = [
  ["overview", "概览"],
  ["knowledge", "知识"],
  ["conversations", "对话"],
  ["projects", "项目"],
  ["review", "复习"],
  ["memories", "我的记忆"],
];
function NavIcon({ page }: { page: Page }) {
  const common = {
    viewBox: "0 0 20 20",
    width: 18,
    height: 18,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (page) {
    case "overview":
      return (
        <svg {...common}>
          <path d="M3.5 9.2 10 3.7l6.5 5.5" />
          <path d="M5.5 8.2V16h9V8.2" />
          <path d="M8.5 16v-4h3v4" />
        </svg>
      );
    case "knowledge":
      return (
        <svg {...common}>
          <path d="M4.5 4.2h9.2a2 2 0 0 1 2 2v9.6a1 1 0 0 1-1 1H6.2a1.7 1.7 0 0 1-1.7-1.7V4.2Z" />
          <path d="M7.5 7.8h5.2M7.5 11h5.2M7.5 14h3.2" />
        </svg>
      );
    case "conversations":
      return (
        <svg {...common}>
          <path d="M4.2 5.2h11.6a1.5 1.5 0 0 1 1.5 1.5v6.4a1.5 1.5 0 0 1-1.5 1.5H9.2l-3.6 2.6v-2.6H4.2a1.5 1.5 0 0 1-1.5-1.5V6.7a1.5 1.5 0 0 1 1.5-1.5Z" />
          <path d="M6.8 9.2h6.4M6.8 11.8h4" />
        </svg>
      );
    case "projects":
      return (
        <svg {...common}>
          <path d="M3.2 6.2a1.4 1.4 0 0 1 1.4-1.4h3.6l1.5 1.6h5.7a1.4 1.4 0 0 1 1.4 1.4v7a1.4 1.4 0 0 1-1.4 1.4H4.6a1.4 1.4 0 0 1-1.4-1.4v-8.6Z" />
        </svg>
      );
    case "review":
      return (
        <svg {...common}>
          <path d="M15.8 9.6A5.8 5.8 0 1 1 14 5.4" />
          <path d="M14.4 2.8v3.1h-3.1" />
          <path d="M10 7.4v2.8l2 1.2" />
        </svg>
      );
    case "memories":
      return (
        <svg {...common}>
          <path d="M5.5 3.8h9a1.2 1.2 0 0 1 1.2 1.2v11.6L10 13.4l-5.7 3.2V5a1.2 1.2 0 0 1 1.2-1.2Z" />
        </svg>
      );
  }
}
function readRoute(): Target & { search?: string } {
  const [page, id] = location.hash.slice(1).split("/");
  try {
    const decoded = id ? decodeURIComponent(id) : undefined;
    if (page === "search" && decoded)
      return { page: "overview", search: decoded };
    return {
      page: pages.some(([key]) => key === page) ? (page as Page) : "overview",
      id: decoded,
    };
  } catch {
    return { page: "overview" };
  }
}
function Nest() {
  return (
    <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      <path
        d="M6 17c5 15 24 17 29 0M4 23c10 11 24 11 32-2M9 28c7 7 15 7 23 0M9 16l22 12M5 20l25 12M31 14L10 28M35 19L13 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <ellipse
        cx="20"
        cy="18"
        rx="7"
        ry="4.5"
        fill="var(--bg-surface, #ffffff)"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}
export default function App() {
  const { t, toggle, english } = useInterfaceLanguage();
  const [target, setTarget] = useState<Target>(readRoute);
  const [search, setSearch] = useState(() => readRoute().search || "");
  const [queryText, setQueryText] = useState(() => readRoute().search || "");
  const [searchRevision, setSearchRevision] = useState(0);
  const [modal, setModal] = useState<"import" | "settings">();
  const [drawer, setDrawer] = useState(false);
  const [evidence, setEvidence] = useState<Evidence>();
  const [revision, setRevision] = useState(0);
  const main = useRef<HTMLElement>(null);
  const status = useResource<ServiceStatus>("/status");
  const codexMode = status.data?.consolidation_mode === "codex";
  const action = useAction();
  useEffect(() => {
    const update = () => {
      const route = readRoute();
      setTarget(route);
      setQueryText(route.search || "");
      if (route.search) setSearch(route.search);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const go = (next: Target) => {
    setTarget(next);
    setQueryText("");
    setDrawer(false);
    location.hash = `${next.page}${next.id ? "/" + encodeURIComponent(next.id) : ""}`;
    requestAnimationFrame(() => main.current?.focus());
  };
  const showEvidence = (value: Evidence) => setEvidence(value);
  const nav = (
    <nav aria-label={t("主导航", "Main navigation")}>
      {pages.map(([page, label]) => (
        <button
          key={page}
          aria-current={target.page === page && !queryText ? "page" : undefined}
          onClick={() => go({ page })}
        >
          <span className="nav-icon" aria-hidden="true">
            <NavIcon page={page} />
          </span>
          {t(label, pageNames[page])}
        </button>
      ))}
    </nav>
  );
  const content = queryText ? (
    <Search key={queryText} searchRevision={searchRevision} text={queryText} />
  ) : (
    {
      overview: (
        <Overview onImport={() => setModal("import")} codexMode={codexMode} />
      ),
      knowledge: <Knowledge initialId={target.id} />,
      conversations: (
        <Conversations initialId={target.id} codexMode={codexMode} />
      ),
      projects: <Projects initialId={target.id} />,
      review: <Review initialId={target.id} />,
      memories: <Memories initialId={target.id} />,
    }[target.page]
  );
  return (
    <InterfaceLanguage.Provider value={t}>
      <Navigation value={{ go, showEvidence }}>
        <a
          className="skip-link"
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            main.current?.focus();
          }}
        >
          {t("跳到主要内容", "Skip to content")}
        </a>
        <div className="app-shell">
          <aside className="sidebar">
            <div className="brand">
              <Nest />
              <div>
                <strong>RecallNest</strong>
                <span>{t("对话里的知识，归巢。", "Keep what you learn.")}</span>
              </div>
            </div>
            {nav}
            <div className="sidebar-note">
              <span className="nest-line" />
              <p>
                {t("从问题到知识", "From questions to knowledge")}
                <br />
                {t("从知识回到原文", "Back to the source")}
              </p>
              <p className="meta">
                {t("本地 SQLite 档案", "Local SQLite archive")}
              </p>
            </div>
          </aside>
          <div className="app-column">
            <header className="topbar">
              <button
                className="mobile-menu"
                aria-label={t("打开导航", "Open navigation")}
                onClick={() => setDrawer(true)}
              >
                <svg
                  viewBox="0 0 20 20"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" />
                </svg>
              </button>
              <form
                className="global-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (search.trim()) {
                    setQueryText(search.trim());
                    setSearchRevision((v) => v + 1);
                    location.hash =
                      "search/" + encodeURIComponent(search.trim());
                  }
                }}
              >
                <label className="sr-only" htmlFor="global-search">
                  {t("全局搜索", "Global search")}
                </label>
                <input
                  id="global-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t(
                    "搜索对话与知识…",
                    "Search conversations and notes…",
                  )}
                  maxLength={2000}
                />
                <button type="submit" disabled={!search.trim()}>
                  {t("搜索", "Search")}
                </button>
              </form>
              <div className="topbar-actions">
                <button onClick={toggle} lang={english ? "zh-CN" : "en"}>
                  {english ? "中文" : "EN"}
                </button>
                <button onClick={() => setModal("import")}>
                  {t("导入对话", "Import")}
                </button>
                {!codexMode && (
                  <button onClick={() => setModal("settings")}>
                    {t("模型设置", "Model settings")}
                  </button>
                )}
              </div>
            </header>
            <div className="service-state">
              <span
                className={
                  codexMode || status.data?.model_configured
                    ? "status-dot configured"
                    : "status-dot"
                }
                aria-hidden="true"
              />
              <span>
                {status.busy
                  ? t("正在连接本地服务", "Connecting to local service")
                  : status.error
                    ? t("本地服务不可用", "Local service unavailable")
                    : codexMode
                      ? t(
                          "Codex 负责整理 · 本地保存与复习 · 无需额外 API Key",
                          "Codex organizes · Archive and review locally · No extra API key",
                        )
                      : status.data?.model_configured
                        ? t(
                            "模型字段已配置（连接验证请查看设置）",
                            "Model configured. Check the connection in settings.",
                          )
                        : t("模型尚未配置", "No model configured")}
              </span>
              {status.data && !codexMode && !status.data.model_configured && (
                <button
                  className="text-button"
                  onClick={() => setModal("settings")}
                >
                  {t("设置模型", "Set up model")}
                </button>
              )}
              <span className="timezone">
                {t("时间显示：", "Display time zone:")}
                {localZone} {t("· 日期筛选：UTC", "· Date filters use UTC")}
              </span>
            </div>
            <Notice error={status.error} />
            <main
              id="main-content"
              ref={main}
              tabIndex={-1}
              key={`${target.page}-${target.id || ""}-${revision}`}
              className="workspace"
            >
              {content}
            </main>
            <footer>
              <span>
                {t(
                  "RecallNest · 本地知识工作台",
                  "RecallNest · Local knowledge workspace",
                )}
              </span>
              <div className="actions">
                <button
                  disabled={action.busy}
                  onClick={() => action.run(() => download("json"))}
                >
                  {t("导出 JSON", "Export JSON")}
                </button>
                <button
                  disabled={action.busy}
                  onClick={() => action.run(() => download("markdown"))}
                >
                  {t("导出 Markdown", "Export Markdown")}
                </button>
              </div>
              <Notice error={action.error} />
            </footer>
          </div>
        </div>
        {drawer && (
          <Modal
            title={t("导航", "Navigation")}
            onClose={() => setDrawer(false)}
          >
            {nav}
          </Modal>
        )}
        {modal === "import" && (
          <ImportModal
            onClose={() => setModal(undefined)}
            onImported={() => setRevision((v) => v + 1)}
          />
        )}
        {modal === "settings" && (
          <SettingsModal
            onClose={() => setModal(undefined)}
            onSaved={() => status.refresh()}
          />
        )}
        {evidence && (
          <SourceViewer
            evidence={evidence}
            onClose={() => setEvidence(undefined)}
          />
        )}
      </Navigation>
    </InterfaceLanguage.Provider>
  );
}
