// The voice of a film comes from ElevenLabs, always with the settings in VOICE (common.mjs).
//   node scripts/voice.mjs films/<name>               the voice sheet: settings and script, ready to copy (also in out/<name>/voice-sheet.md)
//   node scripts/voice.mjs films/<name> --make        makes voice.mp3 with your own ElevenLabs key: ONE take, it uses your credits
//   node scripts/voice.mjs films/<name> --get <mp3>   puts a finished MP3 into the film's folder: a link from the ElevenLabs connector, or a file on this computer
//   --again   replaces a voice that is there already
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { filmDir, root, spoken, stop, VOICE } from "./common.mjs";
const args = process.argv.slice(2), USE = "use: node scripts/voice.mjs films/<name> [--make | --get <link or file>] [--again]", dir = filmDir(args[0], USE), name = path.basename(dir), out = path.join(root, "out", name), SHOW = "films/" + name;
const GET = args.includes("--get"), MAKE = args.includes("--make"), file = path.join(dir, "script.txt"), written = fs.existsSync(file); if (!written && !GET) stop(`script.txt is missing in ${SHOW}`);
const script = written ? fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").trim() : "", words = spoken(script).split(" ").filter(Boolean).length, [liam, next] = VOICE.who, again = args.includes("--again");
const there = ["voice.mp3", "voice.wav", "voice.m4a"].filter((f) => fs.existsSync(path.join(dir, f))), tags = [...new Set(script.match(/\[[^\]]*\]/g) ?? [])];
const time = (s) => { const n = Math.round(s), m = Math.floor(n / 60); return `${m ? `${m} minute${m > 1 ? "s" : ""} ` : ""}${n % 60} seconds`; };
if (!words && !GET) stop("script.txt is empty"); if (/[\uFFFD\0]/.test(script)) stop("script.txt is not saved as UTF-8, some letters are broken. Save it again as UTF-8. Nothing was made."); fs.mkdirSync(out, { recursive: true });

const sheet = `| Setting | Details |
|---|---|
| Voice | ${liam.full} |
| Model | ${VOICE.modelName} |
| Duration | about ${time(words / VOICE.words)} (it follows from the script) |
| Language | American English |
| Audio quality | 128 kbps, 44.1 kHz |
| Format | MP3 |
| Generations | 1 |
| Script | exactly as below, nothing changed |
| Emotion tags | ${tags.map((t) => "`" + t + "`").join(" ") || "none"} |

No Liam in your list? ElevenLabs ends him on 31 December 2026. Take "${next.full}", the replacement that ElevenLabs names.

SCRIPT, copy all of it with the words in brackets:

${script}
`;
const ask = `THIS FILM NEEDS ITS VOICE. Two ways:

A. CONNECT ELEVENLABS, then the voice is made automatically (one take for each film, with your own credits):
   in the Claude app open Settings > Connectors, choose ElevenLabs, press Connect and sign in.
   Then come back to the chat and say "go on".
   Or with a key: set ELEVENLABS_API_KEY on your computer, see references/SETUP.md. Never paste a key into the chat.
B. MAKE IT YOURSELF at elevenlabs.io (Text to Speech) with the settings and the script below.
   Give the MP3 to Claude in the chat, or put it into this folder and say "go on":
   ${dir}
   (By hand: node scripts/make.mjs ${SHOW})

${sheet}`;

const tmp = path.join(out, "_voice.part"), asked = path.join(out, "voice-asked.txt"), KEY = process.env.ELEVENLABS_API_KEY?.trim();
const free = () => { if (there.length && !again) stop(`There is a ${there[0]} already. Add --again to replace it.`); if (spawnSync("ffprobe", ["-version"]).error) stop("ffmpeg is not found. Install it, close Claude and open it again. Nothing was made."); };
/** puts a new sound file in its place. A take is never deleted: when something is wrong with it, it stays in out/<name>, and so does an older voice */
const put = (end) => {
  const take = path.join(out, `take-${Date.now()}${end}`); fs.renameSync(tmp, take);
  const kept = (why) => stop(`${why}\nThe file is kept, do not make a new take: ${take}\nThen: node scripts/voice.mjs ${SHOW} --get "${take}" --again`);
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", take], { encoding: "utf8" }), sec = Number(r.stdout); if (r.error) kept("ffprobe (it comes with ffmpeg) did not start."); if (!(sec > 3)) kept("This does not look like a complete sound file. Listen to it.");
  try { for (const f of there) fs.renameSync(path.join(dir, f), path.join(out, `before-${Date.now()}-${f}`)); fs.renameSync(take, path.join(dir, "voice" + end)); } catch (e) { kept(`The voice could not be put into ${SHOW} (${e.code}). Is the old one open in a player? Close it.`); }
  fs.rmSync(asked, { force: true }); return `voice${end}: ${sec.toFixed(1)} s${words ? `, ${(words / sec).toFixed(2)} words a second` : ""}`;
};

if (GET) {
  const from = args[args.indexOf("--get") + 1]; if (!from || from.startsWith("--")) stop(USE); free();
  if (/^https?:/i.test(from)) {
    const u = new URL(from); if (u.protocol !== "https:" || !/(^|\.)(elevenlabs\.io|elevenlabsusercontent\.com)$/.test(u.hostname)) stop("Only links from ElevenLabs are fetched. Save the file yourself and give its path.");
    const r = await fetch(u).catch(() => null); if (!r?.ok) stop(`The link does not work${r ? ` (${r.status})` : ""}. ElevenLabs links end after about two hours: ask for a new link to the same take, do not make a new one.`);
    const got = await r.arrayBuffer().catch(() => stop("The download broke off. Run the same command again, it costs nothing.")); fs.writeFileSync(tmp, Buffer.from(got)); console.log(put(".mp3"));
  } else { const f = path.resolve(from), end = path.extname(f).toLowerCase(); if (!fs.existsSync(f) || ![".mp3", ".wav", ".m4a"].includes(end)) stop(`No MP3, WAV or M4A at ${from}`); fs.copyFileSync(f, tmp); console.log(put(end)); }
} else if (MAKE && KEY) {
  free(); const own = fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a)$/i.test(f) && !/^(voice\.|_)/i.test(f)); if (own.length && !again) stop(`There is a recording already: ${own.join(", ")}. To use it: node scripts/make.mjs ${SHOW}. To pay for a new one: add --again.`);
  if (/[^\x21-\x7e]/.test(KEY)) stop("The key in ELEVENLABS_API_KEY has a character that cannot be part of a key, maybe a quote mark. Set it again, see references/SETUP.md. Nothing was made.");
  // written down before anything is sent: whatever happens now, a second take is never ordered by itself
  try { fs.writeFileSync(asked, new Date().toISOString(), { flag: again ? "w" : "wx" }); } catch { stop(`A take for ${SHOW} was ordered at ${fs.existsSync(asked) ? fs.readFileSync(asked, "utf8") : "this moment"} and did not arrive here, or it is still being made. It may be paid already: look into the history at elevenlabs.io, download it, then: node scripts/voice.mjs ${SHOW} --get <file>\nOnly if it is not there, a new one: node scripts/voice.mjs ${SHOW} --make --again`); }
  const base = (process.env.ELEVENLABS_URL ?? "https://api.elevenlabs.io").replace(/\/$/, ""); // ELEVENLABS_URL: only for accounts in another region
  const send = (v) => fetch(`${base}/v1/text-to-speech/${v.id}?output_format=${VOICE.format}`, { method: "POST", headers: { "xi-api-key": KEY, "Content-Type": "application/json" }, body: JSON.stringify({ text: script, model_id: VOICE.model, language_code: "en" }) });
  const unsure = (why) => stop(`${why} Look into the history at elevenlabs.io first: the take may be there already, and a second one costs credits again. There: node scripts/voice.mjs ${SHOW} --get <file>. Not there: node scripts/voice.mjs ${SHOW} --make --again`), broke = () => unsure("The connection broke while the voice was made.");
  for (const v of VOICE.who) {
    let r = await send(v).catch(broke); if (r.status === 429) { console.log("ElevenLabs is busy, waiting a moment ..."); await new Promise((x) => setTimeout(x, Number(process.env.WAIT ?? 20000))); r = await send(v).catch(broke); }
    if (r.ok) { fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer().catch(broke))); console.log(`${put(".mp3")}, ${v.name}, ${VOICE.modelName}, 1 take, ${script.length} characters`); process.exit(0); }
    const why = (await r.text().catch(() => "")).replaceAll(KEY, "***").slice(0, 400);
    if (r.status >= 500) unsure(`ElevenLabs had a fault of its own (${r.status}).`); if ([400, 402, 403, 404, 422].includes(r.status) && /voice/i.test(why) && !/quota/i.test(why)) { console.log(`${v.name} is not available in this account.`); continue; }
    fs.rmSync(asked, { force: true }); // a clear no: nothing was made
    if (/quota|credits/i.test(why)) stop(`Not enough ElevenLabs credits for ${script.length} characters. Nothing was made.\n\n${ask}`);
    if (r.status === 401) stop(`ElevenLabs does not accept the key in ELEVENLABS_API_KEY, or the key may not use Text to Speech. Nothing was made.\n\n${ask}`);
    stop(`ElevenLabs answered ${r.status}: ${why}\nNothing was made.`);
  }
  fs.rmSync(asked, { force: true }); stop(`Neither ${liam.name} nor ${next.name} can be used with this account. With a key, ${next.name} needs a paid ElevenLabs plan. Nothing was made.\n\n${ask}`);
} else { fs.writeFileSync(path.join(out, "voice-sheet.md"), sheet); console.log(ask); process.exit(MAKE ? 3 : 0); }
