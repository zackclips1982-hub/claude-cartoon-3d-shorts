// Six kinds of light. Change the light when the story changes: it is the cheapest way to make a film feel rich.
// The sun is camera-relative and stays put during one take: az = degrees from the view direction (0 = straight ahead, 90 = right,
// 180 = behind the lens), el = height. lit / shade / lift are linear colour factors (may exceed 1).
import type { LightName } from "./path";
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number; lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; charDim: number;
  fog: string; fogNear: number; fogFar: number; sunDisc: string; bias: number; normalBias: number; stars: number;
};
export type WorldLook = {
  sky: { c: string[]; e: number[] };   // five colours by height above the horizon (degrees)
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3; sat: number; cloud: string; grade: "day" | "golden";
};
const L = (o: Partial<LightPreset>): LightPreset => ({ az: 75, el: 48, lit: [1.5, 1.4, 1.22], shade: [0.27, 0.26, 0.36], lift: [0.04, 0.05, 0.1], lambert: 0.35, sideK: 0.84, term: 0.2,
  charTint: [1, 0.94, 0.92], charShade: 0.84, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.9, 0.96], charDim: 1, fog: "#a9c8ee", fogNear: 25, fogFar: 300, sunDisc: "#000000", bias: -0.00025, normalBias: 0.015, stars: 0, ...o });
export const LIGHTS: Record<LightName, LightPreset> = {
  day: L({ az: 122 }),
  golden: L({ az: 6, el: 9, lit: [1.5, 0.72, 0.28], shade: [0.17, 0.16, 0.32], lift: [0.04, 0.06, 0.17], sideK: 0.82, term: 0.07, charTint: [1, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.8, 0.95],
    fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e", bias: -0.0006, normalBias: 0.03 }),
  dawn: L({ az: 118, el: 18, lit: [1.35, 0.98, 0.88], shade: [0.2, 0.24, 0.42], lift: [0.03, 0.05, 0.12], charTint: [1, 0.86, 0.84], charDim: 0.96, fog: "#f0c3bd", fogNear: 30, fogFar: 320, bias: -0.0005, normalBias: 0.025 }),
  storm: L({ az: 118, el: 44, lit: [0.44, 0.54, 0.86], shade: [0.07, 0.1, 0.28], lift: [0.01, 0.02, 0.08], charTint: [0.8, 0.88, 1.08], charShade: 0.72, charDim: 0.8, sideTint: [0.74, 0.8, 1.04], fog: "#4763b8", fogNear: 14, fogFar: 190 }),
  night: L({ az: 125, el: 40, lit: [0.4, 0.5, 1.02], shade: [0.085, 0.1, 0.33], lift: [0.01, 0.015, 0.07], charTint: [0.8, 0.86, 1.12], charShade: 0.7, charDim: 0.72, sideTint: [0.7, 0.76, 1.06], fog: "#27348a", fogNear: 20, fogFar: 260, stars: 1 }),
  lamp: L({ az: 128, el: 46, lit: [0.92, 0.86, 0.84], shade: [0.2, 0.2, 0.32], lift: [0.02, 0.025, 0.06], charTint: [1, 0.95, 0.9], charShade: 0.8, charDim: 0.86, sideTint: [0.84, 0.8, 0.94], fog: "#3a2438", fogNear: 12, fogFar: 90, stars: 1 }),
};
const W = (o: Partial<WorldLook>): WorldLook => ({ sky: { c: ["#a9c8ee", "#86b2ea", "#5590dd", "#3a78d2", "#245fbe"], e: [0, 3, 8, 16, 40] },
  water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] }, bounce: [0, 0, 0], sat: 1.12, cloud: "#ffffff", grade: "day", ...o });
export const LOOK: Record<LightName, WorldLook> = {
  day: W({}),
  golden: W({ sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] }, water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    bounce: [0.04, 0.02, 0], cloud: "#ffc7a6", grade: "golden" }),
  dawn: W({ sky: { c: ["#ffd9b8", "#f7bfb6", "#c9a3cf", "#8d94d8", "#5a78c8"], e: [0, 4, 10, 20, 42] }, cloud: "#ffe0dc" }),
  storm: W({ sky: { c: ["#4a62b4", "#33479a", "#1f2d74", "#131c52", "#0a1034"], e: [0, 4, 11, 22, 45] }, water: { near: "#2348a8", mid: "#1d3c98", far: "#3554b4", crest: "#8fb6f2", trough: "#121f62", glint: "#cfe2ff", shade: [0.4, 0.46, 0.8] }, cloud: "#4a5aa0" }),
  night: W({ sky: { c: ["#33449c", "#28378a", "#1c2872", "#131b56", "#0b1038"], e: [0, 4, 11, 22, 45] }, water: { near: "#16286e", mid: "#132260", far: "#25378a", crest: "#7f97e0", trough: "#0a1240", glint: "#dfe8ff", shade: [0.36, 0.4, 0.8] }, cloud: "#3b478c" }),
  lamp: W({ sky: { c: ["#2b3580", "#222c70", "#19215c", "#111746", "#0a0e30"], e: [0, 4, 11, 22, 45] }, cloud: "#343d78", sat: 0.94 }),
};
const isC = (v: unknown): v is string => typeof v === "string" && v[0] === "#";
const hx = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixV = (a: unknown, b: unknown, k: number): unknown => {
  if (typeof a === "number") return a + ((b as number) - a) * k;
  if (isC(a) && isC(b)) { const x = hx(a), y = hx(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  if (Array.isArray(a)) return a.map((v, i) => mixV(v, (b as unknown[])[i], k));
  if (a && typeof a === "object") return Object.fromEntries(Object.entries(a).map(([n, v]) => [n, mixV(v, (b as Record<string, unknown>)[n], k)]));
  return k < 0.5 ? a : b;
};
/** the light between two presets */
export const lightMix = (a: LightName, b: LightName, k: number): { L: LightPreset; K: WorldLook } => (a === b || k >= 1 ? { L: LIGHTS[b], K: LOOK[b] } : k <= 0 ? { L: LIGHTS[a], K: LOOK[a] }
  : { L: mixV(LIGHTS[a], LIGHTS[b], k) as LightPreset, K: mixV(LOOK[a], LOOK[b], k) as WorldLook });
