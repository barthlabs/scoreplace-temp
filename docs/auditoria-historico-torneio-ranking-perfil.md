# Histórico do perfil: torneio ou ranking

Prova dirigida em memória em 07/12/2026. A ficha de desempenho junta jogos de fontes diferentes e distribui competições do Scoreplace entre as abas “Torneios” e “Rankings”. Essa classificação é apresentação derivada de uma regra do torneio; o nome ou ID do evento não deve escolhê-la.

## Caminho e contraexemplo

`js/views/match-history.js::_spScoreplaceItems` entrega `tournamentFormat` como string do resultado. Para outra pessoa, `js/views/tournaments-enrollment-report.js::_lzJogosDoScoreplace` também produz uma string em `tournamentFormat`. `_lzJuntarScoreplace` guarda esse valor em `c.fmt` e chama `window._isLigaFormat(c.fmt)` quando o helper existe. O helper real, em `js/views/tournaments-utils.js`, espera um **objeto** e lê `t.format`. Sua chamada com `'Liga'` devolve `false`; com `{format:'Liga'}` devolve `true`. O regex de fallback só roda quando o helper está ausente.

Executei `_isLigaFormat` e `_lzJuntarScoreplace` extraídos dos módulos atuais, com um item oficial sintético de `tournamentFormat:'Liga'`, UID e ID arbitrários, e stubs de DOM/apresentação. Resultado: `tour:1`, `rank:0`, item em `tour`, nenhum erro. Isto prova a classificação incorreta nessa entrada, sem consultar Firestore nem afirmar quantos perfis reais são afetados.

`tests/letzplay-game-cards.test.js` passou (46 verificações), mas a asserção desta área apenas procura `_isLigaFormat` no corpo da função e a presença das duas chamadas `juntar`; ela não verifica o tipo do argumento nem a aba escolhida. Assim, verde nesse teste não cobre o comportamento medido.

## Origem e suficiência do dado

Na rota paginada do servidor, `functions/result-history-page-core.js::readResultHistoryPage` relê a raiz autorizada e envia `format:root.format` em cada item. `js/views/match-history.js` repassa isso como string `tournamentFormat` para o histórico próprio. A rota de terceiros em `tournaments-enrollment-report.js::_lzItemDeResult` usa `r.format` ou `t.format`, também como string. Portanto, o contraexemplo acima não se explica por ausência do campo numa das rotas: o tipo de entrada é string nas duas.

Essa string também é semanticamente insuficiente para uma decisão nova sobre a **competição inteira**. Em reprodução com `FORMAT2.compileToPhases`, uma classificatória Rei/Rainha isolada e a mesma classificatória seguida de eliminatória produziram ambas `topLevel.format:'Liga'`; as fases foram, respectivamente, `[classification]` e `[classification, elimination]`. Uma eliminatória direta produziu `format:'Eliminatórias Simples'`. A rota de histórico não envia a topologia das fases nem uma classificação editorial explícita. Assim, passar `{format:c.fmt}` corrigiria o defeito de tipo para o legado, mas ainda não definiria o destino de um torneio híbrido por regra de produto.

## Contrato a fechar

1. Separar **formato esportivo** de **tipo de apresentação da competição**. O rótulo legado `Liga` deve ser classificado coerentemente enquanto essa compatibilidade existir. Não presumir que toda classificatória por pontos seja um ranking nem que o futuro ranking Paineiras terá um único formato esportivo; duas topologias diferentes já compartilham `format:'Liga'`. A distinção final das abas é decisão de produto ainda aberta.
2. Usar uma representação com contrato de tipo definido para classificar a competição: objeto do torneio/fase quando disponível ou uma projeção explícita, sem passar string para helper que lê `t.format`. A mesma regra deve valer para o histórico próprio e o de terceiros e para os contadores das abas.
3. Provar com itens sintéticos de Liga, eliminatória e combinação de fases; conferir aba, contador e ordem temporal junto às linhas do LetzPlay. Variar nome e ID mantendo as escolhas iguais. Distinguir histórico antigo sem formato conhecido de ranking confirmado; não adivinhar pelo nome do evento.

Nível **P** para o agrupador real com item sintético e stubs de apresentação e para as três topologias compiladas em memória; **T** (trilha localizada) para a proveniência do campo nas duas rotas de histórico. Composição integrada com a Function, tela em navegador, Firestore e dados reais permanece sem prova **G**. `tests/result-history-page-core.test.js` e `tests/jogo-so-com-placar.test.js` também passaram, mas não verificam o destino de uma competição entre abas. Nenhum código de produto foi alterado nesta auditoria.
