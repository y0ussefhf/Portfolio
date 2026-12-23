// The GT-002 film, from Vimeo. It never starts by itself: a film playing on arrival
// costs a visitor on mobile data real money, so the still stands until someone chooses
// to watch. Watching starts from the beginning with sound and hands over Vimeo's own
// controls; closing it, or its end, returns to the still. The still is
// underneath the whole time, so a slow or blocked player never leaves a hole.
(function () {
  var box = document.querySelector(".hero-film"), play = box && box.querySelector(".hero-link");
  var closeBtn = box && box.querySelector(".hero-close"), say = box && box.querySelector(".hero-note");
  if (!play) return;
  // The link on the still, and "Watch the film" further down: both play it here.
  var plays = [play].concat(Array.prototype.slice.call(document.querySelectorAll("[data-play]")));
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
    closeBtn.hidden = true;
    frame.remove();
    frame = null;
    play.focus({ preventScroll: true });
  }
  function watch() {
    if (frame) return;
    ready = false;
    var mine = frame = document.createElement("iframe");
    frame.className = "hero-player";
    frame.title = "GT-002, original automotive concept film";
    frame.allow = "autoplay; fullscreen; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = V + "/video/1173690525?autoplay=1&playsinline=1&title=0&byline=0&portrait=0&badge=0&dnt=1&autopause=0";
    box.classList.add("is-watching");
    closeBtn.hidden = false;
    box.querySelector(".fill").appendChild(frame);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    // Focus waits on the close button, so Esc works at once (keys pressed inside
    // the Vimeo player never reach this page); the player is one Shift+Tab away.
    closeBtn.focus({ preventScroll: true });
    // Vimeo blocked or down: back to the still, which says so, and both links
    // become the Behance page.
    setTimeout(function () {
      if (frame !== mine || ready) return;
      plays.forEach(function (a) {
        a.href = "https://www.behance.net/gallery/245943795/GT-002-Automotive-Concept-Design-Cinematic-CGI";
        a.lastChild.textContent = a === play ? "Watch GT-002 on Behance" : "Watch on Behance";
        a.dataset.out = "1";
      });
      if (say) say.textContent = "The player didn't load.";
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
    plays.forEach(function (a) { a.removeEventListener("pointerenter", warm); a.removeEventListener("focus", warm); });
    [V, "https://f.vimeocdn.com"].forEach(function (u) { var l = document.createElement("link"); l.rel = "preconnect"; l.href = u; document.head.appendChild(l); });
  }
  plays.forEach(function (a) {
    a.addEventListener("pointerenter", warm); a.addEventListener("focus", warm);
    a.addEventListener("click", function (e) {
      if (a.dataset.out || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      watch();
    });
  });
  // Watching can be left at any time: the close button or Esc.
  closeBtn.addEventListener("click", stop);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") stop(); });
  // It pauses when it is scrolled away, not while the page is still scrolling up to it.
  if ("IntersectionObserver" in window) {
    var shown = 0;
    new IntersectionObserver(function (en) {
      var now = en[en.length - 1].intersectionRatio;
      if (now <= 0.15 && now < shown) tell("pause");
      shown = now;
    }, { threshold: [0, 0.15, 0.3] }).observe(box);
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
      el.style.animation = "";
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

// ONE to EIGHT on a rotary dial, the first time the About heading is scrolled up
// the screen. The markup says EIGHT, so without this script, or with reduced
// motion, the heading is simply right. With it, the number is hidden until the
// count starts (the line reads "YEARS IN 3D."). The eight words are printed on the
// eight faces of one drum, seen through a one-line window. A hand turns it at a steady
// pace through a spring; a catch at every number holds the drum back until the spring
// has wound up enough to pull it free, and it snaps to the next one. So it never quite
// stops and never glides. The window's width follows the word in it, so the rest of the
// line is knocked along by each click. Clicking the number turns the drum once round.
(function () {
  var head = document.querySelector(".about-heading");
  var word = head && head.querySelector(".count");
  if (!word || !window.requestAnimationFrame || !("MutationObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var WORDS = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT"];
  var N = WORDS.length, FACE = 2 * Math.PI / N;
  var STEP = 95;                      // the hand's time per number, in ms
  var PULL = 17452, CATCH = 8310, DRAG = 274;  // the spring, the catch, the friction
  var STILL = 0.75;                   // how much of the strain is hidden while a number is held
  var mb = document.querySelector("#count-mblur feGaussianBlur");
  var glow = document.querySelector("#count-mblur feFuncA");
  var hb = document.querySelector("#count-hblur feGaussianBlur");
  var hglow = document.querySelector("#count-hblur feFuncA");
  var tails = [].slice.call(head.querySelectorAll(".count-tail"));
  var running = false;

  function widthOf(text) { word.textContent = text; return word.getBoundingClientRect().width; }
  // The hand: almost even, a little slower at both ends.
  function hand(u) { return u >= 1 ? 1 : 0.7 * u + 0.3 * u * u * (3 - 2 * u); }

  // Turns from one number to another. Numbers are places on the drum: 0 is ONE, 7 is
  // EIGHT, and -1 is EIGHT again, one full turn earlier.
  function roll(from, to, fromWidth, buzz) {
    running = true;
    // Measure each word at its natural width (the window may be collapsed now);
    // nothing paints in between, so this is invisible.
    var held = word.style.width;
    word.style.width = "";
    var sizes = WORDS.map(widthOf);
    word.style.width = held;
    word.textContent = "EIGHT";        // keeps the baseline; painted over by the drum
    var H = word.getBoundingClientRect().height, R = H / FACE;
    var dial = document.createElement("span"), reel = document.createElement("span");
    dial.className = "count-dial";
    reel.className = "count-reel";
    dial.setAttribute("aria-hidden", "true");
    var faces = WORDS.map(function (w) {
      var s = document.createElement("span");
      s.textContent = w;
      s.style.height = H + "px";
      reel.appendChild(s);
      return s;
    });
    dial.appendChild(reel);
    word.classList.add("is-reeling");
    word.style.opacity = "";
    word.appendChild(dial);

    var steps = to - from, T = STEP * steps, t0 = 0, last = 0, smear = 0;
    // The words after the number that share its line: they are the ones it pushes.
    var pushed = tails.filter(function (e) { return e.offsetTop === tails[0].offsetTop; });
    var wide = -1, push = 0;
    var x = 0, v = 0, clicked = 0;     // the drum: numbers turned, numbers a second
    function turn(ms, until) {
      // Fixed small steps, so it moves the same at 60 and at 120 frames a second.
      for (; ms > 0; ms -= 1) {
        var p = steps * hand((until - ms) / T);
        v += (PULL * (p - x) - DRAG * v - CATCH * Math.sin(2 * Math.PI * x)) * 0.001;
        x += v * 0.001;
      }
    }
    function sizeAt(i) { return sizes[((i % N) + N) % N]; }
    function frame(now) {
      if (!t0) { t0 = last = now; }
      // After a stall it carries on from where it was.
      if (now - last > 60) { t0 += now - last - 60; last = now - 60; }
      var t = now - t0;
      turn(Math.round(t) - Math.round(last - t0), Math.round(t));
      var dt = now - last;
      last = now;
      // Seen through the window, a held number sits almost still and the snap takes all
      // the travel. Exact at every whole number.
      var q = from + x - STILL * Math.sin(2 * Math.PI * x) / (2 * Math.PI);
      var sp = Math.abs(v * (1 - STILL * Math.cos(2 * Math.PI * x)));
      // Once it has landed, the window opens past the letters so their glow comes back.
      var open = Math.min(1, Math.max(0, (t - T - 40) / 110));
      if (open) dial.style.setProperty("--room", (0.3 * open).toFixed(3) + "em");
      faces.forEach(function (s, i) {
        var d = i - q;
        d -= N * Math.round(d / N);
        var c = Math.cos(d * FACE);
        if (c < 0.05) { s.style.visibility = "hidden"; return; }
        s.style.visibility = "visible";
        s.style.transform = "translateY(" + (R * Math.sin(d * FACE)).toFixed(2) + "px) scaleY(" + c.toFixed(4) + ")";
        // Each face darkens as it turns away from the front.
        // While a number is held it is alone in the window; the ones beside it only
        // come in with the snap.
        var lit = c * c, far = Math.abs(d);
        if (far > 0.5) lit *= t > T ? 0 : Math.min(1, Math.max((0.75 - far) / 0.25, sp / 25 - 0.4, 0));
        s.style.opacity = lit.toFixed(3);
      });
      // The window is as wide as what is passing through it. It opens early for a longer
      // word and closes late behind one, so letters are not cut off while they show.
      var i0 = Math.floor(q), f = q - i0, a = sizeAt(i0), b = sizeAt(i0 + 1);
      var w = a + (b - a) * (b > a ? 1 - Math.pow(1 - f, 1.25) : Math.pow(f, 1.8));
      var grow = Math.min(1, t / 120);
      word.style.width = (fromWidth + (w - fromWidth) * (1 - Math.pow(1 - grow, 3))).toFixed(1) + "px";
      if (word.style.marginRight) word.style.marginRight = grow >= 1 ? "" : (-gap * Math.pow(1 - grow, 3)).toFixed(1) + "px";
      // Vertical motion blur from the drum's own speed: a long streak through each snap,
      // easing as a number catches. Only EIGHT comes fully sharp.
      // It builds at once and trails off, so a number arrives out of its own streak.
      var px = Math.min(H * 0.95, sp * H / 60 * 2.4 * sp / (sp + 7));
      px = smear = Math.max(px, smear * Math.exp(-dt / 20));
      if (mb && px > 0.5) { mb.setAttribute("stdDeviation", "0 " + px.toFixed(1)); if (glow) glow.setAttribute("slope", (1 + Math.min(0.8, px / H)).toFixed(2)); reel.classList.add("is-blurred"); }
      else reel.classList.remove("is-blurred");
      // The rest of the line is knocked sideways by each snap, and streaks sideways for it.
      var ww = parseFloat(word.style.width) + (parseFloat(word.style.marginRight) || 0);
      var hx = wide < 0 || dt <= 0 ? 0 : Math.min(H * 0.6, Math.abs(ww - wide) / dt * 16.7 * 0.9);
      wide = ww;
      push = Math.max(hx, push * Math.exp(-dt / 22));
      var on = hb && push > 0.6;
      if (on) { hb.setAttribute("stdDeviation", push.toFixed(1) + " 0"); if (hglow) hglow.setAttribute("slope", (1 + Math.min(0.6, push / H)).toFixed(2)); }
      pushed.forEach(function (e) { e.classList.toggle("is-pushed", !!on); });
      // Turned by a tap on a phone that can vibrate, each number is felt too.
      if (buzz && navigator.vibrate && x >= clicked + 0.9) { clicked++; navigator.vibrate(clicked === steps ? 16 : 8); }
      if (t < T + 160) { requestAnimationFrame(frame); return; }
      // Settled on EIGHT: hand back plain text in the same place.
      dial.remove();
      pushed.forEach(function (e) { e.classList.remove("is-pushed"); });
      word.classList.remove("is-reeling");
      word.style.width = "";
      word.textContent = "EIGHT";
      running = false;
    }
    requestAnimationFrame(frame);
  }

  // The space after the number belongs to it: folded away while it is hidden, so
  // "YEARS IN 3D." starts on the margin, and opened again as the drum starts.
  var gap = 0;
  function measureGap() {
    var n = word.nextSibling;
    if (!n || n.nodeType !== 3) return;
    var r = document.createRange();
    r.setStart(n, 0); r.setEnd(n, 1);
    gap = r.getBoundingClientRect().width;
  }
  function arm() {
    var started = false;
    measureGap();                      // here, not at start-up, where it made the page lay out twice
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
      roll(0, N - 1, 0, false);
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
    // Already on screen and nobody scrolls (a jump that landed here): same check now.
    ready();
  }

  // A click turns it once round: from EIGHT, through ONE, back to EIGHT.
  word.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); word.click(); }
  });
  word.addEventListener("click", function () {
    if (running) return;
    roll(-1, N - 1, word.getBoundingClientRect().width, true);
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
  var targets = ".contact-link, .concept-tile, .split, .tile-gt002";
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

// A project row opens its project from anywhere except its words, so those can be
// selected and copied. The photograph is the real link; this covers the rest.
Array.prototype.forEach.call(document.querySelectorAll(".split"), function (row) {
  var link = row.querySelector(".tile-link");
  if (link) row.addEventListener("click", function (e) {
    if (e.target.closest("a,.split-text > *") || String(window.getSelection())) return;
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }));
  });
});

// Email links (the contact square and the "Get in touch" button) open a new
// email and copy the address, because a mailto link does nothing on a machine
// without a mail app. A short note says which happened.
(function () {
  var links = document.querySelectorAll(".contact-mailto, .contact-btn");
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
    // The edge light runs this itself, so light and edge move in the same frame.
    window.__scrub = function () { if (queued) scrub(); };
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(window.__scrub); } }, { passive: true });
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
  var SPREAD = 3;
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
    // Where along the photo's border a point E of it sits, as a border position.
    "float along(vec2 E,vec2 u,float hw,float hh){ float nT=float(uNT), nR=float(uNR);",
    "  if(abs(u.y)*hw>=abs(u.x)*hh){ float sx=clamp((E.x-uRect.x)*uDpr,0.0,nT-1.0); return u.y<0.0 ? sx : nT+nR+(nT-1.0-sx); }",
    "  float sy=clamp((E.y-uRect.y)*uDpr,0.0,nR-1.0); return u.x>0.0 ? nT+sy : 2.0*nT+nR+(nR-1.0-sy); }",
    "void main(){",
    // The light is stretched away from the photo toward the words: out to the side where
    // they stand beside it, downward on phones, where they sit under it.
    "  vec2 far=uHoriz>0.5 ? vec2(1.0,"+SPREAD.toFixed(1)+") : vec2("+SPREAD.toFixed(1)+",1.0);",
    "  vec2 p = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uRes + uOrg;",
    "  float vL=uRect.x,vT=uRect.y,vR=uRect.z,vB=uRect.w;",
    "  vec2 C=vec2((vL+vR)*0.5,(vT+vB)*0.5); float hw=max(0.5,(vR-vL)*0.5), hh=max(0.5,(vB-vT)*0.5);",
    // The border's pixels move out from the photo, spread apart and blur as they go. Along
    // the stretch they do all three at 1/SPREAD of the pace: q is this pixel with that distance shortened by as much.
    "  vec2 u=p-C, hs=vec2(hw,hh), q=sign(u)*(min(abs(u),hs)+max(abs(u)-hs,0.0)/far); float ax=abs(q.x), ay=abs(q.y);",
    "  float t=min(ax>1e-4?hw/ax:1e9, ay>1e-4?hh/ay:1e9);",
    // Colour comes from along the ray to the centre (E); strength from the true
    // distance to the photo, which rounds each corner smoothly, as real light does.
    // Measured along the ray instead, the falloff bends where the rays switch
    // edges at a corner and shows as a diagonal crease.
    "  vec2 ex=max(abs(u)-hs, 0.0); bool inside=ex.x<=0.0 && ex.y<=0.0;",
    // Behind the photo there is nothing to light, and the rays all meet at its centre:
    // a photo painted a moment late in a scroll let them show. Only a thin rim is kept,
    // so no gap opens while the edge moves.
    "  if(min(hw-ax,hh-ay)>8.0) discard;",
    "  vec2 E=C+q*t;",
    // Along the stretch the light carries SPREAD times as far as it does across it.
    "  float fall=length(ex/far);",
    "  float k=uL*0.77; float I=inside?1.0:1.0/(1.0+(fall/k)*(fall/k))*max(0.0,1.0-pow(fall/uM,2.0));",
    "  if(I<0.003) discard;",
    "  float fi=along(E,q,hw,hh);",
    // The mixing window, blended between neighbouring whole-pixel positions and
    // widths, so it moves continuously like real light: stepping it a pixel at a
    // time left a seam at every step, fanning out from the photo's centre as lines.
    "  float fw=min(float(uN-1)*0.5-1.0,(1.0+fall)*uDpr); int w=int(floor(fw)); float aw=fw-float(w);",
    "  int c0=int(floor(fi)); float ac=fi-float(c0);",
    "  vec3 col=mix(mix(box(c0,w),box(c0+1,w),ac), mix(box(c0,w+1),box(c0+1,w+1),ac), aw);",
    "  float a=I;",
    // A light path from the window to this pixel crosses the line's x somewhere
    // between their heights: if that whole span is above or below the line, no
    // path can be blocked and the test is skipped.
    // Behind the line the shadow is drawn out as far as the light is:
    // it is worked out for a point SPREAD times nearer the line, with that point's own
    // place on the border (F) and window (fs).
    "  vec2 p0=uHoriz>0.5 ? vec2(p.x, uLine.x+(p.y-uLine.x)/far.y) : vec2(uLine.x+(p.x-uLine.x)/far.x, p.y), u0=p0-C;",
    "  vec2 F=C+u0*min(abs(u0.x)>1e-4?hw/abs(u0.x):1e9, abs(u0.y)>1e-4?hh/abs(u0.y):1e9);",
    "  float fs=min(float(uN-1)*0.5-1.0,(1.0+length(max(abs(u0)-vec2(hw,hh),0.0)))*uDpr);",
    "  vec2 P=sw(p0), Q=sw(F);",
    "  float wy=fs/uDpr; bool reach=max(P.y,Q.y+wy)>=uLine.y && min(P.y,Q.y-wy)<=uLine.z;",
    "  if(!inside && reach && uLine.w>0.5 && (uBeyondRight>0.5 ? P.x>uLine.x : P.x<uLine.x)){",
    // The line hides a wedge of the border from this pixel. Where that wedge lands on
    // each of the photo's four sides is plain geometry, so the share of the window it
    // covers is exact, with no rays to sample. Rx: the photo in the same axes as P.
    "    vec4 Rx=uHoriz>0.5 ? uRect.yxwz : uRect; float lx=uLine.x, nT=float(uNT), nR=float(uNR), blocked=0.0;",
    "    float fc=along(F,u0,hw,hh), wa=fc-fs, wb=fc+fs+1.0;",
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
    // Light bounced around the room gets back in behind the line: none right at it,
    // more with distance, so the shadow stays anchored there but never ends in a hole.
    "    float past=abs(sw(p).x-uLine.x), back=0.6*past/(past+uL);",
    "    a*=1.0-clamp(blocked/(wb-wa),0.0,1.0)*(1.0-back);",
    "  }",
    "  vec3 c=min(vec3(1.0),col/255.0);",
    // About one 8-bit level of triangular noise, so the long dark gradients do not
    // break into bands of equal brightness. Too fine to see as noise.
    "  vec2 g=gl_FragCoord.xy; float n1=fract(52.9829189*fract(dot(g+17.0,vec2(0.06711056,0.00583715)))), n2=fract(52.9829189*fract(dot(g.yx+91.0,vec2(0.06711056,0.00583715))));",
    "  float dn=(n1+n2-1.0)/255.0;",
    "  a=clamp(a+dn,0.0,1.0); o=vec4(clamp(c*a+dn,0.0,1.0),a);",
    "}"].join("\n");
  // Copies a kept picture to its place on the canvas (uBox, in clip space) at a strength.
  var VS2 = "#version 300 es\nuniform vec4 uBox;out vec2 q;void main(){q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));gl_Position=vec4(mix(uBox.xy,uBox.zw,q),0.0,1.0);}";
  var FS2 = "#version 300 es\nprecision highp float;uniform sampler2D uPic;uniform float uGain;uniform float uLit;in vec2 q;out vec4 o;void main(){o=texture(uPic,q)*uGain;o.rgb*=uLit;}";
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
  // Everything that lives on the GPU. Run once now, and again if the browser drops the
  // graphics context (phones do it to tabs in the background) and later gives it back.
  var prog, prog2, U, uBox, uGain, uLit, fbo;
  function build() {
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    prog2 = gl.createProgram(); gl.attachShader(prog2, sh(gl.VERTEX_SHADER, VS2)); gl.attachShader(prog2, sh(gl.FRAGMENT_SHADER, FS2)); gl.linkProgram(prog2);
    if (!gl.getProgramParameter(prog2, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    U = {}; ["uSum","uTW","uRect","uOrg","uH","uDpr","uRes","uN","uNT","uNR","uLine","uBeyondRight","uHoriz","uL","uM"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    uBox = gl.getUniformLocation(prog2, "uBox"); uGain = gl.getUniformLocation(prog2, "uGain"); uLit = gl.getUniformLocation(prog2, "uLit"); fbo = gl.createFramebuffer();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(U.uSum, 0);
    return true;
  }
  if (!build()) { cv.remove(); return; }
  var TW = 1024;
  window.__edgeGL = true;

  // The photo's cut (top, right, bottom, left) in pixels. Halfway through a wipe the
  // browser gives it as a sum, calc(40% + 12px), so each part is added up.
  function cut(clip, w, h) {
    var m = /^inset\((.*)\)$/.exec(clip || "");
    if (!m) return [0, 0, 0, 0];
    var v = (m[1].split(" round ")[0].match(/calc\([^)]*\)|\S+/g) || []).slice(0, 4);
    while (v.length < 4) v.push(v[v.length === 1 ? 0 : v.length - 2]);
    return v.map(function (t, i) {
      var sum = 0;
      t.replace(/([+-]?)\s*(\d*\.?\d+(?:e-?\d+)?)(px|%)/g, function (_, sign, n, unit) {
        sum += (sign === "-" ? -1 : 1) * n * (unit === "%" ? (i % 2 ? w : h) / 100 : 1);
      });
      return sum;
    });
  }
  function px(v) { return parseFloat(v) || 0; }

  var st = rows.map(function (row) {
    var media = row.querySelector(".split-media"), fill = media && media.querySelector(".fill");
    var img = fill && fill.querySelector("img");
    var s = { row: row, media: media, fill: fill, img: img, text: row.querySelector(".split-text"), copy: row.querySelector(".split-copy"), tex: gl.createTexture(), pic: null, pw: 0, ph: 0, drawn: "", at: 0, res: 0, key: "", n: 0, nT: 0, nR: 0, gain: 0, open: false, rest: 0, was: -1 };
    // Its colours are read once, in an idle moment after it loads, so the wipe never waits.
    function ready() {
      (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(function () {
        cache(s, media.getBoundingClientRect(), density());
      });
    }
    if (img && img.complete && img.naturalWidth) ready();
    else if (img) img.addEventListener("load", function () { s.key = ""; wake(600); ready(); });
    return s;
  });
  var off = document.createElement("canvas"), oc = off.getContext("2d", { willReadFrequently: true });

  // Where the photo sits in its box: its displayed size (cover) and offset (object-position).
  function place(s, mb) {
    var img = s.img, pos = (getComputedStyle(img).objectPosition || "50% 50%").split(" ");
    var sc = Math.max(mb.width / img.naturalWidth, mb.height / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    return { dw: dw, dh: dh, ox: (mb.width - dw) * (px(pos[0]) / 100), oy: (mb.height - dh) * (px(pos[1] || "50%") / 100) };
  }
  // The photo's colours at its displayed size, kept in memory: each frame then only looks
  // up the border pixels, so the light keeps pace with the edge as it slides. The file is
  // unpacked and shrunk by a worker, so nothing on screen waits for it. Until a new size
  // is ready the old one stands in: colours are looked up by place, not by pixel.
  var hand = null, asked = {}, ask = 0;
  function reader(m) {
    m = m.data;
    fetch(m.url, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(createImageBitmap).then(function (pic) {
      var c = new OffscreenCanvas(m.w, m.h).getContext("2d", { willReadFrequently: true });
      c.imageSmoothingQuality = "medium";
      c.drawImage(pic, 0, 0, m.w, m.h);
      var d = c.getImageData(0, 0, m.w, m.h).data;
      postMessage({ id: m.id, d: d }, [d.buffer]);
    }).catch(function () { postMessage({ id: m.id }); });
  }
  function read(url, w, h, done) {
    if (!hand) {
      var src = URL.createObjectURL(new Blob(["onmessage=" + reader], { type: "text/javascript" }));
      hand = new Worker(src);
      hand.onmessage = function (m) { var f = asked[m.data.id]; delete asked[m.data.id]; if (f) f(m.data.d); };
      hand.onerror = function () { var all = asked; asked = {}; Object.keys(all).forEach(function (k) { all[k](); }); };
    }
    asked[++ask] = done;
    hand.postMessage({ id: ask, url: url, w: w, h: h });
  }
  function cache(s, mb, dpr) {
    var img = s.img, p = place(s, mb), bw = Math.max(1, Math.round(p.dw * dpr)), bh = Math.max(1, Math.round(p.dh * dpr));
    var key = [bw, bh, img.currentSrc].join(",");
    if (s.ckey === key) return;
    s.ckey = key;
    function keep(d) { s.buf = d; s.bw = bw; s.bh = bh; s.key = s.drawn = ""; }
    function here() {
      off.width = bw; off.height = bh;
      oc.drawImage(img, 0, 0, bw, bh);
      keep(oc.getImageData(0, 0, bw, bh).data);
    }
    if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap || location.protocol === "file:") { here(); return; }
    try {
      read(new URL(img.currentSrc || img.src, location.href).href, bw, bh, function (d) {
        if (s.ckey !== key) return;
        if (d) keep(d); else here();
        wake(300);
      });
    } catch (e) { here(); }
  }
  // Border of the visible photo as a loop of running sums (top, right, bottom
  // reversed, left reversed), doubled so a window can wrap round a corner.
  // It is read along src, the photo as it will stand, and spread over vis, what shows.
  // False while the photo's colours are still on their way.
  function sample(s, mb, vis, src, dpr) {
    cache(s, mb, dpr);
    if (!s.buf) return false;
    var p = place(s, mb), fx = s.bw / p.dw, fy = s.bh / p.dh;
    var tr = (getComputedStyle(s.img).translate || "0px").split(" "), tx = px(tr[0]), ty = px(tr[1]);
    var nT = Math.max(1, Math.round((vis[2] - vis[0]) * dpr)), nR = Math.max(1, Math.round((vis[3] - vis[1]) * dpr));
    var bx0 = (src[0] - mb.left - p.ox - tx) * fx, by0 = (src[1] - mb.top - p.oy - ty) * fy;
    var kx = (src[2] - src[0]) * fx / nT, ky = (src[3] - src[1]) * fy / nR;
    var buf = s.buf, bw = s.bw, bh = s.bh;
    function at(x, y) { x = Math.max(0, Math.min(bw - 1, Math.round(x))); y = Math.max(0, Math.min(bh - 1, Math.round(y))); return (y * bw + x) * 4; }
    var n = 2 * nT + 2 * nR, seq = new Float32Array(n * 3), k2 = 0, i;
    function put(q) { seq[k2++] = buf[q]; seq[k2++] = buf[q + 1]; seq[k2++] = buf[q + 2]; }
    for (i = 0; i < nT; i++) put(at(bx0 + i * kx, by0));
    for (i = 0; i < nR; i++) put(at(bx0 + (nT - 1) * kx, by0 + i * ky));
    for (i = nT - 1; i >= 0; i--) put(at(bx0 + i * kx, by0 + (nR - 1) * ky));
    for (i = nR - 1; i >= 0; i--) put(at(bx0, by0 + i * ky));
    var tot = 2 * n + 1, H = Math.ceil(tot / TW), data = new Float32Array(TW * H * 4), r = 0, g = 0, b = 0;
    for (i = 1; i < tot; i++) {
      var q = ((i - 1) % n) * 3; r += seq[q]; g += seq[q + 1]; b += seq[q + 2];
      data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = 1;
    }
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, H, 0, gl.RGBA, gl.FLOAT, data);
    s.n = n; s.nT = nT; s.nR = nR;
    return true;
  }

  // The photo's wipe-in moves a cut through the middle of the picture. The light stays
  // on that moving edge, but takes the colours of the edge the photo will stop at:
  // the colours in between race past and would throw streaks. Null once it has opened.
  function settling(s, w, h) {
    if (s.open || !s.fill.getAnimations) return null;
    var a = s.fill.getAnimations().filter(function (t) { return t.transitionProperty === "clip-path"; })[0];
    if (!a) return null;
    var k = a.effect.getKeyframes();
    return cut(k[k.length - 1].clipPath, w, h);
  }
  // Draws one row's light, at full strength, into the row's own picture. The picture
  // covers the photo plus the light's reach, and knows its place in the page (px, py,
  // in whole device pixels), so it stays right while the page scrolls.
  function shade(j, dpr, res, vw, pr) {
    var s = j.s, vis = j.vis, line = j.line, q = res / dpr;
    var mx = j.M * (j.horiz ? 1 : SPREAD), my = j.M * (j.horiz ? SPREAD : 1);
    var x0 = Math.max(0, Math.floor((vis[0] - mx) * dpr)), x1 = Math.min(Math.round(vw * dpr), Math.ceil((vis[2] + mx) * dpr));
    // The light stops at the lines above and below its own row.
    var y0 = Math.max(Math.round((j.rb.top - pr.top) * dpr), Math.floor((vis[1] - my - pr.top) * dpr)), y1 = Math.min(Math.round((j.rb.bottom - pr.top) * dpr), Math.ceil((vis[3] + my - pr.top) * dpr));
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
  function density() { var d = window.devicePixelRatio || 1; return coarse ? Math.min(d, 1.5) : d; }
  // Left alone, the browser may slide the photo and the words on the graphics card's own
  // clock, while the light is drawn here: on a busy page the photo ran ahead of it. So
  // their transitions are held, and moved on from here, in the frame the light is drawn.
  function ride(now) {
    var on = false;
    st.forEach(function (s) {
      [s.fill, s.img, s.copy, s.media].forEach(function (el) {
        if (!el || !el.getAnimations) return;
        el.getAnimations().forEach(function (a) {
          if (!a.transitionProperty) return;
          if (a.from0 === undefined) {
            if (a.playState !== "running") return;
            a.from0 = now - (a.currentTime || 0);
            a.pause();
          }
          var t = Math.max(0, now - a.from0);
          if (t >= a.effect.getComputedTiming().endTime) a.finish(); else { a.currentTime = t; on = true; }
        });
      });
    });
    return on;
  }
  function frame(now) {
    // On phones the photo's edge follows the scroll: settle it before measuring it.
    if (window.__scrub) window.__scrub();
    var dpr = density(), vw = window.innerWidth, vh = window.innerHeight;
    // The canvas lives in the page, not on the window, with a margin above and
    // below the screen: the browser scrolls it together with the photos, so the
    // light never trails a frame behind them; each redraw just re-centres it.
    var pad = Math.round(vh * 0.4), ch = vh + 2 * pad;
    var W = Math.round(vw * dpr), H = Math.round(ch * dpr);
    var pr = page.getBoundingClientRect();
    var dt = last ? Math.min(100, now - last) : 16; last = now;
    var moving = ride(now), jobs = [], sig = [W, H, dpr, Math.round(pr.left)];
    st.forEach(function (s) {
      if (!s.img || !s.img.complete || !s.img.naturalWidth) return;
      var rb = s.row.getBoundingClientRect(), mb = s.media.getBoundingClientRect();
      var L = Math.max(60, Math.min(320, rb.width * 0.11)), M = L * 4;
      if (rb.bottom + M < -pad || rb.top - M > vh + pad) {
        // Well away from the screen, its picture is let go.
        if (s.pic && (rb.bottom + M < -2 * vh || rb.top - M > 3 * vh)) { gl.deleteTexture(s.pic); s.pic = null; s.drawn = ""; }
        return;
      }
      var fb = s.fill.getBoundingClientRect(), ins = cut(getComputedStyle(s.fill).clipPath, fb.width, fb.height);
      function seen(c) { return [Math.max(fb.left + c[3], mb.left), Math.max(fb.top + c[0], mb.top), Math.min(fb.right - c[1], mb.right), Math.min(fb.bottom - c[2], mb.bottom)]; }
      var vis = seen(ins), side = ins[1] + ins[3];
      if (vis[2] - vis[0] < 2 || vis[3] - vis[1] < 2) { s.gain = 0; return; }
      var fin = settling(s, fb.width, fb.height), src = fin ? seen(fin) : vis;
      if (!fin) s.open = true;
      // The light leaves the photo at the photo's own colour and brightness. It only builds
      // up over the first quarter of the wipe, while there is hardly any photo to see.
      var wide = Math.min(1, (vis[2] - vis[0]) / Math.max(1, (src[2] - src[0]) * 0.25));
      // A photo turned down (another row is lit, or it waits dimmed) sheds light that
      // much darker. Darker, not thinner: thinned, the brown page would tint it.
      var ms = getComputedStyle(s.media), lit = /brightness\(([\d.]+)\)/.exec(ms.filter);
      s.gain = wide * (parseFloat(ms.opacity) || 0);
      s.lit = lit ? Math.min(1, parseFloat(lit[1])) : 1;
      if (side !== s.was) { s.was = side; moving = true; }
      if (s.gain < 0.004) return;
      // Re-sample the border only when what shows of the photo changes.
      var tr = getComputedStyle(s.img).translate || "";
      var key = [vis[0] - mb.left, vis[1] - mb.top, vis[2] - vis[0], vis[3] - vis[1], mb.width, mb.height, src[0] - vis[0], src[2] - vis[2], dpr].map(function (v) { return Math.round(v * 2); }).join(",") + tr;
      if (key !== s.key) {
        if (!sample(s, mb, vis, src, dpr)) return;     // it wakes the light when they arrive
        s.key = key;
      }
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
          // While the words are still being uncovered, only the part of the line that
          // shows throws a shadow.
          var ks = getComputedStyle(s.copy);
          if (ks.opacity === "0") line = [0, 0, 0, 0];
          else if (ks.clipPath !== "none") {
            var kb = s.copy.getBoundingClientRect(), kc = cut(ks.clipPath, kb.width, kb.height), k0 = kb.left + kc[3], k1 = kb.right - kc[1];
            if (horiz) { line[1] = Math.max(line[1], k0); line[2] = Math.min(line[2], k1); if (line[2] - line[1] < 1) line = [0, 0, 0, 0]; }
            else if (line[0] < k0 || line[0] > k1) line = [0, 0, 0, 0];
          }
        }
      }
      var j = { s: s, vis: vis, line: line, beyond: beyond, horiz: horiz, L: L, M: M, rb: rb };
      jobs.push(j);
      var la = horiz ? pr.top : pr.left, lb = horiz ? pr.left : pr.top;
      // Everything the picture depends on, in page coordinates. Strength and scroll
      // are not in it: those only change how the picture is copied.
      var shape = [key, vw, [vis[0] - pr.left, vis[1] - pr.top, rb.top - pr.top, rb.height, line[0] - la, line[1] - lb, line[2] - lb].map(function (v) { return Math.round(v * 2); }).join(",")].join("|");
      if (shape !== s.drawn) {
        // Moving: half resolution. A first drawing, or one after a pause, is sharp.
        j.res = s.pic && now - s.at < 120 ? dpr * 0.5 : dpr;
        s.drawn = shape; s.at = now;
      } else if (s.res < dpr) {
        if (now - s.at > 90) j.res = dpr; else moving = true;
      }
      if (j.res) s.ver = (s.ver || 0) + 1;
      sig.push(s.ver, s.gain.toFixed(3), s.lit.toFixed(3));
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
        gl.uniform1f(uGain, s.gain); gl.uniform1f(uLit, s.lit);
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
  // Without preventDefault the browser never gives a dropped context back.
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); });
  cv.addEventListener("webglcontextrestored", function () {
    if (!build()) return;
    st.forEach(function (s) { s.tex = gl.createTexture(); s.pic = null; s.key = s.drawn = ""; s.res = 0; });
    drawnSig = "";
    wake(1200);
  });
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
    var size = Math.max(13.5, Math.floor(base * k * 10) / 10);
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
