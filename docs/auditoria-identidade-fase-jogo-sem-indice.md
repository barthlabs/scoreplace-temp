# Auditoria: identidade da fase de um jogo sem índice

Base: código local em 07/12/2026. Cenário sintético de duas fases; nenhum torneio real foi consultado ou alterado nesta passagem.

## Contrato de domínio

A fase de um jogo é um fato da criação do confronto. Avançar o indicador operacional `currentPhaseIndex` não deve mudar retrospectivamente a fase, a pontuação, o rótulo ou o tratamento de W.O. de um jogo já criado. Uma partida cujo vínculo não possa ser demonstrado deve ser tratada como ambígua até haver evidência suficiente para corrigi-la; o índice global corrente não identifica sua origem.

## Leitores observados

- `js/views/tournaments-utils.js::_phaseForMatch` usa `match.phaseIndex` quando presente; se ausente, usa `t.currentPhaseIndex`. `js/views/dashboard.js` consulta esse helper para rótulos de partidas recentes e de rodadas.
- `js/views/wo-claim.js::_woIsKnockoutMatch` também usa `_phaseForMatch` para jogos sem `group`, depois das exclusões de folga e Rei/Rainha. Portanto a mudança do índice global pode alterar a classificação operacional de W.O. de um jogo sem índice e sem grupo.
- `js/views/bracket-model.js::_phaseScoringForMatch`, usado por `js/store.js::_effectiveScoring`, escolhe `t.phases[(match.phaseIndex || 0)]`. Para o mesmo jogo sem índice, a pontuação continua ligada à primeira fase. O teste `tests/formato-da-partida-por-fase.test.js` cobre a pontuação por fase, mas não cruza esse fallback com o leitor de rótulo e W.O. após avanço.

## Prova dirigida e alcance

Executei as atribuições literais dos três helpers em VM. Torneio sintético: fase 0 `classification` com pontuação geral de 7, fase 1 `elimination` com pontuação própria de 6. Jogo `legacy` sem `phaseIndex` e sem `group`: com `currentPhaseIndex=0`, os leitores deram `classification`, alvo 7 e W.O. não eliminatório; ao mudar apenas `currentPhaseIndex` para 1, deram `elimination`, **alvo 7** e W.O. eliminatório. Controle com `phaseIndex:0` permaneceu em `classification`, alvo 7 e W.O. não eliminatório nos dois estados.

Nível **P** apenas para esses helpers em memória; as referências de dashboard e store foram verificadas estaticamente. Não houve renderização do navegador, claim de W.O., transação nem consulta atual à produção. O registro histórico [E08](reforma-etapas-3-4.md) documenta auditoria independente em 02/11/2026 com **360/360 índices corretos** naquele corte; os cenários anteriores com índices ausentes são etapas já superadas desse trabalho. Logo, esta prova não demonstra defeito em qualquer torneio real atual. Ela demonstra um contrato inconsistente no fallback ainda presente no código, relevante para dados importados, migrações incompletas e novos escritores.

## Decisão e prova necessárias

Fixar `phaseIndex` na criação de cada jogo em todas as partes físicas e portas de escrita. Para documento legado sem vínculo, procurar evidência estável de origem no agregado e nas partes; quando não houver, sinalizar ambiguidade e preservar leitura integral, sem atribuir fase por `currentPhaseIndex` ou pelo nome do torneio. Unificar resolução de fase para pontuação, rótulos, resultado e W.O. sob essa política. Testar com duas fases, jogo antigo após avanço, grupo e eliminatória, correção de resultado e W.O.; conferir documento fresco e todos os espelhos após a transição. Qual política de operação permite continuar com um jogo genuinamente ambíguo ainda exige decisão do produto.
