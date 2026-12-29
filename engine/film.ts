// Draws a film, picture by picture, and hands the pictures to scripts/render.mjs.
// One page, one world for the whole film. Order of a picture: 3D scene -> ink lines -> lens blur -> glow, tone, colour -> captions.
import * as THREE from "three";
import { BlendFunction, BloomEffect, EffectPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, FilmSource } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import { LOOK } from "./lights";
import { CAPTION, captionsOf, drawCaption, loadCaptionFont } from "./captions";
import { FPS, Plan, Take, Voice, makeFilm } from "./path";

type Job = { frames: number[]; w: number; h: number; tags?: string[]; aa?: number };

/** glow for bright things only; its size does not depend on the output size */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, set = mip.setSize.bind(mip); mip.setSize = (w: number, h: number) => set(Math.round((1920 * w) / Math.max(h, 1)), 1920); return b;
};
const QUAD = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
/** puts takes and caption together and packs the picture as YUV 4:2:0 (BT.709), so that the graphics chip does the work and little has to be copied */
const PACK = /* glsl */ `
precision highp int; uniform sampler2D a, b, cap; uniform float mixK, capOn, capTop, capH; uniform vec2 size; varying vec2 vUv;
vec3 pic(vec2 p){ // p in pixels from the top left
  vec2 q = vec2(p.x / size.x, 1.0 - p.y / size.y); vec3 c = texture2D(a, q).rgb; if (mixK > 0.0) c = mix(c, texture2D(b, q).rgb, mixK);
  float y = (p.y / size.y * 1920.0 - capTop) / capH; if (capOn > 0.5 && y > 0.0 && y < 1.0) { vec4 t = texture2D(cap, vec2(q.x, 1.0 - y)); c = t.rgb + c * (1.0 - t.a); } return c; }
float Y(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float luma(float x, float y){ return (16.0 + 219.0 * Y(pic(vec2(x + 0.5, y + 0.5)))) / 255.0; }
float chroma(float x, float y, bool v){ vec3 c = 0.5 * (pic(vec2(2.0 * x, 2.0 * y + 1.0)) + pic(vec2(2.0 * x + 1.0, 2.0 * y + 1.0))); return (128.0 + 224.0 * (v ? (c.r - Y(c)) / 1.5748 : (c.b - Y(c)) / 1.8556)) / 255.0; }
void main(){
  float i = floor(gl_FragCoord.x), j = floor(gl_FragCoord.y), W = size.x, H = size.y;
  if (j < H) { gl_FragColor = vec4(luma(4.0 * i, j), luma(4.0 * i + 1.0, j), luma(4.0 * i + 2.0, j), luma(4.0 * i + 3.0, j)); return; }
  j -= H; bool v = j >= H / 4.0; if (v) j -= H / 4.0; float half8 = W / 8.0, y = 2.0 * j; if (i >= half8) { i -= half8; y += 1.0; }
  gl_FragColor = vec4(chroma(4.0 * i, y, v), chroma(4.0 * i + 1.0, y, v), chroma(4.0 * i + 2.0, y, v), chroma(4.0 * i + 3.0, y, v)); }`;

class Painter {
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.15, 1500); private world: World;
  private ink: InkPass; private lens = new LensBlur(); private grade = new GradeEffect(GRADES.day, 1);
  private last: EffectPass;
  private shot!: THREE.WebGLRenderTarget; private A!: THREE.WebGLRenderTarget; private B!: THREE.WebGLRenderTarget; private packed!: THREE.WebGLRenderTarget; private tex: THREE.FramebufferTexture[] = [];
  private capCanvas = document.createElement("canvas"); private capTex!: THREE.CanvasTexture; private capNow = ""; private quad: THREE.Mesh; private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private stage2 = new THREE.Scene(); private pack: THREE.ShaderMaterial;
  private caps; private dir = new THREE.Vector3(); private to = new THREE.Vector3(); w = 0; h = 0; aa = 0;
  constructor(private film: ReturnType<typeof makeFilm>, src: FilmSource) {
    const g = (this.gl = new THREE.WebGLRenderer({ alpha: true, antialias: false, stencil: false, powerPreference: "high-performance" }));
    g.shadowMap.enabled = true; g.shadowMap.type = THREE.PCFSoftShadowMap; g.toneMapping = THREE.NoToneMapping; g.setPixelRatio(1); g.autoClear = false; g.setClearColor(0x000000, 0);
    g.debug.onShaderError = (c, _p, v, f) => { throw new Error("shader: " + c.getShaderInfoLog(v) + c.getShaderInfoLog(f)); };
    g.domElement.addEventListener("webglcontextlost", () => void fetch("/lost", { method: "POST" }));
    this.world = new World(film, src); this.scene.add(this.world.root); this.ink = new InkPass(this.scene, this.cam); this.caps = film.plan.captions === false ? [] : captionsOf(film.voice, FPS);
    this.last = new EffectPass(this.cam, makeBloom(), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), this.grade); this.last.renderToScreen = true;
    this.pack = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: PACK, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { a: { value: null }, b: { value: null }, cap: { value: null }, mixK: { value: 0 }, capOn: { value: 0 }, capTop: { value: CAPTION.top }, capH: { value: CAPTION.height }, size: { value: new THREE.Vector2() } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.pack); this.quad.frustumCulled = false; this.stage2.add(this.quad);
  }
  /** aa = smooth edges, only in the 3D step: that is where edges are made */
  size(w: number, h: number, aa = 4) {
    if (w === this.w && h === this.h && aa === this.aa) return; const first = !this.w; this.w = w; this.h = h; this.aa = aa; this.gl.setSize(w, h, false);
    for (const t of [this.shot, this.A, this.B, this.packed, ...this.tex, this.capTex]) t?.dispose();
    const rt = (samples: number, depth: boolean) => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false, depthBuffer: depth, samples }); if (depth) { t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); } return t; };
    this.shot = rt(aa, true); this.A = rt(0, false); this.B = rt(0, false);
    this.packed = new THREE.WebGLRenderTarget(w / 4, (h * 3) / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
    this.tex = [0, 1].map(() => { const t = new THREE.FramebufferTexture(w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; });
    this.capCanvas.width = w; this.capCanvas.height = Math.round((CAPTION.height * h) / 1920); this.capTex = new THREE.CanvasTexture(this.capCanvas); this.capTex.premultiplyAlpha = true; this.capTex.minFilter = this.capTex.magFilter = THREE.LinearFilter; this.capTex.generateMipmaps = false; this.capNow = "";
    { const p = this.last; (p as unknown as { renderer: THREE.WebGLRenderer }).renderer = this.gl; p.setSize(w, h); if (first) p.initialize(this.gl, true, THREE.HalfFloatType); p.setDepthTexture(this.shot.depthTexture!); }
    this.lens.setSize(w, h); this.ink.setSize(w, h); this.ink.setDepthTexture(this.shot.depthTexture!);
    const u = this.pack.uniforms; u.size.value.set(w, h); u.a.value = this.tex[0]; u.b.value = this.tex[1]; u.cap.value = this.capTex;
  }
  private take(t: Take, f: number, into: THREE.FramebufferTexture) {
    const g = this.gl, c = this.world.update(t, f, this.cam, this.scene); noInkFallback(this.world.root);
    this.cam.getWorldDirection(this.dir); const focus = Math.max(0.3, this.to.set(...c.focus).sub(this.cam.position).dot(this.dir));
    const [a, b, k] = this.film.lightAt(t, f); gradeFor(this.grade, LOOK[a].grade, LOOK[b].grade, k);
    g.setRenderTarget(this.shot); g.clear(true, true, false); g.render(this.scene, this.cam);
    this.ink.render(g, this.shot, this.A);
    if (c.blur >= 0.25) this.lens.render(g, this.A, this.B, this.shot.depthTexture!, this.cam, focus, c.blur);
    this.last.render(g, this.A, this.B, 1 / FPS); g.setRenderTarget(null); g.copyFramebufferToTexture(into);
  }
  /** one finished picture as YUV bytes; the promise ends when the graphics chip is done */
  draw(f: number, tag = ""): Promise<Uint8Array> {
    const g = this.gl, u = this.pack.uniforms, L = this.film.layers(f); L.forEach((l, i) => this.take(l.take, f, this.tex[i])); u.mixK.value = L.length > 1 ? L[1].alpha : 0;
    const text = this.caps.find((x) => f >= x.a && f < x.b)?.text ?? "", want = text + "\n" + tag; u.capOn.value = text || tag ? 1 : 0;
    if (want !== this.capNow) { this.capNow = want; drawCaption(this.capCanvas, text, tag); this.capTex.needsUpdate = true; }
    g.setRenderTarget(this.packed); g.render(this.stage2, this.flat); g.setRenderTarget(null);
    const n = new Uint8Array((this.w * this.h * 3) / 2); return g.readRenderTargetPixelsAsync(this.packed, 0, 0, this.w / 4, (this.h * 3) / 2, n) as Promise<Uint8Array>;
  }
}

/** the film asks scripts/render.mjs what to draw until there is nothing left */
export const startFilm = (plan: Plan, voice: Voice, src: FilmSource) => {
  const post = (url: string, body?: BodyInit) => fetch(url, { method: "POST", body }), say = (e: unknown) => post("/fail", e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e));
  addEventListener("error", (e) => void say(e.error ?? e.message)); addEventListener("unhandledrejection", (e) => void say(e.reason));
  const run = async () => {
    await loadCaptionFont(); const painter = new Painter(makeFilm(plan, voice), src), AHEAD = 2;
    for (;;) {
      const job: Job | null = await (await post("/next")).json(); if (!job) break; painter.size(job.w, job.h, job.aa);
      let sent: Promise<unknown> = Promise.resolve(); const busy: Promise<Uint8Array>[] = [];
      const out = async () => { const px = await busy.shift()!; await sent; sent = post("/picture", px as unknown as BodyInit); };
      for (let i = 0; i < job.frames.length; i++) { busy.push(painter.draw(job.frames[i], job.tags?.[i])); if (busy.length > AHEAD) await out(); }
      while (busy.length) await out(); await sent;
    }
  };
  run().catch(say);
};
