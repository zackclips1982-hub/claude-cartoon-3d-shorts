# Claude Cartoon 3D Shorts

![Pictures from the sample film](media/banner.jpg)

**Say "make a short". Get a finished cartoon film.** Claude finds a true, strange story, checks the facts, writes the script, gets the voice from your ElevenLabs account and draws it all: flat cartoon people in a painted 3D world, with a flying camera, sound effects, music and captions.

> [!IMPORTANT]
> **You need a paid Claude plan: Claude Pro or higher.** The skill runs in Claude Code, which is not part of the free plan. The setup looks which plan you have and stops on a free one.
>
> **For the voice you need an [ElevenLabs](https://elevenlabs.io) account.** Connect it, or make the voice there yourself: Claude gives you the script and the settings.

## See what you get

![Moving preview](media/preview.gif)

Two complete films, made with this skill only: story, voice, pictures, effects and music. Click to watch with sound.

| [▶ **Why a hotel got taller every day**](media/sample-hotel.mp4) | [▶ **Why Big Ben is fixed with pennies**](media/sample-penny.mp4) |
|---|---|
| [![Hotel sample](media/hotel.jpg)](media/sample-hotel.mp4) | [![Penny sample](media/penny.jpg)](media/sample-penny.mp4) |
| 65 seconds. Claude found this story by itself. | 41 seconds. Short, calm and cosy. |

Both samples still speak with an older voice. Your films get the ElevenLabs voice, see [The voice](#the-voice).

## Install

Copy this line and send it to Claude Code:

```
Install this skill: https://github.com/zackclips1982-hub/claude-cartoon-3d-shorts
```

That is all. Claude looks at what your computer needs, asks you once before it downloads anything, and then starts your first film.

**Never used Claude Code?** Get the Claude app from [claude.com/download](https://claude.com/download), sign in with your paid plan, open the **Code** tab and paste the line there.

## How it goes

1. **You say "make a short".** With a topic or without one.
2. **Claude searches the web for a true, odd story** and checks it with two sources.
3. **It writes the script.** Eight story shapes take turns, so no two films feel the same.
4. **The voice comes from ElevenLabs.** Connected? Claude makes it alone. Not connected? Claude shows you the script and the settings, and you drop in the MP3. Your own recording works too.
5. **It draws the film**, adds sound, music and captions, and looks at the pictures before you see them.
6. **You say what to change.** "Make the hammer bigger." "More rain." Then the next film.

Try one of these:

```
Make a cartoon 3D short. Find the story yourself.
```
```
Make a cartoon 3D short about why cats always land on their feet.
```

## The voice

As long as ElevenLabs is not connected, Claude asks you in every film: **connect ElevenLabs, or make the voice yourself?**

**Connect it (automatic).** In the Claude app open *Settings > Connectors*, choose **ElevenLabs**, press *Connect* and sign in. Then come back to the chat and say "go on". No key needed. From then on Claude makes one take for each film with your own credits.

**Make it yourself.** Claude shows you the finished script and these settings. Open [elevenlabs.io](https://elevenlabs.io), choose *Text to Speech*, set the voice and the model, paste the whole script and download the MP3. Then drag it into the chat and say "go on". (Or put it into the film's folder: Claude tells you where that is.)

| Setting | Details |
|---|---|
| Voice | Liam — Energetic, Social Media Creator |
| Model | Eleven v4 |
| Duration | about 1 minute 5 seconds (nothing to set, it follows from the script) |
| Language | American English |
| Audio quality | 128 kbps, 44.1 kHz |
| Format | MP3 |
| Generations | 1 |
| Script | exactly as Claude wrote it |
| Emotion tags | `[curious]` `[whispers]` `[deadpan]` |

> [!NOTE]
> **No Liam in your list?** ElevenLabs [ends its default voices on 31 December 2026](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices), and newer accounts never had him. Take **Lawrence - Bright and Informative**, the replacement that ElevenLabs names.

A script of one minute has about 1,000 characters. What that costs, and whether you may use the voice on a channel that earns money, depends on your ElevenLabs plan: see [their prices](https://elevenlabs.io/pricing).

## What your computer needs

- Windows, with [Node.js](https://nodejs.org) 22.18 or newer, [ffmpeg](https://ffmpeg.org) and Google Chrome. Claude helps you to install them.
- About 1 GB of free space for the tools and your first films.
- No graphics card and no video AI.

Tested on Windows 11 with an Intel UHD 620 laptop chip. Mac and Linux should work but are not tested yet.

## How fast is it?

Measured on that small laptop, in 2K (1440 x 2560). "Before" is the same film with the older way of drawing.

| Step | Before | Now |
|---|---|---|
| The time of every word in the voice | | half a minute |
| All check pictures of a film | 6 to 8 minutes | 20 seconds |
| A 41-second film with sound, music and check | 11.5 minutes | **5 minutes** |
| A 65-second film with sound, music and check | | 7 to 9 minutes |
| Only the sound changed | | under 1 minute |

Finding the story and drawing the places is the work of Claude itself and comes on top, and so does the voice at ElevenLabs. Did something break off? The same command goes on where it stopped.

## What's inside

| Path | What it is |
|---|---|
| `SKILL.md` | The steps Claude follows, from topic to finished film |
| `references/SCRIPT_GUIDE.md` | How Claude finds, checks and writes a story |
| `references/STYLE.md` | Camera, light, acting and sound, with numbers |
| `references/PARTS.md` | All ready parts: places, clothes, faces, effects, music |
| `references/SETUP.md` | What to install, and help when something is stuck |
| `films/hotel/`, `films/penny/` | The two sample films to learn from: story, places, camera and acting. Without a voice file |
| `engine/` | Draws the world, the people, the ink lines and the light |
| `scripts/make.mjs` | The one command that does everything the computer can do alone |
| `scripts/` | Its helpers: story check, voice, word times, sound, render, film check |

## Something is stuck?

| You see | Do this |
|---|---|
| "MISSING ..." | Tell Claude "install what is missing". By hand: every MISSING line ends with what to type or where to get it. |
| `node` is not known | Install [Node.js](https://nodejs.org) (LTS). Then close Claude, or your terminal, and open it again. |
| It stopped in the middle | Tell Claude "go on". Finished parts are kept, nothing starts over. |
| The film is silent | Tell Claude "make the sound and join the film again". |
| Pictures are black or empty | Update Google Chrome and your graphics driver, then try again. |
| "THIS FILM NEEDS ITS VOICE" | Connect ElevenLabs, or drag your MP3 into the chat. Then say "go on". |
| The voice sounds wrong at one word | Ask Claude to write that word the way it is spoken. A new take costs credits again. |
| C: is nearly full | Put the folder on another drive, see [SETUP.md](references/SETUP.md). |

## By hand

1. On this page press the green **Code** button, then *Download ZIP*, and unpack it. Copy the inner folder, the one with `SKILL.md` in it, to `C:\Users\<your name>\.claude\skills\` (Mac: `~/.claude/skills/`) and name it `cartoon-3d-shorts`.
2. Open a terminal in that folder (right click, *Open in Terminal*). Type `npm.cmd install` (Mac: `npm install`), then `node scripts/setup.mjs all`.
3. Test it: `node scripts/render.mjs films/penny --stills stops`. After about a minute the pictures are in `out/penny`.
4. A whole film needs a voice first. `node scripts/make.mjs films/penny` shows the script and the settings. Is the voice there? Then the same command with `--film` at the end makes the film.

## Good to know

- Use your own stories, voices and characters. Learn from big channels, never copy them.
- Check the facts before you post.
- This is an independent project. It is not connected to Anthropic, ElevenLabs or any video channel.

## Thanks and licences

- This skill grew out of **[claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) by Mr omi** (MIT). Thank you! New here: an own fast renderer, one flying camera instead of cuts, six kinds of light, lamps, a plan that hangs on spoken words, a story finder with fact check, an ElevenLabs voice with emotion tags, captions, a sound maker, one command that repairs itself, automatic checks and two new samples.
- Code, guides and the sample films: MIT, see [LICENSE](LICENSE).
- The pictures are drawn with [three.js](https://threejs.org) (MIT) and [postprocessing](https://github.com/pmndrs/postprocessing) (Zlib), packed with [esbuild](https://esbuild.github.io) (MIT). They are downloaded by `npm install` and are not part of this repo.
- The voices of the samples were made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). Captions use [Libre Franklin](https://fonts.google.com/specimen/Libre+Franklin) (OFL). Words are timed with [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (MIT).
- Sample facts: [UK Parliament](https://www.parliament.uk/about/living-heritage/building/palace/big-ben/facts-figures/great-clock-facts/) on the Great Clock and its pennies. [Encyclopedia of Chicago](https://encyclopedia.chicagohistory.org/pages/3292.html) and [WTTW](https://interactive.wttw.com/node/107) on the lifted streets and houses of Chicago.
