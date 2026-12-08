/*
 * Content script for linkedin.com. When you type in the "Start a post" composer,
 * a small panel scores your hook live. Everything runs in your browser: no
 * network requests, nothing stored, nothing sent anywhere.
 *
 * LinkedIn changes its markup often, so detection is deliberately loose: any
 * editable text box inside a dialog counts as the post composer. Comment and
 * message boxes are not inside a dialog and are ignored.
 */
(function () {
  "use strict";
  const { scoreHook } = self.HookDoctor;
  const { renderReport, STYLES } = self.HookDoctorRender;

  let host, body, collapsed = false, dismissedFor = null, timer = null;

  function isComposer(node) {
    const el = node && node.nodeType === 1 ? node : node && node.parentElement;
    const box = el && el.closest('[contenteditable="true"]');
    return box && box.closest('[role="dialog"]') ? box : null;
  }

  // Quill (LinkedIn's editor) puts each line in its own <p>. innerText would
  // double the breaks between paragraphs, so read the lines directly.
  function readComposer(box) {
    const paras = box.querySelectorAll(":scope > p");
    if (paras.length) return Array.from(paras, (p) => p.textContent).join("\n");
    return box.innerText;
  }

  function ensurePanel() {
    if (host && document.body.contains(host)) return;
    host = document.createElement("div");
    host.id = "hook-doctor-panel";
    host.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;width:340px";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLES + `
      .hd-card{background:#fff;color:#1f2328;border:1px solid #d0d7de;border-radius:10px;box-shadow:0 8px 24px rgba(140,149,159,.3);font:13px system-ui,sans-serif}
      .hd-bar{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid #eaeef2;font-weight:600}
      .hd-bar button{border:0;background:none;cursor:pointer;font-size:14px;color:#57606a;padding:2px 6px}
      .hd-body{padding:10px 12px;max-height:60vh;overflow:auto}
      .hd-collapsed .hd-body .hd-label,.hd-collapsed .hd-body pre,.hd-collapsed .hd-body ul,.hd-collapsed .hd-body ol,.hd-collapsed .hd-body p{display:none}
      .hd-collapsed .hd-head{margin:0}`;
    const card = document.createElement("div");
    card.className = "hd-card";
    const bar = document.createElement("div");
    bar.className = "hd-bar";
    const title = document.createElement("span");
    title.textContent = "Hook Doctor";
    const btns = document.createElement("span");
    const toggle = document.createElement("button");
    toggle.title = "Collapse or expand";
    toggle.textContent = "–";
    toggle.addEventListener("click", () => {
      collapsed = !collapsed;
      card.classList.toggle("hd-collapsed", collapsed);
      toggle.textContent = collapsed ? "+" : "–";
    });
    const close = document.createElement("button");
    close.title = "Hide for this post";
    close.textContent = "×";
    close.addEventListener("click", () => {
      dismissedFor = document.activeElement && isComposer(document.activeElement);
      host.remove();
    });
    btns.append(toggle, close);
    bar.append(title, btns);
    body = document.createElement("div");
    body.className = "hd-body";
    card.append(bar, body);
    shadow.append(style, card);
    document.body.append(host);
  }

  function update(box) {
    if (box === dismissedFor) return;
    const text = readComposer(box);
    if (!text.trim()) {
      if (host) host.remove();
      return;
    }
    ensurePanel();
    renderReport(body, scoreHook(text));
  }

  document.addEventListener(
    "input",
    (e) => {
      const box = isComposer(e.target);
      if (!box) return;
      clearTimeout(timer);
      timer = setTimeout(() => update(box), 250);
    },
    true
  );

  // Remove the panel when the composer dialog closes.
  new MutationObserver(() => {
    if (host && host.isConnected && !document.querySelector('[role="dialog"] [contenteditable="true"]')) {
      host.remove();
      dismissedFor = null;
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
