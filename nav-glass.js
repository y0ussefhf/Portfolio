// Glass nav strip. Shared by index.html and the case study.
//
// Ported from the supplied reference implementation (glass-navbar-brief.md, kept
// local alongside PRODUCT.md). The displacement profile was measured frame by
// frame from a 3D render (rounded edge, IOR 1.1), so the bevel widths and the
// top/bottom asymmetry are data, not hand-approximation.
//
// Three stages, in two elements, each with one backdrop-filter:
//   1 displacement  feImage + feDisplacementMap       } #navGlassDisp
//   2 base blur     isotropic, even across the bar    }
//   3 edge blur     horizontal only, growing toward both edges  (#navGlassBase)
// then a flat tint, then the nav content, which stays sharp.
// These used to be ten stacked elements. Every backdrop-filter makes the browser stop,
// copy the page behind the bar and start again, on every frame, and the bar was most of
// the cost of drawing the page. Nor can it all be one chain: a step that uses the
// result before it twice doubles the work below it, so eight such steps cost 256 times.
// Here each blur reads the untouched picture, so the work only adds up.
//
// Four things below look like mistakes and are not:
//   - Y reads the BLUE channel, not green. The source normal map uses a swapped
//     axis order (R=X, G=Z, B=Y), so its flat area is (128,255,128). Reading G
//     would apply a constant full-scale shift, because G is 255 throughout.
//   - The map carries the bevel profile in its ALPHA channel, and a colour
//     matrix inside the filter turns that into the channels the displacement
//     reads: B = the profile, R = a constant 0.5 (zero sideways shift). Colours
//     going into a filter are converted to the monitor's colour space on a
//     wide-gamut screen, so a "neutral" 128 arrived as about 0.40 and slid
//     everything left (and the centre up). Alpha and matrix constants are never
//     converted. Any sideways movement in the finished bar is a bug.
//   - color-interpolation-filters="sRGB" is repeated on every primitive. On the
//     parent alone is not enough: feImage still decodes to linearRGB, and that
//     gamma shift turns the smooth bevel into a hard step.
//   - The filter region is objectBoundingBox (percentages only) while feImage's
//     subregion is userSpaceOnUse (pixels). The attributes look identical.
//
// A comment in index.html used to claim feImage silently no-ops inside
// backdrop-filter in Chrome, and a whole synthesised-ramp effect was built around
// that. It is wrong. What fails is an SVG data URI; a raster PNG built on a canvas
// loads fine. Verified by A/B-ing the displacement stage against stripe content.
//
// The defs are injected from here rather than written into each page, so there is
// one copy of them. The .nav-glass markup itself stays in the HTML, because the
// tint is what keeps nav text legible over bright imagery and it must survive this
// script failing to load.

(function () {
  var DISP_MAP = [255,247,239,231,223,223,224,225,226,226,227,227,228,228,227,226,226,225,223,222,220,219,217,215,214,212,210,209,207,206,204,202,201,199,197,195,194,192,190,188,186,185,183,181,180,178,177,176,174,173,172,170,169,168,167,166,165,164,163,162,161,160,159,158,157,156,155,154,153,152,150,149,148,147,146,145,144,143,142,141,141,140,139,139,138,137,137,136,136,135,134,134,133,133,133,132,132,131,131,131,131,130,130,130,130,130,129,129,129,129,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,128,127,127,126,126,126,125,125,124,124,123,122,122,121,120,120,119,118,118,117,116,116,115,114,114,113,112,111,111,110,109,109,108,107,107,106,105,104,104,103,102,101,100,100,99,98,97,96,95,93,92,91,90,89,87,86,85,83,82,80,79,77,76,74,73,71,69,68,66,64,63,61,59,58,56,54,53,51,50,48,46,45,43,41,39,37,35,33,30,28,26,24,21,19,17,15,13,12,10,9,8,6,5,4,4,3,2,2,1,1];

  var cfg = {
    dispScaleAt64: 90,   // measured at a 64px bar; scaled to the real height below
    baseBlur: 2,
    edgeMax: 6,
    edgeRegion: 41,      // percent of bar height, in from each edge
    falloff: 3
  };

  // CSS has no variable-radius blur. The target radius grows from nothing at edgeRegion
  // to edgeMax at the very edge, as the cube of the depth. Two fixed blurs stand for
  // it: each is mixed in, over the one before, between the depths where the target
  // passes their radii. Under the tint it matches the eight-step version it replaced.
  function depthOf(r) { return 1 - Math.pow(r / cfg.edgeMax, 1 / cfg.falloff); }  // 0 at the outer edge
  var steps = [], outer = 0.75;
  [2.2, cfg.edgeMax].forEach(function (r) {
    var d = depthOf(r);
    steps.push({ r: r, a: d * cfg.edgeRegion / 100, b: outer * cfg.edgeRegion / 100 });
    outer = d;
  });

  // Filter defs live here so the two pages cannot drift apart. Injected rather
  // than authored per page; SVG filter references have to resolve inside the
  // same document, so an external file is not an option.
  function injectDefs() {
    if (document.getElementById("glassDefs")) return;
    var S = ' color-interpolation-filters="sRGB"', edges = "", before = "SourceGraphic";
    steps.forEach(function (st, i) {
      edges +=
        '<feGaussianBlur id="glassEdgeBlur' + i + '" in="SourceGraphic" stdDeviation="0 0" result="b' + i + '"' + S + '/>' +
        '<feImage id="glassEdgeMask' + i + '" result="m' + i + '" preserveAspectRatio="none"' + S + '/>' +
        '<feComposite in="b' + i + '" in2="m' + i + '" operator="in" result="c' + i + '"' + S + '/>' +
        '<feComposite in="c' + i + '" in2="' + before + '" operator="over" result="g' + i + '"' + S + '/>';
      before = "g" + i;
    });
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("id", "glassDefs");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    svg.innerHTML =
      '<filter id="glassDisp" x="0" y="0" width="100%" height="100%" ' +
        'filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" ' +
        'color-interpolation-filters="sRGB">' +
        '<feImage id="glassDispImg" result="dispSrc" preserveAspectRatio="none" ' +
          'color-interpolation-filters="sRGB"/>' +
        '<feColorMatrix in="dispSrc" type="matrix" result="dispMap" color-interpolation-filters="sRGB" ' +
          'values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1 0  0 0 0 0 1"/>' +
        '<feDisplacementMap id="glassDispMap" in="SourceGraphic" in2="dispMap" scale="0" ' +
          'xChannelSelector="R" yChannelSelector="B" result="d" color-interpolation-filters="sRGB"/>' +
        '<feGaussianBlur id="glassBaseBlur" in="d" stdDeviation="2 2" ' +
          'color-interpolation-filters="sRGB"/>' +
      '</filter>' +
      '<filter id="glassEdge" x="0" y="0" width="100%" height="100%" ' +
        'filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse"' + S + '>' + edges + '</filter>';
    document.body.appendChild(svg);
  }
  var nav = document.querySelector(".nav");
  var glass = nav && nav.querySelector(".nav-glass");
  if (!glass) return;

  // Engines that cannot take an SVG filter inside backdrop-filter stay on the CSS
  // frosted bar. Current Firefox (checked on 161, Dec 2026) can, and renders this
  // the same as Chrome. Older Firefox could not, and failed silently (a uniform
  // diagonal shove that looks like a working effect), so the gate stays.
  var canSvgBackdrop = !!(window.CSS && CSS.supports &&
    (CSS.supports("backdrop-filter", 'url("#glassDisp")') ||
     CSS.supports("-webkit-backdrop-filter", 'url("#glassDisp")')));
  if (!canSvgBackdrop) return;

  injectDefs();

  var stageDisp = document.getElementById("navGlassDisp");
  var stageBase = document.getElementById("navGlassBase");
  var dispImg = document.getElementById("glassDispImg");
  var dispMapEl = document.getElementById("glassDispMap");
  var baseBlurEl = document.getElementById("glassBaseBlur");
  if (!stageDisp || !stageBase || !dispImg) return;

  // The map has to be a raster PNG. An SVG data URI does not load in feImage
  // inside backdrop-filter. The profile goes in alpha, which no colour management
  // touches; the filter's colour matrix moves it into B and sets R to 0.5.
  function columnURI(h, at) {         // an 8px-wide picture whose alpha runs down as at(y)
    var w = 8, cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var ctx = cv.getContext("2d"), img = ctx.createImageData(w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) img.data[(y * w + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(at(y))));
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL("image/png");
  }

  // Both depend only on the profile, so they are built once. Each mask is solid at the
  // two edges of the bar and fades to nothing between a and b.
  var mapURI = columnURI(DISP_MAP.length, function (y) { return Math.max(1, DISP_MAP[y]); });
  var maskURIs = steps.map(function (st) {
    return columnURI(256, function (y) {
      var d = Math.min(y + 0.5, 255.5 - y) / 256;
      return 255 * (d <= st.a ? 1 : d >= st.b ? 0 : (st.b - d) / (st.b - st.a));
    });
  });
  var pictures = [{ el: dispImg, uri: mapURI }].concat(maskURIs.map(function (u, i) { return { el: document.getElementById("glassEdgeMask" + i), uri: u }; }));

  function layout() {
    // The reference assumes a fixed 64px bar. This nav is 60px, and wraps to two
    // rows near 100px below 480px, so the height is measured rather than assumed
    // and the displacement scales with it -- the bevel is a proportion of the bar
    // (41 percent each side), so a taller bar refracts proportionally harder.
    var h = nav.getBoundingClientRect().height;
    var w = window.innerWidth;
    if (!h) return;
    // Chrome runs a backdrop-filter's SVG filter in device pixels, not CSS pixels.
    // On a high-density screen (Windows scaling, phones) a map sized in CSS pixels
    // covered only part of the bar, and the uncovered part read as "shift fully
    // left and up", so everything seen through the glass slid sideways. Every
    // length handed to the filter is multiplied by the pixel ratio.
    var k = window.devicePixelRatio || 1;

    pictures.forEach(function (p) {
      p.el.setAttribute("x", "0");
      p.el.setAttribute("y", "0");
      p.el.setAttribute("width", (w * k).toFixed(1));
      p.el.setAttribute("height", (h * k).toFixed(1));
    });
    // The filter's own area is counted in CSS pixels of the bar while everything inside
    // it runs in device pixels, so it has to be k times the bar to cover all of it.
    ["glassDisp", "glassEdge"].forEach(function (id) {
      var f = document.getElementById(id);
      f.setAttribute("width", Math.ceil(k * 100) + "%"); f.setAttribute("height", Math.ceil(k * 100) + "%");
    });
    dispMapEl.setAttribute("scale", (cfg.dispScaleAt64 * h / 64 * k).toFixed(2));
    baseBlurEl.setAttribute("stdDeviation", (cfg.baseBlur * k).toFixed(2) + " " + (cfg.baseBlur * k).toFixed(2));
    steps.forEach(function (st, i) {
      document.getElementById("glassEdgeBlur" + i).setAttribute("stdDeviation", (st.r * k).toFixed(2) + " 0");
    });
  }

  // The filter goes on only once every generated picture has decoded; until then the
  // plain CSS frosted bar stands, which is the fallback the brief asks for.
  var left = pictures.length;
  pictures.forEach(function (p) {
    var probe = new Image();
    probe.onload = function () {
      p.el.setAttribute("href", p.uri);
      p.el.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", p.uri);
      if (--left) return;
      layout();
      stageDisp.style.backdropFilter = stageDisp.style.webkitBackdropFilter = "url(#glassDisp)";
      stageBase.style.backdropFilter = stageBase.style.webkitBackdropFilter = "url(#glassEdge)";
    };
    probe.src = p.uri;
  });

  window.addEventListener("resize", layout);
  // Moving the window to another screen, or zooming, changes the pixel ratio.
  (function watchRatio() {
    if (!window.matchMedia) return;
    var mq = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
    var on = function () { layout(); watchRatio(); };
    if (mq.addEventListener) mq.addEventListener("change", on, { once: true });
  })();
  layout();
})();
