// The part of a scene that the words and the control panel leave free, in pixels.
export function room(canvas) {
  const scene = canvas.closest(".scene"), say = scene.querySelector(".say"), panel = scene.querySelector(".panel");
  return (w) => {
    const top = canvas.getBoundingClientRect().top, p = panel.getBoundingClientRect(), s = say.getBoundingClientRect();
    const [x0, x1, y0, y1] = w > 860 ? [w * 0.47, w * 0.985, 76, p.top - top - 6] : [0, w, s.bottom - top - 12, p.top - top];
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: Math.max(80, y1 - y0) };
  };
}