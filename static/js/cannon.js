// Newton's cannon: fire sideways from 300 km up and see whether it falls, orbits or escapes. One second is eight minutes.
import { stage, ease } from "./stage.js";
import { palette, camera, earth, craft, stars, fade } from "./sky.js";
import { launch, MU, RE } from "./orbit.js";

export const HEIGHT = 300;
export function cannon(canvas, { speed = 7.8, place = (w, h) => ({ x: w / 2, y: h / 2, room: Math.min(w, h) * 0.45 }) } = {}) {
  let shot = launch(HEIGHT, speed), theta = 0, rest = 0, zoom = 0, spin = 0; const see = camera(0, 1.2, 0);
  const pal = palette(canvas, () => st.wake()), radius = (a) => shot.p / Math.max(1e-6, 1 + shot.k * Math.cos(a));
  const st = stage(canvas, (ctx, w, h, dt) => {
    const at = place(w, h), far = shot.kind === "orbits" ? RE + shot.high : shot.kind === "falls" ? shot.r : RE * 5, want = at.room / Math.min(far * 1.04, RE * 5.4);
    zoom = zoom ? ease(zoom, want, dt, 5) : want; spin += dt * 0.035;
    const R = RE * zoom, end = shot.kind === "falls" ? shot.theta : shot.kind === "orbits" ? 2 * Math.PI : Math.acos(Math.max(-1, -1 / shot.k)) - 0.02;
    const xy = (a) => { const r = radius(a) * zoom; return [at.x + r * Math.sin(a), at.y - r * Math.cos(a)]; };
    for (let left = dt * 480; left > 0; left -= 20) { if (rest > 0) { rest -= 20; if (rest <= 0) theta = 0; continue; } theta += (Math.sqrt(MU * shot.p) / radius(theta) ** 2) * Math.min(20, left); if (shot.kind === "orbits") theta %= 2 * Math.PI; else if (theta >= end || radius(theta) * zoom > at.room * 2.6) { theta = Math.min(theta, end); rest = 420; } }
    ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, w, h); stars(ctx, w, h, pal); earth(ctx, at.x, at.y, R, pal, see, spin);
    ctx.setLineDash([2, 6]); ctx.strokeStyle = fade(pal.line, 0.75); ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 220; i++) { const [x, y] = xy((i / 220) * end); if (Math.hypot(x - at.x, y - at.y) > Math.max(w, h) * 1.5) break; ctx[i ? "lineTo" : "moveTo"](x, y); } ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = pal.spark; ctx.lineWidth = 2.5; ctx.beginPath(); const n = Math.max(2, Math.ceil(theta * 60));
    for (let i = 0; i <= n; i++) { const [x, y] = xy((i / n) * theta); ctx[i ? "lineTo" : "moveTo"](x, y); } ctx.stroke();
    const top = at.y - shot.r * zoom; ctx.fillStyle = pal.hot2; ctx.fillRect(at.x - 4, top - 4, 8, 8);
    if (shot.kind === "falls" && rest > 0) { const [x, y] = xy(end); ctx.strokeStyle = pal.hot2; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.stroke(); }
    craft(ctx, ...xy(theta), pal, 4.5);
  });
  return { set(v) { shot = launch(HEIGHT, Math.max(v, 0.03));   // a dead drop has no sideways path to follow, so give it a nudge
     theta = st.calm.matches ? (shot.kind === "falls" ? shot.theta : 1.2) : Math.min(theta, shot.kind === "falls" ? shot.theta : theta); if (shot.kind === "falls" && theta >= shot.theta) theta = 0; rest = 0; st.wake(); } };
}