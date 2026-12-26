"""Capture a sanitized sample-mode screenshot of DevPulse's '/' ("For You") screen
and record exact DOM bounding boxes for every Level 1 callout region.

Usage:
    python codebase-explorer/scripts/capture-screen.py --url http://127.0.0.1:4179/
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "assets"
SCREENSHOT_PATH = ASSETS_DIR / "for-you-screen.png"
BOUNDS_PATH = ASSETS_DIR / "for-you-bounds.json"

VIEWPORT = {"width": 1440, "height": 980}

SELECTORS_JS = """
() => {
  const rectOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.left * 100) / 100,
      y: Math.round(r.top * 100) / 100,
      width: Math.round(r.width * 100) / 100,
      height: Math.round(r.height * 100) / 100,
    };
  };

  const unionOf = (els) => {
    const valid = els.filter(Boolean).map((el) => el.getBoundingClientRect());
    if (!valid.length) return null;
    const left = Math.min(...valid.map((r) => r.left));
    const top = Math.min(...valid.map((r) => r.top));
    const right = Math.max(...valid.map((r) => r.right));
    const bottom = Math.max(...valid.map((r) => r.bottom));
    return {
      x: Math.round(left * 100) / 100,
      y: Math.round(top * 100) / 100,
      width: Math.round((right - left) * 100) / 100,
      height: Math.round((bottom - top) * 100) / 100,
    };
  };

  const sidebar = document.querySelector('aside.sidebar');
  const nav = document.querySelector('nav[aria-label="Main navigation"]');
  const topbar = document.querySelector('header.topbar');
  const searchBox = document.querySelector('header.topbar .search-box');
  const customizeBtn = Array.from(document.querySelectorAll('button')).find(
    (b) => b.textContent && b.textContent.includes('Customize feed')
  );
  const digestCover = document.querySelector('.digest-cover');
  const feedToolbar = document.querySelector('.feed-toolbar');
  const articles = Array.from(document.querySelectorAll('article.article'));
  const rightRail = document.querySelector('aside.right-rail');
  const headerControls = topbar ? topbar.children[2] : null;
  const pageHeader = document.querySelector('main.workspace > div');
  const previewBanner = document.querySelector('.preview-note');

  // Group sidebar "Following" label + its quick-filter buttons + Manage technologies link
  const followingLabel = sidebar
    ? Array.from(sidebar.querySelectorAll('.nav-label')).find((el) =>
        (el.textContent || '').toUpperCase().includes('FOLLOWING')
      )
    : null;
  const followingEls = [];
  if (followingLabel) {
    let cursor = followingLabel;
    while (cursor && !cursor.classList.contains('sidebar-bottom')) {
      followingEls.push(cursor);
      cursor = cursor.nextElementSibling;
    }
  }

  return {
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    regions: {
      'sidebar-nav': rectOf(nav),
      'sidebar-following': unionOf(followingEls),
      'topbar-header': rectOf(topbar),
      'search-box': rectOf(searchBox),
      'topbar-controls': rectOf(headerControls),
      'customize-btn': rectOf(customizeBtn),
      'digest-cover': rectOf(digestCover),
      'feed-toolbar': rectOf(feedToolbar),
      'article-card': rectOf(articles[0]),
      'article-feed': unionOf(articles.slice(0, 3)),
      'right-rail': rectOf(rightRail),
      'page-header': rectOf(pageHeader),
      'preview-banner': rectOf(previewBanner),
    },
    counts: {
      articleCards: articles.length,
      navLinks: nav ? nav.querySelectorAll('a').length : 0,
    },
  };
}
"""


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4179/")
    args = parser.parse_args()

    target_origin = urlparse(args.url)
    expected_host = target_origin.netloc
    blocked_requests: list[str] = []
    console_errors: list[str] = []

    ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport=VIEWPORT, device_scale_factor=2)
        page = context.new_page()

        # Guardrail: never allow requests to the live Spring backend during capture.
        def handle_route(route):
            parsed = urlparse(route.request.url)
            if parsed.port == 8090 or "/api/v1/" in parsed.path:
                blocked_requests.append(route.request.url)
                route.abort()
                return
            route.continue_()

        page.route("**/*", handle_route)
        page.on(
            "console",
            lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
        )

        page.goto(args.url, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(1200)

        body_text = page.locator("body").inner_text()
        if "Preview mode" not in body_text or "Sample reading-list items" not in body_text:
            print("ERROR: App is NOT in sanitized Preview/sample mode!", file=sys.stderr)
            print("Body preview:", body_text[:400], file=sys.stderr)
            browser.close()
            return 2

        if blocked_requests:
            print("ERROR: Blocked unexpected live API requests:", blocked_requests, file=sys.stderr)
            browser.close()
            return 3

        metrics = page.evaluate(SELECTORS_JS)

        # Ensure fonts loaded before taking the screenshot.
        page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
        page.wait_for_timeout(300)

        page.screenshot(path=str(SCREENSHOT_PATH), full_page=False, animations="disabled")
        browser.close()

    # Check if expected regions are all present
    missing = [k for k, v in metrics["regions"].items() if v is None]
    if missing:
        print(f"WARNING: Missing DOM regions: {missing}", file=sys.stderr)

    payload = {
        "url": args.url,
        "mode": "sample-preview (sanitized built-in sampleContent)",
        "viewport": VIEWPORT,
        "deviceScaleFactor": 2,
        "image": "assets/for-you-screen.png",
        "imageWidth": VIEWPORT["width"] * 2,
        "imageHeight": VIEWPORT["height"] * 2,
        "scrollDimensions": {
            "width": metrics["scrollWidth"],
            "height": metrics["scrollHeight"],
        },
        "counts": metrics["counts"],
        "consoleErrors": console_errors,
        "blockedRequests": blocked_requests,
        "regions": metrics["regions"],
    }
    BOUNDS_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Captured {SCREENSHOT_PATH} ({VIEWPORT['width']}x{VIEWPORT['height']} @2x)")
    print(f"Wrote {BOUNDS_PATH}")
    print(f"Counts: {metrics['counts']} | Console errors: {len(console_errors)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
