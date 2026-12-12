# Dictator Roulette — os primeiros 9 s, quadro a quadro (medido em 10 fps nos 3 vídeos; Kim = modelo)

Os 3 vídeos têm a MESMA abertura, com 0,2 s de diferença. Canvas 576×1024 (nosso kit: 1080×1920). Voz: 0–2,9 "One of these dictators now
runs your life." · 2,9–4,6 "Let's see who it is." · 4,6–7,0 "<Nome> from <País>." · 7,0–9,0 "You are absolutely cooked."
(a palavra final aparece em vermelho com ponto: **COOKED.**)

## Camadas fixas da roleta (0–4,2 s)
1. **Fundo**: preto-vinho com 4–5 feixes de holofote vermelho cruzando no alto (formando "X/V"), chão com grade em perspectiva, brilho vermelho central.
2. **Título** "Dictator **ROULETTE**" (Dictator branco, ROULETTE vermelho, sans extra-bold, brilho vermelho suave), ~18 % do topo, centralizado, parado.
3. **Cabines (3 visíveis)**: painel de vidro escuro com borda vinho, lâmpada vermelha pequena no topo, anel vermelho no chão, boneco de corpo inteiro em pé, plaquinha branca com o nome acima ("MOBUTU", "NE WIN", "PINOCHET"…).
4. **Ponteiro**: linha dourada vertical fixa no centro (~48 % da largura) com triângulo dourado no topo — o "que ganha" é a cabine sob ele.
5. **Pílula inferior** "WHO RUNS YOUR LIFE?" com **10 bolinhas**: a bolinha acesa (vermelha) anda uma posição por cabine que passa → 10 ditadores na roleta (vistos: Mobutu, Ne Win, Pinochet, Trujillo, Kim, Stalin, Mao, Ceaușescu, +2).

## Linha do tempo
| tempo | o que acontece |
|---|---|
| 0,0 | quadro NÍTIDO e estático (Ne Win no centro): serve de capa/miniatura legível |
| 0,1–1,0 | roleta gira para a esquerda, ~1 cabine a cada 0,10 s, borrão horizontal forte (rostos viram faixas de "óculos"), nomes ilegíveis; bolinhas pulam 1 a 1 |
| 1,0–2,5 | desacelera (~1 cabine / 0,15–0,2 s); ainda borrada; luzes das cabines piscam |
| 2,5–3,5 | nomes voltam a ficar legíveis (CEAUȘESCU, TRUJILLO, KIM JONG-UN): a cabine sob o ponteiro cresce levemente (~+5 %) |
| 3,6 | para: Kim sob o ponteiro, "tick" de 2 quadros; vizinhas escurecem |
| 3,6–4,2 | 0,6 s de SUSPENSE: tudo parado, só os olhos do boneco se movem (esq→dir). Voz: "Let's see who it is." termina em 4,6 |
| 4,2–4,3 | título desliza/corta para a esquerda ("ictator ROULET" cortado); zoom ~3× na cabine escolhida |
| 4,3–4,4 | **retículo**: anel branco + 8 traços vermelhos giram e fecham no rosto; olhos viram vermelhos; sorriso de dentes aparece |
| 4,5 | **glitch**: corte RGB, barras horizontais, plaqueta "KIM JONG-UN" tremendo; o rosto estoura branco-vermelho |
| 4,6 | quadro todo vermelho-claro com barras (pico do impacto, 1–2 quadros) |
| 4,7 | **revelação**: retrato gigante (cabeça ~60 % da largura) com olhos vermelhos brilhando; nome empilhado: KIM (branco) / JONG-UN (vermelho) no peito; anel fino atrás |
| 5,0 | bandeira cai/balança no topo (~10 % do alto); "FROM **NORTH KOREA**" entra sob o nome (alinha com a voz "from North Korea") |
| 5,5–7,0 | mantém o retrato com leve respiração do feixe de luz (nada novo: a voz termina o nome) |
| 7,0 | legenda inferior esquerda "YOU ARE" (branca, sans bold) |
| 7,5 | "ABSOLUTELY" |
| 8,5–8,8 | **COOKED.** em vermelho + glitch de 1–2 quadros |
| 8,9–9,2 | 0,3 s de tela preta (corte seco, sem fade) |
| 9,2 | cena 1: noite azul, cabeçalho "DICTATOR ROULETTE · KIM JONG-UN · MON · 5:59 AM · PYONGYANG" e legenda "PYONGYANG." |

Variações: **Stalin** tem o flash branco antes do nome (4,5) e o nome "JOSEPH / STALIN" com STALIN vermelho sobreposto; a bandeira chega em 6,0 (mais tarde porque o nome é maior); "YOU ARE ABSOLUTELY" idem 7,0 / 8,0 + COOKED. Mao: igual a Kim.

## Por que funciona (primeiros 5 s)
- 0,0 já tem imagem forte e legível (capa); o movimento começa em 0,1 → o dedo para de rolar.
- A roleta é um *slot machine*: o cérebro espera o resultado → retenção até 4,6 s mesmo sem história.
- 0,6 s de suspense antes do impacto, glitch + retículo = "pico de adrenalina", e só então o nome é dito.
- O ditador vira personagem-título ("boss"), e a bandeira dá o contexto em 1 olhar.
- Nada de texto explicativo: marca, 10 bolinhas, ponteiro e nome já ensinam o jogo.

## Nosso kit (arte própria, nunca copiar a do original)
`daily/studio/kits/dictator_roulette/build_kit.py` → `assets/` (70 PNGs, 1080×1920): `bg_stage`, `vignette`, `red_flash`, `title`, `pointer`, `booth`, `plate_<slug>`, `reel_<slug>`,
`pill_0..9`, `reticle`, `portrait_<slug>` (olhos vermelhos + sorriso), `name_<slug>` (nome empilhado + FROM país), `glitch_00..03`,
`char_you/soldier/dad_ceausescu/dad_kim`, `header_template`, `counter_box`, `document`, `stamp`; `intro_timeline.json` = a tabela acima em dados;
`_preview.png` e `_demo_frames.png` para conferir. 10 ditadores: kim, mao, stalin, ceausescu, saddam, pinochet, mobutu, trujillo, newin, franco.
Bandeiras: não geradas — usar Wikimedia Commons (host liberado) e recortar no topo (~10 %); o texto do país já vem em `name_<slug>`.
Para novo ditador: adicionar uma linha em `CAST` e rodar o script.
