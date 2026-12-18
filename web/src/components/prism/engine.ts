/*
 * Prism + light engine for the hero.
 *
 * Light: 2D ray tracing on the plane through the middle of the glass (optics.ts), drawn additively into
 * an offscreen canvas and bloomed into #fx. Glass: three.js (glass.ts), which uses #fx as a texture.
 * The glass and the interaction are modelled on vercel-labs/vgpu
 * (apps/docs/app/[lang]/(home)/components/prism-background), MIT License, Copyright (c) Vercel, Inc.
 */
import { buildPalette, lampFor, layoutTriangle, trace, type Segment, type Triangle, type V2 } from "./optics";

type Glass = import("./glass").Glass;

interface Options {
  stage: HTMLElement;
  gl: HTMLCanvasElement;
  fx: HTMLCanvasElement;
  /** element whose bottom edge the prism must sit below on narrow screens */
  copy: HTMLElement | null;
}

const PALETTE = buildPalette();
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
/** Overall strength of the coloured bands. Well below 1 keeps them soft enough to read text over. */
const BAND = 0.34;

interface Mote {
  u: number;
  off: number;
  r: number;
  phase: number;
  speed: number;
  tw: number;
}

/** Does this browser actually apply ctx.filter blur? (Safari exposes the property but may ignore it.) */
function canvasFilterWorks(): boolean {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 9;
    const x = c.getContext("2d");
    if (!x || !("filter" in x)) return false;
    const src = document.createElement("canvas");
    src.width = src.height = 9;
    const s = src.getContext("2d")!;
    s.fillStyle = "#fff";
    s.fillRect(4, 4, 1, 1);
    x.filter = "blur(2px)";
    x.drawImage(src, 0, 0);
    return x.getImageData(1, 4, 1, 1).data[3] > 0;
  } catch {
    return false;
  }
}

export async function startPrism({ stage, gl, fx, copy }: Options): Promise<() => void> {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fxCtx = fx.getContext("2d")!;
  const light = document.createElement("canvas");
  const lctx = light.getContext("2d")!;
  const filterOK = canvasFilterWorks();
  const small = [document.createElement("canvas"), document.createElement("canvas"), document.createElement("canvas")];

  // 3D glass if WebGL2 is there; otherwise the 2D light canvas on its own with a thin outline
  let glass: Glass | null = null;
  try {
    const { Glass } = await import("./glass");
    glass = new Glass(gl, fx);
    fx.style.display = "none";
  } catch {
    glass = null;
    gl.style.display = "none";
  }

  // animation-loop state, declared early because layout and the pointer handlers can ask for a frame
  let raf = 0;
  let visible = true;
  let ready = false;
  const schedule = () => {
    if (ready && !raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  /* ------------------------------------------------------------ layout -- */
  let W = 1;
  let H = 1;
  let dpr = 1;
  let ldpr = 1;
  let mobile = false;
  let tri: Triangle = layoutTriangle(0, 0, 1);
  let far = 1000;

  const layout = () => {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    mobile = W < 820;
    // The light is blurred into a glow, so it doesn't need retina resolution. This canvas is re-uploaded
    // to the GPU every frame, so its pixel count is the main cost of the hero: keep it at or below 1x.
    ldpr = Math.min(dpr, 1);
    let S: number;
    let cx: number;
    let cy: number;
    if (!mobile) {
      S = Math.min(W * 0.36, H * 0.62);
      cx = 0.66 * W;
      cy = 0.53 * H;
    } else {
      S = Math.min(W * 0.72, H * 0.4, 400);
      const copyBottom = copy ? copy.getBoundingClientRect().bottom - r.top : H * 0.45;
      cx = W / 2;
      cy = Math.max(copyBottom + 30 + S * 0.62, (copyBottom + 30 + H) / 2);
    }
    tri = layoutTriangle(cx, cy, S);
    far = 1.5 * Math.hypot(W, H);
    for (const c of [fx, light]) {
      c.width = Math.round(W * ldpr);
      c.height = Math.round(H * ldpr);
    }
    const fr = [1 / 16, 1 / 6, 1 / 2];
    small.forEach((c, i) => {
      c.width = Math.max(1, Math.round(W * ldpr * fr[i]));
      c.height = Math.max(1, Math.round(H * ldpr * fr[i]));
    });
    if (glass) glass.resize(W, H, dpr, S);
    schedule();
  };

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(layout, 60);
  };
  layout();
  const ro = new ResizeObserver(onResize);
  ro.observe(stage);
  document.fonts?.ready.then(() => layout());

  /* ------------------------------------------------------- interaction -- */
  // aim[0] = pointer height (incidence), aim[1] = pointer width (entry point)
  const aim = [0.5, 0.5];
  const aimTarget = [0.5, 0.5];
  const orbit = [0, 0];
  const orbitTarget = [0, 0];
  let lastMove = -1e9;
  let hasPointer = false;

  const setPointer = (clientX: number, clientY: number) => {
    const r = stage.getBoundingClientRect();
    const x = Math.min(Math.max((clientX - r.left) / r.width, 0), 1);
    const y = Math.min(Math.max((clientY - r.top) / r.height, 0), 1);
    aimTarget[0] = y;
    aimTarget[1] = x;
    if (!mobile) {
      orbitTarget[0] = x * 2 - 1;
      orbitTarget[1] = y * 2 - 1;
    }
    lastMove = performance.now();
    hasPointer = true;
    schedule();
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.isPrimary) setPointer(e.clientX, e.clientY);
  };
  const onPointerDown = (e: PointerEvent) => setPointer(e.clientX, e.clientY);
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) setPointer(t.clientX, t.clientY);
  };
  const onLeave = (e: PointerEvent | MouseEvent) => {
    if (!("relatedTarget" in e) || e.relatedTarget === null) {
      orbitTarget[0] = 0;
      orbitTarget[1] = 0;
    }
  };
  // Tilting a phone steers the light. Angles are measured from how the phone was held at the first reading.
  let tiltBase: [number, number] | null = null;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null || reduced.matches) return;
    const angle = (screen.orientation?.angle ?? 0) % 180;
    // in landscape the phone's left-right axis is beta, not gamma
    const lr = angle === 0 ? e.gamma : (screen.orientation?.angle === 90 ? 1 : -1) * e.beta;
    const fb = angle === 0 ? e.beta : (screen.orientation?.angle === 90 ? -1 : 1) * e.gamma;
    if (!tiltBase) tiltBase = [lr, fb];
    const x = clamp((lr - tiltBase[0]) / 35, -1, 1);
    const y = clamp((fb - tiltBase[1]) / 35, -1, 1);
    aimTarget[1] = 0.5 + 0.45 * x;
    aimTarget[0] = 0.5 + 0.45 * y;
    orbitTarget[0] = x;
    orbitTarget[1] = y;
    lastMove = performance.now();
    hasPointer = true;
    tilting = true;
    schedule();
  };
  let tilting = false;
  window.addEventListener("deviceorientation", onOrient, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);

  /* ------------------------------------------------------------- motes -- */
  const motes: Mote[] = Array.from({ length: 70 }, () => ({
    u: Math.random(),
    off: Math.random() * 2 - 1,
    r: 0.5 + Math.random() * 1.1,
    phase: Math.random() * TAU,
    speed: 0.012 + Math.random() * 0.02,
    tw: 0.6 + Math.random() * 1.6,
  }));

  /* --------------------------------------------------------- projection -- */
  // plane point (CSS px, y down) -> world (origin at the prism centre, y up, z = 0) -> screen
  let m: ArrayLike<number> | null = null;
  const toScreen = (p: V2): V2 => {
    if (!m) return p;
    const x = p[0] - tri.cx;
    const y = -(p[1] - tri.cy);
    const cx = m[0] * x + m[4] * y + m[12];
    const cy = m[1] * x + m[5] * y + m[13];
    const cw = m[3] * x + m[7] * y + m[15];
    return [((cx / cw + 1) / 2) * W, ((1 - cy / cw) / 2) * H];
  };

  /* -------------------------------------------------------------- draw -- */
  const rgba = (c: number[], a: number) =>
    `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${Math.max(0, Math.min(1, a)).toFixed(4)})`;

  const fadeGradient = (a: V2, b: V2, colour: number[], alpha: number) => {
    const g = lctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    g.addColorStop(0, rgba(colour, alpha));
    g.addColorStop(0.3, rgba(colour, alpha * 0.75));
    g.addColorStop(0.7, rgba(colour, alpha * 0.25));
    g.addColorStop(1, rgba(colour, 0));
    return g;
  };

  const drawLight = (t: number) => {
    const lamp = lampFor(tri, aim[0], aim[1], far);
    const traces = PALETTE.map((w) => trace(tri, lamp.src, lamp.dir, w.n, far));
    const k = mobile ? 0.8 : 1;

    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = "source-over";
    lctx.clearRect(0, 0, light.width, light.height);
    lctx.setTransform(ldpr, 0, 0, ldpr, 0, 0);
    lctx.globalCompositeOperation = "lighter";
    lctx.lineCap = "round";
    lctx.lineJoin = "round";

    // incoming white beam
    const s0 = toScreen(lamp.src);
    const e0 = toScreen(lamp.entry);
    for (const [w, a] of [
      [12, 0.3],
      [4.5, 1],
    ]) {
      lctx.strokeStyle = `rgba(255,255,255,${a})`;
      lctx.lineWidth = w * k;
      lctx.beginPath();
      lctx.moveTo(s0[0], s0[1]);
      lctx.lineTo(e0[0], e0[1]);
      lctx.stroke();
    }

    // dust drifting along the beam, spreading out away from the prism
    const px = -lamp.dir[1];
    const py = lamp.dir[0];
    const L = Math.min(far * 0.6, Math.hypot(W, H) * 0.8);
    for (const mo of motes) {
      const u = (((mo.u - t * mo.speed) % 1) + 1) % 1;
      const dist = u * L;
      const spread = 5 + dist * 0.07;
      const p: V2 = [
        lamp.entry[0] - lamp.dir[0] * dist + px * mo.off * spread,
        lamp.entry[1] - lamp.dir[1] * dist + py * mo.off * spread,
      ];
      const q = toScreen(p);
      const ends = Math.min(1, u / 0.06, (1 - u) / 0.2);
      const a = (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * mo.tw + mo.phase))) * 0.75 * ends;
      lctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      lctx.beginPath();
      lctx.arc(q[0], q[1], mo.r, 0, TAU);
      lctx.fill();
    }

    // group segments by path so neighbouring wavelengths can be filled into one band
    const keys = new Set<string>();
    for (const tr of traces) for (const key of tr.segs.keys()) if (key !== "") keys.add(key);
    for (const key of keys) {
      const row: (Segment | undefined)[] = traces.map((tr) => tr.segs.get(key));
      const scr = row.map((s) => (s ? [toScreen(s.a), toScreen(s.b)] : null));
      // bands between neighbouring wavelengths
      for (let i = 0; i < row.length - 1; i++) {
        const s1 = row[i];
        const s2 = row[i + 1];
        const p1 = scr[i];
        const p2 = scr[i + 1];
        if (!s1 || !s2 || !p1 || !p2) continue;
        const e = (s1.e + s2.e) / 2;
        const col = PALETTE[i].vivid.map((v, c) => (v + PALETTE[i + 1].vivid[c]) / 2);
        const alpha = e * (s1.inside ? 0.5 : 0.78) * BAND;
        if (s1.exit) {
          const ma: V2 = [(p1[0][0] + p2[0][0]) / 2, (p1[0][1] + p2[0][1]) / 2];
          const mb: V2 = [(p1[1][0] + p2[1][0]) / 2, (p1[1][1] + p2[1][1]) / 2];
          lctx.fillStyle = fadeGradient(ma, mb, col, alpha);
        } else {
          lctx.fillStyle = rgba(col, alpha);
        }
        lctx.beginPath();
        lctx.moveTo(p1[0][0], p1[0][1]);
        lctx.lineTo(p1[1][0], p1[1][1]);
        lctx.lineTo(p2[1][0], p2[1][1]);
        lctx.lineTo(p2[0][0], p2[0][1]);
        lctx.closePath();
        lctx.fill();
      }
      // white-balanced core line per wavelength
      for (let i = 0; i < row.length; i++) {
        const s = row[i];
        const p = scr[i];
        if (!s || !p) continue;
        const w = PALETTE[i];
        // outside the glass the bands carry the colour; strong thin lines there shimmer against each other
        const alpha = w.weight * s.e * (s.inside ? 2.2 : 0.7);
        lctx.strokeStyle = s.exit ? fadeGradient(p[0], p[1], w.core, alpha) : rgba(w.core, alpha);
        lctx.lineWidth = (s.inside ? 4 : 3.4) * k;
        lctx.beginPath();
        lctx.moveTo(p[0][0], p[0][1]);
        lctx.lineTo(p[1][0], p[1][1]);
        lctx.stroke();
      }
    }

    // glints where the beam crosses a face (middle wavelength, plus the entry)
    const mid = traces[Math.floor(traces.length / 2)];
    for (const h of mid.hits) {
      if (h.e < 0.1) continue;
      const c = toScreen(h.p);
      const a = toScreen(tri.p[h.face]);
      const b = toScreen(tri.p[(h.face + 1) % 3]);
      const g = lctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 0.2 * tri.S);
      g.addColorStop(0, `rgba(255,255,255,${(0.9 * h.e).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      lctx.strokeStyle = g;
      lctx.lineWidth = 2;
      lctx.beginPath();
      lctx.moveTo(a[0], a[1]);
      lctx.lineTo(b[0], b[1]);
      lctx.stroke();
      lctx.fillStyle = `rgba(255,255,255,${Math.min(1, h.e).toFixed(3)})`;
      lctx.beginPath();
      lctx.arc(c[0], c[1], 1.3, 0, TAU);
      lctx.fill();
    }

    if (!glass) {
      // no 3D glass: a thin outline so the prism still reads
      const v = tri.p.map(toScreen);
      lctx.globalCompositeOperation = "source-over";
      lctx.strokeStyle = "rgba(255,255,255,0.35)";
      lctx.lineWidth = 1;
      lctx.beginPath();
      lctx.moveTo(v[0][0], v[0][1]);
      lctx.lineTo(v[1][0], v[1][1]);
      lctx.lineTo(v[2][0], v[2][1]);
      lctx.closePath();
      lctx.stroke();
    }
  };

  // soft bloom: three blurred copies, no sharp pass
  const PASSES: [number, number][] = [
    [34, 0.6],
    [12, 0.9],
    [3.2, 1],
  ];
  const composite = () => {
    fxCtx.setTransform(1, 0, 0, 1, 0, 0);
    fxCtx.globalCompositeOperation = "source-over";
    fxCtx.globalAlpha = 1;
    fxCtx.filter = "none";
    fxCtx.clearRect(0, 0, fx.width, fx.height);
    fxCtx.globalCompositeOperation = "lighter";
    if (filterOK) {
      for (const [blur, a] of PASSES) {
        fxCtx.filter = `blur(${(blur * ldpr).toFixed(1)}px)`;
        fxCtx.globalAlpha = a;
        fxCtx.drawImage(light, 0, 0);
      }
      fxCtx.filter = "none";
    } else {
      // fake the blur by going through smaller buffers and scaling back up
      small.forEach((c, i) => {
        const x = c.getContext("2d")!;
        x.clearRect(0, 0, c.width, c.height);
        x.imageSmoothingQuality = "high";
        x.drawImage(light, 0, 0, c.width, c.height);
        fxCtx.globalAlpha = PASSES[i][1];
        fxCtx.imageSmoothingQuality = "high";
        fxCtx.drawImage(c, 0, 0, fx.width, fx.height);
      });
    }
    fxCtx.globalAlpha = 1;
    fxCtx.globalCompositeOperation = "source-over";
  };

  /* -------------------------------------------------------------- loop -- */
  let prev = performance.now();
  const start = prev;

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min((now - prev) / 1000, 0.1);
    prev = now;
    // reduced motion: time stands still, so the motes and the idle orbit stop
    const t = reduced.matches ? 0 : (now - start) / 1000;


    // nobody steering (no pointer, touch or tilt for a while): a virtual pointer circles the centre
    const idle = !hasPointer || now - lastMove > (tilting ? 1500 : 6000);
    if (idle && !reduced.matches) {
      const a = (t / 18) * TAU;
      aimTarget[0] = 0.5 + 0.34 * Math.sin(a);
      aimTarget[1] = 0.5 + 0.34 * Math.cos(a);
      if (mobile) {
        orbitTarget[0] = 0;
        orbitTarget[1] = 0;
      }
    }
    const f = 60 * dt;
    const eLamp = 1 - Math.pow(1 - 0.12, f);
    const eCam = 1 - Math.pow(1 - 0.08, f);
    for (let i = 0; i < 2; i++) {
      aim[i] += (aimTarget[i] - aim[i]) * eLamp;
      orbit[i] += (orbitTarget[i] - orbit[i]) * eCam;
    }

    if (glass) {
      glass.setCamera(W, H, tri.cx, tri.cy, orbit[0] * 3.5 * DEG, orbit[1] * 3.5 * DEG);
      const vp = glass.camera.projectionMatrix.clone().multiply(glass.camera.matrixWorldInverse);
      m = vp.elements;
    }
    drawLight(t);
    composite();
    if (glass) glass.render();
    // reduced motion: draw only until the light has settled on the pointer, then stop
    const settled =
      Math.abs(aimTarget[0] - aim[0]) + Math.abs(aimTarget[1] - aim[1]) < 1e-3 &&
      Math.abs(orbitTarget[0] - orbit[0]) + Math.abs(orbitTarget[1] - orbit[1]) < 1e-3;
    if (!(reduced.matches && settled)) schedule();
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) {
      prev = performance.now();
      schedule();
    }
  });
  io.observe(stage);
  const onVis = () => {
    prev = performance.now();
    schedule();
  };
  document.addEventListener("visibilitychange", onVis);
  reduced.addEventListener("change", onVis);
  ready = true;
  schedule();

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(resizeTimer);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    reduced.removeEventListener("change", onVis);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("deviceorientation", onOrient);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("touchmove", onTouchMove);
    document.documentElement.removeEventListener("mouseleave", onLeave);
    glass?.dispose();
  };
}
