// What does this computer still need?
//   node scripts/setup.mjs            only looks, downloads nothing
//   node scripts/setup.mjs all        gets the word listener (whisper.cpp + small English model, about 150 MB) into ./whisper
import fs from "node:fs"; import path from "node:path"; import { execFileSync, spawnSync } from "node:child_process"; import { chrome as findChrome, root, speechModel, WHISPER_EXE } from "./common.mjs";
const job = process.argv[2], W = path.resolve(process.env.WHISPER ?? path.join(root, "whisper"));
const runs = (cmd, a = ["-version"]) => { const r = spawnSync(cmd, a, { encoding: "utf8" }); return r.status === 0 ? (r.stdout || r.stderr).split("\n")[0].trim().slice(0, 60) : null; };
const chrome = findChrome();
const program = () => WHISPER_EXE.some((f) => fs.existsSync(path.join(W, f))), [maj, min] = process.versions.node.split(".").map(Number);
// Claude Code can say which plan is signed in. Only the plan's name is read, nothing else is shown or kept.
const plan = () => { const r = spawnSync("claude auth status", { encoding: "utf8", shell: true, timeout: 20000 }); try { const o = JSON.parse(r.stdout); return o.subscriptionType ? String(o.subscriptionType).toLowerCase() : /key|bedrock|vertex|foundry/i.test(`${o.authMethod} ${o.apiProvider}`) ? "api" : null; } catch { return null; } }, PLAN = plan(), NO_PLAN = "This skill needs Claude Pro or higher (Pro, Max, Team, Enterprise). This account is on the free plan: claude.com/pricing";
if (PLAN === "free") { console.error(NO_PLAN); process.exit(2); }
const install = { win32: "winget install Gyan.FFmpeg", darwin: "brew install ffmpeg", linux: "sudo apt install ffmpeg" }[process.platform] ?? "see ffmpeg.org";
/** gets one file; goes on where it stopped and tries four times */
const fetchTo = async (url, file, bytes) => {
  const part = file + ".part";
  for (let k = 1; ; k++) try {
    const at = fs.existsSync(part) ? fs.statSync(part).size : 0; if (at !== bytes) { const r = await fetch(url, at ? { headers: { range: `bytes=${at}-` } } : {}); if (!r.ok) throw new Error(`${r.status} ${url}`); const f = fs.createWriteStream(part, { flags: at && r.status === 206 ? "a" : "w" }); for await (const c of r.body) if (!f.write(c)) await new Promise((x) => f.once("drain", x)); await new Promise((x) => f.end(x)); }
    if (fs.statSync(part).size !== bytes) { if (fs.statSync(part).size > bytes) fs.rmSync(part); throw new Error("The download broke off"); } fs.renameSync(part, file); return;
  } catch (e) { if (k > 3) { console.error(`${e.message}. Check the internet and run this again, it goes on where it stopped.`); process.exit(1); } console.log(`${e.message}. Once more ...`); await new Promise((x) => setTimeout(x, 3000 * k)); }
};
if (job === "all" || job === "words") {
  if (program() && speechModel(W)) { console.log("Word listener is here already."); process.exit(0); }
  fs.mkdirSync(W, { recursive: true }); console.log("Getting the word listener (about 150 MB) ...");
  if (!program()) {
    if (process.platform === "win32") { const zip = path.join(W, "whisper.zip"); await fetchTo("https://github.com/ggml-org/whisper.cpp/releases/download/v1.7.6/whisper-bin-x64.zip", zip, 3675974); execFileSync(path.join(process.env.SystemRoot ?? "C:/Windows", "System32", "tar.exe"), ["-xf", zip, "-C", W]); fs.rmSync(zip); }
    else { const src = path.join(W, "src"); fs.rmSync(src, { recursive: true, force: true }); execFileSync("git", ["clone", "--depth", "1", "--branch", "v1.7.6", "https://github.com/ggml-org/whisper.cpp.git", src], { stdio: "inherit" }); execFileSync("cmake", ["-S", src, "-B", path.join(W, "build"), "-DCMAKE_BUILD_TYPE=Release"], { stdio: "inherit" }); execFileSync("cmake", ["--build", path.join(W, "build"), "-j", "4", "--target", "whisper-cli"], { stdio: "inherit" }); }
  }
  if (!speechModel(W)) await fetchTo("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin", path.join(W, "ggml-base.en.bin"), 147964211);
  if (!program() || !speechModel(W)) { console.error(`The word listener is not complete. Delete ${W} and run this again.`); process.exit(1); } console.log("Word listener ready.");
} else {
  const rows = [
    ["Claude Pro or higher", PLAN === "api" ? "paid API access" : PLAN, "could not be read here. You need a paid plan: claude.com/pricing", false],
    ["Node.js 22.18 or newer", maj > 22 || (maj === 22 && min >= 18) ? process.version : null, "nodejs.org, the LTS version", true],
    ["ffmpeg", runs("ffmpeg") && runs("ffprobe"), install, true], ["Google Chrome", chrome, "google.com/chrome (or set CHROME=<path>)", true],
    ["packages", fs.existsSync(path.join(root, "node_modules", "three")) && fs.existsSync(path.join(root, "node_modules", "esbuild")) ? "installed" : null, `${process.platform === "win32" ? "npm.cmd" : "npm"} install   (in this folder, about 70 MB)`, true],
    ["word listener", program() && speechModel(W) ? W : null, "node scripts/setup.mjs all   (about 150 MB, once)", true],
    ["ElevenLabs key (you may also connect)", process.env.ELEVENLABS_API_KEY ? "found, one take is made for each film" : null, "not needed when ElevenLabs is connected in Claude, or when you make the voice yourself", false],
  ]; let miss = 0; for (const [what, has, how, must] of rows) { if (!has && must) miss++; console.log(`${has ? "ok     " : must ? "MISSING" : "-      "}  ${what.padEnd(38)} ${has ? has : "-> " + how}`); }
  console.log(miss ? `\n${miss} thing(s) missing. The word listener: node scripts/setup.mjs all` : "\nEverything needed is here. For the voice ask the user: connect ElevenLabs, or make it by hand? See SKILL.md."); process.exit(miss ? 1 : 0);
}
