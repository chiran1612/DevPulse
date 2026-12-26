// Auto-generated from data/for-you.map.json by scripts/build-map.mjs
// Allows opening index.html directly via file:// without CORS errors.
window.CODEBASE_EXPLORER_MAPS = window.CODEBASE_EXPLORER_MAPS || {};
window.CODEBASE_EXPLORER_MAPS["for-you"] = {
  "schemaVersion": 1,
  "screenId": "for-you",
  "title": "For You — DevPulse Feed Dashboard",
  "route": "/",
  "entryFile": "src/routes/index.tsx",
  "repoRevision": "648b9a0",
  "repoBranch": "main",
  "capturedAt": "2026-12-26T13:02:34.744Z",
  "scopeNote": "The request template referenced a 'Receipt Inbox' screen and a 'Send' action, which do not exist in DevPulse. This proof of concept maps DevPulse's primary landing screen ('/' For You) with its real Search flow traced end-to-end and Customize feed as the primary action button.",
  "dataModeNote": "Screenshot captured in sanitized Preview/sample mode (built-in sampleContent, zero live API calls, zero credentials or personal data). Backend Spring Boot & PostgreSQL nodes are static-verified from actual Java and Flyway SQL sources.",
  "screenshot": {
    "src": "assets/for-you-screen.png",
    "width": 1440,
    "height": 980,
    "imageWidth": 2880,
    "imageHeight": 1960,
    "scrollDimensions": {
      "width": 1440,
      "height": 1644
    },
    "deviceScaleFactor": 2,
    "alt": "Real screenshot of DevPulse For You dashboard captured in sanitized Preview mode at 1440 by 980"
  },
  "defaultSelectedId": "search-box",
  "colorLegend": [
    {
      "role": "component",
      "label": "Rendering / components",
      "color": "#2563eb"
    },
    {
      "role": "dependency",
      "label": "Dependencies & data transforms",
      "color": "#7c3aed"
    },
    {
      "role": "trigger",
      "label": "Event handlers / triggers",
      "color": "#ea580c"
    },
    {
      "role": "api",
      "label": "API requests & backend entry",
      "color": "#dc2626"
    },
    {
      "role": "response",
      "label": "Responses & UI updates",
      "color": "#15803d"
    }
  ],
  "verificationLegend": [
    {
      "status": "runtime-verified",
      "label": "Runtime verified",
      "desc": "Confirmed in local headless Chromium capture with sanitized sample data"
    },
    {
      "status": "static-verified",
      "label": "Static verified",
      "desc": "Confirmed directly against actual source lines and verbatim snippets"
    },
    {
      "status": "inferred",
      "label": "Inferred",
      "desc": "Plausible from structure but not yet confirmed"
    },
    {
      "status": "unresolved",
      "label": "Unresolved",
      "desc": "Evidence missing, disconnected, or ambiguous"
    }
  ],
  "findings": [
    {
      "severity": "note",
      "title": "Screen adaptation",
      "text": "DevPulse has no Receipt Inbox screen or Send button on /. Mapped / ('For You') with Search as the complete end-to-end flow and Customize feed as the primary action."
    },
    {
      "severity": "unresolved",
      "title": "Notifications endpoint disconnected",
      "text": "Topbar Bell opens a static preview modal (devpulse-dashboard.tsx:1510-1525). ContentController.java:177-184 returns List.of() and is never called from src/."
    },
    {
      "severity": "note",
      "title": "Doc drift vs docs/CODE_FLOW.md",
      "text": "CODE_FLOW.md mentions an 'account menu' in Topbar (not present in code) and omits `since` in its fetch-effect note. Both are corrected here directly from source."
    },
    {
      "severity": "note",
      "title": "Pagination reset subtle gap",
      "text": "`since` is in the fetch useEffect dependencies (line 410) but absent from the setPage(0) reset effect (line 288)."
    },
    {
      "severity": "note",
      "title": "Live API runtime trace deferred",
      "text": "Port 8090 was running during inspection, so capture-screen.py blocked all /api/v1/ calls and used isolated sample mode to avoid auth writes or exposing live user data."
    }
  ],
  "callouts": [
    {
      "id": "search-box",
      "lane": "top",
      "laneOrder": 0,
      "anchor": {
        "side": "top",
        "x": 496,
        "y": 21
      },
      "rect": {
        "x": 246,
        "y": 21,
        "w": 500,
        "h": 33,
        "xPct": 17.0833,
        "yPct": 2.1429,
        "wPct": 34.7222,
        "hPct": 3.3673,
        "clampedBottom": false
      },
      "label": "Search Input",
      "uiElement": "Search updates input (.search-box) · Route /",
      "component": "Dashboard → <input>",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "634-662",
      "role": "trigger",
      "verification": "runtime-verified",
      "verificationNote": "DOM region and Preview-mode UI captured at 1440x980 @2x. End-to-end sample filtering is static+runtime verified; live Spring Boot search execution path is static-verified only (no live DB write/login executed).",
      "summary": "Controlled search input bound to shared DevPulseProvider.search; drives local filterContent() in sample mode or GET /api/v1/feed?search=... in live mode."
    },
    {
      "id": "digest-cover",
      "lane": "top",
      "laneOrder": 1,
      "anchor": {
        "side": "top",
        "x": 920,
        "y": 246.59,
        "routeGutterNote": "Vertical drop through empty header/page whitespace"
      },
      "rect": {
        "x": 256,
        "y": 246.59,
        "w": 840,
        "h": 197.28,
        "xPct": 17.7778,
        "yPct": 25.1622,
        "wPct": 58.3333,
        "hPct": 20.1306,
        "clampedBottom": false
      },
      "label": "Weekly Digest Cover",
      "uiElement": "Your stack. In focus. banner (.digest-cover) · Route /",
      "component": "Dashboard → <div.digest-cover>",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "789-868",
      "role": "component",
      "verification": "runtime-verified",
      "verificationNote": "Captured on / in Preview mode; /digest navigation target confirmed in src/routes/digest.tsx.",
      "summary": "Featured cover banner bundling digest-art.jpg and routing to /digest (Weekly Digest view) via TanStack Router <Link>."
    },
    {
      "id": "topbar-header",
      "lane": "top",
      "laneOrder": 2,
      "anchor": {
        "side": "top",
        "x": 1145,
        "y": 0
      },
      "rect": {
        "x": 224,
        "y": 0,
        "w": 1216,
        "h": 76,
        "xPct": 15.5556,
        "yPct": 0,
        "wPct": 84.4444,
        "hPct": 7.7551,
        "clampedBottom": false
      },
      "label": "Topbar Header",
      "uiElement": "<header class=\"topbar\"> (status · bell · settings) · Route /",
      "component": "Dashboard → <header.topbar>",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "614-690",
      "role": "component",
      "verification": "runtime-verified",
      "verificationNote": "Captured on /. Note discrepancy vs docs/CODE_FLOW.md: Topbar has no account menu—only mobile toggle, Search box, status label, Notifications bell, and Settings icon link.",
      "summary": "Persistent top header containing mobile drawer toggle, Search Input, workspace mode indicator, Notifications modal trigger, and Settings link."
    },
    {
      "id": "sidebar-nav",
      "lane": "left",
      "laneOrder": 0,
      "anchor": {
        "side": "left",
        "x": 16,
        "y": 340
      },
      "rect": {
        "x": 12,
        "y": 115.5,
        "w": 199,
        "h": 456,
        "xPct": 0.8333,
        "yPct": 11.7857,
        "wPct": 13.8194,
        "hPct": 46.5306,
        "clampedBottom": false
      },
      "label": "Main Navigation",
      "uiElement": "<nav aria-label=\"Main navigation\"> (10 route links) · Route /",
      "component": "Dashboard → routes.map(<Link>)",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "121-143, 496-537",
      "role": "component",
      "verification": "runtime-verified",
      "verificationNote": "Verified 10 rendered <Link> elements matching routes[] constant.",
      "summary": "Renders 10 TanStack Router <Link> destinations (For You through AI Chat); shows live saved count badge from DevPulseProvider.saved."
    },
    {
      "id": "sidebar-following",
      "lane": "left",
      "laneOrder": 1,
      "anchor": {
        "side": "left",
        "x": 16,
        "y": 708
      },
      "rect": {
        "x": 12,
        "y": 563.5,
        "w": 199,
        "h": 289,
        "xPct": 0.8333,
        "yPct": 57.5,
        "wPct": 13.8194,
        "hPct": 29.4898,
        "clampedBottom": false
      },
      "label": "Following Filters",
      "uiElement": "Following section (+ · top 5 topic buttons · Manage) · Route /",
      "component": "Dashboard → topics.slice(0,5)",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "539-573",
      "role": "dependency",
      "verification": "runtime-verified",
      "verificationNote": "Shows 5 starter topics from DevPulseProvider initial state in sample mode.",
      "summary": "Quick-filter buttons toggle state.setSearch(topic); + icon opens Topics Modal; Manage link navigates to /technologies."
    },
    {
      "id": "customize-btn",
      "lane": "right",
      "laneOrder": 0,
      "anchor": {
        "side": "right",
        "x": 1414,
        "y": 134
      },
      "rect": {
        "x": 1263.59,
        "y": 113,
        "w": 150.41,
        "h": 42,
        "xPct": 87.7493,
        "yPct": 11.5306,
        "wPct": 10.4451,
        "hPct": 4.2857,
        "clampedBottom": false
      },
      "label": "Customize Feed Action",
      "uiElement": "Customize feed <Button> · Route /",
      "component": "Dashboard → setModal(\"topics\")",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "742-749, 1388-1406",
      "role": "trigger",
      "verification": "runtime-verified",
      "verificationNote": "No 'Send' action exists on /; Customize feed is the primary workspace action button.",
      "summary": "Opens the Topics Modal hosting TechnologyPanel (compact), which mutates DevPulseProvider preferences (in-memory or PUT /api/v1/preferences)."
    },
    {
      "id": "right-rail",
      "lane": "right",
      "laneOrder": 1,
      "anchor": {
        "side": "right",
        "x": 1408,
        "y": 610
      },
      "rect": {
        "x": 1120,
        "y": 244.59,
        "w": 290,
        "h": 735.41,
        "xPct": 77.7778,
        "yPct": 24.9582,
        "wPct": 20.1389,
        "hPct": 75.0418,
        "clampedBottom": true
      },
      "label": "Right Rail Panel",
      "uiElement": "<aside class=\"right-rail\"> (Attention · Watchlist · History) · Route /",
      "component": "Dashboard → <aside.right-rail>",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "1140-1384",
      "role": "component",
      "verification": "runtime-verified",
      "verificationNote": "Region extends below 980px viewport (full height 1368px); bottom edge is clamped to visible screenshot frame. In live mode, Attention & History read only current page liveItems.",
      "summary": "Displays important matching items, up to 5 watchlist topics with quick-filter arrows, and last 3 viewed items linking into open(item) or /history."
    },
    {
      "id": "feed-toolbar",
      "lane": "bottom",
      "laneOrder": 0,
      "anchor": {
        "side": "left",
        "x": 256,
        "y": 535,
        "gutterX": 238
      },
      "rect": {
        "x": 254,
        "y": 506.38,
        "w": 844,
        "h": 57,
        "xPct": 17.6389,
        "yPct": 51.6714,
        "wPct": 58.6111,
        "hPct": 5.8163,
        "clampedBottom": false
      },
      "label": "Filter Tabs & Sort",
      "uiElement": "Category chips · Sort <select> · Filter icon (.feed-toolbar) · Route /",
      "component": "Dashboard → <div.feed-toolbar>",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "924-995",
      "role": "dependency",
      "verification": "runtime-verified",
      "verificationNote": "Sort <select> only exposes Relevant and Important on /; Latest is selected only by the /latest route.",
      "summary": "Controls local category, sort, and Filter modal state (source, importance, strict, since); feeds both sample filterContent() and live query builder."
    },
    {
      "id": "article-card",
      "lane": "bottom",
      "laneOrder": 1,
      "anchor": {
        "side": "right",
        "x": 1096,
        "y": 670,
        "gutterX": 1109
      },
      "rect": {
        "x": 254,
        "y": 577.38,
        "w": 844,
        "h": 186.09,
        "xPct": 17.6389,
        "yPct": 58.9163,
        "wPct": 58.6111,
        "hPct": 18.9888,
        "clampedBottom": false
      },
      "label": "Article Feed Card",
      "uiElement": "First <article class=\"article\"> in feed list (5 rendered) · Route /",
      "component": "ArticleCard (local component)",
      "sourcePath": "src/components/devpulse-dashboard.tsx",
      "lines": "1625-1806",
      "role": "response",
      "verification": "runtime-verified",
      "verificationNote": "Equivalent of the screen's primary data list/table region. Renders ContentItem DTOs; 5 sample cards match initial topics.",
      "summary": "Renders one ContentItem DTO with source metadata, category badge, title trigger, tags, Why this matters button, Bookmark toggle, and external source link."
    }
  ],
  "level1Edges": [
    {
      "id": "edge-topbar-search",
      "from": "topbar-header",
      "to": "search-box",
      "label": "renders",
      "kind": "structural",
      "route": "top-outer",
      "verification": "static-verified",
      "evidenceRef": "src/components/devpulse-dashboard.tsx:614-662"
    },
    {
      "id": "edge-following-search",
      "from": "sidebar-following",
      "to": "search-box",
      "label": "sets search",
      "kind": "data",
      "route": "top-left-outer",
      "verification": "static-verified",
      "evidenceRef": "src/components/devpulse-dashboard.tsx:555"
    },
    {
      "id": "edge-customize-rail",
      "from": "customize-btn",
      "to": "right-rail",
      "label": "updates topics",
      "kind": "data",
      "route": "right-lane",
      "verification": "static-verified",
      "evidenceRef": "src/components/devpulse-dashboard.tsx:742,1234"
    },
    {
      "id": "edge-toolbar-card",
      "from": "feed-toolbar",
      "to": "article-card",
      "label": "filters",
      "kind": "data",
      "route": "bottom-lane",
      "verification": "static-verified",
      "evidenceRef": "src/components/devpulse-dashboard.tsx:258-281,1000"
    },
    {
      "id": "edge-rail-card",
      "from": "right-rail",
      "to": "article-card",
      "label": "shares open()",
      "kind": "structural",
      "route": "bottom-right-outer",
      "verification": "static-verified",
      "evidenceRef": "src/components/devpulse-dashboard.tsx:1002,1181,1327"
    }
  ],
  "appComponentTree": {
    "root": {
      "name": "src/routes/__root.tsx",
      "symbol": "RootComponent",
      "lines": "247-266",
      "children": [
        {
          "name": "QueryClientProvider",
          "symbol": "@tanstack/react-query",
          "children": [
            {
              "name": "DevPulseProvider",
              "symbol": "src/components/devpulse-context.tsx:73",
              "children": [
                {
                  "name": "<Outlet /> → index.tsx",
                  "symbol": "src/routes/index.tsx:49",
                  "children": [
                    {
                      "name": "Dashboard (view=\"For You\")",
                      "symbol": "src/components/devpulse-dashboard.tsx:209",
                      "children": [
                        {
                          "name": "Sidebar",
                          "symbol": "lines 484-610"
                        },
                        {
                          "name": "Topbar + Search Input",
                          "symbol": "lines 614-690"
                        },
                        {
                          "name": "Digest Cover",
                          "symbol": "lines 789-868"
                        },
                        {
                          "name": "Feed Toolbar",
                          "symbol": "lines 924-995"
                        },
                        {
                          "name": "ArticleCard[]",
                          "symbol": "lines 1625-1806"
                        },
                        {
                          "name": "Right Rail",
                          "symbol": "lines 1140-1384"
                        },
                        {
                          "name": "Modal (Topics / Filters / Notifications / Article)",
                          "symbol": "lines 1810-1860"
                        },
                        {
                          "name": "ArticleAnalysis",
                          "symbol": "src/components/article-analysis.tsx:9"
                        },
                        {
                          "name": "TechnologyPanel",
                          "symbol": "lines 1865-2060"
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  },
  "flows": {
    "search-box": {
      "title": "Search Input — End-to-End Request & Update Flow",
      "subtitle": "Complete trace from keystroke on / through sample filtering (runtime-verified) and live Spring Boot API + PostgreSQL ranking (static-verified).",
      "structure": {
        "parent": {
          "name": "Topbar (<header.topbar>)",
          "ref": "src/components/devpulse-dashboard.tsx:614-690",
          "role": "component"
        },
        "current": {
          "name": "Search Input (.search-box)",
          "ref": "src/components/devpulse-dashboard.tsx:634-662",
          "role": "trigger"
        },
        "children": [
          {
            "name": "<Search /> icon",
            "ref": "lucide-react",
            "note": "decorative icon",
            "role": "dependency"
          },
          {
            "name": "<input aria-label=\"Search updates\">",
            "ref": "devpulse-dashboard.tsx:638-647",
            "note": "value={state.search}",
            "role": "trigger"
          },
          {
            "name": "IconButton (Clear search)",
            "ref": "devpulse-dashboard.tsx:652",
            "note": "shown when state.search truthy",
            "role": "trigger"
          },
          {
            "name": "<span>SEARCH</span> keycap",
            "ref": "devpulse-dashboard.tsx:656",
            "note": "shown when input empty",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "useDevPulse()",
            "ref": "src/components/devpulse-context.tsx:364-372",
            "edge": "reads search / calls setSearch",
            "role": "dependency"
          },
          {
            "name": "DevPulseProvider",
            "ref": "src/components/devpulse-context.tsx:73-91",
            "edge": "owns [search, setSearch] state",
            "role": "dependency"
          },
          {
            "name": "filterContent()",
            "ref": "src/lib/devpulse.ts:269-313",
            "edge": "sample mode only",
            "role": "dependency"
          },
          {
            "name": "api<FeedPage>()",
            "ref": "src/lib/spring-api.ts:32-95",
            "edge": "live mode HTTP client",
            "role": "api"
          }
        ],
        "propsAndState": [
          "value ← state.search (shared across leaf routes)",
          "onChange → state.setSearch(event.target.value)",
          "Clear click → state.setSearch(\"\")",
          "Sidebar Following & Watchlist also call state.setSearch(topic)"
        ]
      },
      "execution": {
        "lanes": [
          "primary",
          "sample-branch",
          "error-branch"
        ],
        "steps": [
          {
            "id": "s-ui",
            "title": "UI Element: Search updates",
            "subtitle": "<input> inside <header.topbar> · Route /",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user types",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 634,
              "endLine": 662,
              "ref": "src/components/devpulse-dashboard.tsx:634-662",
              "snippet": " 634 | <div className=\"search-box\">\n 635 |   {/* Render Search for this part of the workspace. */}\n 636 |   <Search size={17} />\n 637 |   {/* Render input for this part of the workspace. */}\n 638 |   <input\n 639 |     // Name this control for assistive technology.\n 640 |     aria-label=\"Search updates\"\n 641 |     // Pass the placeholder option to this element.\n 642 |     placeholder=\"Search updates, technologies, and more…\"\n 643 |     // Display the current state value in this control.\n 644 |     value={state.search}\n 645 |     // Update search so React refreshes the affected view.\n 646 |     onChange={(event) => state.setSearch(event.target.value)}\n 647 |     // Render input for this part of the workspace.\n 648 |   />\n 649 |   {/* Insert the value or conditional result of state.search ? ( into this view. */}\n 650 |   {state.search ? (\n 651 |     // Update search so React refreshes the affected view.\n 652 |     <IconButton icon={X} label=\"Clear search\" onClick={() => state.setSearch(\"\")} />\n 653 |   ) : (\n 654 |     // Continue the surrounding expression with `) : (`.\n 655 |     // Render span for this part of the workspace.\n 656 |     <span className=\"keycap\">SEARCH</span>\n 657 |     // Close the preceding block or object.\n 658 |   )}\n 659 |   {/* Close the div element. */}\n 660 | </div>\n 661 | {/* Render div for this part of the workspace. */}\n ... | (truncated at 28 lines; see src/components/devpulse-dashboard.tsx:634-662)"
            },
            "details": [
              "UI region: .search-box inside header.topbar (captured at x=256, y=27).",
              "Value is controlled by DevPulseProvider.search; no submit button or debounce timer exists.",
              "Clicking Clear search (IconButton X) or a Following/Watchlist topic also writes state.search."
            ]
          },
          {
            "id": "s-handler",
            "title": "Event Handler: onChange",
            "subtitle": "state.setSearch(event.target.value)",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "updates state",
            "evidence": {
              "path": "src/components/devpulse-context.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-context.tsx",
              "startLine": 73,
              "endLine": 100,
              "ref": "src/components/devpulse-context.tsx:73-100",
              "snippet": "  73 | export function DevPulseProvider({ children }: { children: ReactNode }) {\n  74 |   // Create live state and its setLive updater; the argument is the initial value.\n  75 |   const [live, setLive] = useState(false);\n  76 |   // Create preferences state and its setPreferences updater; the argument is the initial value.\n  77 |   const [preferences, setPreferences] = useState<DevPulsePreferences>(initial);\n  78 |   // A ref lets event callbacks merge the latest preferences rather than an older render snapshot.\n  79 |   // Keep a stable mutable reference between renders without triggering another render.\n  80 |   const current = useRef(preferences);\n  81 |   // Continue the operation on current using the shown method or property.\n  82 |   current.current = preferences;\n  83 |   // Serialize preference writes so rapid checkbox changes reach the service in the same order.\n  84 |   // Keep a stable mutable reference between renders without triggering another render.\n  85 |   const queue = useRef(Promise.resolve());\n  86 |   // Create saved state and its setSaved updater; the argument is the initial value.\n  87 |   const [saved, setSaved] = useState<string[]>([]);\n  88 |   // Create history state and its setHistory updater; the argument is the initial value.\n  89 |   const [history, setHistory] = useState<string[]>([]);\n  90 |   // Create search state and its setSearch updater; the argument is the initial value.\n  91 |   const [search, setSearch] = useState(\"\");\n  92 |   // Create account state and its setAccount updater; the argument is the initial value.\n  93 |   const [account, setAccount] = useState<Account | null>(null);\n  94 |   // Create loading state and its setLoading updater; the argument is the initial value.\n  95 |   const [loading, setLoading] = useState(true);\n  96 |   // Create error state and its setError updater; the argument is the initial value.\n  97 |   const [error, setError] = useState(\"\");\n  98 |   // Create revision state and its setRevision updater; the argument is the initial value.\n  99 |   const [revision, setRevision] = useState(0);\n 100 |   // Restore session first; then read preferences/bookmarks/history in parallel. Only a 401 means signed out."
            },
            "details": [
              "Inline handler on devpulse-dashboard.tsx:645 immediately calls state.setSearch(event.target.value).",
              "No input trimming or debounce happens here—every keystroke triggers a React state update in DevPulseProvider (mounted in __root.tsx)."
            ]
          },
          {
            "id": "s-reset-page",
            "title": "Effect: Reset Pagination",
            "subtitle": "useEffect → setPage(0)",
            "role": "dependency",
            "verification": "static-verified",
            "edgeLabel": "re-runs effect",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 285,
              "endLine": 290,
              "ref": "src/components/devpulse-dashboard.tsx:285-290",
              "snippet": " 285 | useEffect(() => {\n 286 |   // Update page so React refreshes the affected view.\n 287 |   setPage(0);\n 288 |   // Continue the operation on }, [view, state using the shown method or property.\n 289 | }, [view, state.search, category, source, importance, sort]);\n 290 | // Real list flow: translate filters to query parameters, fetch the correct resource, replace displayed rows."
            },
            "details": [
              "Whenever view, state.search, category, source, importance, or sort changes, Dashboard resets page to 0 so searches never strand users on an empty later page.",
              "Note: `since` is omitted from this page-reset dep array (devpulse-dashboard.tsx:288) even though it IS included in the fetch effect deps at line 410."
            ]
          },
          {
            "id": "s-branch",
            "title": "Mode Branch: state.live && state.account",
            "subtitle": "Dashboard render vs live fetch useEffect",
            "role": "dependency",
            "verification": "static-verified",
            "edgeLabel": "if sample mode / if live mode",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 293,
              "endLine": 336,
              "ref": "src/components/devpulse-dashboard.tsx:293-336",
              "snippet": " 293 | useEffect(() => {\n 294 |   // Check whether this is sample mode.\n 295 |   if (!state.live || !state.account) return;\n 296 |   // Calculate or store active for the following steps.\n 297 |   let active = true;\n 298 |   // Update fetching so React refreshes the affected view.\n 299 |   setFetching(true);\n 300 |   // Update the visible status or failure message with this result.\n 301 |   setLiveError(\"\");\n 302 |   // Calculate or store query for the following steps.\n 303 |   const query = new URLSearchParams({\n 304 |     // Current search phrase shared by the dashboard pages.\n 305 |     search: state.search,\n 306 |     // Define the sort field, callback, or option in this contract.\n 307 |     sort: view === \"Latest\" ? \"latest\" : sort === \"Important\" ? \"important\" : \"relevant\",\n 308 |     // Zero-based page number sent to the API.\n 309 |     page: String(page),\n 310 |     // Maximum number of rows requested on a page.\n 311 |     size: \"20\",\n 312 |     // Close the preceding block or object.\n 313 |   });\n 314 |   // Check the following condition before continuing.\n 315 |   if ((viewCategory[view] || category) !== \"All\")\n 316 |     // Allow either this condition or the preceding alternative.\n 317 |     query.set(\"category\", viewCategory[view] || category);\n 318 |   // Check the following condition before continuing.\n 319 |   if (source !== \"All\") query.set(\"source\", source);\n 320 |   // Check the following condition before continuing.\n 321 |   if (importance) query.set(\"important\", \"true\");\n 322 |   // Check the following condition before continuing.\n 323 |   if (since) query.set(\"since\", new Date(since + \"T00:00:00Z\").toISOString());\n 324 |   // Calculate or store path for the following steps.\n ... | (truncated at 32 lines; see src/components/devpulse-dashboard.tsx:293-336)"
            },
            "branch": {
              "kind": "sample",
              "label": "Sample mode (!state.live): local filterContent()",
              "node": {
                "id": "s-sample-filter",
                "title": "Local Filter: filterContent()",
                "subtitle": "src/lib/devpulse.ts:269-313",
                "role": "dependency",
                "verification": "runtime-verified",
                "evidence": {
                  "path": "src/lib/devpulse.ts",
                  "absPath": "C:/Users/Admin/Documents/DevPulse/src/lib/devpulse.ts",
                  "startLine": 269,
                  "endLine": 313,
                  "ref": "src/lib/devpulse.ts:269-313",
                  "snippet": " 269 | export function filterContent(\n 270 |   // Define the items field, callback, or option in this contract.\n 271 |   items: ContentItem[],\n 272 |   // Define the options field, callback, or option in this contract.\n 273 |   options: {\n 274 |     // Define the topics field, callback, or option in this contract.\n 275 |     topics: string[];\n 276 |     // Define the strict field, callback, or option in this contract.\n 277 |     strict: boolean;\n 278 |     // Current search phrase shared by the dashboard pages.\n 279 |     search: string;\n 280 |     // Content type used by the feed filters.\n 281 |     category?: string;\n 282 |     // IDs of bookmarked items, shared across pages.\n 283 |     saved?: string[] | undefined;\n 284 |     // Close the preceding block or object.\n 285 |   },\n 286 |   // Continue the surrounding expression with `) {`.\n 287 | ) {\n 288 |   // Calculate or store words for the following steps.\n 289 |   const words = options.search.toLowerCase().trim().split(/\\s+/).filter(Boolean);\n 290 |   // Return the computed result to the caller.\n 291 |   return items.filter(\n 292 |     // Define the callback used by the surrounding render or operation.\n 293 |     (item) =>\n 294 |       // Require this condition as well as the preceding condition.\n 295 |       (!options.strict || item.tags.some((tag) => options.topics.includes(tag))) &&\n 296 |       // Require this condition as well as the preceding condition.\n 297 |       (!options.category || options.category === \"All\" || item.category === options.category) &&\n 298 |       // Require this condition as well as the preceding condition.\n 299 |       (!options.saved || options.saved.includes(item.id)) &&\n 300 |       // Define the callback used by the surrounding render or operation.\n ... | (truncated at 32 lines; see src/lib/devpulse.ts:269-313)"
                },
                "details": [
                  "Splits options.search on whitespace (lowercase, AND across words).",
                  "Matches title + description + tags + source on built-in sampleContent (6 items).",
                  "Zero network requests; returns directly into items[] for ArticleCard rendering."
                ]
              }
            },
            "details": [
              "Mode is chosen once on hydration in devpulse-context.tsx:157-166 based on apiOrigin (VITE_API_BASE_URL).",
              "Live mode clears sample starter topics, requires state.account, and NEVER falls back to sampleContent on failure."
            ]
          },
          {
            "id": "s-builder",
            "title": "Request Builder: URLSearchParams",
            "subtitle": "devpulse-dashboard.tsx:303-325",
            "role": "dependency",
            "verification": "static-verified",
            "edgeLabel": "builds query string",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 293,
              "endLine": 336,
              "ref": "src/components/devpulse-dashboard.tsx:293-336",
              "snippet": " 293 | useEffect(() => {\n 294 |   // Check whether this is sample mode.\n 295 |   if (!state.live || !state.account) return;\n 296 |   // Calculate or store active for the following steps.\n 297 |   let active = true;\n 298 |   // Update fetching so React refreshes the affected view.\n 299 |   setFetching(true);\n 300 |   // Update the visible status or failure message with this result.\n 301 |   setLiveError(\"\");\n 302 |   // Calculate or store query for the following steps.\n 303 |   const query = new URLSearchParams({\n 304 |     // Current search phrase shared by the dashboard pages.\n 305 |     search: state.search,\n 306 |     // Define the sort field, callback, or option in this contract.\n 307 |     sort: view === \"Latest\" ? \"latest\" : sort === \"Important\" ? \"important\" : \"relevant\",\n 308 |     // Zero-based page number sent to the API.\n 309 |     page: String(page),\n 310 |     // Maximum number of rows requested on a page.\n 311 |     size: \"20\",\n 312 |     // Close the preceding block or object.\n 313 |   });\n 314 |   // Check the following condition before continuing.\n 315 |   if ((viewCategory[view] || category) !== \"All\")\n 316 |     // Allow either this condition or the preceding alternative.\n 317 |     query.set(\"category\", viewCategory[view] || category);\n 318 |   // Check the following condition before continuing.\n 319 |   if (source !== \"All\") query.set(\"source\", source);\n 320 |   // Check the following condition before continuing.\n 321 |   if (importance) query.set(\"important\", \"true\");\n 322 |   // Check the following condition before continuing.\n 323 |   if (since) query.set(\"since\", new Date(since + \"T00:00:00Z\").toISOString());\n 324 |   // Calculate or store path for the following steps.\n ... | (truncated at 32 lines; see src/components/devpulse-dashboard.tsx:293-336)"
            },
            "details": [
              "Constructs query parameters from state.search, view, sort, page, size=20, and optional category, source, important, since.",
              "Selects endpoint path: /saved, /history, or /feed (Weekly Digest uses /digests/weekly without query string)."
            ],
            "payloadTable": [
              {
                "field": "search",
                "source": "state.search (DevPulseProvider)",
                "transform": "raw string (URLSearchParams encoded)",
                "requestField": "query: ?search=spring+boot",
                "example": "\"spring boot\""
              },
              {
                "field": "sort",
                "source": "view, local sort state",
                "transform": "Latest→latest · Important→important · else relevant",
                "requestField": "query: &sort=relevant",
                "example": "\"relevant\""
              },
              {
                "field": "page",
                "source": "local page state",
                "transform": "String(page) (0-indexed)",
                "requestField": "query: &page=0",
                "example": "\"0\""
              },
              {
                "field": "size",
                "source": "literal constant",
                "transform": "fixed string \"20\"",
                "requestField": "query: &size=20",
                "example": "\"20\""
              },
              {
                "field": "category",
                "source": "viewCategory[view] || category",
                "transform": "included only if !== \"All\"",
                "requestField": "query: &category=Release",
                "example": "omitted on All"
              },
              {
                "field": "source",
                "source": "local source state",
                "transform": "included only if !== \"All\"",
                "requestField": "query: &source=Spring+Blog",
                "example": "omitted on All"
              },
              {
                "field": "important",
                "source": "local importance boolean",
                "transform": "included only if true → \"true\"",
                "requestField": "query: &important=true",
                "example": "omitted when false"
              },
              {
                "field": "since",
                "source": "local since date string",
                "transform": "new Date(since + 'T00:00:00Z').toISOString()",
                "requestField": "query: &since=2026-12-01T00:00:00.000Z",
                "example": "omitted when empty"
              }
            ]
          },
          {
            "id": "s-api",
            "title": "API Invocation: api<FeedPage>()",
            "subtitle": "GET {apiOrigin}/api/v1/feed?search=…&sort=relevant&page=0&size=20",
            "role": "api",
            "verification": "static-verified",
            "edgeLabel": "HTTPS + HttpOnly cookie",
            "evidence": {
              "path": "src/lib/spring-api.ts",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/lib/spring-api.ts",
              "startLine": 32,
              "endLine": 95,
              "ref": "src/lib/spring-api.ts:32-95",
              "snippet": "  32 | export async function api<T>(path: string, method = \"GET\", body?: unknown): Promise<T> {\n  33 |   // Check the following condition before continuing.\n  34 |   if (!apiOrigin) throw new ApiFailure(503, \"No API address is configured.\");\n  35 |   // Fetch a fresh token before every mutation, including login/register. Spring validates the echoed header.\n  36 |   // Check the following condition before continuing.\n  37 |   if (method !== \"GET\") {\n  38 |     // Send and accept the HttpOnly session cookies without reading them in JavaScript.\n  39 |     const response = await fetch(`${apiOrigin}/api/v1/auth/csrf`, { credentials: \"include\" });\n  40 |     // Check the following condition before continuing.\n  41 |     if (!response.ok)\n  42 |       // Stop this operation with the specified validation or service error.\n  43 |       throw new ApiFailure(response.status, \"Unable to establish a secure request.\");\n  44 |     // Assign the computed value to csrf for use in the following steps.\n  45 |     csrf = ((await response.json()) as { token: string }).token;\n  46 |     // Close the preceding block or object.\n  47 |   }\n  48 |   // Calculate or store response for the following steps.\n  49 |   let response: Response;\n  50 |   // Start work whose failures are handled by the following catch block.\n  51 |   try {\n  52 |     // Send the HTTP request to the separately hosted Spring Boot API.\n  53 |     response = await fetch(`${apiOrigin}/api/v1${path}`, {\n  54 |       // Pass method to the surrounding call or object.\n  55 |       method,\n  56 |       // Send and accept the HttpOnly session cookies without reading them in JavaScript.\n  57 |       credentials: \"include\",\n  58 |       // Define the headers field, callback, or option in this contract.\n  59 |       headers: { \"Content-Type\": \"application/json\", ...(csrf ? { \"X-XSRF-TOKEN\": csrf } : {}) },\n  60 |       // Continue the operation on  using the shown method or property.\n  61 |       ...(body === undefined ? {} : { body: JSON.stringify(body) }),\n  62 |       // Close the preceding block or object.\n  63 |     });\n  64 |     // Continue the surrounding expression with `} catch {`.\n  65 |   } catch {\n ... | (truncated at 34 lines; see src/lib/spring-api.ts:32-95)"
            },
            "details": [
              "GET skips the /api/v1/auth/csrf fetch (only method !== \"GET\" requests a fresh CSRF token).",
              "Sends credentials: \"include\" so the browser attaches HttpOnly cookie devpulse_session without JS reading it.",
              "Sends Content-Type: application/json (and X-XSRF-TOKEN only if a cached module-level csrf token exists).",
              "No AbortController is passed: Dashboard relies on a boolean `active` cleanup flag to ignore stale responses."
            ]
          },
          {
            "id": "s-security",
            "title": "Security Chain: SecurityConfig + JwtFilter",
            "subtitle": "CORS → JwtFilter → authorizeHttpRequests",
            "role": "api",
            "verification": "static-verified",
            "edgeLabel": "sets UUID principal",
            "evidence": {
              "path": "backend/src/main/java/com/devpulse/JwtFilter.java",
              "absPath": "C:/Users/Admin/Documents/DevPulse/backend/src/main/java/com/devpulse/JwtFilter.java",
              "startLine": 40,
              "endLine": 88,
              "ref": "backend/src/main/java/com/devpulse/JwtFilter.java:40-88",
              "snippet": "  40 | protected void doFilterInternal(\n  41 |   // Continue the surrounding expression with `HttpServletRequest req,`.\n  42 |   HttpServletRequest req,\n  43 |   // Continue the surrounding expression with `HttpServletResponse res,`.\n  44 |   HttpServletResponse res,\n  45 |   // Continue the surrounding expression with `FilterChain chain`.\n  46 |   FilterChain chain\n  47 | // Continue the surrounding expression with `) throws ServletException, IOException {`.\n  48 | ) throws ServletException, IOException {\n  49 |   // Check the following condition before continuing.\n  50 |   if (req.getCookies() != null) for (var cookie : req.getCookies())\n  51 |     // Check the following condition before continuing.\n  52 |     if (cookie.getName().equals(\"devpulse_session\")) {\n  53 |       // Start work whose failures are handled by the following catch block.\n  54 |       try {\n  55 |         // Unique identifier used to address this record.\n  56 |         var id = jwt.validate(cookie.getValue());\n  57 |         // Calculate or store auth for the following steps.\n  58 |         var auth = new UsernamePasswordAuthenticationToken(\n  59 |           // Pass id to the surrounding call or object.\n  60 |           id,\n  61 |           // Pass null to the surrounding call or object.\n  62 |           null,\n  63 |           // Pass jwt to the surrounding call or object.\n  64 |           jwt\n  65 |             // Continue the operation on  using the shown method or property.\n  66 |             .roles(id)\n  67 |             // Apply stream to the preceding result to build the next value.\n  68 |             .stream()\n  69 |             // Apply map to the preceding result to build the next value.\n ... | (truncated at 30 lines; see backend/src/main/java/com/devpulse/JwtFilter.java:40-88)"
            },
            "details": [
              "SecurityConfig.java:125-159 requires an authenticated session for /api/v1/feed (401 JSON if missing/invalid).",
              "JwtFilter reads devpulse_session cookie, validates HMAC signature + issuer=\"devpulse\" + auth_sessions row (expires_at > now()) via JwtService.validate().",
              "Loads fresh roles from user_roles and stores UUID principal in SecurityContextHolder."
            ]
          },
          {
            "id": "s-controller",
            "title": "Controller: ContentController.feed()",
            "subtitle": "GET /api/v1/feed · ContentController.java:36-119",
            "role": "api",
            "verification": "static-verified",
            "edgeLabel": "delegates to service",
            "evidence": {
              "path": "backend/src/main/java/com/devpulse/ContentController.java",
              "absPath": "C:/Users/Admin/Documents/DevPulse/backend/src/main/java/com/devpulse/ContentController.java",
              "startLine": 36,
              "endLine": 119,
              "ref": "backend/src/main/java/com/devpulse/ContentController.java:36-119",
              "snippet": "  36 | @GetMapping({\n  37 |   // Supply this literal value to the surrounding call or catalogue entry.\n  38 |   \"/feed\",\n  39 |   // Supply this literal value to the surrounding call or catalogue entry.\n  40 |   \"/search\",\n  41 |   // Supply this literal value to the surrounding call or catalogue entry.\n  42 |   \"/saved\",\n  43 |   // Supply this literal value to the surrounding call or catalogue entry.\n  44 |   \"/history\",\n  45 |   // Supply this literal value to the surrounding call or catalogue entry.\n  46 |   \"/github/repositories\",\n  47 |   // Supply this literal value to the surrounding call or catalogue entry.\n  48 |   \"/releases\",\n  49 |   // Supply this literal value to the surrounding call or catalogue entry.\n  50 |   \"/security\",\n  51 | // Close the preceding block or object.\n  52 | })\n  53 | // Continue the operation on ContentService using the shown method or property.\n  54 | ContentService.Page feed(\n  55 |   // Continue the surrounding expression with `Authentication a,`.\n  56 |   Authentication a,\n  57 |   // Continue the operation on jakarta using the shown method or property.\n  58 |   jakarta.servlet.http.HttpServletRequest req,\n  59 |   // Validate or bind the following value using RequestParam.\n  60 |   @RequestParam(defaultValue = \"\") String search,\n  61 |   // Validate or bind the following value using RequestParam.\n  62 |   @RequestParam(required = false) String category,\n  63 |   // Validate or bind the following value using RequestParam.\n  64 |   @RequestParam(required = false) String source,\n  65 |   // Validate or bind the following value using RequestParam.\n  66 |   @RequestParam(defaultValue = \"false\") boolean important,\n  67 |   // Validate or bind the following value using RequestParam.\n  68 |   @RequestParam(defaultValue = \"relevant\") String sort,\n  69 |   // Validate or bind the following value using RequestParam.\n ... | (truncated at 34 lines; see backend/src/main/java/com/devpulse/ContentController.java:36-119)"
            },
            "details": [
              "Shared handler maps /feed, /search, /saved, /history, /github/repositories, /releases, and /security.",
              "Extracts UUID principal from Authentication, binds @RequestParam values, derives category override from URI suffix when applicable.",
              "Note: Dashboard calls /feed?search=..., NOT /search (both invoke the exact same ContentService.feed method)."
            ]
          },
          {
            "id": "s-service",
            "title": "Service: ContentService.feed()",
            "subtitle": "PreferenceService + SQL filters + RelevanceService",
            "role": "dependency",
            "verification": "static-verified",
            "edgeLabel": "queries PostgreSQL",
            "evidence": {
              "path": "backend/src/main/java/com/devpulse/ContentService.java",
              "absPath": "C:/Users/Admin/Documents/DevPulse/backend/src/main/java/com/devpulse/ContentService.java",
              "startLine": 128,
              "endLine": 220,
              "ref": "backend/src/main/java/com/devpulse/ContentService.java:128-220",
              "snippet": " 128 | ) throw new IllegalArgumentException(\"Invalid pagination or sorting\");\n 129 | // Load the viewer's preferences and related-topic set once for this list.\n 130 | // Calculate or store p for the following steps.\n 131 | var p = preferences.get(user);\n 132 | // Calculate or store related for the following steps.\n 133 | var related = preferences.related(p.technologies());\n 134 | // Calculate or store params for the following steps.\n 135 | var params = new ArrayList<Object>();\n 136 | // Calculate or store sql for the following steps.\n 137 | var sql = new StringBuilder(\n 138 |   // Read content items.\n 139 |   \"SELECT c.*,s.name AS source_name FROM content_items c JOIN content_sources s ON s.id=c.source_id WHERE TRUE\"\n 140 | // Close the preceding argument list.\n 141 | );\n 142 | // EXISTS filters avoid duplicate content rows and isolate saved/history ownership.\n 143 | // Check the following condition before continuing.\n 144 | if (saved) {\n 145 |   // Continue the operation on sql using the shown method or property.\n 146 |   sql.append(\n 147 |     // Read user saved content using bound parameters rather than concatenating user input.\n 148 |     \" AND EXISTS(SELECT 1 FROM user_saved_content b WHERE b.content_id=c.id AND b.user_id=?)\"\n 149 |   // Close the preceding argument list.\n 150 |   );\n 151 |   // Continue the operation on params using the shown method or property.\n 152 |   params.add(user);\n 153 | // Close the preceding block or object.\n 154 | }\n 155 | // Check the following condition before continuing.\n 156 | if (history) {\n 157 |   // Continue the operation on sql using the shown method or property.\n 158 |   sql.append(\n 159 |     // Read user read history using bound parameters rather than concatenating user input.\n 160 |     \" AND EXISTS(SELECT 1 FROM user_read_history h WHERE h.content_id=c.id AND h.user_id=?)\"\n 161 |   // Close the preceding argument list.\n 162 |   );\n 163 |   // Continue the operation on params using the shown method or property.\n ... | (truncated at 36 lines; see backend/src/main/java/com/devpulse/ContentService.java:128-220)"
            },
            "details": [
              "Validates page >= 0, 1 <= size <= 100, sort in {relevant, latest, important}.",
              "Loads viewer preferences via PreferenceService.get(user) and one-hop links via PreferenceService.related(p.technologies()).",
              "Splits search on \\s+, escapes \\, %, _, and appends parameterized ILIKE checks across title, description, source name, and content_technology_tags/technologies.",
              "Bounds candidate window to ORDER BY c.published_at DESC LIMIT 1000 before Java scoring."
            ]
          },
          {
            "id": "s-db",
            "title": "Database: PostgreSQL (parameterized JDBC)",
            "subtitle": "V1__foundation.sql · JdbcTemplate.queryForList",
            "role": "api",
            "verification": "static-verified",
            "edgeLabel": "rows → Java scoring",
            "evidence": {
              "path": "backend/src/main/resources/db/migration/V1__foundation.sql",
              "absPath": "C:/Users/Admin/Documents/DevPulse/backend/src/main/resources/db/migration/V1__foundation.sql",
              "startLine": 10,
              "endLine": 24,
              "ref": "backend/src/main/resources/db/migration/V1__foundation.sql:10-24",
              "snippet": "  10 | CREATE TABLE related_technologies (technology_id BIGINT REFERENCES technologies ON DELETE CASCADE, related_id BIGINT REFERENCES technologies ON DELETE CASCADE, PRIMARY KEY(technology_id,related_id));\n  11 | CREATE TABLE user_settings (user_id UUID PRIMARY KEY REFERENCES users ON DELETE CASCADE, discovery VARCHAR(20) NOT NULL DEFAULT 'strict' CHECK(discovery IN ('strict','related','explore')), experience VARCHAR(20) NOT NULL DEFAULT 'Intermediate', updated_at TIMESTAMPTZ NOT NULL DEFAULT now());\n  12 | CREATE TABLE user_technology_preferences (user_id UUID REFERENCES users ON DELETE CASCADE, technology_id BIGINT REFERENCES technologies ON DELETE CASCADE, priority BOOLEAN NOT NULL DEFAULT false, paused BOOLEAN NOT NULL DEFAULT false, PRIMARY KEY(user_id,technology_id));\n  13 | CREATE TABLE user_keywords (user_id UUID REFERENCES users ON DELETE CASCADE, keyword VARCHAR(100) NOT NULL, PRIMARY KEY(user_id,keyword));\n  14 | CREATE TABLE content_sources (id BIGSERIAL PRIMARY KEY, name VARCHAR(120) UNIQUE NOT NULL, type VARCHAR(30) NOT NULL, url TEXT NOT NULL, technology VARCHAR(120), enabled BOOLEAN NOT NULL DEFAULT true, last_synced_at TIMESTAMPTZ);\n  15 | CREATE TABLE content_items (id UUID PRIMARY KEY, title VARCHAR(1000) NOT NULL, description TEXT NOT NULL, canonical_url TEXT UNIQUE NOT NULL, fingerprint VARCHAR(64) UNIQUE NOT NULL, source_id BIGINT NOT NULL REFERENCES content_sources, published_at TIMESTAMPTZ NOT NULL, category VARCHAR(30) NOT NULL, author VARCHAR(255), important BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL DEFAULT now());\n  16 | CREATE INDEX content_date_idx ON content_items(published_at DESC);\n  17 | CREATE INDEX content_category_idx ON content_items(category, published_at DESC);\n  18 | CREATE INDEX content_search_idx ON content_items USING gin(to_tsvector('english',title || ' ' || description));\n  19 | CREATE TABLE content_technology_tags (content_id UUID REFERENCES content_items ON DELETE CASCADE, technology_id BIGINT REFERENCES technologies ON DELETE CASCADE, PRIMARY KEY(content_id,technology_id));\n  20 | CREATE INDEX content_tags_tech_idx ON content_technology_tags(technology_id,content_id);\n  21 | CREATE TABLE user_saved_content (user_id UUID REFERENCES users ON DELETE CASCADE, content_id UUID REFERENCES content_items ON DELETE CASCADE, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(user_id,content_id));\n  22 | CREATE TABLE user_read_history (user_id UUID REFERENCES users ON DELETE CASCADE, content_id UUID REFERENCES content_items ON DELETE CASCADE, viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(user_id,content_id));\n  23 | CREATE TABLE github_repositories (content_id UUID PRIMARY KEY REFERENCES content_items ON DELETE CASCADE, full_name VARCHAR(255) NOT NULL, language VARCHAR(100), stars BIGINT NOT NULL, forks BIGINT NOT NULL, updated_at TIMESTAMPTZ NOT NULL);\n  24 | CREATE TABLE technology_releases (content_id UUID PRIMARY KEY REFERENCES content_items ON DELETE CASCADE, technology VARCHAR(120) NOT NULL, version VARCHAR(255) NOT NULL);"
            },
            "details": [
              "Primary search tables: content_items, content_sources, content_technology_tags, technologies.",
              "Preference tables: user_settings, user_technology_preferences, user_keywords, related_technologies.",
              "Per-candidate enrichment in ContentService.map(): content_technology_tags, github_repositories, technology_releases (N+1 queries per candidate row).",
              "Session check in JwtService: auth_sessions, user_roles."
            ]
          },
          {
            "id": "s-score",
            "title": "Ranking & Slice: RelevanceService.score()",
            "subtitle": "Score → exclude (-1) → sort → subList(page)",
            "role": "dependency",
            "verification": "static-verified",
            "edgeLabel": "returns Page DTO",
            "evidence": {
              "path": "backend/src/main/java/com/devpulse/RelevanceService.java",
              "absPath": "C:/Users/Admin/Documents/DevPulse/backend/src/main/java/com/devpulse/RelevanceService.java",
              "startLine": 22,
              "endLine": 77,
              "ref": "backend/src/main/java/com/devpulse/RelevanceService.java:22-77",
              "snippet": "  22 | public double score(\n  23 |   // Technology names used for matching and display.\n  24 |   List<String> tags,\n  25 |   // Calculate or store text for the following steps.\n  26 |   String text,\n  27 |   // Calculate or store date for the following steps.\n  28 |   Instant date,\n  29 |   // Whether the source item deserves priority attention.\n  30 |   boolean important,\n  31 |   // Continue the operation on PreferenceService using the shown method or property.\n  32 |   PreferenceService.Preferences p,\n  33 |   // Continue the surrounding expression with `Set<String> related,`.\n  34 |   Set<String> related,\n  35 |   // Calculate or store now for the following steps.\n  36 |   Instant now\n  37 | // Continue the surrounding expression with `) {`.\n  38 | ) {\n  39 |   // Calculate or store matched for the following steps.\n  40 |   long matched = tags.stream().filter(p.technologies()::contains).count();\n  41 |   // Calculate or store keyword for the following steps.\n  42 |   boolean keyword = p\n  43 |     // Continue the operation on  using the shown method or property.\n  44 |     .keywords()\n  45 |     // Apply stream to the preceding result to build the next value.\n  46 |     .stream()\n  47 |     // Continue the operation on  using the shown method or property.\n  48 |     .anyMatch(k -> text.toLowerCase(Locale.ROOT).contains(k.toLowerCase(Locale.ROOT)));\n  49 |   // Calculate or store nearby for the following steps.\n  50 |   boolean nearby = tags.stream().anyMatch(related::contains);\n  51 |   // Strict accepts direct or keyword matches; related additionally accepts one-hop topic matches.\n  52 |   // Check the following condition before continuing.\n  53 |   if (p.discovery().equals(\"strict\") && matched == 0 && !keyword) return -1;\n ... | (truncated at 32 lines; see backend/src/main/java/com/devpulse/RelevanceService.java:22-77)"
            },
            "details": [
              "Strict mode excludes items (-1) with zero direct tag match and zero keyword match; Related adds one-hop topics; Explore allows all.",
              "Weights: +50/direct tag, +30/priority tag, +25/keyword hit, +10/related tag, +15/important, +max(0, 20 − daysOld).",
              "Builds Item DTOs (with demo=false, relevance, deterministic why string) and slices Page(items, page, size, scored.size())."
            ]
          },
          {
            "id": "s-response",
            "title": "Response & Error Handling",
            "subtitle": "FeedPage JSON → setLiveItems / setTotal (or setLiveError)",
            "role": "response",
            "verification": "static-verified",
            "edgeLabel": "updates Dashboard state",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 347,
              "endLine": 382,
              "ref": "src/components/devpulse-dashboard.tsx:347-382",
              "snippet": " 347 |     : // Use this value when the preceding condition is false.\n 348 |       api<FeedPage>(`${path}?${query}`).then((data) => {\n 349 |         // Check the following condition before continuing.\n 350 |         if (active) {\n 351 |           // Update live items so React refreshes the affected view.\n 352 |           setLiveItems(data.items);\n 353 |           // Update total so React refreshes the affected view.\n 354 |           setTotal(data.total);\n 355 |           // Close the preceding block or object.\n 356 |         }\n 357 |         // Close the preceding block or object.\n 358 |       });\n 359 | // On a live failure clear live rows and show the error. Never substitute illustrative samples.\n 360 | // Start the asynchronous operation; the attached handlers process its result and errors.\n 361 | void task\n 362 |   // Handle a failure from the preceding operation without pretending it succeeded.\n 363 |   .catch((e) => {\n 364 |     // Check the following condition before continuing.\n 365 |     if (active) {\n 366 |       // Update live items so React refreshes the affected view.\n 367 |       setLiveItems([]);\n 368 |       // Update the visible status or failure message with this result.\n 369 |       setLiveError(e instanceof Error ? e.message : \"Unable to load updates.\");\n 370 |       // Close the preceding block or object.\n 371 |     }\n 372 |     // Close the preceding block or object.\n 373 |   })\n 374 |   // Run cleanup whether the preceding operation succeeds or fails.\n ... | (truncated at 28 lines; see src/components/devpulse-dashboard.tsx:347-382)"
            },
            "branch": {
              "kind": "error",
              "label": "On rejection (network / 401 / 4xx / 5xx)",
              "node": {
                "id": "s-error-path",
                "title": "Error Path: ApiFailure",
                "subtitle": "setLiveItems([]) · setLiveError(message)",
                "role": "api",
                "verification": "static-verified",
                "evidence": {
                  "path": "src/components/devpulse-dashboard.tsx",
                  "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
                  "startLine": 347,
                  "endLine": 382,
                  "ref": "src/components/devpulse-dashboard.tsx:347-382",
                  "snippet": " 347 |     : // Use this value when the preceding condition is false.\n 348 |       api<FeedPage>(`${path}?${query}`).then((data) => {\n 349 |         // Check the following condition before continuing.\n 350 |         if (active) {\n 351 |           // Update live items so React refreshes the affected view.\n 352 |           setLiveItems(data.items);\n 353 |           // Update total so React refreshes the affected view.\n 354 |           setTotal(data.total);\n 355 |           // Close the preceding block or object.\n 356 |         }\n 357 |         // Close the preceding block or object.\n 358 |       });\n 359 | // On a live failure clear live rows and show the error. Never substitute illustrative samples.\n 360 | // Start the asynchronous operation; the attached handlers process its result and errors.\n 361 | void task\n 362 |   // Handle a failure from the preceding operation without pretending it succeeded.\n 363 |   .catch((e) => {\n 364 |     // Check the following condition before continuing.\n 365 |     if (active) {\n 366 |       // Update live items so React refreshes the affected view.\n 367 |       setLiveItems([]);\n 368 |       // Update the visible status or failure message with this result.\n 369 |       setLiveError(e instanceof Error ? e.message : \"Unable to load updates.\");\n 370 |       // Close the preceding block or object.\n 371 |     }\n 372 |     // Close the preceding block or object.\n 373 |   })\n 374 |   // Run cleanup whether the preceding operation succeeds or fails.\n ... | (truncated at 28 lines; see src/components/devpulse-dashboard.tsx:347-382)"
                },
                "details": [
                  "api() throws ApiFailure with HTTP status and JSON message (403 also clears cached csrf token).",
                  "Dashboard catch block clears liveItems (never substitutes sampleContent) and renders <p role=\"alert\">.",
                  "finally block sets fetching=false if effect is still active."
                ]
              }
            },
            "details": [
              "api() parses JSON text as FeedPage { items, page, size, total } (returns undefined on 204 or empty body).",
              "If `active` is still true: setLiveItems(data.items) and setTotal(data.total)."
            ]
          },
          {
            "id": "s-ui-return",
            "title": "UI Destination: Feed List Re-render",
            "subtitle": "ArticleCard list + count label + pagination",
            "role": "response",
            "verification": "runtime-verified",
            "isReturn": true,
            "returnToCallout": "article-card",
            "edgeLabel": "re-renders UI region",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 996,
              "endLine": 1007,
              "ref": "src/components/devpulse-dashboard.tsx:996-1007",
              "snippet": " 996 | </div>\n 997 | {/* Require this condition as well as the preceding condition. */}\n 998 | {fetching && <p className=\"page-subtitle py-5\">Loading updates…</p>}\n 999 | {/* Define the callback used by the surrounding render or operation. */}\n1000 | {items.map((item) => (\n1001 |   // Render ArticleCard for this part of the workspace.\n1002 |   <ArticleCard key={item.id} item={item} onOpen={() => open(item)} />\n1003 |   // Close the preceding block or object.\n1004 | ))}\n1005 | {/* Require this condition as well as the preceding condition. */}\n1006 | {items.length === 0 && !fetching && !liveError && (\n1007 |   // Render div for this part of the workspace."
            },
            "details": [
              "items[] drives <span className=\"count-label\">{items.length}</span> and items.map(item => <ArticleCard key={item.id} />).",
              "Empty array renders .empty-state with Clear filters button.",
              "In live mode, right-rail Worth your attention & Recently viewed also update because both filter `liveItems`."
            ]
          }
        ]
      }
    },
    "topbar-header": {
      "title": "Topbar Header — Structure & Control Flow",
      "subtitle": "Persistent header housing mobile nav toggle, Search Input, workspace mode indicator, Notifications modal trigger, and Settings link.",
      "structure": {
        "parent": {
          "name": "Dashboard (<div.min-w-0>)",
          "ref": "src/components/devpulse-dashboard.tsx:612",
          "role": "component"
        },
        "current": {
          "name": "Topbar (<header.topbar>)",
          "ref": "src/components/devpulse-dashboard.tsx:614-690",
          "role": "component"
        },
        "children": [
          {
            "name": "Button (mobile menu)",
            "ref": "devpulse-dashboard.tsx:616-632",
            "note": "toggles mobile sidebar <=700px",
            "role": "trigger"
          },
          {
            "name": "Search Input (.search-box)",
            "ref": "devpulse-dashboard.tsx:634-662",
            "note": "select in Level 1 for full flow",
            "role": "trigger"
          },
          {
            "name": "Status indicator",
            "ref": "devpulse-dashboard.tsx:666-672",
            "note": "Live vs Preview workspace",
            "role": "component"
          },
          {
            "name": "IconButton (Notifications)",
            "ref": "devpulse-dashboard.tsx:676-681",
            "note": "opens empty preview modal",
            "role": "trigger"
          },
          {
            "name": "Link (/settings)",
            "ref": "devpulse-dashboard.tsx:683-686",
            "note": "navigates to Settings route",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "useDevPulse()",
            "ref": "src/components/devpulse-context.tsx:364-372",
            "edge": "reads state.live, state.search",
            "role": "dependency"
          },
          {
            "name": "Button",
            "ref": "src/components/ui/button.tsx:39-49",
            "edge": "shared UI primitive",
            "role": "dependency"
          },
          {
            "name": "Modal (Notifications)",
            "ref": "devpulse-dashboard.tsx:1510-1525",
            "edge": "rendered when modal===\"notifications\"",
            "role": "component"
          }
        ],
        "propsAndState": [
          "Local state: mobile boolean, modal state (\"notifications\")",
          "Shared state: state.live, state.search, state.setSearch",
          "Doc discrepancy: docs/CODE_FLOW.md mentions an 'account menu' in Topbar, which does not exist in code."
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "tb-render",
            "title": "UI Element: Topbar",
            "subtitle": "<header className=\"topbar\">",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user clicks Bell",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 614,
              "endLine": 690,
              "ref": "src/components/devpulse-dashboard.tsx:614-690",
              "snippet": " 614 | <header className=\"topbar\">\n 615 |   {/* Render Button for this part of the workspace. */}\n 616 |   <Button\n 617 |     // Select the existing button appearance.\n 618 |     variant=\"ghost\"\n 619 |     // Select the existing control or icon size.\n 620 |     size=\"icon\"\n 621 |     // Apply the shared visual styles without changing the data.\n 622 |     className=\"mobile-menu\"\n 623 |     // Name this control for assistive technology.\n 624 |     aria-label=\"Open navigation\"\n 625 |     // Update mobile so React refreshes the affected view.\n 626 |     onClick={() => setMobile(!mobile)}\n 627 |     // Close the preceding argument list.\n 628 |   >\n 629 |     {/* Render Menu for this part of the workspace. */}\n 630 |     <Menu />\n 631 |     {/* Close the Button element. */}\n 632 |   </Button>\n 633 |   {/* Render div for this part of the workspace. */}\n 634 |   <div className=\"search-box\">\n 635 |     {/* Render Search for this part of the workspace. */}\n 636 |     <Search size={17} />\n 637 |     {/* Render input for this part of the workspace. */}\n 638 |     <input\n 639 |       // Name this control for assistive technology.\n 640 |       aria-label=\"Search updates\"\n 641 |       // Pass the placeholder option to this element.\n 642 |       placeholder=\"Search updates, technologies, and more…\"\n 643 |       // Display the current state value in this control.\n ... | (truncated at 30 lines; see src/components/devpulse-dashboard.tsx:614-690)"
            },
            "details": [
              "Renders mobile menu button, search box, mode indicator dot, bell button, and settings link."
            ]
          },
          {
            "id": "tb-notif-click",
            "title": "Event Handler: Bell IconButton",
            "subtitle": "onClick={() => setModal(\"notifications\")}",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "updates local modal",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1510,
              "endLine": 1525,
              "ref": "src/components/devpulse-dashboard.tsx:1510-1525",
              "snippet": "1510 | {modal === \"notifications\" && (\n1511 |   // Update modal so React refreshes the affected view.\n1512 |   <Modal title=\"Notifications\" onClose={() => setModal(null)}>\n1513 |     {/* Render div for this part of the workspace. */}\n1514 |     <div className=\"empty-state border-0\">\n1515 |       {/* Render Bell for this part of the workspace. */}\n1516 |       <Bell className=\"mx-auto text-muted-foreground\" />\n1517 |       {/* Render h2 for this part of the workspace. */}\n1518 |       <h2>A little quiet is a good thing.</h2>\n1519 |       {/* Render p for this part of the workspace. */}\n1520 |       <p className=\"page-subtitle\">There are no live notifications in this preview.</p>\n1521 |       {/* Close the div element. */}\n1522 |     </div>\n1523 |     {/* Close the Modal element. */}\n1524 |   </Modal>\n1525 |   // Close the preceding block or object."
            },
            "details": [
              "Sets local modal state to \"notifications\"; makes zero HTTP requests."
            ]
          },
          {
            "id": "tb-backend-gap",
            "title": "Unresolved: Live Notifications Endpoint",
            "subtitle": "GET /api/v1/notifications returns List.of()",
            "role": "api",
            "verification": "unresolved",
            "edgeLabel": "not wired to UI",
            "evidence": {
              "path": "backend/src/main/java/com/devpulse/ContentController.java",
              "absPath": "C:/Users/Admin/Documents/DevPulse/backend/src/main/java/com/devpulse/ContentController.java",
              "startLine": 177,
              "endLine": 184,
              "ref": "backend/src/main/java/com/devpulse/ContentController.java:177-184",
              "snippet": " 177 |   @GetMapping(\"/notifications\")\n 178 |   // Continue the surrounding expression with `List<Object> notifications() {`.\n 179 |   List<Object> notifications() {\n 180 |     // Return the computed result to the caller.\n 181 |     return List.of();\n 182 |   // Close the preceding block or object.\n 183 |   }\n 184 | // Close the preceding block or object."
            },
            "details": [
              "ContentController.java:177-184 defines GET /api/v1/notifications returning an empty immutable list.",
              "No frontend call to /notifications exists anywhere in src/ (missing integration / placeholder endpoint)."
            ]
          },
          {
            "id": "tb-return",
            "title": "UI Destination: Notifications Modal",
            "subtitle": "Static text: \"There are no live notifications in this preview.\"",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "topbar-header",
            "details": [
              "Modal displays static empty state regardless of live or preview mode."
            ]
          }
        ]
      }
    },
    "sidebar-nav": {
      "title": "Main Navigation — Route Switching & Context Retention",
      "subtitle": "TanStack Router <Link> navigation that swaps only <Outlet /> while keeping DevPulseProvider mounted.",
      "structure": {
        "parent": {
          "name": "Sidebar (<aside.sidebar>)",
          "ref": "src/components/devpulse-dashboard.tsx:484-610",
          "role": "component"
        },
        "current": {
          "name": "Main Navigation (<nav>)",
          "ref": "src/components/devpulse-dashboard.tsx:496-537",
          "role": "component"
        },
        "children": [
          {
            "name": "10 <Link> route items",
            "ref": "devpulse-dashboard.tsx:121-143",
            "note": "/, /latest, /releases, /security, /github, /tutorials, /digest, /saved, /ask, /chat",
            "role": "component"
          },
          {
            "name": "Saved count badge",
            "ref": "devpulse-dashboard.tsx:516-520",
            "note": "state.saved.length > 0",
            "role": "response"
          },
          {
            "name": "For You active dot",
            "ref": "devpulse-dashboard.tsx:522-529",
            "note": "indicator span",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "routes[] constant",
            "ref": "devpulse-dashboard.tsx:121-143",
            "edge": "static route config",
            "role": "dependency"
          },
          {
            "name": "DevPulseProvider",
            "ref": "src/routes/__root.tsx:256-261",
            "edge": "survives route swaps",
            "role": "dependency"
          },
          {
            "name": "Link (@tanstack/react-router)",
            "ref": "devpulse-dashboard.tsx:5",
            "edge": "client navigation",
            "role": "dependency"
          }
        ],
        "propsAndState": [
          "Active class determined by `view === title`",
          "onClick closes mobile drawer: setMobile(false)",
          "Saved counter reads shared state.saved.length"
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "sn-ui",
            "title": "UI Element: Navigation Link",
            "subtitle": "routes.map(<Link to={path}>)",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user clicks route",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 495,
              "endLine": 537,
              "ref": "src/components/devpulse-dashboard.tsx:495-537",
              "snippet": " 495 | {/* Render nav for this part of the workspace. */}\n 496 | <nav aria-label=\"Main navigation\">\n 497 |   {/* Define the callback used by the surrounding render or operation. */}\n 498 |   {routes.map(({ title, path, icon: Icon }) => (\n 499 |     // Render Link for this part of the workspace.\n 500 |     <Link\n 501 |       // Give React a stable identity when rendering this list.\n 502 |       key={path}\n 503 |       // Pass the to option to this element.\n 504 |       to={path}\n 505 |       // Update mobile so React refreshes the affected view.\n 506 |       onClick={() => setMobile(false)}\n 507 |       // Apply the shared visual styles without changing the data.\n 508 |       className={`nav-item ${view === title ? \"active\" : \"\"}`}\n 509 |       // Close the preceding argument list.\n 510 |     >\n 511 |       {/* Render Icon for this part of the workspace. */}\n 512 |       <Icon />\n 513 |       {/* Render span for this part of the workspace. */}\n 514 |       <span>{title}</span>\n 515 |       {/* Require this condition as well as the preceding condition. */}\n 516 |       {title === \"Saved\" && state.saved.length > 0 && (\n 517 |         // Render span for this part of the workspace.\n 518 |         <span className=\"nav-count\">{state.saved.length}</span>\n 519 |         // Close the preceding block or object.\n 520 |       )}\n 521 |       {/* Require this condition as well as the preceding condition. */}\n 522 |       {title === \"For You\" && (\n 523 |         // Render span for this part of the workspace.\n 524 |         <span className=\"nav-count\">\n ... | (truncated at 30 lines; see src/components/devpulse-dashboard.tsx:495-537)"
            },
            "details": [
              "10 links rendered in captured screenshot; /ask and /chat lead to separate AI pages outside Dashboard."
            ]
          },
          {
            "id": "sn-router",
            "title": "Client Navigation: TanStack Router",
            "subtitle": "Swaps <Outlet /> inside __root.tsx",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "preserves provider",
            "evidence": {
              "path": "src/routes/__root.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/routes/__root.tsx",
              "startLine": 247,
              "endLine": 266,
              "ref": "src/routes/__root.tsx:247-266",
              "snippet": " 247 | function RootComponent() {\n 248 |   // Continue the operation on const { queryClient } = Route using the shown method or property.\n 249 |   const { queryClient } = Route.useRouteContext();\n 250 | \n 251 |   // Begin the value returned by this function.\n 252 |   return (\n 253 |     // Render QueryClientProvider for this part of the workspace.\n 254 |     <QueryClientProvider client={queryClient}>\n 255 |       {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}\n 256 |       {/* Render DevPulseProvider for this part of the workspace. */}\n 257 |       <DevPulseProvider>\n 258 |         {/* Render Outlet for this part of the workspace. */}\n 259 |         <Outlet />\n 260 |         {/* Close the DevPulseProvider element. */}\n 261 |       </DevPulseProvider>\n 262 |       {/* Close the QueryClientProvider element. */}\n 263 |     </QueryClientProvider>\n 264 |     // Close the preceding argument list.\n 265 |   );\n 266 |   // Close the preceding block or object."
            },
            "details": [
              "RootComponent stays mounted so DevPulseProvider keeps account, preferences, saved IDs, history IDs, and search."
            ]
          },
          {
            "id": "sn-leaf",
            "title": "Leaf Route Re-mounts Dashboard",
            "subtitle": "e.g., index.tsx passes default view=\"For You\"",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "sidebar-nav",
            "evidence": {
              "path": "src/routes/index.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/routes/index.tsx",
              "startLine": 47,
              "endLine": 53,
              "ref": "src/routes/index.tsx:47-53",
              "snippet": "  47 | // The home leaf selects the default personalized view; __root supplies its shared workspace state.\n  48 | // Define Index and the inputs used by this part of the application.\n  49 | function Index() {\n  50 |   // Return the computed result to the caller.\n  51 |   return <Dashboard />;\n  52 |   // Close the preceding block or object.\n  53 | }"
            },
            "details": [
              "Specialized routes pass view prop (e.g., Releases, Security, Saved); Dashboard resets page=0 and re-runs feed effect in live mode."
            ]
          }
        ]
      }
    },
    "sidebar-following": {
      "title": "Following Filters — Quick Topic Search",
      "subtitle": "Toggles followed technologies as the shared search filter and opens topic management.",
      "structure": {
        "parent": {
          "name": "Sidebar (<aside.sidebar>)",
          "ref": "src/components/devpulse-dashboard.tsx:484-610",
          "role": "component"
        },
        "current": {
          "name": "Following section",
          "ref": "src/components/devpulse-dashboard.tsx:539-573",
          "role": "dependency"
        },
        "children": [
          {
            "name": "IconButton (+ Add technologies)",
            "ref": "devpulse-dashboard.tsx:542",
            "note": "setModal(\"topics\")",
            "role": "trigger"
          },
          {
            "name": "Top 5 Topic <Button>s",
            "ref": "devpulse-dashboard.tsx:546-564",
            "note": "state.topics.slice(0, 5)",
            "role": "trigger"
          },
          {
            "name": "Link (/technologies)",
            "ref": "devpulse-dashboard.tsx:566-572",
            "note": "Manage technologies page",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "useDevPulse()",
            "ref": "src/components/devpulse-context.tsx:364-372",
            "edge": "topics, search, setSearch",
            "role": "dependency"
          },
          {
            "name": "Button",
            "ref": "src/components/ui/button.tsx:39-49",
            "edge": "ghost variant",
            "role": "dependency"
          }
        ],
        "propsAndState": [
          "Displays first 5 entries of state.topics (starter: Java, Spring Boot, PostgreSQL, Docker, Generative AI)",
          "Toggle rule: state.search === topic ? \"\" : topic"
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "sf-ui",
            "title": "UI Element: Following Topic Button",
            "subtitle": "Java · Spring Boot · PostgreSQL · Docker · Generative AI",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user clicks topic",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 539,
              "endLine": 573,
              "ref": "src/components/devpulse-dashboard.tsx:539-573",
              "snippet": " 539 |   {/* Display this label or explanatory text in the current view. */}\n 540 |   Following\n 541 |   {/* Update modal so React refreshes the affected view. */}\n 542 |   <IconButton icon={Plus} label=\"Add technologies\" onClick={() => setModal(\"topics\")} />\n 543 |   {/* Close the div element. */}\n 544 | </div>\n 545 | {/* Define the callback used by the surrounding render or operation. */}\n 546 | {state.topics.slice(0, 5).map((topic) => (\n 547 |   // Render Button for this part of the workspace.\n 548 |   <Button\n 549 |     // Select the existing button appearance.\n 550 |     variant=\"ghost\"\n 551 |     // Give React a stable identity when rendering this list.\n 552 |     key={topic}\n 553 |     // Apply the shared visual styles without changing the data.\n 554 |     className=\"justify-start text-muted-foreground h-9 px-3 text-xs\"\n 555 |     // Update search so React refreshes the affected view.\n 556 |     onClick={() => state.setSearch(state.search === topic ? \"\" : topic)}\n 557 |     // Close the preceding argument list.\n 558 |   >\n 559 |     {/* Render span for this part of the workspace. */}\n 560 |     <span className=\"topic-dot\" />\n 561 |     {/* Insert the value or conditional result of topic into this view. */}\n 562 |     {topic}\n 563 |     {/* Close the Button element. */}\n 564 |   </Button>\n 565 |   // Close the preceding block or object.\n 566 | ))}\n 567 | {/* Render Link for this part of the workspace. */}\n 568 | <Link to=\"/technologies\" className=\"nav-item text-xs\">\n ... | (truncated at 30 lines; see src/components/devpulse-dashboard.tsx:539-573)"
            },
            "details": [
              "Clicking an active topic clears search back to empty string."
            ]
          },
          {
            "id": "sf-handler",
            "title": "Event Handler: setSearch toggle",
            "subtitle": "state.setSearch(state.search === topic ? \"\" : topic)",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "triggers Search flow",
            "evidence": {
              "path": "src/components/devpulse-context.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-context.tsx",
              "startLine": 73,
              "endLine": 100,
              "ref": "src/components/devpulse-context.tsx:73-100",
              "snippet": "  73 | export function DevPulseProvider({ children }: { children: ReactNode }) {\n  74 |   // Create live state and its setLive updater; the argument is the initial value.\n  75 |   const [live, setLive] = useState(false);\n  76 |   // Create preferences state and its setPreferences updater; the argument is the initial value.\n  77 |   const [preferences, setPreferences] = useState<DevPulsePreferences>(initial);\n  78 |   // A ref lets event callbacks merge the latest preferences rather than an older render snapshot.\n  79 |   // Keep a stable mutable reference between renders without triggering another render.\n  80 |   const current = useRef(preferences);\n  81 |   // Continue the operation on current using the shown method or property.\n  82 |   current.current = preferences;\n  83 |   // Serialize preference writes so rapid checkbox changes reach the service in the same order.\n  84 |   // Keep a stable mutable reference between renders without triggering another render.\n  85 |   const queue = useRef(Promise.resolve());\n  86 |   // Create saved state and its setSaved updater; the argument is the initial value.\n  87 |   const [saved, setSaved] = useState<string[]>([]);\n  88 |   // Create history state and its setHistory updater; the argument is the initial value.\n  89 |   const [history, setHistory] = useState<string[]>([]);\n  90 |   // Create search state and its setSearch updater; the argument is the initial value.\n  91 |   const [search, setSearch] = useState(\"\");\n  92 |   // Create account state and its setAccount updater; the argument is the initial value.\n  93 |   const [account, setAccount] = useState<Account | null>(null);\n  94 |   // Create loading state and its setLoading updater; the argument is the initial value.\n  95 |   const [loading, setLoading] = useState(true);\n  96 |   // Create error state and its setError updater; the argument is the initial value.\n  97 |   const [error, setError] = useState(\"\");\n  98 |   // Create revision state and its setRevision updater; the argument is the initial value.\n  99 |   const [revision, setRevision] = useState(0);\n 100 |   // Restore session first; then read preferences/bookmarks/history in parallel. Only a 401 means signed out."
            },
            "details": [
              "Shares the exact same DevPulseProvider.search state as the Topbar Search Input."
            ]
          },
          {
            "id": "sf-return",
            "title": "UI Destination: Search Input & Feed",
            "subtitle": "Search box value reflects topic; feed filters",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "search-box",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 996,
              "endLine": 1007,
              "ref": "src/components/devpulse-dashboard.tsx:996-1007",
              "snippet": " 996 | </div>\n 997 | {/* Require this condition as well as the preceding condition. */}\n 998 | {fetching && <p className=\"page-subtitle py-5\">Loading updates…</p>}\n 999 | {/* Define the callback used by the surrounding render or operation. */}\n1000 | {items.map((item) => (\n1001 |   // Render ArticleCard for this part of the workspace.\n1002 |   <ArticleCard key={item.id} item={item} onOpen={() => open(item)} />\n1003 |   // Close the preceding block or object.\n1004 | ))}\n1005 | {/* Require this condition as well as the preceding condition. */}\n1006 | {items.length === 0 && !fetching && !liveError && (\n1007 |   // Render div for this part of the workspace."
            },
            "details": [
              "Both the Search Input value and ArticleCard feed update together (select Search Input for the full backend query trace)."
            ]
          }
        ]
      }
    },
    "customize-btn": {
      "title": "Customize Feed Action — Topics Modal & Preference Sync",
      "subtitle": "Primary action button on /: opens TechnologyPanel inside Modal and updates shared/persisted preferences.",
      "structure": {
        "parent": {
          "name": "Dashboard page header",
          "ref": "src/components/devpulse-dashboard.tsx:695-750",
          "role": "component"
        },
        "current": {
          "name": "Customize feed <Button>",
          "ref": "src/components/devpulse-dashboard.tsx:742-749",
          "role": "trigger"
        },
        "children": [
          {
            "name": "Modal (\"Make it your pulse\")",
            "ref": "devpulse-dashboard.tsx:1388-1406",
            "note": "renders when modal===\"topics\"",
            "role": "component"
          },
          {
            "name": "TechnologyPanel (compact)",
            "ref": "devpulse-dashboard.tsx:1865-2060",
            "note": "topics, priority, discovery, experience, keywords",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "updatePreferences()",
            "ref": "src/components/devpulse-context.tsx:175-209",
            "edge": "optimistic + queued PUT",
            "role": "api"
          },
          {
            "name": "springApi.putPreferences",
            "ref": "src/lib/spring-api.ts:137-139",
            "edge": "PUT /api/v1/preferences",
            "role": "api"
          },
          {
            "name": "Button",
            "ref": "src/components/ui/button.tsx:39-49",
            "edge": "outline sm variant",
            "role": "dependency"
          }
        ],
        "propsAndState": [
          "Note: no 'Send' action exists on /; Customize feed is the main header action.",
          "Live mode queues sequential PUT requests via queue.current Promise chain to preserve checkbox order."
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "cf-ui",
            "title": "UI Element: Customize feed",
            "subtitle": "Outline button top-right of workspace header",
            "role": "trigger",
            "verification": "runtime-verified",
            "edgeLabel": "onClick",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 741,
              "endLine": 750,
              "ref": "src/components/devpulse-dashboard.tsx:741-750",
              "snippet": " 741 |     {/* Render span for this part of the workspace. */}\n 742 |     <span className=\"hidden sm:inline\">Customize feed</span>\n 743 |     {/* Close the Button element. */}\n 744 |   </Button>\n 745 |   {/* Close the div element. */}\n 746 | </div>\n 747 | {/* Render div for this part of the workspace. */}\n 748 | <div className=\"preview-note\">\n 749 |   {/* Render CircleHelp for this part of the workspace. */}\n 750 |   <CircleHelp size={13} className=\"preview-dot\" />"
            },
            "details": [
              "Calls setModal(\"topics\") to open dialog; does not hit network on open."
            ]
          },
          {
            "id": "cf-modal",
            "title": "Dialog: Modal + TechnologyPanel",
            "subtitle": "role=\"dialog\" aria-modal=\"true\"",
            "role": "component",
            "verification": "static-verified",
            "edgeLabel": "checkbox / select change",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1388,
              "endLine": 1406,
              "ref": "src/components/devpulse-dashboard.tsx:1388-1406",
              "snippet": "1388 | {modal === \"topics\" && (\n1389 |   // Update modal so React refreshes the affected view.\n1390 |   <Modal title=\"Make it your pulse\" onClose={() => setModal(null)}>\n1391 |     {/* Render p for this part of the workspace. */}\n1392 |     <p className=\"page-subtitle mb-6\">Choose your technologies.</p>\n1393 |     {/* Render TechnologyPanel for this part of the workspace. */}\n1394 |     <TechnologyPanel compact />\n1395 |     {/* Update modal so React refreshes the affected view. */}\n1396 |     <Button className=\"mt-6 w-full\" onClick={() => setModal(null)}>\n1397 |       {/* Render Check for this part of the workspace. */}\n1398 |       <Check />\n1399 |       {/* Insert the value or conditional result of state.live ? \"Done\" : \"Apply to preview feed\" into this view. */}\n1400 |       {state.live ? \"Done\" : \"Apply to preview feed\"}\n1401 |       {/* Close the Button element. */}\n1402 |     </Button>\n1403 |     {/* Close the Modal element. */}\n1404 |   </Modal>\n1405 |   // Close the preceding block or object.\n1406 | )}"
            },
            "details": [
              "Allows searching technologyCategories, toggling followed/priority topics, discovery mode, experience, and custom keywords."
            ]
          },
          {
            "id": "cf-update",
            "title": "State Mutation: updatePreferences()",
            "subtitle": "Sample: memory-only · Live: queued PUT + CSRF",
            "role": "api",
            "verification": "static-verified",
            "edgeLabel": "increments revision",
            "evidence": {
              "path": "src/components/devpulse-context.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-context.tsx",
              "startLine": 175,
              "endLine": 209,
              "ref": "src/components/devpulse-context.tsx:175-209",
              "snippet": " 175 | const updatePreferences = (value: DevPulsePreferences) => {\n 176 |   // Check whether this is sample mode.\n 177 |   if (!live) {\n 178 |     // Update preferences so React refreshes the affected view.\n 179 |     setPreferences(value);\n 180 |     // Continue the surrounding expression with `return;`.\n 181 |     return;\n 182 |     // Close the preceding block or object.\n 183 |   }\n 184 |   // Check whether a signed-in account is available.\n 185 |   if (!account) return;\n 186 |   // Update preferences so React refreshes the affected view.\n 187 |   setPreferences(value);\n 188 |   // Define the callback used by the surrounding render or operation.\n 189 |   queue.current = queue.current.then(async () => {\n 190 |     // Start work whose failures are handled by the following catch block.\n 191 |     try {\n 192 |       // Wait for this asynchronous result before using it in the next step.\n 193 |       await springApi.putPreferences(value);\n 194 |       // Update the visible status or failure message with this result.\n 195 |       setError(\"\");\n 196 |       // Update revision so React refreshes the affected view.\n 197 |       setRevision((n) => n + 1);\n 198 |       // Handle a failure from the preceding operation without pretending it succeeded.\n 199 |     } catch (e) {\n 200 |       // Update the visible status or failure message with this result.\n 201 |       setError(e instanceof Error ? e.message : \"Unable to save preferences.\");\n 202 |       // Wait for this asynchronous result before using it in the next step.\n ... | (truncated at 28 lines; see src/components/devpulse-context.tsx:175-209)"
            },
            "details": [
              "Live mode fetches fresh GET /api/v1/auth/csrf before PUT /api/v1/preferences with X-XSRF-TOKEN.",
              "On failure, shows state.error and calls reload() to restore server state (never falls back to samples)."
            ]
          },
          {
            "id": "cf-return",
            "title": "UI Destination: Watchlist, Following & Feed",
            "subtitle": "state.topics + state.revision refresh all lists",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "right-rail",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1213,
              "endLine": 1264,
              "ref": "src/components/devpulse-dashboard.tsx:1213-1264",
              "snippet": "1213 |   {/* Render span for this part of the workspace. */}\n1214 |   <span className=\"flex gap-2 items-center\">\n1215 |     {/* Render Activity for this part of the workspace. */}\n1216 |     <Activity size={15} className=\"text-primary\" />\n1217 |     {/* Display this label or explanatory text in the current view. */}\n1218 |     Your technology watchlist\n1219 |     {/* Close the span element. */}\n1220 |   </span>\n1221 |   {/* Render IconButton for this part of the workspace. */}\n1222 |   <IconButton\n1223 |     // Pass the icon option to this element.\n1224 |     icon={Plus}\n1225 |     // Pass the label option to this element.\n1226 |     label=\"Edit watchlist\"\n1227 |     // Update modal so React refreshes the affected view.\n1228 |     onClick={() => setModal(\"topics\")}\n1229 |     // Render IconButton for this part of the workspace.\n1230 |   />\n1231 |   {/* Close the div element. */}\n1232 | </div>\n1233 | {/* Define the callback used by the surrounding render or operation. */}\n1234 | {state.topics.slice(0, 5).map((topic) => (\n1235 |   // Render div for this part of the workspace.\n1236 |   <div className=\"watch-row\" key={topic}>\n ... | (truncated at 24 lines; see src/components/devpulse-dashboard.tsx:1213-1264)"
            },
            "details": [
              "Following sidebar, Right Rail watchlist, and Dashboard live feed effect (depends on state.revision) all update."
            ]
          }
        ]
      }
    },
    "digest-cover": {
      "title": "Weekly Digest Cover — Banner & /digest Navigation",
      "subtitle": "Editorial cover card shown on For You and Weekly Digest views.",
      "structure": {
        "parent": {
          "name": "Dashboard (<section.min-w-0>)",
          "ref": "src/components/devpulse-dashboard.tsx:785-870",
          "role": "component"
        },
        "current": {
          "name": "Digest Cover (<div.digest-cover>)",
          "ref": "src/components/devpulse-dashboard.tsx:789-868",
          "role": "component"
        },
        "children": [
          {
            "name": "<img src={digestArt}>",
            "ref": "devpulse-dashboard.tsx:793-801",
            "note": "src/assets/digest-art.jpg (1152x576)",
            "role": "dependency"
          },
          {
            "name": "Explore sample digest <Link>",
            "ref": "devpulse-dashboard.tsx:825-835",
            "note": "routes to /digest on For You",
            "role": "trigger"
          }
        ],
        "dependencies": [
          {
            "name": "digest-art.jpg",
            "ref": "src/assets/digest-art.jpg",
            "edge": "bundled static asset",
            "role": "dependency"
          },
          {
            "name": "src/routes/digest.tsx",
            "ref": "src/routes/digest.tsx:1-44",
            "edge": "renders Dashboard view=\"Weekly Digest\"",
            "role": "component"
          }
        ],
        "propsAndState": [
          "On For You: button links to /digest (no API call).",
          "On Weekly Digest: button toggles digestRead locally or sends POST /api/v1/digests/{id}/read in live mode."
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "dc-ui",
            "title": "UI Element: Digest Cover Banner",
            "subtitle": "\"Your stack. In focus.\" + CTA button",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user clicks CTA",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 789,
              "endLine": 868,
              "ref": "src/components/devpulse-dashboard.tsx:789-868",
              "snippet": " 789 | // Render div for this part of the workspace.\n 790 | <div className=\"digest-cover\">\n 791 |   {/* Render img for this part of the workspace. */}\n 792 |   <img\n 793 |     // Load the bundled cover image used by this view.\n 794 |     src={digestArt}\n 795 |     // Pass the width option to this element.\n 796 |     width={1152}\n 797 |     // Pass the height option to this element.\n 798 |     height={576}\n 799 |     // Describe the cover image for readers who cannot see it.\n 800 |     alt=\"Layered glass computing architecture\"\n 801 |     // Render img for this part of the workspace.\n 802 |   />\n 803 |   {/* Render div for this part of the workspace. */}\n 804 |   <div className=\"digest-copy\">\n 805 |     {/* Render span for this part of the workspace. */}\n 806 |     <span className=\"eyebrow flex items-center gap-2\">\n 807 |       {/* Render Sparkles for this part of the workspace. */}\n 808 |       <Sparkles size={12} />\n 809 |       {/* Display this label or explanatory text in the current view. */}\n 810 |       The weekly perspective\n 811 |       {/* Close the span element. */}\n 812 |     </span>\n 813 |     {/* Render h2 for this part of the workspace. */}\n 814 |     <h2>Your stack. In focus.</h2>\n 815 |     {/* Render p for this part of the workspace. */}\n 816 |     <p>\n ... | (truncated at 28 lines; see src/components/devpulse-dashboard.tsx:789-868)"
            },
            "details": [
              "Visible only when view === \"For You\" || view === \"Weekly Digest\"."
            ]
          },
          {
            "id": "dc-route",
            "title": "Route Transition: /digest",
            "subtitle": "src/routes/digest.tsx → <Dashboard view=\"Weekly Digest\" />",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "renders digest mode",
            "evidence": {
              "path": "src/routes/digest.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/routes/digest.tsx",
              "startLine": 1,
              "endLine": 44,
              "ref": "src/routes/digest.tsx:1-44",
              "snippet": "   1 | // Import the helpers from @tanstack/react-router.\n   2 | import { createFileRoute } from \"@tanstack/react-router\";\n   3 | // Import the helpers from @/components/devpulse-dashboard.\n   4 | import { Dashboard } from \"@/components/devpulse-dashboard\";\n   5 | \n   6 | // This leaf owns its URL and page metadata; the shared Dashboard handles the chosen view.\n   7 | // Continue the surrounding expression with `export const Route = createFileRoute(\"/digest\")({`.\n   8 | export const Route = createFileRoute(\"/digest\")({\n   9 |   // Define the head field, callback, or option in this contract.\n  10 |   head: () => ({\n  11 |     // Define the meta field, callback, or option in this contract.\n  12 |     meta: [\n  13 |       // Set the meta option in this object.\n  14 |       { title: \"Weekly Digest — DevPulse\" },\n  15 |       // Begin the next record or block.\n  16 |       {\n  17 |         // Define the name field, callback, or option in this contract.\n  18 |         name: \"description\",\n  19 |         // Define the content field, callback, or option in this contract.\n  20 |         content: \"Weekly Digest for your developer technology stack in DevPulse.\",\n ... | (truncated at 20 lines; see src/routes/digest.tsx:1-44)"
            },
            "details": [
              "In live mode, Dashboard switches fetch target from /feed to GET /api/v1/digests/weekly."
            ]
          },
          {
            "id": "dc-return",
            "title": "UI Destination: Weekly Digest View",
            "subtitle": "Same layout shell with Mark as read button",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "digest-cover",
            "details": [
              "Snapshot persists up to 30 weekly items keyed by UTC Monday in weekly_digests/digest_items."
            ]
          }
        ]
      }
    },
    "feed-toolbar": {
      "title": "Filter Tabs, Sort & Advanced Filters Modal",
      "subtitle": "Local filter controls that reshape either sampleContent filtering or /api/v1/feed query params.",
      "structure": {
        "parent": {
          "name": "Dashboard (<section.min-w-0>)",
          "ref": "src/components/devpulse-dashboard.tsx:924-995",
          "role": "component"
        },
        "current": {
          "name": "Feed Toolbar (<div.feed-toolbar>)",
          "ref": "src/components/devpulse-dashboard.tsx:924-995",
          "role": "dependency"
        },
        "children": [
          {
            "name": "5 Category Filter <Button>s",
            "ref": "devpulse-dashboard.tsx:928-958",
            "note": "All, Release, Security, Tutorial, GitHub Project",
            "role": "trigger"
          },
          {
            "name": "Sort <select>",
            "ref": "devpulse-dashboard.tsx:966-982",
            "note": "Relevant | Important",
            "role": "trigger"
          },
          {
            "name": "Filter updates <IconButton>",
            "ref": "devpulse-dashboard.tsx:984-992",
            "note": "opens Filters Modal",
            "role": "trigger"
          }
        ],
        "dependencies": [
          {
            "name": "Modal (Filters)",
            "ref": "devpulse-dashboard.tsx:1408-1508",
            "edge": "source, important, strict, since",
            "role": "component"
          },
          {
            "name": "filterContent()",
            "ref": "src/lib/devpulse.ts:269-313",
            "edge": "sample mode filtering",
            "role": "dependency"
          }
        ],
        "propsAndState": [
          "Local state: category, sort, source, importance, since",
          "Shared state: state.strict (mapped to preferences.discovery)",
          "Note: `since` date input filters only in live mode; sample mode filterContent() ignores `since`."
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "ft-ui",
            "title": "UI Element: Category Tabs / Sort / Filter Icon",
            "subtitle": "All updates · Releases · Security · Tutorials · Projects",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user clicks tab or sort",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 924,
              "endLine": 995,
              "ref": "src/components/devpulse-dashboard.tsx:924-995",
              "snippet": " 924 | <div className=\"feed-toolbar\">\n 925 |   {/* Render div for this part of the workspace. */}\n 926 |   <div className=\"flex gap-1 flex-wrap\">\n 927 |     {/* Define the callback used by the surrounding render or operation. */}\n 928 |     {[\"All\", \"Release\", \"Security\", \"Tutorial\", \"GitHub Project\"].map((value) => (\n 929 |       // Render Button for this part of the workspace.\n 930 |       <Button\n 931 |         // Give React a stable identity when rendering this list.\n 932 |         key={value}\n 933 |         // Select the existing button appearance.\n 934 |         variant={category === value ? \"secondary\" : \"ghost\"}\n 935 |         // Select the existing control or icon size.\n 936 |         size=\"sm\"\n 937 |         // Apply the shared visual styles without changing the data.\n 938 |         className={`filter-chip ${category === value ? \"text-foreground\" : \"text-muted-foreground\"}`}\n 939 |         // Update category so React refreshes the affected view.\n 940 |         onClick={() => setCategory(value)}\n 941 |         // Close the preceding argument list.\n 942 |       >\n 943 |         {/* Insert the value or conditional result of value === \"All\" into this view. */}\n 944 |         {value === \"All\"\n 945 |           ? // Use this value when the preceding condition is true.\n 946 |             \"All updates\"\n 947 |           : // Use this value when the preceding condition is false.\n 948 |             value === \"GitHub Project\"\n 949 |             ? // Use this value when the preceding condition is true.\n 950 |               \"Projects\"\n 951 |             : // Use this value when the preceding condition is false.\n 952 |               value === \"Security\"\n 953 |               ? // Use this value when the preceding condition is true.\n 954 |                 \"Security\"\n 955 |               : // Use this value when the preceding condition is false.\n ... | (truncated at 32 lines; see src/components/devpulse-dashboard.tsx:924-995)"
            },
            "details": [
              "Category and sort changes also trigger the page-reset effect (setPage(0))."
            ]
          },
          {
            "id": "ft-modal",
            "title": "Optional Branch: Filters Modal",
            "subtitle": "Source · Important only · Strict · Published since",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "updates local/shared state",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1408,
              "endLine": 1435,
              "ref": "src/components/devpulse-dashboard.tsx:1408-1435",
              "snippet": "1408 | {modal === \"filters\" && (\n1409 |   // Update modal so React refreshes the affected view.\n1410 |   <Modal title=\"Filter your feed\" onClose={() => setModal(null)}>\n1411 |     {/* Render div for this part of the workspace. */}\n1412 |     <div className=\"space-y-5 mt-5\">\n1413 |       {/* Render label for this part of the workspace. */}\n1414 |       <label className=\"block text-xs\">\n1415 |         {/* Display this label or explanatory text in the current view. */}\n1416 |         Source\n1417 |         {/* Render select for this part of the workspace. */}\n1418 |         <select\n1419 |           // Apply the shared visual styles without changing the data.\n1420 |           className=\"field\"\n1421 |           // Display the current state value in this control.\n1422 |           value={source}\n1423 |           // Update source so React refreshes the affected view.\n1424 |           onChange={(event) => setSource(event.target.value)}\n1425 |           // Close the preceding argument list.\n1426 |         >\n1427 |           {/* Render option for this part of the workspace. */}\n1428 |           <option>All</option>\n1429 |           {/* Insert the value or conditional result of [ into this view. */}\n1430 |           {[\n1431 |             // Define the callback used by the surrounding render or operation.\n1432 |             ...new Set((state.live ? liveItems : sampleContent).map((item) => item.source)),\n1433 |             // Define the callback used by the surrounding render or operation.\n1434 |           ].map((value) => (\n1435 |             // Render option for this part of the workspace."
            },
            "details": [
              "Only 'Only technologies I follow' writes to DevPulseProvider (state.setStrict); others stay local to Dashboard."
            ]
          },
          {
            "id": "ft-apply",
            "title": "Data Filtering: Sample vs Live Query",
            "subtitle": "filterContent() or GET /api/v1/feed?category=&sort=&...",
            "role": "dependency",
            "verification": "static-verified",
            "edgeLabel": "recomputes items[]",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 258,
              "endLine": 281,
              "ref": "src/components/devpulse-dashboard.tsx:258-281",
              "snippet": " 258 | let items = filterContent(sampleContent, {\n 259 |   // Define the topics field, callback, or option in this contract.\n 260 |   topics: state.topics,\n 261 |   // Define the strict field, callback, or option in this contract.\n 262 |   strict: state.strict,\n 263 |   // Current search phrase shared by the dashboard pages.\n 264 |   search: state.search,\n 265 |   // Content type used by the feed filters.\n 266 |   category: viewCategory[view] || category,\n 267 |   // IDs of bookmarked items, shared across pages.\n 268 |   saved: view === \"Saved\" ? state.saved : view === \"Recently Viewed\" ? state.history : undefined,\n 269 |   // Continue the operation on }) using the shown method or property.\n 270 | }).filter(\n 271 |   // Require this condition as well as the preceding condition.\n 272 |   (item) => (source === \"All\" || item.source === source) && (!importance || item.important),\n 273 |   // Close the preceding argument list.\n 274 | );\n 275 | // Check the following condition before continuing.\n 276 | if (state.live) items = liveItems;\n 277 | // Check whether this is sample mode.\n 278 | if (!state.live && sort === \"Important\")\n 279 |   // Define the callback used by the surrounding render or operation.\n 280 |   items = [...items].sort((a, b) => Number(b.important) - Number(a.important));\n 281 | // Changing these filters starts over at page zero rather than showing an empty later page."
            },
            "details": [
              "In live mode, sends category, source, important=true, since ISO timestamp, and sort params to ContentController.feed()."
            ]
          },
          {
            "id": "ft-return",
            "title": "UI Destination: Filtered ArticleCard List",
            "subtitle": "items.map(item => <ArticleCard />)",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "article-card",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 996,
              "endLine": 1007,
              "ref": "src/components/devpulse-dashboard.tsx:996-1007",
              "snippet": " 996 | </div>\n 997 | {/* Require this condition as well as the preceding condition. */}\n 998 | {fetching && <p className=\"page-subtitle py-5\">Loading updates…</p>}\n 999 | {/* Define the callback used by the surrounding render or operation. */}\n1000 | {items.map((item) => (\n1001 |   // Render ArticleCard for this part of the workspace.\n1002 |   <ArticleCard key={item.id} item={item} onOpen={() => open(item)} />\n1003 |   // Close the preceding block or object.\n1004 | ))}\n1005 | {/* Require this condition as well as the preceding condition. */}\n1006 | {items.length === 0 && !fetching && !liveError && (\n1007 |   // Render div for this part of the workspace."
            },
            "details": [
              "Updates displayed cards and count badge immediately (sample) or after API response (live)."
            ]
          }
        ]
      }
    },
    "article-card": {
      "title": "ArticleCard — DTO Display, Detail Modal & Bookmarking",
      "subtitle": "Primary feed item component (equivalent to a table row). Triggers detail modal, AI analysis, and bookmark save.",
      "structure": {
        "parent": {
          "name": "Dashboard items.map()",
          "ref": "src/components/devpulse-dashboard.tsx:999-1003",
          "role": "component"
        },
        "current": {
          "name": "ArticleCard",
          "ref": "src/components/devpulse-dashboard.tsx:1625-1806",
          "role": "response"
        },
        "children": [
          {
            "name": "Title / Why this matters <Button>",
            "ref": "devpulse-dashboard.tsx:1671-1683, 1756-1770",
            "note": "calls onOpen() prop",
            "role": "trigger"
          },
          {
            "name": "Bookmark <IconButton>",
            "ref": "devpulse-dashboard.tsx:1772-1782",
            "note": "calls save(item.id)",
            "role": "trigger"
          },
          {
            "name": "External source <a target=_blank>",
            "ref": "devpulse-dashboard.tsx:1784-1800",
            "note": "rel=\"noopener noreferrer\"",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "useDevPulse()",
            "ref": "src/components/devpulse-context.tsx:364-372",
            "edge": "saved, save",
            "role": "dependency"
          },
          {
            "name": "Modal + ArticleAnalysis",
            "ref": "src/components/article-analysis.tsx:9-32",
            "edge": "opened when article !== null",
            "role": "component"
          },
          {
            "name": "springApi.detail / save / viewed",
            "ref": "src/lib/spring-api.ts:147-153",
            "edge": "live mode endpoints",
            "role": "api"
          }
        ],
        "propsAndState": [
          "Props: item: ContentItem, onOpen: () => void",
          "Reads saved[] to highlight active Bookmark icon",
          "AI Analysis runs on demand inside Article Modal via TanStack Start server fn (src/lib/ai/article-analysis.ts)"
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "ac-ui",
            "title": "UI Element: ArticleCard (1 of 5 shown)",
            "subtitle": "Sample item: Spring Boot release notes",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "click title / bookmark",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1625,
              "endLine": 1690,
              "ref": "src/components/devpulse-dashboard.tsx:1625-1690",
              "snippet": "1625 | function ArticleCard({ item, onOpen }: { item: ContentItem; onOpen: () => void }) {\n1626 |   // Access the shared account, preferences, bookmarks, and workspace actions.\n1627 |   const { saved, save } = useDevPulse();\n1628 |   // Begin the value returned by this function.\n1629 |   return (\n1630 |     // Render article for this part of the workspace.\n1631 |     <article className=\"article\">\n1632 |       {/* Render div for this part of the workspace. */}\n1633 |       <div className=\"article-meta\">\n1634 |         {/* Render span for this part of the workspace. */}\n1635 |         <span className=\"source-icon\">\n1636 |           {/* Insert the value or conditional result of item.source === \"GitHub\" ? ( into this view. */}\n1637 |           {item.source === \"GitHub\" ? (\n1638 |             // Render Github for this part of the workspace.\n1639 |             <Github size={13} />\n1640 |           ) : // Continue the operation on ) : item using the shown method or property.\n1641 |           item.source === \"Spring Blog\" ? (\n1642 |             // Render Coffee for this part of the workspace.\n1643 |             <Coffee size={13} />\n1644 |           ) : (\n1645 |             // Continue the surrounding expression with `) : (`.\n1646 |             // Continue the operation on item using the shown method or property.\n1647 |             item.source[0]\n1648 |             // Close the preceding block or object.\n ... | (truncated at 24 lines; see src/components/devpulse-dashboard.tsx:1625-1690)"
            },
            "details": [
              "Renders source, category badge, title, 3-line clamped description, tags, optional repo/release metadata, and action icons."
            ]
          },
          {
            "id": "ac-open",
            "title": "Handler: open(item) vs save(item.id)",
            "subtitle": "devpulse-dashboard.tsx:414-444 / devpulse-context.tsx:212-236",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "sample vs live",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 414,
              "endLine": 444,
              "ref": "src/components/devpulse-dashboard.tsx:414-444",
              "snippet": " 414 | const open = (item: ContentItem) => {\n 415 |   // Check whether this is sample mode.\n 416 |   if (!state.live) {\n 417 |     // Update article so React refreshes the affected view.\n 418 |     setArticle(item);\n 419 |     // Continue the operation on state using the shown method or property.\n 420 |     state.viewed(item.id);\n 421 |     // Continue the surrounding expression with `return;`.\n 422 |     return;\n 423 |     // Close the preceding block or object.\n 424 |   }\n 425 |   // Start the asynchronous operation; the attached handlers process its result and errors.\n 426 |   void springApi\n 427 |     // Continue the operation on  using the shown method or property.\n 428 |     .detail(item.id)\n 429 |     // Apply then to the preceding result to build the next value.\n 430 |     .then((data) => {\n 431 |       // Update article so React refreshes the affected view.\n 432 |       setArticle(data);\n 433 |       // Continue the operation on state using the shown method or property.\n 434 |       state.viewed(item.id);\n 435 |       // Close the preceding block or object.\n 436 |     })\n 437 |     // Handle a failure from the preceding operation without pretending it succeeded.\n 438 |     .catch((e) => setLiveError(e instanceof Error ? e.message : \"Unable to load article.\"));\n 439 |   // Close the preceding block or object.\n 440 | };\n 441 | // The workspace must restore its session before showing protected content or the account form.\n ... | (truncated at 28 lines; see src/components/devpulse-dashboard.tsx:414-444)"
            },
            "details": [
              "Open: sample sets article immediately + updates in-memory history; live fetches GET /api/v1/content/{id} first, then POST /api/v1/content/{id}/view.",
              "Save: sample calls pure toggleSaved(); live sends POST or DELETE /api/v1/content/{id}/save (with fresh CSRF) then re-reads GET /api/v1/saved/ids."
            ]
          },
          {
            "id": "ac-save-api",
            "title": "Bookmark Persistence: DevPulseProvider.save()",
            "subtitle": "POST/DELETE /api/v1/content/{id}/save → GET /saved/ids",
            "role": "api",
            "verification": "static-verified",
            "edgeLabel": "updates saved[] + revision",
            "evidence": {
              "path": "src/components/devpulse-context.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-context.tsx",
              "startLine": 212,
              "endLine": 236,
              "ref": "src/components/devpulse-context.tsx:212-236",
              "snippet": " 212 | const save = (id: string) => {\n 213 |   // Check whether this is sample mode.\n 214 |   if (!live) {\n 215 |     // Update saved so React refreshes the affected view.\n 216 |     setSaved((values) => toggleSaved(values, id));\n 217 |     // Continue the surrounding expression with `return;`.\n 218 |     return;\n 219 |     // Close the preceding block or object.\n 220 |   }\n 221 |   // Start the asynchronous operation; the attached handlers process its result and errors.\n 222 |   void springApi\n 223 |     // Continue the operation on  using the shown method or property.\n 224 |     .save(id, saved.includes(id))\n 225 |     // Apply then to the preceding result to build the next value.\n 226 |     .then(async () => {\n 227 |       // Update saved so React refreshes the affected view.\n 228 |       setSaved(await api<string[]>(\"/saved/ids\"));\n 229 |       // Update revision so React refreshes the affected view.\n 230 |       setRevision((value) => value + 1);\n 231 |       // Close the preceding block or object.\n 232 |     })\n 233 |     // Handle a failure from the preceding operation without pretending it succeeded.\n 234 |     .catch((e) => setError(e instanceof Error ? e.message : \"Unable to save item.\"));\n 235 |   // Close the preceding block or object.\n 236 | };"
            },
            "details": [
              "Live mode never assumes a write succeeded: it reads authoritative /saved/ids back from Spring Boot before incrementing revision."
            ]
          },
          {
            "id": "ac-return",
            "title": "UI Destination: Article Modal & Saved Badge",
            "subtitle": "Modal opens; Bookmark turns primary; Sidebar count updates",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "article-card",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1742,
              "endLine": 1800,
              "ref": "src/components/devpulse-dashboard.tsx:1742-1800",
              "snippet": "1742 |   {/* Close the div element. */}\n1743 | </div>\n1744 | {/* Render div for this part of the workspace. */}\n1745 | <div className=\"flex items-center shrink-0\">\n1746 |   {/* Render Button for this part of the workspace. */}\n1747 |   <Button\n1748 |     // Select the existing button appearance.\n1749 |     variant=\"ghost\"\n1750 |     // Select the existing control or icon size.\n1751 |     size=\"sm\"\n1752 |     // Apply the shared visual styles without changing the data.\n1753 |     className=\"why hidden sm:inline-flex h-7 px-2\"\n1754 |     // Connect a click to this workspace action.\n1755 |     onClick={onOpen}\n1756 |     // Close the preceding argument list.\n1757 |   >\n1758 |     {/* Render Sparkles for this part of the workspace. */}\n1759 |     <Sparkles size={12} />\n1760 |     {/* Display this label or explanatory text in the current view. */}\n1761 |     Why this matters\n1762 |     {/* Close the Button element. */}\n1763 |   </Button>\n1764 |   {/* Render IconButton for this part of the workspace. */}\n1765 |   <IconButton\n1766 |     // Pass the icon option to this element.\n1767 |     icon={Bookmark}\n ... | (truncated at 26 lines; see src/components/devpulse-dashboard.tsx:1742-1800)"
            },
            "details": [
              "Article Modal displays description, on-demand ArticleAnalysis, 'Why am I seeing this?', source link, and Save/Unsave button."
            ]
          }
        ]
      }
    },
    "right-rail": {
      "title": "Right Rail — Attention, Watchlist & Recently Viewed",
      "subtitle": "Contextual rail reusing open(item), state.setSearch(topic), and setModal(\"topics\").",
      "structure": {
        "parent": {
          "name": "Dashboard (<div.content-grid>)",
          "ref": "src/components/devpulse-dashboard.tsx:1140-1384",
          "role": "component"
        },
        "current": {
          "name": "Right Rail (<aside.right-rail>)",
          "ref": "src/components/devpulse-dashboard.tsx:1140-1384",
          "role": "component"
        },
        "children": [
          {
            "name": "Worth your attention",
            "ref": "devpulse-dashboard.tsx:1142-1209",
            "note": "important && matching tags",
            "role": "component"
          },
          {
            "name": "Your technology watchlist",
            "ref": "devpulse-dashboard.tsx:1211-1282",
            "note": "topics.slice(0,5) + Manage link",
            "role": "component"
          },
          {
            "name": "Recently viewed",
            "ref": "devpulse-dashboard.tsx:1284-1357",
            "note": "history.slice(0,3) + /history link",
            "role": "component"
          }
        ],
        "dependencies": [
          {
            "name": "useDevPulse()",
            "ref": "src/components/devpulse-context.tsx:364-372",
            "edge": "topics, history, live, setSearch",
            "role": "dependency"
          },
          {
            "name": "sampleContent / liveItems",
            "ref": "devpulse-dashboard.tsx:1158,1311",
            "edge": "data source for cards/history",
            "role": "dependency"
          }
        ],
        "propsAndState": [
          "Hidden below 1150px viewport width via src/styles.css @media(max-width:1150px).",
          "Live caveat: both Worth your attention and Recently viewed look up IDs only inside current page `liveItems` (20 rows)."
        ]
      },
      "execution": {
        "steps": [
          {
            "id": "rr-ui",
            "title": "UI Element: Right Rail Sections",
            "subtitle": "Attention · Watchlist · Recently viewed",
            "role": "component",
            "verification": "runtime-verified",
            "edgeLabel": "user clicks item / chevron",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1140,
              "endLine": 1196,
              "ref": "src/components/devpulse-dashboard.tsx:1140-1196",
              "snippet": "1140 | <aside className=\"right-rail\">\n1141 |   {/* Render section for this part of the workspace. */}\n1142 |   <section className=\"rail-section\">\n1143 |     {/* Render div for this part of the workspace. */}\n1144 |     <div className=\"rail-title\">\n1145 |       {/* Render span for this part of the workspace. */}\n1146 |       <span className=\"flex gap-2 items-center\">\n1147 |         {/* Render Flame for this part of the workspace. */}\n1148 |         <Flame size={15} className=\"text-security\" />\n1149 |         {/* Display this label or explanatory text in the current view. */}\n1150 |         Worth your attention\n1151 |         {/* Close the span element. */}\n1152 |       </span>\n1153 |       {/* Render span for this part of the workspace. */}\n1154 |       <span className=\"count-label\">{state.live ? \"LIVE\" : \"SAMPLE\"}</span>\n1155 |       {/* Close the div element. */}\n1156 |     </div>\n1157 |     {/* Insert the value or conditional result of (state.live ? liveItems : sampleContent) into this view. */}\n1158 |     {(state.live ? liveItems : sampleContent)\n1159 |       // Apply filter to the preceding result to build the next value.\n1160 |       .filter(\n1161 |         // Define the callback used by the surrounding render or operation.\n1162 |         (item) =>\n1163 |           // Require this condition as well as the preceding condition.\n1164 |           item.important && item.tags.some((tag) => state.topics.includes(tag)),\n1165 |         // Close the preceding argument list.\n ... | (truncated at 26 lines; see src/components/devpulse-dashboard.tsx:1140-1196)"
            },
            "details": [
              "Screenshot shows Watchlist with 5 starter topics; bottom edge extends to 1368px below the 980px viewport."
            ]
          },
          {
            "id": "rr-actions",
            "title": "Event Handlers: open(item) / setSearch(topic) / setModal",
            "subtitle": "Watchlist chevron sets Search; + edits topics",
            "role": "trigger",
            "verification": "static-verified",
            "edgeLabel": "delegates to Dashboard/Context",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1213,
              "endLine": 1264,
              "ref": "src/components/devpulse-dashboard.tsx:1213-1264",
              "snippet": "1213 |   {/* Render span for this part of the workspace. */}\n1214 |   <span className=\"flex gap-2 items-center\">\n1215 |     {/* Render Activity for this part of the workspace. */}\n1216 |     <Activity size={15} className=\"text-primary\" />\n1217 |     {/* Display this label or explanatory text in the current view. */}\n1218 |     Your technology watchlist\n1219 |     {/* Close the span element. */}\n1220 |   </span>\n1221 |   {/* Render IconButton for this part of the workspace. */}\n1222 |   <IconButton\n1223 |     // Pass the icon option to this element.\n1224 |     icon={Plus}\n1225 |     // Pass the label option to this element.\n1226 |     label=\"Edit watchlist\"\n1227 |     // Update modal so React refreshes the affected view.\n1228 |     onClick={() => setModal(\"topics\")}\n1229 |     // Render IconButton for this part of the workspace.\n1230 |   />\n1231 |   {/* Close the div element. */}\n1232 | </div>\n1233 | {/* Define the callback used by the surrounding render or operation. */}\n1234 | {state.topics.slice(0, 5).map((topic) => (\n1235 |   // Render div for this part of the workspace.\n1236 |   <div className=\"watch-row\" key={topic}>\n ... | (truncated at 24 lines; see src/components/devpulse-dashboard.tsx:1213-1264)"
            },
            "details": [
              "Does not introduce its own API calls; reuses Dashboard's open(), setModal(\"topics\"), and context's setSearch()."
            ]
          },
          {
            "id": "rr-return",
            "title": "UI Destination: Article Modal or Filtered Feed",
            "subtitle": "Updates main workspace modal or ArticleCard feed",
            "role": "response",
            "verification": "static-verified",
            "isReturn": true,
            "returnToCallout": "article-card",
            "evidence": {
              "path": "src/components/devpulse-dashboard.tsx",
              "absPath": "C:/Users/Admin/Documents/DevPulse/src/components/devpulse-dashboard.tsx",
              "startLine": 1286,
              "endLine": 1340,
              "ref": "src/components/devpulse-dashboard.tsx:1286-1340",
              "snippet": "1286 |   <span className=\"flex gap-2 items-center\">\n1287 |     {/* Render History for this part of the workspace. */}\n1288 |     <History size={15} />\n1289 |     {/* Display this label or explanatory text in the current view. */}\n1290 |     Recently viewed\n1291 |     {/* Close the span element. */}\n1292 |   </span>\n1293 |   {/* Close the div element. */}\n1294 | </div>\n1295 | {/* Insert the value or conditional result of state.history.length === 0 ? ( into this view. */}\n1296 | {state.history.length === 0 ? (\n1297 |   // Render p for this part of the workspace.\n1298 |   <p className=\"rail-footnote\">\n1299 |     {/* Display this label or explanatory text in the current view. */}\n1300 |     Your next great idea starts with a little curiosity.\n1301 |     {/* Close the p element. */}\n1302 |   </p>\n1303 | ) : (\n1304 |   // Continue the surrounding expression with `) : (`.\n1305 |   // Define the callback used by the surrounding render or operation.\n1306 |   state.history.slice(0, 3).map((id) => {\n1307 |     // Calculate or store item for the following steps.\n1308 |     const item = (state.live ? liveItems : sampleContent).find(\n1309 |       // Define the callback used by the surrounding render or operation.\n ... | (truncated at 24 lines; see src/components/devpulse-dashboard.tsx:1286-1340)"
            },
            "details": [
              "Recently viewed hides items not present in the active 20-item `liveItems` page when live mode is active."
            ]
          }
        ]
      }
    }
  }
};
