// A light aircraft drawn as its own skeleton. Stretch the wings and the ribs, spars and load follow.
import { stage, ease } from "./stage.js";
import { palette, camera, fade } from "./sky.js";

const AREA = 12, TAPER = 0.55, X0 = 2.05;
const BODY = [[0, 0.04, 0], [0.18, 0.24, 0], [0.55, 0.4, 0.01], [1.1, 0.52, 0.05], [1.8, 0.62, 0.13], [2.6, 0.64, 0.15], [3.4, 0.52, 0.12], [4.3, 0.36, 0.08], [5.4, 0.23, 0.06], [6.5, 0.14, 0.08], [7.2, 0.06, 0.1]];
const FOIL = [[1, 0], [0.8, 0.045], [0.6, 0.08], [0.4, 0.1], [0.25, 0.1], [0.1, 0.072], [0.025, 0.035], [0, 0], [0.025, -0.02], [0.1, -0.032], [0.3, -0.035], [0.6, -0.022], [1, 0]];

// Every line of the aircraft as { p: points, w: weight }, nose at x = 0, y up, z out along the right wing.
export function skeleton(span) {
  const out = [], add = (p, w = 0.5) => out.push({ p, w });
  for (const [x, r, y] of BODY) add(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [x, y + r * 1.05 * Math.sin(a), r * 0.86 * Math.cos(a)]; }), 0.42);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * Math.PI; add(BODY.map(([x, r, y]) => [x, y + r * 1.05 * Math.sin(a), r * 0.86 * Math.cos(a)]), 0.42); }
  const surface = (half, root, tip, x0, y0, sweep, dihedral, gap, side, main) => {
    const at = (t) => ({ c: root + (tip - root) * t, x: x0 + sweep * t, y: y0 + Math.tan(dihedral) * half * t, z: side * half * t });
    const pt = (t, u, v) => { const s = at(t); return [s.x + u * s.c, s.y + v * s.c, s.z]; };
    const n = Math.max(3, Math.round(half / gap));
    for (let i = 0; i <= n; i++) add(FOIL.map(([u, v]) => pt(i / n, u, v)), i === n ? 0.95 : 0.6);
    add([pt(0, 0, 0), pt(1, 0, 0)], 1); add([pt(0, 1, 0), pt(1, 1, 0)], 0.9);
    if (main) for (const [u, hi, lo] of [[0.27, 0.1, -0.034], [0.66, 0.072, -0.019]]) for (const v of [hi, lo]) for (let i = 0; i < 12; i++) out.push({ p: [pt(i / 12, u, v), pt((i + 1) / 12, u, v)], w: 0.8, load: (1 - i / 12) ** 2 });
  };
  const half = span / 2, root = (2 * AREA) / (span * (1 + TAPER)), tip = root * TAPER;
  for (const s of [1, -1]) {
    surface(half, root, tip, X0 - 0.27 * root, -0.22, 0.27 * (root - tip), 0.085, 0.42, s, true);
    surface(1.45, 0.85, 0.5, 6.35, 0.16, 0.3, 0, 0.36, s, false);
  }
  const fin = (t, u) => [6.0 + 0.75 * t + u * (1.15 - 0.6 * t), 0.18 + 1.25 * t, 0];
  for (let i = 0; i <= 3; i++) add([fin(i / 3, 0), fin(i / 3, 1)], 0.7);
  add([fin(0, 0), fin(1, 0), fin(1, 1), fin(0, 1)], 1);
  for (const x of [1.45, 2.1, 2.75]) add(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.12 + 0.76 * i / 12), h = x === 2.1 ? 1 : 0.9; return [x + 0.2 * Math.sin(a), 0.18 + 0.82 * h * Math.sin(a), 0.54 * Math.cos(a)]; }), 0.85);
  return out;
}

export function aircraft(canvas, { span = 10, place = (w, h) => ({ x: w / 2, y: h / 2, width: Math.min(w * 0.94, h * 2) }) } = {}) {
  let target = span, now = span, lines = skeleton(span), clock = 0, prop = 0;
  const pal = palette(canvas, () => st.wake());
  const st = stage(canvas, (ctx, w, h, dt) => {
    const next = ease(now, target, dt, 8); if (Math.abs(next - now) > 1e-4) { now = Math.abs(next - target) < 0.004 ? target : next; lines = skeleton(now); }
    clock += dt; prop += dt * 9;
    const at = place(w, h), k = at.width / 21, see = camera(2.42 + 0.1 * Math.sin(clock * 0.35), 0.46 + 0.03 * Math.sin(clock * 0.27), 0.1 + 0.02 * Math.sin(clock * 0.5));
    const at2 = ([x, y, z]) => { const q = see(x - 2.6, y, z); const s = 1 / (1 - q[2] / 34); return [at.x + q[0] * k * s, at.y - q[1] * k * s, q[2]]; };
    ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, at.width * 0.62); g.addColorStop(0, fade(pal.hot1, 0.5)); g.addColorStop(1, fade(pal.hot1, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.lineJoin = "round"; const strain = Math.min(1, now / 20);
    for (const l of lines) {
      const q = l.p.map(at2), z = q.reduce((t, p) => t + p[2], 0) / q.length, near = Math.min(1, Math.max(0.28, 0.68 + z / 14));
      ctx.beginPath(); q.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p[0], p[1]));
      if (l.load !== undefined) { ctx.strokeStyle = fade(pal.hot2, 0.35 + 0.65 * l.load * strain); ctx.lineWidth = 1 + 3.2 * l.load * strain; }
      else { ctx.strokeStyle = fade(pal.line, l.w * near); ctx.lineWidth = l.w > 0.9 ? 1.6 : 1; }
      ctx.stroke();
    }
    ctx.strokeStyle = fade(pal.line, 0.35); ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * 2 * Math.PI, p = at2([-0.06, 0.98 * Math.sin(a), 0.98 * Math.cos(a)]); ctx[i ? "lineTo" : "moveTo"](p[0], p[1]); } ctx.stroke();
    ctx.strokeStyle = pal.spark; ctx.lineWidth = 2.5; ctx.beginPath();
    for (const s of [0, Math.PI]) { const a = prop + s, o = at2([-0.06, 0, 0]), p = at2([-0.06, 0.96 * Math.sin(a), 0.96 * Math.cos(a)]); ctx.moveTo(o[0], o[1]); ctx.lineTo(p[0], p[1]); } ctx.stroke();
  });
  return { set(v) { target = v; st.wake(); } };
}