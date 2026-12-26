// Two-burn (Hohmann) transfer between circular Earth orbits. No page code in here, so it can be tested on its own.
export const MU = 398600.4418;   // km^3/s^2, Earth
export const RE = 6378.137;      // km, equatorial radius
export const G0 = 9.80665;       // m/s^2

export const circular = (r) => Math.sqrt(MU / r);
export const period = (a) => 2 * Math.PI * Math.sqrt(a ** 3 / MU);
const speedAt = (r, a) => Math.sqrt(MU * (2 / r - 1 / a));
const turn = (v1, v2, angle) => Math.sqrt(v1 * v1 + v2 * v2 - 2 * v1 * v2 * Math.cos(angle));

// h1, h2: altitudes in km. plane: plane change in degrees, all made at the higher orbit, where it is cheapest
// to do in a single burn. isp in seconds. Speeds come back in km/s, time in seconds.
export function transfer(h1, h2, plane = 0, isp = 320) {
  const r1 = RE + h1, r2 = RE + h2, a = (r1 + r2) / 2, i = (plane * Math.PI) / 180;
  const up = r2 >= r1;
  const dv1 = turn(circular(r1), speedAt(r1, a), up ? 0 : i);
  const dv2 = turn(speedAt(r2, a), circular(r2), up ? i : 0);
  const total = dv1 + dv2;
  return { r1, r2, a, dv1, dv2, total, time: period(a) / 2, propellant: 1 - Math.exp((-total * 1000) / (isp * G0)) };
}

// Fire something sideways from height h (km) at speed v (km/s), with no air. Does it fall, orbit or leave?
// Its path is r = p / (1 + k cos(theta)), with theta measured from the launch point.
export function launch(h, v) {
  const r = RE + h, k = (v * v * r) / MU - 1, p = r * (1 + k), low = k < 0 ? p / (1 - k) : r;
  if (k >= 1) return { kind: "escapes", k, p, r };
  if (low < RE) { const theta = v > 0 ? Math.acos(Math.min(1, (p / RE - 1) / k)) : 0; return { kind: "falls", k, p, r, theta, range: RE * theta }; }
  const a = p / (1 - k * k); return { kind: "orbits", k, p, r, high: a * (1 + Math.abs(k)) - RE, low: low - RE, period: period(a) };
}
