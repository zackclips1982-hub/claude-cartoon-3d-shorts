# Setting up

`node scripts/setup.mjs` shows what is there and what is missing. It downloads nothing. Ask the user once for everything, then get it.

| Needed | Size | How |
|---|---|---|
| Claude Code with Claude Pro or higher | | claude.com |
| Node.js 22.18 or newer | 30 MB | nodejs.org, LTS version, then close Claude and open it again |
| ffmpeg | 100 to 200 MB | Windows `winget install Gyan.FFmpeg`, Mac `brew install ffmpeg`, then close Claude and open it again |
| Google Chrome | | google.com/chrome |
| Packages | about 70 MB | in the skill's folder: Windows `npm.cmd install`, Mac and Linux `npm install` |
| Word listener | about 150 MB | `node scripts/setup.mjs all` |
| ElevenLabs account | | connect it in Claude, or make the voice there by hand |

A download that breaks off goes on where it stopped. Mac and Linux: the word listener is built on the computer and needs `git` and `cmake`.

## ElevenLabs, three ways
1. **Connector (best, no key).** Claude app: *Settings > Connectors > ElevenLabs > Connect*, then sign in. In a terminal: `claude mcp add --scope user --transport http elevenlabs https://api.elevenlabs.io/v1/mcp`, then start Claude Code again, type `/mcp` and sign in.
2. **Key.** The user makes a key at elevenlabs.io that may only use *Text to Speech* and types this in their own terminal, never in the chat: `setx ELEVENLABS_API_KEY "the key"` (Mac and Linux: `export ELEVENLABS_API_KEY=...` in the shell's profile). Then close Claude and open it again. `make.mjs` makes one take for each film. Accounts in another region also set `ELEVENLABS_URL`. From 1 January 2027 the voice is Lawrence, and with a key he needs a paid ElevenLabs plan. On a free plan take way 1 or 3.
3. **By hand.** `node scripts/voice.mjs films/<name>` prints the settings and the script.

One film is one take. `make.mjs` never makes a second one by itself, not even after a broken connection: it asks you to look into the history at elevenlabs.io first. A new take, only when you want one:
- Connector or by hand: `node scripts/voice.mjs films/<name> --get "<link or file>" --again`
- Key: `node scripts/voice.mjs films/<name> --make --again`

The older voice is kept in `out/<name>`.

## Good to know
- **Where:** `~/.claude/skills/cartoon-3d-shorts/`. Little space on that drive? Put the folder on another one and link it. In PowerShell, for a folder on D: `New-Item -ItemType Junction -Path "$HOME\.claude\skills\cartoon-3d-shorts" -Target "D:\cartoon-3d-shorts"`. The folder on D: must be there, the one in `skills` must not.
- **Speed:** measured on a small laptop chip (Intel UHD 620, 4 cores): 0.2 seconds a picture in 2K. The hidden Chrome window draws on the graphics chip, ffmpeg writes at the same time.
- **How it restarts:** the film is made in pieces of 8 seconds. When Chrome or the graphics chip gives up, the renderer opens a new window by itself, up to three times, and begins again with the piece that was not finished.
- **Other programs that need the graphics chip:** `GPU_TURN=<module>` names a file that exports `takeGpu(name)` and `freeGpu()`; the renderer then waits for its turn.
- **Own places for tools:** `CHROME=<path>`, `WHISPER=<folder>`, `THREADS=<n>`.
- **Another language:** tested in English only. To try: put `ggml-small.bin` in the `whisper` folder instead of `ggml-base.en.bin`, set `SPEECH=de` (or es, fr ...) and use your own recording.
- **Only own recordings?** Put `voice.wav`, `.mp3` or `.m4a` into the film's folder. ElevenLabs is not needed then.
- **A quick test without a voice:** `node scripts/render.mjs films/penny --stills stops` draws the pictures of a sample. The samples come without a voice file.
- **Black or empty picture:** make one still. A mistake in the film's code is printed with its line.