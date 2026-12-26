// How far a light aircraft glides, and how hard its wing roots work, as the span changes and the wing area stays the same.
// Best glide ratio = 1/2 sqrt(pi e A / CD0). Root bending load grows in step with span for the same lift.
export function glide(span, { area = 12, cd0 = 0.028, e = 0.8, base = 10 } = {}) {
  const aspect = (span * span) / area;
  return { aspect, ratio: 0.5 * Math.sqrt((Math.PI * e * aspect) / cd0), load: span / base };
}