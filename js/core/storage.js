/* Saves no navegador (localStorage), com versão de schema e exportação em JSON. */
(function (AT) {
  'use strict';
  const INDEX = 'at.saves';
  const PREFIX = 'at.save.';

  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  const memory = {}; // fallback se o navegador bloquear o armazenamento

  function getItem(k) { const l = ls(); try { return l ? l.getItem(k) : (memory[k] || null); } catch (e) { return memory[k] || null; } }
  function setItem(k, v) { const l = ls(); try { if (l) l.setItem(k, v); else memory[k] = v; return true; } catch (e) { memory[k] = v; return false; } }
  function removeItem(k) { const l = ls(); try { if (l) l.removeItem(k); } catch (e) { /* ignore */ } delete memory[k]; }

  // ---------- Formato compacto dos jogadores (o save tem ~2.000 atletas com as copas) ----------
  // Cada atleta vira uma linha; valores padrão (status ativo, fase regular, estatísticas zeradas, condição 100) são omitidos.
  const PK = ['id', 'name', 'short', 'pos', 'alt', 'age', 'value', 'ovr', 'ovrStart', 'nat', 'flag', 'clubId', 'status', 'form', 'recent', 'season', 'career', 'cond'];
  const STAT = ['j', 'tit', 'min', 'g', 'a', 'ca', 'cv', 'cs', 'ratingSum', 'sv', 'gs'];
  function packStats(o) {
    if (!o) return 0;
    const a = STAT.map(function (k) { return Math.round((o[k] || 0) * 100) / 100; });
    return a.every(function (v) { return v === 0; }) ? 0 : a;
  }
  function unpackStats(a) { const o = {}; STAT.forEach(function (k, i) { o[k] = a ? a[i] : 0; }); return o; }
  function packPlayer(p) {
    const row = [p.id, p.name, p.short === p.name ? 0 : p.short, p.pos, (p.alt || []).join(','), p.age, p.value, p.ovr,
      p.ovrStart === p.ovr || p.ovrStart == null ? 0 : p.ovrStart, p.nat, p.flag, p.clubId, p.status === 'ativo' ? 0 : p.status,
      p.form === 'regular' ? 0 : p.form, p.recent && p.recent.length ? p.recent : 0, packStats(p.season),
      JSON.stringify(p.career) === JSON.stringify(p.season) ? 1 : packStats(p.career),
      p.cond == null || p.cond >= 100 ? 0 : p.cond];
    const extra = {};
    let has = false;
    Object.keys(p).forEach(function (k) { if (PK.indexOf(k) < 0 && p[k] !== undefined) { extra[k] = p[k]; has = true; } });
    if (has) row.push(extra);
    return row;
  }
  function unpackPlayer(r) {
    const p = { id: r[0], name: r[1], short: r[2] || r[1], pos: r[3], alt: r[4] ? r[4].split(',') : [], age: r[5], value: r[6], ovr: r[7],
      ovrStart: r[8] || r[7], nat: r[9], flag: r[10], clubId: r[11], status: r[12] || 'ativo', form: r[13] || 'regular',
      recent: r[14] || [], season: unpackStats(r[15]), career: unpackStats(r[16] === 1 ? r[15] : r[16]), cond: r[17] || 100 };
    if (r[18]) Object.assign(p, r[18]);
    return p;
  }
  function pack(state) {
    const out = {};
    Object.keys(state).forEach(function (k) { if (k !== 'players') out[k] = state[k]; });
    out.packedPlayers = Object.keys(state.players).map(function (k) { return packPlayer(state.players[k]); });
    return JSON.stringify(out);
  }
  function unpack(obj) {
    if (obj && obj.packedPlayers) {
      obj.players = {};
      obj.packedPlayers.forEach(function (r) { const p = unpackPlayer(r); obj.players[p.id] = p; });
      delete obj.packedPlayers;
    }
    return obj;
  }

  function list() {
    try { return JSON.parse(getItem(INDEX) || '[]'); } catch (e) { return []; }
  }

  function migrate(state) {
    // ponto único para atualizar saves antigos quando o schema mudar
    if (!state.schema) state.schema = 1;
    if (state.schema < 2) {
      // v2: "Chega" passa a depender da janela da contratação (boughtIn).
      Object.keys(state.players).forEach(function (k) {
        const p = state.players[k];
        if (p.clubId !== state.clubId) return;
        if (p.boughtFor && !p.boughtIn) {
          if (p.status === 'chega') p.status = 'ativo';
          delete p.boughtFor; delete p.fromClub;
        }
      });
      state.schema = 2;
    }
    if (state.schema < 3) {
      // v3: copas continentais (clubes estrangeiros, vagas) e condição física.
      if (AT.cups) AT.cups.migrate(state);
      state.cupHistory = state.cupHistory || [];
      state.schema = 3;
    }
    if (state.schema < 4) {
      // v4: Copa do Brasil (a partir da próxima temporada) e clubes das Séries B, C e D.
      if (AT.cups) AT.cups.migrateCdb(state);
      state.schema = 4;
    }
    if (state.schema < 5) {
      // v5: mais clubes estrangeiros com elenco real (mercado internacional) e nome do técnico.
      if (AT.cups) AT.cups.migrateReal(state);
      if (state.coach === undefined) state.coach = null;
      (state.news || []).forEach(function (n) { if (!n.src && AT.press) n.src = AT.press.sourceFor(state, n.tag, n.title); });
      state.schema = 5;
    }
    if (state.schema < 6) {
      // v6: estaduais, Supercopa, Intercontinental e Mundial (começam na próxima temporada), clubes de outros
      // continentes (Premier League com elenco real) e mercado entre clubes da IA.
      if (AT.cups) { AT.cups.setupForeign(state); AT.cups.migrateReal(state); } // + Rosario Central, San Lorenzo, Argentinos e Universitario
      if (AT.world) AT.world.ensureWorld(state);
      state.schema = 6;
    }
    if (state.schema < 7) {
      // v7: elencos reais das grandes ligas europeias (planejadordeelencos.com.br) e brasileiros em outras ligas.
      if (AT.cups) { AT.cups.setupForeign(state); AT.cups.migrateReal(state); }
      state.schema = 7;
    }
    if (state.schema < 8) {
      // v8: jovens baratos que evoluíram ficavam presos em € 100 mil (arredondamento); revaloriza pela evolução na temporada
      Object.keys(state.players || {}).forEach(function (id) {
        const p = state.players[id];
        if (!p || p.age > 23 || p.value > 1.5e5 || !(p.ovr > p.ovrStart)) return;
        p.value = AT.gen.revalue(p, p.ovr - p.ovrStart);
      });
      state.schema = 8;
    }
    return state;
  }

  function save(state) {
    state.savedAt = new Date().toISOString();
    // compactado (LZ) no localStorage: um save cai de ~1,2 MB para algumas centenas de KB
    const json = pack(state);
    const ok = setItem(PREFIX + state.id, AT.lz ? 'lz:' + AT.lz.compressToUTF16(json) : json);
    const c = state.clubs[state.clubId];
    const meta = { id: state.id, name: state.name, coach: state.coach || null, clubId: state.clubId, clubName: c.name, year: state.year,
      season: state.seasonNumber, date: state.date, savedAt: state.savedAt };
    const idx = list().filter(function (m) { return m.id !== state.id; });
    idx.unshift(meta);
    setItem(INDEX, JSON.stringify(idx));
    return ok;
  }

  function load(id) {
    const raw = getItem(PREFIX + id);
    if (!raw) return null;
    try {
      const json = raw.slice(0, 3) === 'lz:' ? AT.lz.decompressFromUTF16(raw.slice(3)) : raw; // saves antigos estão em JSON puro
      return migrate(unpack(JSON.parse(json)));
    } catch (e) { return null; }
  }

  function remove(id) {
    removeItem(PREFIX + id);
    setItem(INDEX, JSON.stringify(list().filter(function (m) { return m.id !== id; })));
  }

  function exportJson(state) { return pack(state); }
  function importJson(text) {
    const st = migrate(unpack(JSON.parse(text)));
    if (!st || !st.clubs || !st.players || !st.fixtures) throw new Error('Arquivo de carreira inválido.');
    save(st);
    return st;
  }

  AT.storage = { list, save, load, remove, exportJson, importJson, pack, unpack, migrate };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
