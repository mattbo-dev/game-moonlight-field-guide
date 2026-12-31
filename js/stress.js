/* Moonlight Field Guide: a stress test for the grown-ups. It draws the same full turn in the same night wood at every graphics level,
   from the lightest to the heaviest, and measures each one. Nothing is sent anywhere: the result is text that can be copied. */
(function () {
  'use strict';
  const MFG = window.MFG, R = MFG.R, g = MFG.game, U = () => MFG.ui, now = () => performance.now();
  /* name, level, sharpness, how often each picture is drawn */
  const STEPS = [['Low, softer', 0, 0.8, 1], ['Low', 0, 1, 1], ['Medium, softer', 1, 0.85, 1], ['Medium', 1, 1, 1], ['High, softer', 2, 0.85, 1], ['High', 2, 1, 1], ['Ultra, softer', 3, 0.8, 1], ['Ultra', 3, 1, 1], ['Ultra, drawn twice', 3, 1, 2], ['Ultra, drawn 3 times', 3, 1, 3]];
  const AGAIN = ['Medium again', 1, 1, 1]; // the same as before, but now the device is warm
  const S = (MFG.stress = { warm: 1.2, run: 4 }); let T = null;

  S.start = () => {
    if (T || g.busy) return; const was = R.label();
    U().loading('Stress test', 'Getting the woods ready', () => {
      g.start('woods'); g.locked = true; U().hud(false); R.auto = false; R.timing = true; const measure = R.measure, draw = R.render, step = g.update;
      T = { was, yaw: g.cam.yaw, plan: STEPS.slice(), rows: [], n: 0, fast: 1e9, full: !!(document.fullscreenElement || document.webkitFullscreenElement), restore: () => { R.measure = measure; R.render = draw; g.update = step; R.timing = false; } };
      R.measure = tick;
      R.render = (s, w) => { const a = now(); for (let k = 0; k < (T ? T.times : 1); k++) draw(s, w); if (T) T.cpu += now() - a; };
      g.update = dt => { if (T && g.level) { g.level.time = 1; g.cam.yaw = T.yaw + Math.max(0, T.t - S.warm) / S.run * Math.PI * 2; g.cam.pitch = 0.12; g.cam.man = 0; } const a = now(); step(dt); if (T) T.cpu += now() - a; };
      next();
    });
  };
  S.stop = () => { if (T) end(); };

  const fresh = () => { T.t = 0; T.cpu = 0; T.ms = []; };
  const next = () => { const p = T.plan[0]; T.times = p[3]; T.n++; T.hitch = 0; fresh(); R.setTier(p[1], p[2]); R.cardReset(); U().stressBar(p[0], T.n, T.n + Math.min(T.plan.length, 8 - Math.min(T.n - 1, 7)) - (p === AGAIN ? 1 : 0)); };
  const sum = a => a.reduce((x, y) => x + y, 0);

  /* called once a frame instead of the Auto graphics */
  function tick(raw) {
    if (!T) return; if (g.mode !== 'level') { end(); return; } // something else took over
    if (raw > 1.5) { fresh(); return; } // the page was away for a moment: this level starts again
    T.t += raw; if (T.t < S.warm) { if (raw > 0.15 && T.hitch++ < 5) T.t = 0; T.cpu = 0; return; } // a level that is still being set up doesn't count yet
    T.ms.push(raw * 1000); if (T.t < S.warm + S.run) return;
    const p = T.plan.shift(), a = T.ms.slice().sort((x, y) => x - y), slow = a.slice(-Math.max(1, Math.round(a.length * 0.05))), fps = 1000 * a.length / sum(a);
    T.rows.push({ name: p[0], fps, low: 1000 * slow.length / sum(slow), long: a[a.length - 1], over: Math.round(100 * a.filter(x => x > 25.5).length / a.length), card: R.cardMs() * T.times, cpu: T.cpu / a.length, size: R.w + ' x ' + R.h }); T.fast = Math.min(T.fast, a[Math.floor(a.length * 0.1)]);
    if (p === AGAIN) { end(); return; }
    /* heavier and heavier, until it is too slow to be worth it. Beyond Ultra only for devices that find Ultra easy. */
    if (fps < 20 || !T.plan.length || (p[0] === 'Ultra' && fps < 45)) T.plan = [AGAIN];
    next();
  }

  function end() {
    const t = T, text = t.rows.length ? report(t) : ''; t.restore(); T = null; U().stressBar(null); R.setMode(MFG.save.set.gfx);
    U().loading('Stress test', 'Adding it up', () => { g.home(); g.menu(); U().menu(); if (text) U().stressDone(text, t.rows); });
  }

  function report(t) {
    const d = new Date(), two = n => String(n).padStart(2, '0'), ua = navigator.userAgent, gl = R.gl.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'), id = ['Edg', 'SamsungBrowser', 'Firefox', 'CriOS', 'FxiOS', 'Chrome', 'Version'].find(k => ua.includes(k + '/')) || '', v = (id && (ua.match(new RegExp(id + '/(\\d+)')) || [])[1]) || '';
    return ['Moonlight Field Guide Stress Test', d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()),
      'Screen ' + innerWidth + ' x ' + innerHeight + ', Sharpness ' + (+devicePixelRatio.toFixed(2)) + ', Fastest Frames ' + t.fast.toFixed(1) + ' ms (About ' + Math.round(1000 / t.fast) + ' Hz), ' + (t.full ? 'Full Screen' : MFG.fromIcon ? 'From Its Icon' : 'In The Page') + (R.mobile ? ', Phone' : ''),
      (id === 'Version' ? 'Safari' : id === 'Edg' ? 'Edge' : id || 'No Browser Named') + ' ' + v + ', ' + (ua.match(/Android [\d.]+|iPhone OS [\d_]+|iPad|Windows NT [\d.]+|Mac OS X [\d_]+|Linux/) || ['Unknown'])[0], 'Graphics Card: ' + (ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : 'Unknown'), 'Graphics Setting: ' + t.was].concat(MFG.pocket && MFG.pocket.had ? ['Saved Guide When The Page Opened: ' + MFG.pocket.had] : [])
      .concat(t.rows.map(r => MFG.T(r.name) + ': ' + r.fps.toFixed(0) + ' FPS (Slowest 5%: ' + r.low.toFixed(0) + ' FPS), ' + r.over + '% Over 25 ms, Longest ' + r.long.toFixed(0) + ' ms, Card ' + (r.card ? r.card.toFixed(1) + ' ms' : 'Unknown') + ', Script ' + r.cpu.toFixed(1) + ' ms, ' + r.size)).join('\n');
  }
})();
