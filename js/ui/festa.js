/* Comemoração: confete ao ser campeão e números que sobem animados ao abrir uma tela. */
(function (AT) {
  'use strict';
  const UI = AT.ui;
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Confete (canvas por cima de tudo, some sozinho) ----------
  function confetti(colors, ms) {
    if (reduce) return;
    ms = ms || 4200;
    const old = document.getElementById('confetti'); if (old) old.remove();
    const cv = document.createElement('canvas');
    cv.id = 'confetti';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const pal = (colors || []).concat(['#f5c542', '#ffe38a', '#c6f06a', '#ffffff']);
    const N = Math.min(220, Math.round(innerWidth / 6));
    const parts = [];
    for (let i = 0; i < N; i++) {
      const fromLeft = i % 2 === 0;
      parts.push({ x: fromLeft ? -10 : innerWidth + 10, y: innerHeight * (0.55 + Math.random() * 0.35),
        vx: (fromLeft ? 1 : -1) * (5 + Math.random() * 9), vy: -(9 + Math.random() * 10), g: 0.22 + Math.random() * 0.1,
        w: 6 + Math.random() * 6, h: 3 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
        c: pal[i % pal.length], delay: Math.random() * 500 });
    }
    const t0 = performance.now();
    function frame(now) {
      const t = now - t0;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(function (p) {
        if (t < p.delay) return;
        p.vy += p.g; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, Math.min(1, (ms - t) / 800));
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7)) + 1);
        ctx.restore();
      });
      if (t < ms && document.body.contains(cv)) requestAnimationFrame(frame); else cv.remove();
    }
    requestAnimationFrame(frame);
  }

  // Troféu desenhado (dourado, com brilho passando) para a tela de campeão
  function trophySvg() {
    return '<svg class="trophy-svg" viewBox="0 0 120 130" aria-hidden="true"><defs>' +
      '<linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".45" stop-color="#f2c544"/><stop offset="1" stop-color="#b8860b"/></linearGradient>' +
      '<linearGradient id="tshine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="tclip"><path d="M30 10 H90 V40 C90 62 76 74 60 76 C44 74 30 62 30 40 Z M54 76 H66 V96 H54Z M38 96 H82 L86 112 H34Z"/></clipPath></defs>' +
      '<path d="M30 18 C14 18 10 30 14 40 C18 50 28 54 34 54" fill="none" stroke="#d9a92c" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M90 18 C106 18 110 30 106 40 C102 50 92 54 86 54" fill="none" stroke="#d9a92c" stroke-width="6" stroke-linecap="round"/>' +
      '<g clip-path="url(#tclip)"><rect width="120" height="130" fill="url(#tg)"/><rect class="tshine" x="-60" y="0" width="40" height="130" fill="url(#tshine)" transform="skewX(-18)"/></g>' +
      '<rect x="28" y="112" width="64" height="12" rx="3" fill="#3a2a10"/><rect x="40" y="115" width="40" height="5" rx="2" fill="#d9a92c" opacity=".8"/>' +
      '<path d="M60 26 l4 8.5 9.3 1.3-6.7 6.5 1.6 9.2-8.2-4.4-8.2 4.4 1.6-9.2-6.7-6.5 9.3-1.3z" fill="#fff8d6" opacity=".85"/></svg>';
  }

  // chamada pelo modal de eventos quando o evento é de título
  function celebrate(club) {
    const cols = club && club.colors ? club.colors.slice(0, 2) : [];
    confetti(cols);
    setTimeout(function () { confetti(cols, 3000); }, 1600);
  }

  // ---------- Números que sobem ----------
  // Ao abrir uma tela, KPIs e contadores sobem de 0 até o valor (formatos: "37", "03", "8º", "53%", "€ 33,9 mi").
  const SEL = '.kpi, .budget-value, .sb-count';
  function countUp(root) {
    if (reduce || !root) return;
    root.querySelectorAll(SEL).forEach(function (el) {
      if (el.children.length) return;
      const txt = el.textContent.trim();
      const m = txt.match(/^(\D*?)(\d+(?:,\d+)?)(\D*)$/); // só um número no texto
      if (!m) return;
      const pre = m[1], raw = m[2], post = m[3];
      const dec = raw.indexOf(',') >= 0 ? raw.split(',')[1].length : 0;
      const target = parseFloat(raw.replace(',', '.'));
      if (!target) return;
      const pad = /^0\d/.test(raw) ? raw.length : 0;
      const t0 = performance.now(), dur = 650 + Math.min(500, target * 6);
      function fmt(v) {
        let s = dec ? v.toFixed(dec).replace('.', ',') : String(Math.round(v));
        if (pad) while (s.length < pad) s = '0' + s;
        return pre + s + post;
      }
      el.textContent = fmt(0);
      (function step(now) {
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(target * e);
        if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); else el.textContent = txt;
      })(t0);
    });
  }

  UI.festa = { confetti: confetti, celebrate: celebrate, trophySvg: trophySvg, countUp: countUp };
})(window.AT);
