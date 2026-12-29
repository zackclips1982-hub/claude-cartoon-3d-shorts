// Why A Hotel Got Taller Every Day: who does what, picture by picture.
import { startFilm } from "../../engine/film";
import { Crew, HANDS, P2 } from "../../engine/crew";
import type { Outfit, Pen } from "../../engine/draw";
import { townsfolk } from "../../engine/draw";
import { V3, hash, lerp, ramp } from "../../engine/path";
import { plan } from "./plan";
import voice from "./words.json";
import { places, JACKS, UNDER } from "./sets";
import { ROAD, dayOf, doorUp, onSteps, openHotel, inHotel, turned } from "./rise";

const GUEST: Outfit = { jacket: "#eeb02f", pants: "#4b5a92", boots: "#2b2230", hat: "tophat", moustache: "#6a4326", cravat: true };
const CLERK: Outfit = { jacket: "#a8324a", pants: "#2f2a3c", boots: "#2b2230", hat: "part", hair: "#3b2a2c", moustache: "#3b2a2c", bow: "#fbf6ea", buttons: "#f3c65a" };
const WAITER: Outfit = { jacket: "#3a3550", pants: "#2f2a3c", boots: "#2b2230", hat: "part", hair: "#c8602a", bow: "#e2453c", apron: "#fbf6ea" };
const BOSS: Outfit = { jacket: "#3f78b8", pants: "#4a3a34", boots: "#2b2230", hat: "bowler", moustache: "#c8602a", hair: "#c8602a", build: "stout" };
const MEN: Outfit[] = [["#d8573f", "#3b5b9a"], ["#5fa05a", "#5a4334"], ["#e8973a", "#3d4a63"], ["#8f6cc0", "#54453c"], ["#4aa3b8", "#6b4a35"], ["#d9c49a", "#3d3550"]].map(([jacket, cap], i) => ({ jacket, cap, pants: ["#4a4358", "#5b4a3c", "#3d4a63"][i % 3], boots: "#2b2230", hat: "cap", moustache: i % 3 === 1 ? "#5a3a24" : undefined, hair: ["#5a3a24", "#2f2a3c", "#c8602a"][i % 3], build: i % 4 === 2 ? "stout" : undefined }));
const STUCK: Outfit = { jacket: "#c8543c", pants: "#4a4358", boots: "#2b2230", hat: "bowler", moustache: "#2f2a3c", hair: "#2f2a3c", bow: "#f3c65a" };
const LADY: Outfit = { jacket: "#c8468a", pants: "#c8468a", boots: "#2b2230", dress: "#c8468a", hat: "updo", hair: "#6a3a24" };

const suitcase = (g: Pen) => { g.stroke([[80, 46], [80, 18], [140, 18], [140, 46]], 12); g.poly([[16, 44], [204, 44], [204, 176], [16, 176]], "#a34b3c", 9); g.poly([[52, 44], [70, 44], [70, 176], [52, 176]], "#e9ac34", 5); g.poly([[150, 44], [168, 44], [168, 176], [150, 176]], "#e9ac34", 5); g.poly([[92, 84], [128, 84], [128, 112], [92, 112]], "#f3efe6", 5); };
const duck = (g: Pen) => { g.poly([[30, 96], [10, 70], [52, 84]], "#f7f1e4", 7); g.ell(104, 104, 70, 38, "#fdfaf0", 8); g.ell(162, 52, 32, 30, "#fdfaf0", 8); g.poly([[188, 46], [226, 56], [190, 66]], "#f0962e", 6); g.ell(170, 46, 5, 6, "#1b1420", 0); g.arc(100, 98, 34, 18, 10, 170, 6); };
const tray = (g: Pen) => { g.ell(150, 128, 132, 22, "#c9d2e2", 8); g.poly([[104, 50], [196, 50], [184, 118], [116, 118]], "#fdfaf0", 8); g.ell(150, 50, 46, 11, "#7a4a2c", 7); g.arc(204, 80, 20, 20, -80, 100, 9); };
const cakes = (g: Pen) => { g.ell(150, 262, 132, 20, "#fdfaf0", 8); for (let i = 0; i < 8; i++) g.ell(150 + (i % 2 ? 6 : -5), 240 - i * 25, 94, 19, i % 2 ? "#e7ae62" : "#d99a4e", 7); g.poly([[128, 44], [168, 40], [174, 62], [134, 66]], "#ffe884", 6); };

const street = (c: Crew) => {
  const { f, at } = c, d = dayOf(c.take.a, at), up = doorUp(f, c.take.a, at), W = (w: string) => at(w);
  const muddy = (y0: number) => { c.stand("stuck", STUCK, [-1.75, y0 - 0.42, 5.3], { shadow: false, hands: f % 24 < 12 ? HANDS.shrug as [P2, P2] : [[150, 400], [450, 470]], face: d === "last" ? "stern" : [[0, "stern"], ["nowhere", "pained"]] }); c.sprite("duck", 240, 160, duck, [0.75 + 0.35 * Math.sin(f * 0.03), 0.2 + 0.02 * Math.sin(f * 0.2), 5.5], 0.62, { fine: 1.6 }); };
  if (d === "hook") {
    const ask = f > W("nobody") - 10; c.stand("guest", GUEST, [0.9, 0, 5.2], { hands: ask ? HANDS.shrug as [P2, P2] : f > W("gets") - 2 ? HANDS.cheeks as [P2, P2] : HANDS.down as [P2, P2], hop: 0.16 * [W("gets"), W("taller"), W("every")].reduce((s, w) => s + Math.max(0, Math.sin(((f - w + 1) / 9) * Math.PI)) * (f > w - 1 && f < w + 8 ? 1 : 0), 0), face: [[0, "neutral"], ["gets", "shock"], ["day", "nervous"], ["tell", "squint"]] });
    c.sprite("case", 220, 190, suitcase, [1.75, 0.3, 5.3], 0.66, { fine: 1.5 }); for (const w of ["gets", "taller", "every"]) for (const x of [-4.5, -1.8, 1.9, 4.6]) c.puff(w, [x, 0.35, 0.6], 1.5);
    if (f > W("every")) { const k = ramp(f, W("nobody") - 16, W("will") - 2); c.stand("w1", townsfolk(1), [lerp(-2.6, 0.16, k), 0, 4.5], { face: "whistle", look: -1, hands: HANDS.hips as [P2, P2] }); c.stand("w2", townsfolk(6), [lerp(5, 1.72, k), 0, 4.4], { face: "whistle", look: 1, hands: HANDS.hips as [P2, P2] }); if (k > 0.8) c.notes([0.3, 1.75, 4.7], 2, 0.24); }
  }
  if (d === "monday") { const n = Math.max(0, 3.6 - (f - W("Monday") + 8) * 0.085), p = onSteps(n, up); c.walk("guest", GUEST, [p[0], n > 0.6 ? 0.01 : p[1], p[2] + 0.5], [0, -1], -n * 0.3, "smile_closed"); c.stand("w3", townsfolk(2), [-3.4, 0, 2.2], { face: "smile", hands: HANDS.hips as [P2, P2] }); }
  if (d === "wednesday") { const n = Math.max(0, 3.4 - (f - W("Wednesday") + 8) * 0.135), p = onSteps(n, up); if (n > 0) c.walk("guest", GUEST, [0, p[1], p[2] + 0.1], [0, -1], -n * 0.35, "pained"); else c.stand("guest", GUEST, [0, up, 0.45], { face: "relief_open", lean: 6, nod: 6 * Math.sin(f * 0.5), hands: [[190, 610], [385, 480]] }); c.sweat("he's", [0.3, p[1] + 1.55, p[2] + 0.3], 0.6, 40); c.sweat("puffing", [0.45, up + 1.72, 0.7], 0.6, 30); }
  if (d === "tall") {
    const x = 2.5, z = 1.05, hop = f < W("above") - 4 ? 0.34 * Math.abs(Math.sin((f - W("window")) * 0.2)) * (f > W("window") - 4 ? 1 : 0) : 0, high = f > W("above") - 6;
    c.stand("guest", GUEST, [x, 0, z], { hop, hands: f > W("sure") - 6 ? HANDS.cheeks as [P2, P2] : high ? [[205, 570], [lerp(395, 420, ramp(f, W("above") - 4, W("his#2"))), lerp(570, 130, ramp(f, W("above") - 4, W("his#2")))]] : HANDS.up as [P2, P2], look: high ? 0 : -0.5, face: [[0, "smile"], ["window", "squint"], ["above", "shock"], ["sure", "nervous"], ["shrinking", "shock"]] }); c.sweat("sure", [2.8, 1.9, 1.3], 0.5, 40);
  }
  if (d === "works") {
    muddy(0); if (f < W("flat") - 6) { c.stand("guest", GUEST, [-0.45, 0, 4.7], { hands: f > W("all#2") - 6 ? HANDS.shrug as [P2, P2] : [[205, 570], [450, 330]], face: [[0, "squint"], ["all#2", "neutral"]] }); c.stand("boss", BOSS, [1.05, 0, 4.7], { face: [[0, "neutral"], ["all#2", "grin"], ["Well", "smile"]], hands: f > W("Well") - 4 ? [[150, 440], [410, 610]] : HANDS.hips as [P2, P2], says: ["Well", "flat"] }); }
    if (f > W("building") - 10) for (let i = 0; i < 7; i++) { const x = -10 + i * 3.1, t0 = W("building") + 8 + (x + 22) / 4 * 5.5; if (f > t0) c.stand("m" + (i % 6), MEN[i % 6], [x, ROAD, 5.4 + (i % 3) * 0.9], { hop: 0.12 * Math.abs(Math.sin((f - t0) * 0.4)) * (f - t0 < 16 ? 1 : 0), hands: i % 2 ? [[205, 570], [430, 340]] : HANDS.hips as [P2, P2], hold: i % 2 ? [null, ["mallet", 12, 0]] : undefined, face: i % 3 ? "smile" : "whistle" }); }
    c.stand("door", CLERK, [0, up, 0.42], { face: "neutral" }); for (let i = 0; i < 3; i++) c.splash(W("dirty") + i * 14, [4.1, 0.2, 2.25], 0.8);
  }
  if (d === "hole") {
    c.stand("guest", GUEST, [0, 0.02, 1.15], { hands: f > W("very") ? HANDS.shrug as [P2, P2] : HANDS.down as [P2, P2], look: 0, face: [[0, "nervous"], ["very", "shock"], ["bad", "stern"]] }); for (let i = 0; i < 6; i++) c.stand("t" + i, townsfolk(i), [(i % 2 ? 1 : -1) * (2.25 + 0.75 * Math.floor(i / 2)), ROAD, 1.5 - 0.35 * Math.floor(i / 2)], { face: i % 2 ? "grin" : "laugh", hands: i === 4 ? [[205, 570], [430, 420]] : HANDS.hips as [P2, P2] });
    c.spray("very", [0, 1.95, 1.4], "#8fa06a", 14, 1.8, 0.13, 34); c.spray("bad", [0, 1.8, 1.4], "#8fa06a", 6, 0.8, 0.1, 26);
  }
  if (d === "last") {
    muddy(0); const go = ramp(f, W("steps#3") - 4, W("door#2") + 6), z = lerp(0.5, 3.1, go);
    c.stand("guest", GUEST, [0.1 * go, ROAD, z], { hop: go > 0 && go < 1 ? 0.05 * Math.abs(Math.sin(f * 0.45)) : 0, hands: f > W("brand") - 6 ? [[205, 570], [450, 330]] : [[205, 570], [395, 570]], face: [[0, "neutral"], ["finds#2", "shock"], ["new#2", "grin"]] }); c.sprite("case", 220, 190, suitcase, [-0.5 + 0.1 * go, ROAD + 0.52, z + 0.12], 0.6, { fine: 1.5 });
    c.stand("boss", BOSS, [1.7, ROAD, 2.3], { face: "grin", hands: HANDS.hips as [P2, P2] }); c.stand("clerk", CLERK, [-1.5, ROAD, 1.4], { face: "smile_closed", hands: [[205, 570], [430, 330]] }); [[-4.6, 5.2], [4.4, 5.6], [6.6, 4.0], [-7.2, 4.4], [2.9, 6.9]].forEach(([x, Z], i) => c.stand("t" + i, townsfolk(i === 4 ? 5 : i), [x + (i % 2 ? -1 : 1) * 0.008 * (f - W("last")), ROAD, Z], { face: "smile", hands: i % 2 ? HANDS.up as [P2, P2] : HANDS.down as [P2, P2], hop: 0.05 * Math.abs(Math.sin(f * 0.3 + i)) }));
    c.burst("new#2", [0, 4.6, 1.5], 3.6, "#fff0b8");
  }
};

const lobby = (c: Crew) => {
  const { f, at } = c, W = (w: string) => at(w), last = f > W("inside"), K: V3 = [0.4, 0, -0.5];
  const read = f > W("Perhaps") - 6; c.stand("clerk", CLERK, [2.1, 0.12, -2.15], { nod: last ? 4 : 7, hands: last ? [[205, 520], [430, 330]] : [[225, 510], [375, 510]], hold: last ? undefined : [null, ["news", 0, 0]], look: last ? -0.7 : 0, face: [[0, "stern"], ["Perhaps", "neutral"], ["last", "smile_closed"]], says: ["Perhaps", "He#3"], blink: read ? undefined : 0.5 });
  if (last) { const k = ramp(f, W("packs") - 6, W("bag") - 2); c.stand("guest", GUEST, K, { hands: [[lerp(150, 215, k), lerp(420, 600, k)], [lerp(450, 330, k), lerp(380, 600, k)]], face: [[0, "smile"], ["packs", "squint"], ["bag", "grin"]], nod: 4 * k }); if (k < 1) { const h = c.hand(K, [lerp(450, 330, k), lerp(380, 600, k)]); c.sprite("cakes", 300, 290, cakes, [h[0], h[1] + 0.3, h[2] + 0.06], 0.5, { fine: 1.3 }); } c.sprite("case", 220, 190, suitcase, [K[0] - 0.05, 0.42, K[2] + 0.35], 0.85, { fine: 1.5 }); if (k >= 1) c.sprite("cakes", 300, 290, cakes, [K[0] - 0.05, 0.98, K[2] + 0.28], 0.52, { fine: 1.3, rot: 0.05 * Math.sin(f * 0.6) }); return; }
  if (f < W("skips") - 12) c.stand("guest", GUEST, K, { hands: f > W("adding") - 6 && f < W("man") ? [[150, 440], [450, 440]] : f < W("adding") ? [[205, 570], [lerp(395, 480, ramp(f, W("desk") - 6, W("desk"))), 470]] : HANDS.down as [P2, P2], face: [[0, "nervous"], ["adding", "squint"], ["sir", "neutral"]], says: ["asks", "steps#2"] });
  else { const t = ramp(f, W("skips") - 4, W("breakfast#2") + 10); c.stand("guest", GUEST, [lerp(-0.7, -1.0, t), 0, 1.35], { face: [[0, "stern"], ["breakfast#2", "smile_closed"]], look: 0.8, hands: [[lerp(205, 120, t), lerp(570, 400, t)], [410, 610]], lean: 4 * t }); }
  c.stand("waiter", WAITER, [-3.0, 0, 0.55], { face: [[0, "smile"], ["breakfast#2", "shock"]], hands: [[205, 570], [450, 420]] });
  for (const p of [[-1.2, 3.85, 0.5], [2.4, 3.85, -1.5]] as V3[]) c.glow(p, 1.8, "255,214,140", 0.35);
};

const cellar = (c: Crew) => {
  const { f, at } = c, W = (w: string) => at(w), t = turned(f, at), go = f > W("turn") - 4, n = Math.max(0, 8.4 - (f - W("follows") + 10) * 0.105), z = 2.45 + n * 0.27, y = n > 0 ? 0.2 * Math.ceil(n - 0.4) : 0, G: V3 = [0, Math.max(0, y), z];
  const seen = f > W("finds") - 4; c.stand("guest", GUEST, G, { hop: n > 0 ? 0.04 * Math.abs(Math.sin(f * 0.5)) : 0, back: c.cam.position.z > z, hands: f > W("Nobody#2") - 4 && f < W("Then") ? [[205, 570], [450, 340 + 14 * Math.sin(f * 0.8)]] : seen ? HANDS.shrug as [P2, P2] : [[205, 570], [420, 430]], face: [[0, "squint"], ["finds", "shock"], ["Nobody#2", "nervous"]] });
  JACKS.forEach(([x, Z], i) => { const s = x < 0 ? 1 : -1, near = Z > -3, push = go ? 26 * Math.sin(Math.min(1, t % 1) * Math.PI) : 0; if (Math.abs(x) > 6 && Z > -1) return; c.stand("m" + (i % 6), MEN[i % 6], [x - s * 0.74, -0.02, Z - 0.42], { sit: true, look: near || i % 3 ? (x < 0 ? 0.7 : -0.7) : 0, hands: [[225 + push, 560], [375 + push, 560]], face: go ? (i % 2 ? "pained" : "bite") : i % 3 ? "neutral" : "stern", hop: go ? 0.05 * Math.sin(Math.min(1, t % 1) * Math.PI) : 0 }); });
  c.stand("boss", BOSS, [0, 0, -1.7], { size: 1.02, hands: f > W("blows") - 6 ? [[190, 610], [352, 352]] : HANDS.hips as [P2, P2], face: [[0, "stern"], ["blows", "whistle"], ["turn", "grin"]] }); if (f > W("blows") - 3 && f < W("turn") + 4) { c.sprite("wh", 100, 70, (g) => { g.ell(40, 40, 24, 22, "#e9ac34", 7); g.poly([[44, 20], [92, 20], [92, 38], [52, 38]], "#e9ac34", 7); }, [0.05, 1.36, -1.45], 0.17, { fine: 1.5 }); c.notes([0.4, 1.7, -1.4], 3, 0.24); }
  for (const p of [[-2.4, 2.34, -1.2], [2.4, 2.34, -1.2], [-2.4, 2.34, -5.0], [2.4, 2.34, -5.0], [0, 2.34, -8.6]] as V3[]) c.glow(p, 1.5, "255,190,110", 0.45); for (const x of [-2.6, 2.7, 0.2]) { c.puff("turn+2", [x, 2.45, -1.0], 0.9); c.puff("once+6", [x, 2.45, -1.6], 0.9); } for (const [x, Z] of JACKS.slice(2, 6)) { c.clink("turn", [x, 1.0, Z + 0.3], 0.5); c.clink("once+5", [x, 1.0, Z + 0.3], 0.5); }
};

const open = (c: Crew) => {
  const { f, at } = c, o = openHotel(f, c.take.a, at), bad = o.slant > 0.02, put = (n: string, w: Outfit, p: V3, a: Parameters<Crew["stand"]>[3] = {}) => { const q = inHotel(p, o); c.stand(n, w, q.p, { shadow: !bad, ...a, roll: q.roll + (a.roll ?? 0) }); };
  UNDER.forEach((x, i) => c.stand("m" + (i % 6), MEN[i % 6], [x + 0.62, -2.6, -0.7], { hands: [[190, 545 + 14 * Math.sin(f * 0.2 + i)], [260, 560]], face: bad ? "shock" : i % 2 ? "bite" : "smile", nod: 4 * Math.sin(f * 0.2 + i) }));
  { const q = inHotel([-3.3, 4.12, -1.5], o); c.sprite("sleep" + (bad ? 1 : 0), 300, 260, (g) => { g.ell(150, 140, 92, 86, "#fdfcfb", 10); g.poly([[52, 112], [84, 34], [206, 14], [262, 74], [246, 116], [150, 84]], "#4a78c4", 9); g.ell(268, 82, 20, 20, "#fdfaf0", 7); if (bad) { g.ell(118, 140, 15, 18, "#ffffff", 7); g.ell(184, 140, 15, 18, "#ffffff", 7); g.ell(150, 194, 18, 22, "#3a2030", 7); } else { g.arc(118, 138, 17, 12, 0, 180, 8); g.arc(184, 138, 17, 12, 0, 180, 8); g.ell(150, 188, 11, 9, "#3a2030", 6); } }, [q.p[0], q.p[1], q.p[2] + 0.35], 0.72, { rot: q.roll, fine: 1.3 }); if (!bad) c.zeds([q.p[0] + 0.35, q.p[1] + 0.35, -1.0], 3); }
  put("eater", { jacket: "#5fa05a", pants: "#3d4a63", boots: "#2b2230", hat: "bald", moustache: "#a9a5b8", specs: true }, [-3.55, 0, -1.3], { face: bad ? "shock" : "lick", hands: bad ? HANDS.up as [P2, P2] : [[205, 520], [400, 470 + 30 * Math.sin(f * 0.2)]] });
  put("waiter", WAITER, [1.55, 0, -0.9], { face: bad ? "shock" : "smile_closed", hands: [[205, 570], bad ? [480, 330] : [200, 430]] }); { const h = inHotel([1.2, 1.18, -0.62], o); c.sprite("tray", 300, 160, tray, [h.p[0], h.p[1] + (bad ? 0.5 : 0), h.p[2]], 0.62, { rot: h.roll + (bad ? 0.7 : 0), fine: 1.6 }); if (!bad) c.stars("tray", [1.2, 1.95, -0.4], 0.6, 20); }
  put("clerk", CLERK, [2.9, 0, -1.7], { face: bad ? "shock" : "neutral", hands: bad ? HANDS.up as [P2, P2] : HANDS.down as [P2, P2] });
  put("lady", LADY, [bad ? 1.3 : 2.6, 6, -0.75], { back: !bad, face: "shock", hands: bad ? HANDS.up as [P2, P2] : [[210 + 14 * Math.sin(f * 0.6), 500], [390 + 14 * Math.cos(f * 0.6), 500]] }); if (!bad) c.notes([2.7, 7.6 + o.up, -0.9], 3, 0.32);
  put("bath", { jacket: "#fdfcfb", pants: "#fdfcfb", boots: "#2b2230", hat: "bald", beard: "#c8602a" }, [-3.1, 6.15, -1.55], { shadow: false, face: bad ? "shock" : "smile_closed", hands: bad ? HANDS.up as [P2, P2] : [[205, 520], [395, 520]] });
  c.burst("crack", inHotel([0, 8.4, 0.3], o).p, 3.4); c.puff("crack+2", [0.2, 9.4, 0.4], 2.2); c.puff("open", [0, 6.2, 0.3], 1.6);
};
startFilm(plan, voice, { places, cast: (c) => (c.in("street") ? street(c) : c.in("lobby") ? lobby(c) : c.in("cellar") ? cellar(c) : open(c)) });
