# Auditoria do resumo de pontuação no cartão do torneio

Base: checkout `74ca3dfa2`, em 08/12/2026. Prova em memória com dois IDs sintéticos, sem consulta ou alteração de torneio real. O alvo é o cartão de configuração da lista e do painel, não a ficha de criação/edição nem o placar oficial.

## Contrato e trilha

O organizador pode escolher pontuação própria para a eliminatória em `fmt2.eliminatoria.scoring`; `FORMAT2.compileToPhases` a projeta para `phases[i].scoring`. `js/views/bracket-model.js::_phaseScoringForMatch` lê a fase do jogo e herda `t.scoring` apenas quando a fase não tem regra própria. A [auditoria da validação do placar](auditoria-validacao-placar.md) delimita falhas distintas na aceitação do resultado pelo servidor.

`js/views/tournaments-utils.js::_buildTournamentConfigBox` é consumido por `tournaments.js` e `dashboard.js`. Seu `fmtScoring()` lê somente `t.scoring`; o detalhamento “Formato da partida” e o resumo recolhido chamam esse mesmo helper. O título do cartão pode listar as fases, mas isso não altera a fonte da pontuação exibida. `js/views/rules.js::fasesFormatoHtml` já percorre `phases[]` e distingue regras próprias de fases que herdam; esse leitor oferece uma referência de semântica, sem provar que seu texto ou layout deva ser copiado.

## Prova dirigida

Para `sintetico-a` e `sintetico-b`, montei `t.scoring={type:'sets',setsToWin:1,gamesPerSet:6}` e duas fases: classificatória sem regra própria e eliminatória com `setsToWin:2`. A função real `_phaseScoringForMatch(t,{phaseIndex:1})` devolveu `2` em ambos. O HTML real de `_buildTournamentConfigBox` continha `1 set`, mas não `Melhor de 3`, em ambos. Portanto o resumo apresenta só a regra geral apesar de haver partida eliminatória com outra regra efetiva. A sonda não avaliou o DOM, o estilo nem um torneio persistido.

`node tests/formato-da-partida-por-fase.test.js` passou com 51 asserções; cobre a compilação, o leitor da partida e uma verificação estrutural da tela de regras. `node tests/config-summary-tiebreak-at.test.js` passou com cinco asserções; seus fixtures fornecem apenas `t.scoring` e não exercitam uma segunda fase. Esses resultados não cobrem a divergência do cartão.

## Especificação a preservar no novo design system

Um resumo de pontuação deve identificar a regra efetiva de cada fase aplicável, incluindo herança da regra geral, e distinguir edição local ainda não salva. A mesma decisão deve produzir o mesmo resumo para torneios de nomes e IDs diferentes. Não usar `t.format`, nome do evento ou fase corrente como substituto de `phases[i].scoring`. Antes de implementar, testar criação, edição, reabertura e cartão nos dois destinos, com classificatória, abertura e eliminatória; verificar também pontuação simples, sets, tie-break e fase sem regra própria. A ordem visual e o texto final do resumo serão definidos no design system com o proprietário.
