// Small helpers shared by the scripts.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { registerHooks } from "node:module"; import { fileURLToPath, pathToFileURL } from "node:url";
export const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
/** the voice of every film: ElevenLabs with these settings. Liam is a default voice that ElevenLabs ends on 31 December 2026, Lawrence is the replacement it names. words = how many the voice says in a second */
export const VOICE = {
  who: [{ name: "Liam", full: "Liam — Energetic, Social Media Creator", id: "TX3LPaxmHKxFdv7VOQHJ" }, { name: "Lawrence", full: "Lawrence - Bright and Informative", id: "ktkP7Nsj67dw2zcplQYt" }],
  model: "eleven_v4", modelName: "Eleven v4", format: "mp3_44100_128", words: 2.65,
};
/** the words that are heard: the script without its [emotion tags] */
export const spoken = (text) => String(text).replace(/^\uFEFF/, "").replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
/** tells which voice file and which words belong to words.json */
export const voiceKey = (dir) => { const f = path.join(dir, "script.txt"); return createHash("sha1").update(fs.readFileSync(voiceFile(dir))).update(fs.existsSync(f) ? spoken(fs.readFileSync(f, "utf8")) : "").digest("hex").slice(0, 12); };
export const stop = (text) => { console.error(text); process.exit(1); };
/** films/<name>, seen from where you are or from the skill's folder */
export const filmDir = (arg, use) => { if (!arg || arg.startsWith("--")) stop(use); const here = path.resolve(arg), dir = fs.existsSync(here) ? here : path.resolve(root, arg); if (!fs.existsSync(dir)) stop(`There is no folder ${arg}\n${use}`); return dir; };
export const load = (file) => import(pathToFileURL(file).href);
/** plan.ts may import small helpers the same way as the other film files, without ".ts" */
export const loadFilm = async (dir) => {
  registerHooks({ resolve(s, c, next) { try { return next(s, c); } catch (e) { if (/^\.\.?\//.test(s)) return next(s + ".ts", c); throw e; } } });
  for (const f of ["plan.ts", "words.json"]) if (!fs.existsSync(path.join(dir, f))) stop(`${f} is missing in ${dir}${f === "words.json" ? ". Run scripts/hear.mjs first." : ""}`);
  const W = JSON.parse(fs.readFileSync(path.join(dir, "words.json"), "utf8")); if (["voice.wav", "voice.mp3", "voice.m4a"].some((f) => fs.existsSync(path.join(dir, f))) && W.of !== voiceKey(dir)) stop("The voice or the words changed after the word times were made. Run: node scripts/make.mjs films/" + path.basename(dir));
  const { makeFilm } = await load(path.join(root, "engine", "path.ts")), { plan } = await load(path.join(dir, "plan.ts"));
  return { plan, film: makeFilm(plan, W) };
};
export const voiceFile = (dir) => { const all = ["voice.wav", "voice.mp3", "voice.m4a"].filter((f) => fs.existsSync(path.join(dir, f))); if (!all.length) stop(`No voice.wav, voice.mp3 or voice.m4a in ${dir}`); if (all.length > 1) stop(`Two voices in ${dir}: ${all.join(" and ")}. Move one away.`); return path.join(dir, all[0]); };
export const chrome = () => [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((f) => f && fs.existsSync(f)) ?? null;
export const WHISPER_EXE = ["Release/whisper-cli.exe", "build/bin/Release/whisper-cli.exe", "build/bin/whisper-cli", "whisper-cli.exe", "main.exe", "main"];
/** a complete speech model in the whisper folder, or null */
export const speechModel = (W) => { const ok = (f) => { const n = fs.statSync(path.join(W, f)).size; return f === "ggml-base.en.bin" ? n === 147964211 : n > 3e7; }; return fs.existsSync(W) ? fs.readdirSync(W).find((f) => /^ggml-.*\.bin$/.test(f) && ok(f)) ?? null : null; };
