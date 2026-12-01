// Runs on any page in two ways: injected on demand by the popup ("Analyse this page",
// activeTab), or registered for the sites where the user turned on "Always blur on this
// site" (see popup.js). It collects text blocks, asks the service worker for scores and
// blurs the blocks above the threshold behind a "show" button. Nothing is removed.
// On an always-on site it also watches the page and scores new blocks as they appear.
// The popup drives it by calling window.__luciolaRescan(threshold).
(() => {
  if (window.__luciolaRescan) return;

  const t = (k, fallback, subs) => {
    try { return chrome.i18n.getMessage(k, subs) || fallback; } catch (e) { return fallback; }
  };

  const STYLE = `
  .luciola-blur, .luciola-blur *:not(.luciola-reveal) {
    color: transparent !important; text-shadow: 0 0 8px rgba(43,43,43,.75) !important;
    user-select: none; }
  .luciola-blur img, .luciola-blur video { filter: blur(10px); }
  .luciola-reveal { all: unset; position: absolute; top: -10px; right: -6px;
    z-index: 2147483646; cursor: pointer; padding: 1px 8px; border-radius: 999px;
    background: #1F3050; color: #fff !important; text-shadow: none !important;
    border: 1px solid #EE6C4D; font: 700 10.5px/1.6 system-ui, sans-serif; }
  .luciola-reveal:hover { background: #EE6C4D; }
  .luciola-reveal.luciola-chip { background: #fff; color: #1F3050 !important; }
  .luciola-reveal.luciola-chip:hover { background: #EE6C4D; color: #fff !important; }
  `;
  const styleEl = document.createElement("style");
  styleEl.textContent = STYLE;
  document.documentElement.appendChild(styleEl);

  const SELECTOR =
    'p, li, blockquote, [data-testid="tweetText"], [data-ad-comet-preview="message"]';

  // Same party-name mask as the YouTube chat mode (content_ytchat.js): the model learned
  // "PT" alone as a hate cue, so party acronyms are removed before scoring; voter labels
  // (petista, bolsonarista, ...) are kept. Page text is untouched.
  const PARTISAN = /(?<![\p{L}\d])(pt|pl|psol|psdb|mdb)(?![\p{L}\d])/giu;

  const probs = new WeakMap(); // element -> probability, scored once
  let threshold = 0.424;
  let on = true; // the extension's on/off switch (storage.sync "enabled")

  function candidateBlocks() {
    const out = [];
    for (const el of document.querySelectorAll(SELECTOR)) {
      if (probs.has(el)) continue;
      if (el.closest("nav, header, footer, script, style")) continue;
      if (el.querySelector(SELECTOR)) continue; // keep leaves only
      const text = (el.innerText || "").trim();
      if (text.length < 8 || text.length > 2000) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      out.push({ el, text: text.slice(0, 1000) });
    }
    return out;
  }

  function clearMarks(el) {
    el.classList.remove("luciola-blur");
    for (const b of el.querySelectorAll(":scope > .luciola-reveal, :scope > .luciola-chip")) b.remove();
  }

  function pct(p) { return Math.round(p * 100) + "%"; }

  function blur(el, p) {
    el.classList.add("luciola-blur");
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    const btn = document.createElement("button");
    btn.className = "luciola-reveal";
    btn.textContent = t("blur_show", "Luciola " + pct(p) + " · show", [pct(p)]);
    btn.title = t("blur_title", "Model representation, not a human verdict");
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      el.dataset.luciolaRevealed = "1";
      apply(el);
    });
    el.appendChild(btn);
  }

  // After "show": the text is visible and a light button blurs it again.
  function chip(el, p) {
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    const c = document.createElement("button");
    c.className = "luciola-reveal luciola-chip";
    c.textContent = t("blur_hide", pct(p) + " · hide", [pct(p)]);
    c.title = t("blur_title", "Model representation, not a human verdict");
    c.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      delete el.dataset.luciolaRevealed;
      apply(el);
    });
    el.appendChild(c);
  }

  // Above the threshold: blurred, or a score chip once the user chose to see it.
  function apply(el) {
    const p = probs.get(el);
    clearMarks(el);
    if (!on || p == null || p < threshold) return false;
    if (el.dataset.luciolaRevealed) chip(el, p);
    else blur(el, p);
    return true;
  }

  async function scoreNew() {
    const blocks = candidateBlocks();
    if (blocks.length === 0) return;
    for (const b of blocks) probs.set(b.el, null); // claim them before the await
    const resp = await chrome.runtime.sendMessage({
      type: "luciola:score",
      texts: blocks.map((b) => b.text.replace(PARTISAN, " ").replace(/\s+/g, " ").trim()),
      threshold,
    });
    resp.results.forEach((r, i) => { probs.set(blocks[i].el, r.prob); apply(blocks[i].el); });
  }

  function reapplyAll() {
    let scanned = 0, flagged = 0;
    for (const el of document.querySelectorAll(SELECTOR)) {
      if (!probs.has(el) || probs.get(el) == null) continue;
      scanned += 1;
      if (apply(el)) flagged += 1;
    }
    return { scanned, flagged };
  }

  window.__luciolaRescan = async (th) => {
    if (typeof th === "number") threshold = th;
    await scoreNew();
    return reapplyAll();
  };

  // Always-on sites: score now, then score new blocks (comments loading, infinite scroll).
  let observer = null;
  let timer = null;
  function watch() {
    if (observer) return;
    observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (on) scoreNew(); }, 600);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopAuto() {
    if (observer) observer.disconnect();
    observer = null;
    clearTimeout(timer);
    for (const el of document.querySelectorAll(".luciola-blur, :has(> .luciola-reveal)")) clearMarks(el);
  }

  // Switch, threshold and site list apply at once, without reloading the page.
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === "sync" && ch.threshold && typeof ch.threshold.newValue === "number") {
      threshold = ch.threshold.newValue;
      reapplyAll();
    }
    if (area === "sync" && ch.enabled) {
      on = ch.enabled.newValue !== false;
      if (on && observer) scoreNew();
      reapplyAll();
    }
    if (area === "local" && ch.autoSites) {
      const now = (ch.autoSites.newValue || []).includes(location.hostname);
      if (!now) stopAuto();
    }
  });

  function startAuto() {
    chrome.runtime.sendMessage({ type: "luciola:meta" }, (meta) => {
      if (meta && typeof meta.threshold === "number") threshold = meta.threshold;
      chrome.storage.sync.get(["threshold", "enabled"], (st) => {
        if (typeof st.threshold === "number") threshold = st.threshold;
        on = st.enabled !== false;
        if (on) scoreNew();
        watch();
      });
    });
  }
  window.__luciolaAuto = startAuto; // called by the popup right after the user turns it on

  chrome.storage.local.get("autoSites", (loc) => {
    if ((loc.autoSites || []).includes(location.hostname)) startAuto();
  });
})();
