# Studio engines (Lumenstick animation plugins) in the daily run

Extra visual engines: `vintage` and `vox` from the owner's Lumenstick Studio plugins (MIT, see `LICENSE` and
`THIRD-PARTY.md`), `cartoon` from the owner's skill `.claude/skills/cartoon-audio-short` (its `kit/` is the source). They make the **picture** only. Everything else stays the same as for a Motion video:
story (format + locale + brief), account voice (ElevenLabs/Edge, word times from the TTS), the channel's
background track, `publish.py`, the story log, insights, metrics.

An account picks one with `"engine"` in `daily/accounts.json`. You can date it with
`"changes_from": {"YYYY-MM-DD": {"engine": "vox"}}`. No `engine` (or `"motion"`) = the Motion engine with
`bootstrap.py`, exactly as before.

| engine | look | renderer | time for a 100 s video (cloud CPU) | captions |
|---|---|---|---|---|
| `vintage` | 2D Vintage: flat bean-head cartoon characters with plum ink outlines in a hand-painted 3D world (three.js), gliding cameras, light presets day/golden/dusk/night/dawn | Playwright + Chromium (SwiftShader) | **≈ 90 min** with 2 workers, so start it first and in the background | burned in, word-highlight (Archivo Black, spoken word yellow) |
| `vox` | Vox Style: paper collage, cut-outs with white border and tape, film grain, self-drawing red arrows and circles, yellow highlighter, slamming Oswald headlines | Remotion | ≈ 10 min | none: the headlines carry the words |
| `blocky` | 3D block figures (cube heads with painted faces, box limbs) in a low-poly toy town: white cube city, park plaza, a floor-by-floor tower, cone mountains, flat-shaded clouds; a shaggy black giant with glowing eyes and a mouth full of light; light presets day/dusk/night/warm with soft shadows | Playwright + Chromium, ≈ 0.7 s/frame | **≈ 5 min** for 36 s with 3 workers | burned in, ONE word at a time, white caps with heavy black outline, ~70 % down |
| `cartoon` | bean-head cards in an inked, painted three.js world with depth of field (newer than vintage: ink pass, DOF, Roman/medieval-style cast `roman.js`) | Playwright + Chromium (SwiftShader), ≈ 3.2 s/frame | **≈ 45–60 min** for 75 s with 3 workers (`finish --workers 3`): start it first, in the background | none (skill rule); `interactive_series` overlays (Partie N, red circle, choice card) from `work/overlay.json` |
| `blocky3d` | the owner's skill `.claude/skills/blocky-3d-story-video` (Three.js + Remotion): blocky toy avatars with painted face decals (25 expressions, gestures, walks), crowds, sets (toy town + tower + giant, streets, plaza, kitchen, courtyards, volcano, night field), effects (fire, rain, clouds, water, steam, debris), tuned looks; the giant-over-the-toy-town style of 2026-12-03 | Remotion + Chromium (SwiftShader), ≈ 0.7 s/frame (motion blur off) | **≈ 26 min** for 75 s (`finish --workers 3`): start each one in the background as soon as its stills look right | drawn by the skill: ONE word at a time, white Poppins Bold with a black outline |

| `finance` | Finance Documentary Studio (`.claude/skills/finance-documentary-studio`): dark market terminal, real Commons photos with credits, self-drawing charts (red at the crash), word captions | skia-python (CPU) | ≈ 10 min | burned in, 3 words, spoken word green |
| `orbit` | Orbit (`.claude/skills/orbit-space-videos`): drawn planets, tiny astronaut TOI/YOU, chapter cards, counters, stamps | Playwright + Chromium canvas | ≈ 10 min | keyword captions only |
| `engfail` | Engineering Failures Studio (`.claude/skills/engineering-failures-video`): navy grid, evidence boxes, handwritten notes + arrows, archive footage; 16:9 film in a 9:16 frame | HyperFrames + GSAP | not timed yet | burned in by the skill |
| `pdfilm` | real public-domain film footage, no drawing (`daily/pdfilm.py`, format `redemption_drama`): one archive.org film, 4:3 picture over a blurred copy, one-word captions, title band, credit line | ffmpeg | ≈ 2 min for 45 s | one word at a time (Bebas Neue) |

The three documentary engines are glued in by `daily/docstudio.py` (formats `finance_doc`, `space_killer`,
`engineering_failure` force them; see those format files).

Files: `kits/vintage`, `kits/vox` (read-only templates, the example video of each plugin), `tools/` (shared
tools: words/tts/captions/srt/sheet/thumbnail + audio engine dsp/instruments/mix), `skills/*.md` (the
plugins' original instructions, the reference for the code), `fonts/` (caption font, OFL).
Changes against the plugins, all for the headless cloud run: Vox fonts are bundled in
`kits/vox/public/fonts` (the session cannot reach Google Fonts), `qa.mjs` and the vintage scripts use the
machine's Chromium (`/opt/pw-browsers`) instead of downloading one, and captions use the bundled Archivo Black
(it has all German/French accents).

## Workflow (replaces "Voiceover + engine folder" and "Animation" in the daily-shorts skill for these accounts)
```bash
cd /home/user/motion   # same root as the Motion stories, so output/ and save-story work unchanged
python3 /home/user/Editor/daily/studio.py setup . <slug> "<Title>" _story_<account>.txt --account <account>
#   voice + word times (printed), work/words.json, voice.mp3, audio/voice48.wav, background track, npm install
#   LENGTH ... OUTSIDE -> rewrite the story, delete <slug>/ and run setup again
# build the video in <slug>/ (below), then:
python3 /home/user/Editor/daily/studio.py stills <slug> 1.5 4 9 ...   # -> <slug>/work/sheet.jpg (look at it)
python3 /home/user/Editor/daily/studio.py finish <slug>              # -> output/<slug>_1080x1920.mp4 (or _1080x1080) + QC
#   prints the length check and black/freeze check, writes <slug>/work/final_sheet.jpg (12 frames) to look at
```
Then `publish.py` and `engine.py save-story /home/user/motion <slug>` exactly as for Motion videos.
`finish` keeps finished frames (vintage `RESUME`), so after a crash run it again. A re-run keeps the old MP4 as
`*_v1.mp4`.

### vintage: what to write
Follow `skills/vintage.md` steps 3–6 (study `web/story.js`, `web/main.js`, `web/cast.js`, `work/PLAN.md` of
the example first). In short:
`work/PLAN.md` (one row per shot) → `web/story.js` (`N` = the frames that setup printed, `SHOTS`, `camAt`,
`lightFor`, `flashAt`, `dofAt`, `worldAt`, `actorsAt`, `fxAt`) → the world in `web/main.js` (between
`// ---------- world ----------` and `// ---------- cards ----------`, plus `applyWorld()`) → the cast in
`web/cast.js` → the music per scene + SFX in `work/score.json` (`audio/audio.py` runs `score.py` on it; the kit's
own cue sheet stays as `audio/audio_example.py` for reference).
Debug: `node work/probe.mjs "<js>"` (set `CHROMIUM_PATH=$(ls /opt/pw-browsers/chromium-*/chrome-linux*/chrome)` and
`SWIFTSHADER=1` when you run the node scripts yourself). On-screen signs (`paint.sign`) are in the account's language.

### cartoon: what to write
Follow `.claude/skills/cartoon-audio-short/SKILL.md` steps 4.2–4.6 (look at `kit/example/soldier/stills.jpg`
and read `web/story.js` of the example first). `setup` already made voice, `work/words.json` and the project
(`web/` engine + example story, `audio/audio_example.py` = the kit's synth cue sheet for reference). Write
`work/PLAN.md` → `web/story.js` (`TOTAL` = the frames setup printed, `SHOTS`, `camAt`, `dofAt`, `lightFor`,
`worldAt`, `actorsAt`, `fxAt`) → the world in `web/main.js` → new outfits/props in `web/roman.js` (then
`cat web/toonbase.js web/roman.js > web/toon.js`) → `work/score.json` (music per scene + SFX, daily levels).
Sets and signs fit the story's country (French streets, flats, school buses, cafés for fr-FR), signs in its
language. `interactive_series`: fill `work/overlay.json` (`part`, red `circles` on the suspicious object with
screen x/y/r and t0/t1, `choice` card for the last 6–8 s); `finish` draws it on the frames.
Horror look = the vintage rules below ("cosy turns wrong"), plus DOF to hide/reveal the threat.

### blocky: what to write
Style from the owner's 3D references of 2026-12-03 (`_state/inspiration.md`). Engine = `web/blocks.js` (library,
leave it) + `web/main.js` (renderer, sky, light presets, leave it); the video = `web/story.js` only. `setup` copies
the worked example ("The Building That Got Shorter", 36 s, 14 shots): read it first, then rewrite it.
- `build(L)`: make the cast and sets once: `makeFigure({skin, shirt, sleeve, pants, shoes, hair, hairStyle:
  cap|spiky|long|white, extra})`, `makeGiant(scale)`, `makeTower({floors})`, `makeTown({size, clear})`,
  `makeMountains()`, `makeCloud()`, props `makeSandwich/makePlate/makePodium/makeFlashlight` (in a hand:
  `fig.userData.arms[1].hand.add(x)`), fx `makeDebris/makeLeaves`. New props = a `new L.Batch()` of boxes.
- `frame(f, L, W)`: hide everything, then pose the cast of the current shot: `poseFigure(fig, {pos, ry, armL:[fwd,
  side], armR, legL, legR, head:[yaw, pitch, roll], lean, expr: neutral|smile|worried|scared|awe|determined|angry|sad,
  blink})` (+ `idle(f, seed)`, `walk(f)`, `blinkAt`), `poseGiant(g, {pos, lean, head, jaw 0..1, eyes 1..0.15
  (squint), armL, armR, glow})`, `setTower(t, floors, bitten)` (fractional floors grow with a bounce). Return
  `{ cam: camFromKeys(keys, f), light: 'day'|'dusk'|'night'|'warm'|[a, b, t], shadowAt }`; `shake(cam, f, at)` on impacts.
- Rules (from the references): frame 0 = the threat already in action with something small for scale; a cut every
  2–2.5 s, first cut ≤ 5 s; alternate wide (giant over the toy town) ↔ extreme close (eyes, mouth, a face);
  camera mostly still, the action is in the characters; reveal a monster by silhouette (shadow → half → close);
  light tells time (night blue, memory/home warm); reaction close-up on every turn; a time card ("EARLIER THAT
  DAY") only for time jumps. Our own characters only: never Roblox avatars, logos or any game's map.
- Traps: the giant's head is ~9 m wide (keep the camera ≥ 10 m from it); the camera must not stand inside the
  town (buildings start at `clear` m from the centre); captions cover y ≈ 1300–1500 px, keep faces above.
- Debug: `node work/probe.mjs "renderFrame(700); W.giant.userData.head.getWorldPosition(new L.THREE.Vector3())"`.

### blocky3d: what to write
The owner's skill (installed 2026-12-03) as a daily engine. `setup` copies `.claude/skills/blocky-3d-story-video/template`
into `<slug>/` (a Remotion studio), makes the voice as usual and writes `<slug>/projects/story/`: `words.json` (TTS
word times), `script.txt`, `cast.json` (8 ready characters: me, ollo, ollobare, grandpa, mayor, lady, lunch, tiny) and
`make_story_example.py` = the worked toy-town giant test ("The Building That Got Shorter", 13 shots), already using
the fixed cast's keys, and `giant.json` (the account's giant colours, merged into every `giant(...)` effect).
- **Fixed cast per account (owner 2026-12-04)**: `daily/studio/blocky3d_cast/<account>.json` (else `_default.json`).
  `hero` = the account's protagonist, a supermarket worker (mandraketoons: **Mandraketoon**, ginger curls, round
  glasses, navy polo + badge; the others: their own uniform colours, see each file's `uniform`). Supporting cast in
  every account: `sis`, `mom`, `dad`, `friend`, `grandpa`, `mayor`, `neighbor`. Rules: the hero is in every video,
  the main character or the narrator; **the uniform is the visual hook**: the hero in uniform is on screen in the
  first 3 s and in most close-ups; **never name a real store or chain, no logos, no store signs** (the owner's
  choice); the job can matter to the story or just be what they wear. Do not restyle the hero; new side characters
  go into `projects/story/cast.json` with colours unlike the hero's uniform. Change the fixed cast only when the
  owner asks.
- Read the skill's `references/story-format.md` (shots, actors, faces, clips, camera keys, cues by word index) and
  `references/catalogue.md` (characters, faces, clips, sets, looks, effects: `toyTown`, `giant`, `tower`, `TOY_DAY/DUSK/NIGHT`).
  Skip its title/voice/approval steps: the daily run writes the story and the voice.
- Write `projects/story/make_story.py` (copy the example, keep its helpers `S`, `A`, `cam`, `giant`, `tower`, `ROOF`):
  one `S(...)` per shot, cued on the word indexes `setup` printed; it writes `story.json`. Edit `cast.json` for new
  characters (each with one strong colour). `studio.py stills` and `finish` run make_story.py + `scripts/build-video.ts`
  themselves, stretch the last shot to the voice, render at scale 1 with motion blur off (unless a shot sets
  `motionBlur`) and no audio, and mux the daily mix (`work/score.json`). Format `interactive_series`: `work/overlay.json`
  (part tag, red circles, choice card) is drawn over the rendered frames, as for `cartoon`.
- The format file still rules the story, pacing and music (e.g. `parable` = storybook shots of 3–6 s, `survival_guide`
  = calm and practical); its "Look" section was written for its old engine: keep its mood and colours, build it with
  this engine's sets in 9:16.
- Rules (owner's 3D references, `_state/inspiration.md`): frame 0 = the threat already acting, with something small
  for scale; a cut every 1.5–2.5 s; alternate wide (giant over the town) and close faces; a reaction close-up on every
  turn; faces toward the camera (yaw 0 faces +Z, put the camera on +Z); the giant's head gets a positive pitch about
  equal to its lean so its face stays toward us. Our own characters only: never Roblox avatars, logos or any game's map.
- Traps: actors stand at y = 0 only, so roof scenes move the town, tower and giant down with `ROOF(floors)`; a camera
  below ~25 studs farther than ~105 studs from the town centre is inside the buildings; the giant is ~106 studs tall
  at scale 5, so close-ups need the camera 25+ studs from its head; every effect is a pure function of the frame.
- **Character kit (owner 2026-12-08)**: `daily/studio/blocky3d_cast/_kit.json` = 6 ready side characters built from the
  owner's avatar references (techniques only, never a Roblox avatar): `gamer` (messy hair, glasses, black hoodie, green
  pendant), `skater` (wavy hair, open black jacket over a blue tee), `denim` (messy bun, denim jacket over a striped tee,
  yellow bandana), `goth` (long white hair, headband, laced top, fluffy-cuff boots), `emo` (fluffy fringe, black tee,
  chain, faded jeans), `prep` (blazer, shirt, loose tie). `setup` adds them to every project's `cast.json`. New parts for
  any character (hair `messy/fluffy/wavy/messyBun/longFringe`, torso `hoodie/jacket/blazer/laced`, legs `wash/sole/boots`,
  extras `pendant/chain/headband/bow/bandana/crossbag`): the skill's `references/catalogue.md`.
- **More places (owner 2026-12-08)**: set `townPlace` (`place`: supermarket, school, hospital, police, fireStation, bank,
  cafe, gasStation, house, mansion, playground, beach, petShop, daycare) at street level, set `shop` = inside the
  supermarket with the hero's till, and `toyTown` now has a ring of 8 landmarks around the plaza. Place types from the
  Roblox API (most played town roleplay games, `daily/studio/research/`); never a game's map, logo or sign. Use them:
  a story "at the hospital" happens at the hospital, the hero at the till happens in `shop`.
- **Music (owner 2026-12-06)**: every blocky3d video uses the owner's track `daily/assets/blocky3d_music.mp3` as its
  only music (also on accounts with `music_bed: false`; the music cues of `work/score.json` are not used, its SFX are).
  Level: -20 dB under the voice in pauses, -26 dB while the voice talks (`B3D_MUSIC_DB`, `B3D_DUCK_DB` in studio.py),
  so it never covers the voiceover. Change the track only when the owner asks.
- Check `work/sheet.jpg` from `stills` before `finish`: ask for the start, middle and end of every shot and run the
  full review in `my-notes/what-works.md` (fix, then stills again).

### vox: what to write
Follow `skills/vox.md` steps 3–5. `setup` already copied the example to `src/story/` and registered it as
the composition `Story` (+ stills `StoryThumbA/B`) in `src/Root.tsx`. Rewrite `src/story/scenes.tsx` (one scene
per sentence, 2–9 s, every element timed to absolute seconds from `work/words.json`), `src/story/art.tsx`
(new SVG drawings), the `SCENES` table and `DURATION` (= the voice length rounded up) in
`src/story/WindowShort.tsx`. Drop the `lauren-map.json` look and use `BASE_LOOK` with `rich: true`. Delete
the example scenes you no longer import. Headlines are in the account's language. Split them so each one is
20 characters or less, because German words are long.

## Square (1:1) and own music
`"aspect": "1:1"` → `setup` makes everything 1080×1080: vox registers `Story` at 1080×1080 and switches
`src/story/WindowShort.tsx` to `SQUARE_LOOK` (rich paper, square overlay and grid); vintage sets the three.js
canvas and every Playwright viewport to 1080×1080 (cameras: the frame is wider than 9:16, so two characters fit
side by side); captions move to the lower part of the square. Lay out every scene for 1080×1080 with a 60 px
margin and keep the bottom 140 px free.
`"music_bed": false` → no channel background track; only the music you compose in `work/score.json`.

## Accounts (from 2026-11-11)
- **thai.1382** → `vox`, 1:1, format `survival_guide` (German blackout / cyberattack guide, not horror).
- **kaelusuxkzx** → `vintage`, 1:1, format `parable` (French La Fontaine-style fables with a trending angle).
Both: no channel music; the format files give their own pacing (3–6 s scenes) **after the hook** — the first
2–3 s are the confusing double-meaning shock opening from STORY_BRIEF.md (3–5 fast cuts, odd crop, hard hit, reveal).

## Horror rules for these looks (on top of STORY_BRIEF.md and the format file)
(only for horror formats; `survival_guide` and `parable` follow their own format files instead)
Both plugins were made for explainers. For our horror shorts:
- **Hook in the first frame**, cuts every 0.5–1.0 s in the first 7 s (same as Motion), the twist line gets
  silence + one hard hit (sfx), not music.
- **vintage = "cosy turns wrong".** Start in a warm, friendly light (day/golden), then move to dusk → night
  as the story turns, with a 6-frame white flash on the reveal. Characters use the toonbase faces
  (`smile` → `soft` → `shock`/`sad`). Show the threat through **depth and staging**: a second figure far
  back in the fog, a door ajar behind the character, a shape in a window, never gore. Slow creeping cameras on
  the build-up, a 3–5° roll and `shake()` on the scare. Local sets (German/French flats, stairwells,
  allotments, village streets) built from `tbox` + `paint.js` textures.
- **vox = "case file".** Use the rich paper and a darker vignette. Cut-out police reports, newspaper
  clippings, polaroids, a hand-drawn floor plan or street map with a red circle, a timeline with timestamps,
  redacted lines (black bars), red string between clues. Use the Slam headlines for the key words (the time,
  the floor number, the wrong detail). **No photos**: draw everything as SVG cut-outs. Wikimedia photos need
  credits and checks the daily run cannot do, and real places of tragedy are forbidden anyway.
  Fits true-story-style `confession` formats best.
- Every on-screen word (headlines, tags, signs, labels) is in the account's language. No brands, no real people.
- Captions: vintage burns them in (like Motion); vox has none, so make sure the headlines carry the story.
