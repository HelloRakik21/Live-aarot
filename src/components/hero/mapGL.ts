import { BOUNDS, HUB_KM, buildZoneTexture, type SceneArea } from "./zone";

export type Cam = { panX: number; panY: number; zoom: number; shiftX: number; shiftY: number; fadeX: number };
export type Live = { time: number; open: number; sel: number; hot: number; hotT: number };

const TILT = 0.85;
const K = Math.tan(0.31);
const SEG = 72;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec3 uC, uF, uR, uU; uniform float uK, uAspect; uniform vec2 uShift;
`;

const MAP_VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const MAP_FS = COMMON + `
uniform vec4 uB; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uTime, uOpen, uSel, uStep, uDpr; uniform float uAct[8]; uniform vec2 uHub, uFade;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 tuvOf(vec2 w){ return vec2((w.x - uB.x) / (uB.y - uB.x), (uB.w - w.y) / (uB.w - uB.z)); }
float idxOf(vec4 t){ return floor(t.g * 255.0 / 28.0 + 0.5) - 1.0; }
void main(){
  vec2 frag = gl_FragCoord.xy; vec2 uv = frag / uRes;
  vec2 ndc = uv * 2.0 - 1.0; ndc.x *= uAspect; ndc -= uShift;
  vec3 d = normalize(uF + uK * (ndc.x * uR + ndc.y * uU));
  vec3 col = vec3(0.024, 0.082, 0.039);
  vec2 sp = floor(frag / (3.0 * uDpr)); float sh = hash(sp);
  if (sh > 0.9965) { float tw = 0.5 + 0.5 * sin(uTime * 1.5 + sh * 60.0); col += vec3(0.6, 0.9, 0.7) * 0.3 * tw; }
  if (d.z < -1e-4) {
    float t = -uC.z / d.z; vec2 w = uC.xy + t * d.xy;
    float far = 1.0 - smoothstep(20.0, 34.0, t);
    vec2 tuv = tuvOf(w);
    bool inB = tuv.x > 0.0 && tuv.x < 1.0 && tuv.y > 0.0 && tuv.y < 1.0;
    vec4 tx = inB ? texture(uTex, tuv) : vec4(0.0);
    float openG = smoothstep(0.0, 1.0, uOpen * 1.2 - 0.2);
    col += vec3(0.05, 0.32, 0.15) * tx.b * (1.0 - tx.r) * 0.6 * openG * far;
    col += vec3(0.02, 0.10, 0.05) * tx.r * 0.7 * openG;
    vec2 gw = abs(fract(w + 0.5) - 0.5); vec2 fw = fwidth(w);
    vec2 gl2 = 1.0 - smoothstep(fw * 0.5, fw * 1.5, gw);
    col += vec3(0.2, 0.5, 0.3) * max(gl2.x, gl2.y) * 0.045 * (tx.b * 0.9 + 0.1) * far;
    float pidx = idxOf(tx);
    if (tx.r > 0.5 && pidx >= 0.0 && abs(pidx - uSel) < 0.5) col += vec3(0.09, 0.40, 0.19) * 0.14 * openG;
    // territory borders
    vec4 tr = inB ? texture(uTex, tuv + vec2(uTexel.x, 0.0)) : vec4(0.0);
    vec4 tu = inB ? texture(uTex, tuv + vec2(0.0, uTexel.y)) : vec4(0.0);
    float bord = (abs(tr.g - tx.g) > 0.001 || abs(tu.g - tx.g) > 0.001) ? 1.0 : 0.0;
    float selB = (abs(pidx - uSel) < 0.5 || abs(idxOf(tr) - uSel) < 0.5) ? 1.0 : 0.0;
    col += mix(vec3(0.24, 0.86, 0.42) * 0.16, vec3(0.24, 0.86, 0.42) * 0.55, selB * step(0.0, uSel)) * bord * openG * far;
    // dot lattice
    float row = floor(w.y / uStep); float stag = mod(row, 2.0) * 0.5;
    float cx = floor(w.x / uStep + stag);
    vec2 cen = vec2((cx + 0.5 - stag) * uStep, (row + 0.5) * uStep);
    vec4 t2 = texture(uTex, tuvOf(cen));
    if (t2.r > 0.5) {
      float idx = idxOf(t2);
      float act = 0.0; for (int j = 0; j < 8; j++) if (float(j) == idx) act = uAct[j];
      float sel = abs(idx - uSel) < 0.5 ? 1.0 : 0.0;
      vec2 cell = vec2(cx, row); float n = hash(cell);
      float dh = distance(cen, uHub);
      float rv = smoothstep(0.0, 1.0, (uOpen * 1.5 - dh / 8.0 - n * 0.2) * 3.0);
      float r = uStep * (0.30 + 0.11 * sel);
      float dd = length(w - cen);
      float aa = max(fw.x, fw.y) * 0.8;
      float disc = 1.0 - smoothstep(r - aa, r + aa, dd);
      vec3 dc = mix(vec3(0.12, 0.45, 0.27), vec3(0.28, 0.9, 0.46), sel);
      float da = 0.5 + 0.38 * sel;
      if (act < 0.5) { dc = vec3(0.28, 0.36, 0.31); da = 0.35; }
      else if (hash(cell + 7.0) > 0.87) { dc = vec3(1.0, 0.71, 0.37); da = 0.45 + 0.4 * sin(uTime * 0.7 + n * 40.0); }
      if (uSel >= 0.0) da *= 0.5 + 0.5 * sel;
      col = mix(col, dc, clamp(disc * da * rv * far, 0.0, 1.0));
    }
  }
  float fx = mix(1.0, smoothstep(0.0, 0.42, uv.x), uFade.x);
  float edge = smoothstep(0.0, 0.07, uv.y) * smoothstep(0.0, 0.05, 1.0 - uv.y) * smoothstep(0.0, 0.04, 1.0 - uv.x);
  col = mix(vec3(0.024, 0.082, 0.039), col, fx * edge);
  o = vec4(col, 1.0);
}`;

const PROJ = `
vec4 proj(vec3 P){ vec3 p = P - uC; float z = dot(p, uF); float x = dot(p, uR) / (z * uK); float y = dot(p, uU) / (z * uK); x += uShift.x; y += uShift.y; return vec4(x / uAspect, y, 0.0, 1.0); }
`;

const ROUTE_VS = COMMON + `
in vec2 aA; in vec2 aB; in float aT; in float aSide; in float aIdx;
uniform float uHot, uDpr;
out float vT; out float vSide; out float vIdx;
vec3 arc(float t){ vec2 p = mix(aA, aB, t); float dist = length(aB - aA); return vec3(p, 0.03 + dist * 0.22 * sin(3.14159 * t)); }
` + PROJ + `
void main(){
  float t = aT; float t2 = min(t + 0.012, 1.0); float t1 = t2 - 0.012;
  vec4 p0 = proj(arc(t)); vec4 pa = proj(arc(t1)); vec4 pb = proj(arc(t2));
  vec2 dir = normalize((pb.xy - pa.xy) * vec2(uAspect, 1.0) * uRes);
  vec2 nrm = vec2(-dir.y, dir.x);
  float hot = step(abs(aIdx - uHot), 0.5);
  float hw = (2.2 + hot * 2.4) * uDpr;
  vec2 off = nrm * aSide * hw * 2.0 / uRes;
  gl_Position = vec4(p0.xy + off, 0.0, 1.0);
  vT = aT; vSide = aSide; vIdx = aIdx;
}`;

const ROUTE_FS = `#version 300 es
precision highp float;
in float vT; in float vSide; in float vIdx;
uniform float uTime, uOpen, uHot, uHotT;
out vec4 o;
float g(float x, float s){ return exp(-x * x / (2.0 * s * s)); }
void main(){
  float rv = clamp((uOpen * 1.7 - 0.35 - vIdx * 0.07) * 3.0, 0.0, 1.0);
  if (vT > rv) discard;
  float edge = 1.0 - vSide * vSide; edge *= edge;
  float s1 = fract(uTime * 0.11 + vIdx * 0.137); float s2 = fract(uTime * 0.083 + vIdx * 0.291 + 0.5);
  float p = g(vT - s1, 0.035) + g(vT - s2, 0.035);
  float hot = step(abs(vIdx - uHot), 0.5);
  float ht = (uTime - uHotT) / 1.8;
  float hp = hot * g(vT - clamp(ht, 0.0, 1.2), 0.07) * step(0.0, ht) * step(ht, 1.4) * 2.2;
  vec3 warm = vec3(1.0, 0.71, 0.37);
  vec3 c = vec3(0.24, 0.86, 0.42) * 0.3 * (0.7 + hot * 0.8) + warm * (p * 0.9 + hp);
  o = vec4(c * edge, 1.0);
}`;

const PT_VS = COMMON + `
in vec2 aC; in float aKind; in float aIdx; in vec2 aCorner;
uniform float uSel, uDpr, uOpen; uniform float uAct[8];
out vec2 vCorner; out float vKind; out float vSel; out float vAct; out float vIdx; out float vShow;
` + PROJ + `
void main(){
  vec4 c = proj(vec3(aC, 0.04));
  float sel = (aKind < 0.5 && abs(aIdx - uSel) < 0.5) ? 1.0 : 0.0;
  float size = (aKind > 0.5 ? 30.0 : 22.0 + sel * 10.0) * uDpr;
  float act = 1.0; if (aKind < 0.5) { for (int j = 0; j < 8; j++) if (float(j) == aIdx) act = uAct[j]; }
  vShow = smoothstep(0.0, 0.2, uOpen - 0.3 - (aKind > 0.5 ? 0.0 : aIdx * 0.05));
  gl_Position = vec4(c.xy + aCorner * size / uRes * 2.0, 0.0, 1.0);
  vCorner = aCorner; vKind = aKind; vSel = sel; vAct = act; vIdx = aIdx;
}`;

const PT_FS = `#version 300 es
precision highp float;
in vec2 vCorner; in float vKind; in float vSel; in float vAct; in float vIdx; in float vShow;
uniform float uTime;
out vec4 o;
float g(float x, float s){ return exp(-x * x / (2.0 * s * s)); }
void main(){
  float r = length(vCorner);
  if (r > 1.0) discard;
  float phase = fract(uTime * 0.45 + vIdx * 0.17);
  float ringR = 0.28 + 0.68 * phase;
  float ring = g(r - ringR, 0.045) * (1.0 - phase);
  float dotR = vKind > 0.5 ? 0.2 : 0.15 + vSel * 0.05;
  float dsk = 1.0 - smoothstep(dotR - 0.04, dotR + 0.02, r);
  vec3 col = vec3(0.28, 0.9, 0.46);
  if (vKind > 0.5 || vSel > 0.5) col = vec3(1.0, 0.71, 0.37);
  float a = dsk + ring * 0.7;
  if (vAct < 0.5) { col = vec3(0.45, 0.52, 0.48); a = dsk * 0.7; }
  o = vec4(col * a * vShow, 1.0);
}`;

function sh(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error((type === gl.VERTEX_SHADER ? "VS " : "FS ") + gl.getShaderInfoLog(s) + " :: " + src.slice(0, 60));
  return s;
}
function prog(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  return p;
}

export class MapRenderer {
  gl: WebGL2RenderingContext;
  w = 1; h = 1; dpr = 1;
  cam: Cam = { panX: 0, panY: 0, zoom: 13, shiftX: 0, shiftY: 0, fadeX: 0 };
  live: Live = { time: 0, open: 1, sel: -1, hot: -1, hotT: -99 };
  private pMap: WebGLProgram; private pRoute: WebGLProgram; private pPt: WebGLProgram;
  private vaoE: WebGLVertexArrayObject; private vaoR: WebGLVertexArrayObject; private vaoP: WebGLVertexArrayObject;
  private bufs: WebGLBuffer[] = [];
  private tex: WebGLTexture;
  private texel: [number, number];
  private routeCount: number;
  private ptCount: number;
  private act: Float32Array;
  private locs = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  constructor(private canvas: HTMLCanvasElement, areas: SceneArea[], links: [number, number][]) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.pMap = prog(gl, MAP_VS, MAP_FS); this.pRoute = prog(gl, ROUTE_VS, ROUTE_FS); this.pPt = prog(gl, PT_VS, PT_FS);
    this.act = new Float32Array(8); areas.forEach((a, i) => i < 8 && (this.act[i] = a.active ? 1 : 0));

    // zone texture
    const z = buildZoneTexture(areas.slice(0, 8));
    this.texel = [1 / z.w, 1 / z.h];
    this.tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, z.w, z.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, z.data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);

    this.vaoE = gl.createVertexArray()!;

    // routes
    const routes: { a: [number, number]; b: [number, number] }[] = [];
    const n = Math.min(areas.length, 8);
    for (let i = 0; i < n; i++) routes.push({ a: HUB_KM, b: areas[i].km });
    for (const [x, y] of links) if (x < n && y < n) routes.push({ a: areas[x].km, b: areas[y].km });
    this.routeCount = routes.length;
    const rd: number[] = [];
    routes.forEach((r, i) => { for (let s = 0; s <= SEG; s++) for (const side of [-1, 1]) rd.push(r.a[0], r.a[1], r.b[0], r.b[1], s / SEG, side, i); });
    this.vaoR = gl.createVertexArray()!; gl.bindVertexArray(this.vaoR);
    this.attrib(this.pRoute, new Float32Array(rd), [["aA", 2], ["aB", 2], ["aT", 1], ["aSide", 1], ["aIdx", 1]]);

    // points
    const pd: number[] = [];
    const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    const pts: [number, number, number, number][] = areas.slice(0, 8).map((a, i) => [a.km[0], a.km[1], 0, i]);
    pts.push([HUB_KM[0], HUB_KM[1], 1, 99]);
    this.ptCount = pts.length * 6;
    for (const p of pts) for (const c of corners) pd.push(p[0], p[1], p[2], p[3], c[0], c[1]);
    this.vaoP = gl.createVertexArray()!; gl.bindVertexArray(this.vaoP);
    this.attrib(this.pPt, new Float32Array(pd), [["aC", 2], ["aKind", 1], ["aIdx", 1], ["aCorner", 2]]);
    gl.bindVertexArray(null);
  }

  private attrib(p: WebGLProgram, data: Float32Array, spec: [string, number][]) {
    const gl = this.gl;
    const b = gl.createBuffer()!; this.bufs.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = spec.reduce((s, x) => s + x[1], 0) * 4;
    let off = 0;
    for (const [name, size] of spec) {
      const loc = gl.getAttribLocation(p, name);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off);
      off += size * 4;
    }
  }

  private loc(p: WebGLProgram, name: string) {
    let m = this.locs.get(p); if (!m) { m = new Map(); this.locs.set(p, m); }
    if (!m.has(name)) m.set(name, this.gl.getUniformLocation(p, name));
    return m.get(name)!;
  }

  setSize(w: number, h: number, dpr: number) {
    const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
    this.w = w; this.h = h; this.dpr = dpr;
    // assigning width/height clears the canvas, so only touch them when the size really changed
    if (this.canvas.width !== cw) this.canvas.width = cw;
    if (this.canvas.height !== ch) this.canvas.height = ch;
  }

  private basis() {
    const s = Math.sin(TILT), c = Math.cos(TILT);
    const { panX, panY, zoom } = this.cam;
    return { C: [panX, panY - zoom * s, zoom * c] as const, F: [0, s, -c] as const, R: [1, 0, 0] as const, U: [0, c, s] as const };
  }

  /** World (km) to CSS pixels inside the canvas. */
  project(x: number, y: number, z = 0.04): [number, number] {
    const { C, F, R, U } = this.basis();
    const p = [x - C[0], y - C[1], z - C[2]];
    const zz = p[0] * F[0] + p[1] * F[1] + p[2] * F[2];
    const aspect = this.w / this.h;
    const nx = (p[0] * R[0] + p[1] * R[1] + p[2] * R[2]) / (zz * K) + this.cam.shiftX * aspect;
    const ny = (p[0] * U[0] + p[1] * U[1] + p[2] * U[2]) / (zz * K) + this.cam.shiftY;
    return [(nx / aspect * 0.5 + 0.5) * this.w, (1 - (ny * 0.5 + 0.5)) * this.h];
  }

  /** Kilometres per CSS pixel at the view centre, horizontally and along the ground vertically. */
  kmPerPx() {
    const k = (2 * this.cam.zoom * K) / this.h;
    return { x: k, y: k / Math.cos(TILT) };
  }

  render() {
    const gl = this.gl; const { C, F, R, U } = this.basis();
    const aspect = this.w / this.h; const W = this.canvas.width, H = this.canvas.height;
    gl.viewport(0, 0, W, H);
    const common = (p: WebGLProgram) => {
      gl.uniform2f(this.loc(p, "uRes"), W, H);
      gl.uniform3f(this.loc(p, "uC"), C[0], C[1], C[2]); gl.uniform3f(this.loc(p, "uF"), F[0], F[1], F[2]);
      gl.uniform3f(this.loc(p, "uR"), R[0], R[1], R[2]); gl.uniform3f(this.loc(p, "uU"), U[0], U[1], U[2]);
      gl.uniform1f(this.loc(p, "uK"), K); gl.uniform1f(this.loc(p, "uAspect"), aspect);
      gl.uniform2f(this.loc(p, "uShift"), this.cam.shiftX * aspect, this.cam.shiftY);
      gl.uniform1f(this.loc(p, "uTime"), this.live.time); gl.uniform1f(this.loc(p, "uOpen"), this.live.open);
      gl.uniform1f(this.loc(p, "uSel"), this.live.sel); gl.uniform1f(this.loc(p, "uDpr"), this.dpr);
      gl.uniform1fv(this.loc(p, "uAct[0]"), this.act);
    };
    gl.disable(gl.BLEND);
    gl.useProgram(this.pMap); common(this.pMap);
    gl.uniform4f(this.loc(this.pMap, "uB"), BOUNDS.minX, BOUNDS.maxX, BOUNDS.minY, BOUNDS.maxY);
    gl.uniform2f(this.loc(this.pMap, "uTexel"), this.texel[0], this.texel[1]);
    gl.uniform2f(this.loc(this.pMap, "uHub"), HUB_KM[0], HUB_KM[1]);
    gl.uniform2f(this.loc(this.pMap, "uFade"), this.cam.fadeX, 0);
    gl.uniform1f(this.loc(this.pMap, "uStep"), 0.085);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(this.loc(this.pMap, "uTex"), 0);
    gl.bindVertexArray(this.vaoE); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.pRoute); common(this.pRoute);
    gl.uniform1f(this.loc(this.pRoute, "uHot"), this.live.hot); gl.uniform1f(this.loc(this.pRoute, "uHotT"), this.live.hotT);
    gl.bindVertexArray(this.vaoR);
    for (let i = 0; i < this.routeCount; i++) gl.drawArrays(gl.TRIANGLE_STRIP, i * (SEG + 1) * 2, (SEG + 1) * 2);

    gl.useProgram(this.pPt); common(this.pPt);
    gl.bindVertexArray(this.vaoP); gl.drawArrays(gl.TRIANGLES, 0, this.ptCount);
    gl.bindVertexArray(null);
  }

  dispose() {
    const gl = this.gl;
    this.bufs.forEach((b) => gl.deleteBuffer(b));
    gl.deleteTexture(this.tex);
    [this.pMap, this.pRoute, this.pPt].forEach((p) => gl.deleteProgram(p));
  }
}
