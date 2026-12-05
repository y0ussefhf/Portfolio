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
  g.style.backgroundImage = "url(" + cv.toDataURL("image/png") + ")";
  g.style.backgroundSize = S + "px " + S + "px";
  // Photos and film stay clean: the grain layer is masked with a hole wherever a
  // photograph or video is visible (its box, minus any clip-path inset that hides
  // part of it). Recomputed on each grain frame and as the page scrolls.
  var MEDIA = ".hero-film .fill, .tile-gt002 .fill, .split-media .fill, .split-media > .tile-img, .concept-tile, .film, .inversion-tile";
  var BOX = ".hero-film, .tile-gt002, .split-media, .concept-tile, .film, .inversion-tile";
  var holes = [];
  function insets(el) {
    var c = getComputedStyle(el).clipPath || "";
    var m = /^inset\(([^)]*)\)/.exec(c);
    if (!m) return [0, 0, 0, 0];
    var v = m[1].split(/\s+/).map(function (s) { return parseFloat(s) || 0; });
    while (v.length < 4) v.push(v[v.length === 1 ? 0 : v.length - 2]);
    return v;
  }
  function mask() {
    var vh = window.innerHeight, vw = window.innerWidth;
    holes = [];
    Array.prototype.forEach.call(document.querySelectorAll(MEDIA), function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh || r.width < 2) return;
      var i = insets(el), L = r.left + i[3], T = r.top + i[0], R = r.right - i[1], B = r.bottom - i[2];
      var box = el.parentElement && el.parentElement.closest(BOX);
      if (box) { var b = box.getBoundingClientRect(); L = Math.max(L, b.left); T = Math.max(T, b.top); R = Math.min(R, b.right); B = Math.min(B, b.bottom); }
      L = Math.max(L, 0); T = Math.max(T, 0); R = Math.min(R, vw); B = Math.min(B, vh);
      if (R - L > 1 && B - T > 1) holes.push([L, T, R, B]);
    });
    var gb = g.getBoundingClientRect(), W = Math.round(gb.width), H = Math.round(gb.height);
    var d = "M0 0H" + W + "V" + H + "H0Z";
    holes.forEach(function (h) {
      var x = (h[0] - gb.left).toFixed(1), y = (h[1] - gb.top).toFixed(1);
      d += "M" + x + " " + y + "h" + (h[2] - h[0]).toFixed(1) + "v" + (h[3] - h[1]).toFixed(1) + "h" + (h[0] - h[2]).toFixed(1) + "z";
    });
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + W + "' height='" + H + "'><path fill-rule='evenodd' d='" + d + "'/></svg>";
    var url = "url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\")";
    g.style.webkitMaskImage = g.style.maskImage = url;
  }
  g.style.webkitMaskSize = g.style.maskSize = "100% 100%";
  g.style.webkitMaskRepeat = g.style.maskRepeat = "no-repeat";
  var queued = false;
  function soon() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; mask(); }); } }
  window.addEventListener("scroll", soon, { passive: true });
  window.addEventListener("resize", soon);
  window.addEventListener("load", soon);
  soon();

  if (calm || !window.requestAnimationFrame) return;

  g.classList.add("is-live");
  var base = parseFloat(getComputedStyle(g).opacity) || 0.12;

  // Dust: a few loose specks and fibres, each shown for a frame or two.
  var dust = document.createElement("div");
  dust.className = "film-dust";
  dust.setAttribute("aria-hidden", "true");
  g.parentNode.insertBefore(dust, g.nextSibling);
  var nextDust = performance.now() + 2500;
  function speck() {
    var px = Math.random() * window.innerWidth, py = Math.random() * window.innerHeight;
    for (var k = 0; k < holes.length; k++) { var h = holes[k]; if (px > h[0] && px < h[2] && py > h[1] && py < h[3]) return; }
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
      g.style.transform = "translate3d(" + (Math.random() * S | 0) + "px," + (Math.random() * S | 0) + "px,0)";
      g.style.opacity = (base * (0.88 + Math.random() * 0.24)).toFixed(3);
      mask();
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
