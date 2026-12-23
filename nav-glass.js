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
  // The three generated pictures, drawn once and kept here as they are: making them on
  // every visit held the page up as it opened. Each is 8px wide and carries its profile
  // in alpha. MAP is the bevel; the two masks are solid at the bar's edges and fade to
  // nothing between a and b of the steps below, so a change to cfg needs new ones.
  var MAP = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAEACAYAAACOKzdSAAABN0lEQVR4AeyZS47DMAxDNXP/A3fTz1O7ZmlAhuDGBmhkIUakGNcB0v+IeH5bSbhBkKuJgAWN9PBHWa45BBQ0hiT07VTmdLBP0xKwopEmbYcH98u1SgdpMM3PMdkgUX8WDSathCU0jGk9WEKDybqE7WAJ9RxWkLAeDiGeQ8fgNYJq2NXXCMpOwftTY86O0v2prCKBFY2fMalHoDI0BTyNOR10fyopwUUjCfVdrftTSQkuGkOEFUyu4EHHSGUoSXgaG3XQIVA5ORACODkQArhODvVDrN6BQDUy6rpEQ4cjETH0sDYJapMx9S+Xypz9sEKS1oMlEIdGU1DWpCX8xMeBBpN1iU06NIx5JD7fJzfJwY7ZQLhzlMuVh/kmHuyYK7xQhkxKo/k0ZZFt8P5rgKvGUIcGCe0wIl4AAAD//3gw6e4AAAAGSURBVAMAsSNqVNqzrOgAAAAASUVORK5CYII=";
  var MASKS = ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAEACAYAAACOKzdSAAAA3UlEQVR4AeyWwQ6DMAxDs03w/98LmjYHX/GWA0KBWmpywVDz4iKeEfH5VSnAdb0sIBtzMAcSYO+ShzfsyEqTCwSyUrBCIOsYgdwfWy/HbCHfAFuspS1sMgwqYgtSKTCbMuO1V/kEJ6qYqEuQHGSa/l2MyMOLQ62XBWRjDuZAAuzOQy8OdCO6h0Uw5mAOJMDuPJgDCbA7D704PGBHVg5rgkBWCmYIZKVA3o0bp5ME0iA8zAN5+DuLDqAuYdKgonZ4DaoI6h6xf+GLKiu/tLiulwVkYw79ONDRTh9kWF8AAAD//2NmivcAAAAGSURBVAMAVVSaCKRx+DAAAAAASUVORK5CYII=",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAEACAYAAACOKzdSAAAA4ElEQVR4AeyT0QrCMBRDi75s//+xG4hgboNviy30ReWANyKmWXua3Vprj09ThkOGOGU4ZYhThrhaC48yxNUynGUYJgwN648gofXLAnWb6+R6YdZRP/UGxak3S//nDwazgQMcTMBKH+BgAlb6AAcTsNIHOJiAlT7AwQSs39IH7yYomzQYOMDBBKz0AQ4mYKUPcDABK32AgwlY6QMcTMBKH36Mw137jVO3uckQpwy7DHGmDDFeyRsJrfOZ4hDvQST3SuhR+nH5XYb/SYgnqWNenv/NpQxxtUyd5NCw/oi1hBcAAAD//9ctIIMAAAAGSURBVAMAq2D52V6uDs4AAAAASUVORK5CYII="];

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
  var pictures = [{ el: dispImg, uri: MAP }].concat(MASKS.map(function (u, i) { return { el: document.getElementById("glassEdgeMask" + i), uri: u }; }));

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
