// How high everything is at which moment. No three.js in here: places, people and camera all use the same numbers.
import { V3, ramp, pop, easeIn } from "../../engine/path";
type At = (on: string | number) => number;
export const ROAD = 1.8;
/** the street is shown on six different days; which one depends on the shot, so a blend never mixes two days */
export const dayOf = (start: number, at: At) => { const s = start + 12; return s < at("Monday") ? "hook" : s < at("Wednesday") ? "monday" : s < at("asks") ? "wednesday" : s < at("follows") ? "tall" : s < at("bottom") ? "works" : s < at("goes") ? "hole" : "last"; };
/** height of the front door above the old street */
export const doorUp = (f: number, start: number, at: At) => { const d = dayOf(start, at); if (d === "hook") return 0.12 + 0.38 * (pop(f - at("gets") + 2) + pop(f - at("taller") + 2) + pop(f - at("every") + 2)); return d === "monday" ? 0.4 : d === "wednesday" ? 1.08 : d === "tall" ? 1.25 : d === "works" ? 1.25 : d === "hole" ? 0.12 : ROAD; };
export const STEP = 0.18, RUN = 0.3;
/** a point on the front steps, n steps below the door */
export const onSteps = (n: number, up: number): V3 => [0, Math.max(0, up - STEP * Math.ceil(n)), 0.35 + RUN * n];
/** the open hotel: lift, slant and crack for a point in it */
export const openHotel = (f: number, start: number, at: At) => {
  if (start + 12 > at("goes")) return { up: 1.2 * Math.max(0, Math.min(1, (f - at("up#3") + 4) / 136)) + 0.02 * Math.sin(f * 0.8), slant: 0, crack: 0 };
  return { up: 0.45 * ramp(f, at("whole") - 6, at("together") + 14), slant: 0.085 * ramp(f, at("corner") - 6, at("faster") + 10), crack: 0.085 * easeIn((f - at("crack") + 5) / 9) + 0.01 * Math.sin(f * 0.9) * ramp(f, at("faster"), at("crack")) };
};
export const inHotel = (p: V3, o: ReturnType<typeof openHotel>): { p: V3; roll: number } => {
  const s = p[0] < 0 ? -1 : 1, a = -s * o.crack, x = p[0] * Math.cos(a) - p[1] * Math.sin(a), y = p[0] * Math.sin(a) + p[1] * Math.cos(a), X = x + 4.5;
  return { p: [X * Math.cos(o.slant) - y * Math.sin(o.slant) - 4.5, X * Math.sin(o.slant) + y * Math.cos(o.slant) + o.up, p[2]], roll: a + o.slant };
};
/** quarter turns of the big screws */
export const turned = (f: number, at: At) => ramp(f, at("turn") - 3, at("turn") + 9) + ramp(f, at("once") + 4, at("once") + 16) + Math.max(0, f - at("goes") + 6) * 0.05;
