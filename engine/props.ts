// Materials and ready props: wood, brick, gold, windows, arches, vaults, lamps, wheels, gears, coins.
import * as THREE from "three";
import { Batch, V, boxGeo, lam, quad, Kit } from "./geo";
import { planksHD, beamHD, beam, grassHD, brick, stoneHD, cobbleHD, ctex, rep, boardsHD } from "./paint";
import { hh } from "./stage";

export const flat = (key: string, color: string, extra: THREE.MeshLambertMaterialParameters = {}) => lam("m_" + key, () => ({ color, ...extra }));
export const glow = (key: string, color: string, k = 0.2) => lam("mg_" + key, () => ({ color, emissive: color, emissiveIntensity: k }));
export const cyl = (r0: number, r1: number, h: number, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n);
export const cone = (r: number, h: number, n = 16) => new THREE.ConeGeometry(r, h, n);
export const sph = (r: number, n = 18) => new THREE.SphereGeometry(r, n, Math.round(n * 0.65));
export const mv = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
export const sc = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.Matrix4().makeScale(sx, sy, sz).premultiply(mv(x, y, z));
export const bar = (a: THREE.Vector3, b: THREE.Vector3, th: number, n = 8) => new THREE.CylinderGeometry(th / 2, th / 2, a.distanceTo(b), n).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1)));
export const NOKIT: Kit = {};
export const wood = () => lam("wood", () => ({ map: beam() })), woodD = () => lam("deckSide", () => ({ map: beamHD() })), bricks = () => lam("m_brick", () => ({ map: brick() })), boards = () => lam("m_boards", () => ({ map: planksHD() }));
export const stoneM = () => lam("m_stone", () => ({ map: stoneHD("stoneA", ["#ddcfb2", "#d0c09f", "#e6dabf", "#c8b793"], "#a3937a") }));
export const iron = () => shiny(flat("iron", "#3b3c4a")), cream = () => glow("cream", "#f6ead0", 0.15), gold = () => shiny(glow("gold", "#e9ac34", 0.12)), trim = () => glow("trim", "#f6e8cc", 0.16);
export const free = <T extends THREE.Object3D>(g: T) => { g.traverse((c) => { c.matrixAutoUpdate = true; }); return g; };
export type Bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material, t?: number) => void;
export const boxer = (b: Batch): Bx => (x0, y0, z0, x1, y1, z1, m, t = 0) => b.add(boxGeo(V(Math.min(x0, x1), y0, Math.min(z0, z1)), V(Math.max(x0, x1), y1, Math.max(z0, z1)), t, true), m);
/** polished metal: catches the sun and the lamps */
export const shiny = <T extends THREE.Material>(m: T): T => { m.userData.shine = true; return m; };
/** wooden boards in your own colour, for boxes with a tile size: bx(..., planksM("deck", "#b98a58"), 2) */
export const planksM = (key: string, base: string, n = 6) => lam("pl_" + key, () => ({ map: boardsHD(key, base, n) }));
/** real blades of grass on a flat area, in three greens; no ink on them */
export const blades = (b: Batch, x0: number, z0: number, x1: number, z1: number, n: number, h = 0.24, y = 0, sd = 1) => {
  const M = ["#4f9a2f", "#6fb838", "#8fcf49"].map((c, i) => { const m = glow("blade" + i, c, 0.12); m.side = THREE.DoubleSide; m.userData.noInk = true; return m; }), P: number[][] = [[], [], []];
  for (let i = 0; i < n; i++) { const t = Math.floor(i / 7), cx = x0 + (x1 - x0) * hh(t, sd), cz = z0 + (z1 - z0) * hh(t, sd + 1), x = cx + 0.34 * (hh(i, sd + 2) - 0.5), z = cz + 0.34 * (hh(i, sd + 3) - 0.5), a = 6.28 * hh(i, sd + 4), l = h * (0.55 + 0.75 * hh(i, sd + 5)), w = 0.018 + 0.012 * hh(i, sd + 6), dx = Math.cos(a), dz = Math.sin(a), e = l * 0.5;
    P[i % 3].push(x - dz * w, y, z + dx * w, x + dz * w, y, z - dx * w, x + dx * e * 0.35 + dz * w * 0.7, y + l * 0.62, z + dz * e * 0.35 - dx * w * 0.7, x - dz * w, y, z + dx * w, x + dx * e * 0.35 + dz * w * 0.7, y + l * 0.62, z + dz * e * 0.35 - dx * w * 0.7, x + dx * e, y + l, z + dz * e); }
  P.forEach((p, i) => { if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2)); b.add(g, M[i]); });
};
/** a crate of boards */
export const crate = (bx: Bx, x: number, y: number, z: number, s: number, m: THREE.Material = planksM("crate", "#c79a62", 4), e: THREE.Material = planksM("crateE", "#94683f", 2)) => { bx(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, m, s * 1.4); for (const a of [-1, 1]) for (const c of [-1, 1]) bx(x + a * s * 0.46 - s * 0.06, y - 0.004, z + c * s * 0.46 - s * 0.06, x + a * s * 0.46 + s * 0.06, y + s * 1.015, z + c * s * 0.46 + s * 0.06, e); for (const h of [0, 0.88]) for (const c of [-1, 1]) bx(x - s * 0.5, y + s * h, z + c * s * 0.5 - 0.02, x + s * 0.5, y + s * (h + 0.13), z + c * s * 0.5 + 0.02, e); };
/** a shelf with coloured bottles, jars and books */
export const shelf = (b: Batch, bx: Bx, x: number, y: number, z: number, w: number, rows = 2, sd = 1) => { const m = planksM("shelf", "#8a5f3d", 3), C = ["#c8463c", "#3b7f78", "#e0b04a", "#4a5f9a", "#8a9a4a", "#efe2c4"]; for (let j = 0; j < rows; j++) { const yy = y + j * 0.5; bx(x - w / 2, yy, z, x + w / 2, yy + 0.05, z + 0.3, m); let u = x - w / 2 + 0.1; for (let i = 0; u < x + w / 2 - 0.1; i++) { const k = hh(i + j * 20, sd), c = glow("sh" + Math.floor(k * 6), C[Math.floor(k * 6)], 0.12), v = 0.07 + 0.05 * hh(i, sd + j + 2); if (hh(i, sd + j) < 0.5) { b.add(cyl(v * 0.8, v * 0.8, 0.22, 10), c, mv(u + v, yy + 0.16, z + 0.15)); b.add(cyl(v * 0.35, v * 0.35, 0.09, 8), c, mv(u + v, yy + 0.31, z + 0.15)); u += v * 2.1; } else { bx(u, yy + 0.05, z + 0.06, u + 0.07, yy + 0.3 + 0.08 * k, z + 0.26, c); u += 0.085; } } } for (const s of [-1, 1]) bx(x + s * w / 2 - 0.03, y - 0.05, z, x + s * w / 2 + 0.03, y + rows * 0.5, z + 0.3, m); };
export const NOINK = 3;
export const paper = (key: string, a: string, c: string, line = false, k = 0.2) => lam("mp_" + key, () => { const t = ctex("mp_" + key, 256, 64, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 64); g.fillStyle = c; if (line) { g.fillStyle = "rgba(60,35,40,.7)"; g.fillRect(0, 0, 5, 64); } else for (const x of [20, 148]) g.fillRect(x, 0, 52, 64); }); return { map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: k }; });
export const framed = (bx: Bx, x: number, y: number, z: number, w: number, h: number, t: number, fr: THREE.Material, pa: THREE.Material, cross: boolean, d = 0.1) => { bx(x - w / 2, y - h / 2, z, x + w / 2, y + h / 2, z + 0.03, pa); for (const s of [-1, 1]) { bx(x + s * (w / 2 - t / 2) - t / 2, y - h / 2, z, x + s * (w / 2 - t / 2) + t / 2, y + h / 2, z + d, fr); bx(x - w / 2, y + s * (h / 2 - t / 2) - t / 2, z, x + w / 2, y + s * (h / 2 - t / 2) + t / 2, z + d, fr); } if (cross) { bx(x - t * 0.3, y - h / 2, z, x + t * 0.3, y + h / 2, z + d * 0.9, fr); bx(x - w / 2, y - t * 0.3, z, x + w / 2, y + t * 0.3, z + d * 0.9, fr); } };
/** arched opening lying on a +z face */
export const arch = (b: Batch, x: number, y: number, z: number, w: number, h: number, rim: THREE.Material, pane: THREE.Material, t = 0.14) => { const sh = (k: number) => { const s = new THREE.Shape(), a = w / 2 + k; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, h - w / 2); s.absarc(0, h - w / 2, a, 0, Math.PI, false); s.lineTo(-a, 0); return s; }; b.add(new THREE.ExtrudeGeometry(sh(t), { depth: 0.09, bevelEnabled: false, curveSegments: 20 }), rim, mv(x, y, z)); b.add(new THREE.ExtrudeGeometry(sh(0), { depth: 0.11, bevelEnabled: false, curveSegments: 20 }), pane, mv(x, y, z)); };
export const pane = () => glow("wsky", "#8fc0ee", 0.6);
export const grass = () => lam("grassHD", () => ({ map: grassHD() })), grassHill = () => lam("m_ghill", () => ({ map: rep(grassHD(), 9, 4) }));

/** simple panelled room open to the lens */
export const room = (G: THREE.Group, key: string, wa: string, wb: string, dado: string, floor: THREE.Material, half = 3.2, h = 5.2) => { const b = new Batch(), bx = boxer(b); bx(-half - 2, -0.25, -3.2, half + 2, 0, 7, floor, 3); bx(-half - 2, 0, -3.5, half + 2, h, -3.2, paper(key, wa, wb), 1); bx(-half - 2, 0, -3.2, half + 2, 0.95, -3.14, glow("dado" + key, dado, 0.16)); bx(-half - 2, 0.95, -3.2, half + 2, 1.05, -3.08, trim()); bx(-half - 2, h - 0.3, -3.2, half + 2, h, -3.0, trim()); return { b, bx, done: () => b.build(G) }; };
export const coinPile = (b: Batch, x: number, y: number, z: number, n: number, r = 0.09) => { for (let i = 0; i < n; i++) b.add(cyl(r, r, 0.035, 14), i % 2 ? gold() : glow("gold2", "#f7cf62", 0.22), mv(x + 0.012 * Math.sin(i * 3), y + 0.0175 + i * 0.036, z + 0.012 * Math.cos(i * 5))); };
export const sack = (b: Batch, x: number, y: number, z: number, s: number) => { b.add(sph(0.36, 18), glow("sack", "#d8b27a", 0.12), sc(x, y + 0.3 * s, z, s, 0.92 * s, 0.9 * s)); b.add(cone(0.2, 0.26, 14).rotateX(Math.PI), glow("sack", "#d8b27a", 0.12), sc(x, y + 0.72 * s, z, s, s, s)); b.add(cyl(0.1, 0.1, 0.06, 14), glow("tie", "#c23b45", 0.15), sc(x, y + 0.61 * s, z, s, s, s)); b.add(cyl(0.13, 0.13, 0.03, 18).rotateX(Math.PI / 2 - 0.1), gold(), sc(x, y + 0.32 * s, z + 0.325 * s, s, s, s)); };

export const red = () => glow("redc", "#d8453a", 0.14), dark = () => glow("darkh", "#2a2333", 0.08), white = () => glow("wht", "#fbf6ea", 0.18), teal = () => glow("teal", "#2f8f8a", 0.12), cloth = () => glow("clo", "#fbf0d6", 0.2), clothB = () => glow("clob", "#f0c25a", 0.16);
export const mapped = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, k = 0.35) => lam("cm_" + key, () => { const t = ctex("cm_" + key, w, h, draw); return { map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: k }; });
export const grp = (parent: THREE.Object3D, fn: (q: Batch, bx: Bx) => void) => { const g = new THREE.Group(), q = new Batch(); fn(q, boxer(q)); q.build(g); free(g); parent.add(g); return g; };
/** flat slab from an outline in x/z between two heights */
export const slab = (pts: [number, number][], y0: number, th: number) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).translate(0, y0, 0); };
/** outline in z/y, extruded along x */
export const side = (pts: [number, number][], x0: number, x1: number) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)).translate(x0, 0, 0); };
/** outline in x/y, extruded along z */
export const face = (pts: [number, number][], z0: number, z1: number) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0); };

export const lit = (key: string, t: () => THREE.Texture, k = 0.3, color = "#ffffff") => lam("lt_" + key, () => { const m = t(); return { map: m, color, emissive: color, emissiveMap: m, emissiveIntensity: k, side: THREE.DoubleSide }; });
export const brk = () => lit("brk", () => rep(brick(), 1, 1), 0.3, "#ffd9bd"), brkD = () => lit("brkd", () => rep(brick(), 1, 1), 0.2, "#c99a92");
export const vA = () => glow("vsA", "#d9754a", 0.24), vB = () => glow("vsB", "#efb27c", 0.24), earth = () => glow("erth", "#c98a58", 0.2);
/** sandstone in layers, one unit of uv = one metre */
export const strata = () => lam("strata", () => { const t = rep(ctex("strataT", 512, 1024, (g, r) => { const C = ["#e3a06a", "#d98f5a", "#eab07c", "#cf8250", "#e6a872", "#d4884f"]; g.fillStyle = C[0]; g.fillRect(0, 0, 512, 1024); for (let i = 0; i < 16; i++) { const y = i * 64; g.fillStyle = C[i % 6]; g.beginPath(); g.moveTo(-32, y); for (let x = -32; x <= 544; x += 16) g.lineTo(x, y + 9 * Math.sin((x / 512) * 6.283 * 2 + i * 1.7)); g.lineTo(544, 1060); g.lineTo(-32, 1060); g.closePath(); g.fill(); g.strokeStyle = "rgba(110,50,40,.35)"; g.lineWidth = 3; g.stroke(); } for (let i = 0; i < 70; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,225,180,.55)" : "rgba(120,60,45,.4)"; g.beginPath(); g.ellipse(r() * 512, r() * 1024, 5 + r() * 12, 4 + r() * 7, 0, 0, 7); g.fill(); } }), 0.125, 0.0625); return { map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.22 }; });
/** barrel vault seen from inside */
export const vault = (b: Batch, r: number, sp: number, zb: number, zf: number, m: THREE.Material, u = 2.4) => {
  const L = (zf - zb) / u; b.add(quad(V(r, 0, zb), V(r, 0, zf), V(r, sp, zf), V(r, sp, zb), L, sp / u), m); b.add(quad(V(-r, 0, zf), V(-r, 0, zb), V(-r, sp, zb), V(-r, sp, zf), L, sp / u), m);
  const n = 16; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, c = ((i + 1) / n) * Math.PI, q = (r * Math.PI) / n / u; b.add(quad(V(r * Math.cos(a), sp + r * Math.sin(a), zb), V(r * Math.cos(a), sp + r * Math.sin(a), zf), V(r * Math.cos(c), sp + r * Math.sin(c), zf), V(r * Math.cos(c), sp + r * Math.sin(c), zb), L, q * (i + 1), 0, q * i), m); }
};
/** arch of separate stones around an opening: half width r, springing height sp */
export const stones = (b: Batch, x: number, y: number, z0: number, z1: number, r: number, sp: number, t = 0.3) => {
  const n = 11; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI, w = ((r + t / 2) * Math.PI) / n / 2 - 0.012, k = i === 5 ? 0.1 : 0; b.add(boxGeo(V(-w, -t / 2, z0), V(w, t / 2 + k, z1 + k * 0.6), 0, true), i % 2 ? vA() : vB(), new THREE.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(x + (r + t / 2) * Math.cos(a), y + sp + (r + t / 2) * Math.sin(a), 0)); }
  const m = Math.round(sp / 0.4); for (const s of [-1, 1]) for (let i = 0; i < m; i++) b.add(boxGeo(V(-t / 2, (sp * i) / m + 0.012, z0), V(t / 2, (sp * (i + 1)) / m - 0.012, z1), 0, true), i % 2 ? vB() : vA(), mv(x + s * (r + t / 2), y, 0));
};
export const archPath = (s: THREE.Path, x: number, y: number, r: number, sp: number) => { s.moveTo(x - r, y); s.lineTo(x + r, y); s.lineTo(x + r, y + sp); s.absarc(x, y + sp, r, 0, Math.PI, false); s.lineTo(x - r, y); };
export const rocks = (b: Batch, x: number, y: number, z: number, n: number, w: number, h: number, sd = 1) => { for (let i = 0; i < n; i++) { const u = hh(i, sd), a = hh(i, sd + 3) * 6.28, r = w * Math.sqrt(u), s = 0.16 + 0.17 * hh(i, sd + 5); b.add(new THREE.IcosahedronGeometry(s, 0), [vA(), vB(), glow("vsC", "#b8623e", 0.2)][i % 3], mv(x + r * Math.cos(a), y + s * 0.6 + h * (1 - u) * hh(i, sd + 7) ** 0.5, z + 0.6 * r * Math.sin(a))); } };
export const lamp3 = (b: Batch, x: number, y: number, z: number) => { b.add(cyl(0.02, 0.02, 0.4, 6), dark(), mv(x, y + 0.42, z)); b.add(cone(0.17, 0.13, 10), dark(), mv(x, y + 0.24, z)); b.add(cyl(0.1, 0.13, 0.28, 10), glow("lmp", "#ffe28a", 1.1), mv(x, y, z)); b.add(cyl(0.15, 0.15, 0.05, 10), dark(), mv(x, y - 0.16, z)); };
export function cobL() { return lam("cobL", () => ({ map: rep(cobbleHD(), 1, 1), color: "#ffe9cf" })); }

export const floorM = () => lam("plkM", () => ({ map: rep(planksHD(), 0.5, 0.5) })), cobQ = () => lam("cobQ", () => ({ map: rep(cobbleHD(), 14, 9), color: "#ffe9cf" })), cobU = () => lam("cobU", () => ({ map: rep(cobbleHD(), 1, 1), color: "#ffe9cf" }));
export const walnut = () => lam("walnut", () => ({ map: boardsHD("walnut", "#9a6440", 3) })), walnutD = () => lam("walnutd", () => ({ map: boardsHD("walnutd", "#6b4532", 3) })), pea = () => lam("peag", () => ({ color: "#5fb04a", emissive: "#5fb04a", emissiveIntensity: 0.2, side: THREE.DoubleSide })), peaI = () => glow("peai", "#f6dfa8", 0.3), seat = () => glow("seat", "#c23b55", 0.2), soil = () => glow("soil", "#8a5638", 0.16), leafG = () => glow("lfg", "#4f9a48", 0.12), marble = () => glow("marb", "#f4ead8", 0.22), wat = () => glow("wat", "#6fc4ee", 0.35), bulb = () => glow("bulb", "#fff0b0", 0.95);
/** cream bricks, long side along v */
export const wbT = () => ctex("wbT", 256, 256, (g) => { g.fillStyle = "#c9a988"; g.fillRect(0, 0, 256, 256); const C = ["#fff4e0", "#f9e6c8", "#fbeed6", "#f3dcb8"]; for (let i = 0; i < 6; i++) for (let j = -1; j < 4; j++) { g.fillStyle = C[(i * 3 + j * 5 + 9) % 4]; g.fillRect(i * 42.67 + 2.5, j * 85.33 + (i % 2) * 42.67 + 2.5, 37.6, 80); } });
export const wbk = (key: string, a: number, c: number, k = 0.34) => lit("wb" + key, () => rep(wbT(), a, c), k);
export const wheel = (b: Batch, x: number, y: number, z: number, r: number, m: THREE.Material, h: THREE.Material) => { b.add(new THREE.TorusGeometry(r - 0.05, 0.06, 10, 30), m, mv(x, y, z)); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 6; b.add(bar(V(x - (r - 0.05) * Math.cos(a), y - (r - 0.05) * Math.sin(a), z), V(x + (r - 0.05) * Math.cos(a), y + (r - 0.05) * Math.sin(a), z), 0.05), h); } b.add(cyl(0.1, 0.1, 0.18, 14).rotateX(Math.PI / 2), m, mv(x, y, z)); };
export const lampPost = (b: Batch, x: number, z: number, h = 3.4) => { b.add(cyl(0.05, 0.08, h, 10), dark(), mv(x, h / 2, z)); b.add(cyl(0.16, 0.2, 0.14, 12), dark(), mv(x, 0.07, z)); b.add(cyl(0.15, 0.1, 0.36, 10), bulb(), mv(x, h + 0.16, z)); b.add(cone(0.21, 0.2, 10), dark(), mv(x, h + 0.44, z)); };
export const picture = (bx: Bx, x: number, y: number, w: number, h: number, a: THREE.Material, z = -3.2) => { framed(bx, x, y, z, w, h, 0.12, gold(), a, false, 0.12); };

/** toothed wheel lying in the x/y plane, turning about z */
export const gear = (r: number, teeth: number, depth = 0.14, spokes = 5) => {
  const s = new THREE.Shape(), h = r * 0.09 + 0.02; for (let i = 0; i < teeth; i++) for (const [k, q] of [[0, r - h], [0.18, r + h], [0.5, r + h], [0.68, r - h]] as const) { const a = ((i + k) / teeth) * Math.PI * 2; if (i + k) s.lineTo(q * Math.cos(a), q * Math.sin(a)); else s.moveTo(q, 0); }
  s.closePath(); const r0 = r * 0.24, r1 = r * 0.76, g = 0.2;
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2 + g, b = ((i + 1) / spokes) * Math.PI * 2 - g, p = new THREE.Path(); p.absarc(0, 0, r1, a, b, false); p.absarc(0, 0, r0, b - 0.12, a + 0.12, true); p.closePath(); s.holes.push(p); }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -depth / 2);
};
/** one wedge of a round stair: inner and outer radius, angle it covers, thickness (top at y 0) */
export const stairStep = (r0: number, r1: number, angle: number, th: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, -angle / 2, angle / 2, false); s.absarc(0, 0, r0, angle / 2, -angle / 2, true); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2); };
