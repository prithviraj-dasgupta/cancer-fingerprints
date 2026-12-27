/*
 * The 3D glass prism for the hero.
 *
 * Modelled on the prism background in vercel-labs/vgpu
 * (apps/docs/app/[lang]/(home)/components/prism-background), MIT License, Copyright (c) Vercel, Inc.
 * Written for three.js 0.160 and GLSL from a description of that design (rounded-prism mesh, analytic
 * studio environment, back-face and front-face glass shaders), not copied line for line.
 */
import * as THREE from "three";

/* ---------------------------------------------------------------- mesh -- */

const CORNER_SEGMENTS = 4;
const BEVEL_SEGMENTS = 4;
const EDGE_SEGMENTS = 16;
const THETA_STOP = Math.PI / 2 - 0.06;

export interface PrismDims {
  S: number;
  depth: number;
  radius: number;
}

export const dimsFor = (S: number): PrismDims => ({
  S,
  depth: (S * 0.3) / 0.57,
  radius: (S * 0.008) / 0.57,
});

/**
 * A triangular prism with every one of its nine edges rounded by the same fillet radius.
 * Built as the inset triangle swept by a quarter-round profile (a rounded-triangle contour per ring),
 * then capped front and back. Apex up, centred at the origin, z from -depth/2 to +depth/2.
 */
export function prismGeometry({ S, depth, radius: r }: PrismDims): THREE.BufferGeometry {
  const R = S / Math.sqrt(3);
  const inR = R / 2; // inradius
  const f = (inR - r) / inR;
  const V = [
    [0, R * f],
    [(S / 2) * f, (-R / 2) * f],
    [(-S / 2) * f, (-R / 2) * f],
  ];
  const edgeN = [0, 1, 2].map((i) => {
    const a = V[i];
    const b = V[(i + 1) % 3];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const l = Math.hypot(m[0], m[1]);
    return Math.atan2(m[1] / l, m[0] / l);
  });

  // contour: for each corner, an arc of normals from the previous edge's normal to this edge's normal,
  // then the straight edge to the next corner split into EDGE_SEGMENTS
  const contour: { p: number[]; a: number }[] = [];
  for (let k = 0; k < 3; k++) {
    let a0 = edgeN[(k + 2) % 3];
    let a1 = edgeN[k];
    while (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
    while (a0 - a1 > Math.PI) a0 -= 2 * Math.PI;
    for (let j = 0; j <= CORNER_SEGMENTS; j++) contour.push({ p: V[k], a: a0 + ((a1 - a0) * j) / CORNER_SEGMENTS });
    const next = V[(k + 1) % 3];
    for (let j = 1; j < EDGE_SEGMENTS; j++) {
      const t = j / EDGE_SEGMENTS;
      contour.push({ p: [V[k][0] + (next[0] - V[k][0]) * t, V[k][1] + (next[1] - V[k][1]) * t], a: a1 });
    }
  }
  const C = contour.length;

  // rings from the back cap round to the front cap
  const rings: { phi: number; zc: number }[] = [];
  const zc = depth / 2 - r;
  for (let j = 0; j <= BEVEL_SEGMENTS; j++) rings.push({ phi: -THETA_STOP + (THETA_STOP * j) / BEVEL_SEGMENTS, zc: -zc });
  for (let j = 0; j <= BEVEL_SEGMENTS; j++) rings.push({ phi: (THETA_STOP * j) / BEVEL_SEGMENTS, zc });

  const data: number[] = []; // interleaved position + normal
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    data.push(x, y, z, nx, ny, nz);
    return data.length / 6 - 1;
  };
  for (const ring of rings) {
    const cp = Math.cos(ring.phi);
    const sp = Math.sin(ring.phi);
    for (const c of contour) {
      const nx = Math.cos(c.a) * cp;
      const ny = Math.sin(c.a) * cp;
      push(c.p[0] + r * nx, c.p[1] + r * ny, ring.zc + r * sp, nx, ny, sp);
    }
  }

  const idx: number[] = [];
  const P = (i: number) => [data[i * 6], data[i * 6 + 1], data[i * 6 + 2]];
  const Nn = (i: number) => [data[i * 6 + 3], data[i * 6 + 4], data[i * 6 + 5]];
  // emit a triangle wound so its geometric normal agrees with the vertex normals (outward)
  const tri = (a: number, b: number, c: number) => {
    const pa = P(a);
    const pb = P(b);
    const pc = P(c);
    const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
    const v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const na = Nn(a);
    const nb = Nn(b);
    const nc = Nn(c);
    const s = g[0] * (na[0] + nb[0] + nc[0]) + g[1] * (na[1] + nb[1] + nc[1]) + g[2] * (na[2] + nb[2] + nc[2]);
    if (Math.hypot(g[0], g[1], g[2]) < 1e-9) return;
    if (s >= 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < C; j++) {
      const a = i * C + j;
      const b = i * C + ((j + 1) % C);
      const c = (i + 1) * C + j;
      const d = (i + 1) * C + ((j + 1) % C);
      tri(a, b, d);
      tri(a, d, c);
    }
  }
  // caps: fans from the centre over the last ring at each end
  for (const [ringIdx, sign] of [
    [0, -1],
    [rings.length - 1, 1],
  ] as const) {
    const z = ringIdx === 0 ? -depth / 2 : depth / 2;
    const centre = push(0, 0, z, 0, 0, sign);
    const start = data.length / 6;
    for (let j = 0; j < C; j++) {
      const src = ringIdx * C + j;
      push(data[src * 6], data[src * 6 + 1], z, 0, 0, sign);
    }
    for (let j = 0; j < C; j++) tri(centre, start + j, start + ((j + 1) % C));
  }

  const geo = new THREE.BufferGeometry();
  const buf = new THREE.InterleavedBuffer(new Float32Array(data), 6);
  geo.setAttribute("position", new THREE.InterleavedBufferAttribute(buf, 3, 0));
  geo.setAttribute("normal", new THREE.InterleavedBufferAttribute(buf, 3, 3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return geo;
}

/** The five ideal planes of the unrounded prism: three sides, front, back (outward normal, offset). */
export function idealPlanes({ S, depth }: PrismDims): { n: THREE.Vector3[]; d: number[] } {
  const R = S / Math.sqrt(3);
  const inR = R / 2;
  const sides = [Math.PI / 6, -Math.PI / 2, (5 * Math.PI) / 6].map((a) => new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  return {
    n: [...sides, new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)],
    d: [inR, inR, inR, depth / 2, depth / 2],
  };
}

/* ------------------------------------------------------------- shaders -- */

const COMMON = /* glsl */ `
uniform vec3 uPlaneN[5];
uniform float uPlaneD[5];
uniform float uIor;
uniform float uF0;
uniform float uRefl;

vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
float schlick(float cosT) {
  return uF0 + (1.0 - uF0) * pow(1.0 - clamp(cosT, 0.0, 1.0), 5.0);
}

// rectangular soft box seen in direction c
vec3 panel(vec3 dir, vec3 c, vec2 size, float feather, vec3 col, float k) {
  c = normalize(c);
  float t = dot(dir, c);
  if (t <= 0.0) return vec3(0.0);
  vec3 up = abs(c.y) > 0.99 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec3 right = normalize(cross(up, c));
  vec3 u2 = cross(c, right);
  vec3 p = dir / t - c;
  float u = abs(dot(p, right));
  float v = abs(dot(p, u2));
  float m = (1.0 - smoothstep(size.x * 0.5 - feather, size.x * 0.5, u)) *
            (1.0 - smoothstep(size.y * 0.5 - feather, size.y * 0.5, v));
  return col * k * m;
}

// analytic studio: near-black room, darker back wall, lighter floor, three soft boxes
vec3 studio(vec3 d) {
  float back = smoothstep(0.2, -1.0, d.z);
  float floorL = smoothstep(0.0, -1.0, d.y);
  vec3 c = vec3(0.010) * (1.0 - 0.6 * back) + vec3(0.012) * floorL;
  c += panel(d, vec3(-0.82, 0.08, 0.57), vec2(1.35, 1.1), 0.22, vec3(0.82, 0.84, 0.88), 0.011);
  c += panel(d, vec3(0.0, -0.707, 0.707), vec2(0.38, 0.62), 0.18, vec3(1.0, 0.97, 0.91), 0.22);
  c += panel(d, vec3(0.612, 0.354, 0.707), vec2(0.5, 0.16), 0.035, vec3(0.76, 0.88, 1.0), 20.0);
  c = c / (1.0 + c);
  c = pow(c, vec3(1.0 / 2.2));
  return srgbToLinear(c) * 2.3;
}

// distance along d (from p, inside the glass) to the nearest ideal plane it leaves through
float exitPlane(vec3 p, vec3 d, int skip, out int hit) {
  float best = 1e9;
  hit = -1;
  for (int i = 0; i < 5; i++) {
    if (i == skip) continue;
    float dn = dot(uPlaneN[i], d);
    if (dn > 1e-4) {
      float t = (uPlaneD[i] - dot(uPlaneN[i], p)) / dn;
      if (t > 0.0 && t < best) { best = t; hit = i; }
    }
  }
  return hit < 0 ? 0.0 : best;
}

int nearestPlane(vec3 n) {
  int best = 0;
  float bd = -2.0;
  for (int i = 0; i < 5; i++) {
    float d = dot(uPlaneN[i], n);
    if (d > bd) { bd = d; best = i; }
  }
  return best;
}
`;

const MESH_VERT = /* glsl */ `
varying vec3 vPos;
varying vec3 vNrm;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vNrm = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** 1. page background screen-blended with the light canvas, stored linear */
const BG_FRAG = /* glsl */ `
uniform sampler2D uLight;
uniform vec3 uBg;
varying vec2 vUv;
vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
void main() {
  vec4 L = texture2D(uLight, vUv);
  vec3 s = 1.0 - (1.0 - uBg) * (1.0 - clamp(L.rgb * L.a, 0.0, 1.0));
  gl_FragColor = vec4(srgbToLinear(s), 1.0);
}
`;

/** 3. copy the linear scene to the screen as sRGB */
const COPY_FRAG = /* glsl */ `
uniform sampler2D uScene;
varying vec2 vUv;
vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
void main() {
  gl_FragColor = vec4(linearToSrgb(texture2D(uScene, vUv).rgb), 1.0);
}
`;

/** 2. back faces: where the view ray leaves the glass, or bounces inside it */
const BACK_FRAG = /* glsl */ `
${COMMON}
varying vec3 vPos;
varying vec3 vNrm;
void main() {
  vec3 N = normalize(vNrm);
  vec3 d = normalize(vPos - cameraPosition);
  vec3 p = vPos;
  int last = nearestPlane(N);
  bool escaped = false;
  float weight = 1.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 t = refract(d, -N, uIor);
    float c = clamp(dot(d, N), 0.0, 1.0);
    if (dot(t, t) > 0.0) {
      float F = schlick(c);
      // the part reflected at this inner face travels on and leaves through another face
      vec3 r = reflect(d, N);
      int hit;
      float dist = exitPlane(p, r, last, hit);
      if (hit >= 0) {
        vec3 Nx = uPlaneN[hit];
        vec3 t2 = refract(r, -Nx, uIor);
        float F2 = schlick(clamp(dot(r, Nx), 0.0, 1.0));
        col = dot(t2, t2) > 0.0 ? studio(t2) * (1.0 - F2) : studio(r) * 0.5;
      }
      weight = F;
      escaped = true;
      break;
    }
    // total internal reflection: bounce to the next ideal plane
    d = reflect(d, N);
    int hit;
    float dist = exitPlane(p, d, last, hit);
    if (hit < 0) break;
    p += d * dist;
    N = uPlaneN[hit];
    last = hit;
  }
  if (!escaped) col = studio(d);
  vec3 outC = col * uRefl * weight;
  gl_FragColor = vec4(outC, weight);
}
`;

/** 4. front faces: reflection of the studio plus the refracted scene behind */
const FRONT_FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uScene;
uniform mat4 uViewProj;
uniform vec3 uAbsorb;
varying vec3 vPos;
varying vec3 vNrm;
void main() {
  vec3 N = normalize(vNrm);
  vec3 V = normalize(vPos - cameraPosition);
  float facing = clamp(dot(-V, N), 0.0, 1.0);
  float F = schlick(facing);
  vec3 env = studio(reflect(V, N));
  vec3 T = refract(V, N, 1.0 / uIor);
  int hit;
  float dist = exitPlane(vPos, T, -1, hit);
  vec3 X = vPos + T * dist;
  vec4 clip = uViewProj * vec4(X, 1.0);
  vec2 uv = clamp(clip.xy / clip.w * 0.5 + 0.5, 0.0, 1.0);
  vec3 trans = texture2D(uScene, uv).rgb * exp(-uAbsorb * dist);
  vec3 col = trans * (1.0 - F) + env * F * uRefl;
  float lum = dot(env, vec3(0.2126, 0.7152, 0.0722));
  col += vec3(smoothstep(0.5, 0.82, lum) * clamp(uRefl * 0.4, 0.0, 0.7) * (0.65 + 0.35 * pow(1.0 - facing, 1.5)));
  // soft shoulder above 0.8
  vec3 over = max(col - 0.8, 0.0);
  col = min(col, 0.8) + 0.2 * (1.0 - exp(-over / 0.2));
  gl_FragColor = vec4(linearToSrgb(col), 1.0);
}
`;

/* -------------------------------------------------------------- scene -- */

const IOR = 1.645;
const F0 = ((IOR - 1) / (IOR + 1)) ** 2;
const REFLECTION = 2.14;
const ABSORB = new THREE.Vector3(1, 1, 0.54);

export class Glass {
  renderer: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(48, 1, 1, 10000);
  private rt: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.Camera();
  private quad: THREE.Mesh;
  private bgMat: THREE.ShaderMaterial;
  private copyMat: THREE.ShaderMaterial;
  private backScene = new THREE.Scene();
  private frontScene = new THREE.Scene();
  private backMesh: THREE.Mesh;
  private frontMesh: THREE.Mesh;
  private backMat: THREE.ShaderMaterial;
  private frontMat: THREE.ShaderMaterial;
  lightTex: THREE.CanvasTexture;
  private viewProj = new THREE.Matrix4();

  constructor(canvas: HTMLCanvasElement, lightCanvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    if (!this.renderer.capabilities.isWebGL2) {
      this.renderer.dispose();
      throw new Error("WebGL2 required");
    }
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: true });
    this.lightTex = new THREE.CanvasTexture(lightCanvas);
    this.lightTex.colorSpace = THREE.NoColorSpace;
    this.lightTex.minFilter = THREE.LinearFilter;
    this.lightTex.generateMipmaps = false;

    const bg = new THREE.Color("#151517");
    this.bgMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: BG_FRAG,
      uniforms: { uLight: { value: this.lightTex }, uBg: { value: new THREE.Vector3(bg.r, bg.g, bg.b) } },
      depthTest: false,
      depthWrite: false,
    });
    // THREE.Color parses hex as sRGB and stores linear; the shader wants the sRGB value
    const srgb = new THREE.Color();
    srgb.copyLinearToSRGB(bg);
    this.bgMat.uniforms.uBg.value.set(srgb.r, srgb.g, srgb.b);

    this.copyMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: COPY_FRAG,
      uniforms: { uScene: { value: this.rt.texture } },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bgMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    const glassUniforms = () => ({
      uPlaneN: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) },
      uPlaneD: { value: [0, 0, 0, 0, 0] },
      uIor: { value: IOR },
      uF0: { value: F0 },
      uRefl: { value: REFLECTION },
    });
    this.backMat = new THREE.ShaderMaterial({
      vertexShader: MESH_VERT,
      fragmentShader: BACK_FRAG,
      uniforms: glassUniforms(),
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthWrite: false,
    });
    this.frontMat = new THREE.ShaderMaterial({
      vertexShader: MESH_VERT,
      fragmentShader: FRONT_FRAG,
      uniforms: {
        ...glassUniforms(),
        uScene: { value: this.rt.texture },
        uViewProj: { value: this.viewProj },
        uAbsorb: { value: new THREE.Vector3() },
      },
      side: THREE.FrontSide,
    });
    const empty = new THREE.BufferGeometry();
    this.backMesh = new THREE.Mesh(empty, this.backMat);
    this.frontMesh = new THREE.Mesh(empty, this.frontMat);
    this.backMesh.frustumCulled = false;
    this.frontMesh.frustumCulled = false;
    this.backScene.add(this.backMesh);
    this.frontScene.add(this.frontMesh);
  }

  private S = 0;

  /** Rebuild for a new layout. Sizes in CSS px; the canvas is drawn at dpr. */
  resize(W: number, H: number, dpr: number, S: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(W, H, false);
    this.rt.setSize(Math.round(W * dpr), Math.round(H * dpr));
    if (Math.abs(S - this.S) > 0.5) {
      this.S = S;
      const dims = dimsFor(S);
      const geo = prismGeometry(dims);
      this.backMesh.geometry.dispose();
      this.backMesh.geometry = geo;
      this.frontMesh.geometry = geo;
      const planes = idealPlanes(dims);
      for (const m of [this.backMat, this.frontMat]) {
        m.uniforms.uPlaneN.value = planes.n;
        m.uniforms.uPlaneD.value = planes.d;
      }
      (this.frontMat.uniforms.uAbsorb.value as THREE.Vector3).copy(ABSORB).multiplyScalar(0.57 / S);
    }
    this.camera.aspect = W / H;
    this.camera.near = 1;
    this.camera.far = 100000;
  }

  /** Place the camera on a sphere around the prism, looking at it, with the prism kept at (cx, cy). */
  setCamera(W: number, H: number, cx: number, cy: number, yaw: number, pitch: number) {
    const D = H / 2 / Math.tan((24 * Math.PI) / 180);
    const cam = this.camera;
    cam.position.set(D * Math.sin(yaw) * Math.cos(pitch), D * Math.sin(pitch), D * Math.cos(yaw) * Math.cos(pitch));
    cam.near = D * 0.05;
    cam.far = D * 20;
    cam.lookAt(0, 0, 0);
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    this.viewProj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  }

  render() {
    const r = this.renderer;
    this.lightTex.needsUpdate = true;
    // 1. background + light into the linear scene target
    r.setRenderTarget(this.rt);
    r.clear(true, true, true);
    this.quad.material = this.bgMat;
    r.render(this.quadScene, this.quadCam);
    // 2. back faces of the glass over it
    r.render(this.backScene, this.camera);
    // 3. to screen
    r.setRenderTarget(null);
    r.clear(true, true, true);
    this.quad.material = this.copyMat;
    r.render(this.quadScene, this.quadCam);
    // 4. front faces, refracting the scene target
    r.render(this.frontScene, this.camera);
  }

  dispose() {
    this.backMesh.geometry.dispose();
    this.backMat.dispose();
    this.frontMat.dispose();
    this.bgMat.dispose();
    this.copyMat.dispose();
    this.lightTex.dispose();
    this.rt.dispose();
    // the canvas keeps its context, and the next renderer on it expects WebGL's default upload settings
    const gl = this.renderer.getContext();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.renderer.dispose();
  }
}
