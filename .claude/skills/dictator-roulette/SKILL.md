---
name: dictator-roulette
description: Makes a 1.5–2.9 min (90–174 s) vertical "Dictator Roulette" short - a roulette of dictators picks one who "now becomes your father", then the viewer lives under him in 2nd person (real, checked facts, red-keyword captions, counters, hard cuts every ~2.5 s), in our own flat 2D art, with voice, the channel's background music, and optional posting through Buffer. Use when the owner says "dictator roulette", "roleta de ditadores", "faz o próximo ditador", asks for a video about life under a dictator in this style, or wants one posted (e.g. on mandraketoons). Also its remodels "Your New Manager" (dictator as your boss) and "Forbidden Town" ("In this town you can't… because the dictator… runs your life").
---

# Dictator Roulette

Everything lives in the repo (branch `claude/nifty-euler-vfte4e` until merged). Answer the owner in Portuguese.

| what | where |
|---|---|
| format rules, hook, the 20 verdict lines | `daily/formats/dictator_roulette.md` |
| why it works, reference transcripts, frame-by-frame intro | `daily/viral/dictator_roulette_analysis.md`, `daily/viral/dictator_roulette_first5s.md` |
| example script + fact list | `daily/viral/test_script_ceausescu.md` |
| image kit (Pillow, own art) | `daily/studio/kits/dictator_roulette/build_kit.py` → `assets/` (`CAST` = the 10 roulette dictators) |
| 9.3 s intro renderer | `.../render_intro.py <slug> <voice_dir> <out.mp4>` |
| body renderer (1 scene per line) | `.../render_body.py <scenes.py> <voice_dir> <body.txt> <out.mp4>` |
| example scenes / story / video | `.../scenes_ceausescu.py`, `.../story_ceausescu.txt`, `.../examples/` |
| background music | `daily/assets/dictator_roulette_music.mp3` (owner's track, 2:54) |

Never copy the reference videos' text, art or characters: only the technique.

## 1. Pick the dictator
Not one already done (check `examples/` and the account's story log). If he is not in `CAST` of `build_kit.py`, add a
line (slug, name lines, country, look: hair/hat, outfit colour, extra = mustache/glasses/shades/medals/mole), add the
slug to `RING` in `render_intro.py` (keep 10 entries: replace one), and run `python3 build_kit.py`.

## 2. Script — length 1.5 to 2.9 min (90–174 s), owner 2026-12-12
~2.45 words per second of video with the 0.40 s line gaps: 90 s ≈ 220 words / 33 lines, 120 s ≈ 300 words / 45 lines,
174 s ≈ 425 words / 65 lines (174 s = the music track's length: never longer). Aim for ~120–150 s unless the owner
says otherwise: more chapters (a new era, a new rule), not longer sentences.
Lines, one sentence each, ≤ 8 words where possible (one line = one scene):
1. `One of these dictators now becomes your father.`
2. `Let's see who it is.`
3. `<Full name> from <Country>.`
4. one verdict from the list in `daily/formats/dictator_roulette.md` — not the one used last time
5. `<City>, <year>.` then "Dad's rules…" — the dictator is "Dad", the viewer is the kid in the white shirt + red scarf
6. chapters of 3–5 lines: absurd rule → what it does to you → a number; mid-hooks around 35 s and 65 s
   (`And it's not only …`, `So why not just leave?`) — one mid-hook every ~30 s
7. the fall / death, told flat; last line = one dry irony line, no moral, no call to action

Facts must be real: check each number and date (web search) and list them with a confidence note, as in
`test_script_ceausescu.md`. Use "thousands"/"hundreds of thousands" where estimates vary. Show the owner the script
before rendering unless they said to go straight through.

## 3. Voice
`daily/voiceover.py` per part (Python, import it and set the gaps):
```python
import sys; sys.path.insert(0, '/home/user/Editor/daily'); import voiceover as v
v.build('intro.txt', 'vintro', PROVIDER, VOICE)                 # lines 1-4, default gaps (render_intro re-cuts them)
v.GAP_LINE = v.GAP_PARAGRAPH = 0.40; v.TAIL = 0.3
v.build('body.txt', 'vbody', PROVIDER, VOICE)                   # lines 5-end
```
- ElevenLabs if a key with credit is set (`ELEVENLABS_API_KEYS`). Library/"professional" voices (e.g. the owner's
  picks `6sFKzaJr574YWVu4UuJF`, `7p1Ofvcwsv7UBPoFNcpI` Julian, `jvcMcno3QtjOzGtfpjoI`) need a **paid** plan: test one
  short request first; on 402/`paid_plan_required` or no credit, tell the owner and ask (the owner chose
  "free" once: then use Edge).
- Free: `provider='edge'`, voice `en-GB-RyanNeural` (`pip install edge-tts` if missing).
- Body length = target − 10.4 s (total = 9.3 + body + 1.1 hold); tune `GAP_LINE` (0.30–0.50) to land in 90–174 s.

## 4. Scenes
Copy `scenes_ceausescu.py` → `scenes_<slug>.py`: `DICTATOR`, `NAME` (caps, with accents), and one `dict` per body
line: `bg` (night, blackout, snow, interior, cold, shop, factory, map, orange, red, road, border, dark, city),
`sub` (place · date for the header), `red` (caption keywords), `props` (see `PROPS`/`NEEDS_IMG` in `render_body.py`:
figure, crowd, label, document, stamp, thermo, tv, typewriter, truck, palace, houses, bulldozer, calendar, balcony,
helicopter, cuffs, tower, beam, bubble, folders, suitcase, sign, orphanage, babies, romania, wall, portrait_frame),
optional `counter` (`label`, `to` = number (animates) or text). Every 20–25 s a counter or a stamped document.
Add new prop functions to `render_body.py` when a story needs them (keep them simple and flat). `romania` is a
stylised silhouette: draw the right country for other dictators.

## 5. Render + mix
```bash
K=/home/user/Editor/daily/studio/kits/dictator_roulette; S=<work dir>
python3 $K/render_intro.py <slug> $S/vintro $S/intro.mp4          # also writes intro_voice.wav (voice + sfx)
python3 $K/render_body.py $K/scenes_<slug>.py $S/vbody $S/body.txt $S/body.mp4   # ~2 min
```
Then concat `intro.mp4` + `body.mp4` (`-f concat -c copy`) and mix: intro_voice.wav + body narration delayed
9300 ms (`apad` to the video length), music `volume=0.22` trimmed to length with 0.5 s fade-in / 1.8 s fade-out,
`loudnorm=I=-13:TP=-1`. Mux with `-c:v copy -c:a aac -b:a 192k`. The exact command is in the Ceaușescu run
(see git log / this skill's example): result 1080×1920, 30 fps, 90–174 s, ≈ -13 LUFS. Body render ≈ 1.3 s per second of video.

**Check before delivering:** 12–18 frames tiled into one sheet (`ffmpeg -ss t … -vf scale=216:-2`, `tile`): captions
not cut or overlapping, counters inside their box, nothing hidden under the caption band (y 1440–1600), header
readable. Fix and re-render the body only (fast).

## 6. Deliver / post
Copy the MP4 to `daily/studio/kits/dictator_roulette/examples/`, commit + push, send it to the owner.
Post only when the owner asks, to the account they name, e.g.:
```bash
python3 daily/publish.py <video> --account mandraketoons --now --slug dictator-roulette-<slug> \
  --title "Dictator Roulette: <Name> becomes your father" --hook "One of these dictators now becomes your father." \
  --story <story.txt> --format dictator_roulette --caption "<1 line + question for comments + #history #dictator #<country> #historytok #fyp>"
```
Tell the owner in a few lines: dictator, length, voice used, what was posted where, and any fact marked uncertain.

## Variant: Forbidden Town (`daily/formats/forbidden_town.md`)
Same steps, length, kit, voice, music and body. Only the hook changes: no roulette, no verdict line. Lines 1–3 =
"In this town, you can't <real ban>." / "Because the dictator <real reason>." / "<Name> runs your life." — then
`<Town>, <year>.` and the body. Pick the ban first (real, ordinary, visual, checkable), then the dictator.
The intro renderer for this hook does not exist yet: build `render_intro_town.py` from `render_intro.py` (street
background + PROHIBITED stamp on the banned object 0–2.5 s, portrait on a billboard with lock-on/glitch 2.5–5 s,
full portrait + name + flag 5–8 s, 0.3 s black) the first time it is used.

## Variant: Your New Manager (`daily/formats/dictator_boss.md`)
Same roulette intro and body; line 1 = "One of these dictators is now your new manager. Let's see who it is.", pill text
"WHO'S YOUR BOSS?" (edit `pills()` in `build_kit.py` or add a `pill_boss_*` set), every chapter framed as work
(quota, pay, review, meetings) with real regime facts underneath.
