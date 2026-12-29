// The people of a film: who stands where, how they feel, what flies through the air. cast(c) is called for every picture.
import * as THREE from "three";
import { Pen, Outfit, Expr, FrontOpts, SideOpts, Hold, fxBurst, fxPuff, fxSplash, fxClink, fxDroplet, fxWarm, fxNote, fxZed, fxSweat, fxStars } from "./draw";
import { Stage, CamInfo, person, blob, viewOf, lidAt, q, hh, SU, BODY } from "./stage";
import { FPS, Film, Take, V3, clamp01, smooth } from "./path";

export type P2 = [number, number];
export type Mood = Expr;
/** hands and feet are points on the 600 x 1000 drawing: soles at y 975, hips about 600, shoulders about 430, face centre (300, 310) */
export type Act = { face?: Mood | [on: string | number, mood: Mood][]; hands?: [P2 | null, P2 | null]; hold?: [Hold | null, Hold | null]; look?: number; nod?: number; lean?: number; turn?: -1 | 0 | 1; hop?: number; sit?: boolean; feet?: [P2, P2]; back?: boolean; roll?: number; size?: number; shadow?: boolean; blink?: number;
  /** speaks between these frames: the mouth opens and closes with the words */ says?: [from: string | number, to: string | number] };
export const GEOS: Record<string, THREE.BufferGeometry> = { body: BODY };
/** own flat figures (animals, machines with faces): card(w, h, sole, metres per unit), then crew.figure() */
export const card = (name: string, w: number, h: number, sole: number, su = SU) => { const g = new THREE.PlaneGeometry(w * su, h * su); g.translate(0, (sole - h / 2) * su, 0); GEOS[name] = g; };
export const HANDS = { down: [[205, 570], [395, 570]], up: [[165, 330], [435, 330]], chest: [[215, 480], [385, 480]], hips: [[190, 610], [410, 610]], cheeks: [[235, 350], [365, 350]], shrug: [[150, 440], [450, 440]] } satisfies Record<string, [P2, P2]>;
const num = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
const grid = (p: P2 | null | undefined): P2 | null => (p ? [Math.round(p[0] / 3) * 3, Math.round(p[1] / 3) * 3] : null);

export class Crew {
  out: Stage = { places: [], fx: [] }; at: Film["at"]; private ci: CamInfo;
  constructor(public f: number, public take: Take, public film: Film, public cam: THREE.PerspectiveCamera) {
    this.at = film.at; this.ci = { pos: cam.position, right: new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0) };
  }
  /** is the film in this place now? */
  in(place: string) { return this.take.place === place; }
  /** has this word been reached (reactions land 2 frames early) */
  past(on: string | number) { return this.f >= this.at(on) - 2; }
  /** 0 to 1 over n frames from a word */
  since(on: string | number, n = 12) { return smooth((this.f - this.at(on) + 2) / n); }
  private mood(a: Act): Mood {
    let m: Mood = "neutral"; const F = a.face; if (typeof F === "string") m = F; else if (F) for (const [on, x] of F) if (this.past(on) || on === 0) m = x;
    if (a.says && this.f >= this.at(a.says[0]) && this.f < this.at(a.says[1])) { const t = this.f / FPS, w = this.film.voice.words.find((x) => t >= x.a && t < x.b); if (w && Math.floor((this.f - Math.round(w.a * FPS)) / 3) % 2 === 0) m = m === "stern" || m === "shock" ? "shock" : "relief_open"; }
    return m;
  }
  /** a person who faces the lens. Position in metres. */
  stand(name: string, o: Outfit, p: V3, a: Act = {}) {
    const i = num(name), s = a.size ?? 1, m = this.mood(a), swaps = Array.isArray(a.face) ? a.face.filter(([on]) => on !== 0).map(([on]) => this.at(on) / FPS) : [];
    const fo: FrontOpts = { mode: a.sit ? "sit" : "stand", expr: m, look: a.look === undefined ? undefined : q(a.look, 4), headTilt: a.nod ? q(a.nod, 2) : undefined, tilt: a.lean ? q(a.lean, 2) : undefined, facing: a.turn,
      blink: a.blink ?? (m === "shock" || a.back ? 0 : lidAt(this.f / FPS, i, swaps)), hands: a.hands ? [grid(a.hands[0]), grid(a.hands[1])] : undefined, hold: a.hold?.map((h) => (h ? [h[0], Math.round(h[1] / 3) * 3, q(h[2], 10)] : null)) as [Hold | null, Hold | null] | undefined, feet: a.feet ? [grid(a.feet[0])!, grid(a.feet[1])!] : undefined, back: a.back };
    const pl = person(this.ci, { i, o, okey: name + JSON.stringify(o) }, p[0], p[1] + (a.hop ?? 0), p[2], { side: false, mirror: false }, fo, {}, s); if (a.roll) pl.roll = a.roll; this.out.places.push(pl);
    if (a.shadow !== false) blob(this.out, p[0], p[1], p[2], s, a.hop ? 0.6 : 1);
  }
  /** a person who walks. `way` = how far they have walked in metres (drives the legs), dir = [x, z] direction */
  walk(name: string, o: Outfit, p: V3, dir: [number, number], way: number, face: Mood = "neutral", size = 1) {
    const v = viewOf(this.ci, p[0], p[2], dir[0], dir[1]), ph = q((((way / 1.6 / size) % 1) + 1) % 1, 40), i = num(name), blink = lidAt(this.f / FPS, i), so: SideOpts = { mode: "march", phase: ph, expr: face, blink, stomp: 0.6, stride: v.fs || 1 };
    this.out.places.push(person(this.ci, { i, o, okey: name + JSON.stringify(o) }, p[0], p[1], p[2], v, { mode: "stroll", phase: ph, expr: face, blink }, so, size)); blob(this.out, ...p, size);
  }
  /** own flat figure made with card(): draw gets a Pen on the design canvas; key must change whenever the drawing changes */
  figure(geo: string, key: string, draw: (p: Pen) => void, p: V3, w: number, h: number, size = 1, mirror = false, shadow = true) {
    const d = this.cam.position.distanceTo(new THREE.Vector3(...p)) / size, k = d < 5 ? 2 : d < 10 ? 1.2 : 0.6; this.out.places.push({ key: geo + k + key, geo, x: p[0], y: p[1], z: p[2], scale: size, mirror, draw, size: [Math.round(w * k), Math.round(h * k), k] }); if (shadow) blob(this.out, ...p, size);
  }
  /** a flat drawing in the air: w = width in metres */
  sprite(key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, w: number, o: { rot?: number; soft?: boolean; flat?: boolean; fine?: number } = {}) {
    const n = o.fine ?? 1; this.out.fx.push({ key: key + n, cw: cw * n, ch: ch * n, draw: n === 1 ? draw : (g) => { g.g.save(); g.g.scale(n, n); draw(g); g.g.restore(); }, x: p[0], y: p[1], z: p[2], w, h: (w * ch) / cw, rot: o.rot, soft: o.soft || undefined, flat: o.flat || undefined });
  }
  /** plays an effect once from a word on: u runs 0..1 over len frames */
  once(on: string | number, len: number, key: string, cw: number, draw: (p: Pen, u: number) => void, p: V3, w: number, soft = false) { const a = this.at(on) - (typeof on === "number" ? 0 : 1), n = this.f - a; if (n < 0 || n >= len) return; const u = n / len; this.sprite(key + n, cw, cw, (g) => draw(g, u), p, w, { soft }); }
  burst(on: string | number, p: V3, w = 1.6, col = "#ffe27a") { this.once(on, 10, "bst" + col, 500, (g, t) => fxBurst(g, 0.5 + 0.5 * t, col, 10, 95 + 200 * t ** 3, 235), p, w); }
  clink(on: string | number, p: V3, w = 0.8) { this.once(on, 10, "clk", 300, fxClink, p, w); }
  puff(on: string | number, p: V3, w = 1) { for (const [dx, d] of [[-0.45, 0], [0.4, 2], [0, 4]] as const) this.once(this.at(on) + d, 18, "puff", 300, fxPuff, [p[0] + dx * w * 0.6, p[1], p[2]], w, true); }
  splash(on: string | number, p: V3, w = 1.5) { this.once(on, 16, "spl", 500, fxSplash, p, w); }
  stars(on: string | number, p: V3, w = 1, len = 24) { this.once(on, len, "str", 300, fxStars, p, w); }
  sweat(on: string | number, p: V3, w = 0.5, len = 20) { this.once(on, len, "swt", 300, fxSweat, p, w); }
  /** drops, crumbs, sparks that fly up and fall */
  spray(on: string | number, p: V3, col: string, n = 10, speed = 2, size = 0.12, len = 26) { const k = this.f - this.at(on); if (k < 0 || k > len) return; for (let i = 0; i < n; i++) { const t = k / 20, a = -0.4 + 3.94 * hh(i, 5), v = speed * (0.6 + 0.6 * hh(i, 6)), x = Math.cos(a) * v * t, y = Math.abs(Math.sin(a)) * v * 1.3 * t - 3 * t * t; this.sprite("dp" + col, 80, 100, (g) => fxDroplet(g, col), [p[0] + x, p[1] + y, p[2] + 0.25 * hh(i, 7)], size, { rot: x * 0.6 }); } }
  /** soft glow around a lamp */
  glow(p: V3, w: number, rgb = "255,214,120", k = 0.5) { this.sprite("wrm" + rgb + k, 300, 300, (g) => fxWarm(g, rgb, k), p, w, { soft: true }); }
  notes(p: V3, n = 3, w = 0.3) { for (let i = 0; i < n; i++) { const t = ((this.f + i * 11) % 30) / 30; this.sprite("nte" + (i % 3), 160, 200, (g) => fxNote(g, i % 3), [p[0] + 0.5 * t * (i % 2 ? 1 : -1), p[1] + 1.3 * t, p[2]], w * (0.6 + 0.5 * t), { rot: 0.2 * Math.sin(this.f * 0.25 + i) }); } }
  zeds(p: V3, n = 3) { for (let i = 0; i < n; i++) { const t = ((this.f + i * 13) % 39) / 39; this.sprite("zed", 180, 180, fxZed, [p[0] + 0.5 * t, p[1] + t, p[2] + 0.1], 0.18 + 0.26 * t, { rot: 0.15 }); } }
  /** lines that show speed; dir = which way the thing moves (+1 right) */
  speed(p: V3, n: number, w: number, h: number, dir = 1) { for (let i = 0; i < n; i++) { const t = (((this.f * (0.07 + 0.03 * hh(i, 2)) + hh(i, 1)) % 1) + 1) % 1; this.sprite("spd", 300, 40, (g) => { g.stroke([[20, 20], [280, 20]], 20); g.stroke([[20, 20], [280, 20]], 9, "#ffffff"); }, [p[0] - dir * (t - 0.5) * w * 2, p[1] + (hh(i, 3) - 0.5) * h, p[2] + 0.2 * hh(i, 4)], 0.5 + 0.5 * hh(i, 5)); } }
  /** place in the room of a hand of somebody standing at p (people always face the lens); hop, lean and roll are not included */
  hand(p: V3, h: P2, size = 1): V3 { const t = Math.atan2(this.cam.position.x - p[0], this.cam.position.z - p[2]), dx = (h[0] - 300) * SU * size, z = 0.12; return [p[0] + dx * Math.cos(t) + z * Math.sin(t), p[1] + (975 - h[1]) * SU * size, p[2] - dx * Math.sin(t) + z * Math.cos(t)]; }
}
export { clamp01, smooth, hh };
