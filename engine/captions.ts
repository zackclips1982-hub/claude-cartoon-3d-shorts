// One or two spoken words at a time, white with a black edge, at 70 % of the height. No animation: they simply change.
import type { Voice } from "./path";

/** the strip of the picture (1080x1920) that belongs to the captions; mid = middle of the words, seen from the top of the strip */
export const CAPTION = { top: 1236, height: 300, mid: 115.7 };
const FONT = '900 76px "Libre Franklin", "Arial Black", sans-serif', FILES = "/node_modules/@fontsource/libre-franklin/files/libre-franklin-";
export const loadCaptionFont = async () => {
  const faces = [["latin-ext", "U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF"], ["latin", "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122"]].map(([n, unicodeRange]) => new FontFace("Libre Franklin", `url(${FILES}${n}-900-normal.woff2)`, { weight: "900", unicodeRange }));
  for (const f of faces) document.fonts.add(await f.load().catch(() => f));
};
export type Caption = { a: number; b: number; text: string };
/** short words share a caption; a sentence end or a pause always starts a new one */
export const captionsOf = (v: Voice, fps: number): Caption[] => {
  const out: Caption[] = [], W = v.words; let i = 0;
  while (i < W.length) {
    let n = 1; while (n < 3 && i + n < W.length) { const last = W[i + n - 1], next = W[i + n], len = W.slice(i, i + n + 1).map((w) => w.w).join(" ").length; if (/[.!?,;:]["']?$/.test(last.w) || next.a - last.b > 0.18 || len > 11 || next.b - W[i].a > 0.75) break; n++; }
    out.push({ a: Math.round(W[i].a * fps) - 2, b: 0, text: W.slice(i, i + n).map((w) => w.w).join(" ") }); i += n;
  }
  out.forEach((c, k) => { const end = Math.round(W.filter((w) => Math.round(w.a * fps) - 2 < (out[k + 1]?.a ?? 1e9)).at(-1)!.b * fps) + 8; c.b = Math.min(out[k + 1]?.a ?? 1e9, end); }); return out;
};
/** tag = small note under the words, only on pictures for checking */
export const drawCaption = (canvas: HTMLCanvasElement, text: string, tag = "") => {
  const g = canvas.getContext("2d")!, s = canvas.width / 1080; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(s, 0, 0, s, 0, 0); g.textAlign = "center"; g.lineJoin = "round";
  if (text) {
    g.font = FONT; g.letterSpacing = "-0.76px"; const m = g.measureText(text), y = CAPTION.mid + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 6 * s; g.shadowOffsetY = 5 * s; g.strokeStyle = "#000"; g.lineWidth = 20; g.strokeText(text, 540, y); g.shadowColor = "transparent"; g.fillStyle = "#fff"; g.fillText(text, 540, y);
  }
  if (tag) { g.font = "700 40px Arial, sans-serif"; g.letterSpacing = "0px"; g.strokeStyle = "#000"; g.lineWidth = 9; g.strokeText(tag, 540, 270); g.fillStyle = "#ffe14d"; g.fillText(tag, 540, 270); }
};
