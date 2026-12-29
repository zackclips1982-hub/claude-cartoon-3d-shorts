// One camera path for the whole film. No three.js in here: the sound maker and the checks read it too.
// A film is a list of STOPS. The camera flies from stop to stop and lands on the spoken word. It only leaves a place
// through a short blend, so the viewer feels one long shot instead of a slide show.
export const FPS = 30;
export type V3 = [number, number, number];
export type Word = { w: string; a: number; b: number };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
export const easeIn = (x: number) => clamp01(x) ** 3;
/** 0 to 1 softly between two frames */
export const ramp = (f: number, a: number, b: number) => smooth((f - a) / Math.max(1, b - a));
/** a snap that shoots a little too far and settles (props, signs, stamps) */
export const pop = (n: number) => (n < 0 ? 0 : n < 7 ? 1.15 * (1 - (1 - n / 7) ** 2) : 1 + 0.15 * Math.cos((n - 7) * 0.7) * Math.exp(-(n - 7) * 0.3));
/** fixed random 0..1 */
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export type LightName = "day" | "golden" | "storm" | "night" | "lamp" | "dawn";
export type Pt = V3 | ((f: number) => V3);
export type Stop = {
  /** when the camera has ARRIVED: a word ("penny"), its second use ("penny#2"), a word with an offset ("penny+6", "penny#2-4") or a frame number */
  on: string | number;
  /** place (3D world) of this stop. Leave out to stay. A new place always comes in with a blend. */
  place?: string;
  pos: Pt; look: Pt; fov?: number; roll?: number;
  /** frames the flight takes (default 18). It ends on the word. */
  go?: number;
  /** blend into this stop over so many frames instead of flying (default 12 when the place changes) */
  blend?: number;
  /** a hard cut. Use it at most once or twice in a film, on a shock. */
  cut?: boolean;
  /** push in per frame while the camera waits (default .0022, negative = pull out) */
  drift?: number;
  /** bend the flight: how far the lens swings sideways / up at half way, in metres */
  bow?: [number, number];
  light?: LightName; /** frames a light change takes when the place stays the same (default 20) */ lightIn?: number;
  /** lens blur of far things in pixels at 1080 wide (0 sharp, 6 soft, 14 strong) and what is sharp (default: the look point) */
  blur?: number; focus?: Pt;
};
export type Hit = [on: string | number, strength: number];
export type Cam = { pos: V3; look: V3; fov: number; roll: number; blur: number; focus: V3 };
export type Take = { id: number; place: string; a: number; b: number; blend: number; light: LightName; stops: number[] };
export type Plan = {
  title: string; /** word captions at 70 % of the height (default on) */ captions?: boolean; stops: Stop[]; hits?: Hit[]; start?: LightName;
  music?: { mood: "sneaky" | "grand" | "cosy" | "storm" | "march" | "bouncy"; key?: string; bpm?: number; seed?: number; parts?: [on: string | number, energy: number, mood?: string][] };
  sounds?: [sound: string, on: string | number, loud?: number, opts?: Record<string, number>][];
  /** long sounds from .. to: ["rain", from, to, loudness] */
  beds?: [sound: string, from: string | number, to: string | number, loud?: number][];
};

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
/** frame of a word: "penny", "penny#2" (second use), "penny+6" (six frames later); "start" and "end" = the film ("end#1" = the spoken word) */
export const makeAt = (words: Word[], total: number) => (on: string | number): number => {
  if (typeof on === "number") return on;
  const whole = /-\d+$/.test(on) ? words.find((w) => /-\d+\W*$/.test(w.w) && plain(w.w) === plain(on)) : undefined; if (whole) return Math.round(whole.a * FPS); // B-52
  const m = on.match(/^(.+?)(?:#(\d+))?([+-]\d+)?$/)!, key = plain(m[1]), off = Number(m[3] ?? 0);
  if (key === "start" && !m[2]) return off;
  if (key === "end" && !m[2]) return total + off;
  const hit = words.filter((w) => plain(w.w) === key)[Number(m[2] ?? 1) - 1];
  if (!hit) throw new Error(`The voice never says "${m[1]}"${m[2] ? ` ${m[2]} times` : ""}. Words: ${words.map((w) => w.w).join(" ").slice(0, 400)}`);
  return Math.round(hit.a * FPS) + off;
};

const fly = (u: number) => { const x = clamp01(u); // quick start, long soft landing: peak speed at about a third of the way
  const y = 1 - (1 - x) ** 1.7; return y * y * y * (y * (6 * y - 15) + 10); };
const pt = (p: Pt, f: number): V3 => (typeof p === "function" ? p(f) : p);
const LEAD = 2; // pictures land two frames before the word: the eye is slower than the ear

export type Film = ReturnType<typeof makeFilm>;
/** words.json: made by scripts/hear.mjs from the voice */
export type Voice = { seconds: number; words: Word[] };
export const makeFilm = (plan: Plan, voice: Voice) => {
  const total = Math.round(voice.seconds * FPS), at = makeAt(voice.words, total), S = plan.stops;
  const T = S.map((s, i) => (i ? at(s.on) - (typeof s.on === "number" ? 0 : LEAD) : 0));
  T.forEach((t, i) => { if (i && t <= T[i - 1]) throw new Error(`Stop ${i} ("${S[i].on}", frame ${t}) must come after stop ${i - 1} ("${S[i - 1].on}", frame ${T[i - 1]})`); });
  if (!S[0].place) throw new Error("The first stop needs a place");
  // ---- takes: runs of stops in one place without a blend or cut
  const takes: Take[] = []; let place = S[0].place!, light: LightName = S[0].light ?? plan.start ?? "day";
  S.forEach((s, i) => {
    const moved = !!s.place && s.place !== place, fresh = i === 0 || moved || !!s.blend || !!s.cut;
    if (s.place) place = s.place; if (s.light) light = s.light;
    if (fresh) { const n = i === 0 || s.cut ? 0 : s.blend ?? 12, a = i ? T[i] - Math.round(n / 2) : 0; if (takes.length) takes[takes.length - 1].b = a; takes.push({ id: takes.length, place, a, b: total, blend: n, light, stops: [i] }); }
    else takes[takes.length - 1].stops.push(i);
  });
  const hold = (i: number, f: number): Cam => {
    const s = S[i], look = pt(s.look, f), p = pt(s.pos, f), k = Math.exp(-(s.drift ?? 0.0022) * (f - T[i]));
    return { pos: [0, 1, 2].map((j) => look[j] + (p[j] - look[j]) * k) as V3, look, fov: s.fov ?? 40, roll: s.roll ?? 0, blur: s.blur ?? 5, focus: s.focus ? pt(s.focus, f) : look };
  };
  const goOf = (t: Take, k: number) => { const i = t.stops[k], room = T[i] - (k ? T[t.stops[k - 1]] : t.a); return Math.max(1, Math.min(S[i].go ?? 18, k > 1 ? room : Math.max(1, room))); };
  /** the camera of one take; it goes on after the take has ended, so that a blend keeps moving */
  const camOf = (t: Take, f: number): Cam => {
    let c = hold(t.stops[0], f);
    for (let k = 1; k < t.stops.length; k++) {
      const i = t.stops[k], n = goOf(t, k), u = (f - (T[i] - n)) / n;
      if (u <= 0) break;
      const d = hold(i, f), e = fly(u), arc = Math.sin(Math.PI * clamp01(e)), bow = S[i].bow ?? [0, 0];
      const fx = d.look[0] - d.pos[0], fz = d.look[2] - d.pos[2], h = Math.hypot(fx, fz) || 1;
      c = { pos: [lerp(c.pos[0], d.pos[0], e) - (fz / h) * bow[0] * arc, lerp(c.pos[1], d.pos[1], e) + bow[1] * arc, lerp(c.pos[2], d.pos[2], e) + (fx / h) * bow[0] * arc],
        look: [0, 1, 2].map((j) => lerp(c.look[j], d.look[j], e)) as V3, fov: lerp(c.fov, d.fov, e), roll: lerp(c.roll, d.roll, e), blur: lerp(c.blur, d.blur, e), focus: [0, 1, 2].map((j) => lerp(c.focus[j], d.focus[j], e)) as V3 };
    }
    return c;
  };
  const HITS = (plan.hits ?? []).map(([on, g]) => [at(on), g] as const);
  /** short shake on an impact: flips every frame and dies in 7 frames */
  const shake = (f: number) => { let a = 0; for (const [f0, g] of HITS) { const n = f - f0; if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; } return a; };
  const cam = (t: Take, f: number): Cam => {
    const c = camOf(t, f), a = shake(f); if (!a) return c;
    const d = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
    return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
  };
  /** what is on screen: one take, or two while they blend */
  const layers = (f: number): { take: Take; alpha: number }[] => {
    const i = takes.findIndex((t) => f < t.b), t = takes[i < 0 ? takes.length - 1 : i], k = f - t.a;
    return t.blend && k < t.blend ? [{ take: takes[t.id - 1], alpha: 1 }, { take: t, alpha: smooth((k + 1) / (t.blend + 1)) }] : [{ take: t, alpha: 1 }];
  };
  /** light of a take: [from, to, 0..1] */
  const lightAt = (t: Take, f: number): [LightName, LightName, number] => {
    let a = t.light, b = t.light, k = 1;
    for (const i of t.stops.slice(1)) { const s = S[i]; if (s.light && s.light !== b) { const n = s.lightIn ?? 20, u = (f - (T[i] - n)) / n; if (u > 0) { a = b; b = s.light; k = smooth(u); } } }
    return [a, b, k];
  };
  return { plan, voice, total, at, takes, cam, layers, lightAt, stopFrames: T, goOf };
};
