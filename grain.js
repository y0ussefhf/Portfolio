// Film grain, built to read like a 35mm scan rather than digital noise.
//  - The grain is drawn once on a canvas: fine grains plus softer clumps, with a
//    faint per-channel difference like dye clouds. On the overlay blend it shows
//    most in the midtones and leaves deep blacks alone, as film does.
//  - It moves at 24 frames a second, film's own rate: each frame the sheet jumps
//    to a random spot and its density flickers slightly. Faster than this reads as
//    video static and smooths itself out to the eye.
//  - Now and then a speck of dust or a fibre sits on a single frame.
// Movement is transform and opacity only. Reduced motion keeps a still sheet.
(function () {
  var g = document.querySelector(".grain");
  if (!g || !document.createElement("canvas").getContext) return;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var S = 256, N = Math.round(S * dpr);

  // A normal-ish random number (sum of uniforms), centred on 0.
  function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73; }
  // A small field of random values, read back smoothly at any size (for the clumps).
  function field(n) {
    var f = new Float32Array(n * n);
    for (var i = 0; i < f.length; i++) f[i] = gauss();
    return function (x, y) {
      x = x * n / N; y = y * n / N;
      var x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
      var a = f[(y0 % n) * n + (x0 % n)], b = f[(y0 % n) * n + ((x0 + 1) % n)];
      var c = f[((y0 + 1) % n) * n + (x0 % n)], d = f[((y0 + 1) % n) * n + ((x0 + 1) % n)];
      return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
    };
  }
  var cv = document.createElement("canvas");
  cv.width = cv.height = N;
  var ctx = cv.getContext("2d"), img = ctx.createImageData(N, N), d = img.data;
  var clump = field(Math.round(N / 2.6)), dyeR = field(Math.round(N / 4)), dyeB = field(Math.round(N / 4));
  for (var y = 0; y < N; y++) {
    for (var x = 0; x < N; x++) {
      var v = 0.9 * gauss() + 0.3 * clump(x, y);
      var base = 128 + v * 46;
      var o = (y * N + x) * 4;
      d[o] = base + dyeR(x, y) * 7;
      d[o + 1] = base;
      d[o + 2] = base + dyeB(x, y) * 7;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  var tile = "url(" + cv.toDataURL("image/png") + ")";
  g.style.backgroundImage = tile;
  g.style.backgroundSize = S + "px " + S + "px";
  // The nav sits above the photographs, so above this layer too: it carries its own
  // copy of the grain, lined up with the page's and moved with it each frame, so the
  // grain runs across the bar with no seam at its edge. The copy is a background of
  // the bar's tint, blended into the tint colour with background-blend-mode. It must
  // not be a mix-blend-mode layer: any blending child isolates the nav, and the glass
  // stages then see an empty backdrop, so the refraction vanishes.
  var tint = document.querySelector(".nav .nav-glass__tint"), offX = 0, offY = 0;
  if (tint) {
    var cv2 = document.createElement("canvas");
    cv2.width = cv2.height = N;
    var c2 = cv2.getContext("2d");
    c2.globalAlpha = parseFloat(getComputedStyle(g).opacity) || 0.11;
    c2.drawImage(cv, 0, 0);
    tint.style.backgroundImage = "url(" + cv2.toDataURL("image/png") + ")";
    tint.style.backgroundSize = S + "px " + S + "px";
    tint.style.backgroundBlendMode = "overlay";
  }
  function lineUp() {
    if (!tint) return;
    var t = g.style.transform;
    g.style.transform = "none";
    var gb = g.getBoundingClientRect(), nb = tint.getBoundingClientRect();
    g.style.transform = t;
    offX = gb.left - nb.left; offY = gb.top - nb.top;
    tint.style.backgroundPosition = offX + "px " + offY + "px";
  }
  // Photos and film stay clean by layering (style.css): they sit above this layer.
  // Dust still avoids them, so their boxes are looked up when a speck is placed.
  var MEDIA = ".hero-film, .tile-gt002, .split-media, .concept-tile, .film, .inversion-tile";
  function overMedia(x, y) {
    var els = document.querySelectorAll(MEDIA);
    for (var k = 0; k < els.length; k++) {
      var r = els[k].getBoundingClientRect();
      if (x > r.left && x < r.right && y > r.top && y < r.bottom) return true;
    }
    return false;
  }

  if (calm || !window.requestAnimationFrame) { lineUp(); return; }

  g.classList.add("is-live");
  lineUp();
  window.addEventListener("resize", lineUp);
  var base = parseFloat(getComputedStyle(g).opacity) || 0.12;

  // Dust: a few loose specks and fibres, each shown for a frame or two.
  var dust = document.createElement("div");
  dust.className = "film-dust";
  dust.setAttribute("aria-hidden", "true");
  g.parentNode.insertBefore(dust, g.nextSibling);
  var nextDust = performance.now() + 2500;
  function speck() {
    var px = Math.random() * window.innerWidth, py = Math.random() * window.innerHeight;
    if (overMedia(px, py)) return;
    var s = document.createElement("span"), fibre = Math.random() < 0.3;
    var w = fibre ? 18 + Math.random() * 40 : 2 + Math.random() * 4;
    var h = fibre ? 1 + Math.random() : w * (0.6 + Math.random() * 0.6);
    s.style.cssText = "left:" + px + "px;top:" + py + "px;width:" + w + "px;height:" + h +
      "px;border-radius:" + (fibre ? "1px" : "50%") + ";rotate:" + (Math.random() * 180) + "deg;background:" +
      (Math.random() < 0.6 ? "rgba(20,12,6,0.55)" : "rgba(255,240,220,0.35)");
    dust.appendChild(s);
    setTimeout(function () { s.remove(); }, Math.random() < 0.5 ? 42 : 84);
  }

  var last = 0, step = 1000 / 24;
  function frame(t) {
    if (t - last >= step) {
      last = t;
      var tx = Math.random() * S | 0, ty = Math.random() * S | 0;
      g.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
      g.style.opacity = (base * (0.88 + Math.random() * 0.24)).toFixed(3);
      if (tint) tint.style.backgroundPosition = (offX + tx) + "px " + (offY + ty) + "px";
      if (t > nextDust) {
        speck();
        if (Math.random() < 0.35) speck();
        nextDust = t + 1500 + Math.random() * 3500;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
