// Soft backgrounds like a real lens: far things blur, the point of interest stays sharp.
// Step 0 finds the nearest distance of every 32 px tile, step 1 blurs a little and stores the distance beside the colour,
// step 2 gathers 64 samples per blurred pixel and lets blurred things in front spread over what is behind them.
import * as THREE from "three";

const VERT = "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const LENS = /* glsl */ `
uniform highp sampler2D t; uniform highp sampler2D tDepth; uniform highp sampler2D tNear; uniform vec2 texel, nf; in vec2 vUv; out vec4 o;
uniform float focus;      // focus distance along the view axis (m)
uniform float cInf;       // blur-disc radius (px at 1080x1920) of things at infinity
uniform float nearScale;  // extra blur for things in front of the focus plane
uniform float maxCoC;     // px at 1080x1920
#define GOLDEN 2.39996323
float cocAt(float d, float s) {               // signed radius of the blur disc in output px
  float c = cInf * s * (1.0 - focus / max(d, 1e-3)); if (c < 0.0) c *= nearScale; return clamp(c, -maxCoC * s, maxCoC * s);
}
float distAt(vec2 uv) { return min(6e4, nf.x * nf.y / (nf.y - textureLod(tDepth, uv, 0.0).r * (nf.y - nf.x))); }
#if STEP == 1
#define TAPS 16
#define SPREAD 0.287
#define ROT 0.61
vec4 tap(vec2 uv) { return vec4(textureLod(t, uv, 0.0).rgb, distAt(uv)); }
#else
#define TAPS 64
#define SPREAD 0.958
#define ROT 0.0
vec4 tap(vec2 uv) { return textureLod(t, uv, 0.0); }
#endif
void main() {
  float s = 1.0 / (texel.y * 1920.0);          // output px per 1080x1920 px
  vec4 c0 = tap(vUv); float d0 = distAt(vUv), r0 = abs(cocAt(d0, s)), R = r0 * SPREAD;
  vec3 acc = c0.rgb; float wsum = 1.0;
  if (R > 0.5) {
    int n = int(clamp(ceil(3.1 * R * R), 8.0, float(TAPS)));   // small discs need fewer samples for the same density
    for (int i = 0; i < n; i++) {
      float rr = sqrt((float(i) + 0.5) / float(n)) * R, a = float(i) * GOLDEN + ROT;
      vec4 c = tap(vUv + vec2(cos(a), sin(a)) * rr * texel);
      float rs = abs(cocAt(c.a, s)) * SPREAD;
      if (c.a > d0) rs = min(rs, R);            // background never bleeds over a nearer pixel
      float w = clamp(rs - rr + 0.5, 0.0, 1.0); // does the sample's disc reach us?
      acc += c.rgb * w; wsum += w;
    }
  }
  vec3 col = acc / wsum;
#if STEP == 2
  float M = maxCoC * s, dn = textureLod(tNear, vUv, 0.0).r;
  if (dn < d0 * 0.97 && abs(cocAt(dn, s)) + 0.5 > max(R, M * 0.125)) {   // skipped where nothing blurred stands in front
    vec3 fg = vec3(0.0); float fw = 0.0, cov = 0.0;
    for (int i = 0; i < 32; i++) {
      float rr = sqrt((float(i) + 0.5) / 32.0) * M; if (rr <= R) continue;   // already covered by the disc
      float a = float(i) * GOLDEN + 1.0; vec4 c = tap(vUv + vec2(cos(a), sin(a)) * rr * texel);
      if (c.a >= d0 * 0.97) continue;           // only things in front of us
      float rs = abs(cocAt(c.a, s)), w = clamp(rs - rr + 0.5, 0.0, 1.0);
      fg += c.rgb * w; fw += w; cov += w * (M * M) / max(rs * rs, 1.0);
    }
    if (fw > 0.0) col = mix(col, fg / fw, clamp(cov / 32.0, 0.0, 1.0));
  }
  o = vec4(col, 1.0);
#else
  o = vec4(col, d0);
#endif
}`;
const TILE = (body: string) => `uniform highp sampler2D t; uniform vec2 nf; out vec4 o; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), n = textureSize(t, 0) - 1; float m = 1e9; ${body} }`;

export class LensBlur {
  private quad: THREE.Mesh; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private tile1: THREE.ShaderMaterial; private tile2: THREE.ShaderMaterial; private soft: THREE.ShaderMaterial; private main: THREE.ShaderMaterial;
  private u = { t: { value: null as THREE.Texture | null }, tDepth: { value: null as THREE.Texture | null }, tNear: { value: null as THREE.Texture | null }, texel: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, focus: { value: 10 }, cInf: { value: 0 }, nearScale: { value: 1.2 }, maxCoC: { value: 24 } };
  constructor() {
    const small = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }); this.a = small(); this.b = small();
    const mat = (fragmentShader: string, defines = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: VERT, fragmentShader, defines });
    this.tile1 = mat(TILE("float d = 1.0; for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) d = min(d, texelFetch(t, min(p * 8 + ivec2(x, y), n), 0).r); o = vec4(min(6e4, nf.x * nf.y / (nf.y - d * (nf.y - nf.x))) * 0.998);"));
    this.tile2 = mat(TILE("for (int y = -4; y < 8; y++) for (int x = -4; x < 8; x++) m = min(m, texelFetch(t, clamp(p * 4 + ivec2(x, y), ivec2(0), n), 0).r); o = vec4(m);"));
    this.soft = mat(LENS, { STEP: 1 }); this.main = mat(LENS, { STEP: 2 }); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.soft); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  setSize(w: number, h: number) { this.a.setSize(Math.ceil(w / 8), Math.ceil(h / 8)); this.b.setSize(Math.ceil(w / 32), Math.ceil(h / 32)); this.u.texel.value.set(1 / w, 1 / h); }
  private step(g: THREE.WebGLRenderer, m: THREE.ShaderMaterial, t: THREE.Texture, into: THREE.WebGLRenderTarget) { this.u.t.value = t; this.quad.material = m; m.uniformsNeedUpdate = true; g.setRenderTarget(into); g.render(this.scene, this.cam); }
  /** picture in a, result in a again; b is used on the way */
  render(g: THREE.WebGLRenderer, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, depth: THREE.Texture, cam: THREE.PerspectiveCamera, focus: number, blur: number) {
    const u = this.u; u.nf.value.set(cam.near, cam.far); u.focus.value = focus; u.cInf.value = blur; u.tNear.value = null; u.tDepth.value = depth;
    this.step(g, this.tile1, depth, this.a); this.step(g, this.tile2, this.a.texture, this.b); u.tNear.value = this.b.texture; this.step(g, this.soft, a.texture, b); this.step(g, this.main, b.texture, a);
  }
}