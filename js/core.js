/* Moonlight Field Guide: small shared helpers (text, random, noise, saving). */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {});

  /* Title Case for everything the player reads. */
  MFG.T = s => String(s).replace(/(^|[\s\-\u2013\u2014("\u201c\u2018/])([a-z\u00e0-\u00fd])/g, (m, a, b) => a + b.toUpperCase());
  MFG.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  MFG.clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  MFG.lerp = (a, b, t) => a + (b - a) * t;
  MFG.smooth = (a, b, x) => { const t = MFG.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  MFG.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  MFG.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  MFG.rng = seed => {
    let a = seed >>> 0 || 1;
    const f = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (lo, hi) => lo + (hi - lo) * f();
    f.int = n => Math.floor(f() * n);
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    return f;
  };

  /* Value noise, 2D and 3D, plus fractal sums. */
  const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const hash3 = (x, y, z) => hash2(x + Math.imul(z, 1619), y + Math.imul(z, 31337));
  const sm = t => t * t * (3 - 2 * t);
  MFG.hash2 = hash2;
  MFG.noise2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  MFG.noise3 = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
      l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
  };
  MFG.fbm2 = (x, y, o) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < (o || 4); i++) { s += a * MFG.noise2(x, y); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; } return s / n; };

  /* ---------- Saving ---------- */
  const KEY = 'moonlight-field-guide-save'; MFG.apple = /^Apple/.test(navigator.vendor || ''); MFG.pad = MFG.apple && navigator.maxTouchPoints > 1; // an iPhone or iPad, also when an iPad says that it is a Mac
  /* played with fingers: an iPad with a trackpad or an Android tablet with a mouse may call its pointer "fine", but it is still no computer */
  MFG.touch = matchMedia('(pointer: coarse)').matches || MFG.pad || /Android/i.test(navigator.userAgent);
  /* where it is shown: inside another page, from its own icon on the Home Screen of a phone or tablet, or else in a browser tab */
  MFG.framed = window.MFG_FRAMED !== undefined ? window.MFG_FRAMED : (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  MFG.fromIcon = MFG.touch && !MFG.framed && (navigator.standalone === true || ['standalone', 'fullscreen'].some(m => matchMedia('(display-mode: ' + m + ')').matches));
  const fresh = () => ({
    v: 1, at: 0, wiped: 0, name: '', fox: '', started: false, seenHow: false,
    look: { cloak: 0, hair: 0, skin: 1, lantern: 0, fox: 0 },
    found: {}, stars: {}, pages: {}, places: {}, nights: {}, decor: {}, decorOff: {}, drops: 0, totalDrops: 0, spent: 0, finale: false,
    set: { clue: 3, shy: 2, night: 3, gfx: 'auto', music: 0.75, sfx: 0.8, all: false, flip: false }
  });
  let mem = null, last = '';
  const plain = s => JSON.stringify(Object.assign({}, s, { at: 0 }));
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  /* A damaged or half-written save is repaired, so it can never stop the guide from opening. */
  const tidy = f => {
    const n = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d), S = f.set, F = fresh();
    for (const k of ['clue', 'shy', 'night']) S[k] = Math.round(n(S[k], 1, 5, F.set[k]));
    for (const k of ['music', 'sfx']) S[k] = n(S[k], 0, 1, F.set[k]); S.all = S.all === true; S.flip = S.flip === true; if (!['auto', 'low', 'med', 'high', 'ultra'].includes(S.gfx)) S.gfx = 'auto';
    for (const k in F.look) if (!Number.isInteger(f.look[k]) || !MFG.LOOKS[k][f.look[k]]) f.look[k] = F.look[k];
    for (const k of ['found', 'stars', 'pages', 'places', 'nights', 'decor', 'decorOff']) for (const id of Object.keys(f[k])) { const v = n(+f[k][id], 0, 99999, 0); if (v > 0) f[k][id] = v; else delete f[k][id]; }
    if (MFG.ANIMAL) for (const k of ['found', 'stars']) for (const id of Object.keys(f[k])) if (!MFG.ANIMAL[id]) delete f[k][id];
    for (const k of ['drops', 'totalDrops', 'spent']) f[k] = Math.round(n(f[k], 0, 1e7, 0)); for (const k of ['at', 'wiped']) f[k] = n(f[k], 0, 1e14, 0);
    f.name = f.name.slice(0, 14); f.fox = f.fox.slice(0, 12); return f;
  };
  MFG.loadSave = () => {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = mem; }
    const f = fresh();
    if (d && typeof d === 'object') {
      for (const k in f) if (d[k] !== undefined && d[k] !== null && typeof d[k] === typeof f[k]) f[k] = (typeof f[k] === 'object') ? Object.assign(f[k], d[k]) : d[k];
    }
    MFG.save = tidy(f); last = plain(f);
    return f;
  };
  /* Two open tabs share one guide: whatever the other one saved is joined in before this one writes. */
  MFG.keep = () => { const o = read(); if (o && MFG.cloud) MFG.cloud.join(o); mem = MFG.save; last = plain(mem); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* private mode: keep playing from memory */ } if (MFG.pocket) MFG.pocket.touch(); };
  /* A change is always newer than what it was based on, even if the clock of this device is wrong. Small things (a moondrop) may wait
     a little before they go to the account, but the next big thing (an animal) takes them along at once. */
  MFG.store = small => { const S = MFG.save, moved = plain(S) !== last; if (moved) S.at = Math.max(Date.now(), S.at + 1); MFG.keep(); if (MFG.cloud) MFG.cloud.touch(small ? 15000 : 2500, moved); };
  addEventListener('storage', e => { if (e.key === KEY && e.newValue && MFG.save && MFG.cloud) { const o = read(); if (o && MFG.cloud.join(o)) last = plain(MFG.save); } });
  MFG.wipe = () => { const was = MFG.save ? MFG.save.at : 0; try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ } mem = null; MFG.loadSave(); MFG.save.wiped = MFG.save.at = Math.max(Date.now(), was + 1); last = ''; };

  MFG.homeCount = () => Object.keys(MFG.save.found).filter(id => MFG.ANIMAL[id] && MFG.save.found[id] > 0).length;
  MFG.habCount = h => MFG.ANIMALS.filter(a => a.hab === h && MFG.save.found[a.id] > 0).length;
  MFG.unlocked = h => MFG.save.set.all || MFG.homeCount() >= MFG.HABITATS.find(x => x.id === h).unlock;
  /* Every real day, one open habitat has a full moon, and moondrops count double there. */
  MFG.fullMoon = () => { const d = new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5), o = MFG.HABITATS.filter(h => MFG.unlocked(h.id)); return o[day % o.length].id; };
  MFG.rank = () => { const n = MFG.homeCount(); let r = MFG.RANKS[0][1]; MFG.RANKS.forEach(([k, name]) => { if (n >= k) r = name; }); return r; };

  /* Looks: shown to the player as icons only. */
  MFG.LOOKS = {
    cloak: ['#7b3fd0', '#b03a8c', '#3f55c9', '#2f8f86', '#c4553a', '#e8d9ff'],
    hair: ['#5a3222', '#1d1620', '#a8642c', '#e3b567', '#c24a2a', '#8f6bdc'],
    skin: ['#ffe0c8', '#f2c09a', '#d79a6c', '#a9693f', '#7a4629', '#4f2c1c'],
    lantern: ['#ffb765', '#d79bff', '#ff8fc0', '#7fe9ff', '#8dffb0', '#fff0c8', '#ff7f6a'],
    fox: ['#e0702c', '#cfd2e6', '#f7f3ff', '#a987f0', '#4a3f58', '#f0b25a']
  };
  /* Lantern colors after the first are earned by completing a habitat, in habitat order. */
  MFG.lanternOpen = i => i === 0 || MFG.habCount(MFG.HABITATS[i - 1].id) >= 5;
})();
