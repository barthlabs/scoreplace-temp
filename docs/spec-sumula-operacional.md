# Súmula operacional derivada do torneio

Base: checkout `44961f9ca`, 08/12/2026. Esta passagem examina `js/views/tournament-sumula.js` e o resolvedor de pontuação em `js/views/bracket-model.js` com torneios sintéticos. Não houve leitura de torneio real, clique no navegador ou alteração do produto.

## Papel e fonte observados

`_downloadTournamentSumula` constrói localmente PDF ou pacote ZIP a partir do torneio que está no cliente e de `_collectAllMatches(t)`. Aceita organizador ou árbitro confirmado, e recusa geração sem jogos/chave. A interface oferece o comando no detalhe e na chave. A súmula ordena confrontos datados por horário/quadra, separa os não datados, pode projetar a próxima chave, gera folhas de placar, chave, listas de chamada e presença, e acrescenta histórico de alterações do elenco quando o leitor de proveniência responde. Nenhuma dessas folhas é a autoridade do resultado; partidas, placares e grade são fatos de outras fontes.

`collect` devolve um único `model.scoring = scoringFor(t)`. Esse helper prefere `t.scoring`, recorre à primeira fase apenas se a raiz não tiver pontuação e guarda `slots`/`gamesPerSet`. `scorePage` usa o mesmo objeto para **todas** as folhas classificatórias, tanto no cabeçalho como na quantidade de campos de placar. O resultado efetivo de um jogo, porém, usa `_phaseScoringForMatch(t, match)`: uma regra própria em `phases[match.phaseIndex].scoring` prevalece sobre `t.scoring`.

## Contraexemplos executados

Executei `ScoreplaceSumula.collect` e `makePages` com uma partida datada na fase 0 e comparei ao `_phaseScoringForMatch` real:

| Configuração sintética | Regra efetiva do jogo | Súmula gerada |
| --- | --- | --- |
| `t.scoring:{type:'simple',target:7}` | Simples, alvo 7 | Cabeçalho “1 set de 6 games”; `model.scoring` contém `type:'simple'`, mas o gerador não usa o alvo no rótulo. |
| `t.scoring` de um set a 6; `phases[0].scoring` de melhor de três sets a 7 | Regra própria da fase, `setsToWin:2`, `gamesPerSet:7` | Cabeçalho “1 set de 6 games” e um campo de placar por lado. |

`node tests/tournament-sumula.test.js` passou. O teste cobre muitas estruturas e a geração do PDF, mas estes dois casos não estavam entre seus cenários. A sonda provou o modelo e os comandos da página em memória; não mediu legibilidade, impressão nem se uma configuração real já contém essa combinação.

## Contrato a reconstruir

Cada confronto impresso precisa carregar a regra efetiva pela fase, com um rótulo e campos adequados a pontuação simples, sets e regras customizadas. Quando uma folha mistura fases com pontuações distintas, a regra deve ser identificada por jogo ou as folhas devem ser agrupadas por regra; um único cabeçalho global não pode descrevê-las incorretamente. O número de campos de placar não pode ser inferido de `t.scoring` para uma partida com override. A súmula deve preservar origem, identidade, categoria, agenda e histórico sem se tornar uma nova fonte desses fatos. Verificar a mesma configuração em IDs distintos, fases múltiplas e jogos sem `phaseIndex` antes de mudar o gerador; a apresentação final pertence ao design system.
