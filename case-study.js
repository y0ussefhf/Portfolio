// GT-002 case study. The film works like the homepage: it never starts by itself,
// so a visitor on mobile data is not charged for a film they did not ask for. Play
// opens it from the beginning with sound and Vimeo's own controls; when it ends,
// the still comes back. If Vimeo is blocked, Play goes to Behance.
(function () {
  var box = document.getElementById("film");
  var play = box && box.querySelector(".film-play"), pause = box && box.querySelector(".film-pause");
  if (!play || !pause) return;
  var V = "https://player.vimeo.com", frame = null, ready = false, watching = false, held = false, seen = true, shown = 0;
  var icons = { pause: pause.innerHTML, play: play.querySelector("svg").outerHTML };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function tell(method, value) {
    if (!ready || !frame || !frame.contentWindow) return;
    var m = { method: method };
    if (value !== undefined) m.value = value;
    frame.contentWindow.postMessage(JSON.stringify(m), V);
  }
  function load(muted, again) {
    if (frame) frame.remove();
    ready = false;
    frame = document.createElement("iframe");
    frame.className = "film-player";
    frame.title = "GT-002, original automotive concept film";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = V + "/video/1173690525?autoplay=1&playsinline=1&title=0&byline=0&portrait=0&badge=0&dnt=1&autopause=0" +
      (muted ? "&muted=1&loop=1&controls=0" + (again ? "" : "#t=11s") : "");
    if (muted) { frame.tabIndex = -1; frame.setAttribute("aria-hidden", "true"); }
    box.insertBefore(frame, play);
  }
  function hold(on) {
    held = on;
    tell(on ? "pause" : "play");
    pause.innerHTML = on ? icons.play : icons.pause;
    pause.setAttribute("aria-label", on ? "Play the film" : "Pause the film");
  }
  function ambient() {
    watching = false;
    box.classList.remove("is-watching", "is-playing");
    pause.hidden = true;
    if (held) hold(false);
    if (frame) frame.remove();
    frame = null;
  }
  function watch() {
    watching = true;
    clearTimeout(shown);
    pause.hidden = true;
    box.classList.add("is-watching", "is-playing");
    load(false);
    frame.focus({ preventScroll: true });
    // Vimeo blocked or down: back to the still, and Play becomes the Behance link.
    setTimeout(function () {
      if (!watching || ready) return;
      calm = true;
      play.dataset.out = "1";
      ambient();
    }, 7000);
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== V || !frame || e.source !== frame.contentWindow) return;
    var d = e.data;
    try { if (typeof d === "string") d = JSON.parse(d); } catch (x) { return; }
    if (d.event === "ready" && !ready) {
      ready = true;
      ["timeupdate", "playProgress", "ended", "finish"].forEach(function (n) { tell("addEventListener", n); });
      if (!seen && !watching) tell("pause");
    }
    // The first report comes once frames are really moving, so the still can go.
    if ((d.event === "timeupdate" || d.event === "playProgress") && !watching && !box.classList.contains("is-playing") && !shown) {
      shown = setTimeout(function () {
        shown = 0;
        if (watching) return;
        box.classList.add("is-playing");
        pause.hidden = false;
      }, 60);
    }
    if ((d.event === "ended" || d.event === "finish") && watching) {
      if (document.fullscreenElement) document.exitFullscreen();
      ambient();
      play.focus({ preventScroll: true });
    }
  });
  // Reaching for the film opens the connections it will need, so it starts as fast as
  // if the page had opened them on arrival, at no cost to everyone who never plays it.
  function warm() {
    play.removeEventListener("pointerenter", warm); play.removeEventListener("focus", warm);
    [V, "https://f.vimeocdn.com"].forEach(function (u) { var l = document.createElement("link"); l.rel = "preconnect"; l.href = u; document.head.appendChild(l); });
  }
  play.addEventListener("pointerenter", warm); play.addEventListener("focus", warm);
  play.addEventListener("click", function (e) {
    if (play.dataset.out || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    watch();
  });
  pause.addEventListener("click", function () { hold(!held); });
  // Nothing plays off screen.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      seen = en[0].intersectionRatio > 0.15;
      if (!seen) tell("pause");
      else if (!watching && !held) tell("play");
    }, { threshold: [0, 0.15, 0.3] }).observe(box);
  }
})();

// Scroll reveals, the same as the homepage: each piece slides in once, from the
// side it sits on, and the photographs wipe open. Tell the failsafe in <head>
// that this file arrived; anything that throws shows everything instead.
window.__revealsReady = true;
(function () {
  function init() {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!els.length) return;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window) || reduce) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -3% 0px", threshold: 0.08 });
    var pending = [];
    els.forEach(function (el) {
      el.style.opacity = ""; el.style.transform = ""; el.style.transition = "";
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add("is-in");
      else { io.observe(el); pending.push(el); }
    });
    // The last pieces can never reach the trigger line on a tall screen: at the
    // end of the page, show whatever is on screen.
    function atEnd() {
      if (window.pageYOffset < document.documentElement.scrollHeight - window.innerHeight - 2) return;
      pending.forEach(function (el) {
        if (el.classList.contains("is-in") || el.getBoundingClientRect().top >= window.innerHeight) return;
        el.classList.add("is-in");
        io.unobserve(el);
      });
    }
    window.addEventListener("scroll", atEnd, { passive: true });
    window.addEventListener("resize", atEnd);
    window.addEventListener("load", atEnd);
  }
  function safe() {
    try { init(); } catch (e) { document.documentElement.classList.add("reveals-failed"); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", safe);
  else safe();
})();

// The name in the bar goes home, and the home page's opener plays on arrival.
(function () {
  var name = document.querySelector(".nav .logo");
  if (!name) return;
  name.addEventListener("click", function (e) {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    try { sessionStorage.removeItem("opened"); } catch (x) {}
  });
})();
