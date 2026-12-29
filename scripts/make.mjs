// One command for everything the computer can do alone. It looks what is there, does only what is new, does things at the
// same time where that works, tries again when something breaks, and says what comes next.
//   node scripts/make.mjs films/<name>          after the script: voice and word times. After the drawing: checks + pictures to look at
//   node scripts/make.mjs films/<name> --film   sound and film together, then the finished film is measured
//   --only "penny,late+6"  pictures at some words only     --scale 1  1080p, faster
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { execFileSync, spawn } from "node:child_process"; import { filmDir, root, spoken, stop, voiceFile, voiceKey } from "./common.mjs";
const USE = "use: node scripts/make.mjs films/<name> [--film] [--only words] [--scale 1]", args = process.argv.slice(2), dir = filmDir(args[0], USE), name = path.basename(dir), out = path.join(root, "out", name); fs.mkdirSync(out, { recursive: true });
const opt = (n, d) => { const i = args.indexOf("--" + n); return i < 0 ? d : args[i + 1] ?? d; }, has = (f) => fs.existsSync(path.join(dir, f)), read = (f) => (has(f) ? fs.readFileSync(path.join(dir, f)) : ""), t0 = Date.now();
const memo = path.join(out, "done.json"), done = fs.existsSync(memo) ? JSON.parse(fs.readFileSync(memo, "utf8")) : {}, sum = (...x) => x.reduce((h, v) => h.update(v ?? ""), createHash("sha1")).digest("hex").slice(0, 12), keep = (k, v) => { done[k] = v; fs.writeFileSync(memo, JSON.stringify(done)); };
/** runs one of the scripts; the text comes back, nothing is thrown */
const run = (what, script, ...a) => new Promise((r) => { const t = Date.now(), p = spawn(process.execPath, [script.includes("/") ? path.join(root, script) : path.join(root, "scripts", script), ...a], { cwd: script.includes("/") ? root : process.cwd() }); let text = ""; for (const s of [p.stdout, p.stderr]) s.on("data", (d) => { text += d; if (/render/.test(script)) process.stdout.write(d); }); p.on("close", (code) => { const sec = (Date.now() - t) / 1000; r({ what, ok: code === 0, text: text.trim(), sec }); }); });
/** the same, but a second time when it fails for a reason that is not the film's fault */
const sure = async (...a) => { const r = await run(...a); return r.ok || /mistake|never says|use:|missing|MISSING|code stopped/.test(r.text) ? r : (console.log(`${r.what} broke, trying once more ...`), run(...a)); };
const need = (r) => { if (!r.ok) stop(`${r.what} stopped:\n${r.text.slice(-1500)}`); return r; }, said = (r) => console.log(`${r.what}: ${r.sec.toFixed(0)} s`), FILM = dir, SHOW = "films/" + name;

// ---------- 1. the voice and when every word is spoken
const script = has("script.txt") ? read("script.txt") : "", sounds = fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a)$/i.test(f) && !f.startsWith("_")); let own = ["voice.mp3", "voice.wav", "voice.m4a"].find(has);
if (!own && sounds.length > 1) stop(`Which one is the voice? ${sounds.join(", ")}. Leave only that one in ${SHOW}.`);
if (!own && sounds.length) { own = "voice" + path.extname(sounds[0]).toLowerCase(); fs.renameSync(path.join(dir, sounds[0]), path.join(dir, own)); console.log(`Took ${sounds[0]} as the voice.`); }
const more = own ? sounds.filter((f) => has(f) && f.toLowerCase() !== own && !Buffer.from(read(f)).equals(Buffer.from(read(own)))) : []; if (more.length) stop(`${SHOW} has ${own} and also ${more.join(", ")}. Use the new one: node scripts/voice.mjs ${SHOW} --get "${path.join(dir, more[0])}" --again, then delete ${more[0]}. Not the voice? Move it away.`);
if (!script && !own) stop("Write script.txt and story.json first, see references/SCRIPT_GUIDE.md");
if (script && !own && !has("story.json")) stop("Write story.json too, see references/SCRIPT_GUIDE.md. No voice is made before the story is checked.");
if (script && has("story.json") && done.story !== sum(script, read("story.json"))) { const r = await run("Story check", "story.mjs", FILM); console.log(r.text.split("\n").filter((l) => !/^ok/.test(l)).join("\n")); if (!r.ok) stop("Fix the story first."); keep("story", sum(script, read("story.json"))); }
if (!own) { const r = await run("Voice", "voice.mjs", FILM, "--make"); if (!r.ok) { console.log("\n" + r.text); process.exit(3); } said(r); console.log(r.text); own = "voice.mp3"; } // one take and never by itself again: it costs credits
voiceFile(dir); fs.rmSync(path.join(out, "voice-asked.txt"), { force: true }); const heard = sum(spoken(script)), take = sum(read(own)); if (done.voiceFile !== take) { keep("voiceFile", take); keep("voiceWords", heard); } else if (done.voiceWords !== heard) console.log(`look  The words in script.txt changed after this voice was made. A new voice costs credits again, so ask the user first. Then: node scripts/voice.mjs ${SHOW} ${process.env.ELEVENLABS_API_KEY ? "--make" : "--get <link or file>"} --again`);
if (!has("words.json") || JSON.parse(read("words.json").toString()).of !== voiceKey(dir)) { const r = need(await sure("Word times", "hear.mjs", FILM)); said(r); console.log(r.text.split("\n").pop()); }
if (!has("plan.ts") || !has("film.ts")) {
  const W = JSON.parse(read("words.json").toString()).words, plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), n = {}, all = {}; for (const w of W) all[plain(w.w)] = (all[plain(w.w)] ?? 0) + 1;
  let line = ""; console.log("\nWords with their time. A word that comes more than once carries its number, use it like that in plan.ts:"); for (const w of W) { const k = plain(w.w); n[k] = (n[k] ?? 0) + 1; if (!line) line = w.a.toFixed(1).padStart(5) + "  "; line += (all[k] > 1 ? w.w.replace(/([^\p{L}\p{N}]*)$/u, `#${n[k]}$1`) : w.w) + " "; if (/[.!?]["']?$/.test(w.w)) { console.log(line); line = ""; } } if (line) console.log(line);
  console.log("\nNEXT: write plan.ts, sets.ts and film.ts, then run this again."); process.exit(0);
}

// ---------- 2. checks and pictures, all at the same time
const code = () => sum(...[path.join(root, "engine"), dir].flatMap((d) => fs.readdirSync(d).filter((f) => /\.ts$/.test(f)).sort().map((f) => fs.readFileSync(path.join(d, f)))), read("words.json")), types = async () => { if (done.types === code()) return { what: "Code check", ok: true, text: "", sec: 0 }; const r = await run("Code check", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "."); const mine = r.text.split("\n").filter((l) => /error TS/.test(l) && !(/^films\//.test(l) && !l.startsWith(SHOW + "/"))); if (!r.ok && /error TS/.test(r.text) && !mine.length) r.ok = true; /* another film is not finished: not our business */ if (r.ok) keep("types", code()); return r; };
const short = (r) => r.text.split("\n").filter((l) => /^(FAIL|look)|GOOD|NOT READY|Error|error|comes before|never says/.test(l)).map((l) => l.replace(/ Numbers do not.*/, "")).join("\n");
if (!args.includes("--film")) {
  const [ts, plan] = await Promise.all([types(), run("Plan check", "check.mjs", FILM, "--plan")]); if (!ts.ok) stop("The code has mistakes:\n" + ts.text.split("\n").slice(0, 12).join("\n")); console.log(short(plan)); if (/Error|never says|comes before/.test(plan.text)) process.exit(1);
  need(await sure("Pictures", "render.mjs", FILM, "--stills", opt("only", "stops"))); console.log(`\nNEXT: look at every sheet. Fix, run this again (--only "word,word+9" for some pictures). All good? node scripts/make.mjs ${SHOW} --film   (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(0);
}

// ---------- 3. the film: sound is made while the pictures are drawn
const wav = path.join(out, "sound.wav"), sk = sum(code(), read(own), fs.readFileSync(path.join(root, "scripts/sound.mjs"))), pictures = () => sure("Film", "render.mjs", FILM, "--scale", opt("scale", String(4 / 3)));
const sound = async () => { if (done.sound === sk && fs.existsSync(wav)) return { what: "Sound", ok: true, text: "", sec: 0 }; fs.rmSync(wav, { force: true }); const r = await sure("Sound", "sound.mjs", FILM); if (r.ok) keep("sound", sk); return r; };
const [ts, snd, first] = await Promise.all([types(), sound(), pictures()]); let film = first; need(film); need(snd);
if (fs.statSync(wav).mtimeMs > fs.statSync(path.join(out, "final.mp4")).mtimeMs) { film = need(await pictures()); film.sec += first.sec; } // the pictures were ready before the sound: join again
if (!ts.ok) console.log("The code check complains (the film is made all the same):\n" + ts.text.split("\n").slice(0, 6).join("\n"));
const mp4 = path.join(out, "final.mp4"), look = path.join(out, "look.jpg"), check = await run("Film check", "check.mjs", FILM); execFileSync("ffmpeg", ["-y", "-v", "error", "-i", mp4, "-vf", `fps=1,scale=180:-2,tile=12x${Math.ceil(JSON.parse(read("words.json").toString()).seconds / 12)}`, "-frames:v", "1", "-q:v", "3", look]);
console.log(`\n${short(check)}\nLook once more at out/${name}/look.jpg (one picture a second), then show out/${name}/final.mp4.   Sound ${snd.sec.toFixed(0)} s, film ${(film.sec / 60).toFixed(1)} min, all ${((Date.now() - t0) / 60000).toFixed(1)} min`); process.exit(check.ok ? 0 : 1);
