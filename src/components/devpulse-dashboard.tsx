import { useEffect, useId, useRef, useState, type ElementType } from "react";
import { Link } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bookmark,
  BookOpen,
  Bot,
  Check,
  CheckCheck,
  CircleAlert,
  Code2,
  Coffee,
  ExternalLink,
  Flame,
  GitBranch,
  Github,
  History,
  Info,
  Layers,
  Menu,
  Newspaper,
  Plus,
  Radio,
  Rocket,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArticleAnalysis } from "@/components/article-analysis";
import { useDevPulse } from "@/components/devpulse-context";
import {
  filterContent,
  sampleContent,
  technologyCategories,
  type ContentItem,
} from "@/lib/devpulse";
import { api, springApi, type FeedPage, type WeeklyDigest } from "@/lib/spring-api";
import { AccountForm } from "./devpulse-auth";
import { AppearanceControl, ThemeToggle } from "./theme-toggle";

export type View =
  | "For You"
  | "Latest"
  | "Releases"
  | "Security"
  | "GitHub Projects"
  | "Tutorials"
  | "Weekly Digest"
  | "Saved"
  | "Recently Viewed"
  | "My Technologies"
  | "Settings";

const primaryRoutes = [
  { title: "For You", path: "/", icon: Sparkles },
  { title: "Latest", path: "/latest", icon: Radio },
  { title: "Releases", path: "/releases", icon: Rocket },
  { title: "Security", path: "/security", icon: ShieldCheck },
  { title: "GitHub Projects", path: "/github", icon: Github },
  { title: "Tutorials", path: "/tutorials", icon: BookOpen },
  { title: "Weekly Digest", path: "/digest", icon: Layers },
  { title: "Saved", path: "/saved", icon: Bookmark },
] as const;

const toolRoutes = [
  { title: "Ask the Code Flow", path: "/ask", icon: GitBranch },
  { title: "AI Chat", path: "/chat", icon: Bot },
] as const;

const viewCategory: Record<string, string> = {
  Releases: "Release",
  Security: "Security",
  "GitHub Projects": "GitHub Project",
  Tutorials: "Tutorial",
};

const techSymbols: Record<string, string> = {
  Java: "Jv",
  "Spring Boot": "Sb",
  PostgreSQL: "Pg",
  Docker: "Dk",
  "Generative AI": "AI",
};

const filterOptions = [
  { value: "All", label: "All updates" },
  { value: "Release", label: "Releases" },
  { value: "Security", label: "Security" },
  { value: "Tutorial", label: "Tutorials" },
  { value: "GitHub Project", label: "Projects" },
] as const;

function CategoryIcon({ category }: { category: ContentItem["category"] }) {
  switch (category) {
    case "Security":
      return <ShieldAlert aria-hidden="true" />;
    case "GitHub Project":
      return <Github aria-hidden="true" />;
    case "Tutorial":
      return <BookOpen aria-hidden="true" />;
    case "News":
      return <Newspaper aria-hidden="true" />;
    default:
      return <Rocket aria-hidden="true" />;
  }
}

function DigestEditionGraphic() {
  return (
    <svg
      className="digest-graphic"
      viewBox="0 0 280 210"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="16"
        y="14"
        width="248"
        height="182"
        rx="8"
        stroke="#7fd4dd"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <line x1="16" y1="54" x2="264" y2="54" stroke="#7fd4dd" strokeOpacity="0.14" />
      <line x1="16" y1="100" x2="264" y2="100" stroke="#7fd4dd" strokeOpacity="0.14" />
      <line x1="16" y1="146" x2="264" y2="146" stroke="#7fd4dd" strokeOpacity="0.14" />
      <line x1="78" y1="14" x2="78" y2="196" stroke="#7fd4dd" strokeOpacity="0.1" />
      <line x1="140" y1="14" x2="140" y2="196" stroke="#7fd4dd" strokeOpacity="0.1" />
      <line x1="202" y1="14" x2="202" y2="196" stroke="#7fd4dd" strokeOpacity="0.1" />

      {/* Signal waveform across the quiet weekly ledger */}
      <path
        d="M28 118 H68 L84 82 L102 138 L120 64 L138 118 H172 L188 94 L204 128 L220 118 H252"
        stroke="#7fd4dd"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="120" cy="64" r="4.5" fill="#f4f8fa" />
      <circle cx="120" cy="64" r="10" stroke="#7fd4dd" strokeOpacity="0.45" strokeWidth="1.25" />
      <circle cx="188" cy="94" r="3" fill="#7fd4dd" />

      {/* Quiet digest row markers */}
      <rect x="34" y="30" width="54" height="8" rx="3" fill="#f4f8fa" fillOpacity="0.82" />
      <rect x="96" y="30" width="28" height="8" rx="3" fill="#7fd4dd" fillOpacity="0.35" />
      <rect x="34" y="164" width="90" height="6" rx="3" fill="#c2d6df" fillOpacity="0.38" />
      <rect x="136" y="164" width="60" height="6" rx="3" fill="#c2d6df" fillOpacity="0.22" />
      <rect x="210" y="164" width="38" height="6" rx="3" fill="#7fd4dd" fillOpacity="0.42" />
    </svg>
  );
}

function IconButton({
  icon: Icon,
  label,
  onClick,
  active = false,
  pressed,
  filled = false,
}: {
  icon: ElementType;
  label: string;
  onClick: () => void;
  active?: boolean;
  pressed?: boolean;
  filled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
      className={active ? "text-primary hover:text-primary" : "text-muted-foreground"}
    >
      <Icon aria-hidden="true" fill={filled ? "currentColor" : "none"} />
    </Button>
  );
}

function formatDateLabel(item: ContentItem) {
  if (item.demo) return "Sample item";
  if (item.publishedAt) return new Date(item.publishedAt).toLocaleDateString();
  return "Original source";
}

function viewSubtitle(view: View) {
  if (view === "For You") {
    return "Less noise, more signal. Stay ahead of the releases, advisories, and ideas relevant to your stack.";
  }
  if (view === "Saved") return "Your reading list, ready when you have a quiet moment.";
  if (view === "My Technologies") return "The languages, frameworks, and tools shaping your feed.";
  if (view === "Settings")
    return "Manage discovery matching, session connection, and workspace preferences.";
  return `A focused view of ${view.toLowerCase()} matched to your technology stack.`;
}

export function Dashboard({ view = "For You" }: { view?: View }) {
  const state = useDevPulse();
  const [modal, setModal] = useState<"topics" | "filters" | "notifications" | null>(null);
  const [article, setArticle] = useState<ContentItem | null>(null);
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("Relevant");
  const [mobile, setMobile] = useState(false);
  const [digestRead, setDigestRead] = useState(false);
  const [source, setSource] = useState("All");
  const [importance, setImportance] = useState(false);
  const [since, setSince] = useState("");
  const [liveItems, setLiveItems] = useState<ContentItem[]>([]);
  const [liveError, setLiveError] = useState("");
  const [fetching, setFetching] = useState(false);
  const [digestId, setDigestId] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  let items = filterContent(sampleContent, {
    topics: state.topics,
    strict: state.strict,
    search: state.search,
    category: viewCategory[view] || category,
    saved: view === "Saved" ? state.saved : view === "Recently Viewed" ? state.history : undefined,
  }).filter(
    (item) => (source === "All" || item.source === source) && (!importance || item.important),
  );
  if (state.live) items = liveItems;
  if (!state.live && sort === "Important") {
    items = [...items].sort((a, b) => Number(b.important) - Number(a.important));
  }

  useEffect(() => {
    setPage(0);
  }, [view, state.search, category, source, importance, sort]);

  useEffect(() => {
    if (!state.live || !state.account) return;
    let active = true;
    setFetching(true);
    setLiveError("");
    const query = new URLSearchParams({
      search: state.search,
      sort: view === "Latest" ? "latest" : sort === "Important" ? "important" : "relevant",
      page: String(page),
      size: "20",
    });
    if ((viewCategory[view] || category) !== "All") {
      query.set("category", viewCategory[view] || category);
    }
    if (source !== "All") query.set("source", source);
    if (importance) query.set("important", "true");
    if (since) query.set("since", new Date(since + "T00:00:00Z").toISOString());
    const path = view === "Saved" ? "/saved" : view === "Recently Viewed" ? "/history" : "/feed";
    const task =
      view === "Weekly Digest"
        ? api<WeeklyDigest>("/digests/weekly").then((data) => {
            if (active) {
              setLiveItems(data.items);
              setTotal(data.items.length);
              setDigestId(data.id);
              setDigestRead(data.isRead);
            }
          })
        : api<FeedPage>(`${path}?${query}`).then((data) => {
            if (active) {
              setLiveItems(data.items);
              setTotal(data.total);
            }
          });
    // Live failures clear live rows and surface the error; never substitute sample data.
    void task
      .catch((e) => {
        if (active) {
          setLiveItems([]);
          setLiveError(e instanceof Error ? e.message : "Unable to load updates.");
        }
      })
      .finally(() => {
        if (active) setFetching(false);
      });
    return () => {
      active = false;
    };
  }, [
    state.live,
    state.account,
    state.revision,
    state.search,
    view,
    category,
    sort,
    source,
    importance,
    page,
    since,
  ]);

  const open = (item: ContentItem) => {
    if (!state.live) {
      setArticle(item);
      state.viewed(item.id);
      return;
    }
    void springApi
      .detail(item.id)
      .then((data) => {
        setArticle(data);
        state.viewed(item.id);
      })
      .catch((e) => setLiveError(e instanceof Error ? e.message : "Unable to load article."));
  };

  if (state.loading) {
    return (
      <main className="workspace">
        <h1 className="page-title">DevPulse</h1>
        <p className="page-subtitle">Loading your workspace…</p>
      </main>
    );
  }

  if (state.live && !state.account) {
    return (
      <>
        <AccountForm />
        {state.error && (
          <p role="alert" className="error-banner mx-auto max-w-md mt-4">
            {state.error}
          </p>
        )}
      </>
    );
  }

  const importantItems = (state.live ? liveItems : sampleContent).filter(
    (item) => item.important && item.tags.some((tag) => state.topics.includes(tag)),
  );
  const poolItems = state.live ? liveItems : sampleContent;

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <button
        type="button"
        className={`sidebar-scrim ${mobile ? "mobile-open" : ""}`}
        aria-label="Close navigation"
        onClick={() => setMobile(false)}
      />

      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="brand" onClick={() => setMobile(false)}>
            <span className="brand-mark-box" aria-hidden="true">
              <Activity className="brand-mark" />
            </span>
            <span>DevPulse</span>
          </Link>
          {mobile && <IconButton icon={X} label="Close menu" onClick={() => setMobile(false)} />}
        </div>

        <nav aria-label="Main">
          <div className="nav-section-label">Reading room</div>
          <div className="nav-list">
            {primaryRoutes.map(({ title, path, icon: Icon }) => {
              const active = view === title;
              return (
                <Link
                  key={path}
                  to={path}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobile(false)}
                  className={`nav-item ${active ? "active" : ""}`}
                >
                  <Icon aria-hidden="true" />
                  <span>{title}</span>
                  {title === "Saved" && state.saved.length > 0 && (
                    <span className="nav-count">{state.saved.length}</span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="nav-section-label">Tools</div>
          <div className="nav-list">
            {toolRoutes.map(({ title, path, icon: Icon }) => (
              <Link key={path} to={path} onClick={() => setMobile(false)} className="nav-item">
                <Icon aria-hidden="true" />
                <span>{title}</span>
              </Link>
            ))}
          </div>
        </nav>

        <div className="nav-section-label">
          <span>Following</span>
          <IconButton icon={Plus} label="Add technologies" onClick={() => setModal("topics")} />
        </div>
        <div className="nav-list">
          {state.topics.slice(0, 5).map((topic) => {
            const isActiveSearch = state.search === topic;
            return (
              <button
                type="button"
                key={topic}
                aria-pressed={isActiveSearch}
                className={`sidebar-topic-btn ${isActiveSearch ? "active" : ""}`}
                onClick={() => {
                  state.setSearch(isActiveSearch ? "" : topic);
                  setMobile(false);
                }}
              >
                <span className="topic-dot" aria-hidden="true" />
                <span>{topic}</span>
              </button>
            );
          })}
          <Link
            to="/technologies"
            aria-current={view === "My Technologies" ? "page" : undefined}
            onClick={() => setMobile(false)}
            className={`nav-item mt-1 ${view === "My Technologies" ? "active" : ""}`}
          >
            <SlidersHorizontal aria-hidden="true" />
            <span>Manage technologies</span>
          </Link>
        </div>

        <div className="sidebar-bottom">
          <Link
            to="/settings"
            aria-current={view === "Settings" ? "page" : undefined}
            onClick={() => setMobile(false)}
            className={`nav-item ${view === "Settings" ? "active" : ""}`}
          >
            <Settings2 aria-hidden="true" />
            <span>Settings</span>
          </Link>
          <div className="workspace-badge">
            <span className="tech-icon" aria-hidden="true">
              <Code2 size={15} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">Developer workspace</p>
              <p className="text-xs text-muted-foreground truncate">
                {state.live ? "Connected account" : "Preview session"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-frame">
        <header className="topbar">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mobile-menu shrink-0"
            aria-label="Open navigation"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Menu aria-hidden="true" />
          </Button>

          <div className="search-box">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search updates"
              placeholder="Search updates, technologies, and sources…"
              value={state.search}
              onChange={(event) => state.setSearch(event.target.value)}
            />
            {state.search && (
              <IconButton icon={X} label="Clear search" onClick={() => state.setSearch("")} />
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className={`mode-pill ${state.live ? "live" : "preview"}`}>
              <span className="topic-dot" aria-hidden="true" />
              {state.live ? "Live workspace" : "Preview workspace"}
            </span>
            <ThemeToggle />
            <IconButton
              icon={Bell}
              label="Notifications"
              onClick={() => setModal("notifications")}
            />
            <Link to="/settings" aria-label="Workspace settings" className="tech-icon">
              <Code2 size={15} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <main className="workspace">
          <div className="masthead">
            <div>
              <h1 id="main-content" tabIndex={-1} className="page-title">
                {view === "For You" ? "Your daily developer pulse" : view}
              </h1>
              <p className="page-subtitle">{viewSubtitle(view)}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setModal("topics")}>
              <SlidersHorizontal aria-hidden="true" />
              <span>Customize feed</span>
            </Button>
          </div>

          <div className={`mode-notice ${state.live ? "live" : ""}`}>
            <Info size={14} className="mode-notice-icon" aria-hidden="true" />
            <span>
              {state.live
                ? "Connected to your DevPulse service with original source links preserved."
                : "Preview mode showing sample reading-list items, not live news. No backend is connected."}
            </span>
          </div>

          {(state.error || liveError) && (
            <div role="alert" className="error-banner flex items-start gap-2">
              <CircleAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{state.error || liveError}</span>
            </div>
          )}

          {view === "My Technologies" ? (
            <TechnologyPanel />
          ) : view === "Settings" ? (
            <SettingsPanel />
          ) : (
            <div className="content-grid">
              <section className="min-w-0">
                {(view === "For You" || view === "Weekly Digest") && (
                  <div className="digest-banner">
                    <div className="digest-copy">
                      <span className="digest-kicker">
                        <Layers size={14} aria-hidden="true" />
                        <span>The weekly perspective</span>
                      </span>
                      <h2>Your stack, in focus.</h2>
                      <p>
                        A quieter way to catch up on releases, security briefings, and projects from
                        the past week.
                      </p>
                      {view === "For You" ? (
                        <Button size="sm" className="digest-cta" asChild>
                          <Link to="/digest">
                            <span>
                              {state.live ? "Read weekly digest" : "Explore sample digest"}
                            </span>
                            <ArrowRight aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          className="digest-cta"
                          disabled={state.live && (fetching || !digestId)}
                          onClick={() => {
                            if (!state.live) setDigestRead(!digestRead);
                            else if (digestId) {
                              void api(`/digests/${digestId}/read`, "POST")
                                .then(() => setDigestRead(true))
                                .catch((e) => setLiveError(e.message));
                            }
                          }}
                        >
                          <CheckCheck aria-hidden="true" />
                          <span>{digestRead ? "Marked as read" : "Mark as read"}</span>
                        </Button>
                      )}
                    </div>
                    <DigestEditionGraphic />
                  </div>
                )}

                <div className="section-heading">
                  <h2>
                    <span>
                      {view === "For You"
                        ? "Your personalized feed"
                        : view === "Weekly Digest"
                          ? state.live
                            ? "Weekly reading list"
                            : "Sample weekly reading list"
                          : `${view} updates`}
                    </span>
                    <span className="count-label">{items.length}</span>
                  </h2>
                  <div className="match-status">
                    <span className="topic-dot" aria-hidden="true" />
                    <span>{state.strict ? "Strict matching" : "Explore mode"}</span>
                  </div>
                </div>

                <div className="feed-toolbar">
                  <div className="filter-tabs" role="group" aria-label="Filter by category">
                    {filterOptions.map(({ value, label }) => (
                      <button
                        type="button"
                        key={value}
                        aria-pressed={category === value}
                        className="filter-tab"
                        onClick={() => setCategory(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="toolbar-controls">
                    <select
                      aria-label="Sort updates"
                      value={sort}
                      onChange={(event) => setSort(event.target.value)}
                      className="sort-select"
                    >
                      <option value="Relevant">Most relevant</option>
                      <option value="Important">Most important</option>
                    </select>
                    <IconButton
                      icon={SlidersHorizontal}
                      label="Filter updates"
                      onClick={() => setModal("filters")}
                    />
                  </div>
                </div>

                {fetching && <p className="page-subtitle py-6">Loading updates…</p>}

                <div
                  className={`feed-list ${fetching ? "opacity-55 transition-opacity" : ""}`}
                  aria-busy={fetching}
                >
                  {items.map((item) => (
                    <ArticleCard key={item.id} item={item} onOpen={() => open(item)} />
                  ))}
                </div>

                {items.length === 0 && !fetching && !liveError && (
                  <div className="empty-state">
                    <Bookmark className="mx-auto text-muted-foreground" aria-hidden="true" />
                    <h2>
                      {view === "Saved" ? "Your reading list starts here" : "No matching updates"}
                    </h2>
                    <p className="page-subtitle mx-auto">
                      {view === "Saved"
                        ? state.live
                          ? "Bookmark any release, tutorial, or advisory to keep it here."
                          : "Saved items appear here during this preview session."
                        : "Try broadening your search, choosing another category, or disabling strict matching."}
                    </p>
                    {view === "Saved" ? (
                      <Button variant="outline" asChild className="mt-5">
                        <Link to="/">
                          <span>Browse your feed</span>
                          <ArrowRight aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-5"
                        onClick={() => {
                          state.setSearch("");
                          setCategory("All");
                          setSource("All");
                          setImportance(false);
                          state.setStrict(false);
                        }}
                      >
                        Clear filters
                      </Button>
                    )}
                  </div>
                )}

                {items.length > 0 && (
                  <div className="text-sm text-muted-foreground py-7 flex items-center gap-2">
                    <Check size={15} className="text-primary" aria-hidden="true" />
                    <span>
                      {state.live
                        ? "You are caught up on this page."
                        : "You are caught up on the sample feed."}
                    </span>
                  </div>
                )}

                {state.live && view !== "Weekly Digest" && total > 20 && (
                  <div className="flex items-center justify-between py-4 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page === 0}
                      onClick={() => setPage((value) => value - 1)}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground font-mono tabular-nums">
                      Page {page + 1} of {Math.ceil(total / 20)}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={(page + 1) * 20 >= total}
                      onClick={() => setPage((value) => value + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </section>

              <aside className="right-rail" aria-label="Highlights and reading history">
                <section className="rail-section">
                  <div className="rail-title">
                    <span className="rail-title-inner">
                      <Flame size={15} className="text-security" aria-hidden="true" />
                      <span>Worth your attention</span>
                    </span>
                    <span className="count-label">{state.live ? "Live" : "Sample"}</span>
                  </div>
                  {importantItems.length === 0 ? (
                    <p className="rail-footnote">No priority alerts match your current topics.</p>
                  ) : (
                    importantItems.map((item) => (
                      <div key={item.id} className="important-item">
                        <span className="importance-bar" aria-hidden="true" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            className="important-title-btn"
                            onClick={() => open(item)}
                          >
                            {item.title}
                          </button>
                          <p className="important-item-meta">
                            {item.source}, {item.category}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                  <p className="rail-footnote mt-3">Official advisories are the source of truth.</p>
                </section>

                <section className="rail-section">
                  <div className="rail-title">
                    <span className="rail-title-inner">
                      <Activity size={15} className="text-primary" aria-hidden="true" />
                      <span>Your technology watchlist</span>
                    </span>
                    <IconButton
                      icon={Plus}
                      label="Edit watchlist"
                      onClick={() => setModal("topics")}
                    />
                  </div>
                  <div className="watchlist-chips">
                    {state.topics.slice(0, 5).map((topic) => (
                      <button
                        type="button"
                        key={topic}
                        className="watch-chip"
                        aria-label={`Filter by ${topic}`}
                        onClick={() => state.setSearch(topic)}
                      >
                        <span className="watch-chip-mark" aria-hidden="true">
                          {techSymbols[topic] || topic.slice(0, 2)}
                        </span>
                        <span>{topic}</span>
                      </button>
                    ))}
                  </div>
                  <Button variant="outline" size="sm" className="w-full text-xs" asChild>
                    <Link to="/technologies">
                      <span>Manage watchlist</span>
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </Button>
                </section>

                <section className="rail-section">
                  <div className="rail-title">
                    <span className="rail-title-inner">
                      <History size={15} className="text-muted-foreground" aria-hidden="true" />
                      <span>Recently viewed</span>
                    </span>
                  </div>
                  {state.history.length === 0 ? (
                    <p className="rail-footnote">
                      Items you open appear here so you can return to them easily.
                    </p>
                  ) : (
                    state.history.slice(0, 3).map((id) => {
                      const item = poolItems.find((value) => value.id === id);
                      return item ? (
                        <button
                          type="button"
                          key={id}
                          className="recent-link-btn"
                          onClick={() => open(item)}
                        >
                          {item.title}
                        </button>
                      ) : null;
                    })
                  )}
                  <Link
                    to="/history"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mt-2"
                  >
                    <span>View reading history</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </section>

                <section className="rail-section">
                  <p className="text-sm font-semibold text-foreground mb-1">Built for focus</p>
                  <p className="rail-footnote">
                    Good intelligence isn’t more information. It’s the right information.
                  </p>
                </section>
              </aside>
            </div>
          )}
        </main>
      </div>

      {modal === "topics" && (
        <Modal title="Make it your pulse" onClose={() => setModal(null)}>
          <p className="page-subtitle mb-5">Choose the technologies you want to follow.</p>
          <TechnologyPanel compact />
          <Button type="button" className="mt-6 w-full" onClick={() => setModal(null)}>
            <Check aria-hidden="true" />
            <span>{state.live ? "Done" : "Apply to preview feed"}</span>
          </Button>
        </Modal>
      )}

      {modal === "filters" && (
        <Modal title="Filter your feed" onClose={() => setModal(null)}>
          <div className="space-y-5 mt-5">
            <label className="block text-sm font-medium text-foreground">
              Source
              <select
                className="field"
                value={source}
                onChange={(event) => setSource(event.target.value)}
              >
                <option>All</option>
                {[...new Set(poolItems.map((item) => item.source))].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-3 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={importance}
                onChange={(event) => setImportance(event.target.checked)}
              />
              <span>Important items only</span>
            </label>
            <label className="flex items-center gap-3 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={state.strict}
                onChange={(event) => state.setStrict(event.target.checked)}
              />
              <span>Only technologies I follow</span>
            </label>
            <label className="block text-sm font-medium text-foreground">
              Published since
              <input
                aria-label="Published since"
                type="date"
                className="field"
                value={since}
                onChange={(event) => setSince(event.target.value)}
              />
            </label>
            <Button type="button" className="w-full" onClick={() => setModal(null)}>
              <Check aria-hidden="true" />
              <span>Apply filters</span>
            </Button>
          </div>
        </Modal>
      )}

      {modal === "notifications" && (
        <Modal title="Notifications" onClose={() => setModal(null)}>
          <div className="empty-state border-0 bg-transparent py-10">
            <Bell className="mx-auto text-muted-foreground" aria-hidden="true" />
            <h2>All quiet right now</h2>
            <p className="page-subtitle mx-auto">
              There are no live notifications in this preview.
            </p>
          </div>
        </Modal>
      )}

      {article && (
        <Modal title={article.title} onClose={() => setArticle(null)}>
          <div className="article-meta mt-4">
            <span
              className={`category ${
                article.category === "Security"
                  ? "security"
                  : article.category === "GitHub Project"
                    ? "github"
                    : article.category === "Tutorial"
                      ? "tutorial"
                      : ""
              }`}
            >
              <CategoryIcon category={article.category} />
              <span>{article.category}</span>
            </span>
            <span className="source-name">{article.source}</span>
            <span>{formatDateLabel(article)}</span>
          </div>

          <ArticleAnalysis key={article.id} article={article} />

          {article.category === "Release" ? (
            <div className="release-notes page-subtitle mt-5">
              <ReactMarkdown
                skipHtml
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                }}
              >
                {article.description}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="page-subtitle mt-5">{article.description}</p>
          )}

          <div className="mt-6 p-4 bg-secondary rounded-lg border border-border">
            <h3 className="text-sm font-semibold flex gap-2 items-center text-foreground">
              <Sparkles size={15} className="text-primary" aria-hidden="true" />
              <span>Why am I seeing this?</span>
            </h3>
            <p className="page-subtitle mt-2 text-sm">
              {state.live
                ? article.why
                : article.tags.filter((tag) => state.topics.includes(tag)).length
                  ? `You follow ${article.tags.filter((tag) => state.topics.includes(tag)).join(" and ")}.`
                  : "You have enabled broader technology discovery."}
            </p>
          </div>

          <p className="text-sm text-muted-foreground mt-5">
            {article.demo
              ? "This is an illustrative reading-list entry, not a verified current update."
              : "Read the original source for full technical details."}
          </p>

          <div className="flex flex-wrap gap-3 mt-6">
            <Button asChild>
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                <span>Visit original source</span>
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
            <Button type="button" variant="outline" onClick={() => state.save(article.id)}>
              <Bookmark
                aria-hidden="true"
                fill={state.saved.includes(article.id) ? "currentColor" : "none"}
              />
              <span>{state.saved.includes(article.id) ? "Unsave" : "Save item"}</span>
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ArticleCard({ item, onOpen }: { item: ContentItem; onOpen: () => void }) {
  const { saved, save } = useDevPulse();
  const isSaved = saved.includes(item.id);
  const categoryClass =
    item.category === "Security"
      ? "security"
      : item.category === "GitHub Project"
        ? "github"
        : item.category === "Tutorial"
          ? "tutorial"
          : "";

  return (
    <article
      className={`article ${item.important ? "important" : ""} ${
        item.important && item.category === "Security" ? "security-accent" : ""
      }`}
    >
      <div className="article-meta">
        <span className="source-icon" aria-hidden="true">
          {item.source === "GitHub" ? (
            <Github size={12} />
          ) : item.source === "Spring Blog" ? (
            <Coffee size={12} />
          ) : (
            item.source[0]
          )}
        </span>
        <span className="source-name">{item.source}</span>
        <span>{formatDateLabel(item)}</span>
        <span className={`category ${categoryClass}`}>
          <CategoryIcon category={item.category} />
          <span>{item.category}</span>
        </span>
      </div>

      <h3 className="article-title">
        <button type="button" className="article-title-btn" onClick={onOpen}>
          {item.title}
        </button>
      </h3>

      <p className="article-description" data-feed-description="true">
        {item.description}
      </p>

      {item.repository?.full_name && (
        <p className="article-tech-meta">
          {[
            item.repository.language,
            item.repository.stars != null
              ? `${item.repository.stars.toLocaleString()} stars`
              : null,
            item.repository.forks != null
              ? `${item.repository.forks.toLocaleString()} forks`
              : null,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      )}

      {item.release?.version && (
        <p className="article-tech-meta">
          {item.release.technology} {item.release.version}
        </p>
      )}

      <div className="article-footer">
        <div className="tag-list">
          {item.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>

        <div className="article-actions">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="why hidden sm:inline-flex"
            onClick={onOpen}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>Why this matters</span>
          </Button>
          <IconButton
            icon={Bookmark}
            label={isSaved ? `Unsave ${item.title}` : `Save ${item.title}`}
            active={isSaved}
            pressed={isSaved}
            filled={isSaved}
            onClick={() => save(item.id)}
          />
          <Button
            variant="ghost"
            size="icon"
            asChild
            title="Visit original source"
            aria-label={`Visit ${item.source}`}
          >
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    let cancelled = false;
    if (!dialog.open) {
      dialog.showModal();
    }

    // Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g. Safari).
    const supportsClosedBy = "closedBy" in HTMLDialogElement.prototype;
    let pressedOutside = false;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    const handleClose = () => {
      dialog.returnValue = "";
      // Ignore stale queued "close" events from a React StrictMode cleanup/remount cycle.
      if (cancelled || dialog.open) return;
      onCloseRef.current();
    };

    dialog.addEventListener("close", handleClose);
    if (!supportsClosedBy) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      cancelled = true;
      dialog.removeEventListener("close", handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      }
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="dp-modal"
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="dp-modal-inner">
        <div className="dp-modal-header">
          <h1 id={titleId} className="dp-modal-title">
            {title}
          </h1>
          <IconButton icon={X} label="Close dialog" onClick={() => dialogRef.current?.close()} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

function TechnologyPanel({ compact = false }: { compact?: boolean }) {
  const state = useDevPulse();
  const { topics, setTopics } = state;
  const [query, setQuery] = useState("");
  const experience = state.preferences.experience;
  const setExperience = (value: string) =>
    state.updatePreferences({
      ...state.preferences,
      experience: value as "Beginner" | "Intermediate" | "Advanced",
    });
  const [keyword, setKeyword] = useState("");

  return (
    <section className={compact ? "" : "max-w-3xl"}>
      <div className="search-box mb-5 max-w-full">
        <Search size={16} aria-hidden="true" />
        <input
          aria-label="Find technologies"
          placeholder="Find a technology…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <p className="text-sm text-muted-foreground mb-5">
        {topics.length} technologies selected (
        {state.live ? "saved to your account" : "session only"})
      </p>

      {Object.entries(technologyCategories).map(([category, values]) => {
        const matches = values.filter((value) => value.toLowerCase().includes(query.toLowerCase()));
        return matches.length > 0 ? (
          <div key={category} className="mb-6">
            <h3 className="text-sm font-semibold text-foreground mb-2.5">{category}</h3>
            <div className="topic-grid">
              {matches.map((topic) => (
                <label className="topic-option" key={topic}>
                  <input
                    type="checkbox"
                    checked={topics.includes(topic)}
                    onChange={() =>
                      setTopics(
                        topics.includes(topic)
                          ? topics.filter((value) => value !== topic)
                          : [...topics, topic],
                      )
                    }
                  />
                  <span>{topic}</span>
                </label>
              ))}
            </div>
          </div>
        ) : null;
      })}

      <label className="text-sm font-medium text-foreground block mt-6">
        Discovery mode
        <select
          aria-label="Discovery mode"
          className="field"
          value={state.preferences.discovery}
          onChange={(event) =>
            state.updatePreferences({
              ...state.preferences,
              discovery: event.target.value as "strict" | "related" | "explore",
            })
          }
        >
          <option value="strict">Strict (selected technologies only)</option>
          <option value="related">Related (include connected technologies)</option>
          <option value="explore">Explore (include new technologies)</option>
        </select>
      </label>

      {topics.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-foreground mb-2.5">High priority</h3>
          <div className="flex flex-wrap gap-2">
            {topics.map((topic) => (
              <label className="topic-option" key={topic}>
                <input
                  type="checkbox"
                  checked={state.preferences.priorityTechnologies.includes(topic)}
                  onChange={() =>
                    state.updatePreferences({
                      ...state.preferences,
                      priorityTechnologies: state.preferences.priorityTechnologies.includes(topic)
                        ? state.preferences.priorityTechnologies.filter((value) => value !== topic)
                        : [...state.preferences.priorityTechnologies, topic],
                    })
                  }
                />
                <span>{topic}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <label className="text-sm font-medium text-foreground block mt-6">
        Experience level
        <select
          aria-label="Experience level"
          className="field mb-6"
          value={experience}
          onChange={(event) => setExperience(event.target.value)}
        >
          <option>Beginner</option>
          <option>Intermediate</option>
          <option>Advanced</option>
        </select>
      </label>

      <label htmlFor="custom-keyword-input" className="text-sm font-medium text-foreground">
        Custom keyword
      </label>
      <div className="flex gap-2 items-center mt-1">
        <input
          id="custom-keyword-input"
          aria-label="Custom keyword"
          className="field mt-0"
          placeholder="e.g. observability"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          className="shrink-0 min-h-10"
          aria-label="Add custom keyword"
          disabled={!keyword.trim()}
          onClick={() => {
            if (keyword.trim() && !state.preferences.keywords.includes(keyword.trim())) {
              state.updatePreferences({
                ...state.preferences,
                keywords: [...state.preferences.keywords, keyword.trim()],
              });
            }
            setKeyword("");
          }}
        >
          <Plus aria-hidden="true" />
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 mt-3">
        {state.preferences.keywords.map((topic) => (
          <span className="tag gap-1 pr-1" key={topic}>
            <span>{topic}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label={`Remove ${topic}`}
              onClick={() =>
                state.updatePreferences({
                  ...state.preferences,
                  keywords: state.preferences.keywords.filter((value) => value !== topic),
                })
              }
            >
              <X size={12} aria-hidden="true" />
            </Button>
          </span>
        ))}
      </div>
    </section>
  );
}

function SettingsPanel() {
  const state = useDevPulse();
  const { strict, setStrict } = state;

  return (
    <div className="max-w-2xl">
      <section className="py-6 border-b border-border">
        <h2 className="font-serif text-xl font-semibold text-foreground">Appearance</h2>
        <p className="page-subtitle mt-2">
          Follow your device theme or pin light or dark mode on this browser.
        </p>
        <AppearanceControl />
      </section>

      <section className="py-6 border-b border-border">
        <h2 className="font-serif text-xl font-semibold text-foreground">Content discovery</h2>
        <label className="flex items-center gap-3 mt-4 text-sm text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={strict}
            onChange={(event) => setStrict(event.target.checked)}
          />
          <span>Strict matching (only technologies I follow)</span>
        </label>
      </section>

      <section className="py-7 border-b border-border">
        <h2 className="font-serif text-xl font-semibold text-foreground">Account and connection</h2>
        <p className="page-subtitle mt-3">
          {state.live
            ? `Signed in as ${state.account?.email}. Your preferences and bookmarks are saved to your account.`
            : "No Spring Boot API is connected. Registration, sign-in, roles, and persistent preferences are not available yet."}
        </p>
        <p className="page-subtitle mt-2">
          {state.live
            ? "Session expires after one hour. Sign in again to continue."
            : "Your current preview selections stay in this session and reset when the page is reloaded."}
        </p>
        {state.live && (
          <Button
            type="button"
            variant="outline"
            className="mt-5"
            onClick={() => void state.logout()}
          >
            Sign out
          </Button>
        )}
      </section>

      <section className="py-7">
        <h2 className="font-serif text-xl font-semibold text-foreground">Email digest</h2>
        <p className="page-subtitle mt-3">Not configured. No emails will be sent.</p>
      </section>
    </div>
  );
}
