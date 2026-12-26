// Exact potential flow around a Joukowski aerofoil. No page code in here, so it can be tested on its own.
//
// A circle of radius R centred at (-eps, kappa) passes through 1 in the zeta plane.
// z = zeta + 1/zeta turns it into an aerofoil with a sharp trailing edge at z = 2.
// Freestream speed is 1. Lengths are in the units of the z plane (chord is about 4).

export const RAD = Math.PI / 180;

export function shape(eps, kappa) {
  const R = Math.hypot(1 + eps, kappa);
  return { eps, kappa, R, beta: Math.asin(kappa / R) };
}

// A point on the circle at angle t, its image on the surface, and dz/dzeta there.
function surface(s, t) {
  const x = -s.eps + s.R * Math.cos(t), y = s.kappa + s.R * Math.sin(t), m = x * x + y * y;
  const ix = x / m, iy = -y / m;                         // 1/zeta
  return { zx: x + ix, zy: y + iy, dx: 1 - (ix * ix - iy * iy), dy: -2 * ix * iy };
}

export function outline(s, n = 400) {
  const pts = [];
  for (let k = 0; k < n; k++) { const p = surface(s, -s.beta + (2 * Math.PI * k) / n); pts.push([p.zx, p.zy]); }
  return pts;
}

// Chord, and thickness and camber as fractions of it, measured from the outline.
export function measure(s) {
  const p = outline(s, 2000);
  let min = Infinity, at = 0;
  p.forEach(([x], i) => { if (x < min) { min = x; at = i; } });
  const chord = 2 - min;
  const upper = p.slice(0, at + 1).reverse(), lower = p.slice(at).concat([p[0]]);
  const yAt = (side, x) => {
    for (let i = 1; i < side.length; i++) if (side[i][0] >= x) {
      const [x0, y0] = side[i - 1], [x1, y1] = side[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1);
    }
    return 0;
  };
  let thickness = 0, camber = 0;
  for (let k = 1; k < 200; k++) {
    const x = min + (chord * k) / 200, u = yAt(upper, x), l = yAt(lower, x);
    thickness = Math.max(thickness, u - l);
    camber = Math.max(camber, (u + l) / 2);
  }
  return { chord, thickness: thickness / chord, camber: camber / chord, nose: min };
}

// Find the circle that gives a chosen thickness and camber.
export function design(thickness, camber) {
  let eps = 0.77 * thickness, kappa = 2 * camber;
  for (let i = 0; i < 12; i++) {
    const m = measure(shape(eps, kappa));
    eps *= m.thickness > 0 ? thickness / m.thickness : 1;
    kappa = camber > 0 ? kappa * (camber / (m.camber || 1e-9)) : 0;
  }
  return shape(eps, kappa);
}

// Kutta condition: circulation that makes the flow leave the trailing edge smoothly.
export const circulation = (s, alpha) => 4 * Math.PI * s.R * Math.sin(alpha + s.beta);

// Speed on the surface at circle angle t.
export function surfaceSpeed(s, alpha, t) {
  const p = surface(s, t);
  const q = 2 * Math.sin(t - alpha) + circulation(s, alpha) / (2 * Math.PI * s.R);
  return Math.abs(q) / Math.hypot(p.dx, p.dy);
}

export function solve(s, alpha, m = measure(s)) {
  const gamma = circulation(s, alpha);
  return { gamma, cl: (2 * gamma) / m.chord, zeroLift: -s.beta, slope: (8 * Math.PI * s.R) / m.chord };
}

// Pressure coefficient along the upper and lower surfaces, x from 0 (nose) to 1 (tail).
export function pressure(s, alpha, n = 360, m = measure(s)) {
  const pts = [];
  for (let k = 1; k < n; k++) {
    const t = -s.beta + (2 * Math.PI * k) / n, p = surface(s, t);
    pts.push({ x: (p.zx - m.nose) / m.chord, cp: 1 - surfaceSpeed(s, alpha, t) ** 2 });
  }
  let nose = 0;
  pts.forEach((p, i) => { if (p.x < pts[nose].x) nose = i; });
  return { upper: pts.slice(0, nose + 1).reverse(), lower: pts.slice(nose) };
}

// Lift and drag found the long way: add up pressure around the skin. Used only as a check.
export function integrateForces(s, alpha, n = 20000) {
  const m = measure(s);
  let fx = 0, fy = 0, prev = surface(s, -s.beta);
  for (let k = 1; k <= n; k++) {
    const cur = surface(s, -s.beta + (2 * Math.PI * k) / n);
    const cp = 1 - surfaceSpeed(s, alpha, -s.beta + (2 * Math.PI * (k - 0.5)) / n) ** 2;
    fx -= cp * (cur.zy - prev.zy);
    fy += cp * (cur.zx - prev.zx);
    prev = cur;
  }
  const c = Math.cos(alpha), si = Math.sin(alpha);
  return { cl: (fy * c - fx * si) / m.chord, cd: (fx * c + fy * si) / m.chord };
}

// Flow at any point outside the aerofoil, in wind axes (the stream comes from the left at speed 1).
// Fills out with x velocity, y velocity and stream function. Returns false inside the aerofoil.
export function flowAt(s, alpha, x, y, out) {
  const ca = Math.cos(alpha), sa = Math.sin(alpha);
  const zx = x * ca - y * sa, zy = x * sa + y * ca;                                  // into the aerofoil's own axes
  const qx = zx * zx - zy * zy - 4, qy = 2 * zx * zy, m = Math.hypot(qx, qy);
  let rx = Math.sqrt(Math.max(0, (m + qx) / 2)), ry = Math.sqrt(Math.max(0, (m - qx) / 2)); if (qy < 0) ry = -ry;
  const ax = (zx + rx) / 2 + s.eps, ay = (zy + ry) / 2 - s.kappa, bx = (zx - rx) / 2 + s.eps, by = (zy - ry) / 2 - s.kappa;
  const far = ax * ax + ay * ay > bx * bx + by * by, px = far ? ax : bx, py = far ? ay : by;  // zeta minus the circle's centre
  const r2 = px * px + py * py; if (r2 < s.R * s.R * 0.9999) return false;
  const ix = px / r2, iy = -py / r2, k = 2 * s.R * Math.sin(alpha + s.beta);           // k is circulation / 2 pi
  const i2x = ix * ix - iy * iy, i2y = 2 * ix * iy, RR = s.R * s.R;
  const wx = ca - RR * (ca * i2x - sa * i2y) - k * iy, wy = -sa - RR * (ca * i2y + sa * i2x) + k * ix;   // dW/dzeta
  const cx = px - s.eps, cy = py + s.kappa, c2 = cx * cx + cy * cy, jx = cx / c2, jy = -cy / c2;
  const dx = 1 - (jx * jx - jy * jy), dy = -2 * jx * jy, d2 = dx * dx + dy * dy || 1e-12;               // dz/dzeta
  const ux = (wx * dx + wy * dy) / d2, uy = -(wy * dx - wx * dy) / d2;                // conjugate of dW/dz
  out[0] = ux * ca + uy * sa; out[1] = uy * ca - ux * sa;
  out[2] = (py * ca - px * sa) + RR * (iy * ca + ix * sa) + k * Math.log(Math.sqrt(r2) / s.R);
  return true;
}
