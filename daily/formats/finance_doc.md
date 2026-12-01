# Format: finance_doc — a 60–85 s vertical finance documentary ("Aufstieg und Fall", how a company lost billions)

Owner's skill **Finance Documentary Studio** (2026-11-28), installed in `.claude/skills/finance-documentary-studio`.
Plan.py forces **engine `finance`** (9:16, the skill's own score, no channel track). Not horror: a true money story
told like a streaming-service business film, in the account's language. **Assigned (owner 2026-11-28): English (mandraketoons) and German (anna.20263, thai.1382). UK stories only (2026-12-01).** Model video: "Wirecard: 1,9 Milliarden, die es nie gab" (thai.1382, 2026-11-28).

## Niche: the United Kingdom only (owner 2026-12-01 — "nichar ao máximo o Reino Unido")
**Every video is a British money story**: a British company, brand, high-street chain, bank, fraud, bubble,
takeover or crash — or a foreign brand only through its UK story (Toys "R" Us UK, Blockbuster UK). Never a US,
German or Asian story without a UK centre. Same rule in every language: the German accounts tell British stories
in German (say in one short clause what the brand was for Britons: *„Woolworths – in England das Kaufhaus an
jeder Hauptstraße“*).
- **British angle in every line:** money in pounds (*"four hundred million pounds"*), British places (the high
  street, the City, Canary Wharf, a Sheffield factory), British institutions (Companies House, the FCA, the
  Serious Fraud Office, the Insolvency Service, the Bank of England, a Commons select committee, administrators),
  British memories (pick 'n' mix, Saturday at HMV, the Boxing Day sale, a Thomas Cook brochure).
- **Hooks that work for UK viewers:** nostalgia (*"Every British town had one. Now not a single one is left."*),
  the shop you still walk past, the pension or savings it took with it, the boss who walked away rich, the
  taxpayer bill. British spelling and British English in the English account (*colour, programme, £*).
- **Topic bank** (pick what people search now; never repeat one of the log; check every fact first):
  collapses — Woolworths, BHS, Debenhams, Arcadia/Topshop, Wilko, Comet, Phones 4u, Maplin, HMV (2013/2019),
  Toys "R" Us UK, Thomas Cook, Monarch, Flybe, Carillion, Northern Rock, Barings, Bulb Energy, Made.com, Cazoo,
  Patisserie Valerie, Wonga, Greensill, Woodford, Polly Peck, Maxwell and the Mirror pensions, MG Rover, DeLorean
  (Belfast), the Sinclair C5, Equitable Life, Lloyd's "Names", Rolls-Royce 1971; scandals — Tesco's 2014 accounts,
  the Post Office Horizon scandal (court and inquiry findings only), RBS and ABN AMRO, Thames Water's debt;
  rises and comebacks — Greggs, Primark, JD Sports, Gymshark, Dr. Martens, Burberry, Wetherspoon, Cadbury (and the
  Kraft takeover), Marks & Spencer, Aston Martin's IPO, Deliveroo's IPO, ARM, Dyson.

## Story (true, checkable — read the skill's `references/script.md`, `legal.md`, `research.md`)
- One real British company / brand / fraud / bubble per video (see the niche above). Topics people search now (the
  viral lab's UK research + the skill's research.md). Never repeat a company of the log.
- Sources: Companies House filings, annual reports, administrators' reports, FCA / SFO / Insolvency Service /
  CMA notices, Parliament (select committee reports, Hansard), Bank of England, BBC, FT, Guardian, Times, Reuters.
- **Every number from a real source** (annual report, SEC/EDGAR, Companies House, press release, reputable press)
  — check it with a web search before writing; if unsure, say "about" or leave it out. Note the sources
  in `<slug>/sources.md`. No financial advice, no defamation: documented facts only, court findings as findings.
- Shape (the skill's Shorts rule): **the most shocking fact in the first second** with its number
  ("This company was worth more than a 150-year-old bank. Its money never existed."), one idea, a new beat every 2–3 s:
  rise (one number) → the decision that doomed them → the fall (one number, the crash) → today (one image) →
  a last line that loops to the hook → a one-word comment question ("Did your town have one? Yes or no." / "Would you have bought the shares? Yes or no.").
- Write numbers as they are spoken (words), so the voice says them right.

## Picture (the skill's engine, `episode.py` in the project — studio.py setup writes the starter)
- Copy the structure of `examples/blockbuster/short/blockbuster_short.py` (the skill's Shorts rule: **the captions
  are the only words on screen**, plus small photo credits): `fin.photo` with real free photos from
  `scripts/photos.py` (Wikimedia Commons; one download at a time; vertical crops via `frm`/`to`, never one photo
  > 3 s), one or two clean `fin.chart(t, pts, '', ...)` that show what the narrator says (the crash turns red).
  `T('word')` matches word prefixes ('zwei' also hits 'zweitausend'): use `after=` to pin the right one.
  Crop bystanders' faces out with the focus; no photos of private people.
- A new picture every 2–3 s; never two number shots in a row. No AI images, no logos as the main picture.
- `python3 daily/studio.py stills <slug> …` → one contact sheet; `finish` renders, mixes, -14 LUFS.
