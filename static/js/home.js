import { airflow } from "./flow.js";
import { globe } from "./globe.js";
import { room } from "./room.js";
import { num } from "./stage.js";
import { design, solve, measure, RAD } from "./joukowski.js";
import { period, circular, RE } from "./orbit.js";

const $ = (id) => document.getElementById(id), scene = $("scene"), air = $("air"), space = $("space");
const foil = design(0.13, 0.03), size = measure(foil), free = room(air), freeSpace = room(space);
const wind = airflow(air, { foil, alpha: 5 * RAD, view: (w, h) => { const b = free(w), k = Math.min((b.w * 0.74) / 4, b.h / (w > 860 ? 2.7 : 2.2)); return { width: w / k, x: -(b.x - w / 2) / k, y: (b.y - h / 2) / k }; } });
let planet = null;

const tilt = () => {
  const deg = Number($("tilt").value), text = `${num(deg, 1)}°`, says = `Lift coefficient ${num(solve(foil, deg * RAD, size).cl, 2)}`;
  $("tilt-out").textContent = text; $("tilt-says").textContent = says; $("tilt").setAttribute("aria-valuetext", `${text}, ${says}`); wind.aim(deg);
};
const LO = Math.log(200), HI = Math.log(35786);
const lap = (s) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h >= 23 && s > 86000 ? "one day" : h ? `${h} h ${m} min` : `${m} min`; };
const height = () => {
  const raw = Math.exp(LO + (HI - LO) * ($("height").value / 1000)), h = $("height").value >= 1000 ? 35786 : raw < 2000 ? Math.round(raw / 10) * 10 : Math.round(raw / 100) * 100, t = period(RE + h);
  $("height-out").textContent = `${num(h)} km`; $("height-says").textContent = `One lap takes ${lap(t)}`;
  $("height-more").textContent = h === 35786 ? "At this height a satellite keeps pace with the turning Earth, so it stays above one spot. TV satellites live here." : `It travels at ${num(circular(RE + h), 1)} km every second. Higher orbits are slower. One second here is four minutes up there.`;
  $("height").setAttribute("aria-valuetext", `${num(h)} km, one lap takes ${lap(t)}`); planet?.set(h); return h;
};
$("tilt").addEventListener("input", tilt); $("height").addEventListener("input", height); tilt(); height();

const views = [...scene.querySelectorAll("[data-scene]")];
views.forEach((b) => b.addEventListener("click", () => {
  const up = b.dataset.scene === "space"; views.forEach((o) => o.setAttribute("aria-pressed", o === b));
  scene.toggleAttribute("data-tone", up); if (up) scene.dataset.tone = "blue";
  scene.querySelectorAll("[data-for]").forEach((d) => { d.hidden = d.dataset.for !== b.dataset.scene; }); air.hidden = up; space.hidden = !up;
  if (up && !planet) planet = globe(space, { height: height(), place: (w) => { const f = freeSpace(w); return { x: f.x, y: f.y, room: Math.min(f.w, f.h) * 0.5 }; } });
}));

// Who checks the simulations
const cells = [...document.querySelectorAll(".cells i")], says = document.querySelector(".verdict"), ways = [...document.querySelectorAll("[data-passed]")];
ways.forEach((b) => b.addEventListener("click", () => {
  const n = Number(b.dataset.passed); ways.forEach((o) => o.setAttribute("aria-pressed", o === b)); cells.forEach((c, i) => c.classList.toggle("no", i >= n));
  says.textContent = n ? `${n} of the 13 faulty simulations were accepted.` : "None of the 13 got through. Every fault was caught.";
}));