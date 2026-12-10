# Diagnóstico das contas e plano para monetizar — 07/12/2026

Dados: métricas do Buffer dos últimos 120 dias (15 perfis, ~580 posts), `stories.jsonl` do Drive,
busca no TikTok de 60 vídeos "In this town" da última semana, e um vídeo nosso (mandraketoons, 05/12) analisado quadro a quadro.

## 1. O que deu errado

**1. Nenhum vídeo nosso passa do primeiro teste do TikTok.**
O TikTok mostra todo vídeo para um grupo pequeno (algumas centenas de pessoas) e só empurra adiante se esse grupo assistir.
A mediana de **todas** as 15 contas fica entre 600 e 750 views, e o máximo de um vídeo do pipeline em 120 dias foi 2.445.
Ou seja: os vídeos morrem no grupo de teste, todos os dias, em todos os formatos.

**2. As pessoas saem nos primeiros segundos.**
Tempo médio assistido: 6 a 17 s em vídeos de 61 a 80 s, ou seja, só **10 a 22 %** do vídeo.
Para o TikTok empurrar, um vídeo de 1 min+ precisa segurar bem mais que isso.
Os blocky3d desde 04/12 melhoraram um pouco (17–22 %), mas continuam abaixo do necessário.

**3. Nada é compartilhado.** Os vídeos do pipeline tiveram cerca de 6 compartilhamentos em ~200 posts.
Os seus posts manuais que estouraram tiveram centenas. Compartilhamento e "salvar" são o que mais empurra um vídeo.

**4. As contas não têm identidade.** Em cerca de 2 meses cada conta passou por 4 a 7 formatos
(confession → finance_doc → mindset → redemption_drama → space_killer → parable → rule_horror…) e até trocou de idioma
(anna: notícias do Reino Unido em inglês → terror em alemão; thai: telenovela → guia de sobrevivência em alemão).
Assim o algoritmo não sabe para quem mostrar, e quem segue não sabe o que esperar.

**5. O que funcionou foi outra coisa, e quase sempre manual:**
| conta | vídeo | views |
|---|---|---|
| kaelusuxkzx | recortes de telenovela | 462 mil, 23 mil, 18 mil |
| thai.1382 | recorte de telenovela | 161 mil |
| anna.20263 | notícia do Reino Unido (incêndio em Nottingham) | 50 mil |
| mandraketoons | "UK couple on PIP" / AI fruit drama | 36 mil / 34 mil |
| thai.1382 | AI fruit drama | 11 mil |
Isso prova que as contas **conseguem** ser distribuídas quando o vídeo segura a pessoa.
Mas recorte de novela é conteúdo de terceiros: **não monetiza** (o Creator Rewards exige conteúdo original) e dá risco de strike.

**6. A nota do "viral lab" não prevê views.** A correlação entre a nota do roteiro e as views ficou entre −0,46 e +0,13 nas contas.
A aprovação com 80+ dá uma falsa segurança: hoje ela não filtra nada.

**7. O que o vídeo de 05/12 mostra (mandraketoons, blocky3d, 77 s):**
- O 1º segundo é um rosto parado. Não acontece nada na tela e não há título com a premissa.
- O enquadramento corta cabeças, os personagens ficam de pé parados, e o cenário (um escritório vazio) se repete do início ao fim.
- A premissa é fraca: "fui cobrado 20 libras no caixa". Não tem ameaça nem algo absurdo.
- A legenda mostra uma palavra por vez, sem frase-gancho fixa no topo.

**8. Não é o Buffer:** o dono testou postando pelo celular e também ficou em ~600 views (07/12). O gargalo é o vídeo
(gancho e retenção). Outra possibilidade: as contas estarem com baixa confiança no país-alvo.
**Possível limite de alcance (resta verificar no app).** 15 contas com medianas quase idênticas (~600–700),
postando pelo Buffer, para países (Reino Unido/Alemanha/França) onde o celular que opera as contas não está.
Os perfis paralelos com hashtags repetidas (#dearwhitepeople #lonelygirl #britishgirls) também podem marcar as contas como spam.

## 2. O que está funcionando agora no TikTok: "In this town"

Fiz uma busca de 60 vídeos da última semana:
- **Mediana: 564 mil views.** Contas com só 3 a 15 mil seguidores chegam a 2–3,5 milhões.
- Exemplos: "In this town, anything you find becomes YOURS" (16 mi), "In This Town, My Power Was a Question Mark" (5,8 mi),
  "In this town, when you fall asleep, you float" (3 mi), "whatever your name spells backwards happens to you" (1,6 mi).
- **Duração mediana: 1min56s**, que passa de 1 min e entra no Creator Rewards.
- Salvamentos ~0,9 % e compartilhamentos ~0,7 % das views, mais de 10× os nossos.

**O segredo da fórmula:**
1. **A regra absurda é o gancho.** A 1ª frase (e o texto fixo na tela) é "In this town, [regra impossível]".
   Em 2 s a pessoa já entende o mundo e quer saber o que acontece com o narrador.
2. **A regra atinge o narrador em 1ª pessoa**, com algo pessoal em jogo (família, criança, nome, aniversário).
3. **Há uma virada a cada 10–15 s**: a regra tem uma brecha, alguém trapaceia, o custo aparece.
4. **O final é um cliffhanger ou uma pergunta** ("o que você faria?"), seguido de Parte 2, Parte 3… Série gera seguidor.
5. **O visual é simples, mas sempre em movimento.** Personagem inteiro em quadro, cenário mudando, ação já no 1º quadro.

## 3. Plano

### Fase 0 — esta semana: arrumar a base
- [ ] **Um nicho fixo por conta, sem trocar mais.** Proposta: mandraketoons = "In this town" em blocky3d, em inglês.
      As outras contas param ou repetem o mesmo formato traduzido só **depois** que a mandraketoons provar o formato.
- [ ] **Parar os perfis paralelos de hashtag repetida** (#dearwhitepeople #lonelygirl…): ficam em ~600 views e podem marcar o conjunto como spam.
- [x] ~~Testar postando pelo celular~~: feito, também ~600 views. Resta ver no app: Ferramentas do criador → Status da conta.
- [ ] ~~Testar o limite de alcance:~~ postar 3 vídeos **direto pelo app no celular**, com um som em alta, numa conta,
      e comparar com os do Buffer. Ver também no app: Ferramentas do criador → Status da conta (se há restrição de "Para você").
- [ ] **Não usar #roblox se o vídeo não for feito no Roblox.** Usar #inthistown #storytime #animation #scarystory.

### Fase 1 — 14 dias: um formato, uma conta, medir retenção
**Implementado em 07/12** (ramo do pipeline): mandraketoons no formato `in_this_town`, **30 s, 2 vídeos por dia**
(14:00 e 19:00, horário de Londres; a 2ª linha foi adicionada na planilha), título fixo da premissa no topo, séries de 3 partes.
Vídeos de 30 s seguram mais a retenção, mas **não contam para o Creator Rewards** (só acima de 1 min): é a fase de crescer.
Perto de 10 mil seguidores, voltar para 65–80 s.
Regras para cada vídeo:
1. **Quadro 1 com ação** (porta abrindo, alguém correndo, sirene) e o título fixo "In this town, …" no topo durante o vídeo todo.
2. **A 1ª frase falada é a regra**, em até 2 s, com no máximo 12 palavras.
3. **Personagem de corpo inteiro**, sem cortar a cabeça, e cenário novo a cada virada (3 a 5 lugares por vídeo).
4. **Virada a cada 10–15 s** e final em cliffhanger com "Part 2?".
5. **Duração:** começar com 65–75 s. Só passar para 90–120 s quando o tempo médio assistido passar de 30 s.
6. **Séries de 3 a 5 partes**, postadas em dias seguidos no mesmo horário.

Meta para seguir em frente: **tempo médio ≥ 35 % e algum vídeo ≥ 10 mil views** em 14 dias.

### Fase 2 — escalar o que funcionou
- Levar o formato aprovado para as contas em alemão e francês, com a mesma fórmula e histórias novas no idioma.
- Trocar a nota do viral lab por uma medida real: retenção e views dos primeiros 3 dias de cada gancho.

### Fase 3 — dinheiro
- **TikTok Creator Rewards:** 10 mil seguidores, 100 mil views em 30 dias, vídeos originais com mais de 1 min. Existe para Reino Unido, Alemanha, França e Brasil (confirme no app).
  Paga por mil views "qualificadas", então retenção alta paga mais.
- **YouTube Shorts** (Coyote's Jazz): os mesmos vídeos. Monetiza com 1 mil inscritos + 10 mi de views de Shorts em 90 dias.
- **Séries geram seguidores**, e seguidores destravam o Creator Rewards. Por isso a Fase 1 aposta em séries.

## 4. Conferência de 10/12 (3 dias de in_this_town, 30 s, 2/dia)
| vídeo | views | tempo médio | % assistido |
|---|---|---|---|
| A Pound Per Word (P1) | 642 | 14,4 s | **44 %** |
| A Pound Per Word (P2) | 627 | 9,3 s | 31 % |
| The Till Charges Years (P1) | 668 | 9,3 s | 33 % |
| The Till Charges Years (P2) | 415 | 8,4 s | 27 % |
| The Till Charges Years (P3) | 596 | 10,8 s | 34 % |
| Your Price Tag (P1) | 563 | 11,0 s | 37 % (8 % de engajamento) |

- **A retenção dobrou** (27–44 % contra 9–23 % antes), mas o tempo médio (~10 s) não bateu a meta de 15 s.
- **As views não mudaram:** 415–668. A meta de 2 mil views não foi atingida.
- As **Partes 2/3 seguram menos que a Parte 1**: quem cai no vídeo sem ter visto a parte 1 sai.
- **Achado principal:** desde o começo de novembro, **as views de todas as 15 contas ficam presas numa faixa estreita**, seja qual for o vídeo.
  Out/2026: 18 % dos posts entre 450 e 750 views, 10 % melhores acima de 11 mil, máximo 462 mil.
  20/11–08/12: **60–64 %** dos posts entre 450 e 750 views, 10 % melhores abaixo de ~1 mil.
  Vídeos com 44 % de retenção ou 10 % de engajamento recebem as mesmas ~600 views que vídeos ruins.
  Isso aponta para um **teto na conta (ou no conjunto de contas)**, não só no conteúdo.
- Suspeitas, por ordem: (1) 15 contas operadas do mesmo aparelho/rede, num país diferente do público-alvo;
  (2) penalidade por reposts (recortes de novela, out/2026); (3) mudanças do começo de novembro
  (postagem diária em massa, rótulo de IA em todos os posts desde 10/11).

### Próximos passos
1. **No app (o dono):** TikTok Studio → um vídeo recente → origem do tráfego (% Para você × Seguindo) e **países** da audiência;
   e Configurações → Status da conta (violações/restrições). Isso diz qual suspeita é a certa.
2. **Manter** in_this_town, 30 s e 2 por dia, mas **cada parte precisa se sustentar sozinha**:
   regra + gancho novo em toda parte, sem depender da anterior.
3. **Testar uma conta nova em português (Brasil)**, no país onde o celular está, com o mesmo formato.
   Se ela passar das ~600 views, o problema é o país/a confiança das contas atuais. O Creator Rewards também existe no Brasil.
