/* A 3×3 cube drawn on a 2D canvas. No libraries.
   Moves use standard notation: R U F L D B, with ' for anticlockwise and 2 for a half turn. */
(function () {
  const COLORS = { U: '#f8f8f4', D: '#ffc91f', F: '#0b8a55', B: '#1746c9', R: '#d4213d', L: '#ff6a13' };
  const NORMALS = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
  const FACE = { // axis, layer, angle of a clockwise quarter turn
    R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1]
  };
  const BODY = '#15171c';

  const rot = (axis, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    if (axis === 0) return [1, 0, 0, 0, c, -s, 0, s, c];
    if (axis === 1) return [c, 0, s, 0, 1, 0, -s, 0, c];
    return [c, -s, 0, s, c, 0, 0, 0, 1];
  };
  const mul = (m, n) => {
    const o = new Array(9);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = m[r * 3] * n[c] + m[r * 3 + 1] * n[c + 3] + m[r * 3 + 2] * n[c + 6];
    return o;
  };
  const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  const parse = text => text.trim().split(/\s+/).map(name => {
    const [axis, layer, dir] = FACE[name[0]];
    const turns = name[1] === '2' ? 2 : name[1] === "'" ? -1 : 1;
    return { name, axis, layer, angle: dir * turns * Math.PI / 2 };
  });
  const invert = text => text.trim().split(/\s+/).reverse()
    .map(m => m[1] === '2' ? m : m[1] === "'" ? m[0] : m + "'").join(' ');

  function solved() {
    const out = [];
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
      if (!x && !y && !z) continue;
      const stickers = [];
      for (const f in NORMALS) {
        const n = NORMALS[f];
        if (n[0] * x + n[1] * y + n[2] * z === 1) stickers.push({ n, color: f });
      }
      out.push({ p: [x, y, z], stickers });
    }
    return out;
  }
  const turn = (state, { axis, layer, angle }) => {
    const m = rot(axis, angle).map(Math.round);
    return state.map(c => c.p[axis] !== layer ? c : {
      p: app(m, c.p).map(v => v + 0),
      stickers: c.stickers.map(s => ({ n: app(m, s.n), color: s.color }))
    });
  };
  const isSolved = state => {
    const seen = {};
    for (const c of state) for (const s of c.stickers) {
      const k = s.n.map(v => Math.round(v)).join();
      if (seen[k] && seen[k] !== s.color) return false;
      seen[k] = s.color;
    }
    return true;
  };

  const shades = {};
  function shade(hex, k) {
    const key = hex + (k * 32 | 0);
    if (shades[key]) return shades[key];
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.min(255, Math.round(v * k));
    return (shades[key] = `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`);
  }

  // Rounded square in a face's own 2D coordinates
  const outline = (h, r) => {
    const pts = [];
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
      for (let i = 0; i <= 4; i++) {
        const a = (q + i / 4) * Math.PI / 2;
        pts.push([sx * (h - r) + Math.cos(a) * r, sy * (h - r) + Math.sin(a) * r]);
      }
    });
    return pts;
  };
  const STICKER = outline(0.43, 0.13), PLATE = outline(0.5, 0.07);
  const LIGHT = [-0.35, 0.8, 0.5];

  class Cube {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.state = solved();
      this.view = IDENT;
      this.active = null; // { axis, layer, angle } while a layer is turning
      this.hits = [];
      this.resize();
    }
    resize() {
      const box = this.canvas.getBoundingClientRect();
      const w = this.canvas.offsetWidth || box.width;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      this.size = w;
      this.canvas.width = this.canvas.height = Math.round(w * d);
      this.dpr = d;
    }
    setView(yaw, pitch) { this.view = mul(rot(0, pitch), rot(1, yaw)); }
    orbit(dx, dy) { this.view = mul(mul(rot(0, dy), rot(1, dx)), this.view); }
    project(v) {
      const p = app(this.view, v), D = 9.5, k = this.size * 1.68 / (D - p[2]);
      return [this.size / 2 + p[0] * k, this.size / 2 - p[1] * k];
    }
    draw() {
      const { ctx, view, active } = this;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.size, this.size);
      ctx.lineJoin = 'round';
      this.hits = [];
      const eye = [view[6] * 9.5, view[7] * 9.5, view[8] * 9.5]; // camera in cube space
      const axis = active ? active.axis : 0;
      const layers = [-1, 0, 1].sort((a, b) => Math.abs(b * 1 - eye[axis]) - Math.abs(a * 1 - eye[axis]));
      for (const layer of layers) {
        const spin = active && active.layer === layer ? rot(axis, active.angle) : IDENT;
        const cubies = this.state.filter(c => c.p[axis] === layer).map(c => {
          const q = app(spin, c.p);
          return { c, d: (q[0] - eye[0]) ** 2 + (q[1] - eye[1]) ** 2 + (q[2] - eye[2]) ** 2 };
        }).sort((a, b) => b.d - a.d);
        for (const { c } of cubies) this.cubie(c, spin, eye);
      }
    }
    cubie(c, spin, eye) {
      const { ctx } = this;
      for (const f in NORMALS) {
        const n = NORMALS[f], N = app(spin, n);
        const centre = app(spin, [c.p[0] + n[0] / 2, c.p[1] + n[1] / 2, c.p[2] + n[2] / 2]);
        if ((eye[0] - centre[0]) * N[0] + (eye[1] - centre[1]) * N[1] + (eye[2] - centre[2]) * N[2] <= 0) continue;
        const u = n[0] ? [0, 1, 0] : [1, 0, 0], v = cross(n, u);
        const path = (pts, lift) => {
          ctx.beginPath();
          const out = [];
          for (const [a, b] of pts) {
            const q = this.project(app(spin, [0, 1, 2].map(i => c.p[i] + n[i] * (0.5 + lift) + u[i] * a + v[i] * b)));
            out.push(q);
            ctx.lineTo(q[0], q[1]);
          }
          ctx.closePath();
          return out;
        };
        const lit = app(this.view, N);
        const k = 0.8 + 0.26 * Math.max(0, lit[0] * LIGHT[0] + lit[1] * LIGHT[1] + lit[2] * LIGHT[2]);
        path(PLATE, 0);
        ctx.fillStyle = shade(BODY, k);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
        const s = c.stickers.find(t => t.n[0] === n[0] && t.n[1] === n[1] && t.n[2] === n[2]);
        if (!s) continue;
        const poly = path(STICKER, 0.012);
        ctx.fillStyle = shade(COLORS[s.color], k);
        ctx.fill();
        this.hits.push({ poly, p: c.p, n });
      }
    }
    hit(x, y) {
      for (let i = this.hits.length - 1; i >= 0; i--) {
        const { poly } = this.hits[i];
        let inside = false;
        for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
          const [xa, ya] = poly[a], [xb, yb] = poly[b];
          if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) inside = !inside;
        }
        if (inside) return this.hits[i];
      }
      return null;
    }
    // Which layer a drag across a sticker should turn, and which way
    dragMove(hit, dx, dy) {
      let best = null;
      const from = [0, 1, 2].map(i => hit.p[i] + hit.n[i] / 2);
      const a0 = this.project(from);
      for (let axis = 0; axis < 3; axis++) {
        if (hit.n[axis]) continue;
        const unit = [0, 0, 0]; unit[axis] = 1;
        const dir = cross(unit, hit.n);
        const a1 = this.project(from.map((v, i) => v + dir[i]));
        const sx = a1[0] - a0[0], sy = a1[1] - a0[1], len = Math.hypot(sx, sy) || 1;
        const dot = (sx * dx + sy * dy) / len;
        if (!best || Math.abs(dot) > Math.abs(best.dot)) best = { dot, axis };
      }
      return { axis: best.axis, layer: hit.p[best.axis], angle: Math.sign(best.dot) * Math.PI / 2 };
    }
  }

  window.CubeKit = { Cube, parse, invert, solved, turn, isSolved, COLORS };
})();
