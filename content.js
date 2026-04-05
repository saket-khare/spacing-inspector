(() => {
  "use strict";

  // ── constants ─────────────────────────────────────────────────────────────
  const BLOCK_TAGS = new Set([
    "DIV",
    "SECTION",
    "ARTICLE",
    "P",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "HEADER",
    "FOOTER",
    "NAV",
    "UL",
    "OL",
    "LI",
    "FIGURE",
    "FIGCAPTION",
    "MAIN",
    "ASIDE",
    "FORM",
    "FIELDSET",
    "BLOCKQUOTE",
    "PRE",
    "TABLE",
    "THEAD",
    "TBODY",
    "TFOOT",
    "TR",
    "TD",
    "TH",
    "BUTTON",
    "A",
    "SPAN",
    "LABEL",
    "INPUT",
    "SELECT",
    "TEXTAREA",
    "IMG",
    "SVG",
  ]);
  const MIN_PX = 4;
  const TICK = 5;
  const C = {
    orange: "#f97316",
    green: "#22c55e",
    blue: "#3b82f6",
    purple: "#a855f7",
    pink: "#ec4899",
    fuchsia: "#d946ef",
    slate: "#64748b",
    cyan: "#06b6d4",
  };
  const MODES = {
    spacing: {
      label: "Spacing",
      key: "1",
      accent: C.orange,
      hint: "margin · padding · gap",
    },
    typography: {
      label: "Typography",
      key: "2",
      accent: C.fuchsia,
      hint: "font · size · line-height",
    },
    colors: {
      label: "Colors",
      key: "3",
      accent: C.pink,
      hint: "bg · text · border · contrast",
    },
    box: {
      label: "Box",
      key: "4",
      accent: C.cyan,
      hint: "display · position · z-index",
    },
  };

  // ── state ─────────────────────────────────────────────────────────────────
  let active = false;
  let mode = "spacing";
  let lockedEl = null;
  let currentEl = null;
  let currentHoverEl = null;
  let overlayLayer = null;
  let infoPanel = null;
  let legend = null;
  let hintBadge = null;
  let rafId = null;

  // ── keyboard ──────────────────────────────────────────────────────────────
  document.addEventListener("keydown", (e) => {
    if (e.shiftKey && e.key === "S") {
      toggle();
      return;
    }
    if (!active) return;
    if (e.key === "Escape" && lockedEl) {
      unlock();
      return;
    }
    const modeKeys = { 1: "spacing", 2: "typography", 3: "colors", 4: "box" };
    if (modeKeys[e.key]) switchMode(modeKeys[e.key]);
  });

  // ── init ──────────────────────────────────────────────────────────────────
  hintBadge = buildHintBadge();

  // ── toggle ────────────────────────────────────────────────────────────────
  function toggle() {
    if (active) {
      teardown();
      active = false;
      hintBadge.style.display = "";
    } else {
      hintBadge.style.display = "none";
      setup();
      active = true;
    }
  }

  function switchMode(m) {
    mode = m;
    updateLegendMode();
    if (lockedEl) renderCurrentMode(lockedEl);
    else if (currentEl) renderCurrentMode(currentEl);
  }

  // ── setup / teardown ──────────────────────────────────────────────────────
  function setup() {
    overlayLayer = mkEl("div", {
      id: "__si_layer",
      position: "fixed",
      top: "0",
      left: "0",
      width: "100vw",
      height: "100vh",
      pointerEvents: "none",
      overflow: "visible",
      zIndex: "2147483644",
    });
    infoPanel = buildInfoPanel();
    legend = buildLegend();
    document.body.append(overlayLayer, infoPanel, legend);

    document.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScrollResize, { passive: true });
    window.addEventListener("resize", onScrollResize, { passive: true });
  }

  function teardown() {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("scroll", onScrollResize);
    window.removeEventListener("resize", onScrollResize);
    stopRaf();
    overlayLayer?.remove();
    overlayLayer = null;
    infoPanel?.remove();
    infoPanel = null;
    legend?.remove();
    legend = null;
    lockedEl = null;
    currentEl = null;
    currentHoverEl = null;
  }

  function unlock() {
    lockedEl = null;
    currentHoverEl = null;
    stopRaf();
    clearOverlay();
    updateLegendLockState(false);
  }

  function stopRaf() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // ── events ────────────────────────────────────────────────────────────────
  function onMouseMove(e) {
    const target = getBlockEl(e.target);
    if (lockedEl) {
      const next = target && target !== lockedEl ? target : null;
      if (next !== currentHoverEl) currentHoverEl = next;
      return;
    }
    if (target && target !== currentEl) {
      currentEl = target;
      renderCurrentMode(target);
    }
  }

  function onClick(e) {
    if (!active) return;
    if (legend?.contains(e.target) || infoPanel?.contains(e.target)) return;
    e.stopPropagation();
    e.preventDefault();

    if (lockedEl) {
      unlock();
      return;
    }

    const target = getBlockEl(e.target);
    if (!target) return;
    lockedEl = target;
    currentEl = target;
    currentHoverEl = null;
    updateLegendLockState(true);
    renderCurrentMode(target);

    (function loop() {
      if (!lockedEl) return;
      if (currentHoverEl) renderDistanceMode(lockedEl, currentHoverEl);
      else renderCurrentMode(lockedEl);
      rafId = requestAnimationFrame(loop);
    })();
  }

  function onScrollResize() {
    if (!lockedEl && currentEl) renderCurrentMode(currentEl);
  }

  // ── element picker ────────────────────────────────────────────────────────
  const SI_IDS = new Set([
    "__si_layer",
    "__si_info",
    "__si_legend",
    "__si_hint",
  ]);
  function getBlockEl(node) {
    while (node && node !== document.documentElement) {
      if (
        node.nodeType === 1 &&
        BLOCK_TAGS.has(node.tagName) &&
        !SI_IDS.has(node.id)
      )
        return node;
      node = node.parentElement;
    }
    return null;
  }

  function clearOverlay() {
    if (overlayLayer) overlayLayer.innerHTML = "";
    if (infoPanel) infoPanel.style.display = "none";
  }

  // ── mode dispatcher ───────────────────────────────────────────────────────
  function renderCurrentMode(target) {
    if (!overlayLayer || !target) return;
    overlayLayer.innerHTML = "";
    const style = window.getComputedStyle(target);
    const rect = target.getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    ({
      spacing: renderSpacingMode,
      typography: renderTypographyMode,
      colors: renderColorsMode,
      box: renderBoxMode,
    })[mode](target, rect, style);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MODE 1 — SPACING
  // ═══════════════════════════════════════════════════════════════════════════
  function renderSpacingMode(target, rect, style) {
    const { left: x, top: y, width: w, height: h } = rect;
    drawOutline(x, y, w, h, "rgba(99,179,237,0.6)");

    const mt = pxv(style.marginTop),
      mb = pxv(style.marginBottom);
    const ml = pxv(style.marginLeft),
      mr = pxv(style.marginRight);
    if (mt >= MIN_PX) drawHBracket(x, y - mt, w, mt, C.orange, mt);
    if (mb >= MIN_PX) drawHBracket(x, y + h, w, mb, C.orange, mb);
    if (ml >= MIN_PX) drawVBracket(x - ml, y, ml, h, C.orange, ml);
    if (mr >= MIN_PX) drawVBracket(x + w, y, mr, h, C.orange, mr);

    const pt = pxv(style.paddingTop),
      pb = pxv(style.paddingBottom);
    const pl = pxv(style.paddingLeft),
      pr = pxv(style.paddingRight);
    if (pt >= MIN_PX) drawHBracket(x, y, w, pt, C.green, pt);
    if (pb >= MIN_PX) drawHBracket(x, y + h - pb, w, pb, C.green, pb);
    if (pl >= MIN_PX) drawVBracket(x, y, pl, h, C.green, pl);
    if (pr >= MIN_PX) drawVBracket(x + w - pr, y, pr, h, C.green, pr);

    const display = style.display;
    if (/flex|grid/.test(display)) {
      const rg = pxv(style.rowGap || style.gridRowGap);
      const cg = pxv(style.columnGap || style.gridColumnGap);
      const kids = visibleKids(target);
      if (kids.length >= 2) {
        const r0 = kids[0].getBoundingClientRect();
        const r1 = kids[1].getBoundingClientRect();
        const isRow =
          display.includes("grid") ||
          style.flexDirection === "row" ||
          style.flexDirection === "row-reverse";
        if (isRow && cg >= MIN_PX) {
          const g = r1.left - r0.right;
          if (g >= MIN_PX) drawVBracket(r0.right, y, g, h, C.blue, g);
        }
        if (!isRow && rg >= MIN_PX) {
          const g = r1.top - r0.bottom;
          if (g >= MIN_PX) drawHBracket(x, r0.bottom, w, g, C.blue, g);
        }
      }
    }

    setInfoHTML(
      buildSpacingPanel(target, rect, { mt, mr, mb, ml, pt, pr, pb, pl }),
    );
  }

  function buildSpacingPanel(target, rect, sp) {
    const row = (lbl, color, t, r, b, l) => {
      const v = [t, r, b, l].map((n) => Math.round(n));
      if (v.every((n) => n < MIN_PX)) return "";
      const f = (n, dir) =>
        n >= MIN_PX
          ? `<span class="__si_val" data-copy="${n}px" style="cursor:pointer;color:#e2e8f0" title="click to copy">${dir}<b>${n}</b></span>`
          : `<span style="opacity:.22">${dir}—</span>`;
      return `<div style="display:flex;gap:5px;align-items:baseline;margin:1px 0">
        <span style="color:${color};font-weight:700;min-width:50px;font-size:10px">${lbl}</span>
        <span style="color:#94a3b8;font-size:9px;display:flex;gap:4px">
          ${f(v[0], "T")}${f(v[1], "R")}${f(v[2], "B")}${f(v[3], "L")}
        </span></div>`;
    };
    return `
      ${elHeading(target, rect)}
      ${row("margin", C.orange, sp.mt, sp.mr, sp.mb, sp.ml)}
      ${row("padding", C.green, sp.pt, sp.pr, sp.pb, sp.pl)}
      ${copyHint()}`;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MODE 2 — TYPOGRAPHY
  // ═══════════════════════════════════════════════════════════════════════════
  function renderTypographyMode(target, rect, style) {
    const { left: x, top: y, width: w, height: h } = rect;
    const accent = C.fuchsia;
    drawOutline(x, y, w, h, `${accent}88`);

    const fs = pxv(style.fontSize);
    const lh = pxv(style.lineHeight);

    // font-size bracket — left side of element
    if (fs >= 1) {
      const bx = x - 28;
      drawVBracket(bx, y + (h - fs) / 2, 10, fs, accent, fs);
    }
    // line-height bracket — further left
    if (lh > fs && lh >= 1) {
      const bx = x - 48;
      drawVBracket(bx, y + (h - lh) / 2, 10, lh, `${accent}99`, lh);
    }

    setInfoHTML(buildTypographyPanel(target, rect, style));
  }

  function buildTypographyPanel(target, rect, style) {
    const rows = [
      [
        "font-family",
        style.fontFamily.split(",")[0].replace(/['"]/g, "").trim(),
        C.fuchsia,
      ],
      ["font-size", style.fontSize, C.fuchsia],
      ["font-weight", style.fontWeight, C.fuchsia],
      ["line-height", style.lineHeight, C.fuchsia],
      ["letter-spc", style.letterSpacing, C.fuchsia],
      ["text-align", style.textAlign, C.fuchsia],
      [
        "transform",
        style.textTransform !== "none" ? style.textTransform : "—",
        C.fuchsia,
      ],
      ["color", rgbToHex(style.color), C.fuchsia],
      [
        "decoration",
        style.textDecoration !== "none"
          ? style.textDecoration.split(" ")[0]
          : "—",
        C.fuchsia,
      ],
    ];
    const rowHtml = rows
      .map(([k, v]) =>
        v && v !== "none" && v !== "—"
          ? `
      <div style="display:flex;gap:6px;align-items:baseline;margin:1px 0">
        <span style="color:${C.slate};font-size:9px;min-width:68px">${k}</span>
        <span class="__si_val" data-copy="${v}" style="color:#e2e8f0;cursor:pointer;font-size:10px" title="click to copy">${v}</span>
      </div>`
          : "",
      )
      .join("");
    return `${elHeading(target, rect)}<div style="margin-top:6px">${rowHtml}</div>${copyHint()}`;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MODE 3 — COLORS
  // ═══════════════════════════════════════════════════════════════════════════
  function renderColorsMode(target, rect, style) {
    const { left: x, top: y, width: w, height: h } = rect;
    drawOutline(x, y, w, h, `${C.pink}88`);

    // draw color swatch chips along the bottom-left of the element
    const colors = [
      { label: "bg", value: style.backgroundColor },
      { label: "color", value: style.color },
      { label: "border", value: style.borderColor },
    ].filter((c) => !isTransparent(c.value));

    colors.forEach((c, i) => {
      const hex = rgbToHex(c.value);
      const sw = swatchNode(hex, c.label);
      sw.style.position = "fixed";
      sw.style.left = x + i * 72 + "px";
      sw.style.top = y + h + 4 + "px";
      overlayLayer.appendChild(sw);
    });

    setInfoHTML(buildColorsPanel(target, rect, style));
  }

  function buildColorsPanel(target, rect, style) {
    const bg = style.backgroundColor;
    const fg = style.color;
    const bd = style.borderColor;
    const contrast = getContrastRatio(fg, bg);
    const wcag = wcagBadge(contrast);

    const colorRow = (lbl, raw) => {
      if (isTransparent(raw)) return "";
      const hex = rgbToHex(raw);
      return `<div style="display:flex;gap:8px;align-items:center;margin:2px 0">
        <span style="color:${C.slate};font-size:9px;min-width:44px">${lbl}</span>
        <span style="width:12px;height:12px;border-radius:3px;background:${hex};border:1px solid rgba(255,255,255,.15);flex-shrink:0;display:inline-block"></span>
        <span class="__si_val" data-copy="${hex}" style="color:#e2e8f0;cursor:pointer;font-size:10px" title="click to copy">${hex}</span>
      </div>`;
    };

    const contrastRow =
      !isTransparent(bg) && !isTransparent(fg)
        ? `
      <div style="margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,.08)">
        <div style="display:flex;gap:6px;align-items:center">
          <span style="color:${C.slate};font-size:9px;min-width:60px">contrast</span>
          <span style="color:#e2e8f0;font-size:10px;font-weight:700">${contrast.toFixed(2)}:1</span>
          <span style="background:${wcag.bg};color:#fff;font-size:8px;font-weight:700;padding:1px 6px;border-radius:20px">${wcag.label}</span>
        </div>
        <div style="color:#475569;font-size:9px;margin-top:2px">AA ≥4.5 · AAA ≥7 · Large ≥3</div>
      </div>`
        : "";

    return `${elHeading(target, rect)}
      <div style="margin-top:6px">
        ${colorRow("bg", bg)}
        ${colorRow("text", fg)}
        ${colorRow("border", bd)}
      </div>
      ${contrastRow}
      ${copyHint()}`;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // MODE 4 — BOX MODEL
  // ═══════════════════════════════════════════════════════════════════════════
  function renderBoxMode(target, rect, style) {
    const { left: x, top: y, width: w, height: h } = rect;
    drawOutline(x, y, w, h, `${C.cyan}88`);

    // dimension labels on edges
    dimLabel(x + w / 2, y - 10, `${Math.round(w)}px`, C.cyan); // width top
    dimLabel(x + w + 6, y + h / 2, `${Math.round(h)}px`, C.cyan); // height right

    // border-radius corners
    const br = pxv(style.borderRadius);
    if (br >= 1) {
      dimLabel(x + 6, y + 6, `r${Math.round(br)}`, `${C.cyan}cc`);
    }

    setInfoHTML(buildBoxPanel(target, rect, style));
  }

  function buildBoxPanel(target, rect, style) {
    const badge = (v, color) =>
      `<span style="background:${color}22;color:${color};font-size:9px;padding:1px 6px;border-radius:20px;border:1px solid ${color}44">${v}</span>`;

    const displayColor =
      {
        flex: C.blue,
        "inline-flex": C.blue,
        grid: C.green,
        "inline-grid": C.green,
        block: C.cyan,
        inline: C.slate,
        "inline-block": C.cyan,
        none: "#ef4444",
      }[style.display] || C.slate;

    const posColor =
      {
        fixed: "#f43f5e",
        absolute: C.orange,
        sticky: C.fuchsia,
        relative: C.slate,
        static: "#334155",
      }[style.position] || C.slate;

    const zi = style.zIndex !== "auto" ? style.zIndex : "—";

    const rows = [
      ["width", Math.round(rect.width) + "px"],
      ["height", Math.round(rect.height) + "px"],
      ["min-w", style.minWidth !== "0px" ? style.minWidth : "—"],
      ["max-w", style.maxWidth !== "none" ? style.maxWidth : "—"],
      ["overflow", style.overflow !== "visible" ? style.overflow : "—"],
      ["opacity", style.opacity !== "1" ? style.opacity : "—"],
      ["b-radius", style.borderRadius !== "0px" ? style.borderRadius : "—"],
      [
        "border",
        style.borderWidth !== "0px"
          ? `${style.borderWidth} ${style.borderStyle}`
          : "—",
      ],
    ].filter(([, v]) => v !== "—");

    return `${elHeading(target, rect)}
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0">
        ${badge(style.display, displayColor)}
        ${badge(style.position, posColor)}
        ${zi !== "—" ? badge("z:" + zi, C.fuchsia) : ""}
      </div>
      ${rows
        .map(
          ([k, v]) => `
        <div style="display:flex;gap:6px;align-items:baseline;margin:1px 0">
          <span style="color:${C.slate};font-size:9px;min-width:54px">${k}</span>
          <span class="__si_val" data-copy="${v}" style="color:#e2e8f0;cursor:pointer;font-size:10px" title="click to copy">${v}</span>
        </div>`,
        )
        .join("")}
      ${copyHint()}`;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DISTANCE MODE (meta — works over any base mode)
  // ═══════════════════════════════════════════════════════════════════════════
  function renderDistanceMode(a, b) {
    if (!overlayLayer || !a || !b) return;
    overlayLayer.innerHTML = "";
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();

    drawOutline(ra.left, ra.top, ra.width, ra.height, "rgba(99,179,237,0.7)");
    drawOutline(rb.left, rb.top, rb.width, rb.height, `${C.purple}88`);

    const d = measureDistances(ra, rb);
    if (d.top)
      drawHBracket(d.top.x, d.top.y, d.top.w, d.top.size, C.purple, d.top.size);
    if (d.bottom)
      drawHBracket(
        d.bottom.x,
        d.bottom.y,
        d.bottom.w,
        d.bottom.size,
        C.purple,
        d.bottom.size,
      );
    if (d.left)
      drawVBracket(
        d.left.x,
        d.left.y,
        d.left.size,
        d.left.h,
        C.purple,
        d.left.size,
      );
    if (d.right)
      drawVBracket(
        d.right.x,
        d.right.y,
        d.right.size,
        d.right.h,
        C.purple,
        d.right.size,
      );
    drawGuideLines(ra, rb, d);

    setInfoHTML(buildDistancePanel(a, b, ra, rb, d));
  }

  function measureDistances(ra, rb) {
    const xOL = Math.max(ra.left, rb.left),
      xOR = Math.min(ra.right, rb.right);
    const yOT = Math.max(ra.top, rb.top),
      yOB = Math.min(ra.bottom, rb.bottom);
    const hx = xOL < xOR,
      hy = yOT < yOB;
    const bw = hx ? xOR - xOL : Math.min(ra.width, rb.width) * 0.55;
    const bh = hy ? yOB - yOT : Math.min(ra.height, rb.height) * 0.55;
    const bx = hx ? xOL : (ra.left + ra.right) / 2 - bw / 2;
    const by = hy ? yOT : (ra.top + ra.bottom) / 2 - bh / 2;
    const out = { top: null, bottom: null, left: null, right: null };

    // vertical
    if (rb.bottom <= ra.top) {
      const s = ra.top - rb.bottom;
      if (s >= 1) out.top = { x: bx, y: rb.bottom, w: bw, size: s };
    } else if (rb.top >= ra.bottom) {
      const s = rb.top - ra.bottom;
      if (s >= 1) out.bottom = { x: bx, y: ra.bottom, w: bw, size: s };
    } else if (rb.top >= ra.top && rb.bottom <= ra.bottom) {
      const st = rb.top - ra.top,
        sb = ra.bottom - rb.bottom;
      if (st >= MIN_PX) out.top = { x: bx, y: ra.top, w: bw, size: st };
      if (sb >= MIN_PX) out.bottom = { x: bx, y: rb.bottom, w: bw, size: sb };
    } else if (ra.top >= rb.top && ra.bottom <= rb.bottom) {
      const st = ra.top - rb.top,
        sb = rb.bottom - ra.bottom;
      if (st >= MIN_PX) out.top = { x: bx, y: rb.top, w: bw, size: st };
      if (sb >= MIN_PX) out.bottom = { x: bx, y: ra.bottom, w: bw, size: sb };
    }

    // horizontal
    if (rb.right <= ra.left) {
      const s = ra.left - rb.right;
      if (s >= 1) out.left = { x: rb.right, y: by, size: s, h: bh };
    } else if (rb.left >= ra.right) {
      const s = rb.left - ra.right;
      if (s >= 1) out.right = { x: ra.right, y: by, size: s, h: bh };
    } else if (rb.left >= ra.left && rb.right <= ra.right) {
      const sl = rb.left - ra.left,
        sr = ra.right - rb.right;
      if (sl >= MIN_PX) out.left = { x: ra.left, y: by, size: sl, h: bh };
      if (sr >= MIN_PX) out.right = { x: rb.right, y: by, size: sr, h: bh };
    } else if (ra.left >= rb.left && ra.right <= rb.right) {
      const sl = ra.left - rb.left,
        sr = rb.right - ra.right;
      if (sl >= MIN_PX) out.left = { x: rb.left, y: by, size: sl, h: bh };
      if (sr >= MIN_PX) out.right = { x: ra.right, y: by, size: sr, h: bh };
    }
    return out;
  }

  function drawGuideLines(ra, rb, d) {
    const col = `${C.purple}44`;
    if (d.top) {
      const cx = d.top.x + d.top.w / 2;
      dashedV(
        cx,
        Math.min(ra.top, rb.bottom),
        Math.max(ra.top, rb.bottom),
        col,
      );
    }
    if (d.bottom) {
      const cx = d.bottom.x + d.bottom.w / 2;
      dashedV(
        cx,
        Math.min(ra.bottom, rb.top),
        Math.max(ra.bottom, rb.top),
        col,
      );
    }
    if (d.left) {
      const cy = d.left.y + d.left.h / 2;
      dashedH(
        Math.min(ra.left, rb.right),
        Math.max(ra.left, rb.right),
        cy,
        col,
      );
    }
    if (d.right) {
      const cy = d.right.y + d.right.h / 2;
      dashedH(
        Math.min(ra.right, rb.left),
        Math.max(ra.right, rb.left),
        cy,
        col,
      );
    }
  }

  function buildDistancePanel(a, b, ra, rb, d) {
    const dr = (dir, val) =>
      val === null
        ? ""
        : `
      <div style="display:flex;gap:6px;align-items:baseline;margin:1px 0">
        <span style="color:${C.slate};font-size:9px;min-width:46px">${dir}</span>
        <span class="__si_val" data-copy="${Math.round(val)}px" style="color:#c4b5fd;cursor:pointer;font-size:10px;font-weight:700" title="click to copy">${Math.round(val)}px</span>
      </div>`;
    return `
      <div style="color:#94a3b8;font-size:10px;margin-bottom:2px">
        <span style="color:rgba(99,179,237,.9)">${elLabel(a)}</span>
        <span style="color:#475569;font-size:9px;margin:0 4px">↔</span>
        <span style="color:${C.purple}99">${elLabel(b)}</span>
      </div>
      <div style="color:#475569;font-size:9px;margin-bottom:7px">
        ${Math.round(ra.width)}×${Math.round(ra.height)} &nbsp;·&nbsp; ${Math.round(rb.width)}×${Math.round(rb.height)}
      </div>
      <div style="color:${C.slate};font-size:9px;margin-bottom:3px;text-transform:uppercase;letter-spacing:.05em">Distance</div>
      ${dr("top", d.top ? d.top.size : null)}
      ${dr("bottom", d.bottom ? d.bottom.size : null)}
      ${dr("left", d.left ? d.left.size : null)}
      ${dr("right", d.right ? d.right.size : null)}
      <div style="color:#334155;font-size:9px;margin-top:6px">click · Esc to unlock</div>
      ${copyHint()}`;
  }

  // ── drawing primitives ────────────────────────────────────────────────────
  function drawOutline(x, y, w, h, color) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      position: "fixed",
      left: x + "px",
      top: y + "px",
      width: w + "px",
      height: h + "px",
      outline: `1.5px solid ${color}`,
      pointerEvents: "none",
      boxSizing: "border-box",
    });
    overlayLayer.appendChild(d);
  }

  // Horizontal bracket: measures vertical distance `size` starting at y,
  // drawn as a centered horizontal line spanning x → x+width
  function drawHBracket(x, y, width, size, color, value) {
    if (width < 2 || size < 1) return;
    const mid = y + size / 2;
    drawRect(x, mid - TICK, 2, TICK * 2, color);
    drawRect(x + width - 2, mid - TICK, 2, TICK * 2, color);
    drawRect(x, mid - 1, width, 2, color);
    drawLabel(x + width / 2, mid, value, color);
  }

  // Vertical bracket: measures horizontal distance `size` starting at x,
  // drawn as a centered vertical line spanning y → y+height
  function drawVBracket(x, y, size, height, color, value) {
    if (height < 2 || size < 1) return;
    const mid = x + size / 2;
    drawRect(mid - TICK, y, TICK * 2, 2, color);
    drawRect(mid - TICK, y + height - 2, TICK * 2, 2, color);
    drawRect(mid - 1, y, 2, height, color);
    drawLabel(mid, y + height / 2, value, color);
  }

  function drawRect(x, y, w, h, color) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      position: "fixed",
      left: x + "px",
      top: y + "px",
      width: w + "px",
      height: h + "px",
      background: color,
      pointerEvents: "none",
    });
    overlayLayer.appendChild(d);
  }

  function drawLabel(cx, cy, value, color) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      position: "fixed",
      left: cx + "px",
      top: cy + "px",
      transform: "translate(-50%,-50%)",
      background: color,
      color: "#fff",
      fontSize: "10px",
      fontFamily: "ui-monospace,monospace",
      fontWeight: "700",
      lineHeight: "1.4",
      padding: "1px 5px",
      borderRadius: "20px",
      whiteSpace: "nowrap",
      pointerEvents: "none",
      boxShadow: "0 1px 4px rgba(0,0,0,.45)",
      zIndex: "1",
    });
    d.textContent = Math.round(value) + "px";
    overlayLayer.appendChild(d);
  }

  function dimLabel(cx, cy, text, color) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      position: "fixed",
      left: cx + "px",
      top: cy + "px",
      transform: "translate(-50%,-50%)",
      color: color,
      fontSize: "10px",
      fontFamily: "ui-monospace,monospace",
      fontWeight: "700",
      whiteSpace: "nowrap",
      pointerEvents: "none",
      textShadow: "0 1px 3px rgba(0,0,0,.8)",
    });
    d.textContent = text;
    overlayLayer.appendChild(d);
  }

  function swatchNode(hex, label) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      display: "flex",
      alignItems: "center",
      gap: "4px",
      background: "rgba(10,10,10,.88)",
      padding: "3px 7px",
      borderRadius: "20px",
      fontSize: "10px",
      fontFamily: "ui-monospace,monospace",
      color: "#e2e8f0",
      backdropFilter: "blur(4px)",
      pointerEvents: "none",
    });
    d.innerHTML = `<span style="width:10px;height:10px;border-radius:2px;background:${hex};display:inline-block;border:1px solid rgba(255,255,255,.2)"></span>${label} ${hex}`;
    return d;
  }

  function dashedV(x, y1, y2, color) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      position: "fixed",
      left: x + "px",
      top: y1 + "px",
      width: "0",
      height: y2 - y1 + "px",
      borderLeft: `1px dashed ${color}`,
      pointerEvents: "none",
    });
    overlayLayer.appendChild(d);
  }

  function dashedH(x1, x2, y, color) {
    const d = document.createElement("div");
    Object.assign(d.style, {
      position: "fixed",
      left: x1 + "px",
      top: y + "px",
      width: x2 - x1 + "px",
      height: "0",
      borderTop: `1px dashed ${color}`,
      pointerEvents: "none",
    });
    overlayLayer.appendChild(d);
  }

  // ── info panel ────────────────────────────────────────────────────────────
  function buildInfoPanel() {
    const d = mkEl("div", {
      id: "__si_info",
      position: "fixed",
      bottom: "62px",
      right: "16px",
      zIndex: "2147483647",
      background: "rgba(10,10,10,0.93)",
      color: "#e2e8f0",
      fontSize: "11px",
      fontFamily: "ui-monospace,monospace",
      padding: "10px 14px",
      borderRadius: "12px",
      minWidth: "210px",
      display: "none",
      lineHeight: "1.8",
      backdropFilter: "blur(10px)",
      boxShadow: "0 4px 24px rgba(0,0,0,.6)",
      userSelect: "none",
    });
    // copy-on-click for values
    d.addEventListener("click", (e) => {
      const val = e.target.closest(".__si_val")?.dataset?.copy;
      if (!val) return;
      navigator.clipboard.writeText(val).then(() => {
        const orig = e.target.textContent;
        e.target.textContent = "✓ copied";
        setTimeout(() => {
          e.target.textContent = orig;
        }, 900);
      });
    });
    return d;
  }

  function setInfoHTML(html) {
    if (!infoPanel) return;
    infoPanel.innerHTML = html;
    infoPanel.style.display = "";
  }

  function elHeading(target, rect) {
    const lock = lockedEl
      ? `<span style="color:${C.orange};font-size:9px;margin-left:6px">● locked · Esc</span>`
      : `<span style="color:#334155;font-size:9px;margin-left:6px">click to lock</span>`;
    return `
      <div style="color:#94a3b8;font-size:10px;margin-bottom:2px">${elLabel(target)}${lock}</div>
      <div style="color:#334155;font-size:9px;margin-bottom:7px">${Math.round(rect.width)} × ${Math.round(rect.height)} px</div>`;
  }

  function copyHint() {
    return `<div style="color:#1e293b;font-size:8px;margin-top:6px;letter-spacing:.04em">CLICK VALUE TO COPY</div>`;
  }

  function elLabel(target) {
    const tag = target.tagName.toLowerCase();
    const id = target.id ? `#${target.id}` : "";
    const cls =
      typeof target.className === "string" && target.className
        ? "." + target.className.trim().split(/\s+/).slice(0, 2).join(".")
        : "";
    return `${tag}${id}${cls}`;
  }

  // ── legend ────────────────────────────────────────────────────────────────
  function buildLegend() {
    const d = mkEl("div", {
      id: "__si_legend",
      position: "fixed",
      bottom: "16px",
      right: "16px",
      zIndex: "2147483647",
      background: "rgba(10,10,10,.9)",
      color: "#e2e8f0",
      fontSize: "11px",
      fontFamily: "system-ui,sans-serif",
      padding: "5px 8px",
      borderRadius: "24px",
      display: "flex",
      alignItems: "center",
      gap: "4px",
      backdropFilter: "blur(10px)",
      boxShadow: "0 2px 14px rgba(0,0,0,.6)",
      userSelect: "none",
    });

    Object.entries(MODES).forEach(([key, cfg]) => {
      const btn = document.createElement("button");
      btn.dataset.mode = key;
      btn.textContent = `${cfg.key} ${cfg.label}`;
      Object.assign(btn.style, {
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "rgba(255,255,255,.4)",
        fontSize: "10px",
        padding: "3px 8px",
        borderRadius: "20px",
        fontFamily: "system-ui,sans-serif",
        transition: "color .15s, background .15s",
      });
      btn.addEventListener("click", () => switchMode(key));
      btn.addEventListener("mouseenter", () => {
        if (btn.dataset.mode !== mode) btn.style.color = "rgba(255,255,255,.7)";
      });
      btn.addEventListener("mouseleave", () => {
        if (btn.dataset.mode !== mode) btn.style.color = "rgba(255,255,255,.4)";
      });
      d.appendChild(btn);
    });

    const sep = document.createElement("span");
    sep.style.cssText =
      "width:1px;height:14px;background:rgba(255,255,255,.12);flex-shrink:0;margin:0 2px";
    d.appendChild(sep);

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
    Object.assign(closeBtn.style, {
      background: "none",
      border: "none",
      cursor: "pointer",
      color: "rgba(255,255,255,.35)",
      fontSize: "12px",
      padding: "3px 6px",
      lineHeight: "1",
    });
    closeBtn.addEventListener("click", toggle);
    d.appendChild(closeBtn);

    setTimeout(() => updateLegendMode(), 0);
    return d;
  }

  function updateLegendMode() {
    if (!legend) return;
    legend.querySelectorAll("button[data-mode]").forEach((btn) => {
      const isActive = btn.dataset.mode === mode;
      const accent = MODES[btn.dataset.mode].accent;
      btn.style.background = isActive ? `${accent}22` : "none";
      btn.style.color = isActive ? accent : "rgba(255,255,255,.4)";
      btn.style.fontWeight = isActive ? "700" : "400";
    });
  }

  function updateLegendLockState(locked) {
    if (!legend) return;
    legend.style.outline = locked ? `1.5px solid ${C.orange}` : "none";
    legend.style.outlineOffset = "2px";
  }

  // ── hint badge ────────────────────────────────────────────────────────────
  function buildHintBadge() {
    const d = mkEl("div", {
      id: "__si_hint",
      position: "fixed",
      bottom: "16px",
      right: "16px",
      zIndex: "2147483647",
      background: "rgba(0,0,0,.38)",
      color: "rgba(255,255,255,.5)",
      fontSize: "11px",
      fontFamily: "system-ui,sans-serif",
      padding: "6px 12px",
      borderRadius: "20px",
      pointerEvents: "none",
      userSelect: "none",
    });
    d.textContent = "⇧S — spacing";
    document.body.appendChild(d);
    return d;
  }

  // ── color utils ───────────────────────────────────────────────────────────
  function rgbToHex(rgb) {
    if (!rgb || rgb === "transparent") return "transparent";
    const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return rgb;
    return (
      "#" +
      [m[1], m[2], m[3]].map((n) => (+n).toString(16).padStart(2, "0")).join("")
    );
  }

  function isTransparent(val) {
    if (!val || val === "transparent") return true;
    const m = val.match(/rgba?\((\d+),\s*(\d+),\s*(\d+),?\s*([\d.]+)?/);
    return m && (m[4] === "0" || m[4] === "0.0");
  }

  function relativeLuminance(r, g, b) {
    return [r, g, b]
      .map((c) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      })
      .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i], 0);
  }

  function getContrastRatio(fg, bg) {
    const parse = (str) => {
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : null;
    };
    const fc = parse(fg),
      bc = parse(bg);
    if (!fc || !bc) return 1;
    const lf = relativeLuminance(...fc),
      lb = relativeLuminance(...bc);
    const [l1, l2] = lf > lb ? [lf, lb] : [lb, lf];
    return (l1 + 0.05) / (l2 + 0.05);
  }

  function wcagBadge(ratio) {
    if (ratio >= 7) return { label: "AAA", bg: "#16a34a" };
    if (ratio >= 4.5) return { label: "AA", bg: "#2563eb" };
    if (ratio >= 3) return { label: "AA Large", bg: "#d97706" };
    return { label: "FAIL", bg: "#dc2626" };
  }

  // ── utils ─────────────────────────────────────────────────────────────────
  function pxv(val) {
    const n = parseFloat(val);
    return isNaN(n) ? 0 : n;
  }

  function visibleKids(el) {
    return Array.from(el.children).filter((c) => {
      const s = window.getComputedStyle(c);
      return (
        s.display !== "none" && s.visibility !== "hidden" && s.opacity !== "0"
      );
    });
  }

  function mkEl(tag, styles) {
    const d = document.createElement(tag);
    Object.assign(d.style, styles);
    return d;
  }
})();
