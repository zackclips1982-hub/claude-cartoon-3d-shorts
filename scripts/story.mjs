// Looks at the story before anything is drawn.
//   node scripts/story.mjs                 which stories, shapes and subjects were used already, and which shapes are free
//   node scripts/story.mjs films/<name>    checks script.txt and story.json against references/SCRIPT_GUIDE.md
import fs from "node:fs"; import path from "node:path"; import { filmDir, root, VOICE } from "./common.mjs";
const SHAPES = ["laughed at", "made worse", "you are there", "two rivals", "trick turns round", "hidden limit", "slow clue", "greedy plan"];
const read = (d) => { const f = path.join(d, "story.json"); return fs.existsSync(f) ? { ...JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")), dir: d, time: fs.statSync(f).mtimeMs } : null; };
const films = path.join(root, "films"), past = (fs.existsSync(films) ? fs.readdirSync(films) : []).map((n) => read(path.join(films, n))).filter(Boolean).sort((a, b) => b.time - a.time);
if (!process.argv[2]) {
  console.log(past.length ? "ALREADY MADE (newest first)" : "No films yet: every shape is free.");
  for (const s of past) console.log(`- ${s.title}  |  shape: ${s.shape}  |  subject: ${s.subject}`);
  const last = past.slice(0, 2).map((s) => s.shape); console.log(`\nFREE SHAPES NOW: ${SHAPES.filter((s) => !last.includes(s)).join(", ")}`); process.exit(0);
}
const dir = filmDir(process.argv[2], "use: node scripts/story.mjs [films/<name>]"), file = path.join(dir, "script.txt"); if (!fs.existsSync(file)) { console.error("script.txt is missing"); process.exit(1); }
const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\[[^\]]*\]/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim(), words = text.split(" ").filter((w) => /[\p{L}\p{N}]/u.test(w)), sentences = text.split(/(?<=[.!?]["')]*)\s+/), count = (s) => s.split(" ").filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
let bad = 0, look = 0; const say = (ok, what, value, wish) => { if (ok === false) bad++; if (ok === null) look++; console.log(`${ok ? "ok  " : ok === null ? "look" : "FAIL"}  ${what.padEnd(26)} ${String(value).padEnd(22)} ${ok ? "" : "wish: " + wish}`); }, near = (v, a, b, fa, fb) => (v >= a && v <= b ? true : v < fa || v > fb ? false : null);
const n = words.length, hook = count(sentences[0]), years = text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/g) ?? [], numbers = text.match(/\d[\d,.]*/g) ?? [], joins = (text.match(/\b(but|so|then|until|because|while|when)\b/gi) ?? []).length;
const tired = ["did you know", "in this video", "fun fact", "believe it or not", "let that sink in", "the rest is history", "follow for more", "subscribe", "what do you think", "the lesson", "moral of"].filter((p) => text.toLowerCase().includes(p));
say(near(n, 133, 178, 80, 300), "words", n, "133 to 178, best about 170"); say(near(n / VOICE.words, 50, 68, 25, 110), "seconds, about", (n / VOICE.words).toFixed(0), "50 to 67");
say(near(hook, 7, 17, 4, 26), "first sentence", hook + " words", "8 to 16 words, a person doing something strange"); say(!/\d{4}/.test(sentences[0]) && !sentences[0].endsWith("?") ? true : false, "first sentence, no year", sentences[0].slice(0, 20) + "...", "no year, no question");
say(near(n / sentences.length, 9, 20, 6, 26), "words in a sentence", (n / sentences.length).toFixed(1), "9 to 20, long ones next to very short ones"); say(sentences.some((s) => count(s) <= 5) ? true : null, "a very short sentence", sentences.filter((s) => count(s) <= 5).length, "one or more for the rhythm");
say(/"[^"]+"/.test(text) ? true : null, "somebody says a dry line", /"[^"]+"/.test(text) ? "yes" : "no", 'one short line in "quotes"'); say(near(joins, 6, 99, 3), "but, so, then, until ...", joins, "6 or more: things must cause each other");
say(years.length ? null : true, "years", years.join(" ") || "none", "leave them out"); say(near(numbers.length, 0, 3, 0, 8), "numbers", numbers.length, "three at most"); say(tired.length ? false : true, "tired phrases", tired.join(", ") || "none", "delete them");
const tags = fs.readFileSync(file, "utf8").match(/\[[^\]]*\]/g) ?? []; say(near(tags.length, 2, 6), "emotion tags", tags.join(" ") || "none", "[curious] on the first line, [whispers] on a secret, [deadpan] on the dry line or the last one");
const s = read(dir); if (!s) say(false, "story.json", "missing", "title, shape, subject, facts with sources");
else {
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }, weak = (s.facts ?? []).filter((f) => new Set((f.sources ?? []).map(host).filter(Boolean)).size < 2), before = past.filter((p) => fs.realpathSync(p.dir) !== fs.realpathSync(dir));
  say(SHAPES.includes(s.shape) ? true : false, "shape", s.shape, SHAPES.join(", ")); say(before.slice(0, 2).some((p) => p.shape === s.shape) ? null : true, "shape is fresh", s.shape, "not one of the last two films"); say(before[0]?.subject === s.subject ? null : true, "subject is fresh", s.subject, "another subject than the last film");
  say((s.facts?.length ?? 0) >= 2 ? true : false, "checked facts", s.facts?.length ?? 0, "every claim the voice makes"); say(weak.length ? false : true, "two sources for each", weak.length ? `${weak.length} too weak` : "yes", "two different websites: " + weak.map((f) => f.say).join(" / "));
}
console.log(`\n${bad ? "WRITE IT AGAIN" : look ? "GOOD, with things to look at" : "ALL GOOD"}: ${bad} failed, ${look} to look at.`); process.exit(bad ? 1 : 0);
