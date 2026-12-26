import { cannon, HEIGHT } from "./cannon.js";
import { launch } from "./orbit.js";
import { room } from "./room.js";
import { num } from "./stage.js";
const $ = (id) => document.getElementById(id), canvas = $("stage"), free = room(canvas);
const gun = cannon(canvas, { speed: 7.8, place: (w) => { const b = free(w); return { x: b.x, y: b.y, room: Math.min(b.w, b.h) * 0.49 }; } });
const lap = (s) => (s > 172800 ? `${num(s / 86400, 1)} days` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const update = () => {
  const v = Number($("speed").value), s = launch(HEIGHT, v);
  const says = s.kind === "falls" ? (s.range < 1 ? "It drops straight down" : `It falls back, ${num(Math.round(s.range / 10) * 10)} km away`) : s.kind === "orbits" ? `It stays up. One lap takes ${lap(s.period)}` : "It leaves Earth for good";
  $("speed-out").textContent = `${num(v, 2)} km/s`; $("speed-says").textContent = says; $("speed").setAttribute("aria-valuetext", `${num(v, 2)} kilometres per second. ${says}`); gun.set(v);
};
$("speed").addEventListener("input", update);
document.querySelectorAll("[data-speed]").forEach((b) => b.addEventListener("click", () => { $("speed").value = b.dataset.speed; update(); }));
update();