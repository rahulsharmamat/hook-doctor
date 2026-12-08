/*
 * Renders a Hook Doctor report into a container. Shared by the popup and the
 * on-page panel. Builds DOM nodes with textContent only (never innerHTML), so
 * text from a post can't inject markup.
 */
(function (root) {
  "use strict";

  const GRADE_LABEL = { strong: "Strong hook", ok: "OK hook", weak: "Weak hook" };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderReport(container, report, opts = {}) {
    container.replaceChildren();
    const head = el("div", "hd-head");
    head.append(el("span", `hd-score hd-${report.grade}`, String(report.score)), el("span", "hd-grade", GRADE_LABEL[report.grade]));
    container.append(head);

    if (opts.showHook !== false) {
      container.append(el("div", "hd-label", "What the feed shows before “see more”"));
      container.append(el("pre", "hd-hook", report.hook));
    }

    const list = el("ul", "hd-checks");
    for (const c of report.checks) {
      const li = el("li", c.points === c.max_points ? "hd-pass" : "hd-miss");
      li.append(el("span", "hd-pts", `${c.points}/${c.max_points}`), el("span", "hd-name", c.name), el("span", "hd-note", c.note));
      list.append(li);
    }
    container.append(list);

    if (report.fixes.length) {
      container.append(el("div", "hd-label", "Fixes"));
      const fixes = el("ol", "hd-fixes");
      for (const f of report.fixes) fixes.append(el("li", null, f));
      container.append(fixes);
    }
    container.append(el("p", "hd-foot", "A craft checklist, not a reach prediction. Nobody outside LinkedIn knows the feed algorithm."));
  }

  const STYLES = `
    .hd-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}
    .hd-score{font:700 26px/1 system-ui,sans-serif;min-width:52px;text-align:center;padding:6px 4px;border-radius:8px;color:#fff}
    .hd-strong{background:#1a7f37}.hd-ok{background:#9a6700}.hd-weak{background:#cf222e}
    .hd-grade{font:600 15px system-ui,sans-serif}
    .hd-label{font:600 11px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.04em;color:#57606a;margin:10px 0 4px}
    .hd-hook{white-space:pre-wrap;font:13px/1.4 system-ui,sans-serif;background:#f6f8fa;border:1px solid #d0d7de;border-radius:6px;padding:8px;margin:0;max-height:96px;overflow:auto}
    .hd-checks{list-style:none;margin:8px 0 0;padding:0;font:12px/1.35 system-ui,sans-serif}
    .hd-checks li{display:grid;grid-template-columns:42px 108px 1fr;gap:6px;padding:3px 0;border-bottom:1px solid #eaeef2}
    .hd-pts{font-variant-numeric:tabular-nums;font-weight:600}.hd-miss .hd-pts{color:#cf222e}.hd-pass .hd-pts{color:#1a7f37}
    .hd-name{font-weight:600}.hd-note{color:#57606a}
    .hd-fixes{margin:0;padding-left:18px;font:12px/1.4 system-ui,sans-serif}.hd-fixes li{margin-bottom:4px}
    .hd-foot{font:11px system-ui,sans-serif;color:#6e7781;margin:10px 0 0}
  `;

  const api = { renderReport, STYLES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HookDoctorRender = api;
})(typeof self !== "undefined" ? self : this);
