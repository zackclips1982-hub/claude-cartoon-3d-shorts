// Pictures and the finished film.
//   node scripts/render.mjs films/<name> --stills stops            one picture per camera stop, on sheets to look at
//   node scripts/render.mjs films/<name> --stills "penny,late+6,300"   pictures at words or frames
//   node scripts/render.mjs films/<name>                           the whole film -> out/<name>/final.mp4
//   options: --scale 1.3333 (film: 2K, 1 = 1080p)   --from late --to penny (redo only this part: words or frames, the earlier one first)
// One hidden Chrome window draws, ffmpeg writes. The film is made in pieces of 240 frames: a stopped render goes on
// where it was, pieces that did not change are kept, and when Chrome or the graphics chip gives up it starts again by itself.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { createHash } from "node:crypto"; import { execFileSync, spawn } from "node:child_process"; import { chrome, filmDir, load, loadFilm, root, stop } from "./common.mjs";
const USE = "use: node scripts/render.mjs films/<name> [--stills stops] [--from word --to word] [--scale 1]   (the folder needs film.ts)";
const args = process.argv.slice(2), dir = filmDir(args[0], USE), opt = (n) => { const i = args.indexOf("--" + n); if (i < 0) return undefined; const v = args[i + 1]; return v === undefined || v.startsWith("--") ? "" : v; };
const entry = ["film.ts", "film.tsx"].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f)); if (!entry) stop(USE); const browser = chrome(); if (!browser) stop("Google Chrome is missing. Run: node scripts/setup.mjs");
const name = path.basename(dir), out = path.resolve(opt("out") || path.join(root, "out", name)), PIECE = 240; fs.mkdirSync(out, { recursive: true });
const { plan, film } = await loadFilm(dir), when = (n) => { const v = opt(n); if (v === undefined) return undefined; const f = /^\d+$/.test(v) ? Number(v) : v ? film.at(v) : NaN; if (!Number.isFinite(f)) stop(`--${n} needs a frame or a word\n${USE}`); return f; };
const t0 = Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)), since = (t) => ((Date.now() - t) / 1000).toFixed(0) + " s", even = (v) => Math.round(v / 8) * 8;
// taking turns with other programs: GPU_TURN=<module> may export takeGpu(name) and freeGpu()
const gpu = process.env.GPU_TURN ? await load(path.resolve(process.env.GPU_TURN)) : null; let mine = false;
const take = async () => { if (gpu && !mine) { await gpu.takeGpu(name); mine = true; } }, free = () => { if (mine) { mine = false; gpu.freeGpu(); } };

// ---------- the page
const { build } = await import("esbuild"), bundle = await build({ entryPoints: [entry], bundle: true, write: false, format: "iife", target: "chrome120", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' }, nodePaths: [path.join(root, "node_modules")] }).catch((e) => stop("The film's code has a mistake:\n" + (e.errors ?? []).slice(0, 5).map((x) => `${x.location?.file}:${x.location?.line} ${x.text}`).join("\n")));
const code = bundle.outputFiles[0].text;

// ---------- the jobs
const jobs = [], want = opt("stills") === "" ? "stops" : opt("stills"), YUV = (w, h) => ["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", `${w}x${h}`, "-r", "30", "-i", "-"], TAGS = ["-bsf:v", "h264_metadata=video_full_range_flag=0:colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1"];
const wordAt = (f) => { const W = film.voice.words, i = W.findLastIndex((x) => Math.round(x.a * 30) <= f); return i < 0 ? "" : W[i].w.replace(/[^\p{L}\p{N}'-]/gu, "") + "+" + (f - Math.round(W[i].a * 30)); };
let after = () => {};
if (want) {
  const frames = want === "stops" ? film.stopFrames.map((f) => Math.min(film.total - 1, f + 5)) : want.split(",").map((x) => (/^\d+$/.test(x.trim()) ? Number(x) : film.at(x.trim()))), s = Number(opt("scale") || 1), w = even(1080 * s), h = even(1920 * s), n = frames.length, cols = Math.min(6, n), PER = 18;
  for (const f of fs.readdirSync(out)) if (/^(sheet\d+|still-\d+)\.jpg$/.test(f)) fs.rmSync(path.join(out, f), { force: true });
  jobs.push({ frames, w, h, tags: frames.map((f) => `${f}  ${wordAt(f)}`), args: [...YUV(w, h), "-filter_complex", `[0]scale=in_color_matrix=bt709:in_range=tv,format=rgb24,split[a][b];[a]scale=432:-2[one];[b]scale=330:-2,tile=${cols}x${Math.min(3, Math.ceil(n / cols))}[all]`, "-map", "[one]", "-q:v", "3", path.join(out, "still-%03d.jpg"), "-map", "[all]", "-q:v", "3", path.join(out, "sheet%d.jpg")] });
  after = () => { const rows = Math.ceil((n % PER) / cols), lastSheet = path.join(out, `sheet${Math.ceil(n / PER)}.jpg`); if (n > PER && rows && rows < 3) { execFileSync("ffmpeg", ["-y", "-v", "error", "-i", lastSheet, "-vf", `crop=iw:ih*${rows}/3:0:0`, "-q:v", "3", lastSheet + ".jpg"]); fs.renameSync(lastSheet + ".jpg", lastSheet); }
    for (let i = 0; i * PER < n; i++) console.log(`${path.relative(process.cwd(), path.join(out, `sheet${i + 1}.jpg`))}   frames ${frames.slice(i * PER, i * PER + PER).join(" ")}`); console.log(`${n} pictures in ${since(t0)}`); };
} else {
  const from = when("from") ?? (opt("to") !== undefined ? 0 : undefined), to = when("to") ?? from, s = Number(opt("scale") || 4 / 3), w = even(1080 * s), h = even(1920 * s), box = path.join(out, "pieces"), files = []; if (from !== undefined && to < from) stop(`--from ${opt("from") || 0} is at frame ${from}, --to ${opt("to")} is earlier, at frame ${to}. Put the earlier one first.`); fs.mkdirSync(box, { recursive: true });
  const { music, sounds, beds, airOff, ...picture } = plan; void [music, sounds, beds, airOff];
  // a piece is kept only while everything that makes its picture is the same (sound may change); --from/--to redoes just that part and trusts the rest
  const hash = createHash("sha1").update(JSON.stringify(picture, (_k, v) => (typeof v === "function" ? v.toString() : v))).update(fs.readFileSync(path.join(dir, "words.json")));
  for (const d of [path.join(root, "engine"), dir]) for (const f of fs.readdirSync(d).sort()) if (/\.tsx?$/.test(f) && f !== "plan.ts") hash.update(f).update(fs.readFileSync(path.join(d, f)));
  const times = createHash("sha1").update(fs.readFileSync(path.join(dir, "words.json"))).digest("hex").slice(0, 8); // a piece from another voice is never trusted
  const look = hash.digest("hex").slice(0, 12); for (const f of fs.readdirSync(box)) if (/^\d+\.mp4/.test(f) && parseInt(f) >= film.total) fs.rmSync(path.join(box, f), { force: true });
  for (let a = 0; a < film.total; a += PIECE) {
    const b = Math.min(film.total, a + PIECE) - 1, f = path.join(box, `${String(a).padStart(5, "0")}.mp4`); files.push(f);
    const size = `${a}-${b} ${w}x${h} ${times}`, key = `${size} ${look}`, had = fs.existsSync(f) && fs.existsSync(f + ".key") ? fs.readFileSync(f + ".key", "utf8") : "", inside = from !== undefined && b >= from && a <= to;
    if (had && !inside && (from !== undefined ? had.startsWith(size + " ") : had === key)) { fs.writeFileSync(f + ".key", key); console.log("keep", path.basename(f)); continue; }
    fs.rmSync(f, { force: true });
    jobs.push({ frames: Array.from({ length: b - a + 1 }, (_, i) => a + i), w, h, args: [...YUV(w, h), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", ...TAGS, "-movflags", "+faststart", f + ".part.mp4"], drop: f + ".part.mp4", ready: (sec) => { fs.renameSync(f + ".part.mp4", f); fs.writeFileSync(f + ".key", key); console.log(`frames ${a}-${b}: ${sec.toFixed(0)} s (${(sec / (b - a + 1)).toFixed(2)} s a picture)`); } });
  }
  after = () => {
    const list = path.join(box, "list.txt"), snd = path.join(out, "sound.wav"), has = fs.existsSync(snd); fs.writeFileSync(list, files.map((f) => `file '${path.basename(f)}'`).join("\n"));
    if (!has) console.log("No out/" + name + "/sound.wav yet: the film is silent. Run scripts/sound.mjs, then this again.");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, ...(has ? ["-i", snd] : []), "-map", "0:v", ...(has ? ["-map", "1:a", "-c:a", "aac", "-b:a", "256k"] : []), "-c:v", "copy", "-movflags", "+faststart", path.join(out, "final.mp4")]);
    console.log(`FILM out/${name}/final.mp4, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  };
}

// ---------- one page asks for work and sends pictures; ffmpeg writes them down
let cur = null, last = Date.now(), over, win = null, tries = 0; const finished = new Promise((r) => (over = r));
const home = fs.mkdtempSync(path.join(out, "_chrome")), tidy = () => { for (let i = 0; i < 12; i++) try { fs.rmSync(home, { recursive: true, force: true }); return; } catch { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } };
const quit = (text) => { cur?.enc.kill(); const w = win; win = null; w?.kill(); free(); tidy(); stop(text); };
const start = (job) => { const enc = spawn("ffmpeg", job.args, { stdio: ["pipe", "ignore", "pipe"] }); let err = ""; enc.stderr.on("data", (d) => (err += d)); enc.stdin.on("error", () => {}); return { job, enc, got: 0, t: Date.now(), end: new Promise((r) => enc.on("close", (c) => r(c ? err || "stopped" : ""))) }; };
const next = async () => {
  if (cur && cur.got === cur.job.frames.length) { cur.enc.stdin.end(); const err = await cur.end; if (err) quit("ffmpeg: " + err.slice(-600)); cur.job.ready?.((Date.now() - cur.t) / 1000); cur.job.done = true; tries = 0; cur = null; if (gpu) { free(); if (jobs.some((j) => !j.done)) await wait(2500); } }
  else if (cur) { cur.enc.kill(); await cur.end; if (cur.job.drop) fs.rmSync(cur.job.drop, { force: true }); cur = null; } // the page began again
  const job = jobs.find((j) => !j.done); if (!job) return null; await take(); last = Date.now(); cur = start(job); return { frames: job.frames, w: job.w, h: job.h, tags: job.tags };
};
const server = http.createServer(async (q, a) => {
  last = Date.now(); const body = async () => { const all = []; for await (const c of q) all.push(c); return Buffer.concat(all); }, send = (type, x) => { a.writeHead(200, { "content-type": type, "cache-control": "no-store" }); a.end(x); };
  try {
    if (q.url === "/") return send("text/html", '<!doctype html><meta charset="utf-8"><body><script src="/film.js"></script>'); if (q.url === "/film.js") return send("text/javascript; charset=utf-8", code);
    if (q.url === "/next") { await body(); const j = await next(); send("application/json", JSON.stringify(j)); last = Date.now(); if (!j) over(); return; }
    if (q.url === "/picture") { const px = await body(), c = cur; if (c) { c.got++; if (!c.enc.stdin.write(px)) await Promise.race([new Promise((r) => c.enc.stdin.once("drain", r)), c.end]); } return send("text/plain", ""); }
    if (q.url === "/lost") { await body(); send("text/plain", ""); return again("The graphics chip gave up"); }
    if (q.url === "/fail") { const t = (await body()).toString(); send("text/plain", ""); return quit("The film's code stopped:\n" + t.slice(0, 900)); }
    const file = path.normalize(path.join(root, decodeURIComponent(q.url))); if (q.url.startsWith("/node_modules/") && file.startsWith(path.join(root, "node_modules")) && fs.existsSync(file)) return send("application/octet-stream", fs.readFileSync(file));
    a.writeHead(404); a.end();
  } catch (e) { if (!a.headersSent) a.writeHead(500); a.end(); quit(String(e?.stack ?? e)); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const open = () => { last = Date.now(); const me = spawn(browser, ["--headless=new", "--use-gl=angle", "--ignore-gpu-blocklist", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--mute-audio", "--force-color-profile=srgb", "--force-device-scale-factor=1", `--user-data-dir=${home}`, ...(process.platform === "linux" ? ["--no-sandbox"] : []), `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" }); win = me; me.on("exit", () => { if (win === me) again("Chrome closed"); }); };
const again = (why) => { const old = win; win = null; old?.kill(); if (jobs.every((j) => j.done)) return; if (++tries > 3) quit(`${why} three times. Update Chrome and the graphics driver, then run this again: finished pieces are kept.`); console.log(`${why}. Starting again (${tries} of 3) ...`); setTimeout(open, 3000 * tries); };
const watch = setInterval(() => { if (win && cur && Date.now() - last > 180000) again("No picture for three minutes"); }, 5000);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => quit("Stopped. Run it again to go on."));
if (jobs.length) { open(); await finished; const w = win; win = null; w?.kill(); }
clearInterval(watch); free(); after(); server.close(); await wait(300); tidy(); process.exit(0);
