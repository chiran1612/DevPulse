/**
 * Builds codebase-explorer/data/for-you.map.json and .js directly from:
 *   1. Captured screenshot bounds (codebase-explorer/assets/for-you-bounds.json)
 *   2. Actual DevPulse source files (frontend TSX/TS + backend Java + Flyway SQL)
 *
 * Fails loudly if any referenced file, line range, or verification anchor is missing.
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXPLORER_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(EXPLORER_ROOT, "..");
const BOUNDS_PATH = path.join(EXPLORER_ROOT, "assets", "for-you-bounds.json");
const DATA_DIR = path.join(EXPLORER_ROOT, "data");
const OUT_JSON = path.join(DATA_DIR, "for-you.map.json");
const OUT_JS = path.join(DATA_DIR, "for-you.map.js");

const bounds = JSON.parse(fs.readFileSync(BOUNDS_PATH, "utf8"));
const vw = bounds.viewport.width;
const vh = bounds.viewport.height;

// Read repo revision cleanly (never fails hard if git is unavailable)
let gitRevision = "unknown";
let gitBranch = "unknown";
try {
  gitRevision = execSync("git rev-parse --short HEAD", { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  gitBranch = execSync("git rev-parse --abbrev-ref HEAD", {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
} catch {
  // leave unknown
}

// Cache file lines so every snippet is extracted verbatim and validated.
const fileCache = new Map();
function readLines(relPath) {
  if (!fileCache.has(relPath)) {
    const abs = path.join(REPO_ROOT, relPath);
    if (!fs.existsSync(abs)) {
      throw new Error(`Missing source file: ${relPath}`);
    }
    const content = fs.readFileSync(abs, "utf8");
    fileCache.set(relPath, content.split(/\r?\n/));
  }
  return fileCache.get(relPath);
}

/**
 * Validate a file + line range + optional anchor substring and return a snippet object.
 * Strips nothing — preserves exact repository line numbers and text, optionally omitting
 * inline noise comments ONLY in compact display? No: preserve verbatim text so evidence
 * matches the actual file line-for-line.
 */
function evidence(relPath, startLine, endLine, anchor, options = {}) {
  const lines = readLines(relPath);
  if (startLine < 1 || endLine > lines.length || startLine > endLine) {
    throw new Error(
      `Invalid line range ${relPath}:${startLine}-${endLine} (file has ${lines.length} lines)`,
    );
  }
  const slice = lines.slice(startLine - 1, endLine);
  const text = slice.join("\n");
  if (anchor && !text.includes(anchor)) {
    throw new Error(`Anchor "${anchor}" not found in ${relPath}:${startLine}-${endLine}`);
  }
  const maxLines = options.maxLines ?? 28;
  let snippetLines = slice.map((content, idx) => ({ line: startLine + idx, text: content }));
  let truncated = false;
  if (snippetLines.length > maxLines) {
    snippetLines = snippetLines.slice(0, maxLines);
    truncated = true;
  }
  // Compute common leading indentation to display cleanly without altering line numbers
  const nonEmpty = snippetLines.filter((l) => l.text.trim().length > 0);
  const minIndent = nonEmpty.length
    ? Math.min(...nonEmpty.map((l) => l.text.match(/^\s*/)?.[0].length ?? 0))
    : 0;
  const snippet =
    snippetLines
      .map((l) => `${String(l.line).padStart(4, " ")} | ${l.text.slice(minIndent)}`)
      .join("\n") +
    (truncated
      ? `\n ... | (truncated at ${maxLines} lines; see ${relPath}:${startLine}-${endLine})`
      : "");

  return {
    path: relPath.replace(/\\/g, "/"),
    absPath: path.join(REPO_ROOT, relPath).replace(/\\/g, "/"),
    startLine,
    endLine,
    ref: `${relPath.replace(/\\/g, "/")}:${startLine}-${endLine}`,
    snippet,
  };
}

function rectFor(key, pad = { l: 0, t: 0, r: 0, b: 0 }) {
  const r = bounds.regions[key];
  if (!r) throw new Error(`Missing region key in bounds JSON: ${key}`);
  const x1 = Math.max(0, r.x - pad.l);
  const y1 = Math.max(0, r.y - pad.t);
  const x2 = Math.min(vw, r.x + r.width + pad.r);
  const y2 = Math.min(vh, r.y + r.height + pad.b);
  return {
    x: Number(x1.toFixed(2)),
    y: Number(y1.toFixed(2)),
    w: Number((x2 - x1).toFixed(2)),
    h: Number((y2 - y1).toFixed(2)),
    xPct: Number(((x1 / vw) * 100).toFixed(4)),
    yPct: Number(((y1 / vh) * 100).toFixed(4)),
    wPct: Number((((x2 - x1) / vw) * 100).toFixed(4)),
    hPct: Number((((y2 - y1) / vh) * 100).toFixed(4)),
    clampedBottom: r.y + r.height > vh,
  };
}

// ---------------------------------------------------------------------------
// Level 1 callouts (9 crisp regions around all 4 margin lanes; zero overlaps)
// ---------------------------------------------------------------------------
const callouts = [
  {
    id: "search-box",
    lane: "top",
    laneOrder: 0,
    anchor: { side: "top", x: 496, y: 21 },
    rect: rectFor("search-box", { l: 10, t: 6, r: 10, b: 6 }),
    label: "Search Input",
    uiElement: "Search updates input (.search-box) · Route /",
    component: "Dashboard → <input>",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "634-662",
    role: "trigger", // orange
    verification: "runtime-verified",
    verificationNote:
      "DOM region and Preview-mode UI captured at 1440x980 @2x. End-to-end sample filtering is static+runtime verified; live Spring Boot search execution path is static-verified only (no live DB write/login executed).",
    summary:
      "Controlled search input bound to shared DevPulseProvider.search; drives local filterContent() in sample mode or GET /api/v1/feed?search=... in live mode.",
  },
  {
    id: "digest-cover",
    lane: "top",
    laneOrder: 1,
    anchor: {
      side: "top",
      x: 920,
      y: 246.59,
      routeGutterNote: "Vertical drop through empty header/page whitespace",
    },
    rect: rectFor("digest-cover"),
    label: "Weekly Digest Cover",
    uiElement: "Your stack. In focus. banner (.digest-cover) · Route /",
    component: "Dashboard → <div.digest-cover>",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "789-868",
    role: "component", // blue
    verification: "runtime-verified",
    verificationNote:
      "Captured on / in Preview mode; /digest navigation target confirmed in src/routes/digest.tsx.",
    summary:
      "Featured cover banner bundling digest-art.jpg and routing to /digest (Weekly Digest view) via TanStack Router <Link>.",
  },
  {
    id: "topbar-header",
    lane: "top",
    laneOrder: 2,
    anchor: { side: "top", x: 1145, y: 0 },
    rect: rectFor("topbar-header"),
    label: "Topbar Header",
    uiElement: '<header class="topbar"> (status · bell · settings) · Route /',
    component: "Dashboard → <header.topbar>",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "614-690",
    role: "component", // blue
    verification: "runtime-verified",
    verificationNote:
      "Captured on /. Note discrepancy vs docs/CODE_FLOW.md: Topbar has no account menu—only mobile toggle, Search box, status label, Notifications bell, and Settings icon link.",
    summary:
      "Persistent top header containing mobile drawer toggle, Search Input, workspace mode indicator, Notifications modal trigger, and Settings link.",
  },
  {
    id: "sidebar-nav",
    lane: "left",
    laneOrder: 0,
    anchor: { side: "left", x: 16, y: 340 },
    rect: rectFor("sidebar-nav", { l: 4, t: 4, r: 4, b: 4 }),
    label: "Main Navigation",
    uiElement: '<nav aria-label="Main navigation"> (10 route links) · Route /',
    component: "Dashboard → routes.map(<Link>)",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "121-143, 496-537",
    role: "component", // blue
    verification: "runtime-verified",
    verificationNote: "Verified 10 rendered <Link> elements matching routes[] constant.",
    summary:
      "Renders 10 TanStack Router <Link> destinations (For You through AI Chat); shows live saved count badge from DevPulseProvider.saved.",
  },
  {
    id: "sidebar-following",
    lane: "left",
    laneOrder: 1,
    anchor: { side: "left", x: 16, y: 708 },
    rect: rectFor("sidebar-following", { l: 4, t: 4, r: 4, b: 4 }),
    label: "Following Filters",
    uiElement: "Following section (+ · top 5 topic buttons · Manage) · Route /",
    component: "Dashboard → topics.slice(0,5)",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "539-573",
    role: "dependency", // purple
    verification: "runtime-verified",
    verificationNote: "Shows 5 starter topics from DevPulseProvider initial state in sample mode.",
    summary:
      "Quick-filter buttons toggle state.setSearch(topic); + icon opens Topics Modal; Manage link navigates to /technologies.",
  },
  {
    id: "customize-btn",
    lane: "right",
    laneOrder: 0,
    anchor: { side: "right", x: 1414, y: 134 },
    rect: rectFor("customize-btn", { l: 6, t: 5, r: 6, b: 5 }),
    label: "Customize Feed Action",
    uiElement: "Customize feed <Button> · Route /",
    component: 'Dashboard → setModal("topics")',
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "742-749, 1388-1406",
    role: "trigger", // orange
    verification: "runtime-verified",
    verificationNote:
      "No 'Send' action exists on /; Customize feed is the primary workspace action button.",
    summary:
      "Opens the Topics Modal hosting TechnologyPanel (compact), which mutates DevPulseProvider preferences (in-memory or PUT /api/v1/preferences).",
  },
  {
    id: "right-rail",
    lane: "right",
    laneOrder: 1,
    anchor: { side: "right", x: 1408, y: 610 },
    rect: rectFor("right-rail", { l: 2, t: 2, r: 2, b: 4 }),
    label: "Right Rail Panel",
    uiElement: '<aside class="right-rail"> (Attention · Watchlist · History) · Route /',
    component: "Dashboard → <aside.right-rail>",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "1140-1384",
    role: "component", // blue
    verification: "runtime-verified",
    verificationNote:
      "Region extends below 980px viewport (full height 1368px); bottom edge is clamped to visible screenshot frame. In live mode, Attention & History read only current page liveItems.",
    summary:
      "Displays important matching items, up to 5 watchlist topics with quick-filter arrows, and last 3 viewed items linking into open(item) or /history.",
  },
  {
    id: "feed-toolbar",
    lane: "bottom",
    laneOrder: 0,
    anchor: { side: "left", x: 256, y: 535, gutterX: 238 },
    rect: rectFor("feed-toolbar", { l: 2, t: 2, r: 2, b: 2 }),
    label: "Filter Tabs & Sort",
    uiElement: "Category chips · Sort <select> · Filter icon (.feed-toolbar) · Route /",
    component: "Dashboard → <div.feed-toolbar>",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "924-995",
    role: "dependency", // purple
    verification: "runtime-verified",
    verificationNote:
      "Sort <select> only exposes Relevant and Important on /; Latest is selected only by the /latest route.",
    summary:
      "Controls local category, sort, and Filter modal state (source, importance, strict, since); feeds both sample filterContent() and live query builder.",
  },
  {
    id: "article-card",
    lane: "bottom",
    laneOrder: 1,
    anchor: { side: "right", x: 1096, y: 670, gutterX: 1109 },
    rect: rectFor("article-card", { l: 2, t: 2, r: 2, b: 2 }),
    label: "Article Feed Card",
    uiElement: 'First <article class="article"> in feed list (5 rendered) · Route /',
    component: "ArticleCard (local component)",
    sourcePath: "src/components/devpulse-dashboard.tsx",
    lines: "1625-1806",
    role: "response", // green
    verification: "runtime-verified",
    verificationNote:
      "Equivalent of the screen's primary data list/table region. Renders ContentItem DTOs; 5 sample cards match initial topics.",
    summary:
      "Renders one ContentItem DTO with source metadata, category badge, title trigger, tags, Why this matters button, Bookmark toggle, and external source link.",
  },
];

// Structural & data-flow dependency edges shown between Level 1 callout boxes in outer margin whitespace
const level1Edges = [
  {
    id: "edge-topbar-search",
    from: "topbar-header",
    to: "search-box",
    label: "renders",
    kind: "structural",
    route: "top-outer",
    verification: "static-verified",
    evidenceRef: "src/components/devpulse-dashboard.tsx:614-662",
  },
  {
    id: "edge-following-search",
    from: "sidebar-following",
    to: "search-box",
    label: "sets search",
    kind: "data",
    route: "top-left-outer",
    verification: "static-verified",
    evidenceRef: "src/components/devpulse-dashboard.tsx:555",
  },
  {
    id: "edge-customize-rail",
    from: "customize-btn",
    to: "right-rail",
    label: "updates topics",
    kind: "data",
    route: "right-lane",
    verification: "static-verified",
    evidenceRef: "src/components/devpulse-dashboard.tsx:742,1234",
  },
  {
    id: "edge-toolbar-card",
    from: "feed-toolbar",
    to: "article-card",
    label: "filters",
    kind: "data",
    route: "bottom-lane",
    verification: "static-verified",
    evidenceRef: "src/components/devpulse-dashboard.tsx:258-281,1000",
  },
  {
    id: "edge-rail-card",
    from: "right-rail",
    to: "article-card",
    label: "shares open()",
    kind: "structural",
    route: "bottom-right-outer",
    verification: "static-verified",
    evidenceRef: "src/components/devpulse-dashboard.tsx:1002,1181,1327",
  },
];

// ---------------------------------------------------------------------------
// Shared reusable evidence snippets (extracted verbatim & anchor-checked)
// ---------------------------------------------------------------------------
const EV = {
  rootShell: evidence("src/routes/__root.tsx", 247, 266, "DevPulseProvider"),
  indexRoute: evidence("src/routes/index.tsx", 47, 53, "<Dashboard />"),
  ctxProvider: evidence("src/components/devpulse-context.tsx", 73, 100, "setSearch"),
  ctxHook: evidence("src/components/devpulse-context.tsx", 364, 372, "useDevPulse"),
  ctxSave: evidence("src/components/devpulse-context.tsx", 212, 236, "springApi"),
  ctxViewed: evidence("src/components/devpulse-context.tsx", 239, 254, "springApi"),
  ctxUpdatePref: evidence("src/components/devpulse-context.tsx", 175, 209, "putPreferences"),
  dashRoutes: evidence("src/components/devpulse-dashboard.tsx", 121, 143, "Ask the Code Flow"),
  dashState: evidence("src/components/devpulse-dashboard.tsx", 209, 242, "useDevPulse"),
  dashSampleFilter: evidence("src/components/devpulse-dashboard.tsx", 258, 281, "filterContent"),
  dashPageReset: evidence("src/components/devpulse-dashboard.tsx", 285, 290, "setPage(0)"),
  dashLiveEffect: evidence("src/components/devpulse-dashboard.tsx", 293, 336, "URLSearchParams", {
    maxLines: 32,
  }),
  dashLiveFetch: evidence("src/components/devpulse-dashboard.tsx", 347, 382, "api<FeedPage>"),
  dashOpen: evidence("src/components/devpulse-dashboard.tsx", 414, 444, "springApi"),
  dashSidebarNav: evidence(
    "src/components/devpulse-dashboard.tsx",
    495,
    537,
    'aria-label="Main navigation"',
    { maxLines: 30 },
  ),
  dashFollowing: evidence(
    "src/components/devpulse-dashboard.tsx",
    539,
    573,
    "state.topics.slice(0, 5)",
    { maxLines: 30 },
  ),
  dashTopbar: evidence(
    "src/components/devpulse-dashboard.tsx",
    614,
    690,
    'header className="topbar"',
    { maxLines: 30 },
  ),
  dashSearch: evidence(
    "src/components/devpulse-dashboard.tsx",
    634,
    662,
    'aria-label="Search updates"',
  ),
  dashCustomize: evidence("src/components/devpulse-dashboard.tsx", 741, 750, "Customize feed"),
  dashDigest: evidence("src/components/devpulse-dashboard.tsx", 789, 868, "digest-cover", {
    maxLines: 28,
  }),
  dashToolbar: evidence("src/components/devpulse-dashboard.tsx", 924, 995, "feed-toolbar", {
    maxLines: 32,
  }),
  dashFeedList: evidence("src/components/devpulse-dashboard.tsx", 996, 1007, "items.map((item) =>"),
  dashRightRail: evidence(
    "src/components/devpulse-dashboard.tsx",
    1140,
    1196,
    "Worth your attention",
    { maxLines: 26 },
  ),
  dashWatchlist: evidence(
    "src/components/devpulse-dashboard.tsx",
    1213,
    1264,
    "Your technology watchlist",
    { maxLines: 24 },
  ),
  dashHistory: evidence("src/components/devpulse-dashboard.tsx", 1286, 1340, "Recently viewed", {
    maxLines: 24,
  }),
  dashTopicsModal: evidence(
    "src/components/devpulse-dashboard.tsx",
    1388,
    1406,
    'modal === "topics"',
  ),
  dashFiltersModal: evidence(
    "src/components/devpulse-dashboard.tsx",
    1408,
    1435,
    'modal === "filters"',
  ),
  dashNotifModal: evidence(
    "src/components/devpulse-dashboard.tsx",
    1510,
    1525,
    'modal === "notifications"',
  ),
  dashArticleCard: evidence(
    "src/components/devpulse-dashboard.tsx",
    1625,
    1690,
    "function ArticleCard",
    { maxLines: 24 },
  ),
  dashArticleCardActions: evidence(
    "src/components/devpulse-dashboard.tsx",
    1742,
    1800,
    "Why this matters",
    { maxLines: 26 },
  ),
  dashModal: evidence("src/components/devpulse-dashboard.tsx", 1810, 1860, "function Modal", {
    maxLines: 26,
  }),
  dashTechPanel: evidence(
    "src/components/devpulse-dashboard.tsx",
    1865,
    1900,
    "function TechnologyPanel",
    { maxLines: 24 },
  ),
  filterContentFn: evidence("src/lib/devpulse.ts", 269, 313, "function filterContent", {
    maxLines: 32,
  }),
  toggleSavedFn: evidence("src/lib/devpulse.ts", 317, 320, "function toggleSaved"),
  sampleContent: evidence("src/lib/devpulse.ts", 48, 76, "spring-release"),
  springApiOrigin: evidence("src/lib/spring-api.ts", 6, 10, "VITE_API_BASE_URL"),
  springApiFn: evidence("src/lib/spring-api.ts", 32, 95, "fetch(`${apiOrigin}/api/v1${path}`", {
    maxLines: 34,
  }),
  springApiPage: evidence("src/lib/spring-api.ts", 108, 118, "interface FeedPage"),
  springApiHelpers: evidence("src/lib/spring-api.ts", 133, 159, "export const springApi"),
  secConfig: evidence(
    "backend/src/main/java/com/devpulse/SecurityConfig.java",
    125,
    162,
    "addFilterBefore(new JwtFilter",
    { maxLines: 28 },
  ),
  jwtFilter: evidence(
    "backend/src/main/java/com/devpulse/JwtFilter.java",
    40,
    88,
    "devpulse_session",
    { maxLines: 30 },
  ),
  jwtValidate: evidence(
    "backend/src/main/java/com/devpulse/JwtService.java",
    92,
    122,
    "auth_sessions",
  ),
  contentCtrlFeed: evidence(
    "backend/src/main/java/com/devpulse/ContentController.java",
    36,
    119,
    "return service.feed(",
    { maxLines: 34 },
  ),
  contentCtrlNotif: evidence(
    "backend/src/main/java/com/devpulse/ContentController.java",
    177,
    184,
    "List.of()",
  ),
  contentSvcFeedSql: evidence(
    "backend/src/main/java/com/devpulse/ContentService.java",
    128,
    220,
    "if (search != null)",
    { maxLines: 36 },
  ),
  contentSvcFeedPost: evidence(
    "backend/src/main/java/com/devpulse/ContentService.java",
    215,
    267,
    "scored.subList(",
    { maxLines: 34 },
  ),
  contentSvcMap: evidence(
    "backend/src/main/java/com/devpulse/ContentService.java",
    271,
    353,
    "github_repositories",
    { maxLines: 30 },
  ),
  prefSvcGet: evidence(
    "backend/src/main/java/com/devpulse/PreferenceService.java",
    52,
    90,
    "user_technology_preferences",
    { maxLines: 26 },
  ),
  prefSvcRelated: evidence(
    "backend/src/main/java/com/devpulse/PreferenceService.java",
    161,
    182,
    "related_technologies",
  ),
  relSvcScore: evidence(
    "backend/src/main/java/com/devpulse/RelevanceService.java",
    22,
    77,
    "matched * 50",
    { maxLines: 32 },
  ),
  sqlSchema: evidence(
    "backend/src/main/resources/db/migration/V1__foundation.sql",
    10,
    24,
    "CREATE TABLE content_items",
  ),
  buttonUi: evidence("src/components/ui/button.tsx", 39, 49, "React.forwardRef"),
  articleAnalysis: evidence("src/components/article-analysis.tsx", 9, 32, "analyseArticle"),
  digestRoute: evidence("src/routes/digest.tsx", 1, 44, "Weekly Digest", { maxLines: 20 }),
  techRoute: evidence("src/routes/technologies.tsx", 1, 44, "My Technologies", { maxLines: 20 }),
};

// ---------------------------------------------------------------------------
// Level 2 detailed flows for EVERY selectable callout (Search = full end-to-end)
// ---------------------------------------------------------------------------
const flows = {
  "search-box": {
    title: "Search Input — End-to-End Request & Update Flow",
    subtitle:
      "Complete trace from keystroke on / through sample filtering (runtime-verified) and live Spring Boot API + PostgreSQL ranking (static-verified).",
    structure: {
      parent: {
        name: "Topbar (<header.topbar>)",
        ref: "src/components/devpulse-dashboard.tsx:614-690",
        role: "component",
      },
      current: {
        name: "Search Input (.search-box)",
        ref: "src/components/devpulse-dashboard.tsx:634-662",
        role: "trigger",
      },
      children: [
        {
          name: "<Search /> icon",
          ref: "lucide-react",
          note: "decorative icon",
          role: "dependency",
        },
        {
          name: '<input aria-label="Search updates">',
          ref: "devpulse-dashboard.tsx:638-647",
          note: "value={state.search}",
          role: "trigger",
        },
        {
          name: "IconButton (Clear search)",
          ref: "devpulse-dashboard.tsx:652",
          note: "shown when state.search truthy",
          role: "trigger",
        },
        {
          name: "<span>SEARCH</span> keycap",
          ref: "devpulse-dashboard.tsx:656",
          note: "shown when input empty",
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "useDevPulse()",
          ref: "src/components/devpulse-context.tsx:364-372",
          edge: "reads search / calls setSearch",
          role: "dependency",
        },
        {
          name: "DevPulseProvider",
          ref: "src/components/devpulse-context.tsx:73-91",
          edge: "owns [search, setSearch] state",
          role: "dependency",
        },
        {
          name: "filterContent()",
          ref: "src/lib/devpulse.ts:269-313",
          edge: "sample mode only",
          role: "dependency",
        },
        {
          name: "api<FeedPage>()",
          ref: "src/lib/spring-api.ts:32-95",
          edge: "live mode HTTP client",
          role: "api",
        },
      ],
      propsAndState: [
        "value ← state.search (shared across leaf routes)",
        "onChange → state.setSearch(event.target.value)",
        'Clear click → state.setSearch("")',
        "Sidebar Following & Watchlist also call state.setSearch(topic)",
      ],
    },
    execution: {
      lanes: ["primary", "sample-branch", "error-branch"],
      steps: [
        {
          id: "s-ui",
          title: "UI Element: Search updates",
          subtitle: "<input> inside <header.topbar> · Route /",
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user types",
          evidence: EV.dashSearch,
          details: [
            "UI region: .search-box inside header.topbar (captured at x=256, y=27).",
            "Value is controlled by DevPulseProvider.search; no submit button or debounce timer exists.",
            "Clicking Clear search (IconButton X) or a Following/Watchlist topic also writes state.search.",
          ],
        },
        {
          id: "s-handler",
          title: "Event Handler: onChange",
          subtitle: "state.setSearch(event.target.value)",
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "updates state",
          evidence: EV.ctxProvider,
          details: [
            "Inline handler on devpulse-dashboard.tsx:645 immediately calls state.setSearch(event.target.value).",
            "No input trimming or debounce happens here—every keystroke triggers a React state update in DevPulseProvider (mounted in __root.tsx).",
          ],
        },
        {
          id: "s-reset-page",
          title: "Effect: Reset Pagination",
          subtitle: "useEffect → setPage(0)",
          role: "dependency",
          verification: "static-verified",
          edgeLabel: "re-runs effect",
          evidence: EV.dashPageReset,
          details: [
            "Whenever view, state.search, category, source, importance, or sort changes, Dashboard resets page to 0 so searches never strand users on an empty later page.",
            "Note: `since` is omitted from this page-reset dep array (devpulse-dashboard.tsx:288) even though it IS included in the fetch effect deps at line 410.",
          ],
        },
        {
          id: "s-branch",
          title: "Mode Branch: state.live && state.account",
          subtitle: "Dashboard render vs live fetch useEffect",
          role: "dependency",
          verification: "static-verified",
          edgeLabel: "if sample mode / if live mode",
          evidence: EV.dashLiveEffect,
          branch: {
            kind: "sample",
            label: "Sample mode (!state.live): local filterContent()",
            node: {
              id: "s-sample-filter",
              title: "Local Filter: filterContent()",
              subtitle: "src/lib/devpulse.ts:269-313",
              role: "dependency",
              verification: "runtime-verified",
              evidence: EV.filterContentFn,
              details: [
                "Splits options.search on whitespace (lowercase, AND across words).",
                "Matches title + description + tags + source on built-in sampleContent (6 items).",
                "Zero network requests; returns directly into items[] for ArticleCard rendering.",
              ],
            },
          },
          details: [
            "Mode is chosen once on hydration in devpulse-context.tsx:157-166 based on apiOrigin (VITE_API_BASE_URL).",
            "Live mode clears sample starter topics, requires state.account, and NEVER falls back to sampleContent on failure.",
          ],
        },
        {
          id: "s-builder",
          title: "Request Builder: URLSearchParams",
          subtitle: "devpulse-dashboard.tsx:303-325",
          role: "dependency",
          verification: "static-verified",
          edgeLabel: "builds query string",
          evidence: EV.dashLiveEffect,
          details: [
            "Constructs query parameters from state.search, view, sort, page, size=20, and optional category, source, important, since.",
            "Selects endpoint path: /saved, /history, or /feed (Weekly Digest uses /digests/weekly without query string).",
          ],
          payloadTable: [
            {
              field: "search",
              source: "state.search (DevPulseProvider)",
              transform: "raw string (URLSearchParams encoded)",
              requestField: "query: ?search=spring+boot",
              example: '"spring boot"',
            },
            {
              field: "sort",
              source: "view, local sort state",
              transform: "Latest→latest · Important→important · else relevant",
              requestField: "query: &sort=relevant",
              example: '"relevant"',
            },
            {
              field: "page",
              source: "local page state",
              transform: "String(page) (0-indexed)",
              requestField: "query: &page=0",
              example: '"0"',
            },
            {
              field: "size",
              source: "literal constant",
              transform: 'fixed string "20"',
              requestField: "query: &size=20",
              example: '"20"',
            },
            {
              field: "category",
              source: "viewCategory[view] || category",
              transform: 'included only if !== "All"',
              requestField: "query: &category=Release",
              example: "omitted on All",
            },
            {
              field: "source",
              source: "local source state",
              transform: 'included only if !== "All"',
              requestField: "query: &source=Spring+Blog",
              example: "omitted on All",
            },
            {
              field: "important",
              source: "local importance boolean",
              transform: 'included only if true → "true"',
              requestField: "query: &important=true",
              example: "omitted when false",
            },
            {
              field: "since",
              source: "local since date string",
              transform: "new Date(since + 'T00:00:00Z').toISOString()",
              requestField: "query: &since=2026-12-01T00:00:00.000Z",
              example: "omitted when empty",
            },
          ],
        },
        {
          id: "s-api",
          title: "API Invocation: api<FeedPage>()",
          subtitle: "GET {apiOrigin}/api/v1/feed?search=…&sort=relevant&page=0&size=20",
          role: "api",
          verification: "static-verified",
          edgeLabel: "HTTPS + HttpOnly cookie",
          evidence: EV.springApiFn,
          details: [
            'GET skips the /api/v1/auth/csrf fetch (only method !== "GET" requests a fresh CSRF token).',
            'Sends credentials: "include" so the browser attaches HttpOnly cookie devpulse_session without JS reading it.',
            "Sends Content-Type: application/json (and X-XSRF-TOKEN only if a cached module-level csrf token exists).",
            "No AbortController is passed: Dashboard relies on a boolean `active` cleanup flag to ignore stale responses.",
          ],
        },
        {
          id: "s-security",
          title: "Security Chain: SecurityConfig + JwtFilter",
          subtitle: "CORS → JwtFilter → authorizeHttpRequests",
          role: "api",
          verification: "static-verified",
          edgeLabel: "sets UUID principal",
          evidence: EV.jwtFilter,
          details: [
            "SecurityConfig.java:125-159 requires an authenticated session for /api/v1/feed (401 JSON if missing/invalid).",
            'JwtFilter reads devpulse_session cookie, validates HMAC signature + issuer="devpulse" + auth_sessions row (expires_at > now()) via JwtService.validate().',
            "Loads fresh roles from user_roles and stores UUID principal in SecurityContextHolder.",
          ],
        },
        {
          id: "s-controller",
          title: "Controller: ContentController.feed()",
          subtitle: "GET /api/v1/feed · ContentController.java:36-119",
          role: "api",
          verification: "static-verified",
          edgeLabel: "delegates to service",
          evidence: EV.contentCtrlFeed,
          details: [
            "Shared handler maps /feed, /search, /saved, /history, /github/repositories, /releases, and /security.",
            "Extracts UUID principal from Authentication, binds @RequestParam values, derives category override from URI suffix when applicable.",
            "Note: Dashboard calls /feed?search=..., NOT /search (both invoke the exact same ContentService.feed method).",
          ],
        },
        {
          id: "s-service",
          title: "Service: ContentService.feed()",
          subtitle: "PreferenceService + SQL filters + RelevanceService",
          role: "dependency",
          verification: "static-verified",
          edgeLabel: "queries PostgreSQL",
          evidence: EV.contentSvcFeedSql,
          details: [
            "Validates page >= 0, 1 <= size <= 100, sort in {relevant, latest, important}.",
            "Loads viewer preferences via PreferenceService.get(user) and one-hop links via PreferenceService.related(p.technologies()).",
            "Splits search on \\s+, escapes \\, %, _, and appends parameterized ILIKE checks across title, description, source name, and content_technology_tags/technologies.",
            "Bounds candidate window to ORDER BY c.published_at DESC LIMIT 1000 before Java scoring.",
          ],
        },
        {
          id: "s-db",
          title: "Database: PostgreSQL (parameterized JDBC)",
          subtitle: "V1__foundation.sql · JdbcTemplate.queryForList",
          role: "api",
          verification: "static-verified",
          edgeLabel: "rows → Java scoring",
          evidence: EV.sqlSchema,
          details: [
            "Primary search tables: content_items, content_sources, content_technology_tags, technologies.",
            "Preference tables: user_settings, user_technology_preferences, user_keywords, related_technologies.",
            "Per-candidate enrichment in ContentService.map(): content_technology_tags, github_repositories, technology_releases (N+1 queries per candidate row).",
            "Session check in JwtService: auth_sessions, user_roles.",
          ],
        },
        {
          id: "s-score",
          title: "Ranking & Slice: RelevanceService.score()",
          subtitle: "Score → exclude (-1) → sort → subList(page)",
          role: "dependency",
          verification: "static-verified",
          edgeLabel: "returns Page DTO",
          evidence: EV.relSvcScore,
          details: [
            "Strict mode excludes items (-1) with zero direct tag match and zero keyword match; Related adds one-hop topics; Explore allows all.",
            "Weights: +50/direct tag, +30/priority tag, +25/keyword hit, +10/related tag, +15/important, +max(0, 20 − daysOld).",
            "Builds Item DTOs (with demo=false, relevance, deterministic why string) and slices Page(items, page, size, scored.size()).",
          ],
        },
        {
          id: "s-response",
          title: "Response & Error Handling",
          subtitle: "FeedPage JSON → setLiveItems / setTotal (or setLiveError)",
          role: "response",
          verification: "static-verified",
          edgeLabel: "updates Dashboard state",
          evidence: EV.dashLiveFetch,
          branch: {
            kind: "error",
            label: "On rejection (network / 401 / 4xx / 5xx)",
            node: {
              id: "s-error-path",
              title: "Error Path: ApiFailure",
              subtitle: "setLiveItems([]) · setLiveError(message)",
              role: "api",
              verification: "static-verified",
              evidence: EV.dashLiveFetch,
              details: [
                "api() throws ApiFailure with HTTP status and JSON message (403 also clears cached csrf token).",
                'Dashboard catch block clears liveItems (never substitutes sampleContent) and renders <p role="alert">.',
                "finally block sets fetching=false if effect is still active.",
              ],
            },
          },
          details: [
            "api() parses JSON text as FeedPage { items, page, size, total } (returns undefined on 204 or empty body).",
            "If `active` is still true: setLiveItems(data.items) and setTotal(data.total).",
          ],
        },
        {
          id: "s-ui-return",
          title: "UI Destination: Feed List Re-render",
          subtitle: "ArticleCard list + count label + pagination",
          role: "response",
          verification: "runtime-verified",
          isReturn: true,
          returnToCallout: "article-card",
          edgeLabel: "re-renders UI region",
          evidence: EV.dashFeedList,
          details: [
            'items[] drives <span className="count-label">{items.length}</span> and items.map(item => <ArticleCard key={item.id} />).',
            "Empty array renders .empty-state with Clear filters button.",
            "In live mode, right-rail Worth your attention & Recently viewed also update because both filter `liveItems`.",
          ],
        },
      ],
    },
  },

  "topbar-header": {
    title: "Topbar Header — Structure & Control Flow",
    subtitle:
      "Persistent header housing mobile nav toggle, Search Input, workspace mode indicator, Notifications modal trigger, and Settings link.",
    structure: {
      parent: {
        name: "Dashboard (<div.min-w-0>)",
        ref: "src/components/devpulse-dashboard.tsx:612",
        role: "component",
      },
      current: {
        name: "Topbar (<header.topbar>)",
        ref: "src/components/devpulse-dashboard.tsx:614-690",
        role: "component",
      },
      children: [
        {
          name: "Button (mobile menu)",
          ref: "devpulse-dashboard.tsx:616-632",
          note: "toggles mobile sidebar <=700px",
          role: "trigger",
        },
        {
          name: "Search Input (.search-box)",
          ref: "devpulse-dashboard.tsx:634-662",
          note: "select in Level 1 for full flow",
          role: "trigger",
        },
        {
          name: "Status indicator",
          ref: "devpulse-dashboard.tsx:666-672",
          note: "Live vs Preview workspace",
          role: "component",
        },
        {
          name: "IconButton (Notifications)",
          ref: "devpulse-dashboard.tsx:676-681",
          note: "opens empty preview modal",
          role: "trigger",
        },
        {
          name: "Link (/settings)",
          ref: "devpulse-dashboard.tsx:683-686",
          note: "navigates to Settings route",
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "useDevPulse()",
          ref: "src/components/devpulse-context.tsx:364-372",
          edge: "reads state.live, state.search",
          role: "dependency",
        },
        {
          name: "Button",
          ref: "src/components/ui/button.tsx:39-49",
          edge: "shared UI primitive",
          role: "dependency",
        },
        {
          name: "Modal (Notifications)",
          ref: "devpulse-dashboard.tsx:1510-1525",
          edge: 'rendered when modal==="notifications"',
          role: "component",
        },
      ],
      propsAndState: [
        'Local state: mobile boolean, modal state ("notifications")',
        "Shared state: state.live, state.search, state.setSearch",
        "Doc discrepancy: docs/CODE_FLOW.md mentions an 'account menu' in Topbar, which does not exist in code.",
      ],
    },
    execution: {
      steps: [
        {
          id: "tb-render",
          title: "UI Element: Topbar",
          subtitle: '<header className="topbar">',
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user clicks Bell",
          evidence: EV.dashTopbar,
          details: [
            "Renders mobile menu button, search box, mode indicator dot, bell button, and settings link.",
          ],
        },
        {
          id: "tb-notif-click",
          title: "Event Handler: Bell IconButton",
          subtitle: 'onClick={() => setModal("notifications")}',
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "updates local modal",
          evidence: EV.dashNotifModal,
          details: ['Sets local modal state to "notifications"; makes zero HTTP requests.'],
        },
        {
          id: "tb-backend-gap",
          title: "Unresolved: Live Notifications Endpoint",
          subtitle: "GET /api/v1/notifications returns List.of()",
          role: "api",
          verification: "unresolved",
          edgeLabel: "not wired to UI",
          evidence: EV.contentCtrlNotif,
          details: [
            "ContentController.java:177-184 defines GET /api/v1/notifications returning an empty immutable list.",
            "No frontend call to /notifications exists anywhere in src/ (missing integration / placeholder endpoint).",
          ],
        },
        {
          id: "tb-return",
          title: "UI Destination: Notifications Modal",
          subtitle: 'Static text: "There are no live notifications in this preview."',
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "topbar-header",
          details: ["Modal displays static empty state regardless of live or preview mode."],
        },
      ],
    },
  },

  "sidebar-nav": {
    title: "Main Navigation — Route Switching & Context Retention",
    subtitle:
      "TanStack Router <Link> navigation that swaps only <Outlet /> while keeping DevPulseProvider mounted.",
    structure: {
      parent: {
        name: "Sidebar (<aside.sidebar>)",
        ref: "src/components/devpulse-dashboard.tsx:484-610",
        role: "component",
      },
      current: {
        name: "Main Navigation (<nav>)",
        ref: "src/components/devpulse-dashboard.tsx:496-537",
        role: "component",
      },
      children: [
        {
          name: "10 <Link> route items",
          ref: "devpulse-dashboard.tsx:121-143",
          note: "/, /latest, /releases, /security, /github, /tutorials, /digest, /saved, /ask, /chat",
          role: "component",
        },
        {
          name: "Saved count badge",
          ref: "devpulse-dashboard.tsx:516-520",
          note: "state.saved.length > 0",
          role: "response",
        },
        {
          name: "For You active dot",
          ref: "devpulse-dashboard.tsx:522-529",
          note: "indicator span",
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "routes[] constant",
          ref: "devpulse-dashboard.tsx:121-143",
          edge: "static route config",
          role: "dependency",
        },
        {
          name: "DevPulseProvider",
          ref: "src/routes/__root.tsx:256-261",
          edge: "survives route swaps",
          role: "dependency",
        },
        {
          name: "Link (@tanstack/react-router)",
          ref: "devpulse-dashboard.tsx:5",
          edge: "client navigation",
          role: "dependency",
        },
      ],
      propsAndState: [
        "Active class determined by `view === title`",
        "onClick closes mobile drawer: setMobile(false)",
        "Saved counter reads shared state.saved.length",
      ],
    },
    execution: {
      steps: [
        {
          id: "sn-ui",
          title: "UI Element: Navigation Link",
          subtitle: "routes.map(<Link to={path}>)",
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user clicks route",
          evidence: EV.dashSidebarNav,
          details: [
            "10 links rendered in captured screenshot; /ask and /chat lead to separate AI pages outside Dashboard.",
          ],
        },
        {
          id: "sn-router",
          title: "Client Navigation: TanStack Router",
          subtitle: "Swaps <Outlet /> inside __root.tsx",
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "preserves provider",
          evidence: EV.rootShell,
          details: [
            "RootComponent stays mounted so DevPulseProvider keeps account, preferences, saved IDs, history IDs, and search.",
          ],
        },
        {
          id: "sn-leaf",
          title: "Leaf Route Re-mounts Dashboard",
          subtitle: 'e.g., index.tsx passes default view="For You"',
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "sidebar-nav",
          evidence: EV.indexRoute,
          details: [
            "Specialized routes pass view prop (e.g., Releases, Security, Saved); Dashboard resets page=0 and re-runs feed effect in live mode.",
          ],
        },
      ],
    },
  },

  "sidebar-following": {
    title: "Following Filters — Quick Topic Search",
    subtitle:
      "Toggles followed technologies as the shared search filter and opens topic management.",
    structure: {
      parent: {
        name: "Sidebar (<aside.sidebar>)",
        ref: "src/components/devpulse-dashboard.tsx:484-610",
        role: "component",
      },
      current: {
        name: "Following section",
        ref: "src/components/devpulse-dashboard.tsx:539-573",
        role: "dependency",
      },
      children: [
        {
          name: "IconButton (+ Add technologies)",
          ref: "devpulse-dashboard.tsx:542",
          note: 'setModal("topics")',
          role: "trigger",
        },
        {
          name: "Top 5 Topic <Button>s",
          ref: "devpulse-dashboard.tsx:546-564",
          note: "state.topics.slice(0, 5)",
          role: "trigger",
        },
        {
          name: "Link (/technologies)",
          ref: "devpulse-dashboard.tsx:566-572",
          note: "Manage technologies page",
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "useDevPulse()",
          ref: "src/components/devpulse-context.tsx:364-372",
          edge: "topics, search, setSearch",
          role: "dependency",
        },
        {
          name: "Button",
          ref: "src/components/ui/button.tsx:39-49",
          edge: "ghost variant",
          role: "dependency",
        },
      ],
      propsAndState: [
        "Displays first 5 entries of state.topics (starter: Java, Spring Boot, PostgreSQL, Docker, Generative AI)",
        'Toggle rule: state.search === topic ? "" : topic',
      ],
    },
    execution: {
      steps: [
        {
          id: "sf-ui",
          title: "UI Element: Following Topic Button",
          subtitle: "Java · Spring Boot · PostgreSQL · Docker · Generative AI",
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user clicks topic",
          evidence: EV.dashFollowing,
          details: ["Clicking an active topic clears search back to empty string."],
        },
        {
          id: "sf-handler",
          title: "Event Handler: setSearch toggle",
          subtitle: 'state.setSearch(state.search === topic ? "" : topic)',
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "triggers Search flow",
          evidence: EV.ctxProvider,
          details: [
            "Shares the exact same DevPulseProvider.search state as the Topbar Search Input.",
          ],
        },
        {
          id: "sf-return",
          title: "UI Destination: Search Input & Feed",
          subtitle: "Search box value reflects topic; feed filters",
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "search-box",
          evidence: EV.dashFeedList,
          details: [
            "Both the Search Input value and ArticleCard feed update together (select Search Input for the full backend query trace).",
          ],
        },
      ],
    },
  },

  "customize-btn": {
    title: "Customize Feed Action — Topics Modal & Preference Sync",
    subtitle:
      "Primary action button on /: opens TechnologyPanel inside Modal and updates shared/persisted preferences.",
    structure: {
      parent: {
        name: "Dashboard page header",
        ref: "src/components/devpulse-dashboard.tsx:695-750",
        role: "component",
      },
      current: {
        name: "Customize feed <Button>",
        ref: "src/components/devpulse-dashboard.tsx:742-749",
        role: "trigger",
      },
      children: [
        {
          name: 'Modal ("Make it your pulse")',
          ref: "devpulse-dashboard.tsx:1388-1406",
          note: 'renders when modal==="topics"',
          role: "component",
        },
        {
          name: "TechnologyPanel (compact)",
          ref: "devpulse-dashboard.tsx:1865-2060",
          note: "topics, priority, discovery, experience, keywords",
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "updatePreferences()",
          ref: "src/components/devpulse-context.tsx:175-209",
          edge: "optimistic + queued PUT",
          role: "api",
        },
        {
          name: "springApi.putPreferences",
          ref: "src/lib/spring-api.ts:137-139",
          edge: "PUT /api/v1/preferences",
          role: "api",
        },
        {
          name: "Button",
          ref: "src/components/ui/button.tsx:39-49",
          edge: "outline sm variant",
          role: "dependency",
        },
      ],
      propsAndState: [
        "Note: no 'Send' action exists on /; Customize feed is the main header action.",
        "Live mode queues sequential PUT requests via queue.current Promise chain to preserve checkbox order.",
      ],
    },
    execution: {
      steps: [
        {
          id: "cf-ui",
          title: "UI Element: Customize feed",
          subtitle: "Outline button top-right of workspace header",
          role: "trigger",
          verification: "runtime-verified",
          edgeLabel: "onClick",
          evidence: EV.dashCustomize,
          details: ['Calls setModal("topics") to open dialog; does not hit network on open.'],
        },
        {
          id: "cf-modal",
          title: "Dialog: Modal + TechnologyPanel",
          subtitle: 'role="dialog" aria-modal="true"',
          role: "component",
          verification: "static-verified",
          edgeLabel: "checkbox / select change",
          evidence: EV.dashTopicsModal,
          details: [
            "Allows searching technologyCategories, toggling followed/priority topics, discovery mode, experience, and custom keywords.",
          ],
        },
        {
          id: "cf-update",
          title: "State Mutation: updatePreferences()",
          subtitle: "Sample: memory-only · Live: queued PUT + CSRF",
          role: "api",
          verification: "static-verified",
          edgeLabel: "increments revision",
          evidence: EV.ctxUpdatePref,
          details: [
            "Live mode fetches fresh GET /api/v1/auth/csrf before PUT /api/v1/preferences with X-XSRF-TOKEN.",
            "On failure, shows state.error and calls reload() to restore server state (never falls back to samples).",
          ],
        },
        {
          id: "cf-return",
          title: "UI Destination: Watchlist, Following & Feed",
          subtitle: "state.topics + state.revision refresh all lists",
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "right-rail",
          evidence: EV.dashWatchlist,
          details: [
            "Following sidebar, Right Rail watchlist, and Dashboard live feed effect (depends on state.revision) all update.",
          ],
        },
      ],
    },
  },

  "digest-cover": {
    title: "Weekly Digest Cover — Banner & /digest Navigation",
    subtitle: "Editorial cover card shown on For You and Weekly Digest views.",
    structure: {
      parent: {
        name: "Dashboard (<section.min-w-0>)",
        ref: "src/components/devpulse-dashboard.tsx:785-870",
        role: "component",
      },
      current: {
        name: "Digest Cover (<div.digest-cover>)",
        ref: "src/components/devpulse-dashboard.tsx:789-868",
        role: "component",
      },
      children: [
        {
          name: "<img src={digestArt}>",
          ref: "devpulse-dashboard.tsx:793-801",
          note: "src/assets/digest-art.jpg (1152x576)",
          role: "dependency",
        },
        {
          name: "Explore sample digest <Link>",
          ref: "devpulse-dashboard.tsx:825-835",
          note: "routes to /digest on For You",
          role: "trigger",
        },
      ],
      dependencies: [
        {
          name: "digest-art.jpg",
          ref: "src/assets/digest-art.jpg",
          edge: "bundled static asset",
          role: "dependency",
        },
        {
          name: "src/routes/digest.tsx",
          ref: "src/routes/digest.tsx:1-44",
          edge: 'renders Dashboard view="Weekly Digest"',
          role: "component",
        },
      ],
      propsAndState: [
        "On For You: button links to /digest (no API call).",
        "On Weekly Digest: button toggles digestRead locally or sends POST /api/v1/digests/{id}/read in live mode.",
      ],
    },
    execution: {
      steps: [
        {
          id: "dc-ui",
          title: "UI Element: Digest Cover Banner",
          subtitle: '"Your stack. In focus." + CTA button',
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user clicks CTA",
          evidence: EV.dashDigest,
          details: ['Visible only when view === "For You" || view === "Weekly Digest".'],
        },
        {
          id: "dc-route",
          title: "Route Transition: /digest",
          subtitle: 'src/routes/digest.tsx → <Dashboard view="Weekly Digest" />',
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "renders digest mode",
          evidence: EV.digestRoute,
          details: [
            "In live mode, Dashboard switches fetch target from /feed to GET /api/v1/digests/weekly.",
          ],
        },
        {
          id: "dc-return",
          title: "UI Destination: Weekly Digest View",
          subtitle: "Same layout shell with Mark as read button",
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "digest-cover",
          details: [
            "Snapshot persists up to 30 weekly items keyed by UTC Monday in weekly_digests/digest_items.",
          ],
        },
      ],
    },
  },

  "feed-toolbar": {
    title: "Filter Tabs, Sort & Advanced Filters Modal",
    subtitle:
      "Local filter controls that reshape either sampleContent filtering or /api/v1/feed query params.",
    structure: {
      parent: {
        name: "Dashboard (<section.min-w-0>)",
        ref: "src/components/devpulse-dashboard.tsx:924-995",
        role: "component",
      },
      current: {
        name: "Feed Toolbar (<div.feed-toolbar>)",
        ref: "src/components/devpulse-dashboard.tsx:924-995",
        role: "dependency",
      },
      children: [
        {
          name: "5 Category Filter <Button>s",
          ref: "devpulse-dashboard.tsx:928-958",
          note: "All, Release, Security, Tutorial, GitHub Project",
          role: "trigger",
        },
        {
          name: "Sort <select>",
          ref: "devpulse-dashboard.tsx:966-982",
          note: "Relevant | Important",
          role: "trigger",
        },
        {
          name: "Filter updates <IconButton>",
          ref: "devpulse-dashboard.tsx:984-992",
          note: "opens Filters Modal",
          role: "trigger",
        },
      ],
      dependencies: [
        {
          name: "Modal (Filters)",
          ref: "devpulse-dashboard.tsx:1408-1508",
          edge: "source, important, strict, since",
          role: "component",
        },
        {
          name: "filterContent()",
          ref: "src/lib/devpulse.ts:269-313",
          edge: "sample mode filtering",
          role: "dependency",
        },
      ],
      propsAndState: [
        "Local state: category, sort, source, importance, since",
        "Shared state: state.strict (mapped to preferences.discovery)",
        "Note: `since` date input filters only in live mode; sample mode filterContent() ignores `since`.",
      ],
    },
    execution: {
      steps: [
        {
          id: "ft-ui",
          title: "UI Element: Category Tabs / Sort / Filter Icon",
          subtitle: "All updates · Releases · Security · Tutorials · Projects",
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user clicks tab or sort",
          evidence: EV.dashToolbar,
          details: ["Category and sort changes also trigger the page-reset effect (setPage(0))."],
        },
        {
          id: "ft-modal",
          title: "Optional Branch: Filters Modal",
          subtitle: "Source · Important only · Strict · Published since",
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "updates local/shared state",
          evidence: EV.dashFiltersModal,
          details: [
            "Only 'Only technologies I follow' writes to DevPulseProvider (state.setStrict); others stay local to Dashboard.",
          ],
        },
        {
          id: "ft-apply",
          title: "Data Filtering: Sample vs Live Query",
          subtitle: "filterContent() or GET /api/v1/feed?category=&sort=&...",
          role: "dependency",
          verification: "static-verified",
          edgeLabel: "recomputes items[]",
          evidence: EV.dashSampleFilter,
          details: [
            "In live mode, sends category, source, important=true, since ISO timestamp, and sort params to ContentController.feed().",
          ],
        },
        {
          id: "ft-return",
          title: "UI Destination: Filtered ArticleCard List",
          subtitle: "items.map(item => <ArticleCard />)",
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "article-card",
          evidence: EV.dashFeedList,
          details: [
            "Updates displayed cards and count badge immediately (sample) or after API response (live).",
          ],
        },
      ],
    },
  },

  "article-card": {
    title: "ArticleCard — DTO Display, Detail Modal & Bookmarking",
    subtitle:
      "Primary feed item component (equivalent to a table row). Triggers detail modal, AI analysis, and bookmark save.",
    structure: {
      parent: {
        name: "Dashboard items.map()",
        ref: "src/components/devpulse-dashboard.tsx:999-1003",
        role: "component",
      },
      current: {
        name: "ArticleCard",
        ref: "src/components/devpulse-dashboard.tsx:1625-1806",
        role: "response",
      },
      children: [
        {
          name: "Title / Why this matters <Button>",
          ref: "devpulse-dashboard.tsx:1671-1683, 1756-1770",
          note: "calls onOpen() prop",
          role: "trigger",
        },
        {
          name: "Bookmark <IconButton>",
          ref: "devpulse-dashboard.tsx:1772-1782",
          note: "calls save(item.id)",
          role: "trigger",
        },
        {
          name: "External source <a target=_blank>",
          ref: "devpulse-dashboard.tsx:1784-1800",
          note: 'rel="noopener noreferrer"',
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "useDevPulse()",
          ref: "src/components/devpulse-context.tsx:364-372",
          edge: "saved, save",
          role: "dependency",
        },
        {
          name: "Modal + ArticleAnalysis",
          ref: "src/components/article-analysis.tsx:9-32",
          edge: "opened when article !== null",
          role: "component",
        },
        {
          name: "springApi.detail / save / viewed",
          ref: "src/lib/spring-api.ts:147-153",
          edge: "live mode endpoints",
          role: "api",
        },
      ],
      propsAndState: [
        "Props: item: ContentItem, onOpen: () => void",
        "Reads saved[] to highlight active Bookmark icon",
        "AI Analysis runs on demand inside Article Modal via TanStack Start server fn (src/lib/ai/article-analysis.ts)",
      ],
    },
    execution: {
      steps: [
        {
          id: "ac-ui",
          title: "UI Element: ArticleCard (1 of 5 shown)",
          subtitle: "Sample item: Spring Boot release notes",
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "click title / bookmark",
          evidence: EV.dashArticleCard,
          details: [
            "Renders source, category badge, title, 3-line clamped description, tags, optional repo/release metadata, and action icons.",
          ],
        },
        {
          id: "ac-open",
          title: "Handler: open(item) vs save(item.id)",
          subtitle: "devpulse-dashboard.tsx:414-444 / devpulse-context.tsx:212-236",
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "sample vs live",
          evidence: EV.dashOpen,
          details: [
            "Open: sample sets article immediately + updates in-memory history; live fetches GET /api/v1/content/{id} first, then POST /api/v1/content/{id}/view.",
            "Save: sample calls pure toggleSaved(); live sends POST or DELETE /api/v1/content/{id}/save (with fresh CSRF) then re-reads GET /api/v1/saved/ids.",
          ],
        },
        {
          id: "ac-save-api",
          title: "Bookmark Persistence: DevPulseProvider.save()",
          subtitle: "POST/DELETE /api/v1/content/{id}/save → GET /saved/ids",
          role: "api",
          verification: "static-verified",
          edgeLabel: "updates saved[] + revision",
          evidence: EV.ctxSave,
          details: [
            "Live mode never assumes a write succeeded: it reads authoritative /saved/ids back from Spring Boot before incrementing revision.",
          ],
        },
        {
          id: "ac-return",
          title: "UI Destination: Article Modal & Saved Badge",
          subtitle: "Modal opens; Bookmark turns primary; Sidebar count updates",
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "article-card",
          evidence: EV.dashArticleCardActions,
          details: [
            "Article Modal displays description, on-demand ArticleAnalysis, 'Why am I seeing this?', source link, and Save/Unsave button.",
          ],
        },
      ],
    },
  },

  "right-rail": {
    title: "Right Rail — Attention, Watchlist & Recently Viewed",
    subtitle: 'Contextual rail reusing open(item), state.setSearch(topic), and setModal("topics").',
    structure: {
      parent: {
        name: "Dashboard (<div.content-grid>)",
        ref: "src/components/devpulse-dashboard.tsx:1140-1384",
        role: "component",
      },
      current: {
        name: "Right Rail (<aside.right-rail>)",
        ref: "src/components/devpulse-dashboard.tsx:1140-1384",
        role: "component",
      },
      children: [
        {
          name: "Worth your attention",
          ref: "devpulse-dashboard.tsx:1142-1209",
          note: "important && matching tags",
          role: "component",
        },
        {
          name: "Your technology watchlist",
          ref: "devpulse-dashboard.tsx:1211-1282",
          note: "topics.slice(0,5) + Manage link",
          role: "component",
        },
        {
          name: "Recently viewed",
          ref: "devpulse-dashboard.tsx:1284-1357",
          note: "history.slice(0,3) + /history link",
          role: "component",
        },
      ],
      dependencies: [
        {
          name: "useDevPulse()",
          ref: "src/components/devpulse-context.tsx:364-372",
          edge: "topics, history, live, setSearch",
          role: "dependency",
        },
        {
          name: "sampleContent / liveItems",
          ref: "devpulse-dashboard.tsx:1158,1311",
          edge: "data source for cards/history",
          role: "dependency",
        },
      ],
      propsAndState: [
        "Hidden below 1150px viewport width via src/styles.css @media(max-width:1150px).",
        "Live caveat: both Worth your attention and Recently viewed look up IDs only inside current page `liveItems` (20 rows).",
      ],
    },
    execution: {
      steps: [
        {
          id: "rr-ui",
          title: "UI Element: Right Rail Sections",
          subtitle: "Attention · Watchlist · Recently viewed",
          role: "component",
          verification: "runtime-verified",
          edgeLabel: "user clicks item / chevron",
          evidence: EV.dashRightRail,
          details: [
            "Screenshot shows Watchlist with 5 starter topics; bottom edge extends to 1368px below the 980px viewport.",
          ],
        },
        {
          id: "rr-actions",
          title: "Event Handlers: open(item) / setSearch(topic) / setModal",
          subtitle: "Watchlist chevron sets Search; + edits topics",
          role: "trigger",
          verification: "static-verified",
          edgeLabel: "delegates to Dashboard/Context",
          evidence: EV.dashWatchlist,
          details: [
            "Does not introduce its own API calls; reuses Dashboard's open(), setModal(\"topics\"), and context's setSearch().",
          ],
        },
        {
          id: "rr-return",
          title: "UI Destination: Article Modal or Filtered Feed",
          subtitle: "Updates main workspace modal or ArticleCard feed",
          role: "response",
          verification: "static-verified",
          isReturn: true,
          returnToCallout: "article-card",
          evidence: EV.dashHistory,
          details: [
            "Recently viewed hides items not present in the active 20-item `liveItems` page when live mode is active.",
          ],
        },
      ],
    },
  },
};

// Also expose a reusable high-level component tree map for quick orientation
const appComponentTree = {
  root: {
    name: "src/routes/__root.tsx",
    symbol: "RootComponent",
    lines: "247-266",
    children: [
      {
        name: "QueryClientProvider",
        symbol: "@tanstack/react-query",
        children: [
          {
            name: "DevPulseProvider",
            symbol: "src/components/devpulse-context.tsx:73",
            children: [
              {
                name: "<Outlet /> → index.tsx",
                symbol: "src/routes/index.tsx:49",
                children: [
                  {
                    name: 'Dashboard (view="For You")',
                    symbol: "src/components/devpulse-dashboard.tsx:209",
                    children: [
                      { name: "Sidebar", symbol: "lines 484-610" },
                      { name: "Topbar + Search Input", symbol: "lines 614-690" },
                      { name: "Digest Cover", symbol: "lines 789-868" },
                      { name: "Feed Toolbar", symbol: "lines 924-995" },
                      { name: "ArticleCard[]", symbol: "lines 1625-1806" },
                      { name: "Right Rail", symbol: "lines 1140-1384" },
                      {
                        name: "Modal (Topics / Filters / Notifications / Article)",
                        symbol: "lines 1810-1860",
                      },
                      { name: "ArticleAnalysis", symbol: "src/components/article-analysis.tsx:9" },
                      { name: "TechnologyPanel", symbol: "lines 1865-2060" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

const mapData = {
  schemaVersion: 1,
  screenId: "for-you",
  title: "For You — DevPulse Feed Dashboard",
  route: "/",
  entryFile: "src/routes/index.tsx",
  repoRevision: gitRevision,
  repoBranch: gitBranch,
  capturedAt: new Date().toISOString(),
  scopeNote:
    "The request template referenced a 'Receipt Inbox' screen and a 'Send' action, which do not exist in DevPulse. This proof of concept maps DevPulse's primary landing screen ('/' For You) with its real Search flow traced end-to-end and Customize feed as the primary action button.",
  dataModeNote:
    "Screenshot captured in sanitized Preview/sample mode (built-in sampleContent, zero live API calls, zero credentials or personal data). Backend Spring Boot & PostgreSQL nodes are static-verified from actual Java and Flyway SQL sources.",
  screenshot: {
    src: bounds.image,
    width: vw,
    height: vh,
    imageWidth: bounds.imageWidth,
    imageHeight: bounds.imageHeight,
    scrollDimensions: bounds.scrollDimensions,
    deviceScaleFactor: bounds.deviceScaleFactor,
    alt: "Real screenshot of DevPulse For You dashboard captured in sanitized Preview mode at 1440 by 980",
  },
  defaultSelectedId: "search-box",
  colorLegend: [
    { role: "component", label: "Rendering / components", color: "#2563eb" },
    { role: "dependency", label: "Dependencies & data transforms", color: "#7c3aed" },
    { role: "trigger", label: "Event handlers / triggers", color: "#ea580c" },
    { role: "api", label: "API requests & backend entry", color: "#dc2626" },
    { role: "response", label: "Responses & UI updates", color: "#15803d" },
  ],
  verificationLegend: [
    {
      status: "runtime-verified",
      label: "Runtime verified",
      desc: "Confirmed in local headless Chromium capture with sanitized sample data",
    },
    {
      status: "static-verified",
      label: "Static verified",
      desc: "Confirmed directly against actual source lines and verbatim snippets",
    },
    {
      status: "inferred",
      label: "Inferred",
      desc: "Plausible from structure but not yet confirmed",
    },
    {
      status: "unresolved",
      label: "Unresolved",
      desc: "Evidence missing, disconnected, or ambiguous",
    },
  ],
  findings: [
    {
      severity: "note",
      title: "Screen adaptation",
      text: "DevPulse has no Receipt Inbox screen or Send button on /. Mapped / ('For You') with Search as the complete end-to-end flow and Customize feed as the primary action.",
    },
    {
      severity: "unresolved",
      title: "Notifications endpoint disconnected",
      text: "Topbar Bell opens a static preview modal (devpulse-dashboard.tsx:1510-1525). ContentController.java:177-184 returns List.of() and is never called from src/.",
    },
    {
      severity: "note",
      title: "Doc drift vs docs/CODE_FLOW.md",
      text: "CODE_FLOW.md mentions an 'account menu' in Topbar (not present in code) and omits `since` in its fetch-effect note. Both are corrected here directly from source.",
    },
    {
      severity: "note",
      title: "Pagination reset subtle gap",
      text: "`since` is in the fetch useEffect dependencies (line 410) but absent from the setPage(0) reset effect (line 288).",
    },
    {
      severity: "note",
      title: "Live API runtime trace deferred",
      text: "Port 8090 was running during inspection, so capture-screen.py blocked all /api/v1/ calls and used isolated sample mode to avoid auth writes or exposing live user data.",
    },
  ],
  callouts,
  level1Edges,
  appComponentTree,
  flows,
};

fs.mkdirSync(DATA_DIR, { recursive: true });
const jsonText = JSON.stringify(mapData, null, 2) + "\n";
fs.writeFileSync(OUT_JSON, jsonText, "utf8");
fs.writeFileSync(
  OUT_JS,
  `// Auto-generated from data/for-you.map.json by scripts/build-map.mjs\n// Allows opening index.html directly via file:// without CORS errors.\nwindow.CODEBASE_EXPLORER_MAPS = window.CODEBASE_EXPLORER_MAPS || {};\nwindow.CODEBASE_EXPLORER_MAPS["for-you"] = ${jsonText.trim()};\n`,
  "utf8",
);

// Print summary validation stats
const totalSteps = Object.values(flows).reduce((n, f) => n + f.execution.steps.length, 0);
const statusCounts = {};
for (const c of callouts) statusCounts[c.verification] = (statusCounts[c.verification] || 0) + 1;
for (const f of Object.values(flows)) {
  for (const s of f.execution.steps) {
    statusCounts[s.verification] = (statusCounts[s.verification] || 0) + 1;
    if (s.branch?.node) {
      statusCounts[s.branch.node.verification] =
        (statusCounts[s.branch.node.verification] || 0) + 1;
    }
  }
}
console.log(`Generated ${OUT_JSON}`);
console.log(`Generated ${OUT_JS}`);
console.log(`Revision: ${gitRevision} (${gitBranch})`);
console.log(
  `Callouts: ${callouts.length} | Level 1 edges: ${level1Edges.length} | Level 2 steps: ${totalSteps}`,
);
console.log(`Verification counts:`, statusCounts);
