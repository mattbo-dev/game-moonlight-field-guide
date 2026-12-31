/* Moonlight Field Guide: a second copy of the guide, kept where a cleared browser cannot lose it.
   On the hosted page every player has a private space that belongs to their own account. The guide is saved there as well,
   so the animals are still home tomorrow, and on another device too. Anywhere else this file quietly does nothing. */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {}), C = (MFG.cloud = { on: false, changed: null });
  const num = v => (typeof v === 'number' && isFinite(v) ? v : 0), born = performance.now();
  const canon = v => (v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => k + ':' + canon(v[k])).join() + '}' : JSON.stringify(v));
  const cost = decor => MFG.DECOR.reduce((n, d) => n + (decor[d.id] ? d.cost : 0), 0);
  const MOST = { found: 9, stars: 3, pages: 1, places: 1, nights: 99999, decor: 1 };
  let ref = null, sure = false, busy = false, dirty = false, timer = 0, fails = 0, sent = '', done;
  const settled = new Promise(r => { done = r; });

  /* Join another copy into this one. Nothing she has found is ever lost. Returns true if this copy changed. */
  C.join = o => {
    if (!MFG.save) MFG.loadSave(); const S = MFG.save; if (!o || typeof o !== 'object' || o.v !== 1 || num(o.at) < num(S.wiped)) return false;
    const was = canon(S), older = num(S.at) < num(o.wiped), mine = S.started && !older, theirs = older || num(o.at) > num(S.at) || (!S.started && o.started === true), purse = Math.max(0, num((num(o.at) > num(S.at) ? o : S).drops));
    if (older) { for (const k of [...Object.keys(MOST), 'decorOff']) S[k] = {}; Object.assign(S, { name: '', fox: '', started: false, seenHow: false, drops: 0, totalDrops: 0, spent: 0, finale: false }); }
    for (const k in MOST) { const a = o[k]; if (a && typeof a === 'object') for (const id of Object.keys(a).slice(0, 300)) { const v = Math.min(MOST[k], num(+a[id])); if (!(id in Object.prototype) && v > num(S[k][id])) S[k][id] = v; } }
    if (typeof o.name === 'string' && (theirs || !S.name)) S.name = o.name.slice(0, 14);
    if (typeof o.fox === 'string' && (theirs || !S.fox)) S.fox = o.fox.slice(0, 12);
    if (theirs) {
      for (const k in S.look) { const i = num(o.look && o.look[k]); if (MFG.LOOKS[k] && MFG.LOOKS[k][i]) S.look[k] = i; }
      S.decorOff = {}; for (const id in o.decorOff || {}) if (S.decor[id] && o.decorOff[id]) S.decorOff[id] = o.decorOff[id];
      /* sliders and volume come along to a new device, but graphics always fit the device itself */
      if (!mine && o.set) for (const k in S.set) if (k !== 'gfx' && typeof o.set[k] === typeof S.set[k]) S.set[k] = o.set[k];
    }
    /* moondrops: everything earned, less everything spent. After shopping on two devices she keeps both treasures and the newer purse. */
    S.spent = Math.round(Math.max(num(S.spent), num(o.spent))); const paid = cost(S.decor) + S.spent; S.totalDrops = Math.round(Math.max(num(S.totalDrops), num(o.totalDrops), paid + purse)); S.drops = S.totalDrops - paid;
    for (const k of ['started', 'seenHow', 'finale']) S[k] = S[k] || o[k] === true;
    S.wiped = Math.max(num(S.wiped), num(o.wiped)); S.at = Math.max(num(S.at), num(o.at));
    return canon(S) !== was;
  };

  /* Does the stored copy miss something that this device has? Then another device wrote over it at the same moment. */
  const misses = o => { const S = MFG.save; return !o || num(S.totalDrops) > num(o.totalDrops) || num(S.spent) > num(o.spent) || num(S.wiped) > num(o.wiped) || Object.keys(MOST).some(k => Object.keys(S[k]).some(id => num(S[k][id]) > num(+((o[k] || {})[id])))); };

  /* One write at a time, only after a change, and never before the stored copy has been read. */
  let due = 0; const later = ms => { const t = performance.now() + ms; if (timer && t >= due) return; clearTimeout(timer); due = t; timer = setTimeout(push, ms); };
  async function push() {
    timer = 0; if (!ref || !sure || busy || !dirty) return; busy = true; dirty = false; const copy = JSON.parse(JSON.stringify(MFG.save)); sent = canon(copy);
    try { await ref.set({ save: copy }); fails = 0; }
    catch (e) { dirty = true; if (++fails > 6 || !e || (e.code !== 'unavailable' && e.code !== 'resource_exhausted')) { ref = null; C.on = false; } }
    busy = false; if (dirty) later(fails ? 8000 * fails : 2500);
  }
  C.touch = (ms, moved) => { if (moved) dirty = true; if (dirty && ref && sure) later(ms); };
  const flush = () => { if (timer) { clearTimeout(timer); push(); } };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  function seen(s) {
    const d = s.exists ? s.data() : null, o = d && d.save, first = !sure, meta = s.metadata || {}, ch = !!o && C.join(o), S = MFG.save; if (ch) MFG.keep();
    if (!meta.fromCache) {
      sure = C.on = true;
      if ((S.started || num(S.wiped) > num(o && o.at)) && (first ? canon(S) !== canon(o) : !meta.hasPendingWrites && canon(o) !== sent && misses(o))) { dirty = true; later(first ? 900 : 1500); }
    }
    if (sure) done(); if (ch && C.changed) C.changed(first);
  }
  async function connect() {
    const cl = window.MFG_ACCOUNT === true && window.claude; if (!cl || typeof cl.use !== 'function') return done(); /* switched off: a page that uses the account storage asks every visitor to sign in, and she should never see that */
    try {
      const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]), id = db && user && (await user.id()); if (!id) return done();
      if (!MFG.save) MFG.loadSave(); ref = db.doc('data/users/' + id + '/guide');
      ref.onSnapshot(s => { try { seen(s); } catch (e) { done(); } }, () => { ref = null; C.on = false; done(); });
    } catch (e) { ref = null; done(); }
  }
  /* The cover waits a moment for the stored copy, so a returning explorer finds everyone at home. */
  C.first = ms => Promise.race([settled, new Promise(r => setTimeout(r, Math.max(0, ms - (performance.now() - born))))]);
  connect();
})();
