// Visitor counts through GoatCounter: no cookies, nothing that identifies a person.
// count.js is their own script, unchanged, served from here. privacy.html says what
// is collected; keep the two in step.
(function () {
  var CODE = "youssefhf"; // the name before .goatcounter.com. Empty switches all of this off.
  if (!CODE) return;
  var gc = window.goatcounter = window.goatcounter || {};
  gc.endpoint = gc.endpoint || "https://" + CODE + ".goatcounter.com/count";
  gc.no_events = true;

  // A link sent out as youssefhf.art/?ref=name shows that name as where the visit came
  // from. It then leaves the address bar, so passing the page on does not repeat it.
  var ref = new URLSearchParams(location.search).get("ref");
  if (ref) gc.referrer = ref.slice(0, 60);

  var waiting = [], up = false;
  function send(name) {
    if (!up) { waiting.push(name); return; }
    // count.js throws where the browser blocks storage; that visit goes uncounted.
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
  // Ahead of the page's own handlers, which may stop the click.
  addEventListener("click", clicked, true);
  addEventListener("auxclick", clicked, true);

  // Last in line: the page is drawn and settled before this asks for anything.
  // The timer is for a page whose load event never comes: pressing an email link
  // early on cancels it in Chrome.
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
