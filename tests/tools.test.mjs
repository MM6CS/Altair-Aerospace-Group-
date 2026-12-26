// Run with: node --test "tests/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import * as J from "../static/js/joukowski.js";
import * as O from "../static/js/orbit.js";
import { glide } from "../static/js/glide.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: got ${a}, expected ${b} within ${tol}`);

test("a flat plate matches thin aerofoil theory, CL = 2 pi sin(alpha)", () => {
  const plate = J.shape(0, 0);
  for (const a of [-4, 0, 2, 5, 10]) near(J.solve(plate, a * J.RAD).cl, 2 * Math.PI * Math.sin(a * J.RAD), 1e-3, `CL at ${a} deg`);
});

test("adding up surface pressure gives the same lift as the circulation, and no drag", () => {
  for (const [t, c] of [[0.09, 0], [0.12, 0.02], [0.15, 0.04]]) for (const a of [-2, 4, 9]) {
    const s = J.design(t, c), kj = J.solve(s, a * J.RAD).cl, p = J.integrateForces(s, a * J.RAD);
    near(p.cl, kj, 2e-3, `CL, t/c ${t}, camber ${c}, ${a} deg`);
    near(p.cd, 0, 2e-3, `CD, t/c ${t}, camber ${c}, ${a} deg`);
  }
});

test("design() returns the thickness and camber it was asked for", () => {
  for (const [t, c] of [[0.06, 0], [0.12, 0.02], [0.18, 0.06]]) {
    const m = J.measure(J.design(t, c));
    near(m.thickness, t, 5e-4, "thickness"); near(m.camber, c, 5e-4, "camber");
  }
});

test("lift is zero at the zero-lift angle", () => {
  const s = J.design(0.12, 0.03);
  near(J.solve(s, J.solve(s, 0).zeroLift).cl, 0, 1e-12, "CL");
});

test("300 km to geostationary matches textbook delta-v", () => {
  const t = O.transfer(300, 35786);
  near(t.dv1, 2.426, 0.005, "burn 1"); near(t.dv2, 1.467, 0.005, "burn 2"); near(t.total, 3.893, 0.008, "total");
  near(t.time / 3600, 5.275, 0.02, "hours");
});

test("transfers are symmetric, and going nowhere costs nothing", () => {
  near(O.transfer(400, 20200, 10).total, O.transfer(20200, 400, 10).total, 1e-12, "there and back");
  near(O.transfer(500, 500).total, 0, 1e-12, "same orbit");
  near(O.transfer(500, 500, 60).total, O.circular(O.RE + 500), 1e-9, "a 60 degree turn costs one orbital speed");
});

test("geostationary period is one sidereal day", () => near(O.period(O.RE + 35786), 86164, 5, "seconds"));

test("the moving air follows the stream function, and there is no air inside the wing", () => {
  const s = J.design(0.13, 0.03), a = 6 * J.RAD, d = 1e-5, at = (x, y) => { const o = [0, 0, 0]; assert.ok(J.flowAt(s, a, x, y, o), `air at ${x}, ${y}`); return o; };
  for (const [x, y] of [[-3, 0.4], [-1, 1.1], [0.5, 0.9], [1, -1], [3, 0.2]]) {
    const [u, v] = at(x, y);
    near(u, (at(x, y + d)[2] - at(x, y - d)[2]) / (2 * d), 1e-5, `u at ${x}, ${y}`); near(v, -(at(x + d, y)[2] - at(x - d, y)[2]) / (2 * d), 1e-5, `v at ${x}, ${y}`);
  }
  const [u, v] = at(-400, 3); near(u, 1, 5e-3, "speed far ahead"); near(v, 0, 5e-3, "slope far ahead");
  assert.equal(J.flowAt(s, a, 0, 0.1, [0, 0, 0]), false);
});

test("air over a lifting wing reaches the back first, and with no lift both sides arrive together", () => {
  const s = J.design(0.12, 0.02), chord = J.measure(s).chord, o = [0, 0, 0], dt = 2e-3;
  const arrive = (a, psi) => {
    let x = -8, y = psi, t = 0; for (let i = 0; i < 30; i++) { J.flowAt(s, a, x, y, o); y -= (o[2] - psi) / o[0]; }
    for (; x < 2 * Math.cos(a); t += dt) { J.flowAt(s, a, x, y, o); const mx = x + o[0] * dt / 2, my = y + o[1] * dt / 2; J.flowAt(s, a, mx, my, o); x += o[0] * dt; y += o[1] * dt; }
    return t;
  };
  const gap = (a) => (arrive(a, -0.1) - arrive(a, 0.1)) / chord;
  near(gap(J.solve(s, 0).zeroLift), 0, 0.01, "no lift"); near(gap(5 * J.RAD), 0.32, 0.01, "5 degrees"); near(gap(10 * J.RAD), 0.53, 0.01, "10 degrees");
});

test("firing sideways: falls when slow, orbits at orbital speed, leaves at escape speed", () => {
  const v = O.circular(O.RE + 300), round = O.launch(300, v), far = O.launch(300, 10.85);
  assert.equal(round.kind, "orbits"); near(round.high, 300, 1e-6, "high"); near(round.low, 300, 1e-6, "low"); near(round.period, O.period(O.RE + 300), 1e-6, "lap");
  assert.equal(O.launch(300, 1).kind, "falls"); near(O.launch(300, 0).range, 0, 1e-9, "dropped");
  // Slow and near the ground the Earth looks flat, so range is speed times sqrt(2h/g).
  near(O.launch(1, 0.1).range, 0.1 * Math.sqrt(2 / (O.MU / O.RE ** 2)), 0.01, "flat Earth range");
  assert.equal(far.kind, "orbits"); assert.ok(far.high > 384400, "reaches the distance of the Moon");
  assert.equal(O.launch(300, v * 1.4143).kind, "escapes"); assert.equal(O.launch(300, v * 1.414).kind, "orbits");
});

test("twice the span glides twice as far and bends the root twice as hard", () => {
  const a = glide(10), b = glide(20); near(b.ratio / a.ratio, 2, 1e-12, "glide"); near(b.load, 2, 1e-12, "load"); assert.ok(a.ratio > 12 && a.ratio < 16, "a believable light aircraft");
});
