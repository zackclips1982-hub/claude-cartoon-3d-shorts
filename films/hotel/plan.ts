// Why A Hotel Got Taller Every Day: camera, light and sound. Every stop lands on a spoken word.
import type { Plan } from "../../engine/path";

export const plan: Plan = {
  title: "Why A Hotel Got Taller Every Day",
  start: "day",
  stops: [
    // 1. hook: the hotel jumps up behind him in the first second
    { on: 0, place: "street", pos: [2.0, 1.25, 10.2], look: [0.5, 2.7, 0], fov: 50, blur: 0 },
    { on: "taller", pos: [-3.6, 0.6, 5.6], look: [-0.4, 1.5, -0.2], fov: 46, go: 20, blur: 0 },
    { on: "day", pos: [-0.6, 1.7, 11.2], look: [0.2, 2.5, 0], fov: 50, go: 16, blur: 0 },
    { on: "tell", pos: [0.95, 1.45, 9.5], look: [0.92, 1.3, 5.2], go: 18, blur: 6 },
    // 2. the steps
    { on: "Monday", pos: [4.8, 1.2, 5.4], look: [0, 1.05, 1.3], fov: 42, blend: 12, blur: 4 },
    { on: "steps", pos: [2.6, 1.7, 4.9], look: [0, 1.2, 0.6], go: 16, blur: 5 },
    { on: "Wednesday", light: "dawn", pos: [5.0, 1.0, 5.6], look: [0, 1.55, 1.2], fov: 46, blend: 12, blur: 3 },
    { on: "puffing", pos: [3.2, 2.0, 4.2], look: [0.05, 1.95, 0.5], go: 14, blur: 6 },
    // 3. the desk
    { on: "desk", place: "lobby", light: "lamp", pos: [-1.0, 1.75, 3.2], look: [1.3, 1.35, -1.2], fov: 44, blend: 12, blur: 4 },
    { on: "adding", pos: [-0.6, 1.6, 2.0], look: [0.5, 1.45, -0.6], go: 16, blur: 7 },
    { on: "man", pos: [1.15, 1.7, 0.75], look: [2.1, 1.48, -2.1], go: 16, blur: 6 },
    { on: "Perhaps", pos: [1.9, 1.5, -0.25], look: [2.1, 1.5, -2.1], go: 16, blur: 8 },
    { on: "sir", pos: [0.75, 1.5, 1.2], look: [0.42, 1.45, -0.6], go: 13, blur: 8 },
    { on: "breakfast#2", pos: [-1.2, 1.55, 5.9], look: [-2.05, 1.0, 0.7], fov: 46, go: 18, blur: 5 },
    // 4. he is shrinking
    { on: "morning", place: "street", light: "dawn", pos: [5.0, 1.4, 6.8], look: [2.4, 1.45, 0.6], fov: 46, blend: 12, blur: 3 },
    { on: "window", pos: [3.5, 1.1, 4.3], look: [2.45, 1.7, 0.5], fov: 44, go: 18, blur: 4 },
    { on: "above", pos: [2.8, 1.9, 3.7], look: [2.5, 1.75, 0.8], go: 16, blur: 7 },
    { on: "sure", pos: [2.2, 1.6, 3.0], look: [2.5, 1.3, 0.9], go: 14, blur: 8 },
    { on: "shrinking", pos: [2.9, 6.6, 5.6], look: [2.5, 0.6, 1.0], fov: 42, go: 16, blur: 2 },
    // 5. down into the cellar
    { on: "follows", place: "cellar", light: "lamp", pos: [0.6, 1.5, 0.1], look: [0, 1.9, 4.2], fov: 44, blend: 12, blur: 5 },
    { on: "cellar", pos: [0.35, 1.6, -0.1], look: [0, 1.6, 3.1], go: 22, blur: 7 },
    { on: "hundreds", pos: [0.55, 2.2, 4.9], look: [0, 1.0, -3.0], fov: 52, go: 18, bow: [0.4, 0.3], blur: 2 },
    { on: "crouching", pos: [-1.0, 1.35, 1.9], look: [-1.9, 0.95, -1.1], fov: 44, go: 17, blur: 5 },
    { on: "big", pos: [-0.6, 1.35, 1.3], look: [-1.5, 0.98, -0.6], fov: 42, go: 18, blur: 8 },
    { on: "Nobody#2", pos: [0.35, 1.55, -0.4], look: [0.0, 1.45, 2.3], go: 20, blur: 7 },
    { on: "blows", pos: [0.35, 1.6, 0.8], look: [0.0, 1.62, -1.6], go: 16, blur: 7 },
    { on: "turn", pos: [0.3, 2.15, 1.6], look: [0, 0.95, -3.4], fov: 54, go: 16, blur: 0 },
    // 6. upstairs nobody feels it
    { on: "feel", place: "open", light: "day", pos: [-1.9, 4.8, 4.6], look: [-2.7, 4.2, -1.2], fov: 44, blend: 12, blur: 3 },
    { on: "whole", pos: [2.6, 4.4, 21.5], look: [0, 3.2, -1], fov: 50, go: 22, blur: 0 },
    { on: "together", pos: [-4.0, 2.2, 18.5], look: [0, 3.0, -1], fov: 48, go: 20, blur: 0 },
    { on: "cup", pos: [1.0, 2.1, 1.7], look: [1.42, 1.68, -0.6], go: 18, blur: 8 },
    { on: "corner", pos: [6.8, 0.5, 11.5], look: [2.0, 2.2, -1], fov: 50, roll: -0.05, go: 18, blur: 0 },
    { on: "egg", pos: [1.0, 8.1, 7.0], look: [0.8, 7.5, -1.2], fov: 48, roll: 0.06, go: 14, blur: 2 },
    // 7. why
    { on: "why#2", place: "street", light: "day", pos: [-1.9, 1.7, 9.0], look: [-0.1, 1.9, 4.0], fov: 46, blend: 12, blur: 3 },
    { on: "city", pos: [10, 8.5, 21], look: [0, 1.6, 2], fov: 50, go: 22, blur: 0 },
    { on: "flat", pos: [2.6, 0.7, 9.4], look: [0.6, 0.45, 5.4], fov: 42, go: 22, blur: 4 },
    { on: "dirty", pos: [2.4, 1.0, 5.0], look: [3.95, 0.35, 1.9], go: 18, blur: 6 },
    { on: "nowhere", pos: [-0.5, 1.0, 8.3], look: [-1.75, 0.8, 5.3], go: 18, blur: 6 },
    { on: "building", pos: [-9.5, 4.6, 14.5], look: [-3, 1.4, 4], fov: 50, go: 22, blur: 0 },
    { on: "top", pos: [-5.0, 2.3, 13.2], look: [0.5, 1.6, 5], fov: 48, go: 20, blur: 0 },
    { on: "past", pos: [3.2, 3.3, 11.0], look: [0.1, 2.5, 0], fov: 48, go: 20, blur: 0 },
    { on: "bottom", light: "storm", pos: [0.7, 4.5, 4.6], look: [0, 1.15, 0.95], fov: 48, blend: 12, blur: 3, drift: 0.005 },
    // 8. up it goes, with everything in it
    { on: "goes", place: "open", light: "day", pos: [-3.4, 0.2, 9.4], look: [-1.2, 0.2, -1], fov: 46, blend: 12, blur: 0 },
    { on: "turn#2", pos: [1.3, -1.35, 2.6], look: [0.9, -1.6, -1.0], go: 18, blur: 6 },
    { on: "with", pos: [-1.9, 5.1, 4.6], look: [-2.7, 4.3, -1.2], fov: 44, go: 17, blur: 3 },
    { on: "piano", pos: [1.3, 8.2, 4.8], look: [2.4, 7.45, -1.2], fov: 44, go: 12, blur: 3 },
    { on: "soup", pos: [-1.7, 2.7, 3.2], look: [-2.75, 1.95, -0.9], fov: 44, go: 11, blur: 6 },
    { on: "inside+13", pos: [2.8, 3.6, 21], look: [0, 3.6, -1], fov: 50, go: 17, blur: 0 },
    // 9. the last day
    { on: "last", place: "lobby", light: "lamp", pos: [-0.9, 1.7, 2.9], look: [0.6, 1.3, -0.8], fov: 44, blend: 12, blur: 5 },
    { on: "bag", pos: [1.0, 1.5, 1.7], look: [0.5, 1.2, -0.4], go: 16, blur: 7 },
    { on: "steps#3", place: "street", light: "day", pos: [1.3, 3.4, 5.6], look: [0, 3.05, 0.6], fov: 44, blend: 12, blur: 4 },
    { on: "finds#2", pos: [1.0, 3.4, 6.0], look: [0.05, 3.05, 2.0], go: 18, blur: 5 },
    { on: "new#2", pos: [5.4, 5.6, 14.5], look: [0, 2.9, 2], fov: 50, go: 18, blur: 0 },
    { on: "be", pos: [2.3, 2.5, 12.6], look: [0.4, 3.1, 0], fov: 50, go: 18, blur: 0 },
  ],
  hits: [["gets", 1.3], ["taller", 1.3], ["every", 1.5], ["turn", 1.2], ["once+4", 0.8], ["crack", 1.8], ["very", 0.8], ["streets", 0.7], ["old", 0.7]],
  music: { mood: "bouncy", key: "F", bpm: 116, parts: [["start", 3], ["nobody", 1, "sneaky"], ["Monday", 2], ["asks", 1, "cosy"], ["skips", 2], ["morning", 2, "sneaky"], ["follows", 1, "sneaky"], ["hundreds", 2, "storm"], ["Nobody#2", 1, "sneaky"], ["turn", 3, "march"], ["feel", 2, "cosy"], ["Lift", 3, "storm"], ["why#2", 1, "cosy"], ["building", 3, "march"], ["bottom", 1, "sneaky"], ["goes", 2, "march"], ["beds", 3, "march"], ["last", 1, "cosy"], ["finds#2", 3, "grand"]] },
  sounds: [
    ["thud", "gets-1", -4], ["creak", "gets+4", -12], ["thud", "taller-1", -3], ["creak", "taller+4", -11], ["thud", "every-1", -2], ["creak", "every+5", -11], ["slide", "tell", -15, { pitch: 1.4 }], ["step", "front", -14], ["step", "steps.", -13], ["step", "he's", -12], ["step", "he's+5", -12], ["steam", "puffing", -13], ["thud", "puffing+8", -13],
    ["ding", "desk", -7], ["ding", "adding", -10, { pitch: 1.1 }], ["tick", "man", -13], ["tick", "even", -13], ["pop", "Perhaps", -13], ["sad", "sir+6", -12], ["boing", "breakfast#2", -11], ["swish", "skips", -12], ["pop", "window", -10, { pitch: 1.3 }], ["boing", "used", -11, { pitch: 1.2 }], ["boing", "peek", -11, { pitch: 1.3 }], ["ding", "above", -13, { pitch: 0.7 }], ["slide", "shrinking-4", -9, { pitch: 0.7 }],
    ["clink", "follows+2", -13], ["clink", "clinking-2", -7], ["clink", "clinking+8", -8, { pitch: 1.2 }], ["clink", "noise+3", -9, { pitch: 0.9 }], ["step", "down", -12], ["step", "down+6", -12], ["whoosh", "finds-4", -9], ["riser", "hundreds-20", -17], ["clunk", "big", -9], ["shine", "iron", -13], ["creak", "word", -14], ["tick", "Nobody#2+8", -14], ["squeak", "whistle-6", -5, { pitch: 2 }], ["squeak", "whistle-1", -6, { pitch: 2.2 }], ["clunk", "turn", -2], ["creak", "turn+4", -8], ["clunk", "once+5", -4], ["creak", "once+8", -9],
    ["whoosh", "whole-10", -10], ["ding", "cup", -10, { pitch: 1.5 }], ["shine", "tray", -14], ["creak", "corner", -6], ["riser", "crack-26", -14], ["crash", "crack", -3], ["crack", "crack-2", -4], ["crack", "open", -6], ["crack", "egg", -8, { pitch: 1 }], ["pop", "why#2", -12], ["whoosh", "city-6", -11], ["splash", "wet", -9], ["splash", "water", -10], ["boing", "nowhere", -13, { pitch: 0.7 }],
    ["thud", "building+2", -5], ["thud", "building+8", -6], ["thud", "streets+2", -5], ["thud", "streets+10", -6], ["thud", "top", -5], ["thud", "old", -6], ["ding", "door#1", -12], ["thunder", "bottom", -9], ["splash", "very", -4], ["sad", "hotel#5", -11], ["clunk", "goes", -5], ["clunk", "tiny", -7], ["clunk", "turn#2", -6], ["squeak", "beds", -13], ["ding", "piano", -9], ["ding", "piano+5", -10, { pitch: 1.25 }], ["ding", "piano+10", -10, { pitch: 1.5 }], ["clink", "soup", -9],
    ["ding", "last", -10], ["pop", "packs", -11], ["clunk", "bag", -8], ["bell", "steps#3", -12, { pitch: 1.4 }], ["shine", "brand", -9], ["whoosh", "exactly", -11], ["squeak", "air", -10, { pitch: 1.7 }], ["thud", "be", -5],
  ],
  beds: [["birds", 0, "Wednesday", -26], ["crowd", "tell-10", "Monday", -26], ["clock", "desk", "skips", -21], ["birds", "morning", "follows", -25], ["gears", "turn", "feel", -20], ["gears", "whole", "cup", -24], ["birds", "city", "building", -25], ["crowd", "building", "bottom", -24], ["rain", "bottom", "goes", -20], ["gears", "goes", "last", -21], ["birds", "steps#3", "end", -23], ["crowd", "finds#2", "end", -25]],
};
