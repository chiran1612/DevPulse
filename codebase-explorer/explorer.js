(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ROLE_COLORS = {
    component: "#2563eb",
    dependency: "#7c3aed",
    trigger: "#ea580c",
    api: "#dc2626",
    response: "#15803d",
  };
  const STATUS_LABELS = {
    "runtime-verified": "Runtime verified",
    "static-verified": "Static verified",
    inferred: "Inferred",
    unresolved: "Unresolved",
  };

  let mapData = null;
  let selectedCalloutId = null;
  let selectedNodeId = null;
  let dimUnrelated = true;
  let hideComments = false;
  let resizeRaf = 0;

  const els = {
    headerMeta: document.getElementById("header-meta"),
    colorLegend: document.getElementById("color-legend"),
    scopeBanner: document.getElementById("scope-banner"),
    toggleUnrelated: document.getElementById("toggle-unrelated-btn"),
    stage: document.getElementById("level1-stage"),
    connectorLayer: document.getElementById("connector-layer"),
    laneTop: document.getElementById("lane-top"),
    laneLeft: document.getElementById("lane-left"),
    laneRight: document.getElementById("lane-right"),
    laneBottom: document.getElementById("lane-bottom"),
    screenFrame: document.getElementById("screen-frame"),
    screenImage: document.getElementById("screen-image"),
    highlightLayer: document.getElementById("highlight-layer"),
    level2Section: document.getElementById("level2-section"),
    level2Heading: document.getElementById("level2-heading"),
    level2Subtitle: document.getElementById("level2-subtitle"),
    level2Meta: document.getElementById("level2-meta"),
    structureCanvas: document.getElementById("structure-canvas"),
    flowCanvas: document.getElementById("flow-canvas"),
    evidenceBody: document.getElementById("evidence-body"),
    toggleComments: document.getElementById("toggle-comments-btn"),
    findingsContent: document.getElementById("findings-content"),
    treeContent: document.getElementById("tree-content"),
    liveAnnouncer: document.getElementById("live-announcer"),
  };

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "className") node.className = v;
      else if (k === "textContent") node.textContent = v;
      else if (k.startsWith("data-")) node.setAttribute(k, String(v));
      else if (k.startsWith("aria-")) node.setAttribute(k, String(v));
      else node.setAttribute(k, String(v));
    }
    for (const child of children) {
      if (child !== null && child !== undefined && child !== false) {
        node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
      }
    }
    return node;
  }

  function svgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) node.setAttribute(k, String(v));
    }
    return node;
  }

  async function loadMap() {
    // Prefer canonical JSON when served over HTTP; gracefully fall back to generated JS bundle on file://
    if (location.protocol === "http:" || location.protocol === "https:") {
      try {
        const res = await fetch("data/for-you.map.json", { cache: "no-store" });
        if (res.ok) return await res.json();
      } catch {
        // fall through to window bundle
      }
    }
    if (window.CODEBASE_EXPLORER_MAPS && window.CODEBASE_EXPLORER_MAPS["for-you"]) {
      return window.CODEBASE_EXPLORER_MAPS["for-you"];
    }
    throw new Error("Could not load codebase map data (data/for-you.map.json / .js).");
  }

  function statusBadge(status) {
    return el("span", {
      className: "status-dot-label",
      "data-status": status,
      textContent: STATUS_LABELS[status] || status,
    });
  }

  function renderHeader() {
    document.title = `Visual Codebase Explorer — ${mapData.title}`;
    els.headerMeta.textContent = `Screen: ${mapData.title} · Route: ${mapData.route} · Rev: ${mapData.repoRevision} (${mapData.repoBranch}) · Entry: ${mapData.entryFile}`;

    els.colorLegend.innerHTML = "";
    for (const item of mapData.colorLegend) {
      const li = el("li", { "data-role": item.role }, [
        el("span", { className: "legend-swatch", "aria-hidden": "true" }),
        item.label,
      ]);
      els.colorLegend.appendChild(li);
    }

    if (mapData.scopeNote) {
      els.scopeBanner.hidden = false;
      els.scopeBanner.textContent = `${mapData.scopeNote} ${mapData.dataModeNote || ""}`.trim();
    }
  }

  function renderLevel1() {
    const { screenshot, callouts } = mapData;
    els.screenImage.src = screenshot.src;
    els.screenImage.width = screenshot.width;
    els.screenImage.height = screenshot.height;
    els.screenImage.alt = screenshot.alt;

    els.highlightLayer.innerHTML = "";
    els.laneTop.innerHTML = "";
    els.laneLeft.innerHTML = "";
    els.laneRight.innerHTML = "";
    els.laneBottom.innerHTML = "";

    const laneMap = {
      top: els.laneTop,
      left: els.laneLeft,
      right: els.laneRight,
      bottom: els.laneBottom,
    };

    const sorted = [...callouts].sort((a, b) => a.laneOrder - b.laneOrder);

    for (const c of sorted) {
      // 1. Highlight rectangle positioned in percentages over real screenshot
      const tagPos =
        c.id === "topbar-header" || c.id === "feed-toolbar"
          ? "top-right"
          : c.id === "search-box"
            ? "below"
            : "top";
      const rectBtn = el(
        "button",
        {
          type: "button",
          className: "region-rect",
          id: `rect-${c.id}`,
          "data-callout-id": c.id,
          "data-role": c.role,
          "data-tag-pos": tagPos,
          "aria-pressed": "false",
          "aria-label": `Select ${c.label}: ${c.uiElement}`,
        },
        [el("span", { className: "region-tag", "aria-hidden": "true", textContent: c.label })],
      );
      rectBtn.style.left = `${c.rect.xPct}%`;
      rectBtn.style.top = `${c.rect.yPct}%`;
      rectBtn.style.width = `${c.rect.wPct}%`;
      rectBtn.style.height = `${c.rect.hPct}%`;
      rectBtn.addEventListener("click", () => selectCallout(c.id, true));
      els.highlightLayer.appendChild(rectBtn);

      // 2. Outer callout box placed in dedicated margin lane
      const boxBtn = el(
        "button",
        {
          type: "button",
          className: "callout-box",
          id: `box-${c.id}`,
          "data-callout-id": c.id,
          "data-role": c.role,
          "aria-pressed": "false",
          "aria-label": `Inspect ${c.label} (${c.component}, ${c.sourcePath}:${c.lines})`,
        },
        [
          el("div", { className: "callout-top" }, [
            el("span", { className: "callout-label", textContent: c.label }),
            statusBadge(c.verification),
          ]),
          el("span", { className: "callout-comp", textContent: c.component }),
          el("span", { className: "callout-path", textContent: `${c.sourcePath}:${c.lines}` }),
        ],
      );
      boxBtn.addEventListener("click", () => selectCallout(c.id, true));
      laneMap[c.lane].appendChild(boxBtn);
    }
  }

  function relatedIdsFor(id) {
    const related = new Set([id]);
    for (const edge of mapData.level1Edges) {
      if (edge.from === id) related.add(edge.to);
      if (edge.to === id) related.add(edge.from);
    }
    return related;
  }

  function applySelectionStyles() {
    const related = selectedCalloutId ? relatedIdsFor(selectedCalloutId) : new Set();

    for (const c of mapData.callouts) {
      const isSelected = c.id === selectedCalloutId;
      const isRel = !isSelected && related.has(c.id);
      const shouldDim = Boolean(dimUnrelated && selectedCalloutId && !isSelected && !isRel);

      for (const node of [
        document.getElementById(`rect-${c.id}`),
        document.getElementById(`box-${c.id}`),
      ]) {
        if (!node) continue;
        node.setAttribute("aria-pressed", String(isSelected));
        node.classList.toggle("is-related", isRel);
        node.classList.toggle("is-dimmed", shouldDim);
      }
    }
  }

  function pointsToPath(pts) {
    return pts
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
  }

  function drawConnectors() {
    if (!mapData) return;
    const stageRect = els.stage.getBoundingClientRect();
    const screenRect = els.screenFrame.getBoundingClientRect();
    if (!stageRect.width || !screenRect.width) return;

    const svg = els.connectorLayer;
    svg.setAttribute("viewBox", `0 0 ${stageRect.width} ${stageRect.height}`);
    svg.setAttribute("width", String(stageRect.width));
    svg.setAttribute("height", String(stageRect.height));
    svg.innerHTML = "";

    const defs = svgEl("defs");
    // Colored arrowheads for region -> callout connectors
    for (const [role, color] of Object.entries(ROLE_COLORS)) {
      const m = svgEl("marker", {
        id: `arrow-${role}`,
        viewBox: "0 0 10 10",
        refX: "8.5",
        refY: "5",
        markerWidth: "6",
        markerHeight: "6",
        orient: "auto-start-reverse",
      });
      m.appendChild(svgEl("path", { d: "M 0 1.2 L 9 5 L 0 8.8 z", fill: color }));
      defs.appendChild(m);
    }
    // Slate arrowhead for dependency edges between callout boxes
    const depMarker = svgEl("marker", {
      id: "arrow-dep",
      viewBox: "0 0 10 10",
      refX: "8.5",
      refY: "5",
      markerWidth: "6",
      markerHeight: "6",
      orient: "auto-start-reverse",
    });
    depMarker.appendChild(svgEl("path", { d: "M 0 1.2 L 9 5 L 0 8.8 z", fill: "#475569" }));
    defs.appendChild(depMarker);
    svg.appendChild(defs);

    const sx = screenRect.width / mapData.screenshot.width;
    const sy = screenRect.height / mapData.screenshot.height;
    const ox = screenRect.left - stageRect.left;
    const oy = screenRect.top - stageRect.top;

    const boxGeom = (id) => {
      const r = document.getElementById(`box-${id}`)?.getBoundingClientRect();
      if (!r) return null;
      return {
        left: r.left - stageRect.left,
        right: r.right - stageRect.left,
        top: r.top - stageRect.top,
        bottom: r.bottom - stageRect.top,
        cx: r.left - stageRect.left + r.width / 2,
        cy: r.top - stageRect.top + r.height / 2,
      };
    };

    const related = selectedCalloutId ? relatedIdsFor(selectedCalloutId) : new Set();

    // 1. Region -> Callout connectors (clean straight/orthogonal routes through whitespace/gutters)
    const anchorGroup = svgEl("g", { class: "layer-anchors" });
    for (const c of mapData.callouts) {
      const box = boxGeom(c.id);
      if (!box) continue;
      const color = ROLE_COLORS[c.role] || "#475569";
      const ax = ox + c.anchor.x * sx;
      const ay = oy + c.anchor.y * sy;

      let pts = [];
      if (c.lane === "top") {
        const midY = (ay + box.bottom) / 2;
        const targetX = c.id === "topbar-header" ? Math.min(box.right - 22, ax) : box.cx;
        // Keep digest-cover vertical drop dead-straight through empty screen whitespace until above topbar
        if (c.id === "digest-cover") {
          const aboveScreenY = oy - 16;
          pts = [
            { x: ax, y: ay },
            { x: ax, y: aboveScreenY },
            { x: box.cx, y: aboveScreenY },
            { x: box.cx, y: box.bottom + 2 },
          ];
        } else {
          pts = [
            { x: ax, y: ay },
            { x: ax, y: Math.min(oy - 14, midY) },
            { x: targetX, y: Math.min(oy - 14, midY) },
            { x: targetX, y: box.bottom + 2 },
          ];
        }
      } else if (c.lane === "left") {
        pts = [
          { x: ax, y: ay },
          { x: box.right + 16, y: ay },
          { x: box.right + 16, y: box.cy },
          { x: box.right + 2, y: box.cy },
        ];
      } else if (c.lane === "right") {
        pts = [
          { x: ax, y: ay },
          { x: box.left - 16, y: ay },
          { x: box.left - 16, y: box.cy },
          { x: box.left - 2, y: box.cy },
        ];
      } else if (c.lane === "bottom") {
        const gx = ox + c.anchor.gutterX * sx;
        const belowScreenY = oy + screenRect.height + 16;
        pts = [
          { x: ax, y: ay },
          { x: gx, y: ay },
          { x: gx, y: belowScreenY },
          { x: box.cx, y: belowScreenY },
          { x: box.cx, y: box.top - 2 },
        ];
      }

      const isDim = Boolean(dimUnrelated && selectedCalloutId && !related.has(c.id));
      const d = pointsToPath(pts);
      const grp = svgEl("g", { class: isDim ? "svg-dimmed" : "" });
      // Halo stroke keeps lines crisp across dark screenshot borders and empty dark bands
      grp.appendChild(svgEl("path", { d, class: "svg-halo" }));
      grp.appendChild(
        svgEl("path", {
          d,
          class: "svg-anchor-line",
          stroke: color,
          "marker-end": `url(#arrow-${c.role})`,
        }),
      );
      grp.appendChild(
        svgEl("circle", {
          cx: ax,
          cy: ay,
          r: 3.5,
          fill: color,
          stroke: "#fff",
          "stroke-width": 1.25,
        }),
      );
      anchorGroup.appendChild(grp);
    }
    svg.appendChild(anchorGroup);

    // 2. Verified dependency arrows between callout boxes (outer margin corridors only)
    const edgeGroup = svgEl("g", { class: "layer-edges" });
    const pillQueue = [];
    for (const edge of mapData.level1Edges) {
      const from = boxGeom(edge.from);
      const to = boxGeom(edge.to);
      if (!from || !to) continue;

      let pts = [];
      let labelPos = { x: 0, y: 0 };

      if (edge.route === "top-outer") {
        const railY = 18;
        pts = [
          { x: from.cx, y: from.top - 1 },
          { x: from.cx, y: railY },
          { x: to.cx, y: railY },
          { x: to.cx, y: to.top - 2 },
        ];
        labelPos = { x: (from.cx + to.cx) / 2, y: railY };
      } else if (edge.route === "top-left-outer") {
        const railX = 14;
        const railY = 34;
        pts = [
          { x: from.left - 1, y: from.cy },
          { x: railX, y: from.cy },
          { x: railX, y: railY },
          { x: to.left + 12, y: railY },
          { x: to.left + 12, y: to.top - 2 },
        ];
        labelPos = { x: Math.max(76, (railX + to.left) / 2), y: railY };
      } else if (edge.route === "right-lane") {
        const midX = (from.cx + to.cx) / 2;
        pts = [
          { x: midX, y: from.bottom + 1 },
          { x: midX, y: to.top - 2 },
        ];
        labelPos = { x: midX, y: (from.bottom + to.top) / 2 };
      } else if (edge.route === "bottom-lane") {
        const midY = (from.cy + to.cy) / 2;
        pts = [
          { x: from.right + 1, y: midY },
          { x: to.left - 2, y: midY },
        ];
        labelPos = { x: (from.right + to.left) / 2, y: midY };
      } else if (edge.route === "bottom-right-outer") {
        const railY = stageRect.height - 16;
        pts = [
          { x: from.cx, y: from.bottom + 1 },
          { x: from.cx, y: railY },
          { x: to.cx + 38, y: railY },
          { x: to.cx + 38, y: to.bottom + 2 },
        ];
        labelPos = { x: (from.cx + to.cx + 38) / 2, y: railY };
      }

      const activeEdge =
        !selectedCalloutId || edge.from === selectedCalloutId || edge.to === selectedCalloutId;
      const d = pointsToPath(pts);
      const grp = svgEl("g", { class: dimUnrelated && !activeEdge ? "svg-dimmed" : "" });
      grp.appendChild(svgEl("path", { d, class: "svg-halo" }));
      grp.appendChild(
        svgEl("path", {
          d,
          class: `svg-edge-line kind-${edge.kind}`,
          "marker-end": "url(#arrow-dep)",
        }),
      );
      edgeGroup.appendChild(grp);
      pillQueue.push({
        text: edge.label,
        x: labelPos.x,
        y: labelPos.y,
        dimmed: dimUnrelated && !activeEdge,
      });
    }
    svg.appendChild(edgeGroup);

    // Draw pill labels last so they sit crisply above strokes
    for (const pill of pillQueue) {
      const grp = svgEl("g", { class: pill.dimmed ? "svg-dimmed" : "" });
      const w = Math.max(46, pill.text.length * 6.3 + 12);
      const h = 16;
      grp.appendChild(
        svgEl("rect", {
          x: pill.x - w / 2,
          y: pill.y - h / 2,
          width: w,
          height: h,
          rx: 3,
          class: "svg-edge-pill-bg",
        }),
      );
      const t = svgEl("text", {
        x: pill.x,
        y: pill.y + 3.2,
        "text-anchor": "middle",
        class: "svg-edge-pill-text",
      });
      t.textContent = pill.text;
      grp.appendChild(t);
      svg.appendChild(grp);
    }
  }

  function scheduleRedraw() {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      drawConnectors();
    });
  }

  function stripInlineComments(snippet) {
    // Only strip obvious standalone comment lines so line numbers stay accurate and code stays intact
    const lines = snippet.split("\n");
    const kept = lines.filter((line) => {
      const sep = line.indexOf(" | ");
      if (sep === -1) return true;
      const body = line.slice(sep + 3).trim();
      if (!body) return true;
      if (body.startsWith("//") || body.startsWith("{/*")) return false;
      return true;
    });
    return kept.length ? kept.join("\n") : snippet;
  }

  function renderStructure(structure) {
    const c = els.structureCanvas;
    c.innerHTML = "";

    const makeCard = (item, isCurrent = false) =>
      el(
        "div",
        {
          className: `struct-card${isCurrent ? " is-current" : ""}`,
          "data-role": item.role || "component",
        },
        [
          el("div", { className: "struct-card-title", textContent: item.name }),
          item.ref ? el("div", { className: "struct-card-ref", textContent: item.ref }) : null,
          item.note ? el("div", { className: "struct-card-note", textContent: item.note }) : null,
          item.edge
            ? el("div", { className: "struct-card-note", textContent: `edge: ${item.edge}` })
            : null,
        ],
      );

    const grid = el("div", { className: "struct-grid" }, [
      el("div", { className: "struct-col" }, [makeCard(structure.parent)]),
      el("div", { className: "struct-arrow", textContent: "renders" }),
      el("div", { className: "struct-col" }, [makeCard(structure.current, true)]),
      el("div", { className: "struct-arrow", textContent: "contains" }),
      el(
        "div",
        { className: "struct-col" },
        structure.children.map((ch) => makeCard(ch)),
      ),
    ]);
    c.appendChild(grid);

    if (structure.dependencies?.length) {
      const depRow = el("div", { className: "struct-deps-row" }, [
        el("span", { className: "struct-deps-label", textContent: "Dependencies →" }),
        ...structure.dependencies.map((d) => makeCard(d)),
      ]);
      c.appendChild(depRow);
    }

    if (structure.propsAndState?.length) {
      const ul = el(
        "ul",
        { className: "struct-props-list" },
        structure.propsAndState.map((p) => el("li", { textContent: p })),
      );
      c.appendChild(ul);
    }
  }

  function renderEvidence(node) {
    const body = els.evidenceBody;
    body.innerHTML = "";
    if (!node) {
      body.appendChild(
        el("p", {
          className: "empty-note",
          textContent:
            "Select any node in the execution flow to inspect its source evidence, snippet, and payload table.",
        }),
      );
      return;
    }

    body.appendChild(el("h4", { textContent: node.title }));
    if (node.subtitle)
      body.appendChild(el("p", { className: "ev-subtitle", textContent: node.subtitle }));

    const actions = el("div", { className: "ev-actions" }, [statusBadge(node.verification)]);
    if (node.evidence) {
      const vsUri = `vscode://file/${encodeURI(node.evidence.absPath)}:${node.evidence.startLine}`;
      actions.appendChild(
        el("a", {
          className: "ev-ref-link",
          href: vsUri,
          textContent: `${node.evidence.ref} ↗`,
          title: "Open in VS Code (when supported locally)",
        }),
      );
      const copyBtn = el("button", {
        type: "button",
        className: "btn-subtle btn-xs",
        textContent: "Copy ref",
      });
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(node.evidence.ref);
          copyBtn.textContent = "Copied";
          setTimeout(() => (copyBtn.textContent = "Copy ref"), 1200);
        } catch {
          copyBtn.textContent = "Manual copy";
        }
      });
      actions.appendChild(copyBtn);
    }
    body.appendChild(actions);

    if (node.details?.length) {
      body.appendChild(
        el(
          "ul",
          { className: "ev-list" },
          node.details.map((d) => el("li", { textContent: d })),
        ),
      );
    }

    if (node.evidence?.snippet) {
      const codeText = hideComments
        ? stripInlineComments(node.evidence.snippet)
        : node.evidence.snippet;
      body.appendChild(
        el("div", { className: "snippet-wrap" }, [
          el("div", { className: "snippet-head" }, [
            el("span", { textContent: node.evidence.ref }),
            el("span", { textContent: hideComments ? "comments hidden" : "verbatim" }),
          ]),
          el("pre", { className: "snippet-code" }, [el("code", { textContent: codeText })]),
        ]),
      );
    }

    if (node.payloadTable?.length) {
      const tbody = el("tbody");
      for (const row of node.payloadTable) {
        tbody.appendChild(
          el("tr", {}, [
            el("td", {}, [el("code", { textContent: row.field })]),
            el("td", { textContent: row.source }),
            el("td", { textContent: row.transform }),
            el("td", {}, [el("code", { textContent: row.requestField })]),
            el("td", {}, [el("code", { textContent: row.example })]),
          ]),
        );
      }
      const table = el("table", { className: "payload-table" }, [
        el("caption", { textContent: "Payload builder mapping (sanitized examples)" }),
        el("thead", {}, [
          el("tr", {}, [
            el("th", { scope: "col", textContent: "Field" }),
            el("th", { scope: "col", textContent: "Source var" }),
            el("th", { scope: "col", textContent: "Transform" }),
            el("th", { scope: "col", textContent: "Request field" }),
            el("th", { scope: "col", textContent: "Example" }),
          ]),
        ]),
        tbody,
      ]);
      body.appendChild(el("div", { className: "table-scroll" }, [table]));
    }
  }

  function selectNode(node, flowNodesById) {
    selectedNodeId = node.id;
    for (const btn of els.flowCanvas.querySelectorAll(".flow-node")) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-node-id") === node.id));
    }
    renderEvidence(flowNodesById.get(node.id) || node);
  }

  function renderExecution(execution) {
    const fc = els.flowCanvas;
    fc.innerHTML = "";
    const flowNodesById = new Map();

    // Return-path visual rail linking final green UI destination back up to origin screen element
    const rail = el("div", { className: "flow-return-rail", "aria-hidden": "true" }, [
      el("div", { className: "flow-return-line" }),
      el("div", { className: "flow-return-bottom-arm" }),
      el("span", { className: "flow-return-label", textContent: "updates original UI" }),
    ]);
    fc.appendChild(rail);

    const makeNodeBtn = (n) => {
      flowNodesById.set(n.id, n);
      const btn = el(
        "button",
        {
          type: "button",
          className: "flow-node",
          "data-node-id": n.id,
          "data-role": n.role,
          "data-verification": n.verification,
          "aria-pressed": "false",
        },
        [
          el("div", { className: "flow-node-top" }, [
            el("span", { className: "flow-node-title", textContent: n.title }),
            statusBadge(n.verification),
          ]),
          el("span", { className: "flow-node-sub", textContent: n.subtitle }),
        ],
      );
      btn.addEventListener("click", () => selectNode(n, flowNodesById));
      return btn;
    };

    const steps = execution.steps || [];
    steps.forEach((step, idx) => {
      const row = el("div", { className: `flow-step-row${step.branch ? " has-branch" : ""}` });
      const primaryWrap = el("div", { className: "flow-primary-wrap" }, [makeNodeBtn(step)]);

      if (step.isReturn && step.returnToCallout) {
        const target = mapData.callouts.find((c) => c.id === step.returnToCallout);
        if (target) {
          const jump = el("button", {
            type: "button",
            className: "btn-subtle btn-xs return-jump-btn",
            textContent: `↑ Highlight target region: ${target.label}`,
          });
          jump.addEventListener("click", () => {
            selectCallout(target.id, false);
            document
              .getElementById(`rect-${target.id}`)
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          });
          primaryWrap.appendChild(jump);
        }
      }
      row.appendChild(primaryWrap);

      if (step.branch?.node) {
        row.appendChild(
          el("div", { className: "branch-box" }, [
            el("span", { className: "branch-caption", textContent: step.branch.label }),
            makeNodeBtn(step.branch.node),
          ]),
        );
      }

      fc.appendChild(row);

      if (idx < steps.length - 1) {
        fc.appendChild(
          el("div", { className: "flow-connector", "aria-hidden": "true" }, [
            step.edgeLabel
              ? el("span", { className: "flow-edge-label", textContent: step.edgeLabel })
              : null,
          ]),
        );
      }
    });

    // Auto-select the richest informative step (payload builder if present, else first step)
    const preferred = steps.find((s) => s.payloadTable?.length) || steps[0];
    if (preferred) selectNode(preferred, flowNodesById);
  }

  function selectCallout(id, announce = true) {
    const callout = mapData.callouts.find((c) => c.id === id);
    const flow = mapData.flows[id];
    if (!callout || !flow) return;

    selectedCalloutId = id;
    applySelectionStyles();
    scheduleRedraw();

    els.level2Heading.textContent = `Level 2 — ${flow.title}`;
    els.level2Subtitle.textContent = flow.subtitle;

    els.level2Meta.innerHTML = "";
    els.level2Meta.appendChild(statusBadge(callout.verification));
    els.level2Meta.appendChild(
      el("span", {
        className: "status-dot-label",
        textContent: `${callout.sourcePath}:${callout.lines}`,
      }),
    );

    renderStructure(flow.structure);
    renderExecution(flow.execution);

    if (announce) {
      els.liveAnnouncer.textContent = `Loaded Level 2 flow for ${callout.label}.`;
    }
  }

  function renderFindingsAndTree() {
    els.findingsContent.innerHTML = "";
    const verifRow = el("div", { className: "verif-legend" });
    for (const v of mapData.verificationLegend) {
      verifRow.appendChild(
        el("span", {
          className: "status-dot-label",
          "data-status": v.status,
          title: v.desc,
          textContent: `${v.label}: ${v.desc}`,
        }),
      );
    }
    els.findingsContent.appendChild(verifRow);

    const ul = el("ul", { className: "finding-list" });
    for (const f of mapData.findings) {
      ul.appendChild(
        el("li", { className: "finding-item", "data-severity": f.severity }, [
          el("strong", { textContent: f.title }),
          el("span", { textContent: f.text }),
        ]),
      );
    }
    els.findingsContent.appendChild(ul);

    els.treeContent.innerHTML = "";
    const renderNode = (node) => {
      const li = el("li", {}, [
        el("span", { textContent: node.name }),
        node.symbol
          ? el("span", { className: "tree-symbol", textContent: ` — ${node.symbol}` })
          : null,
      ]);
      if (node.children?.length) {
        li.appendChild(el("ul", { className: "tree-list" }, node.children.map(renderNode)));
      }
      return li;
    };
    els.treeContent.appendChild(
      el("ul", { className: "tree-list" }, [renderNode(mapData.appComponentTree.root)]),
    );
  }

  function bindControls() {
    els.toggleUnrelated.addEventListener("click", () => {
      dimUnrelated = !dimUnrelated;
      els.toggleUnrelated.setAttribute("aria-pressed", String(dimUnrelated));
      applySelectionStyles();
      scheduleRedraw();
    });

    els.toggleComments.addEventListener("click", () => {
      hideComments = !hideComments;
      els.toggleComments.setAttribute("aria-pressed", String(hideComments));
      const flow = mapData?.flows[selectedCalloutId];
      if (!flow) return;
      const all = [];
      for (const s of flow.execution.steps) {
        all.push(s);
        if (s.branch?.node) all.push(s.branch.node);
      }
      renderEvidence(all.find((n) => n.id === selectedNodeId) || null);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        // Collapse node detail cleanly without disturbing Level 1 selection
        if (selectedNodeId) {
          selectedNodeId = null;
          for (const btn of els.flowCanvas.querySelectorAll(".flow-node")) {
            btn.setAttribute("aria-pressed", "false");
          }
          renderEvidence(null);
        }
      }
    });

    const ro = new ResizeObserver(() => scheduleRedraw());
    ro.observe(els.stage);
    ro.observe(els.screenFrame);
    window.addEventListener("resize", scheduleRedraw);
    els.screenImage.addEventListener("load", scheduleRedraw);
    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleRedraw);
    }
  }

  async function init() {
    try {
      mapData = await loadMap();
    } catch (err) {
      els.headerMeta.textContent = err.message;
      return;
    }

    renderHeader();
    renderLevel1();
    renderFindingsAndTree();
    bindControls();

    const defaultId = mapData.defaultSelectedId || mapData.callouts[0]?.id;
    if (defaultId) selectCallout(defaultId, false);
    scheduleRedraw();
  }

  init();
})();
