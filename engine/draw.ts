// Draws the people: heads, moods, clothes, hats, hands, things they hold, and effects such as smoke and sweat.
export const INK = "#241726";
export const SKIN = "#fdfcfb"; // paper white, shaded with lilac
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.87, 0.83, 0.93]; // shadow against light on skin
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];
export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  /** coat skirts, bare leg colour (stockings), white neckcloth, spectacles, apron */
  coat?: boolean; legs?: string; cravat?: boolean; specs?: boolean; apron?: string; trim?: string;
  /** bow tie, full beard, parcel string + label, postage stamp on the forehead, satchel, red piping */
  bow?: string; beard?: string; parcel?: boolean; stamp?: boolean; bag?: string; piping?: string;
  /** eye mask colour, roller skates, wide gown, feather colour, bandaged head */
  mask?: string; skates?: boolean; wide?: boolean; plume?: string; hurt?: boolean;
  /** side whiskers in this colour */
  chops?: string;
  /** frozen: icicles under the chin, white dust on the hair */
  frost?: boolean;
};
type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};
export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, SKIN, SKIN, SKIN];
export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};
export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};
export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}
const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};
const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};
/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};
// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };
/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
/** head shape: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});
/** thickest outline direction: away from the light, pulled toward the ground (64 deg for light from the upper left) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);
// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "out" | "squint" | "bite" | "pained" | "hold" | "smile" | "smile_closed" | "lick";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  out: { eye: ["dash", "dash"], brow: [1, 1], mouth: "o" },
  squint: { eye: ["slit", "slit"], brow: [5, 0], mouth: "wave" },
  bite: { eye: ["squeeze", "squeeze"], brow: [5, -5], mouth: "teeth" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  hold: { eye: ["shock", "shock"], brow: [-6, -5], mouth: "dash" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);
const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 4.4 * u, 6.4 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 5.6 * u, 10 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 5.8 * u, 5 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};
/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};
/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 9 * u, by + dO * u], 6.4 * u, 3 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "hold") for (const s of [-1, 1]) p.arc(cx + s * 27 * u, my - 2 * u, 9 * u, 10 * u, s > 0 ? -70 : 110, s > 0 ? 90 : 270, 3 * u); // puffed cheeks
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7.5 * u, by - u + dO * u], 6.4 * u, 3 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};
// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "longhair") { // long loose hair behind the head
    const c = o.hair ?? "#b9b4b8";
    if (side) { const g2 = blobPts(cx - 0.62 * H.a, hc + 0.42 * H.b, { ...H, a: 0.6 * H.a, b: 0.98 * H.b, asym: 0, egg: 0.1, rot: 0.1, seed: 5 }); p.shadedFill(g2, c, mul(c, SH_CLOTH), light, H.a); p.inkRing(g2, ow * 0.85, thick); }
    else { const g2 = blobPts(cx, hc + 0.27 * H.b, { ...H, a: 1.17 * H.a, b: 1.06 * H.b, nTop: 2.1, nBot: 3.2, asym: 0, egg: 0.1, rot: 0, seed: 5 }); p.shadedFill(g2, c, mul(c, SH_CLOTH), light, 1.3 * H.a); p.inkRing(g2, ow * 0.9, thick); for (const s of [-1, 1]) for (const k of [1.02, 1.1]) p.stroke([[cx + s * k * H.a, hc + 0.35 * H.b], [cx + s * (k + 0.05) * H.a, hc + 1.05 * H.b]], (1.8 * H.a) / 50, mul(c, [0.6, 0.6, 0.66])); }
    return;
  }
  if (o.hat === "wig" && side) { const c = o.hair ?? "#f4efe8"; p.poly([[cx - 0.8 * H.a, hc + 0.5 * H.b], [cx - 1.15 * H.a, hc + 0.75 * H.b], [cx - 1.25 * H.a, hc + 1.5 * H.b], [cx - 0.95 * H.a, hc + 1.7 * H.b], [cx - 0.7 * H.a, hc + 1.0 * H.b]], c, ow * 0.7); p.ell(cx - 0.98 * H.a, hc + 0.78 * H.b, 0.2 * H.a, 0.13 * H.b, "#2f2a3a", ow * 0.6); return; }
  if (o.hat === "updo") { // tall powdered hair with a feather
    const c = o.hair ?? "#f4e3da", U = H.a / 50; if (o.plume) { const y0 = hc - 1.45 * H.b, x0 = cx + 26 * U, L: P2[] = [], R2: P2[] = [], sp: P2[] = []; for (let i = 0; i <= 14; i++) { const k = i / 14, x = x0 + (30 * k + 34 * k * k) * U, y = y0 - (58 * k - 34 * k * k * k) * U, w = (15 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.92)) + (i % 2 ? 2.6 : -1)) * U; sp.push([x, y]); L.push([x - w * 0.9, y - w * 0.55]); R2.push([x + w * 0.75, y + w * 0.75]); } p.poly([...L, ...R2.reverse()], o.plume, ow * 0.7); p.stroke(sp, 1.8 * U, mul(o.plume, [0.7, 0.66, 0.7])); }
    const b = blobPts(cx - (side ? 8 * U : 0), hc - 0.72 * H.b, { ...H, a: 0.98 * H.a, b: 1.08 * H.b, nTop: 2.2, nBot: 2.2, asym: 0, egg: 0.02, rot: 0, seed: 5 }); p.shadedFill(b, c, mul(c, SH_CLOTH), light, H.a); p.inkRing(b, ow * 0.9, thick);
    for (const s of [-1, 1]) for (const dy of [-0.6, -1.05]) p.arc(cx + s * 0.55 * H.a, hc + dy * H.b, 13 * U, 9 * U, s > 0 ? -120 : 100, s > 0 ? 100 : 320, 2.2 * U, mul(c, [0.66, 0.6, 0.64])); return;
  }
  if (o.hat === "bun") { const c = o.hair ?? "#eeeaf0"; p.ell(cx - (side ? 0.5 * H.a : 0), hc - 1.08 * H.b, 0.36 * H.a, 0.3 * H.b, c, ow * 0.8); return; }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};
const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.21 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "bicorne") {
    const y = crown + 0.27 * HH, col = "#2c3352", b: P2[] = [...curve([cx - 78 * u, y + 5 * u], [cx - 44 * u, y - 48 * u], [cx, y - 52 * u]), ...curve([cx, y - 52 * u], [cx + 44 * u, y - 48 * u], [cx + 78 * u, y + 5 * u]), ...curve([cx + 78 * u, y + 5 * u], [cx, y - 17 * u], [cx - 78 * u, y + 5 * u])];
    p.poly(b, col, ow); p.stroke([...curve([cx - 74 * u, y + 1 * u], [cx - 43 * u, y - 43 * u], [cx, y - 47 * u]), ...curve([cx, y - 47 * u], [cx + 43 * u, y - 43 * u], [cx + 74 * u, y + 1 * u])], 3.4 * u, "#f3efe4"); p.ell(cx, y - 30 * u, 10 * u, 10 * u, "#2f55a8", 2 * u); p.ell(cx, y - 30 * u, 6.6 * u, 6.6 * u, "#fbf8f1", 0); p.ell(cx, y - 30 * u, 3.4 * u, 3.4 * u, "#d0393f", 0);
  } else if (o.hat === "toque") { // tall white cook hat
    const y = crown + 0.24 * HH; for (const [dx, dy, r] of [[-30, -62, 24], [30, -62, 24], [0, -76, 30]] as const) p.ell(cx + dx * u, y + dy * u, r * u, r * 0.86 * u, "#fffaf0", ow); p.ell(cx, y - 56 * u, 42 * u, 20 * u, "#fffaf0", 0); p.poly([[cx - 42 * u, y], [cx - 45 * u, y - 42 * u], [cx + 45 * u, y - 42 * u], [cx + 42 * u, y]], "#fffaf0", ow); for (const k of [-20, 0, 20]) p.stroke([[cx + k * u, y - 34 * u], [cx + k * u, y - 10 * u]], 2 * u, "#cfc8d6");
  } else if (o.hat === "tophat" || o.hat === "stove") {
    const yb = crown + 0.22 * HH, ht = (o.hat === "stove" ? 1.0 : 0.8) * HH, wb = 0.31 * W, wt = (o.hat === "stove" ? 0.31 : 0.33) * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "longhair") { // receding: side tufts only, high bare forehead
    const c = o.hair ?? "#b9b4b8";
    if (side) { const g2 = blobPts(cx - 0.42 * H.a, hc - 0.3 * H.b, { ...H, a: 0.6 * H.a, b: 0.74 * H.b, asym: 0, egg: -0.1, rot: 0.35, seed: 4 }); p.shadedFill(g2, c, mul(c, SH_FELT), light, H.a); p.inkRing(g2, ow * 0.8, 1); }
    else { p.clip(hp, () => { for (const s of [-1, 1]) p.ell(cx + s * 1.03 * H.a, hc - 0.2 * H.b, 0.2 * H.a, 0.52 * H.b, c, 2.6 * u, 0, 360, s * 10); }); p.inkRing(hp, ow, 1); }
  } else if (o.hat === "tricorn") {
    const yb = crown + 0.2 * HH, col = o.cap ?? "#3a3340", g3 = o.buttons ?? "#e8c45a";
    p.poly(R(ellPts(cx, yb - 8 * u, 33 * u, 30 * u, 180, 360)), mul(col, [0.85, 0.85, 0.9]), ow * 0.9);
    const br: P2[] = R([[cx - 64 * u, yb - 17 * u], [cx - 40 * u, yb - 21 * u], [cx - 14 * u, yb - 29 * u], [cx, yb - 31 * u], [cx + 14 * u, yb - 29 * u], [cx + 40 * u, yb - 21 * u], [cx + 64 * u, yb - 17 * u], [cx + 44 * u, yb + 2 * u], [cx + 20 * u, yb + 7 * u], [cx, yb + 8 * u], [cx - 20 * u, yb + 7 * u], [cx - 44 * u, yb + 2 * u]]);
    p.poly(br, col, ow); p.stroke(R([[cx - 57 * u, yb - 15 * u], [cx - 38 * u, yb - 17 * u], [cx - 14 * u, yb - 25 * u], [cx, yb - 27 * u], [cx + 14 * u, yb - 25 * u], [cx + 38 * u, yb - 17 * u], [cx + 57 * u, yb - 15 * u]]), 2.6 * u, g3);
  } else if (o.hat === "wig" || o.hat === "updo") { // powdered hairline, side rolls or ringlets
    const c = o.hair ?? "#f4efe8", W1 = o.hat === "wig", lim = hc - 0.21 * HH, n = hp.length, keep = (q: P2) => q[1] < lim || (side && q[0] < cx - 16 * u && q[1] < hc + 0.2 * HH), s0 = Math.max(0, hp.findIndex((q, i) => keep(q) && !keep(hp[(i + n - 1) % n])));
    const arc = [...hp.slice(s0), ...hp.slice(0, s0)].filter(keep).map(([x, y]) => [cx + (x - cx) * 1.07, hc + (y - hc) * (W1 ? 1.3 : 1.1)] as P2).map(([x, y], i, l) => { if (!W1) return [x, y] as P2; const b = 1 + 0.06 * Math.abs(Math.sin((i / (l.length - 1)) * Math.PI * 5)); return [cx + (x - cx) * (1 + (b - 1) * 0.8), hc + (y - hc) * b] as P2; }), A0 = arc[arc.length - 1], A1 = arc[0];
    for (let i = 1; i < 12; i++) { const k = i / 12; arc.push([A0[0] + (A1[0] - A0[0]) * k, A0[1] + (A1[1] - A0[1]) * k - Math.sin(Math.PI * k) * 11 * u]); }
    p.shadedFill(arc, c, mul(c, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow); for (const s of [-1, 0, 1]) p.stroke([[cx + s * 13 * u, lim - 18 * u], [cx + s * 19 * u, lim - 33 * u]], 1.8 * u, mul(c, [0.7, 0.66, 0.72]));
    for (const s of side ? [-0.35] : [-1, 1]) for (const [dy, r2] of W1 ? [[-3, 12], [14, 11]] : [[6, 8.5], [21, 7.5], [34, 6.5]]) { const x = cx + s * (W1 ? 52 : 50) * u, y = hc + dy * u; p.ell(x, y, r2 * u, (W1 ? 8.4 : 8) * u, c, 2.8 * u); p.arc(x, y, r2 * 0.45 * u, 3.4 * u, 0, 260, 1.7 * u); }
  } else if (o.hat === "part") { // neat side parting, high forehead
    const lim = hc - 0.24 * HH, n = hp.length, keep = (q: P2) => q[1] < lim || (side && q[0] < cx - 20 * u && q[1] < hc + 0.12 * HH), s0 = Math.max(0, hp.findIndex((q, i) => keep(q) && !keep(hp[(i + n - 1) % n])));
    const arc = [...hp.slice(s0), ...hp.slice(0, s0)].filter(keep).map(([x, y]) => [cx + (x - cx) * 1.045, hc + (y - hc) * 1.06] as P2), A0 = arc[arc.length - 1], A1 = arc[0], col = o.hair ?? "#5a3b2a";
    for (let i = 1; i < 12; i++) { const k = i / 12, up = k < 0.32 ? (k / 0.32) * 15 : 15 - ((k - 0.32) / 0.68) ** 0.6 * 9; arc.push([A0[0] + (A1[0] - A0[0]) * k, A0[1] + (A1[1] - A0[1]) * k - up * u]); }
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow); p.stroke([[A0[0] + (A1[0] - A0[0]) * 0.32, lim - 15 * u], [A0[0] + (A1[0] - A0[0]) * 0.36, lim - 26 * u]], 2 * u);
  } else if (o.hat === "souwester") { // oilskin hat: round crown, long drooping brim
    const yb = crown + 0.22 * HH, col = o.cap ?? "#f0b52e";
    p.poly(R(ellPts(cx, yb, 42 * u, 40 * u, 180, 360)), col, ow); p.stroke(R([[cx, yb - 39 * u], [cx, yb - 4 * u]]), 1.8 * u, mul(col, [0.7, 0.62, 0.6]));
    p.poly(R([[cx - 43 * u, yb - 6 * u], [cx, yb - 2 * u], [cx + 43 * u, yb - 6 * u], [cx + 68 * u, yb + 17 * u], [cx + 44 * u, yb + 14 * u], [cx, yb + 10 * u], [cx - 44 * u, yb + 14 * u], [cx - 68 * u, yb + 17 * u]]), mul(col, [0.94, 0.9, 0.9]), ow);
  } else if (o.hat === "lady" || o.hat === "bun") { // 1900s hair, with or without the straw hat
    const c = o.hair ?? "#a9714a", S = o.hat === "bun"; p.clip(hp, () => { for (const s of side ? [-1] : [-1, 1]) p.ell(cx + s * 0.98 * H.a, hc - 0.12 * HH, 0.34 * H.a, 0.62 * H.b, c, 2.4 * u); if (S) p.poly([[cx - 60 * u, crown - 20 * u], [cx + 60 * u, crown - 20 * u], [cx + 50 * u, crown + 26 * u], [cx, crown + 14 * u], [cx - 50 * u, crown + 26 * u]], c, 2.4 * u); }); p.inkRing(hp, ow, 1);
    if (!S) { const yb = crown + 0.2 * HH, col = o.cap ?? "#f2d27a"; p.poly(R(ellPts(cx, yb, 78 * u, 11 * u)), mul(col, [0.88, 0.84, 0.8]), ow); p.poly(R([[cx - 40 * u, yb - 1 * u], [cx - 36 * u, yb - 30 * u], [cx + 36 * u, yb - 30 * u], [cx + 40 * u, yb - 1 * u]]), col, ow); p.poly(R([[cx - 40 * u, yb - 1 * u], [cx - 39 * u, yb - 12 * u], [cx + 39 * u, yb - 12 * u], [cx + 40 * u, yb - 1 * u]]), "#4a3a6a", ow * 0.7); const f0 = o.plume ?? "#e8506a", [qx, qy] = R([[cx + 30 * u, yb - 15 * u]])[0]; for (let i = 0; i < 6; i++) p.ell(qx + 9 * u * Math.cos(i * 1.047), qy + 9 * u * Math.sin(i * 1.047), 7 * u, 7 * u, f0, 2 * u); p.ell(qx, qy, 5.5 * u, 5.5 * u, "#ffd43a", 1.8 * u); }
  } else if (o.hat === "bowler") {
    const yb = crown + 0.2 * HH, col = o.cap ?? "#3a3340";
    p.poly(R(ellPts(cx, yb, 40 * u, 38 * u, 180, 360)), col, ow); p.band(R([[cx - 40 * u, yb - 5 * u], [cx + 40 * u, yb - 5 * u]]), mul(col, [0.6, 0.6, 0.66]), 8 * u, 1 * u);
    p.poly(R([[cx - 57 * u, yb - 7 * u], [cx - 40 * u, yb], [cx, yb + 3 * u], [cx + 40 * u, yb], [cx + 57 * u, yb - 7 * u], [cx + 46 * u, yb + 7 * u], [cx, yb + 11 * u], [cx - 46 * u, yb + 7 * u]]), col, ow);
  } else if (o.hat === "kepi") { // messenger's peaked cap with a red band
    const yb = crown + 0.24 * HH, col = o.cap ?? "#2c3f6e";
    p.poly(R([[cx - 45 * u, yb], [cx - 50 * u, yb - 27 * u], [cx - 30 * u, yb - 37 * u], [cx + 32 * u, yb - 37 * u], [cx + 50 * u, yb - 27 * u], [cx + 45 * u, yb]]), col, ow);
    p.poly(R([[cx - 45 * u, yb + 2 * u], [cx - 46 * u, yb - 12 * u], [cx + 46 * u, yb - 12 * u], [cx + 45 * u, yb + 2 * u]]), o.piping ?? "#c8323a", ow * 0.7);
    if (side) p.poly(R([[cx + 34 * u, yb - 1 * u], [cx + 68 * u, yb + 8 * u], [cx + 34 * u, yb + 8 * u]]), "#1d1b22", ow * 0.8); else { const [bx, by] = R([[cx + 3 * u * facing, yb + 1 * u]])[0]; p.ell(bx, by, 36 * u, 8 * u, "#1d1b22", ow * 0.8, 0, 180); const [kx, ky] = R([[cx, yb - 21 * u]])[0]; p.ell(kx, ky, 5.5 * u, 5.5 * u, "#e8c45a", 1.8 * u); }
  } else if (o.hat === "visor") { // bald counter clerk: green eyeshade and side tufts
    const yb = hc - 0.24 * HH, c = o.hair ?? "#8a6a50";
    if (!side) p.clip(hp, () => { for (const s of [-1, 1]) p.ell(cx + s * 1.02 * H.a, hc - 0.02 * HH, 0.17 * H.a, 0.36 * H.b, c, 2.4 * u); }); p.inkRing(hp, ow, 1);
    p.band(R([[cx - 47 * u, yb], [cx, yb + 3 * u], [cx + 47 * u, yb]]), "#2d2320", 5 * u, 1 * u); p.poly(R([[cx - 42 * u, yb + 2 * u], [cx, yb + 5 * u], [cx + 42 * u, yb + 2 * u], [cx + 36 * u, yb + 13 * u], [cx, yb + 17 * u], [cx - 36 * u, yb + 13 * u]]), "#4fa36a", ow * 0.8);
  } else if (o.hat === "bald") {
    const c = o.hair ?? "#d9d5d2"; if (!side) { p.clip(hp, () => { for (const s of [-1, 1]) p.ell(cx + s * 1.02 * H.a, hc + 0.02 * HH, 0.2 * H.a, 0.44 * H.b, c, 2.4 * u); }); p.inkRing(hp, ow, 1); }
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];
const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};
export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** free hands: canvas targets for the hand on screen left / right; hold = prop in that hand [kind, degrees, amount] */
  hands?: [P2 | null, P2 | null]; hold?: [Hold | null, Hold | null];
  /** foot offsets [left, right] in canvas units; seen from behind; playing the violin with this bow stroke (-1..1) */
  feet?: [P2, P2]; back?: boolean; fiddle?: number;
  /** the valve cord between the teeth: runs to the top right of the canvas (560, 4) */
  bite?: boolean;
};
export type Hold = ["beater" | "news" | "ticket" | "wand" | "pick" | "watch" | "crowbar" | "spy" | "quill" | "bond" | "bag" | "cards" | "pike" | "onecoin" | "saw" | "ladle" | "sieve" | "pot" | "shovel" | "umbrella" | "gun" | "shot" | "cup" | "ice" | "weed" | "purse" | "mallet" | "apple" | "violin" | "bow" | "broken" | "driver" | "fan" | "cloth" | "sack" | "letter" | "pen" | "ledger" | "coin" | "guide" | "lead" | "spoon" | "cruet" | "glass" | "ruler" | "boat", number, number];
const along = (a: P2, b: P2) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, X: P2 = [dx / l, dy / l]; return (k: number, w: number): P2 => [a[0] + dx * k - X[1] * w, a[1] + dy * k + X[0] * w]; };
export const violinAt = (p: Pen, a: P2, b: P2, u: number, snapped = false) => {
  const Q = along(a, b), pts: P2[] = [], half: [number, number][] = [[0, 5], [0.02, 11], [0.1, 15.5], [0.19, 14.5], [0.25, 10], [0.31, 9.5], [0.36, 12.5], [0.44, 13], [0.51, 9], [0.54, 4]];
  for (const [k, w] of half) pts.push(Q(k, w * u)); for (const [k, w] of [...half].reverse()) pts.push(Q(k, -w * u));
  if (!snapped) { p.band([Q(0.5, 0), Q(0.93, 0)], "#3a2a2e", 4.4 * u, 1.3 * u); p.ell(Q(0.96, 0)[0], Q(0.96, 0)[1], 4.6 * u, 4.6 * u, "#8a4a22", 2 * u); for (const [k, s] of [[0.85, 1], [0.9, -1]] as const) p.stroke([Q(k, 0), Q(k, s * 7 * u)], 2.6 * u); }
  p.poly(pts, "#c8702c", 3 * u); for (const s of [-1, 1]) p.stroke([Q(0.24, s * 6 * u), Q(0.3, s * 5 * u), Q(0.35, s * 7 * u)], 1.9 * u); p.band([Q(0.03, 0), Q(0.2, 0)], "#3a2a2e", 5 * u, 0.6 * u);
  if (!snapped) p.stroke([Q(0.12, 0), Q(0.9, 0)], 1.1 * u, "#fbf3df"); else for (const w of [-3, 0, 3]) p.stroke([Q(0.2, w * u), Q(0.62, w * 5 * u), Q(0.7, w * 2 * u)], 1.2 * u);
};
export const bowAt = (p: Pen, a: P2, b: P2, u: number) => { const Q = along(a, b); p.stroke([Q(0, 0), Q(0.5, -2 * u), Q(1, 0)], 4.4 * u); p.stroke([Q(0, 0), Q(0.5, -2 * u), Q(1, 0)], 2 * u, "#a8642e"); p.stroke([Q(0.03, 4 * u), Q(0.97, 3.4 * u)], 1.5 * u, "#fbf3df"); p.dot(Q(0.05, 3 * u)[0], Q(0.05, 3 * u)[1], 2.8 * u); };
/** two little wheels under a shoe */
const wheels = (p: Pen, x: number, y: number, u: number) => { p.band([[x - 9 * u, y], [x + 9 * u, y]], "#d9a63a", 2.6 * u, 1.1 * u); for (const s of [-1, 1]) { p.ell(x + s * 7 * u, y + 5.2 * u, 5 * u, 5 * u, "#f0cf82", 2.4 * u); p.dot(x + s * 7 * u, y + 5.2 * u, 1.4 * u); } };
/** party mask over the eyes */
const maskOn = (p: Pen, cx: number, y: number, u: number, col: string) => {
  const h: P2[] = [[0, -9], [12, -17], [27, -18], [40, -13], [36, 4], [24, 13], [11, 11], [4, 4]], pts = [...h.map(([a, b]) => [cx + a * u, y + b * u] as P2), ...[...h].reverse().map(([a, b]) => [cx - a * u, y + b * u] as P2)];
  p.poly(pts, col, 2.6 * u); for (const s of [-1, 1]) p.ell(cx + s * 13 * u, y, 10.5 * u, 9 * u, "#fff6ea", 2 * u); p.ell(cx, y - 9 * u, 3.4 * u, 3.4 * u, "#f3d27a", 1.6 * u);
};
/** postage stamp: perforated edge and a plain profile, no lettering */
export const stampAt = (p: Pen, c: P2, u: number, deg: number) => {
  const R = (pts: P2[]) => rotPts(pts, rad(deg), c[0], c[1]), w = 8.5 * u, h = 10.5 * u;
  p.poly(R([[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h]]), "#fbf8f1", 1.8 * u);
  p.poly(R([[c[0] - w + 2 * u, c[1] - h + 2 * u], [c[0] + w - 2 * u, c[1] - h + 2 * u], [c[0] + w - 2 * u, c[1] + h - 2 * u], [c[0] - w + 2 * u, c[1] + h - 2 * u]]), "#c8323a", 0);
  p.ell(c[0], c[1] - 1.6 * u, 3 * u, 3.6 * u, "#f6cfc4", 0); p.ell(c[0], c[1] + 5.4 * u, 4.6 * u, 3 * u, "#f6cfc4", 0);
};
/** parcel string round the body with a bow and a stamped label */
const parcelOn = (p: Pen, cx: number, y0: number, y1: number, hw: number, u: number) => {
  const ym = y0 + (y1 - y0) * 0.6, S = "#e6c78a", b = (q: P2[]) => p.band(q, S, 3 * u, 1.3 * u);
  b([[cx - hw, ym], [cx, ym + 3 * u], [cx + hw, ym]]); b([[cx, y0], [cx + 1.5 * u, ym], [cx, y1]]);
  for (const s of [-1, 1]) p.ell(cx + s * 7 * u, ym - 3 * u, 6.5 * u, 4 * u, null, 5 * u, 0, 360, s * 24); for (const s of [-1, 1]) p.arc(cx + s * 7 * u, ym - 3 * u, 6.5 * u, 4 * u, 0, 360, 2.4 * u, S);
  const L: P2[] = [[cx + 5 * u, ym + 7 * u], [cx + 11 * u, ym + 3 * u], [cx + 34 * u, ym + 8 * u], [cx + 30 * u, ym + 27 * u], [cx + 3 * u, ym + 21 * u]];
  p.poly(L, "#f0d9a6", 2.4 * u); for (const k of [0, 5]) p.stroke([[cx + 9 * u, ym + (12 + k) * u], [cx + 18 * u, ym + (14 + k) * u]], 1.3 * u, "#8a7a68"); stampAt(p, [cx + 25.5 * u, ym + 16 * u], u * 0.62, 12);
};
/** a prop in a hand at (x, y); u = 1 % of the head width */
const drawHold = (p: Pen, h: Hold, x: number, y: number, u: number) => {
  const [kind, deg, amt] = h, R = (pts: P2[]) => rotPts(pts, rad(deg), x, y);
  if (kind === "beater") { // woven cane carpet beater
    p.band(R([[x, y + 16 * u], [x, y - 46 * u]]), "#c98a4a", 5.5 * u, 1.8 * u, "round"); for (const [dx, dy] of [[-13, -62], [13, -62], [0, -80], [0, -58]] as const) { const c = R([[x + dx * u, y + dy * u]])[0]; p.arc(c[0], c[1], 14 * u, 14 * u, 0, 360, 8.5 * u); p.arc(c[0], c[1], 14 * u, 14 * u, 0, 360, 4.8 * u, "#d99a52"); }
  } else if (kind === "news") { p.poly(R([[x - 24 * u, y - 50 * u], [x + 24 * u, y - 50 * u], [x + 24 * u, y + 8 * u], [x - 24 * u, y + 8 * u]]), "#fbf6ea", 2.6 * u); p.poly(R([[x - 18 * u, y - 43 * u], [x + 18 * u, y - 43 * u], [x + 18 * u, y - 20 * u], [x - 18 * u, y - 20 * u]]), "#cfd6de", 1.6 * u); const c = R([[x, y - 31.5 * u]])[0]; p.ell(c[0], c[1], 8.5 * u, 8.5 * u, "#f0bd3e", 1.8 * u); for (let i = 0; i < 4; i++) p.stroke(R([[x - 17 * u, y - (14 - i * 5) * u], [x + 17 * u, y - (14 - i * 5) * u]]), 1.5 * u, "#8d8790");
  } else if (kind === "ticket") { p.poly(R([[x - 13 * u, y - 30 * u], [x + 13 * u, y - 30 * u], [x + 13 * u, y + 2 * u], [x - 13 * u, y + 2 * u]]), "#f7cf62", 2.4 * u); p.stroke(R([[x - 9 * u, y - 7 * u], [x + 9 * u, y - 7 * u]]), 1.6 * u); const c = R([[x, y - 18 * u]])[0]; p.ell(c[0], c[1], 5.5 * u, 5.5 * u, "#d0393f", 1.6 * u);
  } else if (kind === "wand") { p.band(R([[x, y + 14 * u], [x, y - 62 * u]]), "#2e2a36", 4.4 * u, 1.4 * u, "round"); p.band(R([[x, y - 52 * u], [x, y - 62 * u]]), "#fbf8f1", 4.4 * u, 1.4 * u, "round");
  } else if (kind === "pick") { // fine steel hook with a turned handle, along +x
    p.band(R([[x - 14 * u, y], [x + 12 * u, y]]), "#c23b45", 9 * u, 2 * u, "round"); p.stroke(R([[x + 12 * u, y], [x + 62 * u, y], [x + 64 * u, y - 13 * u]]), 6 * u); p.stroke(R([[x + 14 * u, y], [x + 61 * u, y], [x + 63 * u, y - 11 * u]]), 2.6 * u, "#dfe7ee");
  } else if (kind === "watch") { const c = R([[x, y - 20 * u]])[0]; p.stroke(R([[x, y + 4 * u], [x, y - 4 * u]]), 5 * u, "#e8b83a"); p.ell(c[0], c[1], 19 * u, 19 * u, "#f0bd3e", 2.8 * u); p.ell(c[0], c[1], 14 * u, 14 * u, "#fbf8f1", 1.8 * u); p.stroke([c, [c[0] + 9 * u * Math.cos(amt), c[1] + 9 * u * Math.sin(amt)]], 2.4 * u); p.stroke([c, [c[0], c[1] - 7 * u]], 2.4 * u);
  } else if (kind === "crowbar") { p.stroke(R([[x, y + 40 * u], [x, y - 52 * u], [x + 12 * u, y - 64 * u], [x + 24 * u, y - 56 * u]]), 11 * u); p.stroke(R([[x, y + 39 * u], [x, y - 52 * u], [x + 12 * u, y - 63 * u], [x + 23 * u, y - 56 * u]]), 6 * u, "#7d8a99");
  } else if (kind === "spy") { // brass spyglass along +x, eyepiece at the hand
    p.poly(R([[x - 26 * u, y - 6 * u], [x + 8 * u, y - 7 * u], [x + 8 * u, y + 7 * u], [x - 26 * u, y + 6 * u]]), "#e0a93c", 2.4 * u); p.poly(R([[x + 8 * u, y - 9 * u], [x + 42 * u, y - 10 * u], [x + 42 * u, y + 10 * u], [x + 8 * u, y + 9 * u]]), "#8a4a34", 2.4 * u); p.poly(R([[x + 42 * u, y - 13 * u], [x + 54 * u, y - 14 * u], [x + 54 * u, y + 14 * u], [x + 42 * u, y + 13 * u]]), "#e0a93c", 2.4 * u);
  } else if (kind === "quill") { p.poly(R([[x - 1 * u, y + 14 * u], [x + 3 * u, y - 4 * u], [x + 16 * u, y - 30 * u], [x + 15 * u, y - 58 * u], [x - 2 * u, y - 34 * u], [x - 3 * u, y - 4 * u]]), "#fbf8f1", 2.2 * u); p.stroke(R([[x, y + 12 * u], [x + 3 * u, y - 14 * u], [x + 13 * u, y - 50 * u]]), 1.6 * u);
  } else if (kind === "bond") { p.poly(R([[x - 20 * u, y - 46 * u], [x + 20 * u, y - 46 * u], [x + 20 * u, y + 4 * u], [x - 20 * u, y + 4 * u]]), "#fbf3df", 2.6 * u); p.poly(R([[x - 15 * u, y - 41 * u], [x + 15 * u, y - 41 * u], [x + 15 * u, y - 1 * u], [x - 15 * u, y - 1 * u]]), null, 1.4 * u); for (let i = 0; i < 3; i++) p.stroke(R([[x - 10 * u, y - (34 - i * 7) * u], [x + 10 * u, y - (34 - i * 7) * u]]), 1.5 * u, "#9a8f86"); const c = R([[x + 7 * u, y - 9 * u]])[0]; p.ell(c[0], c[1], 6 * u, 6 * u, "#d0393f", 1.6 * u);
  } else if (kind === "bag") { p.poly(R([[x - 8 * u, y - 5 * u], [x + 8 * u, y - 5 * u], [x + 25 * u, y + 20 * u], [x + 22 * u, y + 42 * u], [x - 22 * u, y + 42 * u], [x - 25 * u, y + 20 * u]]), "#d8b27a", 2.8 * u); p.band(R([[x - 9 * u, y - 2 * u], [x + 9 * u, y - 2 * u]]), "#c23b45", 4 * u, 1.3 * u); const c = R([[x, y + 23 * u]])[0]; p.ell(c[0], c[1], 9 * u, 9 * u, "#f0bd3e", 2 * u); p.arc(c[0], c[1], 5 * u, 5 * u, 180, 280, 1.5 * u, "#fff0b8");
  } else if (kind === "onecoin") { const c = R([[x, y - 12 * u]])[0]; p.ell(c[0], c[1], 11 * u, 11 * u, "#f0bd3e", 2.4 * u); p.ell(c[0], c[1], 7 * u, 7 * u, null, 1.4 * u); p.arc(c[0], c[1], 7 * u, 7 * u, 190, 270, 2 * u, "#fff0b8");
  } else if (kind === "cards") { for (let i = 0; i < 4; i++) { const a = rad(deg - 30 + i * 20), Q = (q: P2[]) => rotPts(q, a, x, y + 4 * u); p.poly(Q([[x - 11 * u, y - 38 * u], [x + 11 * u, y - 38 * u], [x + 11 * u, y - 4 * u], [x - 11 * u, y - 4 * u]]), "#d2414a", 2.2 * u); p.poly(Q([[x - 7 * u, y - 34 * u], [x + 7 * u, y - 34 * u], [x + 7 * u, y - 8 * u], [x - 7 * u, y - 8 * u]]), null, 1.2 * u); const c = Q([[x, y - 21 * u]])[0]; p.ell(c[0], c[1], 3.4 * u, 3.4 * u, "#fbf3df", 0); }
  } else if (kind === "pike") { p.band(R([[x, y + 100 * u], [x, y - 120 * u]]), "#a8642e", 5 * u, 1.6 * u, "round"); p.poly(R([[x - 7 * u, y - 116 * u], [x + 7 * u, y - 116 * u], [x + 9 * u, y - 134 * u], [x, y - 160 * u], [x - 9 * u, y - 134 * u]]), "#c8d2da", 2.4 * u); p.poly(R([[x - 3 * u, y - 112 * u], [x + 13 * u, y - 100 * u], [x + 10 * u, y - 84 * u], [x - 3 * u, y - 92 * u]]), "#d0393f", 2 * u);
  } else if (kind === "saw") { p.poly(R([[x + 8 * u, y - 7 * u], [x + 74 * u, y - 3 * u], [x + 74 * u, y + 4 * u], [x + 8 * u, y + 13 * u]]), "#c8d2da", 2.2 * u); for (let i = 0; i < 9; i++) p.stroke(R([[x + (12 + i * 7) * u, y + (12.5 - i) * u], [x + (15 + i * 7) * u, y + (16 - i) * u]]), 2 * u); p.poly(R([[x - 9 * u, y - 10 * u], [x + 11 * u, y - 9 * u], [x + 11 * u, y + 13 * u], [x - 9 * u, y + 11 * u]]), "#a8642e", 2.4 * u);
  } else if (kind === "ladle") { // long spoon; amt = glow of the lead in it
    p.band(R([[x - 6 * u, y - 6 * u], [x + 46 * u, y + 2 * u]]), "#6f7680", 4 * u, 1.5 * u, "round"); p.poly(R(ellPts(x + 60 * u, y + 5 * u, 17 * u, 15 * u, 0, 180)), "#6f7680", 2.4 * u); p.ell(R([[x + 60 * u, y + 5 * u]])[0][0], R([[x + 60 * u, y + 5 * u]])[0][1], 17 * u, 5 * u, amt > 0.5 ? "#ffb03a" : "#aab2bb", 2.2 * u, 0, 360, deg);
  } else if (kind === "sieve") { // copper pan full of holes
    p.band(R([[x - 4 * u, y], [x + 24 * u, y]]), "#8a5a34", 5 * u, 1.6 * u, "round"); p.poly(R([[x + 22 * u, y - 8 * u], [x + 92 * u, y - 8 * u], [x + 84 * u, y + 12 * u], [x + 30 * u, y + 12 * u]]), "#d98046", 2.6 * u); const c = R([[x + 57 * u, y - 8 * u]])[0]; p.ell(c[0], c[1], 35 * u, 8 * u, amt > 0.5 ? "#ffb03a" : "#b8622f", 2.4 * u, 0, 360, deg); if (amt <= 0.5) for (let i = -2; i <= 2; i++) { const d = R([[x + (57 + i * 11) * u, y - 8 * u]])[0]; p.dot(d[0], d[1], 2 * u); } for (let i = 0; i < 5; i++) { const d = R([[x + (37 + i * 10) * u, y + 6 * u]])[0]; p.dot(d[0], d[1], 2 * u); }
  } else if (kind === "pot") { // iron pot of molten lead, handle in the hand; amt = how far it pours
    p.stroke(R([[x - 20 * u, y + 24 * u], [x - 14 * u, y + 4 * u], [x, y], [x + 14 * u, y + 4 * u], [x + 20 * u, y + 24 * u]]), 3.4 * u); p.poly(R([...ellPts(x, y + 40 * u, 27 * u, 25 * u, -20, 200)]), "#4a4c5c", 2.8 * u); const c = R([[x, y + 30 * u]])[0]; p.ell(c[0], c[1], 27 * u, 8.5 * u, "#5d6070", 2.6 * u, 0, 360, deg); p.ell(c[0], c[1], 20 * u, 5.4 * u, "#ffb03a", 1.6 * u, 0, 360, deg); p.ell(c[0], c[1], 11 * u, 2.6 * u, "#fff0a8", 0, 0, 360, deg); if (amt > 1.5) { const l = R([[x + 25 * u, y + 28 * u]])[0]; p.band([l, [l[0] + 3 * u, l[1] + 14 * u], [l[0] + 3 * u, l[1] + 74 * u]], "#ffb03a", 6 * u, 1.6 * u, "round"); }
  } else if (kind === "shovel") { p.band(R([[x, y - 44 * u], [x, y + 40 * u]]), "#c98a4a", 4.6 * u, 1.5 * u, "round"); p.poly(R([[x - 13 * u, y + 38 * u], [x + 13 * u, y + 38 * u], [x + 12 * u, y + 62 * u], [x, y + 72 * u], [x - 12 * u, y + 62 * u]]), "#8b95a2", 2.6 * u); p.band(R([[x - 9 * u, y - 45 * u], [x + 9 * u, y - 45 * u]]), "#a8642e", 4.6 * u, 1.5 * u, "round");
  } else if (kind === "umbrella") { p.band(R([[x, y + 14 * u], [x, y - 82 * u]]), "#8a5a34", 3.6 * u, 1.4 * u, "round"); const top = ellPts(x, y - 66 * u, 78 * u, 52 * u, 180, 360, 6); const lo: P2[] = []; for (let i = 0; i <= 24; i++) { const k = i / 24; lo.push([x + (78 - 156 * k) * u, y - 66 * u - 9 * u * Math.abs(Math.sin(k * Math.PI * 4))]); } p.poly(R([...top, ...lo]), "#c23b56", 2.8 * u); for (const k of [-0.5, 0, 0.5]) p.stroke(R([[x + k * 78 * u, y - 68 * u], [x + k * 44 * u, y - (108 - 12 * Math.abs(k)) * u], [x, y - 118 * u]]), 2 * u);
  } else if (kind === "gun") { p.poly(R([[x - 34 * u, y - 2 * u], [x + 8 * u, y - 7 * u], [x + 30 * u, y - 6 * u], [x + 30 * u, y + 1 * u], [x + 4 * u, y + 4 * u], [x - 32 * u, y + 15 * u]]), "#9a5a30", 2.4 * u); p.band(R([[x + 14 * u, y - 7 * u], [x + 128 * u, y - 7 * u]]), "#8d98a6", 5 * u, 1.6 * u); p.poly(R([[x + 126 * u, y - 12 * u], [x + 138 * u, y - 15 * u], [x + 138 * u, y + 1 * u], [x + 126 * u, y - 2 * u]]), "#d9a63a", 2 * u);
  } else if (kind === "shot") { for (const [dx, dy] of [[-22, -4], [-8, -5], [7, -5], [21, -4], [-15, -14], [0, -16], [14, -14], [-7, -25], [7, -25], [0, -34]] as const) { p.ell(x + dx * u, y + dy * u, 8.6 * u, 8.6 * u, "#cfd8e4", 2.2 * u); p.ell(x + (dx - 2.6) * u, y + (dy - 2.8) * u, 2.6 * u, 2.2 * u, "#ffffff", 0); }
  } else if (kind === "cup") { p.poly(R([[x - 11 * u, y - 16 * u], [x + 11 * u, y - 16 * u], [x + 7 * u, y], [x - 7 * u, y]]), "#fbf3e2", 2.4 * u); p.band(R([[x - 10 * u, y - 11 * u], [x + 10 * u, y - 11 * u]]), "#4f8fc4", 3 * u, 0); p.ell(x, y + 1 * u, 14 * u, 3.4 * u, "#fbf3e2", 2 * u);
  } else if (kind === "ice") { // hand frozen into a block
    const s = 17 * u, k = R([[x - s, y - s], [x + s * 0.9, y - s * 1.1], [x + s * 1.1, y + s * 0.8], [x - s * 0.8, y + s * 1.1]]); p.poly(k, "rgba(176,224,248,0.86)", 2.8 * u); p.stroke(R([[x - s * 0.6, y - s * 0.1], [x - s * 0.1, y - s * 0.65]]), 2.6 * u, "#ffffff"); p.stroke(R([[x + s * 0.1, y + s * 0.5], [x + s * 0.55, y]]), 2 * u, "#ffffff"); for (const j of [-0.5, 0.2]) p.poly(R([[x + (j - 0.2) * s, y + s * 0.95], [x + (j + 0.25) * s, y + s * 0.92], [x + j * s, y + s * 1.7]]), "#d6f0fb", 1.8 * u);
  } else if (kind === "weed") { // strip of seaweed, the sailor's forecast
    const L: P2[] = [], Q: P2[] = []; for (let i = 0; i <= 14; i++) { const k = i / 14, yy = y - 8 * u + k * 74 * u, xx = x + Math.sin(k * 7 + amt * 3) * 6 * u * (0.3 + k), w = (6 + (i % 2 ? 6 : 0)) * (1 - 0.55 * k) * u; L.push([xx - w, yy]); Q.push([xx + w, yy]); } p.poly(R([...L, ...Q.reverse()]), "#4f8a4a", 2.4 * u); for (const k of [14, 34, 52]) p.ell(R([[x + 2 * u, y + k * u]])[0][0], R([[x + 2 * u, y + k * u]])[0][1], 3.4 * u, 3 * u, "#8fbf5a", 1.4 * u);
  } else if (kind === "purse") { p.poly(R([[x - 6 * u, y - 4 * u], [x + 6 * u, y - 4 * u], [x + 17 * u, y + 14 * u], [x + 13 * u, y + 29 * u], [x - 13 * u, y + 29 * u], [x - 17 * u, y + 14 * u]]), "#a8693c", 2.6 * u); p.band(R([[x - 7 * u, y - 1 * u], [x + 7 * u, y - 1 * u]]), "#e8c45a", 3.5 * u, 1.2 * u); const c = R([[x, y + 15 * u]])[0]; p.ell(c[0], c[1], 6.5 * u, 6.5 * u, "#f0c95a", 1.8 * u);
  } else if (kind === "mallet") { p.band(R([[x, y + 12 * u], [x, y - 40 * u]]), "#c98a4a", 5 * u, 1.5 * u, "round"); p.poly(R([[x - 17 * u, y - 56 * u], [x + 17 * u, y - 56 * u], [x + 17 * u, y - 36 * u], [x - 17 * u, y - 36 * u]]), "#8a5a34", 2.6 * u);
  } else if (kind === "apple") { p.ell(x, y - 11 * u, 12 * u, 11 * u, "#d9483b", 2.4 * u); p.stroke(R([[x, y - 20 * u], [x + 3 * u, y - 28 * u]]), 2.4 * u);
  } else if (kind === "violin" || kind === "broken") { const [a, b] = R([[x, y + 34 * u], [x, y - 52 * u]]); violinAt(p, a, b, u, kind === "broken");
  } else if (kind === "bow") { const [a, b] = R([[x, y + 5 * u], [x, y - 78 * u]]); bowAt(p, a, b, u);
  } else if (kind === "driver") { p.band(R([[x, y - 4 * u], [x, y - 30 * u]]), "#aab2bb", 3 * u, 1.3 * u); p.band(R([[x, y + 9 * u], [x, y - 6 * u]]), "#c23b35", 7 * u, 1.6 * u, "round");
  } else if (kind === "fan") { const n = 7, pts: P2[] = [[x, y]]; for (let i = 0; i <= n; i++) { const an = rad(-150 + (120 * i) / n); pts.push([x + Math.cos(an) * 34 * u, y + Math.sin(an) * 34 * u]); } p.poly(R(pts), "#f4b6c4", 2.6 * u); for (let i = 1; i < n; i++) p.stroke(R([[x, y], pts[i + 1]]), 1.4 * u);
  } else if (kind === "cloth") { p.poly(R([[x - 14 * u, y - 10 * u], [x + 13 * u, y - 13 * u], [x + 16 * u, y + 5 * u], [x + 4 * u, y + 11 * u], [x - 12 * u, y + 7 * u]]), "#fbf8f1", 2.4 * u);
  } else if (kind === "sack") { p.ell(x + 8 * u, y - 34 * u, 9 * u, 13 * u, "#6fb04a", 2.2 * u); p.band(R([[x - 8 * u, y - 24 * u], [x - 14 * u, y - 52 * u]]), "#e3b56a", 7 * u, 1.8 * u, "round"); p.poly(R([[x - 20 * u, y - 30 * u], [x + 20 * u, y - 30 * u], [x + 18 * u, y + 14 * u], [x - 18 * u, y + 14 * u]]), "#d2a469", 2.8 * u);
  } else if (kind === "letter") {
    p.poly(R([[x - 26 * u, y - 34 * u], [x + 26 * u, y - 34 * u], [x + 26 * u, y + 2 * u], [x - 26 * u, y + 2 * u]]), "#fbf3df", 2.6 * u); p.stroke(R([[x - 25 * u, y - 33 * u], [x, y - 14 * u], [x + 25 * u, y - 33 * u]]), 1.8 * u); stampAt(p, R([[x + 17 * u, y - 6 * u]])[0], u * 0.8, 6);
  } else if (kind === "pen") { p.band(R([[x, y + 6 * u], [x, y - 26 * u]]), "#3b5b9a", 3.6 * u, 1.4 * u, "round"); p.poly(R([[x - 2.4 * u, y + 6 * u], [x + 2.4 * u, y + 6 * u], [x, y + 14 * u]]), "#e8c45a", 1.2 * u);
  } else if (kind === "ledger" || kind === "guide") {
    const g2 = kind === "guide", w = (g2 ? 27 : 24) * u, h = (g2 ? 36 : 30) * u;
    p.poly(R([[x - w, y - h], [x + w, y - h], [x + w, y + 5 * u], [x - w, y + 5 * u]]), g2 ? "#c23b35" : "#3f6a4c", 3 * u); p.poly(R([[x - w + 5 * u, y - h + 4 * u], [x + w - 4 * u, y - h + 4 * u], [x + w - 4 * u, y + 1 * u], [x - w + 5 * u, y + 1 * u]]), g2 ? "#d6524a" : "#fbf3df", 1.4 * u);
    if (g2) { p.poly(R([[x - 10 * u, y - h + 12 * u], [x + 12 * u, y - h + 12 * u], [x + 12 * u, y - h + 20 * u], [x - 10 * u, y - h + 20 * u]]), "#f3dfae", 1.2 * u); } else for (let i = 0; i < 4; i++) p.stroke(R([[x - w + 10 * u, y - h + (10 + i * 6) * u], [x + w - 9 * u, y - h + (10 + i * 6) * u]]), 1.1 * u, "#9a8f86");
    if (!g2 && amt > 0) { const s: P2[] = []; for (let i = 0; i <= 20 * amt; i++) s.push([x - 12 * u + i * 1.2 * u, y - 5 * u + 3.6 * u * Math.sin(i * 1.4)]); if (s.length > 1) p.stroke(R(s), 1.9 * u, "#27408b"); }
  } else if (kind === "coin") { for (const [dx, dy] of [[-7, -9], [6, -10], [0, -18]] as const) { p.ell(x + dx * u, y + dy * u, 7.5 * u, 7.5 * u, "#e9b949", 2 * u); p.arc(x + dx * u, y + dy * u, 4 * u, 4 * u, 180, 280, 1.2 * u, "#fff0b8"); }
  } else if (kind === "lead") { p.stroke(R([[x, y], [x + 10 * u, y + 40 * u], [x + amt * 60 * u, y + 95 * u]]), 2.2 * u, "#8f3a2e");
  } else if (kind === "spoon") { // lies along +x at 0 degrees
    p.band(R([[x - 6 * u, y], [x + 34 * u, y]]), "#cfd6de", 3.4 * u, 1.6 * u, "round");
    const c = R([[x + 44 * u, y + 1 * u]])[0];
    p.ell(c[0], c[1], 13 * u, 7.5 * u, "#dfe5ea", 2.2 * u, 0, 360, deg);
    if (amt > 0) p.ell(c[0], c[1] - 1.2 * u, 10 * u * amt, 5 * u * amt, "#f2b51d", 1.4 * u, 0, 360, deg);
  } else if (kind === "cruet") {
    p.poly(R([[x - 9 * u, y - 4 * u], [x - 3 * u, y - 16 * u], [x - 3 * u, y - 25 * u], [x + 3 * u, y - 25 * u], [x + 3 * u, y - 16 * u], [x + 9 * u, y - 4 * u], [x + 10 * u, y + 12 * u], [x - 10 * u, y + 12 * u]]), "#f2b51d", 2.2 * u);
    p.poly(R([[x - 3.6 * u, y - 31 * u], [x + 3.6 * u, y - 31 * u], [x + 3 * u, y - 24 * u], [x - 3 * u, y - 24 * u]]), "#b98552", 1.8 * u);
  } else if (kind === "glass") {
    p.band(R([[x, y], [x, y - 22 * u]]), "#8a5a34", 4.5 * u, 1.6 * u, "round");
    const c = R([[x, y - 40 * u]])[0]; p.ell(c[0], c[1], 19 * u, 19 * u, "#cfeaf6", 3 * u); p.ell(c[0], c[1], 17 * u, 17 * u, null, 3.4 * u); p.arc(c[0], c[1], 11 * u, 11 * u, 200, 260, 2.4 * u, "#ffffff");
  } else if (kind === "ruler") { // upright measuring rod with tick marks only
    p.poly(R([[x - 4 * u, y + 62 * u], [x + 4 * u, y + 62 * u], [x + 4 * u, y - 88 * u], [x - 4 * u, y - 88 * u]]), "#f0c95a", 2 * u);
    for (let i = 0; i < 14; i++) { const s = R([[x - 4 * u, y + (56 - i * 10.4) * u], [x + (i % 2 ? -0.5 : 1.5) * u, y + (56 - i * 10.4) * u]]); p.stroke(s, 1.4 * u); }
  } else p.poly(R([[x - 16 * u, y - 8 * u], [x + 16 * u, y - 8 * u], [x + 9 * u, y + 2 * u], [x - 9 * u, y + 2 * u]]), "#fbf8f1", 2 * u);
};
const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};
export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975 - (o.skates ? 11 * u : 0), back = !!opts.back;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5.8 * u;
  const legCol = o.legs ?? INK, armCol = INK, footCol = o.legs || o.skates ? o.boots : INK; // limbs are plain ink strokes
  const legW = 7.4 * u, footW = 7.4 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol); if (o.skates) wheels(p, f[0] + side * 5 * u, f[1] + 5 * u, u);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const fo = opts.feet?.[side < 0 ? 0 : 1] ?? [0, 0], hx = 300 + side * 15 * u, fx = 300 + side * 22 * u + fo[0], fy = sole - 4 * u - up + fo[1];
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      if (o.legs) p.stroke(curve([hx, hipY], k, [fx, fy]), legW + 2.6 * u, INK);
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol); if (o.skates) wheels(p, fx + side * 5 * u, fy + 5 * u, u);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  // violin under the chin: scroll out to one side, bow across it (mirrored when seen from behind)
  const fs = back ? -1 : 1, C0: P2 = [tcx + fs * 2 * u, chin + 0.0 * HH], N0: P2 = [tcx + fs * 86 * u, chin + 0.13 * HH], bw = opts.fiddle ?? 0;
  const X0 = lerp2(C0, N0, 0.42), D0: P2 = [fs * 0.62, -0.785], B0: P2 = [X0[0] - D0[0] * (44 + 20 * bw) * u, X0[1] - D0[1] * (44 + 20 * bw) * u], B1: P2 = [B0[0] + D0[0] * 86 * u, B0[1] + D0[1] * 86 * u];
  const playArms = () => { const nk = lerp2(C0, N0, 0.8), S1 = sh(fs), S2 = sh(-fs); drawArm({ pts: [S1, [S1[0] + fs * 34 * u, S1[1] + 0.3 * HH], nk], front: true }); drawArm({ pts: [S2, [S2[0] - fs * 15 * u, S2[1] + 0.36 * HH], B0], front: true }); };
  const playing = () => { violinAt(p, C0, N0, u); bowAt(p, B0, B1, u); playArms(); };
  if (opts.fiddle !== undefined) { /* arms are drawn with the violin */ }
  else if (mode === "sit" && !opts.hands) for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    const free = (side: -1 | 1): Arm | null => { const T0 = opts.hands?.[side < 0 ? 0 : 1]; if (!T0) return null; const S = sh(side), L = 0.98 * HH, d = Math.hypot(T0[0] - S[0], T0[1] - S[1]) || 1, bend = Math.sqrt(Math.max(0, L * L - d * d)) / 2; return { pts: [S, [(S[0] + T0[0]) / 2 + side * bend * 0.55, (S[1] + T0[1]) / 2 + bend * 0.8], T0], front: true }; };
    const fL = free(-1), fR = free(1);
    arms.push(fL ?? { pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (fR) arms.push(fR);
    else if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 6.8 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 7.4 * u); };
  // behind the body: rifle, sword, arms
  if (back && opts.fiddle !== undefined) playing();
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  if (o.hat === "longhair") { // the long hair hangs behind the coat
    const Ah0 = A + headTilt, [cx0, cy0] = rotAbout([300, chin], rad(A), [300, hipY]), keep = p.rot;
    p.rot = Ah0 ? [rad(Ah0), 300, chin, cx0 - 300, cy0 - chin] : null; hatBehind(p, o, H, 300, hc, light, thick, ow, false); p.rot = keep;
  }
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * (o.wide ? 1.22 : 0.98), b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    if (o.wide && !back) p.clip(dp, () => { p.poly([[300 - 13 * u, chin + 0.3 * HH], [300 + 13 * u, chin + 0.3 * HH], [300 + 34 * u, sole], [300 - 34 * u, sole]], o.trim ?? "#fbf0dc", 2.6 * u); for (let i = 0; i < 4; i++) { const y = chin + (1.05 + i * 0.27) * HH, w = (19 + i * 4.2) * u; p.arc(300, y - 5 * u, w, 8 * u, 5, 175, 2 * u, mul(o.dress!, [0.9, 0.9, 0.92])); } });
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    if (o.coat && mode !== "fall") { // breeches + coat skirts
      p.poly([[300 - 27 * u, torsoBot - 0.2 * HH], [300 + 27 * u, torsoBot - 0.2 * HH], [300 + 24 * u, torsoBot + 0.34 * HH], [300 + 3 * u, torsoBot + 0.34 * HH], [300, torsoBot + 0.12 * HH], [300 - 3 * u, torsoBot + 0.34 * HH], [300 - 24 * u, torsoBot + 0.34 * HH]], o.pants, 3 * u);
      for (const s of [-1, 1]) { const k: P2[] = [[300 + s * 13 * u, torsoBot - 0.3 * HH], [300 + s * 37 * u, torsoBot - 0.36 * HH], [300 + s * 47 * u, torsoBot + 0.3 * HH], [300 + s * 24 * u, torsoBot + 0.36 * HH]]; p.poly(k, s > 0 ? mul(o.jacket, [0.86, 0.86, 0.9]) : o.jacket, ow * 0.8); }
    }
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      p.stroke(curve([tcx - 0.62 * T.a, chin + 0.1 * HH], [tcx - 0.84 * T.a, chin + 0.5 * HH], [tcx - 0.76 * T.a, torsoBot - 0.2 * HH]), 3.4 * u, mix(o.jacket, WHITE, 0.4));
      if (o.coat && back) p.stroke([[tcx, chin + 0.5 * HH], [tcx, torsoBot + 0.1 * HH]], 2.4 * u);
      if (o.coat && !back) { // open front: waistcoat strip
        p.poly([[tcx - 13 * u, chin - 0.1 * HH], [tcx + 13 * u, chin - 0.1 * HH], [tcx + 17 * u, torsoBot + 0.1 * HH], [tcx - 17 * u, torsoBot + 0.1 * HH]], o.trim ?? "#e9dcc3", 2.2 * u);
      }
      if (o.apron) p.poly([[tcx - 24 * u, chin + 0.28 * HH], [tcx + 24 * u, chin + 0.28 * HH], [tcx + 34 * u, torsoBot + 0.2 * HH], [tcx - 34 * u, torsoBot + 0.2 * HH]], o.apron, 2.4 * u);
    if (o.bag) p.band([[tcx + 0.8 * T.a, chin - 0.05 * HH], [tcx - 0.9 * T.a, torsoBot - 0.12 * HH]], "#8a5a34", 5 * u, 1.5 * u);
    if (o.piping) p.band([[tcx - 1.3 * T.a, torsoBot - 0.2 * HH], [tcx + 1.3 * T.a, torsoBot - 0.2 * HH]], "#2d2320", 6 * u, 1.4 * u);
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < (back ? 0 : 4); i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  if (o.piping) for (const s of [-1, 1]) p.poly([[tcx + s * 2 * u, chin + 0.02 * HH], [tcx + s * 20 * u, chin - 0.02 * HH], [tcx + s * 17 * u, chin + 0.11 * HH], [tcx + s * 3 * u, chin + 0.12 * HH]], o.piping, 2 * u);
  if (o.bag) { p.poly([[tcx - 40 * u, torsoBot - 0.2 * HH], [tcx - 8 * u, torsoBot - 0.17 * HH], [tcx - 10 * u, torsoBot + 0.12 * HH], [tcx - 42 * u, torsoBot + 0.09 * HH]], o.bag, 2.8 * u); p.poly([[tcx - 40 * u, torsoBot - 0.2 * HH], [tcx - 8 * u, torsoBot - 0.17 * HH], [tcx - 24 * u, torsoBot + 0.01 * HH]], mul(o.bag, [0.86, 0.84, 0.84]), 2 * u); }
  if (o.bow) { p.poly([[tcx - 15 * u, chin + 0.03 * HH], [tcx - 15 * u, chin + 0.15 * HH], [tcx, chin + 0.09 * HH]], o.bow, 2.2 * u); p.poly([[tcx + 15 * u, chin + 0.03 * HH], [tcx + 15 * u, chin + 0.15 * HH], [tcx, chin + 0.09 * HH]], o.bow, 2.2 * u); p.ell(tcx, chin + 0.09 * HH, 4 * u, 4.5 * u, o.bow, 2 * u); }
  if (o.parcel) parcelOn(p, tcx, chin + 0.05 * HH, torsoBot - 0.02 * HH, 0.96 * T.a, u);
  if (o.cravat && !back) for (const [dx, dy, w] of [[-7, 0.1, 9], [7, 0.1, 9], [0, 0.17, 10], [0, 0.29, 7.5]] as const) p.ell(tcx + dx * u, chin + dy * HH, w * u, 6.5 * u, "#fbf8f1", 2 * u);
  // in front of the body: hands holding props
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (opts.hold) for (const i of [0, 1]) { const h = opts.hold[i], T0 = opts.hands?.[i]; if (h && T0) { drawHold(p, h, T0[0], T0[1], u); p.dot(T0[0], T0[1], 7.4 * u); } }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  if (o.hat !== "longhair") hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a, 0.45, 1.02, 1.18);
  p.inkRing(hp, ow, thick);
  if (back) { // back of the head: hair, pigtail with a bow
    const c = o.hair ?? "#f4efe8", wigged = o.hat === "wig" || o.hat === "tricorn" || o.hat === "updo", kp = p.rot;
    if (wigged || o.hat === "hair" || o.hat === "lady" || o.hat === "bun") { const hb = hp.map(([x, y]) => [300 + (x - 300) * 1.05, hc + (y - hc) * 1.05] as P2); p.shadedFill(hb, c, mul(c, SH_FELT), light, H.a); p.inkRing(hb, ow, thick); for (const s of [-1, 0, 1]) p.stroke([[300 + s * 20 * u, hc - 26 * u], [300 + s * 15 * u, hc + 28 * u]], 1.8 * u, mul(c, [0.72, 0.7, 0.74])); }
    if (o.hat === "wig") { for (const s of [-1, 1]) for (const dy of [-3, 14]) p.ell(300 + s * 52 * u, hc + dy * u, 11 * u, 8 * u, c, 2.6 * u); p.poly([[300 - 9 * u, chin - 8 * u], [300 + 9 * u, chin - 8 * u], [300 + 11 * u, chin + 26 * u], [300, chin + 42 * u], [300 - 11 * u, chin + 26 * u]], c, 2.8 * u); for (const s of [-1, 1]) p.poly([[300, chin - 6 * u], [300 + s * 20 * u, chin - 15 * u], [300 + s * 20 * u, chin + 4 * u]], "#2f2a3a", 2.2 * u); p.ell(300, chin - 6 * u, 5 * u, 5 * u, "#2f2a3a", 2 * u); }
    if (o.hat === "tricorn" || o.hat === "bonnet" || o.hat === "cap" || o.hat === "lady" || o.hat === "bowler" || o.hat === "tophat") hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
    if (o.mask) { p.band([[300 - 50 * u, hc], [300 + 50 * u, hc]], o.mask, 4 * u, 1.4 * u); } p.rot = kp; p.rot = null; return;
  }
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  if (o.hurt) { p.clip(hp, () => p.band([[300 - 60 * u, hc - 34 * u], [300 + 60 * u, hc - 22 * u]], "#fbf8f1", 15 * u, 1.8 * u)); p.inkRing(hp, ow, thick); for (const a of [35, -35]) p.band(rotPts([[300 + 21 * u, hc + 19 * u], [300 + 37 * u, hc + 19 * u]], rad(a), 300 + 29 * u, hc + 19 * u), "#eab98a", 5 * u, 1.3 * u, "round"); }
  if (o.mask) maskOn(p, 300 + 7 * u * facing, hc, u, o.mask);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "longhair" && o.hat !== "part" && o.hat !== "bald" && o.hat !== "wig" && o.hat !== "updo";
  if (o.beard) { const bp = blobPts(300 + 3 * u * facing, hc + 0.62 * H.b, { ...H, a: 0.74 * H.a, b: 0.66 * H.b, nTop: 2.6, nBot: 2.0, egg: -0.2, asym: 0, rot: 0, seed: 4 }); p.shadedFill(bp, o.beard, mul(o.beard, SH_CLOTH), light, H.a); p.inkRing(bp, ow * 0.8, thick); }
  if (o.stamp) stampAt(p, [300 + 21 * u, hc - 33 * u], u * 1.05, 9);
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  if (o.chops) { p.clip(hp, () => { for (const s of [-1, 1]) p.ell(300 + s * 1.0 * H.a, hc + 0.22 * H.b, 0.27 * H.a, 0.56 * H.b, o.chops!, 2.4 * u, 0, 360, s * 12); }); p.inkRing(hp, ow, thick); }
  if (o.specs) { const fx = 300 + 7 * u * facing, ex = 14 * u; for (const s of [-1, 1]) p.ell(fx + s * ex, hc + 1.5 * u, 12.2 * u, 11.4 * u, null, 2.3 * u); p.arc(fx, hc + 1 * u, 3 * u, 3 * u, 200, 340, 2.3 * u); }
  if (o.frost) { // white dust on the crown, icicles from the chin
    p.clip(hp.map(([x, y]) => [300 + (x - 300) * 1.1, hc + (y - hc) * 1.12] as P2), () => { for (const [dx, dy, r] of [[-24, -40, 9], [-6, -47, 11], [15, -45, 10], [30, -34, 8]] as const) p.ell(300 + dx * u, hc + dy * u, r * u, 0.62 * r * u, "#f4fbff", 0); });
    for (const [dx, l] of [[-15, 9], [-5, 15], [6, 11], [16, 8]] as const) p.poly([[300 + (dx - 4) * u, hc + ((o.beard ? 59 : 46) - Math.abs(dx) * (o.beard ? 0.32 : 0.2)) * u], [300 + (dx + 4) * u, hc + ((o.beard ? 59 : 46) - Math.abs(dx) * (o.beard ? 0.32 : 0.2)) * u], [300 + dx * u, hc + ((o.beard ? 59 : 47) + l) * u]], "#d6f0fb", 1.8 * u);
  }
  if (opts.bite) {
    const mx = 300 + 8 * u * facing, my = hc + 20 * u, l = p.P(mx - 14 * u, my + u), r = p.P(mx + 14 * u, my - u), kp = p.rot; p.rot = null;
    p.band([[l[0] - 7 * u, l[1] + 58 * u], [l[0] - 10 * u, l[1] + 26 * u], [l[0] - 5 * u, l[1] + 6 * u], l, r, [560, 4]], "#ecd08e", 4.4 * u, 1.7 * u, "round"); p.rot = kp;
    for (const j of [-1, 0, 1]) { p.poly([[mx + (j * 7 - 3.4) * u, my - 8 * u], [mx + (j * 7 + 3.4) * u, my - 8 * u], [mx + (j * 7 + 3) * u, my - 0.5 * u], [mx + (j * 7 - 3) * u, my - 0.5 * u]], WHITE, 1.7 * u); p.poly([[mx + (j * 7 - 3) * u, my + 3 * u], [mx + (j * 7 + 3) * u, my + 3 * u], [mx + (j * 7 + 3.2) * u, my + 8.5 * u], [mx + (j * 7 - 3.2) * u, my + 8.5 * u]], WHITE, 1.7 * u); }
  }
  if (opts.fiddle !== undefined) { p.rot = A ? [rad(A), 300, hipY] : null; playing(); }
  p.rot = null;
};
export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units */
  hand?: [number, number];
};
/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};
/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;
/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5.8 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = o.legs ?? INK, farCol = o.legs ? shade(o.legs, 0.8) : INK, footCol = o.legs ? o.boots : INK;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 7.4 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = INK, farArm = INK;
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 6.8 * u, farArm); p.dot(far[2][0], far[2][1], 7.4 * u); }
  if (o.coat) { p.poly([[tcx - 24 * u, hipY - 0.3 * HH], [tcx + 26 * u, hipY - 0.3 * HH], [tcx + 24 * u, hipY + 0.34 * HH], [tcx - 14 * u, hipY + 0.34 * HH]], o.pants, 3 * u); p.poly([[tcx - 28 * u, hipY - 0.4 * HH], [tcx + 15 * u, hipY - 0.36 * HH], [tcx + 8 * u, hipY + 0.42 * HH], [tcx - 44 * u, hipY + 0.4 * HH]], o.jacket, ow * 0.8); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.bag) p.band([[tcx - 0.8 * T.a, chin - 0.05 * HH], [tcx + 0.9 * T.a, torsoBot - 0.12 * HH]], "#8a5a34", 5 * u, 1.5 * u);
    if (o.piping) p.band([[tcx - 1.3 * T.a, torsoBot - 0.2 * HH], [tcx + 1.3 * T.a, torsoBot - 0.2 * HH]], "#2d2320", 6 * u, 1.4 * u);
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (o.bag) p.poly([[tcx - 24 * u, torsoBot - 0.24 * HH], [tcx + 10 * u, torsoBot - 0.24 * HH], [tcx + 9 * u, torsoBot + 0.08 * HH], [tcx - 23 * u, torsoBot + 0.08 * HH]], o.bag, 2.8 * u);
  if (o.parcel) parcelOn(p, tcx, chin + 0.04 * HH, torsoBot - 0.02 * HH, 0.97 * T.a, u * 0.9);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 6.8 * u, armCol); p.dot(near[2][0], near[2][1], 7.4 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a, 0.45, 1.02, 1.18);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "longhair" && o.hat !== "part" && o.hat !== "bald" && o.hat !== "wig" && o.hat !== "updo";
  if (o.beard) { const bp = blobPts(hx + 12 * u, hc + 0.62 * H.b, { ...H, a: 0.62 * H.a, b: 0.62 * H.b, nTop: 2.6, nBot: 2.0, egg: -0.2, asym: 0, rot: 0, seed: 4 }); p.shadedFill(bp, o.beard, mul(o.beard, SH_CLOTH), light, H.a); p.inkRing(bp, ow * 0.8, thick); }
  if (o.stamp) stampAt(p, [hx + 6 * u, hc - 32 * u], u * 0.95, 8);
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};
/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them.
  // Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};
// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};
/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};
/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};
/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};
/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};
/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};
/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};
/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};
/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};
/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
/** ringing strokes round a bell on a 400 x 400 canvas; t 0..1 */
export const fxDing = (p: Pen, t: number) => { for (const s of [-1, 1]) for (const k of [0, 1]) { const r = 96 + k * 38 + 34 * t; p.arc(200, 200, r, r, s > 0 ? -30 : 150, s > 0 ? 30 : 210, 20 * (1 - 0.7 * t), INK); p.arc(200, 200, r, r, s > 0 ? -28 : 152, s > 0 ? 28 : 208, 10 * (1 - 0.5 * t), "#fff3b0"); } };
/** a pigeon facing left on a 360 x 300 canvas, feet at y 280; flap -1 (folded) or 0..1 wing beat */
export const fxPigeon = (p: Pen, a: { flap: number; mood: "calm" | "shock" | "smug"; col: string; light: number; peck?: number }) => {
  const c = a.col, d = mul(c, [0.72, 0.72, 0.8]), th = thickAngle(a.light), hx = 92, hy = 96 + 10 * (a.peck ?? 0);
  if (a.flap >= 0) { const w = 1 - 2 * a.flap; p.poly([[200, 150], [150, 150 - 118 * w], [205, 150 - 136 * w], [262, 150 - 112 * w], [268, 160]], d, 8); }
  else for (const x of [165, 200]) { p.stroke([[x, 222], [x, 274]], 8, "#e0703a"); p.stroke([[x - 16, 277], [x + 6, 277]], 8, "#e0703a"); }
  p.poly([[250, 150], [345, 176], [338, 204], [250, 208]], d, 8);
  const b = ellPts(182, 176, 94, 57, 0, 360, 8); p.shadedFill(b, c, d, a.light, 100); p.inkRing(b, 9, th);
  p.poly([[122, 208], [84, 160], [70, 108], [124, 96], [150, 132], [168, 160]], "#5f9a8c", 0); p.stroke([[122, 212], [84, 160], [68, 112]], 8); p.stroke([[122, 90], [140, 112], [164, 128]], 8);
  const h = ellPts(hx, hy, 40, 37); p.shadedFill(h, c, d, a.light, 42); p.inkRing(h, 9, th); p.poly([[56, hy - 4], [22, hy + 12], [58, hy + 18]], "#f0a83c", 6);
  if (a.mood === "smug") p.arc(82, hy - 4, 11, 8, 200, 340, 6); else { const r = a.mood === "shock" ? 16 : 11; p.ell(82, hy - 6, r, r, WHITE, 5); p.dot(79, hy - 5, a.mood === "shock" ? 4 : 5.5); }
  if (a.flap >= 0) { const w = 1 - 2 * a.flap; p.poly([[140, 168], [128, 168 - 122 * w], [186, 168 - 150 * w], [240, 168 - 118 * w], [236, 178]], c, 8); for (const k of [0.35, 0.65]) p.stroke([[150 + 80 * k, 165], [140 + 90 * k, 168 - 100 * w]], 4, d); }
  else { p.poly([[140, 156], [210, 140], [306, 186], [230, 206], [160, 196]], d, 7); p.stroke([[190, 176], [262, 184]], 5); p.stroke([[178, 190], [236, 196]], 5); }
};
/** a puff of coal gas on a 300 x 300 canvas */
export const fxGas = (p: Pen, seed: number) => { const b = [0, 1, 2, 3, 4].map((i) => [150 + 62 * Math.cos(i * 1.257 + seed), 150 + 50 * Math.sin(i * 1.257 + seed), 52 + 18 * rnd(seed + i, 2)] as const); for (const [x, y, r] of b) p.ell(x, y, r + 9, r + 9, INK, 0); for (const [x, y, r] of b) p.ell(x, y, r, r, "#cfe08a", 0); p.ell(150, 150, 60, 50, "#cfe08a", 0); for (const [x, y, r] of b.slice(2)) p.ell(x - r * 0.15, y - r * 0.2, r * 0.6, r * 0.55, "#eef6c0", 0); };
/** little star of a clink on a 300 x 300 canvas, t 0..1 */
export const fxClink = (p: Pen, t: number) => { for (let i = 0; i < 8; i++) { const a = rad(i * 45 + 12), r0 = 40 + 60 * t, r1 = r0 + 60 * (1 - t) + 6; p.stroke([[150 + r0 * Math.cos(a), 150 + r0 * Math.sin(a)], [150 + r1 * Math.cos(a), 150 + r1 * Math.sin(a)]], 20 * (1 - 0.6 * t)); p.stroke([[150 + r0 * Math.cos(a), 150 + r0 * Math.sin(a)], [150 + r1 * Math.cos(a), 150 + r1 * Math.sin(a)]], 9 * (1 - 0.5 * t), "#ffffff"); } };
/** column of steam on a 300 x 300 canvas; t 0..1 */
export const fxSteam = (p: Pen, t: number) => { for (let i = 0; i < 5; i++) { const x = 150 + 46 * Math.sin(i * 2.3 + 1), y = 210 - 110 * t - 26 * (i % 3), r = (30 + 12 * (i % 2)) * (0.6 + 0.7 * t); p.ell(x, y, r, r * 0.9, `rgba(250,252,255,${(0.75 * (1 - t)).toFixed(3)})`, 0); } };
export const fxCoin = (p: Pen, s: number) => { p.ell(50, 50, 44 * Math.max(0.14, Math.abs(s)), 44, "#f0bd3e", 8); if (Math.abs(s) > 0.4) { p.ell(50, 50, 29 * Math.abs(s), 29, null, 4); p.arc(50, 50, 29 * Math.abs(s), 29, 190, 270, 7, "#fff0b8"); } };
export const fxPaper = (p: Pen, s: number) => { const w = 34 * Math.max(0.2, Math.abs(s)); p.poly([[50 - w, 12], [50 + w, 8], [50 + w * 0.9, 90], [50 - w * 0.9, 92]], "#fbf3df", 6); for (let i = 0; i < 4; i++) p.stroke([[50 - w * 0.6, 28 + i * 14], [50 + w * 0.6, 27 + i * 14]], 3, "#9a8f86"); };
export const fxMoth = (p: Pen, w: number) => { for (const s of [-1, 1]) { p.poly([[100, 96], [100 + s * 76 * w, 38], [100 + s * 84 * w, 92], [100 + s * 26 * w, 118]], "#d9c7a4", 7); p.poly([[100, 110], [100 + s * 56 * w, 116], [100 + s * 46 * w, 160], [100 + s * 6, 132]], "#c2ac86", 7); p.dot(100 + s * 54 * w, 74, 8, "#8a6240"); p.stroke([[100, 78], [100 + s * 20, 44]], 5); } p.ell(100, 112, 12, 36, "#8a6240", 6); };
/** cough: little curls to the right; t 0..1 */
export const fxCough = (p: Pen, t: number) => { for (const [dy, d] of [[-46, 0.1], [0, 0], [46, 0.1]] as const) { const k = Math.max(0, t - d), x = 60 + 170 * (1 - (1 - k) ** 2), r = 30 * (1 - 0.6 * t) + 6; p.ell(x, 150 + dy * (0.6 + t), r, r * 0.86, "#ffffff", 7 * (1 - 0.5 * t)); } };
/** a sitting spaniel seen from the front that tilts its head; 400 x 520 canvas, paws at 505 */
export const fxDog = (p: Pen, a: { tilt: number; mood: "calm" | "shock" | "happy"; lid: number; light: number; hat: boolean; wag: number }) => {
  const C = "#fbf3e2", D = "#cbbfc4", B = "#a8603a", th = thickAngle(a.light); p.stroke(curve([270, 440], [330, 430], [338 + 14 * a.wag, 356]), 34); p.stroke(curve([270, 440], [330, 430], [338 + 14 * a.wag, 356]), 20, B);
  const b = ellPts(200, 408, 88, 92); p.shadedFill(b, C, D, a.light, 110); p.inkRing(b, 10, th); p.clip(b, () => p.ell(262, 380, 46, 40, B, 0)); for (const x of [162, 238]) p.ell(x, 490, 32, 18, C, 8); for (const x of [154, 168, 232, 246]) p.stroke([[x, 486], [x, 498]], 4);
  p.rot = [rad(a.tilt), 200, 330]; const h = ellPts(200, 246, 92, 80); p.shadedFill(h, C, D, a.light, 100); p.inkRing(h, 10, th); p.clip(h, () => p.ell(256, 214, 54, 58, B, 0)); p.poly(h, null, 5);
  for (const s of [-1, 1]) { const e = ellPts(200 + s * 98, 262, 30, 68, 0, 360, -s * 14); p.shadedFill(e, B, mul(B, [0.7, 0.68, 0.74]), a.light, 60); p.inkRing(e, 9, th); }
  for (const s of [-1, 1]) { const x = 200 + s * 38; if (a.mood === "shock") { p.ell(x, 226, 20, 20, WHITE, 6); p.dot(x, 226, 7); } else if (a.lid > 0.4) p.stroke([[x - 12, 228], [x + 12, 228]], 7); else if (a.mood === "happy") p.arc(x, 234, 14, 11, 200, 340, 8); else p.ell(x, 228, 9, 13, INK, 0); }
  p.ell(200, 278, 44, 30, "#fffaf0", 7); p.ell(200, 260, 19, 13, INK, 0); p.stroke([[200, 270], [200, 284]], 5); if (a.mood !== "calm") p.ell(200, 300, 13, a.mood === "happy" ? 22 : 13, TONGUE, 6); p.arc(200, 280, 20, 12, 20, 160, 5);
  if (a.hat) { p.poly([[146, 182], [142, 40], [258, 40], [254, 182]], "#2e2a36", 9); p.poly([[146, 176], [145, 146], [255, 146], [254, 176]], "#8c3b4a", 5); p.ell(200, 182, 88, 13, "#1d1b22", 8); } p.rot = null;
};
/** a splash of sauce, 240 x 260 canvas */
export const fxSplat = (p: Pen, t: number) => { const q: P2[] = []; for (let i = 0; i < 60; i++) { const an = (i / 60) * 6.283, r = (62 + 26 * Math.max(0, Math.sin(an * 5 + 0.6)) ** 2 + 16 * Math.max(0, Math.sin(an * 3 + 2)) ** 2) * (0.5 + 0.5 * t); q.push([120 + r * Math.cos(an), 104 + 0.86 * r * Math.sin(an)]); } for (const [x, l] of [[84, 70], [124, 108], [160, 58]] as const) p.line([[x, 120], [x, 128 + l * t]], "#d8362f", 20); p.poly(q, "#d8362f", 9); p.ell(120, 118, 50, 36, "#d8362f", 0); p.arc(112, 96, 44, 34, 200, 262, 9, "#ff9a8a"); };
/** thought cloud round the frame, 1080 x 1920 */
export const fxThink = (p: Pen) => { const g = p.g; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1080, 1920); const C: [number, number, number][] = []; for (let i = 0; i < 22; i++) { const t = (i / 22) * 6.283, c = Math.cos(t), s = Math.sin(t); C.push([540 + 378 * Math.sign(c) * Math.abs(c) ** 0.7, 960 + 790 * Math.sign(s) * Math.abs(s) ** 0.75, 112 + 16 * Math.sin(i * 2.4)]); } const run = (d: number) => { g.beginPath(); for (const [x, y, r] of C) { g.moveTo(x + r + d, y); g.arc(x, y, r + d, 0, 7); } g.fill(); g.beginPath(); g.ellipse(540, 960, 400 + d, 820 + d, 0, 0, 7); g.fill(); g.fillRect(150, 260, 780, 1400); }; g.fillStyle = INK; run(12); g.globalCompositeOperation = "destination-out"; run(0); g.globalCompositeOperation = "source-over"; };
// ---------------- eyes with a mood, weather, lamps, fire ----------------
export type AM = "calm" | "shock" | "smug" | "stern" | "happy" | "wink";
const beastEyes = (p: Pen, X: number, y: number, dx: number, r: number, m: AM, look: number, lid: number, lidCol: string) => {
  for (const s of [-1, 1]) { const x = X + s * dx, shut = m === "wink" && s > 0; if (shut) { p.arc(x, y, r * 0.8, r * 0.5, 20, 160, 9); continue; } if (m === "happy") { p.arc(x, y + r * 0.3, r * 0.8, r * 0.7, 200, 340, 10); continue; }
    const R = m === "shock" ? r * 1.25 : r, l = Math.max(lid, m === "smug" ? 0.45 : m === "stern" ? 0.4 : 0); if (l > 0.8) { p.stroke([[x - r * 0.9, y], [x + r * 0.9, y]], 9); continue; }
    p.ell(x, y, R, R, WHITE, 8); p.dot(x + r * 0.42 * look, y + 2, m === "shock" ? r * 0.3 : r * 0.46); if (l > 0.2) { p.clip(ellPts(x, y, R, R), () => p.poly([[x - 60, y - 60], [x + 60, y - 60], [x + 60, y - R + 2 * R * l], [x - 60, y - R + 2 * R * l]], lidCol, 8)); p.ell(x, y, R, R, null, 8); }
    if (m === "stern") p.stroke([[x - s * r * 0.9, y - r * 0.9], [x + s * r * 0.9, y - r * 1.6]], 11); }
};
/** a streak of wind with a curl at its end, blowing to the right; 520 x 160 */
export const fxWind = (p: Pen, flip: boolean) => { const m = (q: P2[]) => (flip ? q.map(([x, y]) => [520 - x, y] as P2) : q), c: P2[] = [[16, 104]]; for (let i = 1; i <= 16; i++) c.push([16 + i * 22, 104 + 14 * Math.sin(i * 0.45)]); for (let i = 0; i <= 20; i++) { const t = 1.5 - i * 0.29, r = 50 - i * 1.7; c.push([392 + r * Math.cos(t), 66 + r * Math.sin(t)]); } p.stroke(m(c), 22); p.stroke(m(c), 11, "#ffffff"); };
/** drop of any colour, 80 x 100 */
export const fxDroplet = (p: Pen, c: string) => { p.poly([[40, 6], [64, 54], [60, 78], [40, 92], [20, 78], [16, 54]], c, 9); p.ell(32, 62, 6, 11, "#ffffff", 0); };
export const fxHeart = (p: Pen) => { const h: P2[] = []; for (let i = 0; i < 44; i++) { const t = (i / 44) * 6.2832; h.push([100 + 4.9 * 16 * Math.sin(t) ** 3, 92 - 4.9 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } p.poly(h, "#f0506a", 12); p.ell(58, 66, 13, 17, "#ffc2cc", 0); };
/** cobweb in a corner; 300 x 300, corner at the top left */
export const fxWeb = (p: Pen) => { const W = "#ffffff"; for (const a of [0, 22, 45, 68, 90]) p.stroke([[8, 8], [8 + 280 * Math.cos(rad(a)), 8 + 280 * Math.sin(rad(a))]], 6, W); for (const r of [80, 150, 220]) for (let i = 0; i < 4; i++) { const a0 = rad(i * 22.5), a1 = rad((i + 1) * 22.5), m = (a0 + a1) / 2; p.stroke(curve([8 + r * Math.cos(a0), 8 + r * Math.sin(a0)], [8 + r * 0.86 * Math.cos(m), 8 + r * 0.86 * Math.sin(m)], [8 + r * Math.cos(a1), 8 + r * Math.sin(a1)]), 5, W); } p.stroke([[150, 150], [150, 218]], 4, W); p.ell(150, 232, 17, 19, "#3b2a48", 0); for (const s of [-1, 1]) { p.dot(150 + s * 7, 228, 4, "#fff"); for (const k of [0, 1]) p.stroke([[150 + s * 13, 228 + k * 10], [150 + s * 31, 222 + k * 22]], 5, "#3b2a48"); } };
/** a slice of light from behind the curtain; 700 x 700 */
export const fxRays = (p: Pen, t: number) => { for (let i = 0; i < 14; i++) { const a = rad(i * 25.7 + t), b = rad(i * 25.7 + t + 12); p.poly([[350, 350], [350 + 340 * Math.cos(a), 350 + 340 * Math.sin(a)], [350 + 340 * Math.cos(b), 350 + 340 * Math.sin(b)]], i % 2 ? "#ffe9a0" : "#fff6d2", 0); } };
export const fxOrb = (p: Pen, moon: boolean) => { if (!moon) { p.ell(100, 100, 62, 62, "#ffd23f", 11); for (let i = 0; i < 8; i++) p.stroke([[100 + 78 * Math.cos(i * 0.785), 100 + 78 * Math.sin(i * 0.785)], [100 + 92 * Math.cos(i * 0.785), 100 + 92 * Math.sin(i * 0.785)]], 11, "#f5a623"); } else { p.poly([...ellPts(100, 100, 66, 66, 60, 300), ...ellPts(76, 100, 58, 58, 280, 80).slice(0, 0), [104, 60], [92, 100], [104, 140]], "#fff3c4", 11); } };
/** hand lantern; 160 x 240, ring at the top */
export const fxLamp = (p: Pen) => { p.arc(80, 40, 28, 30, 180, 360, 9); p.poly([[44, 74], [80, 40], [116, 74]], "#5a5468", 9); p.poly([[42, 78], [118, 78], [126, 196], [34, 196]], "#fff2a8", 10); p.poly(ellPts(80, 150, 17, 32), "#ff9a2a", 7); for (const x of [62, 98]) p.stroke([[x, 80], [x - (80 - x) * 0.2, 194]], 5); p.band([[34, 202], [126, 202]], "#5a5468", 16, 6); };
/** open umbrella, handle at (200, 390); 400 x 400; hit = turned inside out */
export const fxUmb = (p: Pen, hit: boolean) => { p.stroke([[200, 90], [200, 380]], 15); p.stroke([[200, 90], [200, 380]], 6, "#c98a4a"); const k = hit ? -1 : 1, y = hit ? 110 : 190, top: P2[] = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; top.push([200 - 180 * Math.cos(a), y - k * 130 * Math.sin(a)]); } const lo: P2[] = []; for (let j = 0; j < 4; j++) for (let i = 1; i <= 6; i++) { const u = i / 6; lo.push([380 - 90 * (j + u), y - k * 26 * Math.sin(u * Math.PI)]); } p.poly([...top, ...lo], "#e2403a", 12); for (const x of [110, 200, 290]) p.stroke([[x, y], [200 + (x - 200) * 0.45, y - k * 122]], 7); };
/** slanting rain, soft; 400 x 600 */
export const fxRainSheet = (p: Pen, t: number) => { for (let i = 0; i < 26; i++) { const x = (i * 137) % 400, y = ((i * 211 + t * 600) % 660) - 40; p.stroke([[x + 14, y], [x, y + 58]], 5, "rgba(210,232,255,.8)"); } };
export const fxFlake = (p: Pen) => { p.ell(30, 30, 22, 22, "#ffffff", 5); };
export const fxMoon = (p: Pen) => { p.ell(150, 150, 126, 126, "#fff6d0", 11); p.ell(104, 116, 24, 21, "#ecdca4", 0); p.ell(192, 186, 32, 27, "#ecdca4", 0); p.ell(176, 96, 14, 12, "#ecdca4", 0); };
export const fxStarlet = (p: Pen) => { p.poly([[30, 4], [37, 23], [56, 30], [37, 37], [30, 56], [23, 37], [4, 30], [23, 23]], "#fff6c8", 0); };
/** one flame; t = flicker step, face optional, arms wave; 240 x 340, foot at y 330 */
export type Flame = { t: number; mood: AM | ""; look: number; wave: boolean; pal: number };
export const fxFlame = (p: Pen, a: Flame) => {
  const w = (k: number) => 13 * Math.sin(a.t * 1.05 + k), X = 120, [A, B, C] = a.pal ? ["#ff5f2a", "#ff9a2a", "#ffd84a"] : ["#ff8a2a", "#ffc23a", "#fff2a0"];
  if (a.wave) for (const s of [-1, 1]) { const k: P2 = s > 0 ? [X + 104, 128 + 2 * w(1)] : [X - 88, 268]; p.stroke([[X + s * 66, 226], k], 26); p.stroke([[X + s * 66, 226], k], 12, B); p.ell(k[0], k[1], 14, 14, "#fff", 7); }
  const o: P2[] = [[X, 330], [X - 62, 316], [X - 88, 258], [X - 80, 196], [X - 58 + w(0), 150], [X - 66 + w(1), 84], [X - 34 + w(2), 122], [X - 6 + 1.6 * w(3), 16], [X + 24 + w(4), 108], [X + 52 + w(5), 66], [X + 58 + w(5), 144], [X + 84, 200], [X + 88, 262], [X + 62, 316]];
  p.poly(o, A, 13); p.poly([[X, 318], [X - 50, 300], [X - 62, 250], [X - 40, 196], [X - 22 + w(1), 150], [X + 2 + w(3), 92], [X + 22 + w(2), 160], [X + 48, 206], [X + 62, 254], [X + 48, 302]], B, 0); p.ell(X, 276, 40, 40, C, 0);
  if (a.mood) { beastEyes(p, X + 5 * a.look, 226, 29, 23, a.mood, a.look, 0, B); if (a.mood === "happy" || a.mood === "wink") p.poly(curve([X - 26, 258], [X, 304], [X + 26, 258], 12), "#7c2f45", 8); else p.arc(X, 256, 22, 14, 20, 160, 8); }
};
/** glow for lamps and fires; 300 x 300 */
export const fxWarm = (p: Pen, c = "255,170,70", k = 0.6) => { const gr = p.g.createRadialGradient(150, 150, 8, 150, 150, 148); gr.addColorStop(0, `rgba(${c},${k})`); gr.addColorStop(1, `rgba(${c},0)`); p.g.fillStyle = gr; p.g.fillRect(0, 0, 300, 300); };
export const fxZed = (p: Pen) => { p.stroke([[40, 40], [130, 40], [44, 140], [134, 140]], 40); p.stroke([[40, 40], [130, 40], [44, 140], [134, 140]], 20, "#ffffff"); };
export const fxLeaf = (p: Pen, k: number) => { const c = ["#e88a2e", "#d8503a", "#e8b83a"][k]; p.poly([[50, 6], [88, 40], [74, 80], [50, 94], [26, 80], [12, 40]], c, 7); p.stroke([[50, 16], [50, 116]], 6, "#6a3a24"); };
/** round clouds of speed around a spinning thing; 500 x 500 */
export const fxWhirl = (p: Pen, t: number) => { for (let i = 0; i < 5; i++) { const a = t * 60 + i * 72; p.arc(250, 250, 220 - 16 * (i % 2), 220 - 16 * (i % 2), a, a + 44, 16, "#ffffff"); p.arc(250, 250, 176, 176, a + 30, a + 60, 9, "#ffffff"); } };
/** a sheet of drops flying from somebody hot, 300 x 300 */
export const fxSweat = (p: Pen, t: number) => { for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.44, r = 70 + 70 * ((t + i * 0.37) % 1), x = 150 + r * Math.cos(a), y = 190 + r * Math.sin(a); p.poly([[x, y - 20], [x + 12, y + 5], [x, y + 16], [x - 12, y + 5]], "#9fdcff", 6); } };
/** a small fire on somebody's hat; 200 x 240 */
export const fxFire = (p: Pen, t: number) => { const w = 14 * (t % 2 ? 1 : -1); p.poly([[30, 220], [18, 140], [52, 160], [62 + w, 60], [96, 110], [110 - w, 14], [134, 110], [156 + w, 70], [160, 160], [186, 140], [170, 220]], "#ff8a2a", 11); p.poly([[66, 220], [62, 170], [92, 184], [100 + w * 0.6, 110], [124, 180], [140, 168], [136, 220]], "#ffe05a", 0); };
