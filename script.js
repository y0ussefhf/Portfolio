// The GT-002 film, from Vimeo, is the first thing on the page. It never starts by
// itself: a film playing on arrival costs a visitor on mobile data real money, so
// the still stands until someone chooses to watch. Watching opens the whole frame,
// starts from the beginning with sound and hands over Vimeo's own controls; closing
// it returns to the still. The still is underneath the whole time, so a slow or
// blocked player never leaves a hole.
(function () {
  var hero = document.querySelector(".hero-film");
  var link = hero && hero.querySelector(".hero-link"), pause = hero && hero.querySelector(".hero-pause");
  var closeBtn = hero && hero.querySelector(".hero-close");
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
  // The still is the film at 11 seconds, so the first run starts there and the
  // picture simply begins to move.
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
    if (closeBtn) closeBtn.hidden = true;
    if (held) hold(false);
    if (frame) frame.remove();
    frame = null;
  }
  // Some browsers refuse to start a film by themselves (battery saver, a setting).
  // Ask again, and if nothing has moved by then, show Vimeo's player and its button.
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
    if (closeBtn) closeBtn.hidden = false;
    load(false);
    if (!quiet) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      // Focus waits on the close button, so Esc works at once (keys pressed inside
      // the Vimeo player never reach this page); the player is one Shift+Tab away.
      (closeBtn || frame).focus({ preventScroll: true });
    }
    // Vimeo blocked or down: back to the still, with the film's other address.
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
    // The first report comes once frames are really moving, so the still can go.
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
  // Reaching for the film opens the connections it will need, so it starts as fast as
  // if the page had opened them on arrival, at no cost to everyone who never plays it.
  function warm() {
    link.removeEventListener("pointerenter", warm); link.removeEventListener("focus", warm);
    [V, "https://f.vimeocdn.com"].forEach(function (u) { var l = document.createElement("link"); l.rel = "preconnect"; l.href = u; document.head.appendChild(l); });
  }
  link.addEventListener("pointerenter", warm); link.addEventListener("focus", warm);
  link.addEventListener("click", function (e) {
    if (link.dataset.out || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    watch(false);
  });
  pause.addEventListener("click", function () { hold(!held); });
  // Watching with sound can be left at any time: the close button or Esc.
  function leave() {
    if (!watching) return;
    if (document.fullscreenElement) document.exitFullscreen();
    ambient();
    link.focus({ preventScroll: true });
  }
  if (closeBtn) closeBtn.addEventListener("click", leave);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") leave(); });
  // Nothing plays off screen, with or without sound.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      seen = en[0].intersectionRatio > 0.15;
      if (!seen) tell("pause");
      else if (!watching && !held) tell("play");
    }, { threshold: [0, 0.15, 0.3] }).observe(hero);
  }
})();


// Active-section state for the sticky nav. The page is ~6800px tall with three
// anchored sections; without this there is no cue as to where you are.
//
// This was an IntersectionObserver watching a band across the upper part of the
// viewport, which is cheaper but is wrong for the LAST section: #contact is
// ~690px tall and sits at the very end of the document, so once the page is
// scrolled as far as it goes, #contact still starts below the band on any
// viewport taller than about 1240px. It could never light up. Deciding from the
// scroll offset instead costs three rectangle reads per scroll event, which is
// nothing, and it cannot fail that way.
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

  // Where the page is measured from: a line a little below the top of the
  // viewport. It has to clear the sections' 72px scroll-margin-top by a real
  // margin, not a couple of pixels - clicking ABOUT lands 72px above the
  // section, and a lazy image loading in at that moment moves the target enough
  // to miss a tight threshold, leaving the wrong link underlined until the next
  // scroll. Never less than 96px, and a fifth of the viewport on taller screens.
  function probeLine() {
    return Math.max(96, Math.min(0.2 * window.innerHeight, 200));
  }
  var activeLink = null;

  // The underline under the current link is a single bar drawn by
  // .nav-links::after, positioned here, so a change of section slides it from
  // one link to the next instead of one line vanishing and another appearing.
  // Nothing current (the hero and intro) shrinks it away under WORK.
  var bar = links[0].parentNode;
  function placeBar(animate) {
    if (!animate) bar.classList.add("nav-bar-still");
    // With nothing current, keep it parked under the first link so that
    // reaching WORK grows it in place rather than sliding in from the edge.
    var under = activeLink || links[0];
    var box = bar.getBoundingClientRect(), r = under.getBoundingClientRect();
    bar.style.setProperty("--bar-x", (r.left - box.left) + "px");
    bar.style.setProperty("--bar-w", r.width + "px");
    bar.style.setProperty("--bar-s", activeLink ? "1" : "0");
    if (!animate) {
      bar.offsetWidth; // commit the new position before transitions come back
      bar.classList.remove("nav-bar-still");
    }
  }

  function apply() {
    var y = window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var current = null;

    if (max > 0 && y >= max - 2) {
      // Resting against the end of the document. Whatever the arithmetic says,
      // the reader is looking at the last section - it is the only thing that
      // can be on screen down here, and on a tall viewport it is not tall
      // enough to reach any threshold further up.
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

    // Above the first section nothing is current, which is right: the hero and
    // the intro belong to no nav item.
    var link = current ? current.link : null;
    if (link === activeLink) return;
    if (activeLink) activeLink.removeAttribute("aria-current");
    if (link) link.setAttribute("aria-current", "true");
    activeLink = link;
    placeBar(true);
  }

  // Called straight from the scroll event rather than deferred to
  // requestAnimationFrame. rAF is throttled or skipped outright in some
  // contexts, and a deferred version that guards itself with an "already
  // queued" flag stops updating for good if that callback never arrives.
  // Three rectangle reads on a scroll event, and no DOM write unless the
  // answer actually changed, is cheap enough not to need the indirection.
  window.addEventListener("scroll", apply, { passive: true });
  window.addEventListener("resize", apply);
  window.addEventListener("load", apply);
  apply();
  placeBar(false);
  // Link widths change on resize and again when the webfont swaps in; re-place
  // the bar without animating so it never slides just because the text resized.
  window.addEventListener("resize", function () { placeBar(false); });
  window.addEventListener("load", function () { placeBar(false); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { placeBar(false); });
  }
}
// Run now if the DOM is already parsed, otherwise wait. A bare
// DOMContentLoaded listener silently no-ops when the script loads late
// (deferred, async, or injected), which is easy to mistake for broken code.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNavState);
} else {
  initNavState();
}


// Scroll reveals. One-shot: each element is unobserved once shown, so nothing
// re-animates on scroll-up and the observer empties itself as you go.
// Tell the inline failsafe in <head> that this file arrived and parsed. If it
// never runs, the page un-hides itself rather than staying blank.
window.__revealsReady = true;

(function () {
  function initReveals() {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!els.length) return;

    // No IntersectionObserver, or the visitor asked for reduced motion: show
    // everything immediately rather than leaving content hidden.
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window) || reduce) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    // A photograph's wipe only reads if the photograph is there to wipe. Lazy images
    // were often still loading or decoding when their row reached the trigger line,
    // so the wipe ran over an empty panel and the photo popped in after it. The wipe
    // now waits for its image to decode, for at most 1.2 seconds.
    function show(el) {
      var img = el.querySelector("img"), done = false;
      function go() { if (!done) { done = true; el.classList.add("is-in"); } }
      if (!img) return go();
      setTimeout(go, 1200);
      warm(img).then(go, go);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        show(e.target);
      });
    }, { rootMargin: "0px 0px -3% 0px", threshold: 0.08 });

    var pending = [];
    els.forEach(function (el) {
      // If the failsafe already rescued this element inline, hand control back.
      el.style.opacity = "";
      el.style.transform = "";
      el.style.transition = "";
      // Anything already in view on load should not wait for a scroll.
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) el.classList.add("is-in");
      else { io.observe(el); pending.push(el); }
    });

    // The observer's trigger line sits 3% up from the bottom of the viewport,
    // and the last things on the page can never reach it: on a tall viewport the
    // contact links still sit below that line with the page scrolled as far as
    // it goes, so they stayed at opacity 0 until a zoom changed the viewport
    // height. Same failure the nav state hit for #contact (see initNavState).
    // Resting against the end of the document, show whatever is on screen.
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
  // Fetch and decode an image now, whatever its loading attribute says.
  function warm(img) {
    if (img.loading === "lazy") img.loading = "eager";
    if (img.decode) return img.decode();
    return new Promise(function (r) {
      if (img.complete) return r();
      img.addEventListener("load", r); img.addEventListener("error", r);
    });
  }
  // Once the page itself has loaded, the rest of the photographs are fetched one at
  // a time in idle moments, in page order, so they are ready before the visitor
  // scrolls to them. One at a time keeps it from competing with anything the
  // visitor does. Skipped when the browser asks to save data.
  function preload() {
    var c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))) return;
    var queue = Array.prototype.slice.call(document.querySelectorAll('img[loading="lazy"]'));
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
    (function next() {
      var img = queue.shift();
      if (!img) return;
      idle(function () { warm(img).then(next, next); });
    })();
  }
  window.addEventListener("load", function () { setTimeout(preload, 600); });

  // If anything in here throws, un-hide rather than leaving content invisible.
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


// Re-apply an incoming #fragment once layout has settled.
//
// The browser honours index.html#contact while the document is still parsing -
// before the webfont swaps and before the lazy images below the fold have taken
// up their space. Those land afterwards, everything below shifts, and the
// visitor ends up somewhere arbitrary. On a cold load #contact left them near
// the top of the page: the contact section never came into view, so its reveals
// never fired and the email and social links stayed at opacity 0. It looked
// like the content was missing rather than simply off screen.
//
// So jump again when the page has finished loading - but only if the visitor
// has not scrolled themselves in the meantime, so this never yanks the page out
// from under someone who has started reading.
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
    // scroll-margin-top keeps the section clear of the sticky nav; honour it
    // here too, otherwise this correction would land 72px off from where the
    // browser's own anchor jump puts it.
    var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    var want = target.getBoundingClientRect().top + window.pageYOffset - margin;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (want > max) want = max;
    if (want < 0) want = 0;
    if (Math.abs(window.pageYOffset - want) < 2) return;
    // Instant, not smooth. This is correcting a jump that already happened, not
    // starting a new one, and a half-second glide here reads as a glitch.
    window.scrollTo({ top: want, behavior: "instant" });
  }

  window.addEventListener("load", function () {
    settle();
    // Webfonts swapping in can shift the page one last time after load.
    setTimeout(settle, 300);
    setTimeout(giveUp, 1200);
  });
})();

// ONE to EIGHT as a film reel, the first time the About heading is scrolled up
// the screen. The markup says EIGHT, so without this script, or with reduced
// motion, the heading is simply right. With it, the number is hidden until the
// count starts (the line reads "YEARS IN 3D."). Then all eight words, stacked in
// one strip behind a one-line window, turn like a watch's date wheel: one dial,
// from rest, faster through the middle, catching briefly at each number, settling
// exactly on EIGHT. The vertical motion blur is taken from the dial's actual
// speed each frame, so it is zero at the start and the end. The window's width follows the word passing through it, so
// the rest of the line glides along. Clicking the number rolls it round again.
(function () {
  var head = document.querySelector(".about-heading");
  var word = head && head.querySelector(".count");
  if (!word || !window.requestAnimationFrame || !("MutationObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var WORDS = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT"];
  var D = 1200;                       // the roll, in ms
  var mb = document.querySelector("#count-mblur feGaussianBlur");
  var running = false;

  function widthOf(text) { word.textContent = text; return word.getBoundingClientRect().width; }
  // Slow start, fast middle, soft stop: the reel spins up and settles.
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function roll(list, fromWidth) {
    running = true;
    // Measure each word at its natural width (the window may be collapsed now);
    // nothing paints in between, so this is invisible.
    var held = word.style.width;
    word.style.width = "";
    var sizes = list.map(widthOf);
    word.style.width = held;
    word.textContent = "EIGHT";        // keeps the baseline; painted over by the reel
    var H = word.getBoundingClientRect().height;
    var reel = document.createElement("span");
    reel.className = "count-reel";
    reel.setAttribute("aria-hidden", "true");
    list.forEach(function (w) {
      var s = document.createElement("span");
      s.textContent = w;
      s.style.height = H + "px";
      reel.appendChild(s);
    });
    word.classList.add("is-reeling");
    word.style.opacity = "";
    word.appendChild(reel);
    var fs = parseFloat(getComputedStyle(word).fontSize), maxBlur = fs * 0.34;
    var steps = list.length - 1, vmax = 1.5 * steps / D, t0 = 0, last = 0, lastQ = 0, vs = 0;
    var K = 0.72;                      // detent strength: 0 turns freely, 1 stops dead on each number
    function frame(now) {
      if (!t0) { t0 = last = now; }
      var t = Math.min(1, (now - t0) / D), p = ease(t) * steps;
      // A watch's date wheel: all the words sit on one dial that turns freely, but
      // a detent at every number holds it there a moment and lets it go quickly
      // past the gaps between. Exact at every whole number, so it lands on EIGHT.
      var q = p - K * Math.sin(2 * Math.PI * p) / (2 * Math.PI);
      var dt = now - last, v = dt > 0 ? Math.abs(q - lastQ) / dt : 0;
      last = now; lastQ = q;
      vs += (v - vs) * (dt > 0 ? Math.min(1, dt / 45) : 0);
      reel.style.transform = "translateY(" + (-q * H).toFixed(2) + "px)";
      // The window is as wide as what is passing through it.
      var i0 = Math.min(steps, Math.floor(q)), i1 = Math.min(steps, i0 + 1), f = q - i0;
      var w = sizes[i0] + (sizes[i1] - sizes[i0]) * f;
      var grow = Math.min(1, (now - t0) / 380);
      word.style.width = (fromWidth + (w - fromWidth) * (1 - Math.pow(1 - grow, 3))).toFixed(1) + "px";
      if (word.style.marginRight) word.style.marginRight = grow >= 1 ? "" : (-gap * Math.pow(1 - grow, 3)).toFixed(1) + "px";
      // Vertical motion blur from the dial's own speed: it eases off as each
      // number catches in its detent and streaks between them.
      var px = Math.min(maxBlur, (vs / vmax) * maxBlur);
      if (mb && px > 0.4) { mb.setAttribute("stdDeviation", "0 " + px.toFixed(1)); reel.classList.add("is-blurred"); }
      else reel.classList.remove("is-blurred");
      if (t < 1) { requestAnimationFrame(frame); return; }
      // Settled on EIGHT: hand back plain text in the same place.
      reel.remove();
      word.classList.remove("is-reeling");
      word.style.width = "";
      word.textContent = "EIGHT";
      running = false;
    }
    requestAnimationFrame(frame);
  }

  // The space after the number belongs to it: folded away while it is hidden, so
  // "YEARS IN 3D." starts on the margin, and opened again as the reel starts.
  var gap = 0;
  (function () {
    var n = word.nextSibling;
    if (!n || n.nodeType !== 3) return;
    var r = document.createRange();
    r.setStart(n, 0); r.setEnd(n, 1);
    gap = r.getBoundingClientRect().width;
  })();
  function arm() {
    var started = false;
    word.style.width = "0px";
    word.style.opacity = "0";
    word.style.marginRight = (-gap).toFixed(1) + "px";
    var still = 0;
    function go() {
      if (started) return;
      started = true;
      clearTimeout(still);
      window.removeEventListener("scroll", ready);
      word.removeEventListener("focus", go);
      roll(WORDS, 0);
    }
    function inView() {
      var r = head.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= window.innerHeight;
    }
    // Starts on scroll, once the heading is up past the lower third. Someone who
    // stops scrolling with the heading fully on screen, wherever it sits, gets it
    // a moment later, so the line never stays at "YEARS IN 3D.".
    function ready() {
      if (head.getBoundingClientRect().bottom <= window.innerHeight * 0.68) { go(); return; }
      clearTimeout(still);
      still = setTimeout(function () { if (inView()) go(); }, 350);
    }
    window.addEventListener("scroll", ready, { passive: true });
    // Reached by keyboard: it turns at once, so focus never lands on an empty word.
    word.addEventListener("focus", go);
    // Already on screen and nobody scrolls: it still gets it.
    setTimeout(function () { if (inView()) go(); }, 2500);
  }

  // A click rolls it round: from EIGHT, through ONE, back to EIGHT.
  word.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); word.click(); }
  });
  word.addEventListener("click", function () {
    if (running) return;
    roll(["EIGHT"].concat(WORDS), word.getBoundingClientRect().width);
  });

  if (head.classList.contains("is-in")) return;
  var seen = new MutationObserver(function () {
    if (!head.classList.contains("is-in")) return;
    seen.disconnect();
    arm();
  });
  seen.observe(head, { attributes: true, attributeFilter: ["class"] });
})();

// TOUCH, touched. Plays when the pointer lands on the word, on a click or tap,
// and once from the middle the first time it scrolls into view. scale is
// animated on its own, so it never fights the reveal's transform.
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
    // Far enough for the tail of the ring (150px) to clear the last letter.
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

  // Not while scrolling: the word sliding under a resting pointer is not a touch.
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

// Hover by intent. A section lights up (.is-hot) only when the mouse itself moves
// onto it and stays a beat. Scrolling turns it off and keeps it off until the
// mouse moves again: browsers send a synthetic move after a scroll, which has the
// same coordinates as before, so anything that has not travelled is ignored.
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
      // Moving as a scroll dies out. A jolt from the wheel is ignored; a real move
      // counts once the page is still, even if the mouse has already stopped.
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
    // A short dwell, so crossing the page does not fire every row on the way.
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

// Email links (the contact square and "Get in touch" in the intro) open a new
// email and copy the address, because a mailto link does nothing on a machine
// without a mail app. A short note says which happened.
(function () {
  var links = document.querySelectorAll(".contact-mailto, .intro-mail");
  if (!links.length) return;
  var say = document.querySelector(".contact-links [role=status]");
  Array.prototype.forEach.call(links, function (a) {
    var addr = a.getAttribute("href").replace("mailto:", ""), t = 0;
    function note(cls, msg) {
      a.classList.remove("is-copied", "is-failed");
      a.classList.add(cls);
      if (say) say.textContent = msg;
      clearTimeout(t);
      t = setTimeout(function () { a.classList.remove(cls); if (say) say.textContent = ""; }, 3200);
    }
    a.addEventListener("click", function () {
      if (!navigator.clipboard) { note("is-failed", "Email " + addr); return; }
      navigator.clipboard.writeText(addr).then(function () { note("is-copied", "Email address copied"); },
        function () { note("is-failed", "Email " + addr); });
    });
  });
})();

// Phones have no hover. There, the row nearest the middle of the screen gets the
// hover state instead, one at a time, and lets go as it scrolls on. Jumps from the
// nav are left alone until they land. Reduced motion keeps everything still.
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
  // Lets :active (the press state) show on iOS.
  document.addEventListener("touchstart", function () {}, { passive: true });
})();

// Phones, part two. The photograph's edge is scrubbed by scroll: each row opens
// as it travels toward the middle of the screen and closes as it moves past
// (--p, 0 to 1). The concept cars are a sideways strip that snaps a car to the
// centre; that car is the front one (.is-front), its neighbours sit back.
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
  // Every car gets --f, how near the centre it is (1 centred, 0 a full step away),
  // eased, so its size and light track the strip's scroll frame by frame.
  function front() {
    stripQueued = false;
    var sb = strip.getBoundingClientRect(), mid = sb.left + sb.width / 2, best = null, gap = 1e9;
    // All reads first, then all writes, so the frame lays out once.
    var fs = tiles.map(function (t) {
      var b = t.getBoundingClientRect(), d = Math.abs((b.left + b.right) / 2 - mid);
      if (d < gap) { gap = d; best = t; }
      var f = Math.max(0, 1 - d / (t.offsetWidth + 10));
      return f * f * (3 - 2 * f);
    });
    tiles.forEach(function (t, i) {
      t.style.setProperty("--f", fs[i].toFixed(3));
      t.classList.toggle("is-front", t === best);
    });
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

// Pressing TOUCH works exactly like the email square: it opens a new email,
// copies the address and shows the same note.
(function () {
  var t = document.querySelector(".contact-title-outline"), sq = document.querySelector(".contact-mailto");
  if (!t || !sq) return;
  t.style.cursor = "pointer";
  t.addEventListener("click", function () { sq.click(); });
})();

// Edge light on the GPU, at full screen resolution. One canvas behind the page,
// the size of the window (plus a margin) at the screen's own pixel density. For each project
// row on screen: the photo's border pixels (sampled at their displayed size) are
// carried outward along rays from the photo's centre, mixed over a window of the
// border that starts at 1px and widens 1px for every pixel out, and fade with the
// inverse square of distance, like real light, to nothing. The black line beside the
// words blocks the rays that pass through it, so its shadow fans out along the
// light's own paths.
//
// Each row's light is drawn once into its own picture, at full strength, and kept:
// fading in, brightening on hover and scrolling only copy that picture to the screen.
// It is drawn again only when the photo's edge or the line actually moves, at half
// resolution while they are moving and sharp again as soon as they stop.
(function () {
  window.__edgeGL = false;
  var rows = Array.prototype.slice.call(document.querySelectorAll(".split"));
  if (!rows.length || !window.WebGL2RenderingContext) return;
  var page = document.querySelector(".page");
  var cv = document.createElement("canvas");
  cv.className = "edge-light-gl";
  cv.setAttribute("aria-hidden", "true");
  var gl = cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return;
  // Held in a layer the size of the page that clips it, so the margin above and
  // below the screen never makes the page longer than its last section.
  var clip = document.createElement("div");
  clip.className = "edge-light-clip";
  clip.setAttribute("aria-hidden", "true");
  clip.appendChild(cv);
  page.insertBefore(clip, page.firstChild);

  var VS = "#version 300 es\nvoid main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(v*2.0-1.0,0.0,1.0);}";
  var FS = [
    "#version 300 es",
    "precision highp float; precision highp int;",
    "uniform sampler2D uSum; uniform int uTW;",
    // uDpr: border samples per pixel of layout. uRes: drawn pixels per pixel of layout.
    "uniform vec4 uRect; uniform vec2 uOrg; uniform float uH; uniform float uDpr; uniform float uRes;",
    "uniform int uN; uniform int uNT; uniform int uNR;",
    "uniform vec4 uLine; uniform float uBeyondRight; uniform float uHoriz; uniform float uL; uniform float uM;",
    // A horizontal line (phones, words stacked under the photo) is tested with x and
    // y swapped, so one occlusion test serves both.
    "vec2 sw(vec2 v){ return uHoriz>0.5 ? v.yx : v; }",
    "out vec4 o;",
    "int wrap(int k){ return k - uN * int(floor(float(k) / float(uN))); }",
    "vec3 S(int k){ return texelFetch(uSum, ivec2(k % uTW, k / uTW), 0).rgb; }",
    "vec3 box(int c,int w){ int lo=wrap(c-w); return (S(lo+2*w+1)-S(lo))/float(2*w+1); }",
    // How much of the border window [a,b] lies on the stretch [s0,s1] of one side,
    // whose own border positions run from o to o+n. The border is a loop, so the
    // window is tried one lap either way.
    "float lap(float a,float b,float s0,float s1,float o,float n){ float lo=o+clamp(min(s0,s1),0.0,n), hi=o+clamp(max(s0,s1),0.0,n), N=float(uN), r=0.0;",
    "  for(int k=-1;k<=1;k++){ float d=float(k)*N; r+=max(0.0,min(b,hi+d)-max(a,lo+d)); } return r; }",
    // Where the sight line from P past a point of the line meets a side at depth x.
    "float meet(vec2 P,float lx,float ly,float x){ float d=lx-P.x; if(abs(d)<1e-3) d=d<0.0?-1e-3:1e-3; return P.y+(ly-P.y)*(x-P.x)/d; }",
    "void main(){",
    "  vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uRes + uOrg;",
    "  float vL=uRect.x,vT=uRect.y,vR=uRect.z,vB=uRect.w;",
    "  vec2 C=vec2((vL+vR)*0.5,(vT+vB)*0.5); float hw=max(0.5,(vR-vL)*0.5), hh=max(0.5,(vB-vT)*0.5);",
    "  vec2 u=p-C; float ax=abs(u.x), ay=abs(u.y);",
    "  float t=min(ax>1e-4?hw/ax:1e9, ay>1e-4?hh/ay:1e9);",
    // Colour comes from along the ray to the centre (E); strength from the true
    // distance to the photo, which rounds each corner smoothly, as real light does.
    // Measured along the ray instead, the falloff bends where the rays switch
    // edges at a corner and shows as a diagonal crease.
    "  vec2 ex=max(vec2(ax-hw, ay-hh), 0.0); bool inside=ex.x<=0.0 && ex.y<=0.0;",
    "  vec2 E=C+u*t; float dist=length(ex);",
    "  float k=uL*0.77; float I=inside?1.0:1.0/(1.0+(dist/k)*(dist/k))*max(0.0,1.0-pow(dist/uM,2.0));",
    "  if(I<0.003) discard;",
    "  float fi;",
    "  if(ay*hw>=ax*hh){ float sx=clamp((E.x-vL)*uDpr,0.0,float(uNT)-1.0); fi = u.y<0.0 ? sx : float(uNT+uNR)+(float(uNT)-1.0-sx); }",
    "  else { float sy=clamp((E.y-vT)*uDpr,0.0,float(uNR)-1.0); fi = u.x>0.0 ? float(uNT)+sy : float(2*uNT+uNR)+(float(uNR)-1.0-sy); }",
    // The mixing window, blended between neighbouring whole-pixel positions and
    // widths, so it moves continuously like real light: stepping it a pixel at a
    // time left a seam at every step, fanning out from the photo's centre as lines.
    "  float fw=min(float(uN-1)*0.5-1.0,(1.0+dist)*uDpr); int w=int(floor(fw)); float aw=fw-float(w);",
    "  int c0=int(floor(fi)); float ac=fi-float(c0); int ic=int(floor(fi+0.5));",
    "  vec3 col=mix(mix(box(c0,w),box(c0+1,w),ac), mix(box(c0,w+1),box(c0+1,w+1),ac), aw);",
    "  float a=I*0.9;",
    // A light path from the window to this pixel crosses the line's x somewhere
    // between their heights: if that whole span is above or below the line, no
    // path can be blocked and the test is skipped.
    "  vec2 P=sw(p), Q=sw(E);",
    "  float wy=float(w)/uDpr; bool reach=max(P.y,Q.y+wy)>=uLine.y && min(P.y,Q.y-wy)<=uLine.z;",
    "  if(!inside && reach && uLine.w>0.5 && (uBeyondRight>0.5 ? P.x>uLine.x : P.x<uLine.x)){",
    // The line hides a wedge of the border from this pixel. Where that wedge lands on
    // each of the photo's four sides is plain geometry, so the share of the window it
    // covers is exact, with no rays to sample. Rx: the photo in the same axes as P.
    "    vec4 Rx=uHoriz>0.5 ? uRect.yxwz : uRect; float lx=uLine.x, nT=float(uNT), nR=float(uNR), blocked=0.0;",
    "    float wa=float(ic)-float(w), wb=float(ic)+float(w)+1.0;",
    // The two sides the line runs along (constant x in these axes).
    "    for(int e=0;e<2;e++){ float x=e==0?Rx.x:Rx.z; if((x-lx)*(P.x-lx)<0.0){",
    "      float c1=(meet(P,lx,uLine.y,x)-Rx.y)*uDpr, c2=(meet(P,lx,uLine.z,x)-Rx.y)*uDpr;",
    "      if(uHoriz>0.5) blocked+= e==0 ? lap(wa,wb,c1,c2,0.0,nT) : lap(wa,wb,nT-c1,nT-c2,nT+nR,nT);",
    "      else           blocked+= e==0 ? lap(wa,wb,nR-c1,nR-c2,2.0*nT+nR,nR) : lap(wa,wb,c1,c2,nT,nR); } }",
    // The two sides across it (constant y): the stretch beyond the line and inside
    // the wedge, found by walking the wedge's two edges out to that side.
    "    for(int e=0;e<2;e++){ float y=e==0?Rx.y:Rx.w;",
    "      float d1=uLine.y-P.y, d2=uLine.z-P.y, q=y-P.y, g=lx-P.x;",
    // x = P.x + g*q/h for the line point at height h from P; h runs d1..d2, and only
    // points past the line (q/h >= 1) are behind it.
    "      if(abs(q)<1e-3) continue; float h1=d1, h2=d2; if(q>0.0){ h1=max(h1,1e-4); h2=min(h2,q); } else { h1=max(h1,q); h2=min(h2,-1e-4); }",
    "      if(h1>=h2) continue; float x1=clamp(P.x+g*q/h1,-1e6,1e6), x2=clamp(P.x+g*q/h2,-1e6,1e6);",
    "      float c1=(x1-Rx.x)*uDpr, c2=(x2-Rx.x)*uDpr;",
    "      if(uHoriz>0.5) blocked+= e==0 ? lap(wa,wb,nR-c1,nR-c2,2.0*nT+nR,nR) : lap(wa,wb,c1,c2,nT,nR);",
    "      else           blocked+= e==0 ? lap(wa,wb,c1,c2,0.0,nT) : lap(wa,wb,nT-c1,nT-c2,nT+nR,nT); }",
    "    a*=1.0-clamp(blocked/(wb-wa),0.0,1.0);",
    "  }",
    "  vec3 c=min(vec3(1.0),col/255.0*1.12);",
    // About one 8-bit level of triangular noise, so the long dark gradients do not
    // break into bands of equal brightness. Too fine to see as noise.
    "  vec2 g=gl_FragCoord.xy; float n1=fract(52.9829189*fract(dot(g+17.0,vec2(0.06711056,0.00583715)))), n2=fract(52.9829189*fract(dot(g.yx+91.0,vec2(0.06711056,0.00583715))));",
    "  float dn=(n1+n2-1.0)/255.0;",
    "  a=clamp(a+dn,0.0,1.0); o=vec4(clamp(c*a+dn,0.0,1.0),a);",
    "}"].join("\n");
  // Copies a kept picture to its place on the canvas (uBox, in clip space) at a strength.
  var VS2 = "#version 300 es\nuniform vec4 uBox;out vec2 q;void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));gl_Position=vec4(mix(uBox.xy,uBox.zw,q),0.0,1.0);}";
  var FS2 = "#version 300 es\nprecision highp float;uniform sampler2D uPic;uniform float uGain;in vec2 q;out vec4 o;void main(){o=texture(uPic,q)*uGain;}";
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { cv.remove(); return; }
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return; }
  var prog2 = gl.createProgram(); gl.attachShader(prog2, sh(gl.VERTEX_SHADER, VS2)); gl.attachShader(prog2, sh(gl.FRAGMENT_SHADER, FS2)); gl.linkProgram(prog2);
  if (!gl.getProgramParameter(prog2, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(prog);
  var U = {}; ["uSum","uTW","uRect","uOrg","uH","uDpr","uRes","uN","uNT","uNR","uLine","uBeyondRight","uHoriz","uL","uM"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  var uBox = gl.getUniformLocation(prog2, "uBox"), uGain = gl.getUniformLocation(prog2, "uGain"), fbo = gl.createFramebuffer();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1i(U.uSum, 0);
  var TW = 1024;
  window.__edgeGL = true;

  function insets(el) {
    var m = /^inset\(([^)]*)\)/.exec(getComputedStyle(el).clipPath || "");
    if (!m) return [0, 0, 0, 0];
    var v = m[1].split(/\s+/).map(function (s) { return parseFloat(s) || 0; });
    while (v.length < 4) v.push(v[v.length === 1 ? 0 : v.length - 2]);
    return v;
  }
  function px(v) { return parseFloat(v) || 0; }

  var st = rows.map(function (row) {
    var media = row.querySelector(".split-media"), fill = media && media.querySelector(".fill");
    var img = fill && fill.querySelector("img");
    var s = { row: row, media: media, fill: fill, img: img, text: row.querySelector(".split-text"), tex: gl.createTexture(), pic: null, pw: 0, ph: 0, drawn: "", at: 0, res: 0, key: "", n: 0, nT: 0, nR: 0, gain: 0, open: false, inAt: 0 };
    if (img && !img.complete) img.addEventListener("load", function () { s.key = ""; wake(600); });
    if (fill) fill.addEventListener("transitionend", function (e) {
      if (e.propertyName === "clip-path" && media.classList.contains("is-in") && !s.open) { s.open = true; wake(900); }
    });
    return s;
  });
  var off = document.createElement("canvas"), oc = off.getContext("2d", { willReadFrequently: true });

  // The photo, drawn once at its displayed size (cover, object-position), kept in
  // memory: each frame then only looks up the border pixels, with no read-back
  // from the GPU, so the light keeps pace with the edge as it slides.
  function cache(s, mb, dpr) {
    var img = s.img, cs = getComputedStyle(img);
    var pos = (cs.objectPosition || "50% 50%").split(" "), sc = Math.max(mb.width / img.naturalWidth, mb.height / img.naturalHeight);
    var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    var key = [mb.width, mb.height, dpr, cs.objectPosition].join(",");
    if (s.ckey === key) return;
    var bw = Math.max(1, Math.round(dw * dpr)), bh = Math.max(1, Math.round(dh * dpr));
    off.width = bw; off.height = bh;
    oc.clearRect(0, 0, bw, bh);
    oc.drawImage(img, 0, 0, bw, bh);
    s.buf = oc.getImageData(0, 0, bw, bh).data; s.bw = bw; s.bh = bh;
    s.ox0 = (mb.width - dw) * (px(pos[0]) / 100); s.oy0 = (mb.height - dh) * (px(pos[1] || "50%") / 100);
    s.ckey = key;
  }
  // Border of the visible photo as a loop of running sums (top, right, bottom
  // reversed, left reversed), doubled so a window can wrap round a corner.
  function sample(s, mb, vis, dpr) {
    cache(s, mb, dpr);
    var tr = (getComputedStyle(s.img).translate || "0px").split(" "), tx = px(tr[0]), ty = px(tr[1]);
    var nT = Math.max(1, Math.round((vis[2] - vis[0]) * dpr)), nR = Math.max(1, Math.round((vis[3] - vis[1]) * dpr));
    var bx0 = (vis[0] - mb.left - s.ox0 - tx) * dpr, by0 = (vis[1] - mb.top - s.oy0 - ty) * dpr;
    var buf = s.buf, bw = s.bw, bh = s.bh;
    function at(x, y) { x = Math.max(0, Math.min(bw - 1, Math.round(x))); y = Math.max(0, Math.min(bh - 1, Math.round(y))); return (y * bw + x) * 4; }
    var n = 2 * nT + 2 * nR, seq = new Float32Array(n * 3), k2 = 0, i;
    function put(q) { seq[k2++] = buf[q]; seq[k2++] = buf[q + 1]; seq[k2++] = buf[q + 2]; }
    for (i = 0; i < nT; i++) put(at(bx0 + i, by0));
    for (i = 0; i < nR; i++) put(at(bx0 + nT - 1, by0 + i));
    for (i = nT - 1; i >= 0; i--) put(at(bx0 + i, by0 + nR - 1));
    for (i = nR - 1; i >= 0; i--) put(at(bx0, by0 + i));
    var tot = 2 * n + 1, H = Math.ceil(tot / TW), data = new Float32Array(TW * H * 4), r = 0, g = 0, b = 0;
    for (i = 1; i < tot; i++) {
      var q = ((i - 1) % n) * 3; r += seq[q]; g += seq[q + 1]; b += seq[q + 2];
      data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = 1;
    }
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, H, 0, gl.RGBA, gl.FLOAT, data);
    s.n = n; s.nT = nT; s.nR = nR;
  }

  // The photo's wipe-in moves a cut through the middle of the picture: lighting
  // that cut throws streaks. So the light waits until the photo has opened.
  function dur(list) { return (list || "0s").split(",").map(function (v) { return parseFloat(v) * (/ms/.test(v) ? 1 : 1000) || 0; }); }
  function opened(s, now) {
    if (s.open) return true;
    if (!document.documentElement.classList.contains("js") || document.documentElement.classList.contains("reveals-failed")) return (s.open = true);
    if (!s.media.classList.contains("is-in")) { s.inAt = 0; return false; }
    if (!s.inAt) {
      s.inAt = now;
      var cs = getComputedStyle(s.fill), d = dur(cs.transitionDuration), l = dur(cs.transitionDelay), props = (cs.transitionProperty || "").split(","), m = 0;
      props.forEach(function (p, i) { p = p.trim(); if (p === "clip-path" || p === "all") m = Math.max(m, d[i % d.length] + l[i % l.length]); });
      s.wait = m;
      if (m > 0) setTimeout(function () { wake(900); }, m + 30);
    }
    if (now - s.inAt >= s.wait + 30) s.open = true;
    return s.open;
  }
  // Draws one row's light, at full strength, into the row's own picture. The picture
  // covers the photo plus the light's reach, and knows its place in the page (px, py,
  // in whole device pixels), so it stays right while the page scrolls.
  function shade(j, dpr, res, vw, pr) {
    var s = j.s, vis = j.vis, line = j.line, q = res / dpr;
    var x0 = Math.max(0, Math.floor((vis[0] - j.M) * dpr)), x1 = Math.min(Math.round(vw * dpr), Math.ceil((vis[2] + j.M) * dpr));
    var y0 = Math.floor((vis[1] - j.M - pr.top) * dpr), y1 = Math.ceil((vis[3] + j.M - pr.top) * dpr);
    var w = Math.max(1, Math.round((x1 - x0) * q)), h = Math.max(1, Math.round((y1 - y0) * q));
    if (!s.pic || s.pw !== w || s.ph !== h) {
      if (s.pic) gl.deleteTexture(s.pic);
      s.pic = gl.createTexture(); s.pw = w; s.ph = h;
      gl.bindTexture(gl.TEXTURE_2D, s.pic);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    s.box = [x0, y0, x1, y1]; s.res = res;
    gl.useProgram(prog);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.pic, 0);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.uniform1i(U.uTW, TW); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uRes, res); gl.uniform1f(U.uH, h);
    gl.uniform2f(U.uOrg, x0 / dpr, y0 / dpr + pr.top);
    gl.uniform4f(U.uRect, vis[0], vis[1], vis[2], vis[3]);
    gl.uniform1i(U.uN, s.n); gl.uniform1i(U.uNT, s.nT); gl.uniform1i(U.uNR, s.nR);
    gl.uniform4f(U.uLine, line[0], line[1], line[2], line[3]); gl.uniform1f(U.uBeyondRight, j.beyond); gl.uniform1f(U.uHoriz, j.horiz);
    gl.uniform1f(U.uL, j.L); gl.uniform1f(U.uM, j.M);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  var last = 0;
  // What was last drawn, in page coordinates: a frame that would draw the same
  // thing is skipped (scrolling alone needs no redraw, since the canvas moves with
  // the page) until the screen nears the edge of the drawn margin.
  var drawnSig = "", drawnTop = 0, drawnPad = 0;
  // A phone's screen has up to 3 pixels per point. The light is a soft glow: at 1.5 it
  // looks the same at that size, for a quarter of the work.
  var coarse = window.matchMedia && window.matchMedia("(pointer:coarse)").matches;
  function frame(now) {
    var dpr = window.devicePixelRatio || 1, vw = window.innerWidth, vh = window.innerHeight;
    if (coarse) dpr = Math.min(dpr, 1.5);
    // The canvas lives in the page, not on the window, with a margin above and
    // below the screen: the browser scrolls it together with the photos, so the
    // light never trails a frame behind them; each redraw just re-centres it.
    var pad = Math.round(vh * 0.4), ch = vh + 2 * pad;
    var W = Math.round(vw * dpr), H = Math.round(ch * dpr);
    var pr = page.getBoundingClientRect();
    var dt = last ? Math.min(100, now - last) : 16; last = now;
    var moving = false, jobs = [], sig = [W, H, dpr, Math.round(pr.left)];
    st.forEach(function (s) {
      if (!s.img || !s.img.complete || !s.img.naturalWidth) return;
      var rb = s.row.getBoundingClientRect(), mb = s.media.getBoundingClientRect();
      var L = Math.max(60, Math.min(320, rb.width * 0.11)), M = L * 4;
      var target = opened(s, now) ? (s.row.classList.contains("is-hot") ? 1 : 0.85) : 0;
      // The first light comes up gently once the photo has opened; hover is quicker.
      s.gain += (target - s.gain) * Math.min(1, dt / (s.gain < 0.8 && target > s.gain ? 380 : 160));
      if (Math.abs(target - s.gain) > 0.004) moving = true; else s.gain = target;
      if (rb.bottom + M < -pad || rb.top - M > vh + pad || s.gain < 0.004) {
        // Well away from the screen, its picture is let go.
        if (s.pic && (rb.bottom + M < -2 * vh || rb.top - M > 3 * vh)) { gl.deleteTexture(s.pic); s.pic = null; s.drawn = ""; }
        return;
      }
      var ins = insets(s.fill), fb = s.fill.getBoundingClientRect();
      var vis = [Math.max(fb.left + ins[3], mb.left), Math.max(fb.top + ins[0], mb.top), Math.min(fb.right - ins[1], mb.right), Math.min(fb.bottom - ins[2], mb.bottom)];
      if (vis[2] - vis[0] < 2 || vis[3] - vis[1] < 2) return;
      // Re-sample the border only when what shows of the photo changes.
      var tr = getComputedStyle(s.img).translate || "";
      var key = [vis[0] - mb.left, vis[1] - mb.top, vis[2] - vis[0], vis[3] - vis[1], mb.width, mb.height, dpr].map(function (v) { return Math.round(v * 2); }).join(",") + tr;
      if (key !== s.key) { sample(s, mb, vis, dpr); s.key = key; }
      // line: [position across the line, start along it, end along it, on]. A vertical
      // line runs down beside the words; a horizontal one (phones, words stacked
      // under the photo) lies across their top, and is passed with x and y swapped.
      var line = [0, 0, 0, 0], beyond = 0, horiz = 0;
      if (s.text) {
        var tb = s.text.getBoundingClientRect(), ps = getComputedStyle(s.text, "::before");
        if (ps.content !== "none" && ps.display !== "none") {
          var lw = px(ps.width) || 3, lh = px(ps.height) || 3;
          var lx = ps.left !== "auto" ? tb.left + px(ps.left) : tb.right - px(ps.right) - lw;
          var ly = tb.top + px(ps.top);
          if (lw > lh) {
            horiz = 1;
            line = [ly + lh / 2, lx, lx + lw, 1];
            beyond = line[0] > (vis[1] + vis[3]) / 2 ? 1 : 0;
          } else {
            line = [lx + lw / 2, ly, tb.bottom - px(ps.bottom), 1];
            beyond = line[0] > (vis[0] + vis[2]) / 2 ? 1 : 0;
          }
        }
      }
      var j = { s: s, vis: vis, line: line, beyond: beyond, horiz: horiz, L: L, M: M };
      jobs.push(j);
      var la = horiz ? pr.top : pr.left, lb = horiz ? pr.left : pr.top;
      // Everything the picture depends on, in page coordinates. Strength and scroll
      // are not in it: those only change how the picture is copied.
      var shape = [key, vw, [vis[0] - pr.left, vis[1] - pr.top, line[0] - la, line[1] - lb, line[2] - lb].map(function (v) { return Math.round(v * 2); }).join(",")].join("|");
      if (shape !== s.drawn) {
        // Moving: half resolution. A first drawing, or one after a pause, is sharp.
        j.res = s.pic && now - s.at < 120 ? dpr * 0.5 : dpr;
        s.drawn = shape; s.at = now;
      } else if (s.res < dpr) {
        if (now - s.at > 90) j.res = dpr; else moving = true;
      }
      if (j.res) s.ver = (s.ver || 0) + 1;
      sig.push(s.ver, s.gain.toFixed(3));
    });
    sig = sig.join("|");
    var top = -pr.top;                                   // the page's scroll offset
    if (sig !== drawnSig || Math.abs(top - drawnTop) > drawnPad * 0.5) {
      drawnSig = sig; drawnTop = top; drawnPad = pad;
      jobs.forEach(function (j) { if (j.res) shade(j, dpr, j.res, vw, pr); });
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = vw + "px"; cv.style.height = ch + "px"; }
      // The canvas sits on whole device pixels of the page, so the kept pictures are
      // copied pixel for pixel.
      var oy = Math.round((top - pad) * dpr);
      cv.style.transform = "translate3d(" + (-pr.left) + "px," + (oy / dpr) + "px,0)";
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog2); gl.enable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
      jobs.forEach(function (j) {
        var s = j.s, b = s.box;
        if (!s.pic) return;
        gl.bindTexture(gl.TEXTURE_2D, s.pic);
        gl.uniform4f(uBox, b[0] / W * 2 - 1, 1 - (b[3] - oy) / H * 2, b[2] / W * 2 - 1, 1 - (b[1] - oy) / H * 2);
        gl.uniform1f(uGain, s.gain);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
    }
    if (moving || now < until) requestAnimationFrame(frame); else running = false;
  }
  var until = 0, running = false;
  function wake(ms) {
    until = Math.max(until, performance.now() + (ms || 900));
    if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  }
  wake(1500);
  window.addEventListener("load", function () { wake(1200); });
  window.addEventListener("resize", function () { st.forEach(function (s) { s.key = ""; }); wake(500); });
  window.addEventListener("scroll", function () { wake(250); }, { passive: true });
  new MutationObserver(function () { wake(1000); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
})();

// Role lists sit on one line on desktop. All rows share one size: the largest
// (up to the body size) at which every list fits its column. Below a readable
// floor the lists may wrap instead.
(function () {
  var lists = Array.prototype.slice.call(document.querySelectorAll(".split-roles"));
  if (!lists.length) return;
  var mq = window.matchMedia("(min-width: 769px)");
  function fit() {
    lists.forEach(function (u) { u.style.fontSize = ""; u.classList.remove("is-wrapping"); });
    if (!mq.matches) return;
    var base = parseFloat(getComputedStyle(lists[0]).fontSize), k = 1;
    lists.forEach(function (u) {
      var c = u.closest(".split-copy"), cs = getComputedStyle(c);
      var room = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (u.scrollWidth > room) k = Math.min(k, room / u.scrollWidth);
    });
    var size = Math.max(12.5, Math.floor(base * k * 10) / 10);
    lists.forEach(function (u) {
      u.style.fontSize = size + "px";
      var c = u.closest(".split-copy"), cs = getComputedStyle(c);
      if (u.scrollWidth > c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.5) u.classList.add("is-wrapping");
    });
  }
  var q = 0;
  function soon() { cancelAnimationFrame(q); q = requestAnimationFrame(fit); }
  window.addEventListener("resize", soon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
  window.addEventListener("load", soon);
  soon();
})();
