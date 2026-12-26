// Live airflow around a wing section. Smoke puffs leave the left edge together, then travel at the true local speed,
// so you can see the air above the wing arrive at the back first. Brighter air is faster.
import { flowAt, shape, RAD } from "./joukowski.js";
import { stage, ease } from "./stage.js";
import { palette, rgb } from "./sky.js";

const FIELD_V = "#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }";
const FIELD_F = `#version 300 es
precision highp float; out vec4 colour;
uniform vec2 uRes; uniform vec3 uView; uniform float uAlpha, uEps, uKap, uGap, uDpr; uniform vec3 uSky, uHot1, uHot2, uCold, uLine;
const float PI = 3.14159265359;
vec2 mul(vec2 a, vec2 b){ return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
vec2 inv(vec2 a){ return vec2(a.x, -a.y) / dot(a, a); }
vec2 root(vec2 a){ float r = length(a); float x = sqrt(max(0., .5*(r + a.x))), y = sqrt(max(0., .5*(r - a.x))); return vec2(x, a.y < 0. ? -y : y); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 w = uView.xy + (gl_FragCoord.xy - .5*uRes) * uView.z, rot = vec2(cos(uAlpha), sin(uAlpha)), z = mul(w, rot);
  vec2 s = root(mul(z, z) - vec2(4., 0.)), c0 = vec2(-uEps, uKap), a = .5*(z + s), b = .5*(z - s);
  float R = length(vec2(1. + uEps, uKap)), beta = asin(uKap / R);
  vec2 zeta = dot(a - c0, a - c0) > dot(b - c0, b - c0) ? a : b, q = zeta - c0; float r = length(q);
  vec2 iz = inv(zeta), dz = vec2(1., 0.) - mul(iz, iz), iq = inv(q), em = vec2(rot.x, -rot.y);
  float k = 2.*R*sin(uAlpha + beta);
  float psi = mul(q, em).y + (R*R*mul(rot, iq)).y + k*log(r/R);
  vec2 dW = em - R*R*mul(rot, mul(iq, iq)) + k*vec2(-iq.y, iq.x);
  float V = length(dW) / max(length(dz), 1e-4), fast = clamp((V - 1.02)/1.15, 0., 1.), slow = clamp((.97 - V)/.8, 0., 1.);
  vec3 col = mix(uSky, mix(uHot1, uHot2, smoothstep(.3, 1., fast)), min(1., pow(fast, .8)*1.15));
  col = mix(col, uCold, min(1., pow(slow, .9)*1.2));
  float d = abs(fract(psi/uGap) - .5)*uGap / max(V*uView.z, 1e-5);           // pixels to the nearest streamline
  col = mix(col, uLine, .2 * clamp(1. + .1*uDpr - abs(d)/uDpr, 0., 1.));
  float edge = (r - R) * length(dz) / uView.z;
  float up = clamp(.5 + w.y/.55, 0., 1.);
  vec3 skin = mix(vec3(.50, .53, .58), vec3(.95, .96, .97), up);
  skin = mix(vec3(1.), skin, clamp(-edge/(2.2*uDpr), 0., 1.));
  col *= mix(.55, 1., clamp(edge/(5.*uDpr), 0., 1.));
  col = mix(col, skin, clamp(.5 - edge, 0., 1.));
  colour = vec4(col + (hash(gl_FragCoord.xy) - .5)/160., 1.);
}`;
const PUFF_V = `#version 300 es
in vec2 p; in vec4 ends; in vec4 look;                                          // look: speed, fade at each end, unused
uniform vec2 uRes; uniform vec3 uView; uniform float uDpr; out vec2 at; out vec3 info;
void main(){
  vec2 a = (ends.xy - uView.xy)/uView.z, b = (ends.zw - uView.xy)/uView.z, d = b - a; float L = max(length(d), 1e-3); d /= L;
  float hw = 1.9*uDpr; vec2 c = mix(a, b, p.x*.5 + .5) + d*p.x*.6 + vec2(-d.y, d.x)*p.y*hw;
  gl_Position = vec4(c*2./uRes, 0., 1.); at = p; info = vec3(look.x, mix(look.y, look.z, p.x*.5 + .5), hw);
}`;
const PUFF_F = `#version 300 es
precision highp float; in vec2 at; in vec3 info; uniform float uDpr; uniform vec3 uLine, uSpark; out vec4 colour;
void main(){
  float V = info.x, line = clamp((1. - abs(at.y))*info.z/uDpr, 0., 1.), hot = clamp((V - 1.05)/.9, 0., 1.), cold = clamp((.95 - V)/.7, 0., 1.);
  vec3 c = mix(uLine, uSpark, hot);
  float a = line*info.y*mix(.72, 1., hot)*mix(1., .6, cold);
  colour = vec4(c*a, a);
}`;

export function airflow(canvas, options = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  const state = { alpha: 5 * RAD, target: null, foil: shape(0.1, 0.07), gap: 0.2, every: 0.62, pace: 1.25, view: () => ({ x: 0, y: 0, width: 9 }), ...options };
  if (!gl) return { set() {}, aim() {}, state };                                   // the still picture behind the canvas stays visible
  const make = (vs, fs, names) => {
    const prog = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(prog);
    return { prog, at: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])), a: (n) => gl.getAttribLocation(prog, n) };
  };
  const field = make(FIELD_V, FIELD_F, ["uRes", "uView", "uAlpha", "uEps", "uKap", "uGap", "uDpr", "uSky", "uHot1", "uHot2", "uCold", "uLine"]), puff = make(PUFF_V, PUFF_F, ["uRes", "uView", "uDpr", "uLine", "uSpark"]);
  const pal = palette(canvas, () => st.wake()), paint = (s, pairs) => { for (const [u, c] of pairs) gl.uniform3fv(s.at[u], rgb(pal[c])); };
  const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const link = (prog, name, size, stride, offset, div) => { const l = prog.a(name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(l, div); };
  const va = gl.createVertexArray(); gl.bindVertexArray(va); buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); link(field, "p", 2, 0, 0, 0);
  const vb = gl.createVertexArray(); gl.bindVertexArray(vb); buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); link(puff, "p", 2, 0, 0, 0);
  const inst = buffer(); link(puff, "ends", 4, 32, 0, 1); link(puff, "look", 4, 32, 16, 1);

  // Follow each streamline once and remember where the air is at every tick. The moving puffs just read from that.
  const DT = 0.03; let lines = [], made = "", clock = 0, data = new Float32Array(0);
  function trace(x0, x1, y0, y1) {
    const f = state.foil, a = state.alpha, o = [0, 0, 0]; lines = [];
    for (let k = Math.ceil(y0 / state.gap - 2) + 0.5; k * state.gap < y1 + 2 * state.gap; k++) {
      let x = x0, y = k * state.gap;
      for (let i = 0; i < 6; i++) { flowAt(f, a, x, y, o); y -= (o[2] - k * state.gap) / (o[0] || 1); }   // start exactly on this streamline
      const path = [];
      for (let i = 0; i < 1400 && x < x1; i++) {
        if (!flowAt(f, a, x, y, o)) break;
        path.push(x, y, Math.hypot(o[0], o[1]));
        const mx = x + o[0] * DT / 2, my = y + o[1] * DT / 2;
        if (!flowAt(f, a, mx, my, o)) break;
        x += o[0] * DT; y += o[1] * DT;
      }
      lines.push(path);
    }
  }
  const TAIL = 5, LONG = 0.3;                                                        // each puff is five short segments, 0.3 time units long
  function puffs() {
    let n = 0; const need = lines.reduce((t, p) => t + Math.ceil((p.length / 3 * DT) / state.every) + 2, 0) * TAIL * 8;
    if (data.length < need) data = new Float32Array(need * 1.3 | 0);
    for (const p of lines) {
      const last = p.length / 3 - 1, end = last * DT;
      for (let t = clock % state.every; t < end + LONG; t += state.every) for (let j = 0; j < TAIL; j++) {
        const ta = t - LONG * (1 - j / TAIL), tb = t - LONG * (1 - (j + 1) / TAIL); if (ta < 0 || tb > end) continue;
        for (const [q, tt] of [[0, ta], [2, tb]]) { const g = tt / DT, i = Math.min(last - 1, g | 0) * 3, u = g - i / 3; data[n + q] = p[i] + (p[i + 3] - p[i]) * u; data[n + q + 1] = p[i + 1] + (p[i + 4] - p[i + 1]) * u; if (q) data[n + 4] = p[i + 2]; }
        data[n + 5] = j / TAIL; data[n + 6] = (j + 1) / TAIL; data[n + 7] = 0; n += 8;
      }
    }
    return n;
  }
  const st = stage(canvas, (_, w, h, dt, dpr) => {
    if (state.target !== null) { state.alpha = ease(state.alpha, state.target, dt); if (Math.abs(state.alpha - state.target) < 1e-4) { state.alpha = state.target; state.target = null; } }
    clock += dt * state.pace;
    const v = state.view(w, h), W = canvas.width, H = canvas.height, px = v.width / W, hh = v.width * h / w / 2;
    const key = [state.alpha, state.foil.eps, state.foil.kappa, w, h, v.x, v.y, v.width].join();
    if (key !== made) { made = key; trace(v.x - v.width / 2 - 0.4, v.x + v.width / 2 + 0.4, v.y - hh, v.y + hh); }
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(field.prog); gl.bindVertexArray(va);
    gl.uniform2f(field.at.uRes, W, H); gl.uniform3f(field.at.uView, v.x, v.y, px); gl.uniform1f(field.at.uAlpha, state.alpha); gl.uniform1f(field.at.uEps, state.foil.eps);
    gl.uniform1f(field.at.uKap, state.foil.kappa); gl.uniform1f(field.at.uGap, state.gap); gl.uniform1f(field.at.uDpr, dpr);
    paint(field, [["uSky", "sky"], ["uHot1", "hot1"], ["uHot2", "hot2"], ["uCold", "cold"], ["uLine", "line"]]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const n = puffs();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(puff.prog); gl.bindVertexArray(vb);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.STREAM_DRAW);
    gl.uniform2f(puff.at.uRes, W, H); gl.uniform3f(puff.at.uView, v.x, v.y, px); gl.uniform1f(puff.at.uDpr, dpr);
    paint(puff, [["uLine", "line"], ["uSpark", "spark"]]);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n / 8);
  }, { context: "webgl2" });
  return { set(next) { Object.assign(state, next); st.wake(); }, aim(deg) { state.target = deg * RAD; st.wake(); }, state };
}
