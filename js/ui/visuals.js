/* Visuais gerados em SVG: camisas com o padrão de cada clube, bolinhas da partida e gráficos.
   Tudo é desenhado a partir das cores de cada clube, então é sempre igual para o mesmo time.
*/
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, esc = UI.esc;
  let uid = 0;

  // Padrão de camisa dos clubes da Série A (listras, faixas, lisa…). Demais clubes: escolhido pelo hash.
  const STYLE = {
    botafogo: ['vstripes', '#111111', '#ffffff'], flamengo: ['hoops', '#c8102e', '#111111'], palmeiras: ['plain', '#006437', '#ffffff'],
    fluminense: ['vstripes3', '#7a1e3c', '#ffffff', '#00613c'], corinthians: ['plain', '#ffffff', '#111111'],
    'sao-paulo': ['bands', '#ffffff', '#e30613', '#111111'], 'atletico-mg': ['vstripes', '#111111', '#ffffff'], cruzeiro: ['plain', '#003da5', '#ffffff'],
    internacional: ['plain', '#d50000', '#ffffff'], gremio: ['vstripes3', '#0d80bf', '#111111', '#ffffff'], vasco: ['sash', '#111111', '#ffffff'],
    bahia: ['vstripes3', '#004b93', '#ffffff', '#e30613'], santos: ['plain', '#ffffff', '#111111'], bragantino: ['plain', '#ffffff', '#d40028'],
    'athletico-pr': ['vstripes', '#c8102e', '#111111'], coritiba: ['band', '#ffffff', '#00543c'], vitoria: ['hoops', '#e30613', '#111111'],
    mirassol: ['plain', '#f5c400', '#00843d'], remo: ['plain', '#0b1f4b', '#ffffff'], chapecoense: ['plain', '#00843d', '#ffffff']
  };
  const PATTERNS = ['plain', 'vstripes', 'hoops', 'sash', 'half', 'band', 'plain', 'vstripes'];

  function styleOf(club) {
    if (club._style) return club._style;
    let st = STYLE[club.id];
    if (!st) {
      const c = club.colors || ['#333', '#fff'];
      st = [PATTERNS[U.hashString(club.id) % PATTERNS.length], c[0], c[1]];
    }
    Object.defineProperty(club, '_style', { value: st, enumerable: false, configurable: true }); // não vai para o save
    return st;
  }
  function luminance(hex) {
    const h = String(hex).replace('#', '');
    const f = h.length === 3 ? h.split('').map(function (x) { return x + x; }).join('') : h;
    const r = parseInt(f.slice(0, 2), 16), g = parseInt(f.slice(2, 4), 16), b = parseInt(f.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function contrast(hex) { return luminance(hex) > 0.6 ? '#111111' : '#ffffff'; }

  // Preenche a área (w x h) com o padrão; usado no escudo e na camisa.
  function patternFill(st, w, h) {
    const k = st[0], a = st[1], b = st[2], c = st[3] || st[1];
    let out = '<rect width="' + w + '" height="' + h + '" fill="' + a + '"/>';
    if (k === 'vstripes' || k === 'vstripes3') {
      const n = 7, sw = w / n, cols = k === 'vstripes3' ? [a, b, c] : [a, b];
      for (let i = 0; i < n; i++) out += '<rect x="' + (i * sw).toFixed(2) + '" width="' + (sw + .3).toFixed(2) + '" height="' + h + '" fill="' + cols[i % cols.length] + '"/>';
    } else if (k === 'hoops') {
      const n = 6, sh = h / n;
      for (let i = 1; i < n; i += 2) out += '<rect y="' + (i * sh).toFixed(2) + '" width="' + w + '" height="' + (sh + .3).toFixed(2) + '" fill="' + b + '"/>';
    } else if (k === 'sash') {
      out += '<path d="M' + (-w * .1) + ' ' + (h * .12) + ' L' + (w * .18) + ' ' + (-h * .05) + ' L' + (w * 1.1) + ' ' + (h * .82) + ' L' + (w * .82) + ' ' + (h * 1.05) + 'Z" fill="' + b + '"/>';
    } else if (k === 'half') {
      out += '<rect x="' + w / 2 + '" width="' + w / 2 + '" height="' + h + '" fill="' + b + '"/>';
    } else if (k === 'band') {
      out += '<rect y="' + h * .38 + '" width="' + w + '" height="' + h * .2 + '" fill="' + b + '"/>';
    } else if (k === 'bands') {
      out += '<rect y="' + h * .34 + '" width="' + w + '" height="' + h * .13 + '" fill="' + b + '"/><rect y="' + h * .47 + '" width="' + w + '" height="' + h * .13 + '" fill="' + c + '"/>';
    }
    return out;
  }

  // Camisa com o padrão do clube (goleiro usa uma cor própria) e o número/sigla no peito.
  function shirtSvg(club, size, label, gk) {
    size = size || 44;
    const st = gk ? ['plain', '#1f9d55', '#111111'] : styleOf(club), id = 'sh' + (++uid);
    const body = 'M14 4 L20 7 Q24 9 28 7 L34 4 L44 11 L39 20 L35 17.5 V44 H13 V17.5 L9 20 L4 11 Z';
    const fg = st[0] === 'plain' || st[0] === 'band' || st[0] === 'bands' ? contrast(st[1]) : '#ffffff';
    return '<svg class="shirt" viewBox="0 0 48 48" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<defs><clipPath id="' + id + '"><path d="' + body + '"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')">' + patternFill(st, 48, 48) + '<path d="M0 0H48V48H0Z" fill="url(#shade)" opacity=".5"/></g>' +
      '<path d="' + body + '" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="1.2"/>' +
      '<path d="M20 7 Q24 11 28 7" fill="none" stroke="' + (st[2] || '#fff') + '" stroke-width="1.6"/>' +
      (label != null ? '<text x="24" y="33" text-anchor="middle" font-size="' + (String(label).length > 2 ? 10 : 15) + '" font-weight="900" fill="' + fg + '" stroke="' + (fg === '#ffffff' ? 'rgba(0,0,0,.8)' : 'rgba(255,255,255,.85)') + '" stroke-width="3.2" paint-order="stroke" font-family="inherit">' + esc(label) + '</text>' : '') +
      '</svg>';
  }

  // degradê usado nas camisas (definido uma vez no documento)
  if (typeof document !== 'undefined' && !document.getElementById('vis-defs')) {
    const d = document.createElement('div');
    d.innerHTML = '<svg id="vis-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      '<linearGradient id="shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>' +
      '</defs></svg>';
    document.body.appendChild(d.firstChild);
  }

  // fundo CSS com o padrão da camisa (bolinhas dos jogadores na partida)
  function kitCss(club) {
    const st = styleOf(club), a = st[1], b = st[2], c = st[3] || st[1];
    switch (st[0]) {
      case 'vstripes': return 'repeating-linear-gradient(90deg,' + a + ' 0 3px,' + b + ' 3px 6px)';
      case 'vstripes3': return 'linear-gradient(90deg,' + a + ' 0 33%,' + b + ' 33% 66%,' + c + ' 66%)';
      case 'hoops': return 'repeating-linear-gradient(0deg,' + a + ' 0 3px,' + b + ' 3px 6px)';
      case 'sash': return 'linear-gradient(135deg,' + a + ' 38%,' + b + ' 38% 62%,' + a + ' 62%)';
      case 'half': return 'linear-gradient(90deg,' + a + ' 50%,' + b + ' 50%)';
      case 'band': return 'linear-gradient(180deg,' + a + ' 38%,' + b + ' 38% 62%,' + a + ' 62%)';
      case 'bands': return 'linear-gradient(180deg,' + a + ' 34%,' + b + ' 34% 50%,' + c + ' 50% 66%,' + a + ' 66%)';
      default: return a;
    }
  }

  // ---------- Gráfico de linha em SVG ----------
  // opts: series [{pts: [[x, y]], color, dash, label, area, dots}], xMin, xMax, yMin, yMax, invert (1 no topo),
  // w, h, yTicks [valores], xTicks [{x, label}], bands [{y1, y2, color, label}], yFmt, marks [{x, y, label, color}]
  function lineChart(o) {
    const W = o.w || 560, H = o.h || 180, L = o.padL || 34, Rr = 12, T = 12, B = 24;
    const pw = W - L - Rr, ph = H - T - B;
    const X = function (x) { return L + (x - o.xMin) / Math.max(1e-9, o.xMax - o.xMin) * pw; };
    const Y = function (y) { const t = (y - o.yMin) / Math.max(1e-9, o.yMax - o.yMin); return T + (o.invert ? t : 1 - t) * ph; };
    const fmt = o.yFmt || function (v) { return v; };
    let g = '';
    (o.bands || []).forEach(function (b) {
      const y1 = Y(b.y1), y2 = Y(b.y2);
      g += '<rect x="' + L + '" y="' + Math.min(y1, y2).toFixed(1) + '" width="' + pw + '" height="' + Math.abs(y2 - y1).toFixed(1) + '" fill="' + b.color + '"/>';
      if (b.label) g += '<text x="' + (W - Rr - 4) + '" y="' + (Math.min(y1, y2) + 10).toFixed(1) + '" text-anchor="end" font-size="9" fill="rgba(255,255,255,.45)">' + esc(b.label) + '</text>';
    });
    (o.yTicks || []).forEach(function (v) {
      const y = Y(v).toFixed(1);
      g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y + '" y2="' + y + '" stroke="rgba(255,255,255,.07)"/>' +
        '<text x="' + (L - 6) + '" y="' + (+y + 3) + '" text-anchor="end" font-size="9.5" fill="rgba(255,255,255,.45)">' + esc(fmt(v)) + '</text>';
    });
    (o.xTicks || []).forEach(function (t) {
      g += '<text x="' + X(t.x).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="9.5" fill="rgba(255,255,255,.45)">' + esc(t.label) + '</text>';
    });
    (o.series || []).forEach(function (sr, si) {
      if (!sr.pts.length) return;
      const d = sr.pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
      if (sr.area) {
        const gid = 'lc' + (++uid);
        g += '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sr.color + '" stop-opacity=".32"/><stop offset="1" stop-color="' + sr.color + '" stop-opacity="0"/></linearGradient></defs>' +
          '<path d="' + d + ' L' + X(sr.pts[sr.pts.length - 1][0]).toFixed(1) + ' ' + (T + ph) + ' L' + X(sr.pts[0][0]).toFixed(1) + ' ' + (T + ph) + 'Z" fill="url(#' + gid + ')"/>';
      }
      g += '<path class="lc-line" d="' + d + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.width || 2.2) + '" stroke-linejoin="round" stroke-linecap="round"' +
        (sr.dash ? ' stroke-dasharray="' + sr.dash + '"' : '') + (sr.opacity ? ' opacity="' + sr.opacity + '"' : '') + '/>';
      if (sr.dots !== false) {
        const last = sr.pts[sr.pts.length - 1];
        g += '<circle cx="' + X(last[0]).toFixed(1) + '" cy="' + Y(last[1]).toFixed(1) + '" r="4" fill="' + sr.color + '" stroke="#111" stroke-width="1.5"/>';
        if (sr.lastLabel) g += '<text x="' + (X(last[0]) - 7).toFixed(1) + '" y="' + (Y(last[1]) - 8).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="800" fill="' + sr.color + '">' + esc(sr.lastLabel) + '</text>';
      }
    });
    (o.marks || []).forEach(function (m) {
      g += '<g><circle cx="' + X(m.x).toFixed(1) + '" cy="' + Y(m.y).toFixed(1) + '" r="5" fill="#111" stroke="' + (m.color || '#fff') + '" stroke-width="2"><title>' + esc(m.label || '') + '</title></circle>' +
        (m.text ? '<text x="' + X(m.x).toFixed(1) + '" y="' + (Y(m.y) - 9).toFixed(1) + '" text-anchor="middle" font-size="9" fill="' + (m.color || '#fff') + '">' + esc(m.text) + '</text>' : '') + '</g>';
    });
    return '<svg class="lchart" viewBox="0 0 ' + W + ' ' + H + '" width="100%" aria-hidden="true">' + g + '</svg>';
  }

  UI.chart = lineChart;
  UI.shirt = shirtSvg;
  UI.vis = { kitCss: kitCss, shirtSvg: shirtSvg, styleOf: styleOf, contrast: contrast, luminance: luminance };
})(window.AT);
