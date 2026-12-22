// The GT-002 film, from Vimeo. It never starts by itself: a film playing on arrival
// costs a visitor on mobile data real money, so the still stands until someone chooses
// to watch. Watching starts from the beginning with sound and hands over Vimeo's own
// controls; when it ends, the still comes back.
(function () {
  var box = document.querySelector("#film"), play = box && box.querySelector(".film-play");
  if (!play) return;
  var V = "https://player.vimeo.com", frame = null, ready = false;

  function tell(method, value) {
    if (!ready || !frame || !frame.contentWindow) return;
    var m = { method: method };
    if (value !== undefined) m.value = value;
    frame.contentWindow.postMessage(JSON.stringify(m), V);
  }
  function stop() {
    if (!frame) return;
    if (document.fullscreenElement) document.exitFullscreen();
    box.classList.remove("is-watching");
    frame.remove();
    frame = null;
    play.focus({ preventScroll: true });
  }
  function watch() {
    if (frame) return;
    ready = false;
    var mine = frame = document.createElement("iframe");
    frame.className = "film-player";
    frame.title = "GT-002, original automotive concept film";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = V + "/video/1173690525?autoplay=1&playsinline=1&title=0&byline=0&portrait=0&badge=0&dnt=1&autopause=0";
    box.classList.add("is-watching");
    box.insertBefore(frame, play);
    frame.focus({ preventScroll: true });
    // Vimeo blocked or down: back to the still, and Play becomes the Behance link.
    setTimeout(function () {
      if (frame !== mine || ready) return;
      play.dataset.out = "1";
      stop();
    }, 7000);
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== V || !frame || e.source !== frame.contentWindow) return;
    var d = e.data;
    try { if (typeof d === "string") d = JSON.parse(d); } catch (x) { return; }
    if (d.event === "ready" && !ready) {
      ready = true;
      ["ended", "finish"].forEach(function (n) { tell("addEventListener", n); });
    }
    if (d.event === "ended" || d.event === "finish") stop();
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
  // It pauses when it is scrolled away.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      if (en[0].intersectionRatio <= 0.15) tell("pause");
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
      el.style.opacity = ""; el.style.transform = ""; el.style.animation = ""; el.style.transition = "";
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
