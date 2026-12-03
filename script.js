document.addEventListener("DOMContentLoaded", function () {
  var heroFilm = document.querySelector(".hero-film");
  var video = heroFilm && heroFilm.querySelector(".hero-video");
  if (!video || !video.querySelector("source[src]")) return;
  heroFilm.classList.add("has-video");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    video.removeAttribute("autoplay");
    video.pause();
  } else {
    video.setAttribute("autoplay", "");
    video.play().catch(function () {
    });
  }
});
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
  function count(wide, last) {
    var i = 0;
    (function next() {
      if (i === words.length - 1) return;
      setTimeout(function () {
        i += 1;
        var end = i === words.length - 1;
        word.textContent = words[i];
        word.animate(
          [{ transform: "translateX(-0.35em)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: end ? 600 : 200, easing: ease }
        );
        if (end) {
          word.style.width = "";
          word.animate([{ width: wide + "px" }, { width: last + "px" }], { duration: 600, easing: ease });
        }
        next();
      }, holds[i]);
    })();
  }
  function arm() {
    var started = false;
    var last = width("EIGHT");
    var wide = Math.max.apply(null, words.map(width));
    word.style.width = wide + "px";
    word.textContent = words[0];
    function ready() {
      var r = head.getBoundingClientRect();
      if (started || r.bottom > window.innerHeight * 0.68) return;
      started = true;
      window.removeEventListener("scroll", ready);
      count(wide, last);
    }
    window.addEventListener("scroll", ready, { passive: true });
    ready();
    setTimeout(function () {
      if (started) return;
      window.removeEventListener("scroll", ready);
      started = true;
      count(wide, last);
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
  var b = document.querySelector(".copy-mail");
  if (!b || !navigator.clipboard) return;
  var say = b.parentNode.querySelector("[role=status]"), icon = b.innerHTML, t = 0;
  b.addEventListener("click", function () {
    navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () {
      b.textContent = "Copied"; say.textContent = "Email address copied";
      clearTimeout(t);
      t = setTimeout(function () { b.innerHTML = icon; say.textContent = ""; }, 2400);
    }, function () {});
  });
})();
