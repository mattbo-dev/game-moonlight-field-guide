/* Moonlight Field Guide: opening the book and keeping time. */
(function () {
  'use strict';
  const MFG = window.MFG, R = MFG.R, g = MFG.game, A = MFG.audio, sp = document.getElementById('splash'), msg = document.getElementById('splashMsg');
  if (!MFG.save) MFG.loadSave();
  let last = 0, ready = false, opened = false, booted = false, stale = false;

  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now; if (g.busy || dark) return; const dt = Math.min(0.05, Math.max(0.001, raw)); let bad = null;
    try { if (opened) R.measure(raw); g.update(dt); } catch (e) { bad = e; }
    const u = R.P.comp.uniforms; u.uFade.value = MFG.damp(u.uFade.value, g.mode === 'splash' ? 0.55 : 0, 2.6, dt); u.uFlash.value = MFG.damp(u.uFlash.value, 0, 2, dt);
    try { if (g.world) R.render(g.world.scene, g.world); MFG.ui.bars(); } catch (e) { bad = e; }
    if (bad) rescue(bad); else { oops = 0; free(Math.min(raw, 0.7)); }
  }

  /* The last safety net: if nothing is open and she still cannot move for a few seconds, the way is opened again. */
  let still = 0;
  function free(dt) {
    const L = g.level, held = g.mode !== 'splash' && !g.tour && !g.busy && (g.meet ? g.meet.step > 0 : g.locked || g.paused) && !document.querySelector('#ui .shade, #ui .quiz, #ui .menu, #ui .load, #ui .stress');
    still = held ? still + dt : 0; if (still < (g.meet ? 8 : 3)) return; still = 0;
    if (g.mode === 'menu') MFG.ui.menu(); else if (g.mode === 'level' && L && L.over) MFG.ui.results(L, L.why || 'home'); else { g.meet = null; g.locked = g.paused = false; g.cam.man = 0; MFG.ui.hud(true); }
  }

  /* A night must never freeze. If something keeps failing, she is walked home with everything saved. */
  let dark = false, sheet = null, relight = 0, oops = 0, walks = 0;
  const veil = (title, sub, again) => { if (sheet) sheet.remove(); sheet = title ? MFG.ui.veil(title, sub) : null; if (again) sheet.addEventListener('click', () => location.reload()); };
  function rescue(e) {
    if (++oops === 1) setTimeout(() => { throw e; }); if (oops < 60) return; oops = 0; MFG.store();
    if (++walks > 3) { dark = true; veil('The lantern went out', 'Tap to light it again', true); return; }
    g.meet = g.enc = g.tour = null; MFG.ui.loading('Walking home', 'Everyone is safe', () => { g.home(); g.menu(); MFG.ui.menu(); });
  }

  /* The first tap opens the cover. It also switches the music on, so the main menu is never silent.
     A tap that comes too early still counts: the sound wakes at once and the book opens when the night is built. */
  let early = false;
  function openBook() {
    if (opened || window.MFG_FAILED) return; if (!ready) { early = true; A.want = 'menu'; A.kick(); msg.textContent = 'Opening Your Guide'; sp.classList.add('early'); return; } opened = true; R.pauseAuto(1.5); /* Safari draws a page inside another page at half speed until the first tap, so nothing is measured before it */ A.kick(); A.play('menu'); A.place('menu'); A.page(); sp.classList.add('open');
    g.menu(); if (stale) renew(); else if (MFG.save.started) MFG.ui.menu(); else setTimeout(() => { if (!MFG.save.started) MFG.ui.welcome(); }, 500);
  }
  /* On a slow connection her saved guide can arrive after the book is open. Then the sanctuary is built again with everyone in it. */
  const renew = () => { stale = false; MFG.ui.loading('Welcome back', 'Calling everyone home', () => { g.rebuildParty(); g.home(); g.menu(); if (MFG.save.started) MFG.ui.menu(); else MFG.ui.plate(true); }); };
  MFG.cloud.changed = first => { if (!booted) return; if (!opened) stale = true; else if (first && g.mode === 'menu' && !g.busy) renew(); }; // later news from another device is joined quietly
  sp.addEventListener('click', openBook);
  /* the cover has its own full screen button: it does not open the book */
  const fb = document.getElementById('coverFull'); if (MFG.ui.canFull) { fb.hidden = false; fb.addEventListener('click', e => { e.stopPropagation(); MFG.ui.fullScreen(); }); }
  /* on an iPhone or iPad, on its own address, that place belongs to the icon for the Home Screen */
  const hb = document.getElementById('coverHome'); if (MFG.ui.canPut === 'apple') { hb.hidden = false; hb.addEventListener('click', e => { e.stopPropagation(); MFG.ui.homeScreen(null, true); }); }
  addEventListener('keydown', e => { if (!opened && !e.defaultPrevented && e.target !== fb && e.target !== hb && !document.querySelector('#ui .shade') && ['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); openBook(); } });

  function boot() {
    const c = document.getElementById('view');
    /* an iPhone can refuse 3D until its browser has been closed once: the message stays, and a tap tries again */
    try { R.init(c); } catch (e) { window.MFG_FAILED = true; msg.textContent = 'The 3D Picture Did Not Start. Close The Browser All The Way, Open It Again, Or Tap Here To Try Once More'; sp.onclick = () => location.reload(); return; }
    /* Phones sometimes take the graphics away in the background. The picture is lit again in place, without losing the night. */
    let shown = performance.now(); document.addEventListener('visibilitychange', () => { shown = performance.now(); });
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!document.hidden && performance.now() - shown > 3000) R.heavy(); /* taken away while she was playing: this level was too much */ dark = true; MFG.store(); veil('One moment', 'Relighting the lantern'); clearTimeout(relight); relight = setTimeout(() => { if (dark) veil('The lantern went out', 'Tap to light it again', true); }, 7000); });
    c.addEventListener('webglcontextrestored', () => setTimeout(() => { clearTimeout(relight); R.dirty = true; if (R.settle()) { MFG.save.set.gfx = 'auto'; MFG.store(); } R.pauseAuto(4); oops = 0; dark = false; last = performance.now(); veil(null); }, 60));
    if (R.died && MFG.save.set.gfx !== 'low' && MFG.save.set.gfx !== 'med') MFG.save.set.gfx = 'auto'; /* the page died with that level last time */ R.setMode(MFG.save.set.gfx); g.init(); g.home(); g.mode = 'splash'; Object.assign(g.p, { x: 1.2, z: 8.6, yaw: Math.PI }); g.fox.state = 'sit'; g.locked = true;
    A.want = 'menu'; /* and wait: nothing plays before the first tap */
    booted = true; R.pauseAuto(3); last = performance.now(); requestAnimationFrame(frame);
    setTimeout(() => { if (window.MFG_FAILED) return; ready = window.MFG_OPEN = true; sp.onclick = null; sp.classList.add('ready'); if (early) openBook(); else msg.textContent = 'Tap To Open'; }, 350);
  }
  const fonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  /* If the page is replaced by a newer version while open, carry the save across. */
  const hot = window.claude && window.claude.hot; let begun = false;
  const start = d => { if (begun) return; begun = true; const go = () => requestAnimationFrame(() => setTimeout(boot, 30)); if (d && d.save && d.save.v && !MFG.save.started) { Object.assign(MFG.save, d.save); MFG.store(); } Promise.all([fonts, MFG.cloud.first(3000)]).then(go, go); };
  if (hot && hot.snapshot) try { hot.snapshot(() => ({ save: MFG.save })); } catch (e) { /* not available */ }
  if (hot && hot.ready) { try { hot.ready(start); } catch (e) { start(); } setTimeout(start, 1200); } else start(hot && hot.data);
  addEventListener('pagehide', () => MFG.store());
})();
