import { useEffect, useState, type ElementType } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  ArrowRight,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Code2,
  Coffee,
  ExternalLink,
  Flame,
  Github,
  History,
  Layers,
  Menu,
  Plus,
  Radio,
  Rocket,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
  BookOpen,
  Rss,
  CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDevPulse } from "@/components/devpulse-context";
import {
  filterContent,
  sampleContent,
  technologyCategories,
  type ContentItem,
} from "@/lib/devpulse";
import { api, springApi, type FeedPage, type WeeklyDigest } from "@/lib/spring-api";
import { AccountForm } from "./devpulse-auth";
import digestArt from "@/assets/digest-art.jpg";

// Leaf routes select one view while reusing the dashboard and the root-owned workspace state.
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
// Navigation destinations all have leaf route files in src/routes; icons are display-only.
const routes = [
  { title: "For You", path: "/", icon: Sparkles },
  { title: "Latest", path: "/latest", icon: Radio },
  { title: "Releases", path: "/releases", icon: Rocket },
  { title: "Security", path: "/security", icon: ShieldCheck },
  { title: "GitHub Projects", path: "/github", icon: Github },
  { title: "Tutorials", path: "/tutorials", icon: BookOpen },
  { title: "Weekly Digest", path: "/digest", icon: Layers },
  { title: "Saved", path: "/saved", icon: Bookmark },
] as const;
const techSymbols: Record<string, string> = {
  Java: "J",
  "Spring Boot": "S",
  PostgreSQL: "P",
  Docker: "D",
  "Generative AI": "AI",
};
function IconButton({
  icon: Icon,
  label,
  onClick,
  active = false,
}: {
  icon: ElementType;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={active ? "text-primary" : ""}
    >
      <Icon />
    </Button>
  );
}

// Main interaction layer: local filters/modals + shared provider state + real API list/detail reads.
export function Dashboard({ view = "For You" }: { view?: View }) {
  const state = useDevPulse();
  // These values belong to the current screen; account/preferences/bookmarks live in the provider.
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
  // Specialized views map to the backend category names, not separate sample datasets.
  const viewCategory: Record<string, string> = {
    Releases: "Release",
    Security: "Security",
    "GitHub Projects": "GitHub Project",
    Tutorials: "Tutorial",
  };
  // Sample filtering runs locally only for preview display. In live mode the service owns ranking/filtering.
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
  if (!state.live && sort === "Important")
    items = [...items].sort((a, b) => Number(b.important) - Number(a.important));
  // Changing these filters starts over at page zero rather than showing an empty later page.
  // Real list flow: translate filters to query parameters, fetch the correct resource, replace displayed rows.
  // An active flag ignores late responses after this effect is cleaned up; it does not cancel network traffic.
  useEffect(() => {
    setPage(0);
  }, [view, state.search, category, source, importance, sort]);
  // Real list flow: translate filters to query parameters, fetch the correct resource, replace displayed rows.
  // An active flag ignores late responses after this effect is cleaned up; it does not cancel network traffic.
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
    if ((viewCategory[view] || category) !== "All")
      query.set("category", viewCategory[view] || category);
    if (source !== "All") query.set("source", source);
    if (importance) query.set("important", "true");
    if (since) query.set("since", new Date(since + "T00:00:00Z").toISOString());
    const path = view === "Saved" ? "/saved" : view === "Recently Viewed" ? "/history" : "/feed";
    // Digests return a persisted snapshot and read status; ordinary lists return paginated items and total.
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
    // On a live failure clear live rows and show the error. Never substitute illustrative samples.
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
  // Fetch complete live detail before opening the modal, then record a view through the provider.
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
  // The workspace must restore its session before showing protected content or the account form.
  if (state.loading)
    return (
      <main className="workspace">
        <h1 className="page-title">DevPulse</h1>
        <p className="page-subtitle">Loading your workspace…</p>
      </main>
    );
  if (state.live && !state.account)
    return (
      <>
        <AccountForm />
        {state.error && (
          <p role="alert" className="text-security text-center">
            {state.error}
          </p>
        )}
      </>
    );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setMobile(false)}>
          <Activity className="brand-mark" />
          DevPulse<span className="text-primary">.</span>
        </Link>
        <div className="nav-label">Your intelligence hub</div>
        <nav aria-label="Main navigation">
          {routes.map(({ title, path, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              onClick={() => setMobile(false)}
              className={`nav-item ${view === title ? "active" : ""}`}
            >
              <Icon />
              <span>{title}</span>
              {title === "Saved" && state.saved.length > 0 && (
                <span className="nav-count">{state.saved.length}</span>
              )}
              {title === "For You" && (
                <span className="nav-count">
                  <span className="topic-dot inline-block" />
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="nav-label flex justify-between items-center">
          Following
          <IconButton icon={Plus} label="Add technologies" onClick={() => setModal("topics")} />
        </div>
        {state.topics.slice(0, 5).map((topic) => (
          <Button
            variant="ghost"
            key={topic}
            className="justify-start text-muted-foreground h-9 px-3 text-xs"
            onClick={() => state.setSearch(state.search === topic ? "" : topic)}
          >
            <span className="topic-dot" />
            {topic}
          </Button>
        ))}
        <Link to="/technologies" className="nav-item text-xs">
          <SlidersHorizontal />
          Manage technologies
        </Link>
        <div className="sidebar-bottom">
          <Link to="/settings" className={`nav-item ${view === "Settings" ? "active" : ""}`}>
            <Settings2 />
            Settings
          </Link>
          <div className="flex gap-3 items-center px-3 pt-3">
            <div className="tech-icon">
              <Code2 size={15} />
            </div>
            <div>
              <p className="text-xs font-semibold">Developer workspace</p>
              <p className="text-[10px] text-muted-foreground mt-1">
                {state.live ? "Connected account" : "Preview session"}
              </p>
            </div>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="topbar">
          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </Button>
          <div className="search-box">
            <Search size={17} />
            <input
              aria-label="Search updates"
              placeholder="Search updates, technologies, and more…"
              value={state.search}
              onChange={(event) => state.setSearch(event.target.value)}
            />
            {state.search ? (
              <IconButton icon={X} label="Clear search" onClick={() => state.setSearch("")} />
            ) : (
              <span className="keycap">SEARCH</span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="topbar-status text-[11px] text-muted-foreground flex items-center gap-2">
              <span className="topic-dot" />
              {state.live ? "Live workspace" : "Preview workspace"}
            </span>
            <span className="h-5 border-l border-border" />
            <IconButton
              icon={Bell}
              label="Notifications"
              onClick={() => setModal("notifications")}
            />
            <Link to="/settings" aria-label="Workspace settings" className="tech-icon">
              <Code2 size={15} />
            </Link>
          </div>
        </header>
        <main className="workspace">
          <div className="flex justify-between items-start gap-3">
            <div>
              <div className="eyebrow flex items-center gap-2">
                <span className="topic-dot" />
                Curated for your stack
              </div>
              <h1 className="page-title">
                {view === "For You" ? "Your daily developer pulse" : view}
              </h1>
              <p className="page-subtitle">
                {view === "For You"
                  ? "Less noise. More signal. Stay ahead of what matters to you."
                  : view === "Saved"
                    ? "Your reading list, ready when you are."
                    : view === "My Technologies"
                      ? "The technologies and ideas that shape your feed."
                      : view === "Settings"
                        ? "A workspace that works the way you do."
                        : `A focused view of ${view.toLowerCase()} for your technology stack.`}
              </p>
            </div>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setModal("topics")}>
              <SlidersHorizontal />
              <span className="hidden sm:inline">Customize feed</span>
            </Button>
          </div>
          <div className="preview-note">
            <CircleHelp size={13} className="preview-dot" />
            <span>
              {state.live
                ? "Connected to your DevPulse service · Original source links preserved."
                : "Preview mode · Sample reading-list items, not live news. No backend connected."}
            </span>
          </div>
          {(state.error || liveError) && (
            <p role="alert" className="text-security text-sm mb-5">
              {state.error || liveError}
            </p>
          )}
          {view === "My Technologies" ? (
            <TechnologyPanel />
          ) : view === "Settings" ? (
            <SettingsPanel />
          ) : (
            <div className="content-grid">
              <section className="min-w-0">
                {(view === "For You" || view === "Weekly Digest") && (
                  <div className="digest-cover">
                    <img
                      src={digestArt}
                      width={1152}
                      height={576}
                      alt="Layered glass computing architecture"
                    />
                    <div className="digest-copy">
                      <span className="eyebrow flex items-center gap-2">
                        <Sparkles size={12} />
                        The weekly perspective
                      </span>
                      <h2>Your stack. In focus.</h2>
                      <p>
                        A quieter way to catch up on releases,
                        <br className="hidden sm:block" /> engineering ideas, and projects.
                      </p>
                      {view === "For You" ? (
                        <Button variant="secondary" size="sm" asChild>
                          <Link to="/digest">
                            {state.live ? "Read weekly digest" : "Explore sample digest"}
                            <ArrowRight />
                          </Link>
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={state.live && (fetching || !digestId)}
                          onClick={() => {
                            if (!state.live) setDigestRead(!digestRead);
                            else if (digestId)
                              void api(`/digests/${digestId}/read`, "POST")
                                .then(() => setDigestRead(true))
                                .catch((e) => setLiveError(e.message));
                          }}
                        >
                          <CheckCheck />
                          {digestRead ? "Marked as read" : "Mark as read"}
                        </Button>
                      )}
                    </div>
                  </div>
                )}
                <div className="section-heading">
                  <h2>
                    {view === "For You" ? (
                      <>
                        <Sparkles size={16} className="text-primary" />
                        Your personalized feed
                      </>
                    ) : view === "Weekly Digest" ? (
                      state.live ? (
                        "Weekly reading list"
                      ) : (
                        "Sample weekly reading list"
                      )
                    ) : (
                      `${view} updates`
                    )}
                    <span className="count-label">{items.length}</span>
                  </h2>
                  <div className="flex items-center gap-1 text-muted-foreground text-[10px]">
                    {state.strict ? "Strict matching" : "Explore mode"}
                    <span className="topic-dot ml-1" />
                  </div>
                </div>
                <div className="feed-toolbar">
                  <div className="flex gap-1 flex-wrap">
                    {["All", "Release", "Security", "Tutorial", "GitHub Project"].map((value) => (
                      <Button
                        key={value}
                        variant={category === value ? "secondary" : "ghost"}
                        size="sm"
                        className={`filter-chip ${category === value ? "text-foreground" : "text-muted-foreground"}`}
                        onClick={() => setCategory(value)}
                      >
                        {value === "All"
                          ? "All updates"
                          : value === "GitHub Project"
                            ? "Projects"
                            : value === "Security"
                              ? "Security"
                              : value + "s"}
                      </Button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Sort updates"
                      value={sort}
                      onChange={(event) => setSort(event.target.value)}
                      className="bg-background text-muted-foreground text-[10px] max-w-24"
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
                {fetching && <p className="page-subtitle py-5">Loading updates…</p>}
                {items.map((item) => (
                  <ArticleCard key={item.id} item={item} onOpen={() => open(item)} />
                ))}
                {items.length === 0 && !fetching && !liveError && (
                  <div className="empty-state">
                    <Bookmark className="mx-auto text-muted-foreground" />
                    <h2>
                      {view === "Saved" ? "Your reading list starts here" : "No matching updates"}
                    </h2>
                    <p className="page-subtitle">
                      {view === "Saved"
                        ? state.live
                          ? "Your saved articles will appear here."
                          : "Saved items will appear in this preview session."
                        : "Try another technology or a broader filter."}
                    </p>
                    {view === "Saved" ? (
                      <Button variant="outline" asChild className="mt-5">
                        <Link to="/">
                          Browse your feed
                          <ArrowRight />
                        </Link>
                      </Button>
                    ) : (
                      <Button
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
                  <div className="text-center text-[11px] text-muted-foreground py-6 flex items-center justify-center gap-2">
                    <Check size={14} className="text-primary" />
                    {state.live
                      ? "You’re caught up on this page."
                      : "You’re all caught up on your sample feed."}
                  </div>
                )}
                {state.live && view !== "Weekly Digest" && total > 20 && (
                  <div className="flex items-center justify-between py-4">
                    <Button
                      variant="outline"
                      disabled={page === 0}
                      onClick={() => setPage((value) => value - 1)}
                    >
                      Previous
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Page {page + 1} of {Math.ceil(total / 20)}
                    </span>
                    <Button
                      variant="outline"
                      disabled={(page + 1) * 20 >= total}
                      onClick={() => setPage((value) => value + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </section>
              <aside className="right-rail">
                <section className="rail-section">
                  <div className="rail-title">
                    <span className="flex gap-2 items-center">
                      <Flame size={15} className="text-security" />
                      Worth your attention
                    </span>
                    <span className="count-label">{state.live ? "LIVE" : "SAMPLE"}</span>
                  </div>
                  {(state.live ? liveItems : sampleContent)
                    .filter(
                      (item) =>
                        item.important && item.tags.some((tag) => state.topics.includes(tag)),
                    )
                    .map((item) => (
                      <div key={item.id} className="important-item">
                        <span className="importance-bar" />
                        <div>
                          <Button
                            variant="link"
                            className="h-auto text-foreground p-0 text-left whitespace-normal justify-start"
                            onClick={() => open(item)}
                          >
                            <h3>{item.title}</h3>
                          </Button>
                          <p>
                            {item.source} · {item.category}
                          </p>
                        </div>
                      </div>
                    ))}
                  <p className="text-[10px] text-muted-foreground">
                    Official advisories are the source of truth.
                  </p>
                </section>
                <section className="rail-section">
                  <div className="rail-title">
                    <span className="flex gap-2 items-center">
                      <Activity size={15} className="text-primary" />
                      Your technology watchlist
                    </span>
                    <IconButton
                      icon={Plus}
                      label="Edit watchlist"
                      onClick={() => setModal("topics")}
                    />
                  </div>
                  {state.topics.slice(0, 5).map((topic) => (
                    <div className="watch-row" key={topic}>
                      <span className="tech-icon">{techSymbols[topic] || topic.slice(0, 2)}</span>
                      <div className="flex-1">
                        <h3>{topic}</h3>
                        <p>{state.live ? "Following" : "Following · Preview"}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Filter by ${topic}`}
                        onClick={() => state.setSearch(topic)}
                      >
                        <ChevronRight size={13} />
                      </Button>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" className="w-full mt-2 text-xs" asChild>
                    <Link to="/technologies">
                      Manage watchlist
                      <ArrowUpRight />
                    </Link>
                  </Button>
                </section>
                <section className="rail-section">
                  <div className="rail-title">
                    <span className="flex gap-2 items-center">
                      <History size={15} />
                      Recently viewed
                    </span>
                  </div>
                  {state.history.length === 0 ? (
                    <p className="rail-footnote">
                      Your next great idea starts with a little curiosity.
                    </p>
                  ) : (
                    state.history.slice(0, 3).map((id) => {
                      const item = (state.live ? liveItems : sampleContent).find(
                        (value) => value.id === id,
                      );
                      return item ? (
                        <Button
                          key={id}
                          variant="link"
                          className="text-muted-foreground h-auto whitespace-normal text-left text-xs p-0 mb-3"
                          onClick={() => open(item)}
                        >
                          {item.title}
                        </Button>
                      ) : null;
                    })
                  )}
                  <Link
                    to="/history"
                    className="text-[10px] text-primary flex gap-2 items-center mt-4"
                  >
                    View reading history
                    <ArrowRight size={12} />
                  </Link>
                </section>
                <div className="flex items-start gap-3">
                  <Zap size={19} className="text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-semibold mb-2">Built for focus.</p>
                    <p className="rail-footnote">
                      Good intelligence isn’t more information. It’s the right information.
                    </p>
                    <p className="font-mono text-[9px] text-muted-foreground mt-4">
                      DEVPULSE / PERSONAL INTELLIGENCE
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>
      {modal === "topics" && (
        <Modal title="Make it your pulse" onClose={() => setModal(null)}>
          <p className="page-subtitle mb-6">Choose your technologies.</p>
          <TechnologyPanel compact />
          <Button className="mt-6 w-full" onClick={() => setModal(null)}>
            <Check />
            {state.live ? "Done" : "Apply to preview feed"}
          </Button>
        </Modal>
      )}
      {modal === "filters" && (
        <Modal title="Filter your feed" onClose={() => setModal(null)}>
          <div className="space-y-5 mt-5">
            <label className="block text-xs">
              Source
              <select
                className="field"
                value={source}
                onChange={(event) => setSource(event.target.value)}
              >
                <option>All</option>
                {[
                  ...new Set((state.live ? liveItems : sampleContent).map((item) => item.source)),
                ].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label className="flex gap-3 text-sm">
              <input
                type="checkbox"
                checked={importance}
                onChange={(event) => setImportance(event.target.checked)}
              />
              Important items only
            </label>
            <label className="flex gap-3 text-sm">
              <input
                type="checkbox"
                checked={state.strict}
                onChange={(event) => state.setStrict(event.target.checked)}
              />
              Only technologies I follow
            </label>
            <label className="block text-xs">
              Published since
              <input
                aria-label="Published since"
                type="date"
                className="field"
                value={since}
                onChange={(event) => setSince(event.target.value)}
              />
            </label>
            <Button className="w-full" onClick={() => setModal(null)}>
              Apply filters
              <Check />
            </Button>
          </div>
        </Modal>
      )}
      {modal === "notifications" && (
        <Modal title="Notifications" onClose={() => setModal(null)}>
          <div className="empty-state border-0">
            <Bell className="mx-auto text-muted-foreground" />
            <h2>A little quiet is a good thing.</h2>
            <p className="page-subtitle">There are no live notifications in this preview.</p>
          </div>
        </Modal>
      )}
      {article && (
        <Modal title={article.title} onClose={() => setArticle(null)}>
          <div className="article-meta mt-5">
            <span className="category">{article.category}</span>
            {article.source} ·{" "}
            {article.demo
              ? "Sample item"
              : article.publishedAt
                ? new Date(article.publishedAt).toLocaleDateString()
                : "Verified source"}
          </div>
          <p className="page-subtitle mt-5">{article.description}</p>
          <div className="mt-6 p-4 bg-secondary rounded-md">
            <h3 className="text-sm font-semibold flex gap-2 items-center">
              <Sparkles size={15} className="text-primary" />
              Why am I seeing this?
            </h3>
            <p className="page-subtitle mt-2">
              {state.live
                ? article.why
                : article.tags.filter((tag) => state.topics.includes(tag)).length
                  ? `You follow ${article.tags.filter((tag) => state.topics.includes(tag)).join(" and ")}.`
                  : "You have enabled broader technology discovery."}
            </p>
          </div>
          <p className="page-subtitle mt-5">
            {article.demo
              ? "This is an illustrative reading-list entry, not a verified current update."
              : "Read the original source for full technical details. AI explanations are not enabled."}
          </p>
          <div className="flex gap-3 mt-6">
            <Button asChild>
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                Visit original source
                <ExternalLink />
              </a>
            </Button>
            <Button variant="outline" onClick={() => state.save(article.id)}>
              <Bookmark />
              {state.saved.includes(article.id) ? "Unsave" : "Save item"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Presentation of one DTO. Bookmark actions use shared state; an external link opens the original source.
function ArticleCard({ item, onOpen }: { item: ContentItem; onOpen: () => void }) {
  const { saved, save } = useDevPulse();
  return (
    <article className="article">
      <div className="article-meta">
        <span className="source-icon">
          {item.source === "GitHub" ? (
            <Github size={13} />
          ) : item.source === "Spring Blog" ? (
            <Coffee size={13} />
          ) : (
            item.source[0]
          )}
        </span>
        <span>{item.source}</span>
        <span>·</span>
        <span>
          {item.demo
            ? "Sample item"
            : item.publishedAt
              ? new Date(item.publishedAt).toLocaleDateString()
              : "Original source"}
        </span>
        <span
          className={`category ml-auto ${item.category === "Security" ? "security" : item.category === "GitHub Project" ? "github" : item.category === "Tutorial" ? "tutorial" : ""}`}
        >
          {item.category}
        </span>
      </div>
      <h3>
        <Button
          variant="link"
          className="p-0 h-auto text-foreground text-[length:inherit] font-[inherit] whitespace-normal text-left justify-start"
          onClick={onOpen}
        >
          {item.title}
        </Button>
      </h3>
      <p className="article-description" data-feed-description="true">
        {item.description}
      </p>
      {item.repository?.full_name && (
        <p className="page-subtitle mt-3">
          {item.repository.language} · {item.repository.stars?.toLocaleString()} stars ·{" "}
          {item.repository.forks?.toLocaleString()} forks
        </p>
      )}
      {item.release?.version && (
        <p className="page-subtitle mt-3">
          {item.release.technology} · {item.release.version}
        </p>
      )}
      <div className="article-footer">
        <div className="flex gap-1.5 flex-wrap">
          {item.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
        <div className="flex items-center shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="why hidden sm:inline-flex h-7 px-2"
            onClick={onOpen}
          >
            <Sparkles size={12} />
            Why this matters
          </Button>
          <IconButton
            icon={Bookmark}
            label={saved.includes(item.id) ? `Unsave ${item.title}` : `Save ${item.title}`}
            active={saved.includes(item.id)}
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
              <ArrowUpRight />
            </a>
          </Button>
        </div>
      </div>
    </article>
  );
}
// Backdrop closes the dialog; stopPropagation prevents clicks inside the dialog from closing it.
function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-semibold leading-relaxed">{title}</h2>
          <IconButton icon={X} label="Close dialog" onClick={onClose} />
        </div>
        {children}
      </section>
    </div>
  );
}
// Preference editor used on its page and in the customization modal; provider decides memory vs persistence.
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
      <div className="search-box border border-border rounded-md p-3 mb-6">
        <Search size={16} />
        <input
          aria-label="Find technologies"
          placeholder="Find a technology…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="text-xs text-muted-foreground mb-5">
        {topics.length} technologies selected ·{" "}
        {state.live ? "Saved to your account" : "Session only"}
      </p>
      {Object.entries(technologyCategories).map(([category, values]) => {
        const matches = values.filter((value) => value.toLowerCase().includes(query.toLowerCase()));
        return matches.length > 0 ? (
          <div key={category} className="mb-6">
            <h3 className="text-xs font-semibold mb-3">{category}</h3>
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
      <label className="text-xs block mt-6">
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
          <option value="strict">Strict — selected technologies only</option>
          <option value="related">Related — include connected technologies</option>
          <option value="explore">Explore — include new technologies</option>
        </select>
      </label>
      <div className="mt-5">
        <h3 className="text-xs font-semibold mb-3">High priority</h3>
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
              {topic}
            </label>
          ))}
        </div>
      </div>
      <label className="text-xs block mt-6">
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
      <label className="text-xs">Custom keyword</label>
      <div className="flex gap-2 items-center">
        <input
          aria-label="Custom keyword"
          className="field"
          placeholder="e.g. observability"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Button
          variant="outline"
          className="mt-2"
          aria-label="Add custom keyword"
          disabled={!keyword.trim()}
          onClick={() => {
            if (keyword.trim() && !state.preferences.keywords.includes(keyword.trim()))
              state.updatePreferences({
                ...state.preferences,
                keywords: [...state.preferences.keywords, keyword.trim()],
              });
            setKeyword("");
          }}
        >
          <Plus />
        </Button>
      </div>
      {state.preferences.keywords.map((topic) => (
        <span className="tag mt-3 mr-2" key={topic}>
          {topic}
          <Button
            variant="ghost"
            size="icon"
            className="size-5 ml-2"
            aria-label={`Remove ${topic}`}
            onClick={() =>
              state.updatePreferences({
                ...state.preferences,
                keywords: state.preferences.keywords.filter((value) => value !== topic),
              })
            }
          >
            <X />
          </Button>
        </span>
      ))}
    </section>
  );
}
// Settings reflects discovery/account state. Email digest delivery is not implemented by this panel.
function SettingsPanel() {
  const state = useDevPulse();
  const { strict, setStrict } = state;
  return (
    <div className="max-w-2xl">
      <section className="py-5 border-b border-border">
        <h2 className="font-semibold">Content discovery</h2>
        <label className="flex gap-3 mt-5 text-sm">
          <input
            type="checkbox"
            checked={strict}
            onChange={(event) => setStrict(event.target.checked)}
          />
          Strict matching — only technologies I follow
        </label>
      </section>
      <section className="py-7 border-b border-border">
        <h2 className="font-semibold">Account & connection</h2>
        <p className="page-subtitle mt-3">
          {state.live
            ? `Signed in as ${state.account?.email}. Your preferences and bookmarks are saved to your account.`
            : "No Spring Boot API is connected. Registration, sign-in, roles, and persistent preferences are not available yet."}
        </p>
        <p className="page-subtitle mt-3">
          {state.live
            ? "Session expires after one hour. Sign in again to continue."
            : "Your current preview selections stay in this session and reset when the page is reloaded."}
        </p>
        {state.live && (
          <Button variant="outline" className="mt-5" onClick={() => void state.logout()}>
            Sign out
          </Button>
        )}
      </section>
      <section className="py-7">
        <h2 className="font-semibold">Email digest</h2>
        <p className="page-subtitle mt-3">Not configured. No emails will be sent.</p>
      </section>
    </div>
  );
}
