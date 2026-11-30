/* Bandeiras desenhadas em SVG (versões simplificadas).
   O Windows não mostra emoji de bandeira (aparece "BR", "AR"…), então toda bandeira-emoji que surgir na página
   é trocada automaticamente por um desenho. Funciona igual em qualquer sistema. */
(function (AT) {
  'use strict';
  const W = 30, H = 20;

  function r(x, y, w, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; }
  function hs(cols, weights) {
    const ws = weights || cols.map(function () { return 1; }), tot = ws.reduce(function (a, b) { return a + b; }, 0);
    let y = 0, out = '';
    cols.forEach(function (c, i) { const h = ws[i] / tot * H; out += r(0, y.toFixed(2), W, (h + .05).toFixed(2), c); y += h; });
    return out;
  }
  function vs(cols, weights) {
    const ws = weights || cols.map(function () { return 1; }), tot = ws.reduce(function (a, b) { return a + b; }, 0);
    let x = 0, out = '';
    cols.forEach(function (c, i) { const w = ws[i] / tot * W; out += r(x.toFixed(2), 0, (w + .05).toFixed(2), H, c); x += w; });
    return out;
  }
  function circ(cx, cy, rad, c) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '" fill="' + c + '"/>'; }
  function poly(pts, c) { return '<polygon points="' + pts + '" fill="' + c + '"/>'; }
  function star(cx, cy, R, c) {
    let p = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? R * 0.42 : R, a = -Math.PI / 2 + i * Math.PI / 5;
      p.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2));
    }
    return poly(p.join(' '), c);
  }
  function crescent(cx, cy, R, c, bg, dx) { return circ(cx, cy, R, c) + circ(cx + (dx == null ? R * 0.3 : dx), cy, R * 0.82, bg); }
  function nordic(bg, cross, inner) {
    return r(0, 0, W, H, bg) + r(8, 0, 5, H, cross) + r(0, 7.5, W, 5, cross) + (inner ? r(9.4, 0, 2.2, H, inner) + r(0, 8.9, W, 2.2, inner) : '');
  }
  function line(x1, y1, x2, y2, c, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + w + '"/>'; }
  function union() {
    return r(0, 0, W, H, '#012169') + line(0, 0, W, H, '#fff', 4) + line(W, 0, 0, H, '#fff', 4) + line(0, 0, W, H, '#c8102e', 1.4) + line(W, 0, 0, H, '#c8102e', 1.4) +
      r(12, 0, 6, H, '#fff') + r(0, 7, W, 6, '#fff') + r(13.2, 0, 3.6, H, '#c8102e') + r(0, 8.2, W, 3.6, '#c8102e');
  }
  function canton(inner) { return '<g transform="scale(.5)">' + inner + '</g>'; }
  function stripes(n, a, b) { let o = ''; for (let i = 0; i < n; i++) o += r(0, (i * H / n).toFixed(2), W, (H / n + .05).toFixed(2), i % 2 ? b : a); return o; }

  const RED = '#ce1126', GRN = '#009a44', BLU = '#0033a0', YEL = '#fcd116', WHT = '#ffffff', BLK = '#111111';
  const F = {
    AE: function () { return hs(['#00732f', WHT, BLK]) + r(0, 0, 8, H, RED); },
    AL: function () { return r(0, 0, W, H, '#e41e20') + poly('15,4 20,9 18,15 15,17 12,15 10,9', BLK); },
    AM: function () { return hs(['#d90012', '#0033a0', '#f2a800']); },
    AO: function () { return hs(['#cc092f', BLK]) + circ(15, 10, 3.6, '#ffcb00') + circ(15.8, 9.4, 2.7, '#cc092f') + star(15, 10, 1.6, '#ffcb00'); },
    AR: function () { return hs(['#74acdf', WHT, '#74acdf']) + circ(15, 10, 2.4, '#f6b40e'); },
    AT: function () { return hs(['#ed2939', WHT, '#ed2939']); },
    AU: function () { return r(0, 0, W, H, '#00008b') + canton(union()) + star(7.5, 15.5, 2.4, WHT) + star(22, 5, 1.3, WHT) + star(25.5, 9, 1.3, WHT) + star(22, 15.5, 1.3, WHT) + star(19, 9.5, 1.3, WHT); },
    AZ: function () { return hs(['#0092bc', '#e4002b', '#00af66']) + crescent(14, 10, 2.6, WHT, '#e4002b', 0.8) + star(17, 10, 1.1, WHT); },
    BA: function () { return r(0, 0, W, H, '#002395') + poly('9,0 23,0 23,20', '#fecb00') + [2, 5, 8, 11, 14, 17].map(function (y, i) { return star(7 + i * 2.3, y + 1, .9, WHT); }).join(''); },
    BD: function () { return r(0, 0, W, H, '#006a4e') + circ(13.5, 10, 5.5, '#f42a41'); },
    BE: function () { return vs([BLK, '#fdda24', '#ef3340']); },
    BF: function () { return hs(['#ef2b2d', '#009e49']) + star(15, 10, 3, '#fcd116'); },
    BG: function () { return hs([WHT, '#00966e', '#d62612']); },
    BI: function () { return r(0, 0, W, H, '#ce1126') + poly('0,0 15,10 0,20', '#1eb53a') + poly('30,0 15,10 30,20', '#1eb53a') + line(0, 0, W, H, WHT, 2.5) + line(W, 0, 0, H, WHT, 2.5) + circ(15, 10, 4.5, WHT) + star(15, 10, 1.2, '#ce1126'); },
    BJ: function () { return r(0, 0, W, 10, '#fcd116') + r(0, 10, W, 10, '#e8112d') + r(0, 0, 12, H, '#008751'); },
    BO: function () { return hs(['#d52b1e', '#f9e300', '#007934']); },
    BR: function () { return r(0, 0, W, H, '#009c3b') + poly('15,2.2 27.5,10 15,17.8 2.5,10', '#ffdf00') + circ(15, 10, 4.6, '#002776') + '<path d="M10.6 9 Q15 7.6 19.4 10.4" stroke="#fff" stroke-width="1" fill="none"/>'; },
    CA: function () { return vs(['#d52b1e', WHT, '#d52b1e'], [1, 2, 1]) + poly('15,4 16.4,7.6 18.6,6.8 17.6,11 19.6,10.6 15.6,14 15.6,16 14.4,16 14.4,14 10.4,10.6 12.4,11 11.4,6.8 13.6,7.6', '#d52b1e'); },
    CD: function () { return r(0, 0, W, H, '#007fff') + poly('0,16 24,0 30,0 30,4 6,20 0,20', '#f7d618') + poly('0,17.5 26,0 30,0 30,2.5 4,20 0,20', '#ce1021') + star(5.5, 5, 3, '#f7d618'); },
    CF: function () { return hs(['#003082', WHT, '#289728', '#ffce00']) + r(13, 0, 4, H, '#d21034') + star(5, 2.5, 1.8, '#ffce00'); },
    CG: function () { return r(0, 0, W, H, '#fbde4a') + poly('0,0 20,0 0,20', '#009543') + poly('30,0 30,20 10,20', '#dc241f'); },
    CH: function () { return r(0, 0, W, H, '#da291c') + r(13, 4, 4, 12, WHT) + r(9, 8, 12, 4, WHT); },
    CI: function () { return vs(['#f77f00', WHT, '#009e60']); },
    CL: function () { return r(0, 0, W, 10, WHT) + r(0, 10, W, 10, '#d52b1e') + r(0, 0, 10, 10, '#0039a6') + star(5, 5, 2.6, WHT); },
    CM: function () { return vs(['#007a5e', '#ce1126', '#fcd116']) + star(15, 10, 2.6, '#fcd116'); },
    CN: function () { return r(0, 0, W, H, '#de2910') + star(5.5, 5.5, 3, '#ffde00') + star(10.5, 2.4, 1, '#ffde00') + star(12.4, 4.6, 1, '#ffde00') + star(12.4, 7.6, 1, '#ffde00') + star(10.5, 9.6, 1, '#ffde00'); },
    CO: function () { return hs(['#fcd116', '#003893', '#ce1126'], [2, 1, 1]); },
    CR: function () { return hs(['#002b7f', WHT, '#ce1126', WHT, '#002b7f'], [1, 1, 2, 1, 1]); },
    CV: function () { return r(0, 0, W, H, '#003893') + r(0, 11, W, 1.4, WHT) + r(0, 12.4, W, 1.4, '#cf2027') + r(0, 13.8, W, 1.4, WHT) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { const a = i / 10 * Math.PI * 2; return star(11 + Math.cos(a) * 4, 12.8 + Math.sin(a) * 4, .7, '#f7d116'); }).join(''); },
    CW: function () { return r(0, 0, W, H, '#002b7f') + r(0, 13, W, 2.4, '#f9e814') + star(4, 4, 1.5, WHT) + star(8, 7, 2, WHT); },
    CY: function () { return r(0, 0, W, H, WHT) + '<ellipse cx="15" cy="8.5" rx="7" ry="3" fill="#d57800"/>' + '<path d="M11 14 Q15 16.5 19 14" stroke="#4e5b31" stroke-width="1.4" fill="none"/>'; },
    CZ: function () { return r(0, 0, W, 10, WHT) + r(0, 10, W, 10, '#d7141a') + poly('0,0 15,10 0,20', '#11457e'); },
    DE: function () { return hs([BLK, '#dd0000', '#ffce00']); },
    DK: function () { return nordic('#c8102e', WHT); },
    DO: function () { return r(0, 0, W, H, WHT) + r(0, 0, 13, 8, '#002d62') + r(17, 0, 13, 8, '#ce1126') + r(0, 12, 13, 8, '#ce1126') + r(17, 12, 13, 8, '#002d62') + circ(15, 10, 1.3, '#4a8f3a'); },
    DZ: function () { return vs(['#006233', WHT]) + crescent(15.5, 10, 4.6, '#d21034', WHT, 1.3) + star(17.8, 10, 1.6, '#d21034'); },
    EC: function () { return hs(['#ffd100', '#034ea2', '#ef3340'], [2, 1, 1]) + circ(15, 9.5, 3, '#8b6d3a') + circ(15, 9.5, 2.1, '#5fa8d3'); },
    EE: function () { return hs(['#0072ce', BLK, WHT]); },
    EG: function () { return hs(['#ce1126', WHT, BLK]) + circ(15, 10, 1.8, '#c09300'); },
    ES: function () { return hs(['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]) + r(7, 7.5, 3.5, 5, '#aa151b'); },
    FI: function () { return nordic(WHT, '#002f6c'); },
    FR: function () { return vs(['#0055a4', WHT, '#ef4135']); },
    GA: function () { return hs(['#009e60', '#fcd116', '#3a75c4']); },
    GB: union,
    GBENG: function () { return r(0, 0, W, H, WHT) + r(13, 0, 4, H, '#ce1124') + r(0, 8, W, 4, '#ce1124'); },
    GBSCT: function () { return r(0, 0, W, H, '#005eb8') + line(0, 0, W, H, WHT, 3) + line(W, 0, 0, H, WHT, 3); },
    GBWLS: function () { return hs([WHT, '#00b140']) + poly('8,12 12,7 17,8 21,5 22,9 19,11 22,14 17,13 13,15', '#d30731'); },
    GE: function () { return r(0, 0, W, H, WHT) + r(13, 0, 4, H, '#ff0000') + r(0, 8, W, 4, '#ff0000') + [[6, 4], [24, 4], [6, 16], [24, 16]].map(function (p) { return r(p[0] - .5, p[1] - 2, 1, 4, '#ff0000') + r(p[0] - 2, p[1] - .5, 4, 1, '#ff0000'); }).join(''); },
    GH: function () { return hs(['#ce1126', '#fcd116', '#006b3f']) + star(15, 10, 2.8, BLK); },
    GM: function () { return hs(['#ce1126', WHT, '#0c1c8c', WHT, '#3a7728'], [6, 1, 4, 1, 6]); },
    GN: function () { return vs(['#ce1126', '#fcd116', '#009460']); },
    GP: function () { return F.FR(); },
    GQ: function () { return hs(['#3e9a00', WHT, '#e32118']) + poly('0,0 7,10 0,20', '#0073ce'); },
    GR: function () { return stripes(9, '#0d5eaf', WHT) + r(0, 0, 11.1, 11.1, '#0d5eaf') + r(4.45, 0, 2.2, 11.1, WHT) + r(0, 4.45, 11.1, 2.2, WHT); },
    GW: function () { return hs(['#fcd116', '#009e49']) + r(0, 0, 10, H, '#ce1126') + star(5, 10, 2.6, BLK); },
    HN: function () { return hs(['#0073cf', WHT, '#0073cf']) + star(15, 10, 1, '#0073cf') + star(11, 8.5, .8, '#0073cf') + star(19, 8.5, .8, '#0073cf') + star(11, 11.5, .8, '#0073cf') + star(19, 11.5, .8, '#0073cf'); },
    HR: function () {
      let ch = '';
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) ch += r(12.5 + i * 1, 5 + j * 1.2, 1, 1.2, (i + j) % 2 ? WHT : '#ff0000');
      return hs(['#ff0000', WHT, '#171796']) + r(12.2, 4.7, 5.6, 6.6, '#ff0000') + ch;
    },
    HT: function () { return hs(['#00209f', '#d21034']) + r(11.5, 7, 7, 6, WHT) + circ(15, 10, 1.6, '#016a16'); },
    HU: function () { return hs(['#ce2939', WHT, '#477050']); },
    IE: function () { return vs(['#169b62', WHT, '#ff883e']); },
    IL: function () {
      return r(0, 0, W, H, WHT) + r(0, 2.5, W, 2.4, '#0038b8') + r(0, 15.1, W, 2.4, '#0038b8') +
        '<polygon points="15,6.4 18.1,11.8 11.9,11.8" fill="none" stroke="#0038b8" stroke-width=".9"/><polygon points="15,13.6 18.1,8.2 11.9,8.2" fill="none" stroke="#0038b8" stroke-width=".9"/>';
    },
    IQ: function () { return hs(['#ce1126', WHT, BLK]) + star(10, 10, 1.2, '#007a3d') + star(15, 10, 1.2, '#007a3d') + star(20, 10, 1.2, '#007a3d'); },
    IS: function () { return nordic('#02529c', WHT, '#dc1e35'); },
    IT: function () { return vs(['#009246', WHT, '#ce2b37']); },
    JM: function () { return r(0, 0, W, H, '#009b3a') + poly('0,0 13,10 0,20', BLK) + poly('30,0 17,10 30,20', BLK) + line(0, 0, W, H, '#fed100', 3) + line(W, 0, 0, H, '#fed100', 3); },
    JO: function () { return hs([BLK, WHT, '#007a3d']) + poly('0,0 14,10 0,20', '#ce1126') + star(5, 10, 1.4, WHT); },
    JP: function () { return r(0, 0, W, H, WHT) + circ(15, 10, 5.4, '#bc002d'); },
    KE: function () { return hs([BLK, WHT, '#bb0000', WHT, '#006600'], [6, 1, 6, 1, 6]) + '<ellipse cx="15" cy="10" rx="3" ry="6" fill="#bb0000" stroke="#000" stroke-width=".6"/>'; },
    KR: function () {
      return r(0, 0, W, H, WHT) + '<path d="M11 10 A4 4 0 0 1 19 10 A2 2 0 0 1 15 10 A2 2 0 0 0 11 10Z" fill="#cd2e3a"/><path d="M11 10 A2 2 0 0 0 15 10 A2 2 0 0 1 19 10 A4 4 0 0 1 11 10Z" fill="#0047a0"/>' +
        [[5, 4.5, 35], [25, 4.5, -35], [5, 15.5, -35], [25, 15.5, 35]].map(function (t) { return '<g transform="translate(' + t[0] + ' ' + t[1] + ') rotate(' + t[2] + ')">' + r(-2.5, -1.8, 5, .8, BLK) + r(-2.5, -.4, 5, .8, BLK) + r(-2.5, 1, 5, .8, BLK) + '</g>'; }).join('');
    },
    LB: function () { return hs(['#ed1c24', WHT, '#ed1c24'], [1, 2, 1]) + poly('15,6 19,13 11,13', '#00a651'); },
    LT: function () { return hs(['#fdb913', '#006a44', '#c1272d']); },
    LU: function () { return hs(['#ed2939', WHT, '#00a1de']); },
    LV: function () { return hs(['#9e3039', WHT, '#9e3039'], [2, 1, 2]); },
    MA: function () { return r(0, 0, W, H, '#c1272d') + '<polygon points="15,5.6 16.3,9.4 20.2,9.4 17,11.7 18.2,15.4 15,13.1 11.8,15.4 13,11.7 9.8,9.4 13.7,9.4" fill="none" stroke="#006233" stroke-width=".9"/>'; },
    ME: function () { return r(0, 0, W, H, '#c40308') + '<rect x=".7" y=".7" width="28.6" height="18.6" fill="none" stroke="#d4af37" stroke-width="1.4"/>' + circ(15, 10, 3.4, '#d4af37'); },
    MK: function () { let o = r(0, 0, W, H, '#ce2028'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o += line(15, 10, 15 + Math.cos(a) * 18, 10 + Math.sin(a) * 18, '#f9d616', 2.2); } return o + circ(15, 10, 3.2, '#f9d616'); },
    ML: function () { return vs(['#14b53a', '#fcd116', '#ce1126']); },
    MQ: function () { return F.FR(); },
    MR: function () { return r(0, 0, W, H, '#00a95c') + r(0, 0, W, 3, '#d01c1f') + r(0, 17, W, 3, '#d01c1f') + '<path d="M10 9 A5 5 0 0 0 20 9 A5 4 0 0 1 10 9Z" fill="#ffd700"/>' + star(15, 7.5, 1.5, '#ffd700'); },
    MX: function () { return vs(['#006847', WHT, '#ce1126']) + circ(15, 10, 2.6, '#8c6a2f') + '<path d="M12.6 11 Q15 13.5 17.4 11" stroke="#006847" stroke-width=".8" fill="none"/>'; },
    MY: function () { return stripes(14, '#cc0001', WHT) + r(0, 0, 15, 11.4, '#010066') + crescent(6, 5.7, 3.6, '#ffcc00', '#010066', 1.2) + star(10.6, 5.7, 1.8, '#ffcc00'); },
    MZ: function () { return hs(['#007168', WHT, BLK, WHT, '#fce100'], [6, 1, 6, 1, 6]) + poly('0,0 12,10 0,20', '#d21034') + star(4.5, 10, 2.4, '#fce100'); },
    NE: function () { return hs(['#e05206', WHT, '#0db02b']) + circ(15, 10, 2.2, '#e05206'); },
    NG: function () { return vs(['#008751', WHT, '#008751']); },
    NL: function () { return hs(['#ae1c28', WHT, '#21468b']); },
    NO: function () { return nordic('#ba0c2f', WHT, '#00205b'); },
    NZ: function () { return r(0, 0, W, H, '#00247d') + canton(union()) + star(22, 5, 1.4, '#cc142b') + star(25.5, 9, 1.4, '#cc142b') + star(19, 10, 1.3, '#cc142b') + star(22, 15.5, 1.5, '#cc142b'); },
    PA: function () { return r(0, 0, 15, 10, WHT) + r(15, 0, 15, 10, '#da121a') + r(0, 10, 15, 10, '#072357') + r(15, 10, 15, 10, WHT) + star(7.5, 5, 2.2, '#072357') + star(22.5, 15, 2.2, '#da121a'); },
    PE: function () { return vs(['#d91023', WHT, '#d91023']); },
    PL: function () { return hs([WHT, '#dc143c']); },
    PR: function () { return stripes(5, '#ed0000', WHT) + poly('0,0 13,10 0,20', '#0050f0') + star(4.6, 10, 2.4, WHT); },
    PT: function () { return vs(['#006600', '#ff0000'], [2, 3]) + circ(12, 10, 3.8, '#ffcc00') + circ(12, 10, 2.4, '#ff0000') + r(10.9, 8.4, 2.2, 3, WHT); },
    PY: function () { return hs(['#d52b1e', WHT, '#0038a8']) + '<circle cx="15" cy="10" r="2.3" fill="none" stroke="#888" stroke-width=".5"/>' + star(15, 10, 1, '#fedf00'); },
    QA: function () { let o = r(0, 0, W, H, '#8a1538') + r(0, 0, 8, H, WHT); for (let i = 0; i < 9; i++) o += poly('8,' + (i * H / 9).toFixed(2) + ' 11,' + ((i + .5) * H / 9).toFixed(2) + ' 8,' + ((i + 1) * H / 9).toFixed(2), WHT); return o; },
    RO: function () { return vs(['#002b7f', '#fcd116', '#ce1126']); },
    RS: function () { return hs(['#c6363c', '#0c4076', WHT]) + r(8, 5, 5, 7, '#c6363c') + r(10, 6, 1, 5, WHT) + r(8.8, 8, 3.4, 1, WHT); },
    RU: function () { return hs([WHT, '#0039a6', '#d52b1e']); },
    SA: function () { return r(0, 0, W, H, '#006c35') + r(8, 6, 14, 1.4, WHT) + r(8, 8.4, 11, 1, WHT) + r(9, 13, 13, 1, WHT); },
    SE: function () { return nordic('#006aa7', '#fecc00'); },
    SI: function () { return hs([WHT, '#0000ff', '#ff0000']) + '<path d="M6 3.5 H11 V8.5 Q11 11 8.5 12 Q6 11 6 8.5Z" fill="#0000ff" stroke="#ff0000" stroke-width=".5"/>'; },
    SK: function () { return hs([WHT, '#0b4ea2', '#ee1c25']) + '<path d="M6.5 4 H13.5 V10.5 Q13.5 14 10 15.5 Q6.5 14 6.5 10.5Z" fill="#ee1c25" stroke="#fff" stroke-width=".7"/>' + r(9.5, 6, 1, 6.5, WHT) + r(8, 7.5, 4, .9, WHT) + r(7.5, 9.5, 5, .9, WHT); },
    SL: function () { return hs(['#1eb53a', WHT, '#0072c6']); },
    SN: function () { return vs(['#00853f', '#fdef42', '#e31b23']) + star(15, 10, 2.6, '#00853f'); },
    SR: function () { return hs(['#377e3f', WHT, '#b40a2d', WHT, '#377e3f'], [2, 1, 4, 1, 2]) + star(15, 10, 2.6, '#ecc81d'); },
    SV: function () { return hs(['#0047ab', WHT, '#0047ab']) + circ(15, 10, 1.8, '#ffcc00') + circ(15, 10, 1.1, '#0a7a3a'); },
    SY: function () { return hs(['#ce1126', WHT, BLK]) + star(11.5, 10, 1.6, '#007a3d') + star(18.5, 10, 1.6, '#007a3d'); },
    TG: function () { return stripes(5, '#006a4e', '#ffce00') + r(0, 0, 12, 12, '#d21034') + star(6, 6, 3, WHT); },
    TN: function () { return r(0, 0, W, H, '#e70013') + circ(15, 10, 5, WHT) + crescent(15, 10, 3.6, '#e70013', WHT, 1.1) + star(16.4, 10, 1.6, '#e70013'); },
    TR: function () { return r(0, 0, W, H, '#e30a17') + crescent(12, 10, 5, WHT, '#e30a17', 1.4) + star(17.5, 10, 2.2, WHT); },
    TZ: function () { return poly('0,0 30,0 0,20', '#1eb53a') + poly('30,0 30,20 0,20', '#00a3dd') + line(0, 20, 30, 0, '#fcd116', 6) + line(0, 20, 30, 0, BLK, 3.8); },
    UA: function () { return hs(['#0057b7', '#ffd700']); },
    US: function () { let o = stripes(13, '#b22234', WHT) + r(0, 0, 12, 10.8, '#3c3b6e'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) o += circ(1.8 + i * 2.8, 1.8 + j * 3.5, .55, WHT); return o; },
    UY: function () { return stripes(9, WHT, '#0038a8') + r(0, 0, 11.1, 11.1, WHT) + circ(5.5, 5.5, 3, '#fcd116') + circ(5.5, 5.5, 1.7, '#e6a817'); },
    UZ: function () { return hs(['#0099b5', '#ce1126', WHT, '#ce1126', '#1eb53a'], [6, .6, 6, .6, 6]) + crescent(4.5, 3.4, 2.2, WHT, '#0099b5', .9); },
    VE: function () { let o = hs(['#ffcc00', '#00247d', '#cf142b']); for (let i = 0; i < 8; i++) { const a = Math.PI * (1.15 + i * 0.1); o += star(15 + Math.cos(a) * 5, 12.5 + Math.sin(a) * 5, .7, WHT); } return o; },
    XK: function () { return r(0, 0, W, H, '#244aa5') + poly('11,8 14,6 18,7 20,10 18,14 14,15 12,12', '#d0a650') + [8, 11.5, 15, 18.5, 22].map(function (x) { return star(x, 4, .8, WHT); }).join(''); },
    ZA: function () { return r(0, 0, W, 10, '#e03c31') + r(0, 10, W, 10, '#001489') + poly('0,0 4,0 15,7.5 30,7.5 30,12.5 15,12.5 4,20 0,20', WHT) + poly('0,1.8 2,0 4.5,0 16,8.3 30,8.3 30,11.7 16,11.7 4.5,20 2,20 0,18.2', '#007749') + poly('0,4 9,10 0,16', '#ffb81c') + poly('0,5.4 7,10 0,14.6', BLK); },
    ZM: function () { return r(0, 0, W, H, '#198a00') + r(18, 8, 4, 12, '#de2010') + r(22, 8, 4, 12, BLK) + r(26, 8, 4, 12, '#ef7d00') + circ(24, 4.5, 1.6, '#ef7d00'); }
  };

  const cache = {};
  function svg(code) {
    if (cache[code] != null) return cache[code];
    const fn = F[code];
    cache[code] = fn ? '<svg viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">' + fn() + '</svg>' : '';
    return cache[code];
  }

  // emoji de bandeira → código (BR, AR… ou GBENG/GBSCT/GBWLS)
  const RE = /\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF]|🏴(?:\uDB40[\uDC61-\uDC7A])+󠁿/g;
  function codeOf(em) {
    const cps = Array.from(em).map(function (c) { return c.codePointAt(0); });
    if (cps[0] === 0x1F3F4) return cps.slice(1, -1).map(function (c) { return String.fromCharCode(c - 0xE0000); }).join('').toUpperCase();
    return cps.map(function (c) { return String.fromCharCode(c - 0x1F1E6 + 65); }).join('');
  }
  function html(code, title) { const s = svg(code); return s ? '<span class="flag" title="' + (title || code) + '">' + s + '</span>' : ''; }

  // Troca emojis de bandeira em todos os nós de texto dentro de root
  function swap(root) {
    if (!root || !document.createTreeWalker) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        const p = n.parentNode;
        if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA' || p.nodeName === 'TITLE') return NodeFilter.FILTER_REJECT;
        RE.lastIndex = 0;
        return RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    const nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(function (n) {
      // <option> não aceita desenho: tira o emoji para não sobrar "AR Argentina" no Windows
      if (n.parentNode.nodeName === 'OPTION' || n.parentNode.nodeName === 'OPTGROUP') { RE.lastIndex = 0; n.nodeValue = n.nodeValue.replace(RE, '').replace(/^\s+/, ''); return; }
      const frag = document.createDocumentFragment(), txt = n.nodeValue;
      let last = 0, m;
      RE.lastIndex = 0;
      while ((m = RE.exec(txt))) {
        const code = codeOf(m[0]), s = svg(code);
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        if (s) {
          const sp = document.createElement('span');
          sp.className = 'flag'; sp.title = code.replace(/^GB(?=ENG|SCT|WLS)/, ''); sp.innerHTML = s;
          frag.appendChild(sp);
        } else frag.appendChild(document.createTextNode(m[0]));
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }

  if (typeof document !== 'undefined') {
    const start = function () {
      swap(document.body);
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType === 1) swap(n);
            else if (n.nodeType === 3 && n.parentNode) swap(n.parentNode);
          });
          if (m.type === 'characterData' && m.target.parentNode) swap(m.target.parentNode);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }

  AT.ui = AT.ui || {};
  AT.ui.flags = { svg: svg, html: html, codeOf: codeOf, swap: swap, codes: Object.keys(F) };
})(window.AT = window.AT || {});
