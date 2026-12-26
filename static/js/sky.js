// Shared drawing for the scenes: colours from the page, a simple 3D view, and the Earth as a lit globe with grid lines.
const D = Math.PI / 180;

// Scenes take their colours from CSS, so they follow the red or blue scheme and light or dark mode.
const NAMES = ["sky", "deep", "hot1", "hot2", "cold", "line", "spark"];
export function palette(el, onChange) {
  const read = () => { const s = getComputedStyle(el); for (const n of NAMES) pal[n] = s.getPropertyValue(`--${n}`).trim(); };
  const pal = {}; read();
  document.addEventListener("themechange", () => { read(); onChange?.(); });
  return pal;
}
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
export const fade = (hex, a) => `rgb(${rgb(hex).map((v) => Math.round(v * 255)).join(" ")} / ${a})`;

// x right, y up, z towards the viewer. yaw turns about the vertical, pitch tips the top forward, roll tilts the picture.
export function camera(yaw, pitch, roll = 0) {
  const [cy, sy, cp, sp, cr, sr] = [yaw, pitch, roll].flatMap((a) => [Math.cos(a), Math.sin(a)]);
  return (x, y, z) => { const x1 = x * cy + z * sy, z1 = z * cy - x * sy, y1 = y * cp - z1 * sp, z2 = z1 * cp + y * sp; return [x1 * cr - y1 * sr, x1 * sr + y1 * cr, z2]; };
}

// The Earth, lit from the upper left. see is a camera, spin turns the grid.
export function earth(ctx, cx, cy, R, pal, see, spin = 0) {
  let g = ctx.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.22);
  g.addColorStop(0, fade(pal.hot2, 0.42)); g.addColorStop(0.25, fade(pal.hot1, 0.2)); g.addColorStop(1, fade(pal.hot1, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, 7); ctx.fill();
  g = ctx.createRadialGradient(cx - R * 0.5, cy - R * 0.55, R * 0.1, cx - R * 0.15, cy - R * 0.2, R * 1.25);
  g.addColorStop(0, pal.hot1); g.addColorStop(0.55, pal.deep); g.addColorStop(1, pal.cold);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  if (R > 14) {
    ctx.strokeStyle = fade(pal.line, 0.34); ctx.lineWidth = 1; ctx.beginPath();
    const trace = (f) => { let on = false; for (let i = 0; i <= 60; i++) { const [x, y, z] = see(...f(i / 60)); if (z > 0.01) { ctx[on ? "lineTo" : "moveTo"](cx + x * R, cy - y * R); on = true; } else on = false; } };
    const every = R > 90 ? 15 : 30;
    for (let lon = 0; lon < 360; lon += every) trace((t) => { const a = (t * 180 - 90) * D, b = lon * D + spin; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]; });
    for (let lat = -90 + every; lat < 90; lat += every) trace((t) => { const a = lat * D, b = t * 360 * D; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)]; });
    ctx.stroke();
  }
  ctx.strokeStyle = fade(pal.hot2, 0.75); ctx.lineWidth = 1.25; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
}

// A moving craft: a bright dot with a soft halo.
export function craft(ctx, x, y, pal, r = 5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5); g.addColorStop(0, fade(pal.spark, 0.55)); g.addColorStop(1, fade(pal.spark, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = pal.spark; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

// The same few stars every time, thinly spread.
export function stars(ctx, w, h, pal, n = 90) {
  let s = 7; const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const x = next() * w, y = next() * h, b = next(); ctx.fillStyle = fade(pal.line, 0.12 + 0.4 * b * b); ctx.fillRect(x, y, b > 0.85 ? 2 : 1.2, b > 0.85 ? 2 : 1.2); }
}