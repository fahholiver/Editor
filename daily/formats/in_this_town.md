# Format: in_this_town — "In this town, [impossible rule]" told by the hero, in parts

> **Engine: `blocky3d`, 9:16** (owner 2026-12-07): the account's fixed cast and hero
> (`daily/studio/blocky3d_cast/<account>.json`, rules in `daily/studio/README.md` "blocky3d").
> Why this format: our videos stop at ~600 views on every account and every format, posted from Buffer or the phone. People leave
> after 6–17 s of 60–80 s. A search on 2026-12-07 found 60 "In this town" videos from that week with a median of 564k views,
> 2–3.5 M views on accounts with only 3–15k followers, a median length of 1:56, and saves/shares ~0.9 % / 0.7 % of views
> (ours: ~0). Plan: `PLANO_CRESCIMENTO.md` (branch claude/eager-clarke-k7wbnf). Techniques only: never copy a story,
> rule, line or character from those videos.

Follow the 5-step formula in `STORY_BRIEF.md`, with the shape below.

## Shape
1. **Line 1 = the rule, said in ≤ 12 words, at 0 s:** *"In this town, [an impossible rule everyone obeys]."*
   It must be concrete, visual and absurd, and you must get it at once (examples of the *kind*, do not reuse:
   *every lie you tell grows on your skin; at 18 you get the job your shadow chooses; the till charges you what
   you're worth*). The rule always touches money, family, age, names, time or bodies: something every viewer has.
2. **Line 2 = how it hits ME, today:** *"Today it was my turn."* / *"And I just broke it."* The hero narrates in
   first person, past or present tense. Personal stakes: a sister, mum, a birthday, rent, the job.
3. **A turn every 6–8 s** (3 turns in 30 s), each a concrete thing you can see: a loophole, someone cheating the rule, the price showing up,
   the town reacting (a crowd turning to look, a siren, a number on a screen), a secret about the rule.
   Never two turns of the same kind in a row.
4. **The cost comes due:** the hero pays, or someone close pays for him. Something visible changes forever.
5. **Ending (last 4–5 s): cliffhanger + comment question**, echoing a word of line 1:
   *"…and then the till printed my sister's name. Would you have paid? Part 2 tomorrow."*
   The last line must contain the question (the viral lab checks it).

## Series
- Every story is a **series of 3 parts** (publish with `--series "<title>" --part N`). With 2 posts a day
  (`mandraketoons` + `mandraketoons-2`), the 2nd slot continues the 1st slot's series that same day: a story takes 1.5 days.
  Part 2/3 open with the rule again plus the last cliffhanger in ≤ 8 words, then the consequence at once.
  Part 3 has a real ending, still with a question (*"Would you have stayed in this town?"*). The day after Part 3, start a new town rule.
- Read the account's last log entry (`series`, `part`) to continue. Never skip a part.

## On screen (`work/overlay.json`, drawn over the rendered frames by `tools/overlay.py`)
- `"title"`: the premise, pinned at the top for the **whole video**, written exactly as line 1 is said and in the account's
  language (*"In this town, the till charges you what you're worth"*). `finish` refuses to render without it.
- `"part"`: `null` for Part 1, `2` / `3` for the next parts (small "Part N" tag top-left).
- Keep heads and faces **below y ≈ 450 px** and above the captions (y ≈ 1300–1500): the title lives at y ≈ 190–420.

## Picture (blocky3d), the rules that fix our retention
1. **Frame 0 shows the rule already at work**: something moves, glows, prints or chases in the very first frame.
   Never open on a still face.
2. **Full bodies in the wide shots**, faces whole in the close-ups: never crop a head at the frame edge.
3. **A new place on every turn** (3–5 sets per video: street, plaza, home kitchen, shop, night field…). The town
   itself is a character: show crowds obeying the rule.
4. Cut every 1.5–2.5 s, a reaction close-up on every turn, and something always moving (walks, gestures, effects).
5. The hero is in uniform in the first 3 s (cast rule), but the story is about the town, not the shop.

## Length: 28–35 s, 2 posts a day (owner 2026-12-07, growth phase)
The same 6–17 s people watch today is 10–22 % of a 75 s video but 30–55 % of a 30 s one, and completion is what
gets a video past the test batch. Two posts a day = two tries a day. **30 s videos do not count for Creator Rewards
(> 1 min only)**: when the account nears 10k followers, the owner moves `seconds` back to 65–80 s (and later 90–120 s).
30 s = ~95 words at speech_speed 1.3: one rule, three turns, one cliffhanger. Nothing else.

## Title / caption / hashtags
- Title = the rule in a few words (*The Till Knows Your Worth*).
- Caption: line 1 + an emoji + the question, then `#inthistown #storytime #animation #scarystory #fyp`.
  **No `#roblox` tags**: our videos are not made in Roblox, and no Roblox avatars, logos or maps either (cast rule).
