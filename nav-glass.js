(function () {
  var MAP = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAEACAYAAACOKzdSAAABN0lEQVR4AeyZS47DMAxDNXP/A3fTz1O7ZmlAhuDGBmhkIUakGNcB0v+IeH5bSbhBkKuJgAWN9PBHWa45BBQ0hiT07VTmdLBP0xKwopEmbYcH98u1SgdpMM3PMdkgUX8WDSathCU0jGk9WEKDybqE7WAJ9RxWkLAeDiGeQ8fgNYJq2NXXCMpOwftTY86O0v2prCKBFY2fMalHoDI0BTyNOR10fyopwUUjCfVdrftTSQkuGkOEFUyu4EHHSGUoSXgaG3XQIVA5ORACODkQArhODvVDrN6BQDUy6rpEQ4cjETH0sDYJapMx9S+Xypz9sEKS1oMlEIdGU1DWpCX8xMeBBpN1iU06NIx5JD7fJzfJwY7ZQLhzlMuVh/kmHuyYK7xQhkxKo/k0ZZFt8P5rgKvGUIcGCe0wIl4AAAD//3gw6e4AAAAGSURBVAMAsSNqVNqzrOgAAAAASUVORK5CYII=";
  var MASKS = ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAEACAYAAACOKzdSAAAA3UlEQVR4AeyWwQ6DMAxDs03w/98LmjYHX/GWA0KBWmpywVDz4iKeEfH5VSnAdb0sIBtzMAcSYO+ShzfsyEqTCwSyUrBCIOsYgdwfWy/HbCHfAFuspS1sMgwqYgtSKTCbMuO1V/kEJ6qYqEuQHGSa/l2MyMOLQ62XBWRjDuZAAuzOQy8OdCO6h0Uw5mAOJMDuPJgDCbA7D704PGBHVg5rgkBWCmYIZKVA3o0bp5ME0iA8zAN5+DuLDqAuYdKgonZ4DaoI6h6xf+GLKiu/tLiulwVkYw79ONDRTh9kWF8AAAD//2NmivcAAAAGSURBVAMAVVSaCKRx+DAAAAAASUVORK5CYII=",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAEACAYAAACOKzdSAAAA4ElEQVR4AeyT0QrCMBRDi75s//+xG4hgboNviy30ReWANyKmWXua3Vprj09ThkOGOGU4ZYhThrhaC48yxNUynGUYJgwN648gofXLAnWb6+R6YdZRP/UGxak3S//nDwazgQMcTMBKH+BgAlb6AAcTsNIHOJiAlT7AwQSs39IH7yYomzQYOMDBBKz0AQ4mYKUPcDABK32AgwlY6QMcTMBKH36Mw137jVO3uckQpwy7DHGmDDFeyRsJrfOZ4hDvQST3SuhR+nH5XYb/SYgnqWNenv/NpQxxtUyd5NCw/oi1hBcAAAD//9ctIIMAAAAGSURBVAMAq2D52V6uDs4AAAAASUVORK5CYII="];
  var cfg = {
    dispScaleAt64: 90,
    baseBlur: 2,
    edgeMax: 6,
    edgeRegion: 41,
    falloff: 3
  };
  function depthOf(r) { return 1 - Math.pow(r / cfg.edgeMax, 1 / cfg.falloff); }
  var steps = [], outer = 0.75;
  [2.2, cfg.edgeMax].forEach(function (r) {
    var d = depthOf(r);
    steps.push({ r: r, a: d * cfg.edgeRegion / 100, b: outer * cfg.edgeRegion / 100 });
    outer = d;
  });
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
  var pictures = [{ el: dispImg, uri: MAP }].concat(MASKS.map(function (u, i) { return { el: document.getElementById("glassEdgeMask" + i), uri: u }; }));
  function layout() {
    var h = nav.getBoundingClientRect().height;
    var w = window.innerWidth;
    if (!h) return;
    var k = window.devicePixelRatio || 1;
    pictures.forEach(function (p) {
      p.el.setAttribute("x", "0");
      p.el.setAttribute("y", "0");
      p.el.setAttribute("width", (w * k).toFixed(1));
      p.el.setAttribute("height", (h * k).toFixed(1));
    });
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
  (function watchRatio() {
    if (!window.matchMedia) return;
    var mq = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
    var on = function () { layout(); watchRatio(); };
    if (mq.addEventListener) mq.addEventListener("change", on, { once: true });
  })();
  layout();
})();
