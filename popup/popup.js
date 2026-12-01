const $ = (id) => document.getElementById(id);
const t = (k) => chrome.i18n.getMessage(k);

$("scan").textContent = t("scan");
$("thlabel").textContent = t("threshold");
$("note").innerHTML =
  t("disclaimer") +
  ' <a href="https://isasaade-23.github.io/hate-speech-nlp-en-pt/" target="_blank" rel="noopener">' +
  t("learn_more") + "</a>";

const state = { threshold: 0.424 };

chrome.runtime.sendMessage({ type: "luciola:meta" }, (resp) => {
  if (resp && typeof resp.threshold === "number") state.threshold = resp.threshold;
  chrome.storage.sync.get("threshold", (st) => {
    if (typeof st.threshold === "number") state.threshold = st.threshold;
    $("th").value = state.threshold;
    $("thval").textContent = Math.round(state.threshold * 100) + "%";
  });
});

$("th").addEventListener("input", () => {
  state.threshold = parseFloat($("th").value);
  $("thval").textContent = Math.round(state.threshold * 100) + "%";
  chrome.storage.sync.set({ threshold: state.threshold });
});

async function scan() {
  $("stats").textContent = t("scanning");
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (th) => window.__luciolaRescan(th),
      args: [state.threshold],
    });
    const s = res.result || { scanned: 0, flagged: 0 };
    $("stats").innerHTML = t("stats_scanned") + " " + s.scanned +
      " · " + t("stats_flagged") + " <b>" + s.flagged + "</b>";
  } catch (e) {
    $("stats").textContent = t("cannot_scan");
  }
}

$("scan").addEventListener("click", scan);

// On/off switch for the whole extension. Off: nothing is blurred anywhere, including
// pages already open, the always-on sites and the YouTube chat.
function showPower(on) {
  $("power").checked = on;
  $("power_label").textContent = t(on ? "power_on" : "power_off");
  document.querySelector("main").classList.toggle("off", !on);
}
chrome.storage.sync.get("enabled", (st) => showPower(st.enabled !== false));
$("power").addEventListener("change", () => {
  showPower($("power").checked);
  chrome.storage.sync.set({ enabled: $("power").checked });
});

// "Always blur on this site": asks the browser for access to this one site, then
// registers content.js there, so it runs on every visit and on new comments.
const site = { host: "", tabId: null };
$("site_hint").textContent = t("site_hint");

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  let url = null;
  try { url = new URL(tab.url); } catch (e) { /* no url */ }
  if (!url || !/^https?:$/.test(url.protocol)) {
    $("site_auto").textContent = t("site_unavailable");
    $("siteAuto").disabled = true;
    return;
  }
  site.host = url.hostname;
  site.tabId = tab.id;
  $("site_auto").innerHTML = t("site_auto") + " <b></b>";
  $("site_auto").querySelector("b").textContent = site.host;
  chrome.storage.local.get("autoSites", (loc) => {
    $("siteAuto").checked = (loc.autoSites || []).includes(site.host);
  });
});

const scriptId = (host) => "luciola-auto-" + host;

$("siteAuto").addEventListener("change", () => {
  const pattern = "*://" + site.host + "/*";
  const box = $("siteAuto");
  if (box.checked) {
    // permissions.request must run straight from the click, before any other await.
    chrome.permissions.request({ origins: [pattern] }, async (granted) => {
      if (!granted) { box.checked = false; return; }
      try {
        await chrome.scripting.registerContentScripts([{
          id: scriptId(site.host), matches: [pattern], js: ["content.js"],
          runAt: "document_idle", persistAcrossSessions: true,
        }]);
      } catch (e) { /* already registered */ }
      const loc = await chrome.storage.local.get("autoSites");
      const sites = new Set(loc.autoSites || []);
      sites.add(site.host);
      await chrome.storage.local.set({ autoSites: [...sites] });
      try {
        await chrome.scripting.executeScript({ target: { tabId: site.tabId }, files: ["content.js"] });
        await chrome.scripting.executeScript({
          target: { tabId: site.tabId }, func: () => window.__luciolaAuto(),
        });
      } catch (e) { /* page will pick it up on reload */ }
    });
  } else {
    (async () => {
      try { await chrome.scripting.unregisterContentScripts({ ids: [scriptId(site.host)] }); }
      catch (e) { /* not registered */ }
      const loc = await chrome.storage.local.get("autoSites");
      await chrome.storage.local.set({
        autoSites: (loc.autoSites || []).filter((h) => h !== site.host),
      });
      chrome.permissions.remove({ origins: [pattern] });
    })();
  }
});

// YouTube live chat mode: content_ytchat.js reads these keys and re-applies
// them to the open chat as soon as they change.
for (const k of ["yt_section", "yt_enabled", "yt_level", "yt_level_conservative",
  "yt_level_balanced", "yt_level_sensitive", "yt_level_hint", "yt_limits"]) {
  $(k).textContent = t(k);
}

chrome.storage.sync.get(["ytEnabled", "ytLevel"], (st) => {
  const enabled = st.ytEnabled !== false; // on by default
  const level = st.ytLevel || "conservative";
  $("ytEnabled").checked = enabled;
  $("ytLevels").disabled = !enabled;
  const radio = document.querySelector(`input[name="ytLevel"][value="${level}"]`);
  if (radio) radio.checked = true;
});

$("ytEnabled").addEventListener("change", () => {
  $("ytLevels").disabled = !$("ytEnabled").checked;
  chrome.storage.sync.set({ ytEnabled: $("ytEnabled").checked });
});

for (const r of document.querySelectorAll('input[name="ytLevel"]')) {
  r.addEventListener("change", () => chrome.storage.sync.set({ ytLevel: r.value }));
}
