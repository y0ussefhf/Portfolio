(function () {
  var CODE = "youssefhf";
  if (!CODE) return;
  var gc = window.goatcounter = window.goatcounter || {};
  gc.endpoint = gc.endpoint || "https://" + CODE + ".goatcounter.com/count";
  gc.no_events = true;
  var ref = new URLSearchParams(location.search).get("ref");
  if (ref) gc.referrer = ref.slice(0, 60);
  var waiting = [], up = false;
  function send(name) {
    if (!up) { waiting.push(name); return; }
    try { gc.count({ path: name, title: name, event: true }); } catch (e) {}
  }
  function nameOf(a) {
    var to = a.getAttribute("href") || "";
    if (a.matches(".hero-link,.film-play,[data-play]")) return "Film";
    if (to.indexOf("mailto:") === 0) return "Email";
    if (to.indexOf("linkedin.com") > 0) return "LinkedIn";
    if (to.indexOf("instagram.com") > 0) return "Instagram";
    if (to.indexOf("behance.net/gallery") > 0) return "Project: " + ((a.getAttribute("aria-label") || "").split(" on Behance")[0] || "GT-002");
    if (to.indexOf("behance.net") > 0) return "Behance";
    return "";
  }
  function clicked(e) {
    if (e.type === "auxclick" && e.button !== 1) return;
    var a = e.target.closest && e.target.closest("a[href],.film-play"), name = a && nameOf(a);
    if (name) send(name);
  }
  addEventListener("click", clicked, true);
  addEventListener("auxclick", clicked, true);
  var asked = false;
  function load() {
    if (asked) return;
    asked = true;
    var s = document.createElement("script");
    s.src = "/count.js";
    s.onload = function () {
      up = true;
      waiting.splice(0).forEach(send);
      tidy();
    };
    s.onerror = tidy;
    document.head.appendChild(s);
  }
  function tidy() {
    if (!ref) return;
    var u = new URL(location.href);
    u.searchParams.delete("ref");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }
  function soon() { (window.requestIdleCallback || setTimeout)(load, window.requestIdleCallback ? { timeout: 2000 } : 600); }
  if (document.readyState === "complete") soon(); else { addEventListener("load", soon); setTimeout(load, 6000); }
})();
