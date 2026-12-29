// The Clock That Runs On Pennies: who does what, picture by picture.
import { startFilm } from "../../engine/film";
import { Crew, HANDS } from "../../engine/crew";
import type { Outfit, Pen } from "../../engine/draw";
import { townsfolk } from "../../engine/draw";
import { V3, hash, lerp, ramp, smooth } from "../../engine/path";
import { plan } from "./plan";
import voice from "./words.json";
import { places, stepAt, swing, onPendulum, TRAY } from "./sets";

const KEEPER: Outfit = { jacket: "#1f8a86", pants: "#3d3550", boots: "#2b2230", hat: "bald", moustache: "#a9a5b8", hair: "#a9a5b8", specs: true, apron: "#a8693c" };
const HELPER: Outfit = { jacket: "#e0503c", pants: "#35507e", boots: "#3a2a2e", hat: "part", hair: "#c8602a", build: "stout" };
/** big old copper penny, drawn once */
const penny = (g: Pen) => { g.ell(100, 100, 90, 90, "#c8713a", 11); g.ell(100, 100, 70, 70, "#dd8d52", 5); g.ell(100, 86, 24, 26, "#a9582a", 5); g.poly([[62, 146], [74, 118], [126, 118], [138, 146]], "#a9582a", 5); g.poly([[76, 64], [82, 42], [92, 56], [100, 38], [108, 56], [118, 42], [124, 64]], "#f3bf6a", 5); g.arc(100, 100, 80, 80, 195, 250, 7, "#f7c79a"); };
const jar = (g: Pen, full: number, lid: boolean) => { g.poly([[40, 60], [160, 60], [176, 90], [176, 250], [24, 250], [24, 90]], "#d9eef7", 10); for (let i = 0; i < 34 * full; i++) g.ell(48 + 104 * hash(i, 1), 236 - 124 * (i / 34), 17, 13, i % 3 ? "#c8713a" : "#e59a5c", 5); if (lid) g.poly([[34, 36], [166, 36], [166, 64], [34, 64]], "#c23b45", 9); g.stroke([[42, 104], [42, 226]], 10, "#ffffff"); };

const works = (c: Crew) => {
  const { f, at } = c, W = (x: string) => at(x), coin = (p: V3, w = 0.17, rot = 0) => c.sprite("penny", 200, 200, penny, p, w, { rot, fine: 1.5 });
  const K: V3 = [0.92, 0, 0], sw = swing(f, at), end = f >= W("With#2") - 8;
  // ---- keeper
  const show = f < W("One") || end, reach: [number, number] = [30, 330], pocket: [number, number] = [235, 560];
  const lay = ramp(f, W("lays") - 2, W("pendulum") - 4), back = ramp(f, W("takes") - 2, W("takes") + 8), put = ramp(f, W("money#2") - 4, W("money#2") + 8), out = ramp(f, W("pulls") - 4, W("one#2") + 4);
  let left: [number, number] = [215, 575], right: [number, number] = [430, 330];
  if (f >= W("machine") - 12 && !end) { right = [lerp(385, 420, out), lerp(560, 335, out)]; if (f > W("lays") - 2) { left = [lerp(215, reach[0], lay), lerp(400, reach[1], lay)]; right = [390, 565]; if (f > W("pendulum") + 20) left = [215, 480]; } if (f > W("takes") - 6) { left = [lerp(lerp(215, reach[0], back), pocket[0], put), lerp(lerp(480, reach[1], back), pocket[1], put)]; } }
  if (f >= W("pocket") - 10 && f < W("One")) { left = [235, 540]; right = [400 + 40 * ramp(f, W("pocket") - 6, W("pocket") + 4), 620]; }
  const flip = end ? Math.max(0, Math.min(1, (f - W("spare") + 2) / 17)) : 0;
  c.stand("keeper", KEEPER, K, { hands: [left, right], nod: f > W("swings") - 6 && f < W("penny#2") - 8 ? 6 * sw : end ? 3 : 0, look: f > W("swings") - 6 && f < W("penny#2") - 8 ? sw : undefined,
    face: [[0, "smile"], ["world-20", "smile_closed"], ["machine-14", "neutral"], ["hammer", "squint"], ["keeper#2-14", "neutral"], ["penny", "smile_closed"], ["That-4", "neutral"], ["Too-6", "nervous"], ["takes", "neutral"], ["back.", "grin"], ["pour", "shock"], ["With#2-8", "smile_closed"], ["change", "grin"]] });
  if (show && !(f >= W("pocket") - 8 && !end)) { const h = c.hand(K, right); coin([h[0], h[1] + 0.09 + 1.1 * Math.sin(Math.PI * flip), h[2] + 0.05], 0.19, flip * 12.566); }
  if (f > W("pulls") && f < W("lays") - 2) { const h = c.hand(K, right); coin([h[0], h[1] + 0.09, h[2] + 0.05], 0.19); }
  const pk = f - W("pocket") + 4; if (pk >= 0 && pk < 36) for (let i = 0; i < 13; i++) { const t = pk / 21, a = 0.3 + 2.5 * hash(i, 5), v = 1.5 + 1.5 * hash(i, 6); coin([1.1 + Math.cos(a) * v * t * 0.8, 0.85 + Math.sin(a) * v * 1.35 * t - 2.6 * t * t, 0.25 + 0.4 * hash(i, 7)], 0.13, t * 7 + i); } c.clink("fixing", [1.32, 1.66, 0.3], 0.4); c.clink("penny", [1.32, 1.66, 0.3], 0.45);
  // ---- the penny goes from hand to tray and home again
  const tray = onPendulum(f, at, TRAY - 0.1, 0.12), hand = c.hand(K, left); if (f >= W("lays") - 2 && f < W("takes") + 6) { const k = ramp(f, W("pendulum") - 6, W("pendulum") - 1); coin([lerp(hand[0], tray[0], k), lerp(hand[1] + 0.06, tray[1], k), lerp(hand[2] + 0.05, tray[2], k)], 0.17); } else if (f >= W("takes") && f < W("money#2") + 4) coin([hand[0], hand[1] + 0.05, hand[2] + 0.05], 0.17);
  c.clink("pendulum-1", [tray[0], tray[1], tray[2] + 0.1], 0.5); c.sweat("fast", [1.3, 1.75, 0.1], 0.5);
  // ---- helper
  if (f > W("machine") - 14 && !end) {
    const big = f >= W("bigger") - 2, fell = f > W("hammer#2") + 9, J = f > W("Just#2") - 8, H: V3 = f > W("weight") + 10 ? [-0.95, 0, 0.2] : [-1.5, 0, 0.35], up = ramp(f, W("hammer") - 8, W("hammer")), pour = ramp(f, W("pour") - 5, W("pour") + 2);
    c.stand("helper", HELPER, H, { hands: J ? [[lerp(215, 330, pour), lerp(600, 330, pour)], [lerp(385, 480, pour), lerp(600, 350, pour)]] : big && !fell ? [[150, 420], [235, 470]] : fell ? (f < W("weight") ? HANDS.cheeks : HANDS.down) as [[number, number], [number, number]] : [[205, 570], [lerp(395, 440, up), lerp(570, 340, up)]], hold: !J && !big && f > W("brings") - 4 ? [null, ["mallet", 12, 0]] : undefined,
      face: [[0, "smile"], ["hammer", "grin"], ["bigger", "laugh"], ["hammer#2+8", "shock"], ["swinging", "neutral"], ["swings-6", "relief"], ["Just#2", "smile"], ["never", "grin"], ["pour", "laugh"]], nod: f > W("swings") - 6 && f < W("penny#2") ? 6 * sw : 0, look: f > W("swings") - 6 && f < W("penny#2") ? sw : undefined, hop: J ? 0 : 0.1 * Math.max(0, Math.sin((f - W("hammer")) * 0.7)) * (f > W("hammer") && f < W("hammer") + 14 ? 1 : 0) });
    if (J) { const p: V3 = [lerp(-0.95, -0.36, pour), lerp(0.86, 1.72, pour), 0.42], n = Math.round(10 * (1 - ramp(f, W("pour") + 2, W("whole#2")))) / 10; c.sprite("jar" + n + (pour > 0), 200, 280, (g) => jar(g, n, pour <= 0), p, 0.44, { rot: -1.9 * pour, fine: 1.5 }); for (let i = 0; i < 16; i++) { const t = (f - W("pour") - i * 1.3) / 11; if (t > 0 && t < 1) coin([p[0] + 0.22 + 0.2 * t + 0.1 * hash(i, 3), p[1] - 0.05 - 0.4 * t * t, 0.3 - 0.4 * t], 0.13, t * 5 + i); } }
  }
  c.puff("hammer#2+9", [-3.6, 0.35, 1.0], 1.3); c.puff("piano+5", [1.95, -3.3, 0.1], 1.7); c.notes([1.95, -2.1, 0], f > W("piano") + 5 && f < W("coin") - 6 ? 3 : 0, 0.28);
  for (const p of [[-1.35, 3.35, 0.4], [2.3, 3.0, -0.85]] as V3[]) c.glow(p, 1.5, "255,190,110", 0.4); c.glow([2.9, -1.2, -2.5], 1.4, "255,190,110", 0.4);
};
const city = (c: Crew) => {
  const { f, at } = c, W = (x: string) => at(x); if (f < W("One") - 10) return;
  const storm = f > W("whole#2") - 8 && f < W("And#3") + 12, up = smooth((f - W("sets") - 2) / 8);
  if (f < W("climbs") + 6 || f > W("And#3") + 14) {
    const P: [number, number, number][] = [[0.35, 23.4, 1], [-1.15, 22.6, 1], [1.75, 22.3, 0.95], [-2.5, 21.2, 1.05], [0.6, 20.8, 1], [-0.6, 24.6, 0.62], [3.1, 20.6, 1], [-3.7, 23.0, 1], [2.6, 23.8, 0.6], [-1.8, 19.6, 1], [1.9, 19.0, 1.05]];
    P.forEach(([x, z, s], i) => { const first = i === 0, u = first ? 1 : up, kid = s < 0.7; c.stand("p" + i, first ? { jacket: "#7b3f8c", pants: "#3a3348", boots: "#2b2230", hat: "bowler", moustache: "#4a3020", bow: "#e8b83a" } : kid ? { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" } : townsfolk(i), [x, 0, z], { size: kid ? 0.95 : s, hands: [[lerp(205, 235, u), lerp(570, 455, u)], [395, 565]], hold: u > 0.4 ? [["watch", 0, 0], null] : undefined, nod: u > 0.5 ? 5 : -4, face: [[0, first ? "neutral" : "smile"], ["late.", first ? "nervous" : "neutral"], ["watches", i % 3 ? "shock" : "nervous"], ["And#3", "smile"], ["time", first ? "smile_closed" : "grin"]], blink: first && f >= W("blink") && f < W("blink") + 7 ? [0.5, 1, 1, 1, 1, 0.5, 0][f - W("blink")] : undefined }); });
  }
  // the whole jar was too much: hats, watches and umbrellas fly past the dial
  if (storm) for (let i = 0; i < 9; i++) { const t = ((f - W("whole#2")) * (0.022 + 0.012 * hash(i, 1)) + hash(i, 2)) % 1, a = 5 - 11 * t; if (f - W("whole#2") < 40) c.stand("fly" + i, townsfolk(i + 3), [a, 23.6 + 4.6 * hash(i, 4) + 0.8 * Math.sin(t * 9 + i), 4.6 + 2.6 * hash(i, 5)], { size: 0.85, roll: f * 0.16 * (i % 2 ? 1 : -1) + i, hands: HANDS.up as [[number, number], [number, number]], face: "shock", shadow: false }); }
  c.burst("whole#2+1", [-3.6, 29.5, -1], 5, "#dfe9ff");
};
const stairs = (c: Crew) => {
  const { f, at } = c, high = f > at("hundreds") + 6, n = high ? 56.7 + (f - at("steps") + 6) * 0.05 : 10.6 + (f - at("climbs") + 6) * 0.22, p = stepAt(n), q = stepAt(n + 0.5), d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(d[0], d[1]);
  c.walk("keeper", KEEPER, [p[0], Math.ceil(n) * 0.24 + 0.02, p[2]], [d[0] / l, d[1] / l], n * 0.55, high ? "pained" : "neutral"); if (high) { const t = (f % 14) / 14; c.sweat(at("steps") - 6, [p[0], p[1] + 1.9 + 0.1 * t, p[2] + 0.2], 0.7, 30); }
};
startFilm(plan, voice, { places, cast: (c) => (c.in("works") ? works(c) : c.in("city") ? city(c) : stairs(c)) });
