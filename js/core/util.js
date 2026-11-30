/* Utilidades puras: RNG com semente, datas e formatação. Sem DOM. */
(function (AT) {
  'use strict';

  // ---------- RNG com semente (mulberry32) ----------
  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    let s = (typeof seed === 'string' ? hashString(seed) : seed) >>> 0;
    const next = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const rng = {
      next: next,
      float: function (a, b) { return a + (b - a) * next(); },
      int: function (a, b) { return a + Math.floor(next() * (b - a + 1)); },
      chance: function (p) { return next() < p; },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      normal: function (mean, sd) {
        const u = 1 - next(), v = next();
        return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      },
      weighted: function (items, weightFn) {
        let total = 0;
        const ws = items.map(function (it) { const w = Math.max(0, weightFn(it)); total += w; return w; });
        if (total <= 0) return items[Math.floor(next() * items.length)];
        let r = next() * total;
        for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
        return items[items.length - 1];
      },
      shuffle: function (arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          const t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      },
      state: function () { return s; }
    };
    return rng;
  }

  // ---------- Datas (ISO 'YYYY-MM-DD', sempre em UTC) ----------
  function toDate(iso) { return new Date(iso + 'T00:00:00Z'); }
  function toIso(d) { return d.toISOString().slice(0, 10); }
  function addDays(iso, n) { const d = toDate(iso); d.setUTCDate(d.getUTCDate() + n); return toIso(d); }
  function daysBetween(a, b) { return Math.round((toDate(b) - toDate(a)) / 86400000); }
  function weekday(iso) { return toDate(iso).getUTCDay(); } // 0 = domingo
  function isoYear(iso) { return parseInt(iso.slice(0, 4), 10); }
  function isoMonth(iso) { return parseInt(iso.slice(5, 7), 10); }
  function isoDay(iso) { return parseInt(iso.slice(8, 10), 10); }
  function makeIso(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const WEEKDAYS_SHORT = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MONTHS_SHORT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

  function fmtDateLong(iso) { // "Sábado, 06 de fevereiro"
    return WEEKDAYS[weekday(iso)] + ', ' + String(isoDay(iso)).padStart(2, '0') + ' de ' + MONTHS[isoMonth(iso) - 1];
  }
  function fmtDateBox(iso) { // "SÁBADO, 06 FEV"
    return WEEKDAYS[weekday(iso)].toUpperCase() + ', ' + String(isoDay(iso)).padStart(2, '0') + ' ' + MONTHS_SHORT[isoMonth(iso) - 1];
  }
  function fmtDateShort(iso) { // "06 fev"
    return String(isoDay(iso)).padStart(2, '0') + ' ' + MONTHS[isoMonth(iso) - 1].slice(0, 3);
  }

  // ---------- Dinheiro (moeda única: euro) ----------
  function fmtMoney(v) {
    const sign = v < 0 ? '-' : '';
    const a = Math.abs(v);
    if (a >= 1e6) return sign + '€ ' + (a / 1e6).toFixed(1).replace('.', ',') + ' mi';
    if (a >= 1e3) return sign + '€ ' + Math.round(a / 1e3) + ' mil';
    return sign + '€ ' + Math.round(a);
  }
  function fmtMoneyShort(v) { // "€4M" para os cards
    if (v >= 1e6) {
      const m = v / 1e6;
      return '€' + (m >= 10 ? Math.round(m) : m.toFixed(1).replace('.0', '').replace('.', ',')) + 'M';
    }
    return '€' + Math.round(v / 1e3) + 'K';
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function initials(name) {
    const parts = name.replace(/\./g, '').split(' ').filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }

  AT.util = {
    hashString, createRng, toDate, toIso, addDays, daysBetween, weekday, isoYear, isoMonth, isoDay, makeIso,
    WEEKDAYS, WEEKDAYS_SHORT, MONTHS, MONTHS_SHORT, fmtDateLong, fmtDateBox, fmtDateShort,
    fmtMoney, fmtMoneyShort, clamp, initials, deepClone
  };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
