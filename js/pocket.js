/* Moonlight Field Guide: a small spare copy of the guide for iPhone, iPad and Safari.
   This game is shown inside another page, and there Safari forgets everything a game has saved as soon as Safari is closed.
   So on Apple devices her progress also travels in two places that Safari does keep: a cookie (for a week after each visit, on
   devices from iOS 26.2 on) and the page's own address (#guide-...), which stays with the open tab, a bookmark or an icon.
   On its own address the normal save stays, but a tab that is not visited for a week is cleared as well, and an icon on the Home
   Screen starts with a save of its own. Such an icon takes along the address and (since iOS 17.2) the cookies of the tab it was
   made from, so everyone moves in with her. From then on the icon's own save is safe, and nothing is copied there any more.
   They are only read when the normal save is gone. Her name and her fox's name are left out on purpose: an address can be
   shared, and a cookie is sent to the website. On every other device this file does nothing. */
(function () {
  'use strict';
  const MFG = window.MFG, P = (MFG.pocket = { back: false, had: '' }), ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', START = Date.UTC(2026, 0, 1);

  /* What is kept, with room to grow. Anything new must be added at the END of its list, or older copies would be read wrongly. */
  const lists = () => { const H = MFG.HABITATS; return { animals: [MFG.ANIMALS.map(a => a.id), 40], pages: [H.flatMap(h => MFG.STORY[h.id].map((p, i) => h.id + i)), 24], places: [H.flatMap(h => MFG.LANDMARKS[h.id].map(m => m.id)), 40], decor: [MFG.DECOR.map(d => d.id), 32], nights: [H.map(h => h.id), 8] }; };
  P.fits = () => Object.values(lists()).every(([list, room]) => list.length <= room);

  /* One description for both directions: io(value, bits) either writes the value or reads it back. */
  function walk(o, io) {
    const L = lists(), each = (k, bits, get, set) => { for (let i = 0; i < L[k][1]; i++) { const id = L[k][0][i], v = io(id ? get(id) : 0, bits); if (id && v) set(id, v); } };
    if (io(1, 3) !== 1) return false; o.at = START + io(Math.round((o.at - START) / 6e4), 24) * 6e4;
    each('animals', 3, id => (o.found[id] ? 1 + Math.min(3, o.stars[id] || 0) : 0), (id, v) => { o.found[id] = o.found[id] || 1; if (v > 1) o.stars[id] = Math.min(3, v - 1); });
    each('pages', 1, id => (o.pages[id] ? 1 : 0), id => { o.pages[id] = 1; }); each('places', 1, id => (o.places[id] ? 1 : 0), id => { o.places[id] = 1; });
    each('decor', 2, id => (o.decor[id] ? (o.decorOff[id] ? 2 : 1) : 0), (id, v) => { o.decor[id] = 1; if (v === 2) o.decorOff[id] = 1; });
    each('nights', 6, id => Math.min(63, o.nights[id] || 0), (id, v) => { o.nights[id] = v; });
    for (const k of ['drops', 'spent']) o[k] = io(Math.min(1048575, o[k]), 20);
    for (const k of ['finale', 'seenHow']) o[k] = io(o[k] ? 1 : 0, 1) === 1;
    for (const k of ['cloak', 'hair', 'skin', 'lantern', 'fox']) o.look[k] = io(o.look[k], 3);
    for (const k of ['clue', 'shy', 'night']) o.set[k] = io(o.set[k], 3);
    for (const k of ['music', 'sfx']) o.set[k] = io(Math.round(o.set[k] * 20), 5) / 20;
    for (const k of ['all', 'flip']) o.set[k] = io(o.set[k] ? 1 : 0, 1) === 1;
    each('animals', 2, id => Math.min(3, o.found[id] || 0), (id, v) => { o.found[id] = v; }); /* how often: every meeting opens another fact */
    return true;
  }
  const sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 4093; return ABC[h >> 6] + ABC[h & 63]; };
  P.write = save => {
    const b = []; walk(JSON.parse(JSON.stringify(save)), (v, n) => { v = Math.min(2 ** n - 1, Math.max(0, Math.floor(v) || 0)); for (let i = n - 1; i >= 0; i--) b.push((v >> i) & 1); return v; });
    while (b.length % 6) b.push(0); let s = ''; for (let i = 0; i < b.length; i += 6) s += ABC[b.slice(i, i + 6).reduce((a, x) => a * 2 + x, 0)]; return s + sum(s);
  };
  P.read = c => {
    if (!c || c.length < 20 || sum(c.slice(0, -2)) !== c.slice(-2)) return null; const b = []; let p = 0;
    for (const x of c.slice(0, -2)) { const v = ABC.indexOf(x); if (v < 0) return null; for (let i = 5; i >= 0; i--) b.push((v >> i) & 1); }
    const o = { v: 1, at: 0, found: {}, stars: {}, pages: {}, places: {}, nights: {}, decor: {}, decorOff: {}, drops: 0, spent: 0, look: {}, set: {} };
    return walk(o, (v, n) => { let x = 0; while (n--) x = x * 2 + (b[p++] || 0); return x; }) ? o : null;
  };

  P.touch = P.now = () => {}; if (!MFG.apple) return;

  const cookie = () => { try { return (document.cookie.match(/(?:^|; )mfg=([\w-]+)/) || [])[1] || ''; } catch (e) { return ''; } };
  const address = () => { try { return (location.hash.match(/^#guide-([\w-]+)$/) || [])[1] || ''; } catch (e) { return ''; } };
  /* The normal save is gone: take the newer of the two copies. */
  const bring = () => { const c = P.read(cookie()), a = P.read(address()), o = c && a ? (a.at > c.at ? a : c) : c || a; if (!o || !MFG.cloud.join(o)) return false; P.back = MFG.homeCount() > 0 || MFG.save.drops > 0; return true; };

  if (!MFG.save) MFG.loadSave(); const here = MFG.save.at > 0, yes = v => (v ? 'Yes' : 'No');
  P.had = 'Browser ' + yes(here) + ', Cookie ' + yes(P.read(cookie())) + ', Address ' + yes(P.read(address()));
  if (!here) bring();
  /* the page around the game may hand over the address a moment later */
  addEventListener('hashchange', () => { if (!MFG.save.at && bring() && MFG.cloud.changed) MFG.cloud.changed(true); });

  if (MFG.fromIcon) return;
  let timer = 0, inCookie = null, inAddress = null; const where = MFG.framed ? '; Path=/; Secure; SameSite=None; Partitioned' : '; Path=' + location.pathname.replace(/[^/]*$/, '') + '; Secure; SameSite=Lax';
  const put = leaving => {
    clearTimeout(timer); timer = 0; const S = MFG.save, c = S.started || MFG.homeCount() ? P.write(S) : '';
    if (c !== inCookie) try { inCookie = c; document.cookie = 'mfg=' + c + '; Max-Age=' + (c ? 34560000 : 0) + where; } catch (e) { /* not allowed here */ }
    if (c !== inAddress && leaving !== true) try { inAddress = c; if (c || address()) location.replace('#' + (c && 'guide-' + c)); } catch (e) { /* not allowed here */ }
  };
  P.touch = () => { if (!timer) timer = setTimeout(put, 4000); }; P.now = () => put();
  addEventListener('pagehide', () => put(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) put(); });
  if (MFG.save.at) P.touch(); // every visit starts the week again
})();
