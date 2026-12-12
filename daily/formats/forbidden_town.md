# Format: forbidden_town — "Forbidden Town": one absurd ban, the dictator behind it, your life under him

Remodel of `dictator_roulette.md` (owner, 2026-12-12): same video type (2nd person, real checked facts, flat 2D kit,
red-keyword captions, counters, hard cuts every ~2.5 s, 1.5–2.9 min, background music
`daily/assets/dictator_roulette_music.mp3`). What changes is the **hook**: no roulette — the video opens on ONE
absurd, real ban in one real town, and only then reveals who is behind it.
Kit / renderers: `daily/studio/kits/dictator_roulette/` (skill `dictator-roulette`, section "Variant: Forbidden Town").

## Hook (0–8 s), fixed shape — 3 lines
1. **"In this town, you can't <absurd, concrete, visual ban>."** — the ban must be real and checkable for that town
   and era, and must be something the viewer does every day (wear jeans, drive a black car, own a typewriter,
   have long hair, use a phone, dye your hair, wear a beard…). The weirder and more ordinary, the better.
2. **"Because the dictator <the real reason, as absurd as it is>."** — the reason is the punchline, said flat
   (*"…because the dictator thinks white brings luck."*).
3. **"<Name> runs your life."** (or *"And he runs your life."* when the name already came) — the dictator's name and
   country appear on screen with the red-eye portrait.
Then straight into scene 1 (`<Town>, <year>.`) and the same body as Dictator Roulette: "you live here", rules →
consequence → number, a mid-hook every ~30 s, flat ending with one dry irony line.

Examples of the hook shape (facts must be checked again before use):
- *In this town, you can't drive a black car. Because the dictator decided white brings luck. Gurbanguly
  Berdimuhamedov runs your life.* (Ashgabat, Turkmenistan, ~2018)
- *In this town, you can't own a typewriter. Not without the police knowing. Because the dictator wants every word
  on file. Nicolae Ceaușescu runs your life.* (Bucharest, 1983)
- *In this town, you can't wear blue jeans. Because the dictator says they're American. Kim Jong-un runs your life.*

## On screen (first 8 s)
1. 0–0.1 s: still, readable frame = the town at street level with a big red PROHIBITED sign over the banned object
   (thumbnail). 0.1–2.5 s: the object slides in / the sign stamps on it with a hit; header `FORBIDDEN TOWN · <TOWN>`.
2. ~2.5–5 s ("because the dictator…"): the dictator's portrait on the town's wall/billboard, eyes go red, reticle +
   glitch on the reason's punchline word (same lock-on/glitch as the roulette intro, see `intro_timeline.json`).
3. ~5–8 s ("<Name> runs your life."): full red portrait + name stack + flag (kit `portrait_<slug>`, `name_<slug>`),
   caption word by word, last word red; 0.3 s cut to black, then scene 1.

## Rules
- One ban per video, never repeated; the ban must come back once in the body (the payoff) and the ending may
  echo it (*"…and the cars? Still white."*).
- Title on Buffer/TikTok: *"In this town you can't <ban>"*; caption ends with a question: *"Which town next?"*.
- Swearing: none needed in this hook (the roulette's verdict line is not used here).
