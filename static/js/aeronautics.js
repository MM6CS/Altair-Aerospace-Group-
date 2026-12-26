import { aircraft } from "./aircraft.js";
import { glide } from "./glide.js";
import { room } from "./room.js";
import { num } from "./stage.js";
const $ = (id) => document.getElementById(id), canvas = $("stage"), free = room(canvas);
const plane = aircraft(canvas, { span: 10, place: (w) => { const b = free(w); return { x: b.x, y: b.y, width: Math.min(b.w * 1.32, b.h * 3.3) }; } });
const update = () => {
  const b = Number($("span").value), g = glide(b), says = `From 1 km up, it glides ${num(g.ratio, 1)} km`;
  $("span-out").textContent = `${num(b, 1)} m`; $("span-says").textContent = says;
  $("span-more").textContent = `Longer wings glide further but bend harder where they meet the body${Math.abs(b - 10) < 0.05 ? "" : `: here, ${num(g.load, 1)} times as hard as at 10 m`}. The bright lines carry that load.`;
  $("span").setAttribute("aria-valuetext", `${num(b, 1)} metres. ${says}`); plane.set(b);
};
$("span").addEventListener("input", update); update();