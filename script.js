(function () {
  var hero = document.querySelector(".hero-film");
  var link = hero && hero.querySelector(".hero-link"), pause = hero && hero.querySelector(".hero-pause");
  if (!link || !pause) return;
  var V = "https://player.vimeo.com", frame = null, ready = false, watching = false, held = false, seen = true, shown = 0;
  var icons = { pause: pause.innerHTML, play: link.querySelector("svg").outerHTML };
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
    frame.className = "hero-player";
    frame.title = "GT-002, original automotive concept film";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = V + "/video/1173690525?autoplay=1&playsinline=1&title=0&byline=0&portrait=0&badge=0&dnt=1&autopause=0" +
      (muted ? "&muted=1&loop=1&controls=0" + (again ? "" : "#t=11s") : "");
    if (muted) { frame.tabIndex = -1; frame.setAttribute("aria-hidden", "true"); }
    hero.querySelector(".fill").appendChild(frame);
  }
  function hold(on) {
    held = on;
    tell(on ? "pause" : "play");
    pause.innerHTML = on ? icons.play : icons.pause;
    pause.setAttribute("aria-label", on ? "Play the film" : "Pause the film");
  }
  function ambient() {
    watching = false;
    hero.classList.remove("is-watching", "is-playing");
    pause.hidden = true;
    if (held) hold(false);
    if (calm) { if (frame) frame.remove(); frame = null; return; }
    load(true, true);
  }
  function nudge(n) {
    setTimeout(function () {
      if (watching || held || hero.classList.contains("is-playing") || shown) return;
      if (!seen || document.hidden) { nudge(n); return; }
      if (n < 2) { tell("play"); nudge(n + 1); return; }
      watch(true);
    }, 1800);
  }
  function watch(quiet) {
    watching = true;
    clearTimeout(shown);
    pause.hidden = true;
    hero.classList.add("is-watching", "is-playing");
    load(false);
    if (!quiet) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      frame.focus({ preventScroll: true });
    }
    setTimeout(function () {
      if (!watching || ready) return;
      calm = true;
      link.href = "https://www.behance.net/gallery/245943795/GT-002-Automotive-Concept-Design-Cinematic-CGI";
      link.lastChild.textContent = "Watch GT-002 on Behance";
      link.dataset.out = "1";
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
      if (!watching) nudge(0);
    }
    if ((d.event === "timeupdate" || d.event === "playProgress") && !watching && !hero.classList.contains("is-playing") && !shown) {
      shown = setTimeout(function () {
        shown = 0;
        if (watching) return;
        hero.classList.add("is-playing");
        pause.hidden = false;
      }, 60);
    }
    if ((d.event === "ended" || d.event === "finish") && watching) {
      if (document.fullscreenElement) document.exitFullscreen();
      ambient();
      link.focus({ preventScroll: true });
    }
  });
  link.addEventListener("click", function (e) {
    if (link.dataset.out || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    watch(false);
  });
  pause.addEventListener("click", function () { hold(!held); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      seen = en[0].intersectionRatio > 0.15;
      if (!seen) tell("pause");
      else if (!watching && !held) tell("play");
    }, { threshold: [0, 0.15, 0.3] }).observe(hero);
  }
  if (calm) return;
  load(true);
})();
function initNavState() {
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a[href^='#']"));
  if (!links.length) return;
  var sections = links
    .map(function (a) {
      var el = document.getElementById(a.getAttribute("href").slice(1));
      return el ? { link: a, el: el } : null;
    })
    .filter(Boolean);
  if (!sections.length) return;
  function probeLine() {
    return Math.max(96, Math.min(0.2 * window.innerHeight, 200));
  }
  var activeLink = null;
  var bar = links[0].parentNode;
  function placeBar(animate) {
    if (!animate) bar.classList.add("nav-bar-still");
    var under = activeLink || links[0];
    var box = bar.getBoundingClientRect(), r = under.getBoundingClientRect();
    bar.style.setProperty("--bar-x", (r.left - box.left) + "px");
    bar.style.setProperty("--bar-w", r.width + "px");
    bar.style.setProperty("--bar-s", activeLink ? "1" : "0");
    if (!animate) {
      bar.offsetWidth;
      bar.classList.remove("nav-bar-still");
    }
  }
  function apply() {
    var y = window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var current = null;
    if (max > 0 && y >= max - 2) {
      current = sections[sections.length - 1];
    } else {
      var probe = y + probeLine();
      sections
        .map(function (s) {
          return { s: s, top: s.el.getBoundingClientRect().top + y };
        })
        .sort(function (a, b) { return a.top - b.top; })
        .forEach(function (r) { if (r.top <= probe) current = r.s; });
    }
    var link = current ? current.link : null;
    if (link === activeLink) return;
    if (activeLink) activeLink.removeAttribute("aria-current");
    if (link) link.setAttribute("aria-current", "true");
    activeLink = link;
    placeBar(true);
  }
  window.addEventListener("scroll", apply, { passive: true });
  window.addEventListener("resize", apply);
  window.addEventListener("load", apply);
  apply();
  placeBar(false);
  window.addEventListener("resize", function () { placeBar(false); });
  window.addEventListener("load", function () { placeBar(false); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { placeBar(false); });
  }
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNavState);
} else {
  initNavState();
}
window.__revealsReady = true;
(function () {
  function initReveals() {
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
      el.style.opacity = "";
      el.style.transform = "";
      el.style.transition = "";
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) el.classList.add("is-in");
      else { io.observe(el); pending.push(el); }
    });
    function revealAtEnd() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.pageYOffset < max - 2) return;
      pending.forEach(function (el) {
        if (el.classList.contains("is-in")) return;
        if (el.getBoundingClientRect().top >= window.innerHeight) return;
        el.classList.add("is-in");
        io.unobserve(el);
      });
    }
    window.addEventListener("scroll", revealAtEnd, { passive: true });
    window.addEventListener("resize", revealAtEnd);
    window.addEventListener("load", revealAtEnd);
  }
  function safeInit() {
    try { initReveals(); }
    catch (e) { document.documentElement.classList.add("reveals-failed"); }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", safeInit);
  } else {
    safeInit();
  }
})();
(function () {
  var hash = window.location.hash;
  if (!hash || hash.length < 2) return;
  var target;
  try { target = document.getElementById(decodeURIComponent(hash.slice(1))); }
  catch (e) { return; }
  if (!target) return;
  var moved = false;
  function giveUp() {
    moved = true;
    window.removeEventListener("wheel", giveUp);
    window.removeEventListener("touchmove", giveUp);
    window.removeEventListener("keydown", onKey);
  }
  function onKey(e) {
    var k = e.key;
    if (k === " " || k === "Home" || k === "End" || k === "PageUp" ||
        k === "PageDown" || (k && k.indexOf("Arrow") === 0)) giveUp();
  }
  window.addEventListener("wheel", giveUp, { passive: true });
  window.addEventListener("touchmove", giveUp, { passive: true });
  window.addEventListener("keydown", onKey);
  function settle() {
    if (moved) return;
    var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    var want = target.getBoundingClientRect().top + window.pageYOffset - margin;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (want > max) want = max;
    if (want < 0) want = 0;
    if (Math.abs(window.pageYOffset - want) < 2) return;
    window.scrollTo({ top: want, behavior: "instant" });
  }
  window.addEventListener("load", function () {
    settle();
    setTimeout(settle, 300);
    setTimeout(giveUp, 1200);
  });
})();
(function () {
  var head = document.querySelector(".about-heading");
  var word = head && head.querySelector(".count");
  if (!word || !word.animate || !("MutationObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var words = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT"];
  var holds = [700, 230, 240, 255, 275, 305, 360];
  var ease = "cubic-bezier(0.16,1,0.3,1)";
  function width(text) {
    word.textContent = text;
    return word.getBoundingClientRect().width;
  }
  function count(sizes) {
    var i = 0;
    (function next() {
      if (i === words.length - 1) return;
      setTimeout(function () {
        i += 1;
        var end = i === words.length - 1, d = end ? 600 : 200;
        word.textContent = words[i];
        word.style.width = sizes[i] + "px";
        word.animate([{ width: sizes[i - 1] + "px" }, { width: sizes[i] + "px" }], { duration: d, easing: ease });
        word.animate(
          [{ transform: "translateX(-0.35em)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: d, easing: ease }
        );
        if (end) setTimeout(function () { word.style.width = ""; }, d);
        next();
      }, holds[i]);
    })();
  }
  function arm() {
    var started = false;
    var sizes = words.map(width);
    word.style.width = sizes[0] + "px";
    word.textContent = words[0];
    function ready() {
      var r = head.getBoundingClientRect();
      if (started || r.bottom > window.innerHeight * 0.68) return;
      started = true;
      window.removeEventListener("scroll", ready);
      count(sizes);
    }
    window.addEventListener("scroll", ready, { passive: true });
    ready();
    setTimeout(function () {
      if (started) return;
      window.removeEventListener("scroll", ready);
      started = true;
      count(sizes);
    }, 1600);
  }
  if (head.classList.contains("is-in")) return;
  var seen = new MutationObserver(function () {
    if (!head.classList.contains("is-in")) return;
    seen.disconnect();
    arm();
  });
  seen.observe(head, { attributes: true, attributeFilter: ["class"] });
})();
(function () {
  var word = document.querySelector(".contact-title-outline");
  if (!word || !word.animate) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ripple = null;
  function touch(x, y) {
    var r = word.getBoundingClientRect();
    if (x === undefined) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    word.style.setProperty("--tx", (x - r.left) + "px");
    word.style.setProperty("--ty", (y - r.top) + "px");
    var far = Math.hypot(Math.max(x - r.left, r.right - x), Math.max(y - r.top, r.bottom - y)) + 150;
    word.animate(
      [{ scale: 1 }, { scale: 0.955, offset: 0.22, easing: "cubic-bezier(0.16,1,0.3,1)" }, { scale: 1 }],
      { duration: 560, easing: "ease-out" }
    );
    if (ripple) ripple.cancel();
    word.classList.add("is-touched");
    ripple = word.animate(
      [{ "--ripple": "0px" }, { "--ripple": far + "px" }],
      { duration: 1000, easing: "cubic-bezier(0.25,0.45,0.6,0.95)" }
    );
    var mine = ripple;
    ripple.onfinish = function () { if (ripple === mine) word.classList.remove("is-touched"); };
  }
  word.addEventListener("pointerenter", function (e) {
    if (e.pointerType === "mouse" && performance.now() - (window.__lastScroll || -1e4) > 150) touch(e.clientX, e.clientY);
  });
  word.addEventListener("pointerdown", function (e) { touch(e.clientX, e.clientY); });
  if (!("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    setTimeout(function () { touch(); }, 700);
  }, { threshold: 0.6 });
  io.observe(word);
})();
(function () {
  var page = document.querySelector(".page");
  if (!page || !window.PointerEvent) return;
  var targets = ".contact-link, .archive-band, .concept-tile, .split, .tile-gt002";
  var hot = null, want = null, timer = 0, late = 0, travel = 0, px = null, py = null;
  function set(el) {
    clearTimeout(timer);
    want = el;
    if (el === hot) return;
    if (hot) hot.classList.remove("is-hot");
    hot = el;
    if (hot) hot.classList.add("is-hot");
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    var moved = e.clientX !== px || e.clientY !== py;
    var step = px === null ? 0 : Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
    px = e.clientX; py = e.clientY;
    if (!moved) return;
    if (performance.now() - (window.__lastScroll || -1e4) < 150) {
      travel += step;
      clearTimeout(late);
      if (travel > 12) late = setTimeout(function () { aim(document.elementFromPoint(px, py)); }, 170);
      return;
    }
    aim(e.target);
  }, { passive: true });
  function aim(node) {
    clearTimeout(late);
    travel = 0;
    var el = node && node.closest ? node.closest(targets) : null;
    if (el === want) return;
    want = el;
    clearTimeout(timer);
    timer = setTimeout(function () { set(want); }, 80);
  }
  window.addEventListener("scroll", function () {
    window.__lastScroll = performance.now();
    clearTimeout(late);
    travel = 0;
    if (hot || want) set(null);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { set(null); });
  window.addEventListener("blur", function () { set(null); });
})();
(function () {
  var a = document.querySelector(".contact-mailto");
  if (!a || !navigator.clipboard) return;
  var say = a.parentNode.querySelector("[role=status]");
  var addr = a.getAttribute("href").replace("mailto:", ""), t = 0;
  a.addEventListener("click", function () {
    navigator.clipboard.writeText(addr).then(function () {
      a.classList.add("is-copied");
      if (say) say.textContent = "Email address copied";
      clearTimeout(t);
      t = setTimeout(function () { a.classList.remove("is-copied"); if (say) say.textContent = ""; }, 2400);
    }, function () {});
  });
})();
(function () {
  var mq = window.matchMedia("(hover: none), (max-width: 768px)");
  if (!mq.matches || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var els = Array.prototype.slice.call(document.querySelectorAll(".split, .tile-gt002"));
  if (!els.length) return;
  var band = [], hot = null, jumping = 0, t = 0;
  function set(el) {
    if (el === hot) return;
    if (hot) hot.classList.remove("is-hot");
    hot = el;
    if (hot) hot.classList.add("is-hot");
  }
  function pick() {
    if (jumping) return;
    var mid = window.innerHeight / 2, best = null, gap = 1e9;
    band.forEach(function (el) {
      var r = el.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < gap) { gap = d; best = el; }
    });
    set(best);
  }
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      var i = band.indexOf(e.target);
      if (e.isIntersecting && i < 0) band.push(e.target);
      if (!e.isIntersecting && i > -1) band.splice(i, 1);
    });
    pick();
  }, { rootMargin: "-38% 0px -38% 0px" });
  els.forEach(function (el) { io.observe(el); });
  window.addEventListener("scroll", function () { if (band.length > 1) pick(); }, { passive: true });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    jumping = 1; set(null);
    clearTimeout(t);
    t = setTimeout(function () { jumping = 0; pick(); }, 1000);
  });
  document.addEventListener("touchstart", function () {}, { passive: true });
})();
(function () {
  var mq = window.matchMedia("(hover: none), (max-width: 768px)");
  if (!mq.matches) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rows = Array.prototype.slice.call(document.querySelectorAll(".split"));
  var strip = document.querySelector(".concepts-grid");
  var tiles = strip ? Array.prototype.slice.call(strip.querySelectorAll(".concept-tile")) : [];
  var queued = false, stripQueued = false;
  function scrub() {
    queued = false;
    var vh = window.innerHeight, mid = vh / 2;
    rows.forEach(function (r) {
      var b = r.getBoundingClientRect();
      if (b.bottom < -80 || b.top > vh + 80) { r.style.setProperty("--p", "0"); return; }
      var d = Math.min(1, Math.abs((b.top + b.bottom) / 2 - mid) / (vh * 0.42));
      var p = 1 - d;
      p = p * p * (3 - 2 * p);
      r.style.setProperty("--p", p.toFixed(3));
    });
  }
  function front() {
    stripQueued = false;
    var sb = strip.getBoundingClientRect(), mid = sb.left + sb.width / 2, best = null, gap = 1e9;
    tiles.forEach(function (t) {
      var b = t.getBoundingClientRect(), d = Math.abs((b.left + b.right) / 2 - mid);
      if (d < gap) { gap = d; best = t; }
    });
    tiles.forEach(function (t) { t.classList.toggle("is-front", t === best); });
  }
  if (!calm && rows.length) {
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(scrub); } }, { passive: true });
    window.addEventListener("resize", scrub);
    scrub();
  }
  if (strip && tiles.length) {
    strip.addEventListener("scroll", function () { if (!stripQueued) { stripQueued = true; requestAnimationFrame(front); } }, { passive: true });
    window.addEventListener("resize", front);
    front();
  }
})();
