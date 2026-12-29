// The Clock That Runs On Pennies: camera, light and sound. Every stop lands on a spoken word.
import type { Plan } from "../../engine/path";

export const plan: Plan = {
  title: "The Clock That Runs On Pennies",
  start: "lamp",
  stops: [
    // 1. hook: the odd thing is already happening in the first picture
    { on: 0, place: "works", pos: [0.35, 1.6, 2.75], look: [0.78, 1.38, 0], blur: 7 },
    { on: "famous", pos: [1.2, 1.56, 1.0], look: [1.2, 1.5, 0.12], go: 18, blur: 9 },
    { on: "clock", place: "city", light: "day", pos: [0, 26, 17.6], look: [0, 26, 2.9], blend: 10, blur: 0 },
    { on: "world+2", pos: [4.5, 5, 58], look: [0.6, 20, 0], fov: 48, go: 12, blur: 0 },
    { on: "pocket", place: "works", light: "lamp", pos: [2.5, 1.0, 2.5], look: [0.85, 0.95, 0], blend: 10, blur: 6 },
    // 2. the problem
    { on: "One", place: "city", light: "dawn", pos: [2.7, 1.45, 27.8], look: [-0.1, 1.55, 23], fov: 42, blend: 12, blur: 5 },
    { on: "clock#2", pos: [6, 23.5, 21], look: [0, 25.6, 2.9], fov: 44, go: 26, bow: [-3, 2], blur: 0 },
    { on: "late", pos: [3.0, 24.8, 12.7], look: [0.1, 26, 2.9], fov: 42, go: 12, blur: 0 },
    { on: "blink", pos: [1.0, 1.5, 25.4], look: [0.35, 1.42, 23.4], fov: 38, go: 16, blur: 8 },
    { on: "city", pos: [-4.2, 3.0, 31.5], look: [0.1, 1.6, 22], fov: 40, go: 17, blur: 3 },
    // 3. up the stairs, in one flight
    { on: "climbs", place: "stairs", light: "day", pos: [1.0, 4.9, 6.8], look: [0, 3.7, 0.4], fov: 44, blend: 12, blur: 3 },
    { on: "steps", pos: [-1.3, 16.0, 6.2], look: [0.1, 14.6, 0.5], fov: 44, go: 18, bow: [2, 0], blur: 3 },
    // 4. the wrong idea, twice
    { on: "machine", place: "works", light: "lamp", pos: [-2.9, 2.5, 1.3], look: [-2.5, 2.05, -2.2], fov: 48, blend: 12, blur: 4, drift: 0.005 },
    { on: "helper", pos: [-0.45, 1.5, 3.5], look: [-1.5, 1.25, 0.3], go: 16, blur: 6 },
    { on: "bigger", pos: [0.0, 1.4, 5.9], look: [-1.35, 1.75, 0], fov: 44, go: 10, blur: 4 },
    // 5. the right idea: follow the penny
    { on: "keeper#2", pos: [0.2, 1.55, 2.5], look: [0.85, 1.36, 0], go: 16, blur: 7 },
    { on: "penny", pos: [0.85, 1.6, 1.75], look: [1.1, 1.46, 0.08], go: 15, blur: 9 },
    { on: "pendulum", pos: [0.42, 1.85, 1.25], look: [0.05, 1.42, -0.4], go: 22, blur: 7 },
    { on: "weight", pos: [0.6, -1.3, 5.3], look: [0.62, -1.85, -0.55], fov: 48, go: 26, blur: 3 },
    // 6. how it works
    { on: "coin", pos: [0.3, 1.72, 0.75], look: [0, 1.44, -0.4], go: 24, blur: 9 },
    { on: "balance", pos: [0.3, -0.4, 2.1], look: [-0.06, -0.72, -0.4], go: 20, blur: 6 },
    { on: "swings", pos: [-0.4, 1.75, 6.0], look: [-0.02, 1.5, -0.1], fov: 44, go: 24, blur: 3 },
    { on: "penny#2", pos: [-0.35, 1.75, 0.9], look: [0, 1.44, -0.4], go: 18, blur: 9 },
    { on: "clock#3", place: "city", light: "day", pos: [-2.2, 25.4, 10.4], look: [0, 26, 2.9], blend: 12, blur: 0 },
    { on: "half", pos: [-0.9, 27.3, 6.8], look: [0.05, 27.0, 2.9], go: 14, blur: 0 },
    // 7. too much of a good thing
    { on: "Too", place: "works", light: "lamp", pos: [0.3, 1.5, 3.7], look: [0.55, 1.35, -0.2], fov: 42, blend: 12, blur: 5 },
    { on: "never", pos: [-0.7, 1.5, 2.9], look: [-0.95, 1.3, 0.2], go: 18, bow: [-0.6, 0], blur: 7 },
    { on: "pour", pos: [0.5, 1.85, 4.0], look: [-0.5, 1.5, 0], go: 14, blur: 4 },
    { on: "whole#2", place: "city", light: "storm", pos: [3.2, 24.4, 11.5], look: [0, 26, 2.9], fov: 44, roll: 0.1, blend: 10, drift: 0.012, blur: 0 },
    // 8. calm, and back to the first picture
    { on: "And#3", light: "golden", lightIn: 24, pos: [9, 14, 42], look: [0, 22, 0], fov: 46, go: 30, blur: 0, drift: 0.003 },
    { on: "stays", pos: [0.9, 0.6, 25.6], look: [0.11, 3.45, 20], fov: 56, go: 36, blur: 0 },
    { on: "With#2", place: "works", light: "lamp", pos: [0.42, 1.6, 2.95], look: [0.8, 1.4, 0], blend: 12, blur: 7 },
  ],
  hits: [["hammer#2+9", 1.6], ["piano+5", 1.8], ["half", 0.8], ["whole#2+4", 1], ["whole#2+12", 1.4], ["jar.", 1.6]],
  music: { mood: "sneaky", key: "D", bpm: 108, parts: [["start", 2], ["One", 2, "cosy"], ["climbs", 3, "bouncy"], ["machine", 2], ["keeper#2", 1], ["weight", 2], ["coin", 1, "cosy"], ["swings", 2, "cosy"], ["Too", 2], ["never", 1], ["whole#2", 3, "storm"], ["And#3", 2, "grand"], ["With#2", 2]] },
  sounds: [
    ["shine", "fixing", -14], ["coins", "pocket-2", -9], ["sad", "late.", -13], ["tick", "blink,", -9, { pitch: 1.3 }], ["clink", "watches", -11], ["clink", "watches+4", -13, { pitch: 1.2 }], ["clink", "watches+7", -14, { pitch: 0.9 }],
    ["whoosh", "hundreds-6", -9], ["pop", "hammer", -9], ["pop", "bigger", -8, { pitch: 0.6 }], ["thud", "hammer#2+9", -2], ["creak", "hammer#2+14", -14],
    ["swish", "pulls", -11], ["shine", "penny", -11], ["coin", "pendulum-2", -7], ["whoosh", "swinging-4", -9], ["slide", "piano-12", -12], ["crash", "piano+5", -6], ["thud", "piano+5", -3], ["ding", "piano+12", -14, { pitch: 0.6 }],
    ["shine", "balance", -12], ["riser", "swings-40", -17], ["clink", "penny#2", -9], ["clunk", "half", -4], ["ding", "second", -13], ["squeak", "fast", -10], ["coin", "takes+4", -8, { pitch: 1.15 }], ["pop", "back", -12],
    ["squeak", "never", -13, { pitch: 0.8 }], ["coins", "pour", -5], ["coins", "pour+9", -6], ["thunder", "whole#2", -5], ["bell", "whole#2+5", -9, { pitch: 1.5 }], ["bell", "whole#2+12", -9, { pitch: 1.6 }], ["bell", "whole#2+19", -9, { pitch: 1.4 }], ["bell", "time-1", -7, { pitch: 0.75 }], ["swish", "spare-3", -12], ["coin", "change+3", -7],
  ],
  beds: [["gears", 0, "famous+8", -21], ["birds", "One", "climbs", -27], ["crowd", "city-6", "climbs", -25], ["gears", "machine", "weight", -23], ["clock", "swings", "clock#3", -19], ["gears", "Too", "whole#2", -21], ["wind", "whole#2", "And#3+16", -17], ["birds", "that#2", "With#2", -28], ["gears", "With#2", "end", -22]],
};
