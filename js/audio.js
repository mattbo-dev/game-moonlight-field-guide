/* Moonlight Field Guide: sound. A small synth band that composes as it plays, so the music never loops,
   plus warm, low sound effects and the voice of each habitat. Nothing here is a recording. */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {});
  const A = (MFG.audio = { ctx: null, level: 0 }), { clamp } = MFG;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12), R = Math.random, pick = a => a[Math.floor(R() * a.length)], rr = (a, b) => a + (b - a) * R();
  let ctx, master, music, musicLP, sfx, amb, verb, verbIn, echoIn, ana, noiseBuf, brownBuf, silent;

  const SC = { ion: [0, 2, 4, 5, 7, 9, 11], dor: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10], aeo: [0, 2, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11] };
  /* Each place has its own key, speed, chords and players. */
  const TH = {
    menu: { bpm: 76, root: 49, sc: 'ion', beats: 4, progs: [[0, 4, 5, 3], [3, 4, 2, 5], [0, 2, 3, 4], [5, 3, 0, 4], [3, 0, 1, 4]], pad: ['saw', 'choir', 'tri'], pl: 'soft', lead: ['warm', 'flute'], perc: 'heart', bright: 1, seed: 11 },
    sanctuary: { bpm: 84, root: 53, sc: 'ion', beats: 4, progs: [[0, 5, 3, 4], [3, 4, 5, 0], [0, 3, 1, 4], [5, 4, 3, 3], [0, 2, 5, 3]], pad: ['tri', 'saw', 'choir'], pl: 'mallet', lead: ['flute', 'warm'], perc: 'brush', bright: 1.1, seed: 23 },
    woods: { bpm: 74, root: 50, sc: 'dor', beats: 4, progs: [[0, 3, 0, 6], [0, 2, 3, 6], [5, 6, 0, 0], [0, 4, 3, 1], [3, 6, 2, 0]], pad: ['saw', 'tri'], pl: 'soft', lead: ['flute', 'warm'], perc: 'heart', bright: 0.9, seed: 5 },
    lagoon: { bpm: 100, root: 55, sc: 'mix', beats: 6, progs: [[0, 6, 3, 0], [0, 3, 4, 6], [5, 3, 0, 6], [3, 0, 6, 4], [0, 1, 3, 6]], pad: ['tri', 'choir'], pl: 'mallet', lead: ['warm', 'flute'], perc: 'none', bright: 0.95, seed: 41 },
    savanna: { bpm: 94, root: 45, sc: 'aeo', beats: 4, progs: [[0, 5, 2, 6], [0, 3, 5, 6], [5, 6, 0, 2], [0, 2, 3, 5], [3, 5, 0, 0]], pad: ['saw', 'tri'], pl: 'mallet', lead: ['warm', 'flute'], perc: 'hand', bright: 1, seed: 67 },
    reef: { bpm: 62, root: 51, sc: 'lyd', beats: 4, progs: [[0, 1, 0, 4], [0, 4, 5, 1], [5, 1, 0, 0], [3, 4, 0, 1], [0, 2, 1, 5]], pad: ['choir', 'tri', 'saw'], pl: 'deep', lead: ['warm'], perc: 'heart', bright: 0.72, seed: 89 },
    tundra: { bpm: 66, root: 47, sc: 'aeo', beats: 4, progs: [[0, 5, 2, 6], [0, 6, 5, 2], [2, 6, 0, 5], [5, 2, 6, 0], [3, 0, 5, 6]], pad: ['choir', 'saw'], pl: 'soft', lead: ['flute'], perc: 'heart', bright: 0.85, seed: 103 },
    peak: { bpm: 86, root: 52, sc: 'ion', beats: 4, progs: [[0, 5, 3, 0], [5, 3, 0, 4], [0, 1, 3, 5], [3, 5, 4, 0], [0, 2, 5, 4]], pad: ['tri', 'saw'], pl: 'koto', lead: ['flute', 'warm'], perc: 'wood', bright: 1, seed: 131, penta: true }
  };

  function impulse(sec, dec) { const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = 0.5 - 0.38 * t; lp += ((R() * 2 - 1) - lp) * k; d[i] = lp * Math.pow(1 - t, dec) * (i < 300 ? i / 300 : 1); } } return b; }
  function build() {
    ctx = A.ctx = new (window.AudioContext || window.webkitAudioContext)(); const g = v => { const q = ctx.createGain(); q.gain.value = v; return q; };
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 3.2; comp.attack.value = 0.012; comp.release.value = 0.28; comp.knee.value = 14; ana = A.ana = ctx.createAnalyser(); ana.fftSize = 2048; master = g(1.0); master.connect(comp); comp.connect(ana); comp.connect(ctx.destination);
    music = g(0.8); musicLP = ctx.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 5200; musicLP.Q.value = 0.3; musicLP.connect(music); music.connect(master); sfx = g(0.8); sfx.connect(master); amb = g(0.5); amb.connect(master);
    verb = ctx.createConvolver(); verb.buffer = impulse(3.6, 2.6); verbIn = g(1); const vo = g(0.9); verbIn.connect(verb); verb.connect(vo); vo.connect(musicLP);
    echoIn = g(1); const dl = ctx.createDelay(2), dr = ctx.createDelay(2), fb = g(0.36), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; dl.delayTime.value = 0.42; dr.delayTime.value = 0.63; const pl = ctx.createStereoPanner ? ctx.createStereoPanner() : g(1), pr = ctx.createStereoPanner ? ctx.createStereoPanner() : g(1); if (pl.pan) { pl.pan.value = -0.55; pr.pan.value = 0.55; } echoIn.connect(dl); dl.connect(lp); lp.connect(dr); dr.connect(fb); fb.connect(dl); dl.connect(pl); dr.connect(pr); pl.connect(musicLP); pr.connect(musicLP); A.echo = [dl, dr];
    const nb = (noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)).getChannelData(0); for (let i = 0; i < nb.length; i++) nb[i] = R() * 2 - 1; const bb = (brownBuf = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)).getChannelData(0); let q = 0; for (let i = 0; i < bb.length; i++) { q = (q + 0.02 * (R() * 2 - 1)) / 1.02; bb[i] = q * 3.2; } for (let i = 0; i < 4000; i++) { const t = i / 4000; bb[i] = bb[i] * t + bb[bb.length - 4000 + i] * (1 - t); }
    A.setVolumes(); setInterval(tick, 80);
  }
  A.setVolumes = () => { if (!ctx) return; const s = MFG.save.set, t = ctx.currentTime; music.gain.setTargetAtTime(Math.pow(s.music, 1.4) * 1.25, t, 0.05); sfx.gain.setTargetAtTime(Math.pow(s.sfx, 1.4) * 1.1, t, 0.05); amb.gain.setTargetAtTime(Math.pow(s.sfx, 1.4) * 0.75, t, 0.05); };

  /* Browsers keep sound off until the first tap or key. Called from every tap, so the band starts as soon as it is allowed.
     On an iPhone the silent loop and audioSession also keep the music playing when the ringer switch is off. */
  A.unlock = () => {
    try {
      if (!ctx) build();
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') { try { navigator.audioSession.type = 'playback'; } catch (e) { /* older browser */ } }
      if (!silent) { const n = 2205, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true); v.setUint32(28, 22050, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); let s = ''; b.forEach(c => { s += String.fromCharCode(c); }); silent = new Audio('data:audio/wav;base64,' + btoa(s)); silent.loop = true; silent.setAttribute('playsinline', ''); }
      if (silent.paused) { const p = silent.play(); if (p && p.catch) p.catch(() => {}); }
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* no sound on this device: the game still plays */ }
  };
  A.running = () => !!ctx && ctx.state === 'running';
  /* loudness actually leaving the speakers, for testing */
  A.rms = () => { if (!ana) return 0; const d = new Float32Array(ana.fftSize); ana.getFloatTimeDomainData(d); let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { ctx.suspend(); if (silent) silent.pause(); } else A.unlock(); });

  /* ---------- Voices ---------- */
  const env = (g, t, a, peak, d, sus, rel, end) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(peak * sus, t + a, d); g.gain.setTargetAtTime(0.0001, end, rel); };
  const osc = (type, f, t, e, det) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(e); return o; };
  const filt = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.5; return b; };
  const pan = p => { if (!ctx.createStereoPanner) return ctx.createGain(); const s = ctx.createStereoPanner(); s.pan.value = p; return s; };
  const noise = (t, e, brown) => { const s = ctx.createBufferSource(); s.buffer = brown ? brownBuf : noiseBuf; s.loop = true; s.start(t, R() * 2); s.stop(e); return s; };

  function padChord(out, notes, t, dur, type, vol, bright) {
    const end = t + dur, stop = end + 3.2, lp = filt('lowpass', 380, 0.7), g = ctx.createGain(), top = (type === 'saw' ? 2100 : type === 'choir' ? 2300 : 2700) * bright; lp.frequency.setValueAtTime(620, t); lp.frequency.linearRampToValueAtTime(top * rr(0.75, 1.05), t + dur * 0.55); lp.frequency.linearRampToValueAtTime(700, end + 1.4);
    env(g, t, Math.min(1.5, dur * 0.35), vol, 1.4, 0.82, 0.75, end - 0.15); lp.connect(g); g.connect(out); const s = ctx.createGain(); s.gain.value = 0.55; g.connect(s); s.connect(verbIn);
    notes.forEach((m, i) => { const f = mtof(m), p = pan((i / Math.max(1, notes.length - 1) - 0.5) * 1.1), v = ctx.createGain(); v.gain.value = 0.26 / Math.sqrt(notes.length); p.connect(lp); v.connect(p);
      if (type === 'saw') { osc('sawtooth', f, t, stop, -8 - R() * 4).connect(v); osc('sawtooth', f, t, stop, 7 + R() * 4).connect(v); const lo = ctx.createGain(); lo.gain.value = 0.3; osc('triangle', f / 2, t, stop).connect(lo); lo.connect(v); if (i === notes.length - 1) { const hi = ctx.createGain(); hi.gain.value = 0.32; osc('triangle', f * 2, t, stop, 4).connect(hi); hi.connect(v); } }
      else if (type === 'choir') { const a = filt('bandpass', 620, 3), b = filt('bandpass', 1080, 4), dry = ctx.createGain(); dry.gain.value = 0.35; const o1 = osc('sawtooth', f, t, stop, -6), o2 = osc('sawtooth', f, t, stop, 8), vb = osc('sine', rr(4.2, 5.2), t, stop), vg = ctx.createGain(); vg.gain.value = 7; vb.connect(vg); vg.connect(o1.detune); vg.connect(o2.detune); [o1, o2].forEach(o => { o.connect(a); o.connect(b); o.connect(dry); }); const k = ctx.createGain(); k.gain.value = 1.9; a.connect(k); b.connect(k); dry.connect(k); k.connect(v); }
      else { osc('triangle', f, t, stop, -5).connect(v); osc('triangle', f, t, stop, 6).connect(v); const hi = ctx.createGain(), lo = ctx.createGain(); hi.gain.value = 0.45; lo.gain.value = 0.3; osc('triangle', f * 2, t, stop, 3).connect(hi); hi.connect(v); osc('sine', f / 2, t, stop).connect(lo); lo.connect(v); } });
  }
  function pluck(out, m, t, vel, kind, bright, p) {
    const f = mtof(m), g = ctx.createGain(), lp = filt('lowpass', 900, 0.8), pn = pan(p || 0), L = { soft: 1.1, mallet: 0.85, deep: 1.7, koto: 1.25 }[kind] || 1, stop = t + L * 3 + 0.2; lp.frequency.setValueAtTime(clamp(f * 3.4 * bright, 300, 2300), t); lp.frequency.setTargetAtTime(clamp(f * 1.3, 220, 900), t + 0.02, L * 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + (kind === 'mallet' ? 0.008 : 0.016)); g.gain.setTargetAtTime(0.0001, t + 0.03, L * 0.36);
    if (kind === 'mallet') { osc('sine', f, t, stop).connect(lp); const h = ctx.createGain(); h.gain.setValueAtTime(0.22, t); h.gain.setTargetAtTime(0, t, 0.06); osc('sine', f * 3.0, t, stop).connect(h); h.connect(lp); const s = ctx.createGain(); s.gain.value = 0.5; osc('triangle', f / 2, t, stop).connect(s); s.connect(lp); }
    else if (kind === 'koto') { osc('triangle', f, t, stop, -3).connect(lp); const s = ctx.createGain(); s.gain.value = 0.35; const o = osc('sawtooth', f, t, stop, 4); o.connect(s); s.connect(lp); o.detune.setValueAtTime(24, t); o.detune.linearRampToValueAtTime(2, t + 0.09); }
    else { osc('triangle', f, t, stop, -4).connect(lp); const s = ctx.createGain(); s.gain.value = 0.7; osc('sine', f / 2, t, stop).connect(s); s.connect(lp); }
    lp.connect(g); g.connect(pn); pn.connect(out); const a = ctx.createGain(), b = ctx.createGain(); a.gain.value = 0.34; b.gain.value = 0.3; g.connect(a); a.connect(verbIn); g.connect(b); b.connect(echoIn);
  }
  function lead(out, m, t, dur, vel, kind, bright, from) {
    const f = mtof(m), g = ctx.createGain(), lp = filt('lowpass', (kind === 'flute' ? 2000 : 1700) * bright, 0.6), stop = t + dur + 1.4, o1 = osc(kind === 'flute' ? 'sine' : 'triangle', f, t, stop), o2 = osc(kind === 'flute' ? 'triangle' : 'sawtooth', f, t, stop, kind === 'flute' ? 0 : 7), v2 = ctx.createGain(); v2.gain.value = kind === 'flute' ? 0.28 : 0.2;
    if (from) [o1, o2].forEach(o => { o.frequency.setValueAtTime(mtof(from), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.09); }); const vb = osc('sine', 4.8, t, stop), vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(9, t + Math.min(0.7, dur * 0.7)); vb.connect(vg); vg.connect(o1.detune); vg.connect(o2.detune);
    env(g, t, 0.07, vel, 0.5, 0.75, 0.2, t + dur * 0.92); o1.connect(lp); o2.connect(v2); v2.connect(lp); if (kind === 'flute') { const n = noise(t, stop), nb = filt('bandpass', Math.min(1400, f * 2), 1.5), ng = ctx.createGain(); ng.gain.value = 0.05; n.connect(nb); nb.connect(ng); ng.connect(lp); } lp.connect(g); g.connect(out); const a = ctx.createGain(), b = ctx.createGain(); a.gain.value = 0.5; b.gain.value = 0.26; g.connect(a); a.connect(verbIn); g.connect(b); b.connect(echoIn);
  }
  function bass(out, m, t, dur, vel) { vel *= 0.62; const f = mtof(m), g = ctx.createGain(), lp = filt('lowpass', 420, 0.7), stop = t + dur + 0.8; env(g, t, 0.05, vel, 0.5, 0.7, 0.16, t + dur * 0.9); osc('sine', f, t, stop).connect(g); const s = ctx.createGain(); s.gain.value = 0.4; osc('sawtooth', f, t, stop, 5).connect(lp); lp.connect(s); s.connect(g); const u = ctx.createGain(); u.gain.value = 0.42; osc('triangle', f * 2, t, stop).connect(u); u.connect(g); g.connect(out); }
  function drum(out, kind, t, vel) {
    const g = ctx.createGain(); g.connect(out); if (kind === 'thump') { const o = osc('sine', 92, t, t + 0.6); o.frequency.exponentialRampToValueAtTime(46, t + 0.16); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.008); g.gain.setTargetAtTime(0.0001, t + 0.05, 0.1); o.connect(g); }
    else if (kind === 'brush') { const n = noise(t, t + 0.4), b = filt('bandpass', 1500, 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.35, t + 0.03); g.gain.setTargetAtTime(0.0001, t + 0.04, 0.06); n.connect(b); b.connect(g); }
    else if (kind === 'tap') { const o = osc('sine', rr(175, 205), t, t + 0.4); o.frequency.exponentialRampToValueAtTime(130, t + 0.08); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.7, t + 0.005); g.gain.setTargetAtTime(0.0001, t + 0.02, 0.06); o.connect(g); const n = noise(t, t + 0.1), b = filt('bandpass', 700, 1), q = ctx.createGain(); q.gain.setValueAtTime(vel * 0.25, t); q.gain.setTargetAtTime(0.0001, t, 0.02); n.connect(b); b.connect(q); q.connect(out); }
    else if (kind === 'wood') { const o = osc('triangle', pick([262, 294, 330, 392]), t, t + 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.45, t + 0.004); g.gain.setTargetAtTime(0.0001, t + 0.01, 0.05); const b = filt('lowpass', 1100, 1); o.connect(b); b.connect(g); const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(verbIn); }
  }

  /* ---------- The composer ---------- */
  let song = null, tense = 0;
  const deg = (T, d) => { const s = SC[T.sc], n = 7; return T.root + s[((d % n) + n) % n] + 12 * Math.floor(d / n); };
  function newSong(name) {
    const T = TH[name], r = MFG.rng(T.seed), g = ctx.createGain(), mk = () => { let p = pick([0, 2, 4]), out = []; const n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { out.push([p, [1, 1, 2, 0.5, 1.5][Math.floor(r() * 5)]]); p = clamp(p + [-2, -1, -1, 1, 1, 2, 3, -3][Math.floor(r() * 8)], -2, 8); } return out; };
    g.gain.value = 0.0001; g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.9); g.connect(musicLP); const spb = 60 / T.bpm / (T.beats === 6 ? 2 : 1); A.echo[0].delayTime.setTargetAtTime(spb * (T.beats === 6 ? 3 : 1.5) % 1.9, ctx.currentTime, 0.3); A.echo[1].delayTime.setTargetAtTime(spb * (T.beats === 6 ? 2 : 1), ctx.currentTime, 0.3);
    return { name, T, out: g, bar: 0, next: ctx.currentTime + 0.05, spb, motifs: [mk(), mk(), mk()], energy: 1, last: null, sec: null, up: 1, lastPad: null };
  }
  function section(S) {
    const T = S.T; S.energy += S.up; if (S.energy >= 3) S.up = -1; if (S.energy <= 0) S.up = 1; if (R() < 0.25) S.up *= -1; S.energy = clamp(S.energy, 0, 3); const e = S.energy; let pr; do { pr = pick(T.progs); } while (pr === S.last && T.progs.length > 1); S.last = pr; const P = [[0, 2, 1, 3, 2, 4, 3, 1], [0, -1, 2, -1, 4, 2, -1, 1], [0, 1, 2, 4, -1, 2, 1, -1], [4, 2, 1, 0, 1, 2, -1, 3], [0, 3, -1, 2, 5, -1, 3, 1], [-1, 2, 4, -1, 1, 3, -1, 5], [0, -1, -1, 3, -1, 2, -1, -1]];
    let pd; do { pd = pick(T.pad); } while (T.pad.length > 1 && pd === S.lastPad && R() < 0.8); S.lastPad = pd;
    S.sec = { pr, pad: pd, arp: e > 0 || S.bar === 0 ? pick(P).slice() : R() < 0.5 ? P[6].slice() : null, arpOct: pick([0, 1, 1]), lead: S.bar > 0 && (e >= 2 || R() < 0.35) ? pick(T.lead) : null, bass: e >= 1 || S.bar === 0, perc: e >= 2 && T.perc !== 'none', walk: R() < 0.4, sus: R() < 0.35, len: S.bar === 0 ? 8 : pick([4, 8, 8]), at: S.bar, mot: pick(S.motifs), counter: e === 3 && R() < 0.6 };
  }
  function bar(S, t) {
    const T = S.T, n = T.beats, spb = S.spb, len = n * spb; if (!S.sec || S.bar - S.sec.at >= S.sec.len) section(S); const q = S.sec, i = S.bar - q.at, d = q.pr[i % 4], out = S.out, br = T.bright * (0.85 + S.energy * 0.09) * (1 - tense * 0.35), voi = [0, 2, 4, 6].map(k => deg(T, d + k)).map(m => { while (m > T.root + 15) m -= 12; while (m < T.root + 1) m += 12; return m; }); if (q.sus) voi[1] = deg(T, d + (R() < 0.5 ? 1 : 3)); if (i % 4 === 3 && R() < 0.5) voi.push(deg(T, d + 8) - (T.root > 50 ? 12 : 0)); const chord = Array.from(new Set(voi)).sort((a, b) => a - b);
    padChord(out, chord.map(m => m + (T.root < 48 ? 12 : 0)), t, len, q.pad, 0.5 + (q.arp ? 0 : 0.1), br);
    if (q.bass) { let b = deg(T, d) - 12; while (b > 46) b -= 12; while (b < 33) b += 12; if (q.walk && n === 4) { bass(out, b, t, spb * 1.8, 0.2); bass(out, b + (R() < 0.5 ? 7 : 12), t + spb * 2, spb, 0.15); bass(out, b, t + spb * 3, spb * 0.9, 0.15); } else if (n === 6) { bass(out, b, t, spb * 2.8, 0.2); bass(out, b + 7, t + spb * 3, spb * 2.6, 0.15); } else bass(out, b, t, len * 0.95, 0.2); }
    if (q.arp) { const tones = []; for (let o = 0; o < 2; o++) [0, 2, 4, 7].forEach(k => { if (T.penta && k === 7) return; tones.push(deg(T, d + k) + 12 * o); }); let base = T.root < 48 ? 12 : 0; const st = n === 6 ? 6 : 8, dt = len / st; if (R() < 0.45) { const a = Math.floor(R() * q.arp.length); q.arp[a] = R() < 0.3 ? -1 : Math.floor(R() * 6); } for (let k = 0; k < st; k++) { const x = q.arp[k % q.arp.length]; if (x < 0 || (R() < 0.08 && k)) continue; let m = tones[x % tones.length] + base + 12 * q.arpOct; while (m > 78) m -= 12; while (m < 57) m += 12; pluck(out, m, t + k * dt + rr(-0.008, 0.012) + 0.012, (k % 4 === 0 ? 0.24 : 0.17) * rr(0.8, 1.1), T.pl, br, Math.sin(k * 1.3 + S.bar) * 0.5); } }
    if (q.lead && i % 2 === 0) { const mo = q.mot, inv = R() < 0.25 ? -1 : 1, sh = pick([0, 0, 0.5, 1]) * spb, rot = R() < 0.3 ? 1 : 0; let x = t + sh, pv = 0; const lim = t + len * 2 - spb * 0.5; for (let k = 0; k < mo.length; k++) { const a = mo[(k + rot) % mo.length], L = a[1] * spb * (n === 6 ? 1.5 : 1) * (R() < 0.15 ? 2 : 1); if (x + L * 0.5 > lim) break; const cd = x - t < len ? d : q.pr[(i + 1) % 4]; let s = cd + a[0] * inv; if (T.penta && [3, 6].includes(((s % 7) + 7) % 7)) s -= 1; let m = deg(T, s) + 12; while (m > 79) m -= 12; while (m < 62) m += 12; if (R() < 0.1) { x += L; continue; } lead(out, m, x, L * 1.02, 0.22 * rr(0.85, 1.1), q.lead, br, pv && Math.abs(pv - m) < 5 ? pv : 0); pv = m; x += L; } }
    if (q.counter && i % 4 === 2) lead(out, chord[1] + 12 > 72 ? chord[1] : chord[1] + 12, t, len * 1.6, 0.07, 'warm', br);
    if (q.perc) { const v = 0.3 + S.energy * 0.05; if (T.perc === 'heart') { drum(out, 'thump', t, v); drum(out, 'thump', t + spb * 0.42, v * 0.5); if (S.energy > 2) drum(out, 'brush', t + spb * 2, 0.4); } else if (T.perc === 'brush') { drum(out, 'thump', t, v); drum(out, 'brush', t + spb, 0.45); drum(out, 'thump', t + spb * 2.5, v * 0.6); drum(out, 'brush', t + spb * 3, 0.5); } else if (T.perc === 'hand') [[0, 'thump', 1], [0.75, 'tap', 0.6], [1.5, 'tap', 0.8], [2, 'thump', 0.7], [2.5, 'tap', 0.5], [3, 'tap', 0.9], [3.5, 'tap', 0.45]].forEach(h => { if (R() < 0.88) drum(out, h[1], t + h[0] * spb, v * h[2]); }); else if (T.perc === 'wood') { drum(out, 'thump', t, v * 0.8); [1, 2.5, 3].forEach(b => { if (R() < 0.75) drum(out, 'wood', t + b * spb, 0.5); }); } }
    if (tense > 0.3) { drum(out, 'thump', t, 0.35 * tense); drum(out, 'thump', t + spb * 0.38, 0.22 * tense); if (n === 4) { drum(out, 'thump', t + spb * 2, 0.35 * tense); drum(out, 'thump', t + spb * 2.38, 0.22 * tense); } }
    S.bar++; S.next = t + len;
  }
  /* iPhones sometimes say the sound is running while it stands still. Then it is put to sleep for a moment and woken again. */
  let lastT = -1, lastN = 0, woken = 0, frozen = false; /* frozen: no new sounds, or they would all burst out together when it moves again */
  function tick() {
    if (!ctx) return; const n = performance.now(); if (ctx.state !== 'running' || document.hidden || ctx.currentTime !== lastT) { lastT = ctx.currentTime; lastN = n; frozen = false; }
    else if (n - lastN > 1500 && n - woken > 6000) { woken = lastN = n; const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); setTimeout(A.unlock, 250); return; } else if (n - lastN > 400) frozen = true;
    if (ctx.state !== 'running' || frozen || !song) return; if (song.next < ctx.currentTime - 0.3) song.next = ctx.currentTime + 0.05; let guard = 0; while (song.next < ctx.currentTime + 0.7 && guard++ < 4) bar(song, Math.max(song.next, ctx.currentTime + 0.02)); }
  A.want = null;
  A.play = name => { A.want = name; if (!ctx) return; if (song && song.name === name) return; const t = ctx.currentTime; if (song) { const g = song.out; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.5); setTimeout(() => { try { g.disconnect(); } catch (e) { /* already gone */ } }, 5000); } song = newSong(name); tick(); };
  A.kick = () => { A.unlock(); if (ctx && A.want && (!song || song.name !== A.want)) A.play(A.want); };
  A.tension = v => { tense = v; };
  A.now = () => song && { name: song.name, bar: song.bar, energy: song.energy };
  A.duck = (v, s) => { if (ctx) musicLP.frequency.setTargetAtTime(v ? 700 : 5200, ctx.currentTime, s || 0.3); };

  /* ---------- Voices of each habitat ---------- */
  let ambNodes = null, ambKind = null, ambTimer = 0;
  A.place = kind => {
    if (!ctx || ambKind === kind) return; ambKind = kind; const t = ctx.currentTime; if (ambNodes) { const o = ambNodes; o.g.gain.setTargetAtTime(0.0001, t, 0.6); setTimeout(() => o.s.forEach(x => { try { x.stop(); } catch (e) { /* stopped */ } }), 3500); ambNodes = null; } if (!kind) return;
    const g = ctx.createGain(), s = []; g.gain.value = 0.0001; g.gain.setTargetAtTime(1, t, 1.2); g.connect(amb);
    const layer = (brown, type, f, q, v, lf, ld) => { const n = ctx.createBufferSource(); n.buffer = brown ? brownBuf : noiseBuf; n.loop = true; const b = filt(type, f, q), k = ctx.createGain(); k.gain.value = v; const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = lf; lg.gain.value = v * ld; l.connect(lg); lg.connect(k.gain); const l2 = ctx.createOscillator(), g2 = ctx.createGain(); l2.frequency.value = lf * 0.37; g2.gain.value = f * 0.3; l2.connect(g2); g2.connect(b.frequency); n.connect(b); b.connect(k); k.connect(g); n.start(); l.start(); l2.start(); s.push(n, l, l2); };
    if (kind === 'woods' || kind === 'peak' || kind === 'sanctuary' || kind === 'menu') { layer(true, 'lowpass', 420, 0.5, 0.42, 0.09, 0.5); layer(false, 'bandpass', 700, 0.7, 0.018, 0.13, 0.8); } else if (kind === 'lagoon') { layer(true, 'lowpass', 340, 0.5, 0.35, 0.1, 0.4); layer(false, 'bandpass', 520, 1.1, 0.045, 0.27, 0.85); } else if (kind === 'savanna') { layer(true, 'lowpass', 480, 0.5, 0.45, 0.07, 0.6); layer(false, 'bandpass', 900, 0.6, 0.02, 0.11, 0.9); } else if (kind === 'reef') { layer(true, 'lowpass', 170, 0.8, 0.85, 0.08, 0.35); layer(false, 'bandpass', 300, 1.5, 0.03, 0.16, 0.8); } else if (kind === 'tundra') { layer(true, 'bandpass', 380, 0.9, 0.7, 0.06, 0.75); layer(false, 'bandpass', 620, 2.2, 0.03, 0.09, 0.9); }
    ambNodes = { g, s }; ambTimer = 4;
  };
  const hoot = (t, f, v) => { const g = ctx.createGain(), o = osc('sine', f, t, t + 0.9), lp = filt('lowpass', 700); o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f, t + 0.12); o.frequency.linearRampToValueAtTime(f * 0.93, t + 0.5); env(g, t, 0.08, v, 0.3, 0.7, 0.08, t + 0.38); o.connect(lp); lp.connect(g); g.connect(amb); g.connect(verbIn); };
  A.ambience = dt => {
    if (!ctx || !ambKind || frozen || ctx.state !== 'running') return; ambTimer -= dt; if (ambTimer > 0) return; ambTimer = rr(6, 14); const t = ctx.currentTime + 0.05, k = ambKind;
    if (k === 'woods' || k === 'sanctuary' || k === 'menu') { const f = rr(290, 350); hoot(t, f, 0.05); if (R() < 0.7) { hoot(t + 0.75, f, 0.035); hoot(t + 1.05, f * 0.98, 0.05); } } else if (k === 'lagoon') { const f = rr(105, 150), n = 2 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const g = ctx.createGain(), o = osc('sawtooth', f, t + i * 0.32, t + i * 0.32 + 0.3), b = filt('bandpass', 480, 3), am = osc('square', 34, t + i * 0.32, t + i * 0.32 + 0.3), ag = ctx.createGain(); ag.gain.value = 0.02; am.connect(ag); ag.connect(g.gain); env(g, t + i * 0.32, 0.03, 0.05, 0.1, 0.6, 0.04, t + i * 0.32 + 0.17); o.connect(b); b.connect(g); g.connect(amb); g.connect(verbIn); } } else if (k === 'reef') { for (let i = 0; i < 5; i++) A.blub(t + i * rr(0.08, 0.2), 0.05); if (R() < 0.35) A.whale(0.4); } else if (k === 'savanna') { const g = ctx.createGain(), o = osc('sawtooth', 78, t, t + 2.4), b = filt('lowpass', 240, 1); o.frequency.linearRampToValueAtTime(62, t + 1.6); env(g, t, 0.4, 0.07, 0.5, 0.8, 0.3, t + 1.3); o.connect(b); b.connect(g); g.connect(amb); g.connect(verbIn); } else if (k === 'peak') { for (let i = 0; i < 3; i++) drum(amb, 'wood', t + i * rr(0.2, 0.6), 0.22); } else if (k === 'tundra') hoot(t, rr(190, 230), 0.05);
  };

  /* ---------- Sound effects: low, round and soft ---------- */
  const go = f => function () { if (!ctx || frozen || ctx.state !== 'running') return; f.apply(null, [ctx.currentTime + 0.005].concat(Array.from(arguments))); };
  const tone = (t, m, dur, v, o) => { o = o || {}; const f = mtof(m), g = ctx.createGain(), lp = filt('lowpass', o.lp || 1100, 0.6), e = t + dur * 3 + 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.012)); g.gain.setTargetAtTime(0.0001, t + (o.a || 0.012) + (o.h || 0), dur * 0.4); osc(o.type || 'sine', f, t, e).connect(lp); const s = ctx.createGain(); s.gain.value = o.sub === undefined ? 0.3 : o.sub; osc('triangle', f / 2, t, e).connect(s); s.connect(lp); const h2 = ctx.createGain(); h2.gain.setValueAtTime(0.42, t); h2.gain.setTargetAtTime(0.16, t, dur * 0.4); osc('sine', f * 2, t, e).connect(h2); h2.connect(lp); lp.connect(g); g.connect(sfx); const r = ctx.createGain(); r.gain.value = o.rev === undefined ? 0.4 : o.rev; g.connect(r); r.connect(verbIn); return g; };
  const hush = (t, dur, f0, f1, v, o) => { o = o || {}; const n = noise(t, t + dur + 0.4, o.brown), b = filt(o.type || 'bandpass', f0, o.q || 0.8), g = ctx.createGain(); b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6); if (o.f2) b.frequency.exponentialRampToValueAtTime(o.f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * (o.at || 0.3)); g.gain.linearRampToValueAtTime(0.0001, t + dur); n.connect(b); b.connect(g); g.connect(sfx); if (o.rev) { const r = ctx.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(verbIn); } };
  const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 78];
  A.click = go(t => { tone(t, 62, 0.09, 0.2, { lp: 1000, a: 0.004, rev: 0.12 }); hush(t, 0.05, 800, 550, 0.06); });
  A.slide = go((t, v) => tone(t, 57 + v * 3, 0.12, 0.14, { lp: 1100, rev: 0.2 }));
  A.page = go(t => { hush(t, 0.34, 500, 1500, 0.11, { f2: 600, q: 0.6, at: 0.45 }); tone(t + 0.2, 45, 0.14, 0.12, { lp: 400, rev: 0.1 }); });
  let dropN = 0, dropT = 0; A.drop = go(t => { if (t - dropT > 2.2) dropN = 0; dropT = t; tone(t, PENTA[Math.min(PENTA.length - 1, dropN++)], 0.5, 0.17, { lp: 950, a: 0.01, rev: 0.6 }); });
  A.step = go((t, k, soft) => { const v = soft ? 0.35 : 1; if (k === 'snow') hush(t, 0.13, 950, 620, 0.075 * v, { q: 0.9, at: 0.2 }); else if (k === 'water') { hush(t, 0.2, 420, 780, 0.07 * v, { q: 0.8 }); A.blub(t + 0.03, 0.05 * v); } else if (k === 'sand') hush(t, 0.12, 520, 330, 0.07 * v, { q: 0.7, at: 0.25 }); else if (k === 'wood') { tone(t, 43, 0.06, 0.11 * v, { lp: 420, a: 0.003, rev: 0.15 }); } else hush(t, 0.1, 620, 380, 0.075 * v, { q: 0.7, at: 0.2 }); });
  A.blub = (t, v) => { if (!ctx || frozen || ctx.state !== 'running') return; const f = rr(170, 300), g = ctx.createGain(), o = osc('sine', f, t, t + 0.22); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v || 0.06, t + 0.02); g.gain.setTargetAtTime(0.0001, t + 0.05, 0.03); o.connect(g); g.connect(sfx); g.connect(verbIn); };
  A.pulse = go(t => { hush(t, 1.7, 160, 900, 0.3, { f2: 180, q: 0.5, at: 0.22, brown: true, rev: 0.7 }); [45, 57, 62, 69].forEach((m, i) => tone(t + i * 0.05, m, 1.3, 0.13, { a: 0.14, h: 0.25, lp: 800, rev: 0.8 })); });
  A.fox = go((t, n) => { for (let i = 0; i < (n || 1); i++) { const s = t + i * 0.19, f = rr(300, 345), g = ctx.createGain(), o = osc('sawtooth', f, s, s + 0.3), b = filt('bandpass', 620, 1.4), l = filt('lowpass', 1000); o.frequency.setValueAtTime(f * 0.8, s); o.frequency.linearRampToValueAtTime(f * 1.18, s + 0.05); o.frequency.linearRampToValueAtTime(f * 0.76, s + 0.15); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.24, s + 0.022); g.gain.setTargetAtTime(0.0001, s + 0.07, 0.035); o.connect(b); b.connect(l); l.connect(g); g.connect(sfx); g.connect(verbIn); } });
  A.purr = go(t => { const g = ctx.createGain(), o = osc('sawtooth', 58, t, t + 1.5), b = filt('lowpass', 260, 1), a = osc('sine', 23, t, t + 1.5), ag = ctx.createGain(); ag.gain.value = 0.06; a.connect(ag); ag.connect(g.gain); env(g, t, 0.15, 0.13, 0.4, 0.9, 0.15, t + 1); o.connect(b); b.connect(g); g.connect(sfx); [57, 61, 64].forEach((m, i) => tone(t + 0.1 + i * 0.13, m, 0.5, 0.09, { rev: 0.7 })); });
  A.look = go(t => { tone(t, 62, 0.25, 0.2, { a: 0.04, lp: 1100 }); tone(t + 0.12, 67, 0.45, 0.2, { a: 0.04, lp: 1100 }); });
  A.calm = go(t => { tone(t, 67, 0.3, 0.11, { a: 0.06, lp: 900 }); tone(t + 0.14, 62, 0.5, 0.11, { a: 0.06, lp: 900 }); });
  A.spook = go(t => { hush(t, 0.5, 380, 1100, 0.2, { f2: 350, q: 0.6, at: 0.15, rev: 0.4 }); tone(t, 41, 0.35, 0.22, { lp: 380, a: 0.01 }); tone(t + 0.16, 46, 0.4, 0.12, { a: 0.04, lp: 600 }); });
  A.friend = go(t => { hush(t, 2.6, 180, 1000, 0.2, { f2: 220, q: 0.5, at: 0.35, brown: true, rev: 0.9 }); [45, 57, 62, 66, 69, 74, 69].forEach((m, i) => tone(t + i * 0.16, m, 2.2, 0.12, { a: 0.09, h: 0.5, lp: 1100, rev: 1 })); });
  A.right = go(t => { [[55, 59, 62], [57, 62, 66, 69]].forEach((c, k) => c.forEach((m, i) => tone(t + k * 0.36 + i * 0.045, m, k ? 1.4 : 0.5, 0.13, { lp: 1100, a: 0.012, rev: 0.8 }))); tone(t + 0.36, 38, 1.4, 0.2, { a: 0.03, lp: 400 }); });
  A.wrong = go(t => { tone(t, 62, 0.4, 0.16, { a: 0.03, lp: 900 }); tone(t + 0.2, 58, 0.7, 0.16, { a: 0.03, lp: 900 }); });
  A.card = go(t => { [50, 57, 62, 66, 69, 66].forEach((m, i) => tone(t + i * 0.11, m, 0.9, 0.11, { lp: 1200, rev: 0.9 })); });
  A.lore = go(t => { hush(t, 0.5, 450, 1300, 0.09, { f2: 500, q: 0.6 }); [45, 52, 57, 61, 64].forEach((m, i) => tone(t + 0.1 + i * 0.14, m, 1.4, 0.11, { a: 0.05, lp: 1000, rev: 1 })); });
  A.grow = go(t => { [45, 50, 57, 62, 66, 69, 74].forEach((m, i) => tone(t + i * 0.13, m, 1.7, 0.12, { a: 0.06, h: 0.2, lp: 1100, rev: 0.9 })); hush(t, 1.6, 200, 800, 0.14, { f2: 260, brown: true, q: 0.5 }); });
  A.fanfare = go(t => { [[57, 62, 66], [59, 62, 67], [61, 64, 69], [57, 62, 66, 69, 74]].forEach((c, k) => { c.forEach((m, i) => tone(t + k * 0.48 + i * 0.05, m, k === 3 ? 2.4 : 0.6, 0.13, { a: 0.03, h: k === 3 ? 0.6 : 0.1, lp: 1200, rev: 0.9 })); tone(t + k * 0.48, [50, 55, 57, 50][k] - 12, 0.9, 0.14, { a: 0.02, lp: 420 }); }); });
  A.ring = go((t, i) => tone(t, PENTA[i % 9], 1.6, 0.15, { a: 0.05, lp: 850, rev: 1 }));
  A.kickBall = go(t => { tone(t, 40, 0.16, 0.3, { lp: 420, a: 0.004, rev: 0.2 }); tone(t + 0.02, 57, 0.3, 0.09, { rev: 0.6 }); });
  A.whale = go((t, v) => { v = v || 1; for (let k = 0; k < 2; k++) { const s = t + k * 3.1, g = ctx.createGain(), o = osc('sine', 196, s, s + 5), o2 = osc('triangle', 196, s, s + 5), l = filt('lowpass', 900), h = ctx.createGain(); h.gain.value = 0.3; [o, o2].forEach(x => { x.frequency.setValueAtTime(k ? 294 : 196, s); x.frequency.linearRampToValueAtTime(k ? 220 : 330, s + 1.5); x.frequency.linearRampToValueAtTime(k ? 262 : 247, s + 3); }); env(g, s, 0.6, 0.2 * v, 0.8, 0.8, 0.5, s + 2.4); o.connect(l); o2.connect(h); h.connect(l); l.connect(g); const d = ctx.createGain(); d.gain.value = 0.5; g.connect(d); d.connect(sfx); g.connect(verbIn); } });

  /* Sound is only decoration: if a phone's sound system breaks, the button that was pressed must still do its work. */
  for (const k of Object.keys(A)) if (typeof A[k] === 'function') { const f = A[k]; A[k] = (...v) => { try { return f(...v); } catch (e) { if (!A.broken) { A.broken = true; console.warn('sound: ' + e.message); } } }; }
})();
