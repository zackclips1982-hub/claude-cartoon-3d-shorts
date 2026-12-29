// Finds out when every word is spoken.   node scripts/hear.mjs films/<name>
// Reads voice.wav or voice.mp3 (and script.txt for the right spelling), writes words.json. Runs on your computer, costs nothing.
// Needs whisper.cpp: the folder from  WHISPER=<folder>  or  ./whisper  (made by scripts/setup.mjs).
import fs from "node:fs"; import path from "node:path"; import { execFileSync, spawnSync } from "node:child_process"; import { filmDir, root, speechModel, voiceFile, voiceKey, WHISPER_EXE } from "./common.mjs";
const dir = filmDir(process.argv[2], "use: node scripts/hear.mjs films/<name>"), W = path.resolve(process.env.WHISPER ?? path.join(root, "whisper"));
const src = voiceFile(dir);
const exe = WHISPER_EXE.map((f) => path.join(W, f)).find((f) => fs.existsSync(f)); if (!exe) throw new Error(`whisper.cpp is not in ${W}. Run: node scripts/setup.mjs`);
const model = speechModel(W); if (!model) throw new Error(`No complete speech model (ggml-*.bin) in ${W}. Run: node scripts/setup.mjs words`);
const base = path.join(dir, "_hear"), wav = base + ".wav";
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav]);
const r = spawnSync(exe, ["-m", path.join(W, model), "-t", process.env.THREADS || "4", "-ml", "1", "-sow", "-ojf", "-dtw", model.slice(5, -4), "-l", process.env.SPEECH ?? "en", "-of", base, "-f", wav], { encoding: "utf8" });
if (!fs.existsSync(base + ".json")) { fs.rmSync(wav, { force: true }); throw new Error("whisper failed: " + (r.stderr || r.error?.message || "").slice(-600)); }
const buf = fs.readFileSync(wav), pcm = new Int16Array(buf.buffer.slice(buf.byteOffset + buf.indexOf("data") + 8)), seconds = pcm.length / 16000;
// loudness every 10 ms: a word after a pause starts exactly where the sound starts
const loud = Array.from({ length: Math.floor(pcm.length / 160) }, (_, i) => { let s = 0; for (let k = i * 160; k < i * 160 + 160; k++) s += (pcm[k] / 32768) ** 2; return Math.sqrt(s / 160); });
const top = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)], quiet = loud.map((v) => v < top * 0.035), starts = []; let run = 99;
quiet.forEach((q, i) => { if (q) run++; else { if (run >= 9) starts.push(i / 100); run = 0; } });
let words = JSON.parse(fs.readFileSync(base + ".json", "utf8")).transcription.map((t) => { const k = t.tokens.find((x) => !x.text.startsWith("[_") && x.t_dtw >= 0); return { w: t.text.trim(), a: k ? k.t_dtw / 100 - 0.05 : t.offsets.from / 1000 }; }).filter((t) => /[\p{L}\p{N}]/u.test(t.w));
const used = new Set(); let moved = 0;
for (const w of words) { const s = starts.filter((x) => !used.has(x) && Math.abs(x - w.a) < 0.22).sort((x, y) => Math.abs(x - w.a) - Math.abs(y - w.a))[0]; if (s !== undefined && words.filter((q) => Math.abs(q.a - s) < Math.abs(w.a - s)).length === 0) { w.a = s; used.add(s); moved++; } }
// spelling from the script: match both word lists, keep the times
const txt = path.join(dir, "script.txt"), key = (s) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, ""); let note = "";
if (fs.existsSync(txt)) {
  const S = fs.readFileSync(txt, "utf8").replace(/^\uFEFF/, "").replace(/\[[^\]]*\]/g, " ").replace(/[\u2018\u2019]/g, "'").split(/\s+/).filter((x) => key(x)), n = S.length, m = words.length, D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i && j ? 0 : i + j)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (key(S[i - 1]) === key(words[j - 1].w) ? 0 : 1));
  const time = Array(n).fill(null); let i = n, j = m; while (i && j) { if (D[i][j] === D[i - 1][j - 1] + (key(S[i - 1]) === key(words[j - 1].w) ? 0 : 1)) { time[--i] = words[--j].a; } else if (D[i][j] === D[i - 1][j] + 1) i--; else j--; }
  time.forEach((t, k) => { if (t !== null) return; const p = k ? time[k - 1] : 0; let q = k + 1; while (q < n && time[q] === null) q++; const e = q < n ? time[q] : seconds; for (let z = k; z < q; z++) time[z] = p + ((e - p) * (z - k + 1)) / (q - k + 1); });
  words = S.map((w, k) => ({ w, a: time[k] })); note = `, ${D[n][m]} of ${n} heard differently from the script`;
}
words.forEach((w, i) => { if (i && w.a <= words[i - 1].a) w.a = words[i - 1].a + 0.03; });
words = words.map((w, i) => { const next = i + 1 < words.length ? words[i + 1].a : seconds; let e = Math.round(next * 100) - 1; while (e > w.a * 100 + 5 && quiet[e]) e--; return { w: w.w, a: +w.a.toFixed(3), b: +Math.min(next, (e + 1) / 100).toFixed(3) }; });
for (const e of [".wav", ".json"]) fs.unlinkSync(base + e);
fs.writeFileSync(path.join(dir, "words.json"), `{"seconds":${(seconds + 0.25).toFixed(3)},"of":"${voiceKey(dir)}","words":[\n${words.map((w) => JSON.stringify(w)).join(",\n")}\n]}\n`);
console.log(`${path.basename(src)}: ${words.length} words in ${seconds.toFixed(1)} s (${(words.length / seconds).toFixed(2)} a second), ${moved} of ${starts.length} speech starts matched${note}`);
