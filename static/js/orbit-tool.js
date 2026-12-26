import { transfer, circular, period, RE, MU } from "./orbit.js";
import { stage, ease, num } from "./stage.js";
import { palette, camera, earth, craft, stars, fade } from "./sky.js";

const $ = (id) => document.getElementById(id);
// The height sliders are logarithmic: 200 km at one end, 400,000 km at the other.
const LO = Math.log(200), HI = Math.log(400000);
const toHeight = (s) => { const h = Math.exp(LO + (HI - LO) * (s / 1000)); return h < 2000 ? Math.round(h / 5) * 5 : Math.round(h / 50) * 50; };
const toSlide = (h) => (1000 * (Math.log(h) - LO)) / (HI - LO);
const height = { h1: 400, h2: 35786 };
let t = transfer(400, 35786), zoom = 0, phase = 0, angle = 0, spin = 0;

function update() {
  const plane = Number($("plane").value), isp = Number($("isp").value); t = transfer(height.h1, height.h2, plane, isp);
  $("h1-out").textContent = `${num(height.h1)} km`; $("h2-out").textContent = `${num(height.h2)} km`; $("plane-out").textContent = `${num(plane, 1)}°`; $("isp-out").textContent = `${isp} s`;
  $("dv1").textContent = num(t.dv1, 3); $("dv2").textContent = num(t.dv2, 3); $("total").textContent = num(t.total, 3);
  const h = Math.floor(t.time / 3600), m = Math.round((t.time % 3600) / 60);
  $("time").textContent = t.time >= 172800 ? `${num(t.time / 86400, 1)} days` : h ? `${h} h ${m} min` : `${m} min`;
  $("prop").textContent = `${num(100 * t.propellant, 1)}%`; $("v1").textContent = num(circular(t.r1), 2);
  phase = 1; angle = 0; view.wake();                                       // start the trip again at the first burn
}

// The trip loops: wait in the first orbit, coast across, settle in the second. One journey takes six seconds whatever its real length.
const see = camera(0, 1.2, 0), canvas = $("sky"), pal = palette(canvas, () => view.wake());
const view = stage(canvas, (ctx, w, h, dt) => {
  const big = Math.max(t.r1, t.r2), want = Math.min(h / 2 - 26, w / 2 - (w < 560 ? 72 : 118)) / big; zoom = zoom ? ease(zoom, want, dt, 7) : want; spin += dt * 0.06;
  const cx = w / 2, cy = h / 2, e = Math.abs(t.r2 - t.r1) / (t.r1 + t.r2), p = t.a * (1 - e * e), sign = t.r2 >= t.r1 ? 1 : -1, pace = t.time / 6;
  const across = (a) => p / (1 + sign * e * Math.cos(a)), at = (r, a) => [cx - r * zoom * Math.cos(a), cy - r * zoom * Math.sin(a)];   // burn 1 on the left, burn 2 on the right
  for (let left = dt * pace; left > 0; left -= pace / 200) {
    const s = Math.min(left, pace / 200), r = phase === 0 ? t.r1 : phase === 1 ? across(angle) : t.r2;
    angle += phase === 1 ? (Math.sqrt(MU * p) / (r * r)) * s : ((2 * Math.PI) / Math.max(period(r), pace * 1.6)) * s;
    if (phase === 0 && angle >= 0) { phase = 1; angle = 0; } else if (phase === 1 && angle >= Math.PI) phase = 2; else if (phase === 2 && angle >= Math.PI * 3) { phase = 0; angle = -Math.PI; }
  }
  ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, w, h); stars(ctx, w, h, pal, 60); earth(ctx, cx, cy, Math.max(RE * zoom, 2), pal, see, spin);
  ctx.lineWidth = 1.25; ctx.strokeStyle = fade(pal.line, 0.5); for (const r of [t.r1, t.r2]) { ctx.beginPath(); ctx.arc(cx, cy, r * zoom, 0, 7); ctx.stroke(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = pal.hot2; ctx.beginPath(); for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI, q = at(across(a), a); ctx[i ? "lineTo" : "moveTo"](...q); } ctx.stroke();
  const one = at(t.r1, 0), two = at(t.r2, Math.PI); ctx.fillStyle = pal.hot2; for (const q of [one, two]) { ctx.beginPath(); ctx.arc(...q, 5, 0, 7); ctx.fill(); }
  ctx.font = `600 15px Archivo, sans-serif`; ctx.fillStyle = pal.spark; ctx.textBaseline = "middle";
  ctx.textAlign = "right"; const [say1, say2] = w < 560 ? ["Burn 1", "Burn 2"] : ["First burn", "Second burn"]; ctx.fillText(say1, cx - (t.r2 > t.r1 && (t.r2 - t.r1) * zoom < 90 ? t.r2 : t.r1) * zoom - 14, cy); ctx.textAlign = "left"; ctx.fillText(say2, cx + (t.r1 > t.r2 && (t.r1 - t.r2) * zoom < 110 ? t.r1 : t.r2) * zoom + 14, cy);
  craft(ctx, ...at(phase === 0 ? t.r1 : phase === 1 ? across(angle) : t.r2, angle), pal, 5);
});
for (const id of ["h1", "h2"]) { $(id).value = toSlide(height[id]); $(id).addEventListener("input", () => { height[id] = toHeight(Number($(id).value)); update(); }); }
for (const id of ["plane", "isp"]) $(id).addEventListener("input", update);
document.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => { const [a, c, d] = b.dataset.set.split(",").map(Number); height.h1 = a; height.h2 = c; $("h1").value = toSlide(a); $("h2").value = toSlide(c); $("plane").value = d; update(); }));
update();