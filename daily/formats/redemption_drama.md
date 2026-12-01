# Format: redemption_drama — humiliation → reveal → apology → "Does he deserve a second chance?", told over a real public-domain film

Owner's idea (2026-11-30 / 12-01): the French "humiliation and second chance" dramas (a rich woman throws a
cleaner out → a photo / a letter reveals who she is → public apology → *« Une personne qui t'a humiliée
mérite-t-elle une seconde chance ? »*), but **no drawing**: the picture is real footage of ONE public-domain film,
re-told by our narrator. Model video: "Le gamin qu'il a humilié" (The St. Louis Bank Robbery, 1959, 41 s).
Plan.py forces **engine `pdfilm`** (daily/pdfilm.py), 9:16, 40–75 s, no channel track (our own score).
Not horror. **No account yet** — the owner assigns it in the sheet (Modelo-skill `redemption_drama`).

## Story shape (third person, past tense for the setup, present for the turn; short spoken lines)
1. **Line 1 = the insult, in quotes, already on a face** (*« Toi ? Tu n'es qu'un gamin. Tu conduis, et tu te
   tais. »*). No setup before it. Line 2: how the victim takes it (silent, eyes down) — one plain sentence.
2. **Pile it on once** — a second person laughs or joins in (*Max a éclaté de rire*). The viewer must be angry by 8 s.
3. **The turn** — the situation flips (an accident, the police, a fall, a fire, a visit from the past); the one
   who humiliated is now the one who needs help — or **a reveal object** (photo, letter, ring, medal, telegram)
   shows who the victim really is. Show it on screen if the film has it.
4. **The victim does the right thing** (comes back, helps, says the truth) — one line of dialogue, calm.
5. **The apology in quotes** from the one who humiliated (*« Je t'ai traité comme un moins que rien. »*) and the
   victim's short answer (*« Parce que moi, je n'abandonne personne. »*).
6. **Last line = the comment question**, always the same family: *« Une personne qui t'a humilié mérite-t-elle une
   seconde chance ? Oui ou non. »* (de: *„Verdient jemand, der dich gedemütigt hat, eine zweite Chance? Ja oder nein.“*;
   en: *"Does someone who humiliated you deserve a second chance? Yes or no."*).
- 3–4 named characters at most, short first names (Léo, Max, Clara…), **never the film's character or actor
  names**, never real people. Dialogue in « » (fr) / „ “ (de) / “ ” (en): the captions show it in cream.
- Our story, not the film's plot: the film is only the picture. Never say it really happened.
- Never copy the owner's reference scripts (the dress / the photo of Elena / the teacher / Juanito …): new
  people, new place, new reveal object every time. Read the log: never the same film stretch twice.

## Picture: one public-domain film, cast like actors
1. **Pick the film first, then write the story its shots can show.** Look for: a clear powerful man/woman vs a
   humble young one, faces in close-up, one tense event (a party, a robbery, a court, a storm, a fire), a reveal
   object, a crying or relieved face for the ending. Candidates (archive.org, marked Public Domain, US):
   *My Man Godfrey* 1936 (`MyManGodfrey1936` — rich family vs "forgotten man", ideal), *Penny Serenade* 1941
   (`penny_serenade`), *Meet John Doe* 1941 (`meet_john_doe`), *Little Lord Fauntleroy* 1936, *Jane Eyre* 1934
   (`jane-eyre-1934`), *Of Human Bondage* 1934 (`of-human-bondage-1934`), *A Star Is Born* 1937, *Life with Father*
   1947 (`LifeWithFather`), *Scarlet Street* 1945 (`ScarletStreet`), *Detour* 1945 (`detour1945HD`, not the
   colorized one), *The Stranger* 1946 (`BBOTheStranger1946`), *The St. Louis Bank Robbery* 1959
   (`Saint_Louis_Bank_Robbery`). `python3 daily/pdfilm.py search "<words>"` finds more.
2. **Rights:** only items archive.org marks Public Domain (`get` refuses others). Avoid colorized, remastered,
   Blu-ray/web rips and "[P&M]" copies (`search` flags them RISK): a new restoration can have its own rights and
   TikTok Content ID. Never use the film's sound (music/dialogue): pdfilm drops it. The credit line is automatic.
3. `python3 daily/pdfilm.py get <identifier>` (≈ 2–5 min: download + every shot found + sheets). Look at
   `sheets/sheet_*.jpg` (one thumbnail per shot, labelled with its start second) and **cast it**: write down which
   face is which of your characters and keep it — the same face = the same character all video long.
   Then write the story. `pdfilm.py sheet <id> <from> <to>` = 1 frame/s of a stretch to time a shot exactly.
4. `studio.py setup …` (voice), then **edit.json**: `shots` = `[voice time, film time, x focus]`, one per
   sentence or half-sentence, a new picture every 1.5–3.5 s (the model: 2.3 s), the line's speaker or listener
   on screen (reaction close-ups after the insult and after the apology). `x` 0..1 moves the vertical crop to
   the face (0 = left, 1 = right, default 0.5). `band` = the title on top (≤ 28 chars, e.g. LE GAMIN QU'IL A
   HUMILIÉ). `hot` = 6–10 key words in yellow (the insult word, the turn, chance, oui, non).
   `python3 daily/pdfilm.py check <slug>` must pass: **no shot may cross a cut of the film** (2026-12-01: a shot
   of Léo ran on into a woman's face).
5. `work/score.json` (studio score.py moods): `tense` under the insult, `sad` when the victim is silent,
   `danger` with `build` under the turn, 1.5–2 s `silence` right before the reveal/return line, `sad` under the
   apology, `hopeful` with `build` under the question. SFX: at most a `thud` on the turn and a soft `ting` on the
   last line. Then `studio.py stills` (check every face = its character, crops on the faces) and `finish`.

## Title / caption
Title = the insult or the turn (*Le gamin qu'il a humilié*, *Elle l'a jetée dehors*). Caption: the question +
`#drame #secondechance #film` (in the language) + "Extraits : <film> (<year>), domaine public".
