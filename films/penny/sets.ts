// The three places of the film. Each one is a small world, so that the camera can fly around in it. Units are metres.
import * as THREE from "three";
import { V, quad, house, prop } from "../../engine/geo";
import { ctex, rep, cobbleHD, stoneHD } from "../../engine/paint";
import type { Place, Now } from "../../engine/world";
import { ramp, pop, hash } from "../../engine/path";
import { flat, glow, cyl, cone, sph, mv, bar, wood, woodD, stoneM, iron, gold, trim, lit, mapped, walnut, walnutD, bulb, dark, gear, stairStep, shiny, planksM, blades, crate, shelf, framed, paper, lampPost, grass } from "../../engine/props";

/** swing of the pendulum: speed changes with the story, the movement never jumps */
export const swing = (f: number, at: Now["at"]) => {
  let p = 0; const run = (from: number, to: number, w: number) => { p += Math.max(0, Math.min(f, to) - from) * w; };
  const a = at("swings") - 8, b = at("back"), c = at("pour"), d = at("And#3"); run(-9999, a, 0.1); run(a, b, 0.19); run(b, c, 0.1); run(c, d, 0.5); run(d, 9999, 0.1);
  return Math.sin(p + 0.6);
};
export const PIVOT = [0, 4.45, -0.4] as const, TRAY = 3.05, AMP = 0.075;
/** a point on the pendulum, `down` metres below its pivot */
export const onPendulum = (f: number, at: Now["at"], down: number, z = 0): [number, number, number] => { const a = swing(f, at) * AMP; return [PIVOT[0] + Math.sin(a) * down, PIVOT[1] - Math.cos(a) * down, PIVOT[2] + z]; };

const copper = () => shiny(glow("copper", "#c06a40", 0.08)), copperL = () => glow("copperl", "#e59a5c", 0.2), bronze = () => shiny(glow("bronze", "#94744a", 0.06)), steel = () => shiny(glow("steel", "#75859c", 0.05)), redP = () => glow("redp", "#b8393a", 0.12);
const milk = () => glow("milk", "#ffeec2", 0.75), stone = () => lit("sand", () => rep(ctex("sandT", 256, 512, (g, r) => { g.fillStyle = "#a58c66"; g.fillRect(0, 0, 256, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 3; x++) { g.fillStyle = ["#e4cda2", "#d6bc8e", "#ddc497", "#ccb182"][Math.floor(r() * 4)]; g.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); } }), 1, 1), 0.12);
const face = () => mapped("dial", 1024, 1024, (g) => {
  const c = 512; g.fillStyle = "#fff6dc"; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = "#1f3a6b"; g.fillStyle = "#1f3a6b"; g.lineWidth = 14; for (const r of [496, 350]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
  g.lineWidth = 7; for (const r of [464, 150]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30; g.lineWidth = i % 5 ? 6 : 16; g.beginPath(); g.moveTo(c + 464 * Math.sin(a), c - 464 * Math.cos(a)); g.lineTo(c + 496 * Math.sin(a), c - 496 * Math.cos(a)); g.stroke(); }
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + Math.PI / 12; g.lineWidth = 4; g.beginPath(); g.moveTo(c + 150 * Math.sin(a), c - 150 * Math.cos(a)); g.lineTo(c + 350 * Math.sin(a), c - 350 * Math.cos(a)); g.stroke(); }
  g.font = "bold 92px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; "XII I II III IV V VI VII VIII IX X XI".split(" ").forEach((t, i) => { const a = (i * Math.PI) / 6; g.save(); g.translate(c + 407 * Math.sin(a), c - 407 * Math.cos(a)); g.rotate(a); g.scale(t.length > 3 ? 0.62 : 0.82, 1); g.fillText(t, 0, 4); g.restore(); });
}, 0.45);

/** the clock room: wheels on the left, the dial glowing in the back wall, a hatch where the pendulum swings, a cellar below */
const works: Place = ({ b, bx, at, move, lamp }) => {
  const F = planksM("oak", "#b98f62", 6), W = lit("wallB", () => rep(stoneHD("worksWall", ["#6f949a", "#648790", "#7aa1a4", "#5a7b86"], "#3f5a66"), 0.5, 0.5), 0.05), green = planksM("dado", "#3f7466", 5), greenD = glow("dadoD", "#24483f", 0.06), beamM = planksM("beam", "#7d5b41", 3);
  bx(-4.6, -0.22, -4, -0.62, 0, 4.4, F, 2.5); bx(0.62, -0.22, -4, 4.6, 0, 4.4, F, 2.5); bx(-0.62, -0.22, -4, 0.62, 0, -0.85, F, 2.5); bx(-0.62, -0.22, 3.2, 0.62, 0, 4.4, F, 2.5);
  for (const s of [-1, 1]) bx(s * 0.62, 0, -0.85, s * 0.72, 0.09, 3.2, beamM, 1); bx(-0.72, 0, -0.95, 0.72, 0.09, -0.85, beamM, 1);
  bx(-4.8, 0, -4.4, 4.8, 6.2, -4, W, 1.4); bx(-4.9, 0, -4.4, -4.6, 6.2, 4.4, W, 1.4); bx(4.6, 0, -4.4, 4.9, 6.2, 4.4, W, 1.4); bx(-4.6, 0, -4, 4.6, 0.95, -3.86, green, 1.6); bx(-4.6, 0.95, -4, 4.6, 1.05, -3.8, greenD); bx(-4.6, 0, -3.86, 4.6, 0.14, -3.78, greenD);
  // walls full of things: shelves, plans, tools, a ladder, crates, a rope
  shelf(b, bx, 3.7, 1.35, -4, 1.5, 2, 3); shelf(b, bx, -3.4, 3.6, -4, 1.7, 2, 8); crate(bx, 4.0, 0, -3.2, 0.85); crate(bx, 3.95, 0.86, -3.25, 0.55); crate(bx, -4.05, 0, 1.9, 0.75); crate(bx, 3.6, 0, 1.6, 0.7);
  for (const s of [-0.2, 0.2]) b.add(bar(V(2.45 + s, 0, -2.9), V(2.45 + s, 3.6, -3.85), 0.06, 6), beamM); for (let i = 1; i < 10; i++) b.add(bar(V(2.2, 0.36 * i, -2.9 - 0.095 * i), V(2.7, 0.36 * i, -2.9 - 0.095 * i), 0.045, 6), beamM);
  framed(bx, -0.95, 1.75, -3.98, 0.8, 0.62, 0.05, walnutD(), mapped("plan", 256, 200, (g) => { g.fillStyle = "#2f5f9a"; g.fillRect(0, 0, 256, 200); g.strokeStyle = "#dcebff"; g.lineWidth = 4; for (const [x, y, r] of [[90, 100, 56], [90, 100, 18], [178, 76, 32], [178, 76, 9]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(130 + 6 * i, 140 + i * 13); g.lineTo(236, 140 + i * 13); g.stroke(); } }, 0.12), false);
  for (let i = 0; i < 5; i++) { const x = -0.2 + i * 0.16; b.add(bar(V(x, 1.18, -3.8), V(x, 1.5 + 0.08 * (i % 3), -3.8), 0.035, 6), beamM); b.add(sph(0.05 + 0.012 * (i % 2), 10), i % 2 ? redP() : steel(), mv(x, 1.16, -3.79)); }
  b.add(new THREE.TorusGeometry(0.24, 0.035, 8, 24), glow("rope", "#d8b27a", 0.1), mv(3.05, 2.2, -3.94)); b.add(new THREE.TorusGeometry(0.2, 0.035, 8, 24), glow("rope", "#d8b27a", 0.1), mv(3.07, 2.17, -3.9));
  for (const z of [-3.2, -0.4, 2.2]) bx(-4.6, 5.15, z - 0.17, 4.6, 5.5, z + 0.17, beamM, 1.5); bx(-4.8, 5.5, -4.4, 4.8, 5.7, 4.4, planksM("ceil", "#5d4a4a", 5), 2);
  for (const x of [-4.2, 4.2]) b.add(bar(V(x, 4.0, -0.4), V(x * 0.72, 5.2, -0.4), 0.2, 6), beamM);
  // the back of the big dial, lit by the sky
  b.add(new THREE.CircleGeometry(1.65, 48), milk(), mv(0.9, 3.1, -3.97)); b.add(new THREE.TorusGeometry(1.7, 0.12, 10, 56), iron(), mv(0.9, 3.1, -3.93));
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 6; b.add(bar(V(0.9 - 1.65 * Math.cos(a), 3.1 - 1.65 * Math.sin(a), -3.94), V(0.9 + 1.65 * Math.cos(a), 3.1 + 1.65 * Math.sin(a), -3.94), 0.035, 5), iron()); } b.add(new THREE.TorusGeometry(0.62, 0.03, 8, 40), iron(), mv(0.9, 3.1, -3.94));
  // the iron frame of the clock
  for (const z of [-2.75, -1.75]) { bx(-4.1, 0.95, z - 0.07, -1.05, 1.12, z + 0.07, steel()); for (const x of [-4.0, -1.15]) bx(x - 0.08, 0, z - 0.08, x + 0.08, 2.9, z + 0.08, steel()); bx(-4.1, 2.8, z - 0.07, -1.05, 2.95, z + 0.07, steel()); }
  for (const x of [-4.0, -1.15]) bx(x - 0.06, 0.95, -2.75, x + 0.06, 1.1, -1.75, steel());
  const wheels = ([[-3.05, 1.95, -2.0, 0.78, 28, gold(), 1], [-2.02, 2.42, -2.0, 0.36, 13, bronze(), -2.15], [-1.62, 1.62, -2.0, 0.5, 18, gold(), 1.55], [-2.55, 1.35, -2.45, 0.62, 22, steel(), -1.2], [-3.75, 2.75, -2.45, 0.42, 15, copper(), 1.9], [3.35, 3.0, -3.6, 1.15, 34, bronze(), 0.6], [2.2, 4.35, -3.65, 0.52, 16, gold(), -1.3], [4.1, 1.55, -3.6, 0.46, 14, copper(), -1.5]] as [number, number, number, number, number, THREE.Material, number][])
    .map(([x, y, z, r, n, m, w]) => { const g = move((q) => { q.add(gear(r, n, 0.14), m); q.add(cyl(0.07, 0.07, 0.5, 10).rotateX(Math.PI / 2), iron()); }); g.position.set(x, y, z); return { g, w }; });
  // things lying around
  bx(2.6, 0, -2.9, 3.9, 0.8, -2.0, wood(), 1); bx(2.5, 0.8, -3.0, 4.0, 0.9, -1.9, walnut()); b.add(cyl(0.13, 0.15, 0.3, 12), copper(), mv(2.95, 1.05, -2.4)); b.add(cyl(0.04, 0.02, 0.26, 8).rotateZ(-0.9), copper(), mv(3.16, 1.12, -2.4)); for (let i = 0; i < 4; i++) bx(3.35, 0.9 + i * 0.07, -2.7 + 0.03 * i, 3.75, 0.965 + i * 0.07, -2.3, [redP(), steel(), gold(), walnut()][i]);
  b.add(cyl(0.28, 0.24, 0.5, 14), wood(), mv(-3.7, 0.25, 0.7)); b.add(new THREE.TorusGeometry(0.285, 0.025, 6, 20).rotateX(Math.PI / 2), iron(), mv(-3.7, 0.36, 0.7)); for (let i = 0; i < 5; i++) b.add(bar(V(-3.75 + 0.05 * i, 0.4, 0.68 + 0.03 * i), V(-3.95 + 0.13 * i, 1.0 + 0.1 * (i % 2), 0.6), 0.045, 6), [walnut(), iron(), redP(), walnut(), iron()][i]);
  // lanterns
  for (const [x, y, z] of [[-1.35, 3.35, 0.35], [2.3, 3.0, -0.9]]) { b.add(cyl(0.02, 0.02, 5.2 - y, 6), iron(), mv(x, (y + 5.5) / 2, z)); b.add(cone(0.24, 0.2, 12), dark(), mv(x, y + 0.3, z)); b.add(cyl(0.13, 0.16, 0.34, 12), bulb(), mv(x, y, z)); b.add(cyl(0.19, 0.19, 0.05, 12), dark(), mv(x, y - 0.19, z)); }
  lamp([-1.35, 3.1, 0.6], "#ffc48a", 9, 1.7); lamp([2.3, 2.7, -0.6], "#ffcb96", 8.5, 1.5); lamp([1.6, -0.9, 1.4], "#ffcb96", 7.5, 1.7);
  // cellar
  bx(-4, -3.8, -3.4, 4, -3.6, 5, stoneM(), 2.2); bx(-4, -3.6, -3.4, 4, -0.22, -3, stoneM(), 2.6); bx(-4.2, -3.6, -3.4, -3.6, -0.22, 5, stoneM(), 2.6); bx(3.6, -3.6, -3.4, 4.2, -0.22, 5, stoneM(), 2.6); for (const z of [-2.2, 3.6]) bx(-4, -0.55, z - 0.14, 4, -0.22, z + 0.14, woodD(), 1.5);
  for (const [x, z, r] of [[-2.7, -2.2, 0.42], [-1.9, -2.5, 0.38]]) { b.add(cyl(r, r, 1.0, 16), wood(), mv(x, -3.1, z)); for (const y of [-3.4, -2.8]) b.add(new THREE.TorusGeometry(r + 0.01, 0.03, 6, 24).rotateX(Math.PI / 2), iron(), mv(x, y, z)); }
  b.add(cyl(0.13, 0.16, 0.3, 12), bulb(), mv(2.9, -1.2, -2.6)); b.add(cone(0.24, 0.18, 12), dark(), mv(2.9, -0.95, -2.6));
  // cellar things
  crate(bx, 2.9, -3.6, -2.3, 0.95); crate(bx, 2.0, -3.6, -2.5, 0.7); crate(bx, 2.85, -2.65, -2.35, 0.6); crate(bx, -3.0, -3.6, 0.2, 0.8); shelf(b, bx, 0.2, -2.2, -3, 1.9, 2, 5); shelf(b, bx, -2.4, -1.9, -3, 1.3, 2, 6);
  for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.075, 0.02, 6, 14).rotateY(i % 2 ? Math.PI / 2 : 0), iron(), mv(1.55, -0.65 - i * 0.12, -2.7));
  // pendulum
  const P = move((q) => { q.add(cyl(0.045, 0.045, 5.3, 10), steel(), mv(0, -2.65, 0)); q.add(cyl(0.44, 0.44, 1.15, 26), iron(), mv(0, -5.75, 0)); for (const y of [-5.25, -6.25]) q.add(cyl(0.47, 0.47, 0.1, 26), gold(), mv(0, y, 0)); q.add(sph(0.09, 12), gold(), mv(0, -6.4, 0)); q.add(cyl(0.21, 0.17, 0.045, 24), gold(), mv(0, -TRAY - 0.03, 0)); q.add(cyl(0.075, 0.075, 0.16, 12), gold(), mv(0, -TRAY - 0.12, 0)); });
  P.position.set(...PIVOT); bx(-0.3, 4.4, -0.62, 0.3, 4.62, -0.18, steel()); for (const x of [-0.24, 0.24]) bx(x - 0.05, 4.6, -0.5, x + 0.05, 5.2, -0.3, steel());
  // balance point: a glowing ring that climbs by a hair
  const ring = move((q) => { q.add(new THREE.TorusGeometry(0.13, 0.034, 10, 30).rotateX(Math.PI / 2), glow("bal", "#ff4a34", 0.55)); }); const ticks = move((q, x) => { for (let i = 0; i < 7; i++) x(0.24, -0.015 + i * 0.075, -0.01, i % 3 ? 0.34 : 0.42, 0.005 + i * 0.075, 0.01, milk()); });
  // the hammer that is much too big, and the piano
  const H = move((q, x) => { q.add(cyl(0.085, 0.1, 2.5, 12), wood(), mv(0, 1.25, 0)); x(-0.72, 2.2, -0.38, 0.72, 2.95, 0.38, redP()); for (const s of [-1, 1]) x(s * 0.72, 2.14, -0.44, s * 0.86, 3.01, 0.44, steel()); });
  const K = move((q, x) => { x(-0.8, 0, -0.3, 0.8, 1.32, 0.3, walnut()); x(-0.86, 1.32, -0.34, 0.86, 1.4, 0.36, walnutD()); x(-0.8, 0.62, 0.3, 0.8, 0.72, 0.66, walnutD()); x(-0.72, 0.72, 0.34, 0.72, 0.76, 0.64, trim()); for (let i = 0; i < 15; i++) if (![2, 6, 9, 13].includes(i)) x(-0.69 + i * 0.096, 0.76, 0.34, -0.64 + i * 0.096, 0.79, 0.52, dark()); for (const s of [-1, 1]) { x(s * 0.8 - 0.07, 0, 0.5, s * 0.8 + 0.07 * (s > 0 ? 0 : 2), 0.62, 0.64, walnut()); x(s * 0.45 - 0.2, 0.9, 0.3, s * 0.45 + 0.2, 1.24, 0.32, gold()); } });
  return ({ f }) => {
    const a = swing(f, at) * AMP, fast = Math.max(0, f - at("pour")); P.rotation.z = a;
    for (const w of wheels) w.g.rotation.z = (Math.floor(f / 3) * 0.045 + fast * 0.22) * w.w;
    const bal = at("balance") - 4, show = f > bal - 26 && f < at("swings"), y = -5.05 + PIVOT[1] - 0.08 + 0.15 * ramp(f, at("lifts") + 8, at("hair")); ring.visible = ticks.visible = show; ring.position.set(PIVOT[0] - Math.sin(a) * (y - PIVOT[1]), y, PIVOT[2]); ticks.position.set(0, -0.8, PIVOT[2]);
    const h = f - at("bigger") + 1, fall = at("hammer#2") + 9; H.visible = h >= 0 && f < at("weight"); H.scale.setScalar(Math.max(0.01, pop(h))); H.position.set(-2.25, 0.0, 0.25); H.rotation.z = -0.1 + 0.1 * Math.sin(f * 0.5) * (f < fall ? 1 : 0) + 1.35 * ramp(f, fall - 7, fall) ** 2;
    const k = f - at("piano") + 6; K.visible = k >= 0; K.position.set(1.95, -3.6 + Math.max(0, 3.4 * (1 - (Math.min(k, 11) / 11) ** 2)) + 0.12 * Math.max(0, Math.sin((k - 11) * 0.6)) * Math.exp(-Math.max(0, k - 11) * 0.25) * (k > 11 ? 1 : 0), -0.9); K.rotation.y = -0.28; K.rotation.z = k > 11 ? 0.04 * Math.sin((k - 11) * 0.9) * Math.exp(-(k - 11) * 0.2) : 0.08;
  };
};

/** a street with the big clock tower at its end */
const city: Place = ({ b, bx, at, move }) => {
  const S = stone(), slate = flat("slate", "#51618f"), street = lit("street", () => rep(cobbleHD(), 3.5, 3.5), 0.05, "#e9dccb"), awn = paper("awn", "#d8453a", "#fbf6ea", false, 0.12);
  b.add(quad(V(-7, 0, 90), V(7, 0, 90), V(7, 0, -80), V(-7, 0, -80), 1, 12), street); for (const s of [-1, 1]) bx(s * 7, 0, -80, s * 11, 0.16, 90, stoneM(), 3); bx(-220, -0.4, -220, 220, -0.05, 160, flat("land", "#8fae6b"));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const w = 6.4 + (i % 3), z = 41 - i * 9.2 + (s > 0 ? 3 : 0); if (z > -9 && z < 9) continue; house(b, s * 13.6, z, (-s * Math.PI) / 2, w, 6.4, 6.5 + ((i * 5 + (s > 0 ? 2 : 0)) % 4) * 1.5, (i * 3 + (s > 0 ? 4 : 0)) % 8, 0.1); }
  for (let i = 0; i < 26; i++) { const x = -120 + i * 10 + 4 * hash(i, 1), h = 7 + 9 * hash(i, 2); bx(x, 0, -70 - 30 * hash(i, 3), x + 8, h, -60, glow("sky" + (i % 3), ["#c9a98c", "#b88f78", "#d5bb98"][i % 3], 0.05)); }
  for (const [x, z] of [[-8.7, 12], [8.8, 15], [-8.8, 34], [8.6, 38], [-22, 2], [23, -3], [30, 20], [-31, 18]]) prop(b, {}, "tree_default", x, 0.1, z, 5.2);
  // the street: lamp posts, flower tubs, a market stall, crates, benches, real grass at the edges
  for (const z of [36, 26.5, 17, 7.5, -8]) for (const s of [-1, 1]) lampPost(b, s * 7.6, z + (s > 0 ? 3 : 0), 3.6);
  for (const [x, z] of [[-8.6, 30], [8.8, 21], [-8.5, 9.5], [8.6, 5]]) { b.add(cyl(0.42, 0.34, 0.5, 14), planksM("tub", "#8a5f3d", 4), mv(x, 0.42, z)); b.add(sph(0.42, 12), grass(), mv(x, 0.78, z)); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.4 * Math.sqrt(hash(i, 7)); b.add(sph(0.075, 8), glow("flw" + (i % 3), ["#e2485a", "#f4c542", "#f7f1ff"][i % 3], 0.2), mv(x + r * Math.cos(a), 1.14 - 0.35 * r, z + r * Math.sin(a))); } }
  for (const [x, z] of [[-9.1, 22.5], [9.2, 30.5]]) { bx(x - 1, 0.16, z - 0.9, x + 1, 1.05, z + 0.9, planksM("stall", "#a8794c", 5), 1.4); for (const a of [-1, 1]) for (const c of [-1, 1]) b.add(cyl(0.05, 0.05, 2.7, 8), dark(), mv(x + a * 0.95, 1.5, z + c * 0.85)); b.add(new THREE.BoxGeometry(2.4, 0.08, 2.3).rotateZ(x > 0 ? 0.2 : -0.2), awn, mv(x, 2.85, z)); for (let i = 0; i < 14; i++) b.add(sph(0.13, 10), glow("frt" + (i % 3), ["#d8453a", "#f0a63a", "#8abf46"][i % 3], 0.14), mv(x - 0.7 + (i % 5) * 0.35, 1.16, z - 0.6 + Math.floor(i / 5) * 0.55)); }
  crate(bx, -8.1, 0.16, 27.6, 0.7); crate(bx, -8.2, 0.86, 27.65, 0.5); crate(bx, 8.0, 0.16, 12.5, 0.75);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) blades(b, s > 0 ? 9.2 : -11, -6 + k * 13, s > 0 ? 11 : -9.2, 6 + k * 13, 1500, 0.34, 0.12, 11 + k + (s > 0 ? 5 : 0));
  // tower
  bx(-2.5, 0, -2.5, 2.5, 22.4, 2.5, S, 2); for (const x of [-2.5, -0.85, 0.85, 2.5]) for (const z of [2.5, -2.5]) bx(x - 0.24, 0, z - 0.2, x + 0.24, 22.4, z + 0.2, trim()); for (const z of [-0.85, 0.85]) for (const x of [-2.5, 2.5]) bx(x - 0.2, 0, z - 0.24, x + 0.2, 22.4, z + 0.24, trim());
  for (let y = 3; y < 21; y += 3.6) { for (const x of [-1.68, 0, 1.68]) { bx(x - 0.32, y, 2.5, x + 0.32, y + 2.3, 2.56, flat("win", "#33436e")); bx(2.5, y, x - 0.32, 2.56, y + 2.3, x + 0.32, flat("win", "#33436e")); } bx(-2.72, y + 2.75, -2.72, 2.72, y + 2.95, 2.72, trim()); }
  bx(-1.0, 0, 2.5, 1.0, 2.5, 2.7, walnutD()); bx(-3.2, 22.4, -3.2, 3.2, 23, 3.2, trim()); bx(-2.8, 23, -2.8, 2.8, 29.2, 2.8, S, 2); for (const x of [-2.8, 2.8]) for (const z of [-2.8, 2.8]) bx(x - 0.32, 23, z - 0.32, x + 0.32, 29.2, z + 0.32, trim()); bx(-3.25, 29.2, -3.25, 3.25, 29.9, 3.25, trim());
  for (let i = 0; i < 5; i++) for (const [x, z] of [[-2.4 + i * 1.2, 2.5], [-2.4 + i * 1.2, -2.5], [2.5, -2.4 + i * 1.2], [-2.5, -2.4 + i * 1.2]]) bx(x - 0.2, 29.9, z - 0.2, x + 0.2, 32.8, z + 0.2, S, 2); bx(-2.0, 29.9, -2.0, 2.0, 32.6, 2.0, flat("belf", "#3a3350")); bx(-3.1, 32.8, -3.1, 3.1, 33.4, 3.1, gold());
  b.add(new THREE.ConeGeometry(4.1, 8.6, 4).rotateY(Math.PI / 4), slate, mv(0, 37.7, 0)); b.add(cyl(0.08, 0.14, 2.2, 8), gold(), mv(0, 42.6, 0)); b.add(sph(0.36, 14), gold(), mv(0, 42.2, 0)); for (const x of [-2.9, 2.9]) for (const z of [-2.9, 2.9]) b.add(cone(0.34, 2.2, 8), gold(), mv(x, 34.4, z));
  // dials on two sides
  b.add(new THREE.CircleGeometry(2.15, 64), face(), mv(0, 26, 2.86)); b.add(new THREE.TorusGeometry(2.22, 0.15, 12, 64), gold(), mv(0, 26, 2.88)); b.add(new THREE.CircleGeometry(2.15, 64).rotateY(Math.PI / 2), face(), mv(2.86, 26, 0)); b.add(new THREE.TorusGeometry(2.22, 0.15, 12, 64).rotateY(Math.PI / 2), gold(), mv(2.88, 26, 0));
  const blue = flat("hand", "#18264f"), hand = (l: number, w: number, z: number) => { const g = move((q) => { const s = new THREE.Shape(); s.moveTo(-w * 0.55, -0.42); s.lineTo(w * 0.55, -0.42); s.lineTo(w, l * 0.62); s.lineTo(0, l); s.lineTo(-w, l * 0.62); s.closePath(); q.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), blue); q.add(cyl(0.17, 0.17, 0.1, 20).rotateX(Math.PI / 2), gold(), mv(0, 0, 0.03)); }); g.position.set(0, 26, z); return g; };
  const hour = hand(1.15, 0.13, 2.93), min = hand(1.86, 0.085, 3.0);
  return ({ f }) => {
    let m = 58.6; if (f > at("clock#3") - 20) m = 59 + pop(f - at("half") + 1); m += 0.12 * Math.sin(f * 0.9) * (f > at("late") - 6 && f < at("blink") ? 1 : 0); const w = f - at("whole#2") + 8; if (w > 0) m = 60 + Math.min(w, 38) * 11 + (w > 38 ? 2 * (1 - Math.exp(-(w - 38) * 0.12)) : 0);
    min.rotation.z = (-m * Math.PI) / 30; hour.rotation.z = (-(9 + m / 60) * Math.PI) / 6;
  };
};

/** the stair shaft: round steps, small windows, far too many of them */
export const stepAt = (n: number): [number, number, number] => { const a = 0.9 - n * 0.42; return [Math.cos(a) * 1.75, n * 0.24, Math.sin(a) * 1.75]; };
const stairs: Place = ({ b, bx, lamp }) => {
  b.add(new THREE.CylinderGeometry(3.1, 3.1, 34, 40, 1, true, Math.PI * 0.55, Math.PI * 0.9).translate(0, 12, 0), lit("shaft", () => rep(ctex("shaftT", 512, 512, (g, r) => { g.fillStyle = "#9c7a5c"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = ["#c9a47c", "#bd966e", "#d2b088", "#b38c66"][Math.floor(r() * 4)]; g.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); } }), 3, 12), 0.1));
  b.add(cyl(0.42, 0.42, 34, 24), stoneM(), mv(0, 12, 0)); const st = stoneM(), e = trim();
  for (let n = -4; n < 118; n++) { const a = 0.9 - n * 0.42, m = new THREE.Matrix4().makeRotationY(-a).setPosition(0, n * 0.24, 0); b.add(stairStep(0.4, 2.55, 0.47, 0.24), st, m); b.add(stairStep(2.45, 2.57, 0.47, 0.27), e, m); }
  for (let i = 0; i < 9; i++) { const a = -1.15 - (i % 3) * 0.55, y = 2.2 + i * 2.7, m = new THREE.Matrix4().makeRotationY(-a - Math.PI / 2).setPosition(Math.cos(a) * 3.02, y, Math.sin(a) * 3.02); b.add(new THREE.BoxGeometry(0.75, 1.35, 0.1), glow("wday", "#cfe8ff", 1.0), m); b.add(new THREE.BoxGeometry(0.95, 0.14, 0.3), e, m.clone().multiply(mv(0, -0.74, 0.05))); b.add(new THREE.BoxGeometry(0.07, 1.35, 0.14), iron(), m); }
  bx(-6, -1.2, -6, 6, -0.98, 6, stoneM(), 2); lamp([0.5, 3, 3], "#ffd9a0", 6, 0.5); lamp([0, 18, 3.5], "#ffd9a0", 7, 0.6);
};
export const places = { works, city, stairs };
