// A satellite in a circular orbit, with the Earth turning beneath it. One second on screen is four minutes.
import { stage, ease } from "./stage.js";
import { palette, camera, earth, craft, stars, fade } from "./sky.js";
import { period, RE } from "./orbit.js";

export function globe(canvas, { height = 400, place = (w, h) => ({ x: w / 2, y: h / 2, room: Math.min(w, h) * 0.44 }) } = {}) {
  let target = height, alt = height, angle = 2.2, spin = 0; const see = camera(0, 0.42, -0.3);
  const pal = palette(canvas, () => st.wake());
  const st = stage(canvas, (ctx, w, h, dt) => {
    alt = Math.exp(ease(Math.log(alt), Math.log(target), dt, 7));
    const t = dt * 240; angle += (2 * Math.PI * t) / period(RE + alt); spin += (2 * Math.PI * t) / 86164;
    const at = place(w, h), k = 1 + alt / RE, R = Math.min(at.room * 0.86, at.room * 1.28 / k);
    ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, w, h); stars(ctx, w, h, pal);
    const on = (a) => { const [x, y, z] = see(k * Math.sin(a), 0, k * Math.cos(a)); return [at.x + x * R, at.y - y * R, z]; };
    const ring = (front) => { ctx.beginPath(); let pen = false; for (let i = 0; i <= 180; i++) { const [x, y, z] = on((i / 180) * 2 * Math.PI); if (z >= 0 === front) { ctx[pen ? "lineTo" : "moveTo"](x, y); pen = true; } else pen = false; } ctx.strokeStyle = fade(pal.line, front ? 0.6 : 0.3); ctx.lineWidth = 1.25; ctx.stroke(); };
    const [sx, sy, sz] = on(angle);
    const ship = () => { for (let i = 26; i > 0; i--) { const [a, b, za] = on(angle - i * 0.028), [c, d] = on(angle - (i - 1) * 0.028); if (za >= 0 !== sz >= 0) continue; ctx.strokeStyle = fade(pal.spark, (1 - i / 26) * 0.9); ctx.lineWidth = 3 * (1 - i / 30); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); } craft(ctx, sx, sy, pal, 4.5); };
    ring(false); if (sz < 0) ship(); earth(ctx, at.x, at.y, R, pal, see, spin); ring(true); if (sz >= 0) ship();
  });
  return { set(v) { target = v; st.wake(); } };
}