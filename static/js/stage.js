// Sizes a canvas, draws it, and keeps it moving only while it is on screen.
// draw(ctx, w, h, dt, dpr) runs once per frame. Visitors who ask for less motion get dt = 0 and a redraw only when something changes.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export function stage(canvas, draw, { context = "2d", live = true } = {}) {
  const ctx = context === "2d" ? canvas.getContext("2d") : null;
  let visible = false, frame = 0, last = 0, left = 0;
  const run = (now) => {
    frame = 0;
    const dt = calm.matches ? 0 : Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now;   // a busy computer can hand back an older time, so never go backwards
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); }
    draw(ctx, w, h, dt, dpr); canvas.dataset.ready = "true";
    left -= 1;
    if (visible && ((live && !calm.matches) || left > 0)) ask();
  };
  const ask = () => { if (!frame) frame = requestAnimationFrame(run); };
  const wake = () => { left = 60; last = performance.now(); ask(); };        // enough frames for any easing to settle
  new ResizeObserver(wake).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);
  return { wake, calm };
}
// Eases a value towards a target; jumps straight there for visitors who ask for less motion.
export const ease = (from, to, dt, rate = 9) => (calm.matches ? to : from + (to - from) * (1 - Math.exp(-dt * rate)));
export const num = (v, d = 0) => v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-(?=0(\.0*)?$)/, "").replace("-", "\u2212");
