import { airflow } from "./flow.js";
import { design, solve, measure, pressure, RAD } from "./joukowski.js";

const $ = (id) => document.getElementById(id);
const num = (v, d) => v.toFixed(d).replace(/^-(0\.?0*)$/, "$1").replace("-", "\u2212");
const field = airflow($("flow"), { gap: 0.17, every: 0.52, view: (w, h) => ({ width: Math.max(7, 3.9 * (w / h)), x: 0.1, y: 0 }) });
const svg = $("cp"), tip = $("tip");
let curves, scale, lowest = -1, exact = null;     // exact holds the zero-lift angle, which falls between slider steps

function update() {
  const a = exact ?? Number($("alpha").value), t = Number($("thick").value) / 100, c = Number($("camber").value) / 100;
  const foil = design(t, c), m = measure(foil), s = solve(foil, a * RAD, m);
  $("alpha-out").textContent = `${num(a, 1)}°`; $("thick-out").textContent = `${num(t * 100, 1)}%`; $("camber-out").textContent = `${num(c * 100, 1)}%`;
  $("cl").textContent = num(s.cl, 3); $("zero").textContent = `${num(s.zeroLift / RAD, 2)}°`; $("slope").textContent = num(s.slope * RAD, 3);
  curves = pressure(foil, a * RAD, 720, m);
  const low = Math.min(...curves.upper.map((p) => p.cp), ...curves.lower.map((p) => p.cp));
  $("peak").textContent = num(low, 2); lowest = low;
  field.set({ foil, alpha: a * RAD });
  plot(low);
}

// Pressure plot. The axis points down, as aerodynamicists draw it, so suction on the upper surface sits on top.
function plot(low) {
  const W = svg.clientWidth, H = svg.clientHeight, L = 46, R = 22, T = 12, B = 40, bottom = 1, top = Math.min(-1.5, Math.floor(low * 1.05 * 2) / 2);
  const x = (v) => L + v * (W - L - R), y = (v) => T + ((v - top) / (bottom - top)) * (H - T - B);
  scale = { x, y, W, H, L, R, T, B };
  const step = [0.5, 1, 2, 5, 10].find((s) => (bottom - top) / s <= 6) || 20;
  let g = "";
  for (let v = bottom; v >= top - 1e-9; v -= step) g += `<line class="${Math.abs(v) < 1e-9 ? "zero" : "grid"}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${num(v, step < 1 ? 1 : 0)}</text>`;
  for (const v of [0, 0.25, 0.5, 0.75, 1]) g += `<text x="${x(v)}" y="${H - B + 22}" text-anchor="middle">${v * 100}%</text>`;
  const path = (pts) => "M" + pts.map((p) => `${x(p.x).toFixed(1)} ${y(p.cp).toFixed(1)}`).join("L");
  const mid = (pts, at) => pts.reduce((b, p) => (Math.abs(p.x - at) < Math.abs(b.x - at) ? p : b));
  const u = mid(curves.upper, 0.42), l = mid(curves.lower, 0.42), above = u.cp <= l.cp;
  g += `<path d="${path(curves.lower)}" fill="none" stroke="var(--data-b)" stroke-width="2"/><path d="${path(curves.upper)}" fill="none" stroke="var(--data-a)" stroke-width="2"/>`;
  g += `<text x="${x(u.x)}" y="${y(u.cp) + (above ? -10 : 20)}">Upper surface</text><text x="${x(l.x)}" y="${y(l.cp) + (above ? 20 : -10)}">Lower surface</text>`;
  g += `<g id="cross" visibility="hidden"><line class="hair" y1="${T}" y2="${H - B}"/><circle r="5" fill="var(--data-a)"/><circle r="5" fill="var(--data-b)"/></g>`;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g;
}
function hover(e) {
  const box = svg.getBoundingClientRect(), k = 1;
  const at = Math.min(1, Math.max(0, ((e.clientX - box.left) / k - scale.L) / (scale.W - scale.L - scale.R)));
  const near = (pts) => pts.reduce((b, p) => (Math.abs(p.x - at) < Math.abs(b.x - at) ? p : b));
  const u = near(curves.upper), l = near(curves.lower), g = $("cross"), px = scale.x(at);
  g.setAttribute("visibility", "visible");
  g.children[0].setAttribute("x1", px); g.children[0].setAttribute("x2", px);
  [[1, u], [2, l]].forEach(([i, p]) => { g.children[i].setAttribute("cx", scale.x(p.x)); g.children[i].setAttribute("cy", scale.y(p.cp)); });
  tip.hidden = false;
  tip.innerHTML = `${Math.round(at * 100)}% of the way back<br>Upper ${num(u.cp, 2)}<br>Lower ${num(l.cp, 2)}`;
  tip.style.top = `${box.top - svg.parentElement.getBoundingClientRect().top + 8}px`;
  tip.style.left = `${Math.min(px * k + 14, box.width - tip.offsetWidth)}px`;
}
svg.addEventListener("pointermove", hover); svg.addEventListener("pointerdown", hover);
svg.addEventListener("pointerleave", () => { tip.hidden = true; $("cross")?.setAttribute("visibility", "hidden"); });
for (const id of ["alpha", "thick", "camber"]) $(id).addEventListener("input", () => { exact = null; update(); });
document.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => { exact = null; [$("alpha").value, $("thick").value, $("camber").value] = b.dataset.set.split(","); update(); }));
$("zero-lift").addEventListener("click", () => { const t = Number($("thick").value) / 100, c = Number($("camber").value) / 100; exact = solve(design(t, c), 0).zeroLift / RAD; $("alpha").value = exact; update(); });
update();
new ResizeObserver(() => plot(lowest)).observe(svg);
