/* Moonlight Field Guide: sculpting tools.
   sculpt(): turns blended soft shapes into one smooth mesh (used for animals, the fox, the explorer, trees and rocks).
   Kit: glues ordinary geometry together with vertex colors. */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {});
  const { clamp } = MFG;

  /* ---------- Shape helpers ---------- */
  const E = (x, y, z, rx, ry, rz, c, o) => Object.assign({ t: 0, x, y, z, rx, ry, rz, c }, o);
  const C = (ax, ay, az, bx, by, bz, ra, rb, c, o) => Object.assign({ t: 1, ax, ay, az, bx, by, bz, ra, rb, c }, o);
  const R = (x, y, z, R0, r, c, o) => Object.assign({ t: 2, x, y, z, R: R0, r, c }, o); // ring lying flat, use rot to turn it
  const B = (x, y, z, hx, hy, hz, rd, c, o) => Object.assign({ t: 3, x, y, z, hx, hy, hz, rd, c }, o);
  const flipBone = b => (b ? b.replace(/L$/, '\u0001').replace(/R$/, 'L').replace('\u0001', 'R') : b);
  /* Mirror a shape across x = 0 and return both. */
  const M = p => {
    const q = Object.assign({}, p);
    if (p.t === 1) { q.ax = -p.ax; q.bx = -p.bx; } else q.x = -p.x;
    if (p.rot) q.rot = [p.rot[0], -p.rot[1], -p.rot[2]];
    q.b = flipBone(p.b);
    return [p, q];
  };
  MFG.shape = { E, C, R, B, M };

  const invRot = r => { // inverse of XYZ euler rotation, row major
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0], r[1], r[2])).invert().elements;
    return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]];
  };
  function dist(p, x, y, z) {
    if (p.t === 1) {
      const px = x - p.ax, py = y - p.ay, pz = z - p.az;
      let h = (px * p.dx + py * p.dy + pz * p.dz) * p.il; h = h < 0 ? 0 : h > 1 ? 1 : h;
      const ex = px - p.dx * h, ey = py - p.dy * h, ez = pz - p.dz * h;
      return Math.sqrt(ex * ex + ey * ey + ez * ez) - (p.ra + (p.rb - p.ra) * h);
    }
    let dx = x - p.x, dy = y - p.y, dz = z - p.z;
    if (p.m) { const m = p.m, a = m[0] * dx + m[1] * dy + m[2] * dz, b = m[3] * dx + m[4] * dy + m[5] * dz, c = m[6] * dx + m[7] * dy + m[8] * dz; dx = a; dy = b; dz = c; }
    if (p.t === 0) {
      const ax = dx / p.rx, ay = dy / p.ry, az = dz / p.rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
      const bx = ax / p.rx, by = ay / p.ry, bz = az / p.rz, k1 = Math.sqrt(bx * bx + by * by + bz * bz);
      return k1 < 1e-5 ? -Math.min(p.rx, p.ry, p.rz) : k0 * (k0 - 1) / k1;
    }
    if (p.t === 2) { const q = Math.sqrt(dx * dx + dz * dz) - p.R; return Math.sqrt(q * q + dy * dy) - p.r; }
    const qx = Math.abs(dx) - p.hx + p.rd, qy = Math.abs(dy) - p.hy + p.rd, qz = Math.abs(dz) - p.hz + p.rd;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - p.rd;
  }

  /* Every shape gets the same fixed layout here, which lets the browser run the inner loops several times faster. */
  class Rec {
    constructor(p, K) {
      const n = (v, d) => (v === undefined ? d : +v) + 0.0; this.t = p.t; this.x = n(p.x, 0); this.y = n(p.y, 0); this.z = n(p.z, 0); this.rx = n(p.rx, 1); this.ry = n(p.ry, 1); this.rz = n(p.rz, 1); this.ax = n(p.ax, 0); this.ay = n(p.ay, 0); this.az = n(p.az, 0);
      this.dx = n(p.bx, 0) - this.ax; this.dy = n(p.by, 0) - this.ay; this.dz = n(p.bz, 0) - this.az; this.il = 1 / Math.max(1e-9, this.dx * this.dx + this.dy * this.dy + this.dz * this.dz); this.ra = n(p.ra, 0); this.rb = n(p.rb, 0); this.R = n(p.R, 0); this.r = n(p.r, 0); this.hx = n(p.hx, 0); this.hy = n(p.hy, 0); this.hz = n(p.hz, 0); this.rd = n(p.rd, 0);
      this.m = p.rot ? invRot(p.rot) : null; this.k = n(p.k, K); this.crisp = n(p.crisp, 1); this.cw = n(p.cw, 1); this.g = n(p.g, 0); this.p = n(p.p, p.paint ? -1 : 1); this.edge = n(p.edge, 0); this.a = n(p.a, 1); this.b = p.b || null; this._b = 0; const c = new THREE.Color(p.c || '#ffffff'); this.c0 = c.r; this.c1 = c.g; this.c2 = c.b;
    }
  }
  /* prims: shapes; opt: { res, k, sharp, bones:[names], disp(x,y,z), dispMax, skin } */
  MFG.sculpt = function (prims, opt) {
    opt = opt || {};
    const K = opt.k === undefined ? 0.06 : opt.k, res = Math.round((opt.res || 44) * (MFG.R && MFG.R.mobile ? 0.84 : 1)), disp = opt.disp, dm = opt.dispMax || 0;
    const solid = [], cut = [], paint = [];
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    prims.forEach(src => {
      const p = new Rec(src, K);
      if (src.paint) { paint.push(p); return; }
      if (src.sub) { cut.push(p); return; }
      solid.push(p);
      let a, b;
      if (p.t === 1) { const r = Math.max(p.ra, p.rb), ex = p.ax + p.dx, ey = p.ay + p.dy, ez = p.az + p.dz; a = [Math.min(p.ax, ex) - r, Math.min(p.ay, ey) - r, Math.min(p.az, ez) - r]; b = [Math.max(p.ax, ex) + r, Math.max(p.ay, ey) + r, Math.max(p.az, ez) + r]; }
      else {
        let ex = p.t === 0 ? p.rx : p.t === 2 ? p.R + p.r : p.hx, ey = p.t === 0 ? p.ry : p.t === 2 ? p.r : p.hy, ez = p.t === 0 ? p.rz : p.t === 2 ? p.R + p.r : p.hz;
        if (p.m) { const m = Math.max(ex, ey, ez); ex = ey = ez = m; }
        a = [p.x - ex, p.y - ey, p.z - ez]; b = [p.x + ex, p.y + ey, p.z + ez];
      }
      for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i]); hi[i] = Math.max(hi[i], b[i]); }
    });
    if (opt.floor !== undefined) lo[1] = Math.max(lo[1], opt.floor);
    const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), h = size / res, pad = h * 2 + dm + K * 0.3;
    for (let i = 0; i < 3; i++) { lo[i] -= pad; hi[i] += pad; }
    if (opt.floor !== undefined) lo[1] = opt.floor - h;
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;

    /* near: only the shapes close enough to matter at this spot (a big time saver) */
    const field = (x, y, z, near) => {
      let d = 1e9; const list = near || solid;
      for (let i = 0; i < list.length; i++) {
        const p = list[i], e = dist(p, x, y, z), k = p.k;
        if (k <= 0) { if (e < d) d = e; continue; }
        const q = k - Math.abs(d - e);
        d = d < e ? d : e;
        if (q > 0) d -= q * q / k * 0.25;
      }
      for (let i = 0; i < cut.length; i++) {
        const p = cut[i], e = -dist(p, x, y, z), k = p.k, q = k - Math.abs(d - e);
        d = d > e ? d : e;
        if (q > 0 && k > 0) d += q * q / k * 0.25;
      }
      return disp ? d + disp(x, y, z) : d;
    };

    const F = new Float32Array(nx * ny * nz), BL = 4, half = BL * h * 0.5, reach = BL * h * 0.87 * 1.7 + dm + K * 0.5, bx = Math.ceil(nx / BL), by = Math.ceil(ny / BL), near = new Array(bx * by * Math.ceil(nz / BL)), dd = new Float32Array(solid.length), kMax = solid.reduce((a, p) => Math.max(a, p.k), K), slack = BL * h * 0.87 * 3.4 + kMax;
    for (let k0 = 0; k0 < nz; k0 += BL) for (let j0 = 0; j0 < ny; j0 += BL) for (let i0 = 0; i0 < nx; i0 += BL) {
      const mx = lo[0] + i0 * h + half, my = lo[1] + j0 * h + half, mz = lo[2] + k0 * h + half; let dm0 = 1e9; for (let i = 0; i < solid.length; i++) { const e = (dd[i] = dist(solid[i], mx, my, mz)); if (e < dm0) dm0 = e; } const d0 = dm0 > reach + kMax && !cut.length ? dm0 : field(mx, my, mz), far = Math.abs(d0) > reach; let nl = null; if (!far) { nl = []; for (let i = 0; i < solid.length; i++) if (dd[i] < dm0 + slack) nl.push(solid[i]); near[(i0 >> 2) + bx * ((j0 >> 2) + by * (k0 >> 2))] = nl; }
      const i1 = Math.min(i0 + BL, nx), j1 = Math.min(j0 + BL, ny), k1 = Math.min(k0 + BL, nz);
      for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++)
        F[i + nx * (j + ny * k)] = far ? d0 : field(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, nl);
    }

    /* Surface nets */
    const pos = [], idx = [], id = new Int32Array(nx * ny * nz).fill(-1), sx = 1, sy = nx, sz = nx * ny;
    const g = new Float32Array(8), co = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
    const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = i + nx * (j + ny * k); let mask = 0;
      for (let c = 0; c < 8; c++) { g[c] = F[o + co[c]]; if (g[c] < 0) mask |= 1 << c; }
      if (mask === 0 || mask === 255) continue;
      let n = 0, vx = 0, vy = 0, vz = 0;
      for (let e = 0; e < 12; e++) {
        const a = ED[e][0], b = ED[e][1];
        if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
        const t = g[a] / (g[a] - g[b]);
        const x0 = a & 1, y0 = (a >> 1) & 1, z0 = (a >> 2) & 1, x1 = b & 1, y1 = (b >> 1) & 1, z1 = (b >> 2) & 1;
        vx += x0 + (x1 - x0) * t; vy += y0 + (y1 - y0) * t; vz += z0 + (z1 - z0) * t; n++;
      }
      id[o] = pos.length / 3;
      pos.push(lo[0] + (i + vx / n) * h, lo[1] + (j + vy / n) * h, lo[2] + (k + vz / n) * h);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = i + nx * (j + ny * k), s = F[o] < 0;
      if (s !== F[o + sx] < 0) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], s);
      if (s !== F[o + sy] < 0) quad(id[o - sx - sz], id[o - sx], id[o], id[o - sz], s);
      if (s !== F[o + sz] < 0) quad(id[o - sx - sy], id[o - sy], id[o], id[o - sx], s);
    }

    /* Smooth normals, colors, glow mask, bone weights */
    const N = pos.length / 3, P = new Float32Array(pos), nor = new Float32Array(N * 3), colr = new Float32Array(N * 3), aux = new Float32Array(N * 2);
    const bones = opt.bones, si = bones ? new Uint16Array(N * 4) : null, sw = bones ? new Float32Array(N * 4) : null;
    const sharp = (opt.sharp || 26) / size, sks = (opt.skin || 14) / size, e = h * 0.6, bw = bones ? new Float32Array(bones.length) : null;
    solid.forEach(p => { p._b = bones ? Math.max(0, bones.indexOf(p.b || bones[0])) : 0; });
    for (let v = 0; v < N; v++) {
      let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; const nl = near[(((x - lo[0]) / h) >> 2) + bx * ((((y - lo[1]) / h) >> 2) + by * (((z - lo[2]) / h) >> 2))];
      let ax = field(x + e, y, z, nl) - field(x - e, y, z, nl), ay = field(x, y + e, z, nl) - field(x, y - e, z, nl), az = field(x, y, z + e, nl) - field(x, y, z - e, nl);
      const l = 1 / Math.max(1e-9, Math.sqrt(ax * ax + ay * ay + az * az)); ax *= l; ay *= l; az *= l;
      const d = clamp(field(x, y, z, nl), -h, h) * 0.9;
      x -= ax * d; y -= ay * d; z -= az * d;
      P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; nor[v * 3] = ax; nor[v * 3 + 1] = ay; nor[v * 3 + 2] = az;
      let cr = 0, cg = 0, cb = 0, cw = 1e-9, gl = 0, pt = 0;
      if (bw) bw.fill(0);
      for (let i = 0; i < solid.length; i++) {
        const p = solid[i], q = Math.max(0, dist(p, x, y, z)), w = q * sharp > 14 ? 0 : Math.exp(-q * sharp * p.crisp) * p.cw;
        if (w > 0) { cr += p.c0 * w; cg += p.c1 * w; cb += p.c2 * w; cw += w; gl += p.g * w; pt += p.p * w; }
        if (bw) bw[p._b] += Math.exp(-q * sks);
      }
      cr /= cw; cg /= cw; cb /= cw; gl /= cw; pt /= cw;
      for (let i = 0; i < paint.length; i++) {
        const p = paint[i], q = dist(p, x, y, z), w = p.edge || h * 0.9, m = clamp(0.5 - q / (2 * w), 0, 1) * p.a;
        if (m > 0) { cr += (p.c0 - cr) * m; cg += (p.c1 - cg) * m; cb += (p.c2 - cb) * m; gl += (p.g - gl) * m; if (p.p >= 0) pt += (p.p - pt) * m; }
      }
      if (opt.tint) { const q = opt.tint(x, y, z, ax, ay, az, [cr, cg, cb]); if (q) { cr = q[0]; cg = q[1]; cb = q[2]; } }
      colr[v * 3] = cr; colr[v * 3 + 1] = cg; colr[v * 3 + 2] = cb; aux[v * 2] = gl; aux[v * 2 + 1] = pt;
      if (bw) {
        let tot = 0;
        for (let s = 0; s < 4; s++) { let bi = 0, bv = -1; for (let b = 0; b < bw.length; b++) if (bw[b] > bv) { bv = bw[b]; bi = b; } si[v * 4 + s] = bi; sw[v * 4 + s] = Math.max(0, bv); tot += Math.max(0, bv); bw[bi] = -1; }
        for (let s = 0; s < 4; s++) sw[v * 4 + s] /= tot || 1;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    geo.setAttribute('aux', new THREE.BufferAttribute(aux, 2));
    if (bones) { geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    geo.setIndex(N > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
    geo.computeBoundingSphere(); geo.userData.field = field;
    return geo;
  };

  /* ---------- Kit: merge plain geometry with vertex colors ---------- */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3();
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.i = []; }
    /* c: color or [bottom, top]; o: { at:[x,y,z], rot:[x,y,z], s: number|[x,y,z], g: glow, w: pattern mask, jitter } */
    add(geo, c, o) {
      o = o || {};
      const at = o.at || [0, 0, 0], rot = o.rot || [0, 0, 0], s = o.s === undefined ? 1 : o.s;
      _s.set(s[0] === undefined ? s : s[0], s[1] === undefined ? s : s[1], s[2] === undefined ? s : s[2]);
      _m.compose(_v.set(at[0], at[1], at[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s);
      if (o.m) _m.premultiply(o.m);
      _n3.getNormalMatrix(_m);
      const P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3;
      const c0 = new THREE.Color(Array.isArray(c) ? c[0] : c), c1 = Array.isArray(c) ? new THREE.Color(c[1]) : c0;
      geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, yh = Math.max(1e-6, geo.boundingBox.max.y - y0);
      for (let i = 0; i < P.count; i++) {
        const ly = P.getY(i); _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
        _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
        const t = (ly - y0) / yh; this.c.push(c0.r + (c1.r - c0.r) * t, c0.g + (c1.g - c0.g) * t, c0.b + (c1.b - c0.b) * t);
        this.a.push(o.g || 0, o.w || 0);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(base + geo.index.getX(i));
      else for (let i = 0; i < P.count; i++) this.i.push(base + i);
      return this;
    }
    /* raw triangle/quad with a given normal */
    quad(a, b, c, d, n, col, col2, g) {
      const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { this.n.push(...n); const q = i < 2 ? col : (col2 || col); this.c.push(q.r, q.g, q.b); this.a.push(g || 0, 0); }
      this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
    }
    build() {
      const g = new THREE.BufferGeometry(), n = this.p.length / 3;
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('aux', new THREE.Float32BufferAttribute(this.a, 2));
      g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
      g.computeBoundingSphere();
      return g;
    }
    /* append an already colored geometry (from sculpt or another kit) */
    append(geo, o) {
      o = o || {}; const at = o.at || [0, 0, 0], rot = o.rot || [0, 0, 0], s = o.s === undefined ? 1 : o.s;
      _s.set(s[0] === undefined ? s : s[0], s[1] === undefined ? s : s[1], s[2] === undefined ? s : s[2]);
      _m.compose(_v.set(at[0], at[1], at[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s); _n3.getNormalMatrix(_m);
      const P = geo.attributes.position, N = geo.attributes.normal, K = geo.attributes.color, A = geo.attributes.aux, base = this.p.length / 3;
      for (let i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
        _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
        this.c.push(K.getX(i), K.getY(i), K.getZ(i)); this.a.push(A ? A.getX(i) : 0, A ? A.getY(i) : 0);
      }
      for (let i = 0; i < geo.index.count; i++) this.i.push(base + geo.index.getX(i));
      return this;
    }
  }
  MFG.Kit = Kit;

  /* A puff of leaves: small folded cards on a sphere, shaded as one soft ball. */
  Kit.prototype.leaves = function (cx, cy, cz, r, n, colA, colB, rnd, o) {
    o = o || {}; const ca = new THREE.Color(colA), cb = new THREE.Color(colB), t = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), d = new THREE.Vector3(), cc = new THREE.Color(), c2 = new THREE.Color();
    const sy = o.sy || 0.8, sz = (o.size || 0.3) * (MFG.R && MFG.R.mobile ? 0.95 : 0.8); n = Math.round(n * (MFG.R && MFG.R.mobile ? 1.6 : 3.1)); const c3 = new THREE.Color();
    if (!o.noCore) { const core = new THREE.IcosahedronGeometry(r * 0.86, 2); cc.copy(ca).multiplyScalar(0.8); c2.copy(ca).lerp(cb, 0.5).multiplyScalar(0.86); this.add(core, ['#' + cc.getHexString(), '#' + c2.getHexString()], { at: [cx, cy, cz], s: [1, sy, 1] }); }
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, a = i * 2.399963 + rnd() * 0.5, q = Math.sqrt(1 - y * y); d.set(Math.cos(a) * q, y, Math.sin(a) * q);
      const rr = r * (0.88 + rnd() * 0.24), px = cx + d.x * rr, py = cy + d.y * rr * sy, pz = cz + d.z * rr, s = sz * (0.7 + rnd() * 0.7);
      t.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(d).normalize(); u.crossVectors(d, t).normalize(); w.copy(d).multiplyScalar(s * (0.25 + rnd() * 0.4));
      const f = clamp(0.5 + d.y * 0.42 + (rnd() - 0.5) * 0.5, 0, 1); cc.copy(ca).lerp(cb, f); c2.copy(ca).lerp(cb, clamp(f + 0.2, 0, 1));
      const nn = [d.x * 0.85 + (rnd() - 0.5) * 0.3, d.y * 0.85 + 0.15, d.z * 0.85 + (rnd() - 0.5) * 0.3];
      this.quad([px - t.x * s, py - t.y * s, pz - t.z * s], [px - u.x * s * 0.44 + w.x * 0.4, py - u.y * s * 0.44 + w.y * 0.4, pz - u.z * s * 0.44 + w.z * 0.4],
        [px + t.x * s + w.x, py + t.y * s + w.y, pz + t.z * s + w.z], [px + u.x * s * 0.44 + w.x * 0.4, py + u.y * s * 0.55 + w.y * 0.4, pz + u.z * s * 0.55 + w.z * 0.4], nn, cc, c2, o.g || 0);
    }
    return this;
  };
  /* A bent tapered tube through points [[x,y,z,r],...] */
  Kit.prototype.tube = function (pts, col, o) {
    o = o || {}; const seg = o.seg || 7, V = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), curve = new THREE.CatmullRomCurve3(V), n = o.n || (pts.length - 1) * 4;
    const c = Array.isArray(col) ? col : [col, col], c0 = new THREE.Color(c[0]), c1 = new THREE.Color(c[1]), fr = curve.computeFrenetFrames(n, false), base = this.p.length / 3, p = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const t = i / n, f = t * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), r = pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (f - k);
      curve.getPoint(t, p);
      for (let j = 0; j < seg; j++) {
        const a = j / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), N = fr.normals[i], BN = fr.binormals[i], nx = N.x * ca + BN.x * sa, ny = N.y * ca + BN.y * sa, nz = N.z * ca + BN.z * sa;
        this.p.push(p.x + nx * r, p.y + ny * r, p.z + nz * r); this.n.push(nx, ny, nz); this.c.push(c0.r + (c1.r - c0.r) * t, c0.g + (c1.g - c0.g) * t, c0.b + (c1.b - c0.b) * t); this.a.push((o.g || 0) * (o.gt ? t : 1), 0);
        if (i < n) { const q = base + i * seg + j, w = base + i * seg + (j + 1) % seg; this.i.push(q, w, q + seg, w, w + seg, q + seg); }
      }
    }
    return this;
  };
})();
