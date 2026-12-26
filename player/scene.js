/* scene.js: the courtyard, the doko and the icons, as plain functions that return SVG.
   Characters are in content/cast, things to count in content/things, colours in content/theme.json.
   Rules: cut-paper shapes, no outlines. Each object is a base, one shadow and one highlight.
   Light comes from the upper left. Pink (#D42E6B) is never used here except on the pull-ring,
   because pink only ever means "touch me". */
(function () {
  'use strict';
  var C = window.THEME;
  var f = function (n) { return Math.round(n * 10) / 10; };
  function svg(w, h, inner, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  /* ------------------------------------------------------------------ doko
     A real open cane weave on a cone: two slanting families and one of rings,
     each passing over one neighbour and under the other. `s` is how we see it:
     +0.17 looks down on it (standing on the ground), -0.2 looks up into its mouth. */
  var D = { w: 260, h: 214, cx: 130, H: 156, y0: 26, N: 11, K: 74 * Math.PI / 180 };
  function rad(v) { return 43 + 75 * Math.pow(v, 0.72); }
  function pt(th, v, s) {
    var r = rad(v);
    return [D.cx + r * Math.sin(th), D.y0 + v * D.H + r * s * Math.cos(th)];
  }
  function ribbon(pts, w) {
    var a = [], b = [], n = pts.length;
    if (n < 2) return '';
    for (var i = 0; i < n; i++) {
      var p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      var dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      var hw = w * (p[2] === undefined ? 1 : p[2]) / 2;
      a.push(f(p[0] - dy / l * hw) + ' ' + f(p[1] + dx / l * hw));
      b.unshift(f(p[0] + dy / l * hw) + ' ' + f(p[1] - dx / l * hw));
    }
    return 'M' + a.concat(b).join('L') + 'Z';
  }
  function strand(th0, dir, s, back, v0, v1) {
    var runs = '', cur = [], steps = 16, lo = v0 === undefined ? 0 : v0, hi = v1 === undefined ? 1 : v1;
    if (v0 !== undefined) steps = 3;
    for (var i = 0; i <= steps; i++) {
      var v = lo + (hi - lo) * i / steps, th = th0 + dir * D.K * v, c = Math.cos(th);
      if (back ? c < 0.02 : c > -0.02) {
        var p = pt(th, v, s); p.push(0.5 + 0.5 * Math.abs(c)); cur.push(p);
      } else { runs += ribbon(cur, 5.4); cur = []; }
    }
    return runs + ribbon(cur, 5.4);
  }
  function ring(v, s, back, w) {
    var p = [], a = back ? Math.PI / 2 : -Math.PI / 2;
    for (var i = 0; i <= 22; i++) p.push(pt(a + Math.PI * i / 22, v, s));
    return ribbon(p, w);
  }
  var cache = {};
  function dokoPaths(s) {
    var key = Math.round(s * 100);
    if (cache[key]) return cache[key];
    var step = 2 * Math.PI / D.N, o = { d1: '', d2: '', h: '', p: '', b: '' }, i, j, v;
    var vs = step / (2 * D.K), rings = [];
    for (v = vs * 0.5; v < 0.97; v += vs) rings.push(v);
    for (i = 0; i < D.N; i++) {
      o.d1 += strand(i * step, 1, s, false);
      o.d2 += strand(i * step, -1, s, false);
      o.b += strand(i * step, 1, s, true) + strand(i * step, -1, s, true);
      for (j = 0; j < 8; j++) { /* over-patches: slant 1 passes over slant 2 */
        v = j * vs; if (v > 0.97) break;
        var th = i * step + D.K * v;
        th = Math.atan2(Math.sin(th), Math.cos(th));
        if (Math.cos(th) > 0.05) o.p += strand(i * step, 1, s, false, Math.max(0, v - 0.032), Math.min(1, v + 0.032));
      }
    }
    rings.forEach(function (r) { o.h += ring(r, s, false, 4.6); o.b += ring(r, s, true, 4.6); });
    /* silhouette: down the left side, round the lowest rim, up the right side */
    var L = [], R = [], k;
    for (k = 0; k <= 14; k++) { L.push(pt(-Math.PI / 2, k / 14, s)); R.unshift(pt(Math.PI / 2, k / 14, s)); }
    var low = [], top = [];
    for (k = 1; k < 20; k++) {
      var a = -Math.PI / 2 + Math.PI * k / 20;
      var front = pt(a, 1, s), rear = pt(Math.PI - a, 1, s);
      low.push(front[1] > rear[1] ? front : rear);
      var t1 = pt(-a, 0, s), t2 = pt(Math.PI + a, 0, s);
      top.push(t1[1] < t2[1] ? t1 : t2);
    }
    var P = function (arr) { return 'M' + arr.map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join('L') + 'Z'; };
    o.sil = P(L.concat(low, R, top));
    var cap = [], mouth = [];
    for (k = 0; k < 28; k++) { cap.push(pt(k / 28 * 2 * Math.PI, 0, s)); mouth.push(pt(k / 28 * 2 * Math.PI, 1, s)); }
    o.cap = P(cap); o.mouth = P(mouth);
    o.lip = ring(0.012, s, false, 8); o.rim = ring(1, s, false, 11); o.rimB = ring(1, s, true, 9);
    /* the binding on the rim */
    var wr = '';
    for (k = -13; k <= 13; k++) {
      var t = k / 13.6 * Math.PI / 2, u = pt(t, 1, s), c = Math.cos(t);
      wr += 'M' + f(u[0] - 3 * c - 0.6) + ' ' + f(u[1] - 5) + 'L' + f(u[0] + 3 * c - 0.6) + ' ' + f(u[1] + 5);
    }
    o.wrap = wr;
    o.capY = D.y0; o.rimHi = ribbon((function () {
      var p = []; for (var i = 0; i <= 16; i++) { var q = pt(-1.45 + 2.0 * i / 16, 1, s); q[1] -= 3.1; p.push(q); } return p;
    })(), 2.2);
    return (cache[key] = o);
  }
  function dokoBack() {
    return svg(D.w, D.h,
      '<defs><radialGradient id="dkGlow" cx=".5" cy=".88" r=".62"><stop offset="0" stop-color="#A9672A"/><stop offset=".5" stop-color="#7E4A22"/><stop offset="1" stop-color="' + C.interior + '"/></radialGradient></defs>' +
      '<path data-p="sil" fill="url(#dkGlow)"/><path data-p="mouth" fill="#6B4322"/>' +
      '<path data-p="b" fill="#8F6230" opacity=".32"/><path data-p="rimB" fill="#A8743A"/>', 'dk');
  }
  function dokoFront() {
    var g = function (id, a, b, c) {
      return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="20" x2="240" y1="60" y2="110"><stop offset="0" stop-color="' + a + '"/><stop offset=".45" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>';
    };
    var sh = ' fill="#3A2413" opacity=".42" transform="translate(1.2 2)"';
    return svg(D.w, D.h,
      '<defs>' + g('dkA', '#F3CC85', '#DDA853', '#A9732E') + g('dkB', '#E6B667', '#CF9643', '#96632A') + g('dkC', '#F8DA9F', '#E6B765', '#B27C35') + '</defs>' +
      '<path data-p="d1" fill="url(#dkB)"/>' +
      '<path data-p="h"' + sh + '/><path data-p="h" fill="url(#dkA)"/>' +
      '<path data-p="d2"' + sh + '/><path data-p="d2" fill="url(#dkC)"/>' +
      '<path data-p="p"' + sh + '/><path data-p="p" fill="url(#dkB)"/>' +
      '<path data-p="lip" fill="url(#dkA)"/><g data-cap><path data-p="cap" fill="#A8743A"/><path data-p="cap" fill="#EFC988" transform="translate(0 -3)"/>' +
      '<g stroke="#C08A3E" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M99 19l20 11M112 16.5l27 14M127 15.5l26 13M145 17l17 8M99 27l22-11M112 31l28-14M128 32.5l26-13M145 30l17-9"/></g></g>' +
      '<path data-p="rim" fill="#6B4322" transform="translate(1 3)"/><path data-p="rim" fill="url(#dkA)"/>' +
      '<path data-p="wrap" stroke="#A06D2C" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '<path data-p="rimHi" fill="#FBE6BC" opacity=".75"/>', 'dk');
  }
  function poseDoko(nodes, s) {
    var o = dokoPaths(s);
    nodes.forEach(function (n) { n.setAttribute('d', o[n.getAttribute('data-p')]); });
  }

  function stones() {
    var one = function (x, y, w, h, c, d) {
      return '<ellipse cx="' + x + '" cy="' + (y + h * 0.75) + '" rx="' + w * 1.02 + '" ry="' + h * 0.42 + '" fill="#4A4A45" opacity=".42"/>' +
        '<path d="M' + (x - w) + ' ' + y + 'c0-' + h + ' ' + w * 0.6 + '-' + h * 1.1 + ' ' + w + '-' + h * 1.1 + 's' + w + ' ' + h * 0.2 + ' ' + w + ' ' + h * 1.2 + '-' + w * 0.7 + ' ' + h + '-' + w + ' ' + h + '-' + w + '-' + h * 0.3 + '-' + w + '-' + h * 1.1 + 'z" fill="' + c + '"/>' +
        '<path d="M' + (x - w * 0.6) + ' ' + (y - h * 0.35) + 'q' + w * 0.3 + '-' + h * 0.5 + ' ' + w * 0.8 + '-' + h * 0.4 + '" stroke="' + d + '" stroke-width="4" stroke-linecap="round" fill="none"/>';
    };
    return svg(300, 104, one(42, 70, 30, 22, '#D3DEDC', '#FFFFFF') + one(101, 73, 27, 19, '#B9CBCB', '#EFF6F5') +
      one(196, 72, 29, 20, '#E3D2BE', '#FFF7EC') + one(254, 73, 27, 19, '#C3D3D2', '#F6FBFA') + one(226, 41, 27, 19, '#F1F3EE', '#FFFFFF'));
  }

  function leaves(L, c, edge) { /* edge: keep to the corners, clear of words */
    var w = L.w, h = L.h, u = L.u, o = '';
    var leaf = function (x, y, k, r, a, b) { return '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + r + ') scale(' + f(k * 100) / 100 + ')"><path d="M0 0C-4-22-3-44 0-62" stroke="' + b + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0-50c-16-14-34-10-40 4 2 30 18 56 42 72-8-26-8-50-2-76z" transform="translate(0 -78)" fill="' + a + '"/><path d="M0-50c16-14 34-10 40 4-2 30-18 56-38 72-8-26-8-50-2-76z" transform="translate(0 -78)" fill="' + b + '"/></g>'; };
    if (edge) o += leaf(-w * .01, h + 16 * u, 1.05 * u, L.wide ? 14 : -8, c[0], c[1]) + leaf(w * 1.0, h + (L.wide ? 20 : 4) * u, 1.05 * u, L.wide ? 6 : 8, c[2], c[3]);
    else if (!L.wide) o += leaf(w * .02, h + 10 * u, .95 * u, -16, c[0], c[1]) + leaf(w * .16, h + 34 * u, .85 * u, 14, c[2], c[3]) + leaf(w * .99, h + 12 * u, 1.05 * u, 12, c[0], c[1]) + leaf(w * .84, h + 40 * u, .9 * u, -14, c[2], c[3]);
    else o += leaf(w * .985, h + 12 * u, .95 * u, 10, c[0], c[1]) + leaf(w * .93, h + 44 * u, .85 * u, -12, c[2], c[3]);
    return o;
  }
  /* --------------------------------------------------------- the courtyard */
  function courtyard(L) {
    var w = L.w, h = L.h, u = L.u, hz = L.horizon, ev = L.eave, i, o = '';
    var R = function (x, y, ww, hh, fill, r, extra) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(ww) + '" height="' + f(hh) + '" rx="' + (r || 0) + '" fill="' + fill + '" ' + (extra || '') + '/>'; };
    var porch = 20 * u;
    o += '<defs><linearGradient id="wl" x1="0" x2="1" y1="0" y2=".4"><stop offset="0" stop-color="#E6F1EF"/><stop offset="1" stop-color="#C9DEDC"/></linearGradient>' +
      '<linearGradient id="gr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#34696F"/><stop offset=".55" stop-color="#2E6268"/><stop offset="1" stop-color="#23525A"/></linearGradient>' +
      '<linearGradient id="gl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
    o += R(0, 0, w, hz + 4, 'url(#wl)');
    /* mud-wash band at the foot of the wall */
    o += '<path d="M0 ' + f(hz - 46 * u) + 'q' + f(w * .25) + ' ' + f(-4 * u) + ' ' + f(w * .5) + ' 0t' + f(w * .5) + ' ' + f(-1 * u) + 'V' + f(hz) + 'H0z" fill="#B4CFCD"/>';
    /* doorway on the right, warm inside */
    var dw = 74 * u, dx = L.doorX, dtop = Math.max(ev + 18 * u, hz - 176 * u);
    o += R(dx - 9 * u, dtop - 9 * u, dw + 18 * u, hz - dtop + 9 * u, '#7E969A', 3 * u);
    o += R(dx - 9 * u, dtop - 9 * u, dw + 18 * u, 9 * u, '#93AAAD', 3 * u);
    o += R(dx, dtop, dw, hz - dtop, '#274E57');
    o += '<path d="M' + f(dx) + ' ' + f(hz) + 'V' + f(dtop + 30 * u) + 'c' + f(24 * u) + ' ' + f(8 * u) + ' ' + f(40 * u) + ' ' + f(40 * u) + ' ' + f(44 * u) + ' ' + f(hz - dtop - 30 * u) + 'z" fill="#35626A"/>';
    /* washing line: school shirt and a towel, stirred by nobody */
    var ly = Math.max(ev + 34 * u, hz - 168 * u);
    if (L.wash) {
      var wx = L.wash;
      o += '<path d="M' + f(wx - 90 * u) + ' ' + f(ly - 12 * u) + 'Q' + f(wx) + ' ' + f(ly + 14 * u) + ' ' + f(wx + 100 * u) + ' ' + f(ly - 10 * u) + '" fill="none" stroke="#5E7F85" stroke-width="' + f(1.6 * u) + '"/>';
      o += '<g transform="translate(' + f(wx - 42 * u) + ' ' + f(ly - 2 * u) + ') scale(' + f(u * 10) / 10 + ')"><path d="M0 2l12-4h16l12 4 8 16-10 5-4-6v36H6V17l-4 6-10-5z" fill="#A8CFDD"/><path d="M28-2l12 4 8 16-10 5-4-6v36H24c4-18 5-36 4-55z" fill="#8FBBCB"/></g>';
      o += '<g transform="translate(' + f(wx + 20 * u) + ' ' + f(ly + 1 * u) + ') scale(' + f(u * 10) / 10 + ')"><path d="M0 1h40v58c-13 4-27 4-40 0z" fill="#F7FAF9"/><path d="M0 44h40v4H0zM0 51h40v2H0z" fill="#2E6268"/><path d="M30 1h10v58c-4 1-7 2-10 2z" fill="#DCE8E6"/></g>';
    }
    /* porch step */
    o += R(0, hz, w, porch, '#54868A'); o += R(0, hz, w, 5 * u, '#8DB3B3'); o += R(0, hz + porch - 4 * u, w, 5 * u, '#1F4B53');
    /* wet ground, with broad quiet slabs and puddles that hold the sky */
    o += R(0, hz + porch, w, h - hz - porch, 'url(#gr)');
    var gy = hz + porch, gh = h - gy;
    o += '<g fill="none" stroke="#285A61" stroke-width="' + f(2.2 * u) + '" stroke-linecap="round" opacity=".75">';
    [[.10, .16], [.34, .5], [.62, .82]].forEach(function (q, k) {
      var y = gy + gh * [.13, .36, .68][k];
      o += '<path d="M' + f(-10) + ' ' + f(y) + 'q' + f(w * .3) + ' ' + f(6 * u) + ' ' + f(w * .52) + ' ' + f(1 * u) + 't' + f(w * .52) + ' ' + f(-1 * u) + '"/>';
      for (i = 0; i < 3; i++) { var x = w * ((i + (k % 2 ? .2 : .55)) / 3); o += '<path d="M' + f(x) + ' ' + f(y + 6 * u) + 'q' + f((x - w / 2) * .06) + ' ' + f(gh * .1) + ' ' + f((x - w / 2) * .16) + ' ' + f(gh * [.21, .3, .3][k]) + '"/>'; }
    });
    o += '</g>';
    var pud = function (x, y, a, b) { return '<path d="M' + f(x - a) + ' ' + f(y) + 'c' + f(a * .1) + ' ' + f(-b * 1.2) + ' ' + f(a * .8) + ' ' + f(-b) + ' ' + f(a) + ' ' + f(-b * .9) + 's' + f(a * 1.1) + ' ' + f(b * .2) + ' ' + f(a) + ' ' + f(b) + '-' + f(a * .9) + ' ' + f(b * .8) + '-' + f(a * 1.1) + ' ' + f(b * .7) + '-' + f(a) + ' ' + f(-b * .1) + '-' + f(a * .9) + ' ' + f(-b * .8) + 'z" fill="#4C8489" opacity=".55"/><path d="M' + f(x - a * .6) + ' ' + f(y - b * .25) + 'q' + f(a * .5) + ' ' + f(-b * .5) + ' ' + f(a * 1.1) + ' ' + f(-b * .3) + '" fill="none" stroke="#8DBBBB" stroke-width="' + f(2.4 * u) + '" stroke-linecap="round" opacity=".6"/>'; };
    o += pud(w * .14, gy + gh * .80, 46 * u, 11 * u) + pud(w * .88, gy + gh * .60, 40 * u, 9 * u) + pud(w * .56, gy + gh * .9, 104 * u, 20 * u);
    /* lota and tap by the door, slippers on the step */
    var tx = L.tapX;
    if (tx) {
      o += R(tx, hz - 58 * u, 7 * u, 62 * u, '#6F8F94', 3 * u) + '<path d="M' + f(tx + 1 * u) + ' ' + f(hz - 60 * u) + 'h' + f(-14 * u) + 'q' + f(-8 * u) + ' 0 ' + f(-8 * u) + ' ' + f(9 * u) + 'v' + f(4 * u) + 'h' + f(7 * u) + 'v' + f(-3 * u) + 'q0' + f(-3 * u) + ' ' + f(3 * u) + ' ' + f(-3 * u) + 'h' + f(12 * u) + 'z" fill="#A9BFC1"/>' + R(tx - 6 * u, hz - 68 * u, 12 * u, 5 * u, '#88A2A6', 2.5 * u);
      o += '<g transform="translate(' + f(tx - 35 * u) + ' ' + f(hz - 28 * u) + ') scale(' + f(u * 10) / 10 + ')"><ellipse cx="17" cy="37" rx="19" ry="4" fill="#1F4B53" opacity=".4"/><path d="M6 2h22l-3 7c8 4 11 9 11 15 0 9-9 13-19 13S-2 33-2 24c0-6 3-11 11-15z" fill="#C9D6D8"/><path d="M28 2l-3 7c8 4 11 9 11 15 0 9-9 13-19 13 11-5 13-21 6-28l2-7z" fill="#96AAAE"/><path d="M3 21c1-5 4-7 8-9-2 4-3 7-4 12-1 3-4 1-4-3z" fill="#fff"/><path d="M6 2h22l-1 3H7z" fill="#7C9195"/></g>';
    }
    /* tin eave and beam */
    o += R(0, 0, w, ev, '#5C8288');
    var step = 15 * u;
    for (i = 0; i * step < w; i++) o += R(i * step, 0, step * .42, ev, '#769CA0') + R(i * step + step * .8, 0, step * .2, ev, '#4B7077');
    o += '<path d="M0 ' + f(ev - 1);
    for (i = 0; i * step < w + step; i++) o += 'q' + f(step / 2) + ' ' + f(6.5 * u) + ' ' + f(step) + ' 0';
    o += 'V' + f(ev - 8 * u) + 'H0z" fill="#4B7077"/>';
    o += R(0, 0, w, ev + 5 * u, 'url(#gl)');
    o += '<rect x="0" y="' + f(ev + 4 * u) + '" width="' + w + '" height="' + f(14 * u) + '" fill="#0F2F38" opacity=".07"/>';
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + o + '</svg>';
  }
  /* big rain-fed leaves close to us, framing the yard; they stay put when the yard slides */
  function frame(L) { return '<svg class="fr" width="' + L.w + '" height="' + L.h + '" viewBox="0 0 ' + L.w + ' ' + L.h + '" aria-hidden="true" focusable="false">' + leaves(L, ['#3F8068', '#2C6655', '#4C8F70', '#357560']) + '</svg>'; }
  /* sunlight: a slanting patch on wall and ground, faded in as the weather clears */
  function sunlight(L) {
    var w = L.w, h = L.h, hz = L.horizon, u = L.u;
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' +
      '<rect width="' + w + '" height="' + f(hz) + '" fill="#FFE7AE" opacity=".5"/>' +
      '<path d="M0 ' + f(L.eave) + 'H' + f(w * .72) + 'L' + f(w) + ' ' + f(hz) + 'V' + f(hz + 20 * u) + 'H0z" fill="#FFF3D2" opacity=".42"/></svg>';
  }

  /* the last picture: rain over, low sun, wet ground holding the sky. Dark and calm at the bottom,
     where the words and the button sit. */
  function sunny(L) {
    var w = L.w, h = L.h, u = L.u, e = L.end, hz = e.hz, sx = e.sun, sy = hz - (L.wide ? 92 : 84) * u, i, o = '';
    var st = function (y) { return Math.round((y - hz) / (h - hz) * 1000) / 1000; };
    var P = function (d, c, x) { return '<path d="' + d + '" fill="' + c + '" ' + (x || '') + '/>'; };
    var disc = function (r, c, a) { return '<circle cx="' + f(sx) + '" cy="' + f(sy) + '" r="' + f(r * u) + '" fill="' + c + '" opacity="' + a + '"/>'; };
    var lens = function (x, y, a, b, c, op) { return '<path d="M' + f(x - a) + ' ' + f(y) + 'Q' + f(x) + ' ' + f(y - b * 2) + ' ' + f(x + a) + ' ' + f(y) + 'Q' + f(x) + ' ' + f(y + b * 2) + ' ' + f(x - a) + ' ' + f(y) + 'z" fill="' + c + '" opacity="' + op + '"/>'; };
    o += '<defs><linearGradient id="sy" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6DBBCB"/><stop offset=".45" stop-color="#A9D8D2"/><stop offset=".78" stop-color="#FCE6B4"/><stop offset="1" stop-color="#FFD48E"/></linearGradient>' +
      '<linearGradient id="sp" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFE9B8"/><stop offset=".35" stop-color="#CFE6D6"/><stop offset="1" stop-color="#8CC9CE"/></linearGradient>' +
      (!L.wide ? '<linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#F6CB8C"/><stop offset="' + st(e.hen) + '" stop-color="#EFC48E"/><stop offset="1" stop-color="#E4B27E"/></linearGradient>' : '') + (!L.wide ? '' : '<linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#F6CB8C"/><stop offset="' + st(e.hen - 74 * u) + '" stop-color="#E0B684"/><stop offset="' + st(e.hen - 12 * u) + '" stop-color="#84A294"/><stop offset="' + st(e.hen + 46 * u) + '" stop-color="#2C6A70"/><stop offset="1" stop-color="#174A53"/></linearGradient>') +
      '<linearGradient id="sw" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#C98F5C"/><stop offset="1" stop-color="#E9B981"/></linearGradient>' +
      '</defs>';
    o += '<rect width="' + w + '" height="' + f(hz + 2) + '" fill="url(#sy)"/>';
    o += disc(150, '#FFF0C0', .16) + disc(98, '#FFF0C0', .26) + disc(60, '#FFF3CC', .5) + disc(33, '#FFFBEC', 1);
    /* clouds going home */
    var cloud = function (x, y, k, a) { return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(k * u * 100) / 100 + ')" opacity="' + a + '"><path d="M0 30c-14 0-18-16-5-19C-4-4 18-8 26 3c8-14 34-12 36 4 14-5 26 6 20 16 14 0 14 9 6 9z" fill="#fff"/><path d="M0 30c-9 0-14-6-13-12 20 7 66 9 97 5 12 1 12 9 4 9z" fill="#FBD9A6"/></g>'; };
    o += cloud(w * (L.wide ? .3 : .36), L.eave + 30 * u, .72, .92) + cloud(w * (L.wide ? .52 : .62), L.eave + 62 * u, .42, .75) + (L.wide ? cloud(w * .9, L.eave + 36 * u, .6, .8) : '');
    /* green hills after rain, stepped with fields */
    var hill = function (y, a, seed, c) { var d = 'M0 ' + f(y), n = L.wide ? 5 : 3, k; for (k = 0; k < n; k++) d += 'q' + f(w / n / 2) + ' ' + f(-a * u * (1 + .5 * Math.sin(seed + k * 2.3))) + ' ' + f(w / n) + ' ' + f((k % 2 ? 1 : -1) * 5 * u); return P(d + 'V' + f(hz + 2) + 'H0z', c); };
    o += hill(hz - 62 * u, 46, 1, '#A8CDB4') + hill(hz - 40 * u, 44, 4, '#7DB48C');
    var hx = L.wide ? w * .5 : w * .5;
    o += P('M0 ' + f(hz - 30 * u) + 'C' + f(hx * .5) + ' ' + f(hz - 74 * u) + ' ' + f(hx * 1.1) + ' ' + f(hz - 60 * u) + ' ' + f(w) + ' ' + f(hz - 18 * u) + 'V' + f(hz) + 'H0z', '#4E9A62');
    o += '<g fill="none" stroke="#83C077" stroke-width="' + f(2.6 * u) + '" stroke-linecap="round" opacity=".9">';
    for (i = 0; i < 4; i++) o += '<path d="M' + f(hx * (.12 + i * .05)) + ' ' + f(hz - (38 - i * 8.5) * u) + 'C' + f(hx * .55) + ' ' + f(hz - (66 - i * 13) * u) + ' ' + f(hx * 1.05) + ' ' + f(hz - (58 - i * 12) * u) + ' ' + f(w * (.78 + i * .04)) + ' ' + f(hz - (30 - i * 7) * u) + '"/>'; o += '</g>';
    /* a small house on the hill, white above, red clay below */
    o += '<g transform="translate(' + f(L.wide ? w * .575 : w * .58) + ' ' + f(hz - 66 * u) + ') scale(' + f(u * 82) / 100 + ')"><path d="M0 12h34v26H0z" fill="#FFF6E4"/><path d="M0 25h34v13H0z" fill="#CC6B42"/><path d="M24 12h10v26H24z" fill="#8A4A33" opacity=".22"/><path d="M-6 14L6 0h23l12 14z" fill="#8C5A41"/><path d="M-6 14L6 0h5L2 14z" fill="#B47C58"/><path d="M13 25h8v13h-8z" fill="#5A3A22"/></g>';
    /* yard wall, lit along its top, with marigolds behind it */
    var bush = function (x, k, n) { var q = '<g transform="translate(' + f(x) + ' ' + f(hz - 12 * u) + ') scale(' + f(k * u * 100) / 100 + ')"><path d="M-34 6c-8-14 2-24 12-22 2-14 20-18 28-8 12-6 24 2 22 14 10 2 12 12 6 18z" fill="#2F7D52"/><path d="M-34 6c-8-14 2-24 12-22 2-14 20-18 28-8-14 2-20 10-22 18-9 0-15 5-18 12z" fill="#55A35F"/>'; [[-20, -8], [-4, -22], [8, -6], [22, -14], [-10, -2], [28, -1]].slice(0, n).forEach(function (c, z) { q += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="5.4" fill="' + (z % 2 ? '#F6A623' : '#EE7D2B') + '"/><circle cx="' + (c[0] - 1.2) + '" cy="' + (c[1] - 1.4) + '" r="2.4" fill="#FFD25C"/>'; }); return q + '</g>'; };
    (L.wide ? [[.02, 1.1, 5], [.17, .8, 4], [.66, .75, 4], [.80, .95, 5], [.93, 1.2, 6]] : [[.03, .95, 5], [.93, .95, 5], [.76, .6, 3]]).forEach(function (b) { o += bush(w * b[0], b[1], b[2]); });
    o += '<rect y="' + f(hz - 15 * u) + '" width="' + w + '" height="' + f(18 * u) + '" fill="url(#sw)"/><rect y="' + f(hz - 15 * u) + '" width="' + w + '" height="' + f(4.5 * u) + '" fill="#FBDCA6"/>';
    /* wet ground */
    var g = h - hz; o += '<rect y="' + f(hz + 2 * u) + '" width="' + w + '" height="' + f(g) + '" fill="url(#sg)"/><rect y="' + f(hz + 2 * u) + '" width="' + w + '" height="' + f(5 * u) + '" fill="#A9713F" opacity=".4"/>';
    /* the sun's path on the water */
    for (i = 0; i < 9; i++) if (hz + (15 + i * i * 2.2 + i * 9) * u < e.hen + (L.wide ? -6 : 34) * u) o += lens(sx + Math.sin(i * 2.1) * 7 * u, hz + (15 + i * i * 2.2 + i * 9) * u, (44 - i * 1.5 + (i % 2) * 14) * u, (1.7 + i * .32) * u, '#FFF3CB', f((.85 - i * .085) * 100) / 100);
    /* puddles with sky in them */
    var pud = function (x, y, a, b) { return lens(x, y, a, b, '#BFE2DF', .55) + lens(x + a * .1, y - b * .1, a * .78, b * .62, '#FBE3B5', .55) + '<path d="M' + f(x - a * .55) + ' ' + f(y + b * .5) + 'q' + f(a * .5) + ' ' + f(b * .4) + ' ' + f(a) + ' 0" fill="none" stroke="#fff" stroke-width="' + f(2 * u) + '" stroke-linecap="round" opacity=".55"/>'; };
    /* on a phone the yard runs on towards us, all of it wet and lit: small pools, then one wide one that holds the sky */
    var near = function () {
      var py = h - 92 * u, q = pud(w * .12, e.hen + 22 * u, 60 * u, 7 * u) + pud(w * .97, e.hen + 40 * u, 62 * u, 7 * u), i;
      if (py - e.hen > 270 * u) q += pud(w * .2, py - 150 * u, 80 * u, 9 * u) + pud(w * .9, py - 128 * u, 70 * u, 8 * u);
      q += '<path d="M' + f(-10) + ' ' + f(py + 16 * u) + 'C' + f(w * .14) + ' ' + f(py - 12 * u) + ' ' + f(w * .36) + ' ' + f(py + 8 * u) + ' ' + f(w * .55) + ' ' + f(py - 4 * u) + 'S' + f(w * .9) + ' ' + f(py - 16 * u) + ' ' + f(w + 10) + ' ' + f(py + 6 * u) + 'V' + f(h) + 'H-10z" fill="#C98F58" opacity=".5" transform="translate(0 ' + f(-3 * u) + ')"/>' +
        '<path d="M' + f(-10) + ' ' + f(py + 16 * u) + 'C' + f(w * .14) + ' ' + f(py - 12 * u) + ' ' + f(w * .36) + ' ' + f(py + 8 * u) + ' ' + f(w * .55) + ' ' + f(py - 4 * u) + 'S' + f(w * .9) + ' ' + f(py - 16 * u) + ' ' + f(w + 10) + ' ' + f(py + 6 * u) + 'V' + f(h) + 'H-10z" fill="url(#sp)"/>';
      for (i = 0; i < 6; i++) q += lens(sx + Math.sin(i * 2.4) * 10 * u, py + (12 + i * 15) * u, (30 + i * 5) * u, (1.8 + i * .3) * u, '#FFFBEC', .8 - i * .09);
      return q + lens(w * .18, py + 38 * u, 44 * u, 1.8 * u, '#fff', .6) + lens(w * .36, py + 78 * u, 70 * u, 2 * u, '#fff', .5);
    };
    o += L.wide ? pud(w * .1, e.hen + 34 * u, 74 * u, 9 * u) + pud(w * .60, hz + 46 * u, 58 * u, 5 * u) : near();
    /* slabs, barely */
    o += '<g fill="none" stroke="#0F3F48" stroke-width="' + f(1.8 * u) + '" stroke-linecap="round" opacity=".16">'; [.2, .46, .78].forEach(function (q, k) { var y = hz + g * q; o += '<path d="M0 ' + f(y) + 'q' + f(w * .3) + ' ' + f((k % 2 ? -5 : 6) * u) + ' ' + f(w * .5) + ' 0t' + f(w * .5) + ' 0"/>'; }); o += '</g>';
    o += leaves(L, ['#3E9160', '#26704B', '#5BA768', '#2F7D52'], true);
    /* the eave overhead, warm now, with the last drops on it */
    var step = 15 * u, ev = L.eave; o += '<rect width="' + w + '" height="' + f(ev) + '" fill="#8E9C87"/>';
    for (i = 0; i * step < w; i++) o += '<rect x="' + f(i * step) + '" width="' + f(step * .42) + '" height="' + f(ev) + '" fill="#B3B898"/><rect x="' + f(i * step + step * .8) + '" width="' + f(step * .2) + '" height="' + f(ev) + '" fill="#74867A"/>';
    o += '<path d="M0 ' + f(ev - 1); for (i = 0; i * step < w + step; i++) o += 'q' + f(step / 2) + ' ' + f(6.5 * u) + ' ' + f(step) + ' 0'; o += 'V' + f(ev - 8 * u) + 'H0z" fill="#74867A"/>';
    for (i = 1; i * step * 3 < w; i++) o += '<path d="M' + f(i * step * 3 + step / 2) + ' ' + f(ev + 3 * u) + 'c' + f(3 * u) + ' ' + f(5 * u) + ' ' + f(3 * u) + ' ' + f(9 * u) + ' 0 ' + f(9 * u) + 's' + f(-3 * u) + ' ' + f(-4 * u) + ' 0 ' + f(-9 * u) + 'z" fill="#F4FBF8" opacity="' + (i % 2 ? .95 : .7) + '"/>';
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + o + '</svg>';
  }

  var ICON = {
    home: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5L4.500 15.200c-1 .9-.4 2.300.9 2.300H8V26c0 .8.6 1.400 1.400 1.400H13v-7h6v7h3.600c.8 0 1.400-.6 1.400-1.400v-8.500h2.600c1.300 0 1.900-1.400.9-2.300z" fill="currentColor"/></svg>',
    again: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12.500h5.200L17 7v18l-6.800-5.500H5z" fill="currentColor"/><path d="M21 11.500c2.600 2.400 2.600 6.600 0 9M24.500 8c4.600 4.300 4.600 11.700 0 16" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9l14 14M23 9L9 23" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/></svg>',
    up: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7.500 18.500L16 10l8.500 8.500" fill="none" stroke="#fff" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M25.500 12.500A10.500 10.500 0 1 0 26.500 18" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/><path d="M27.500 5.500v8h-8z" fill="currentColor"/></svg>'
  };
  var kit = { svg: svg, f: f, C: C }, drawn = window.THINGS(kit);
  window.ART = { thing: function (id, i) { return drawn[id](i); }, person: function (id) { return window.CAST[id](kit); },  C: C, doko: D, dokoBack: dokoBack, dokoFront: dokoFront, poseDoko: poseDoko, stones: stones, courtyard: courtyard, frame: frame, sunlight: sunlight, sunny: sunny, icon: ICON };
})();
