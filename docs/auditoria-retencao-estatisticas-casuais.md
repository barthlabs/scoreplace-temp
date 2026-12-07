# Retenção da sala casual e recálculo do desempenho

Leitura do commit `ff5a45843` em 07/12/2026, sem acesso a dados reais. Esta auditoria distingue o documento da partida, o histórico pessoal e as estatísticas recalculadas. É uma divergência de contrato a resolver antes de alterar retenção ou contadores.

## Fontes e ciclo observado

| Etapa | Caminho e comportamento |
| --- | --- |
| Resultado | `casualMatches/{id}` recebe `status: 'finished'`, `result`, participantes e carimbos pelo cliente (`js/views/bracket-ui.js`, `js/firebase-db.js`). |
| Histórico pessoal | Após salvar, o cliente pede `materializeOwnCasualMatchHistory`. A Function relê a sala e grava `users/{uid}/matchHistory/casual_<id>` **apenas para o UID do token**. A projeção guarda lados, placar e UIDs, mas fixa `durationMs: null`, `timeStats: null` e `playerStats: {}`. A falha da chamada é registrada no console do cliente; não bloqueia o fechamento. |
| Retenção | `cleanupOldCasualMatches` roda a cada 30 minutos e exclui salas `finished` após 30 dias pelo `finishedAt` ou carimbos de reserva. Não apaga no mesmo lote os históricos pessoais. |
| Contadores e troféus | `_computeBackfillStats` e `js/trophies.js` consultam `casualMatches` por `createdBy` e `playerUids`, deduplicam por ID, qualificam e contam partidas/vitórias. Não consultam `users/{uid}/matchHistory`. A rotina agendada `scheduledTrophyCheck` recalcula diariamente às 02:00 e escreve `_rankStats.casualMatchesPlayed`; `reconcileOwnTrophies` usa o mesmo cálculo. |

O comentário que diz que as estatísticas persistem separadamente é verdadeiro para a projeção de histórico, mas não para a origem do recálculo dos contadores. A projeção pessoal depende de confirmação própria e não substitui automaticamente a sala como fonte autoritativa para todas as pessoas citadas nela.

## Contraexemplo executado

Extraí e executei em memória a função vigente `_computeBackfillStats` de `functions/index.js`, injetando o módulo real `functions/casual-stats-core.js` e uma interface Firestore falsa que devolve os documentos pedidos. Cenário sintético: sala `finished`, UIDs `ana` e `bia`, `ana` no lado vencedor, 10 minutos entre criação e fim, e um registro pessoal `casual_sala` que permanece.

| Estado consultado | `casualMatchesPlayed` | `casualMatchesWon` |
| --- | ---: | ---: |
| Sala presente | 1 | 1 |
| Só o registro pessoal permanece | 0 | 0 |

O cálculo real ignorou a projeção pessoal nos dois estados. A execução prova o núcleo do recálculo com respostas controladas da consulta, não a cadência efetiva da agenda nem o estado de produção. A análise estática do agendamento e do TTL mostra que essa transição é possível após a limpeza normal. O ranking entre amigos usa `_rankStats`, portanto pode mostrar a contagem já reduzida enquanto o histórico pessoal ainda mostra a partida.

Troféus e níveis de marco já concedidos não são revogados pela rotina de reconciliação examinada: ela pula troféus existentes e só cria níveis superiores aos já registrados. Assim, um troféu de primeira vitória pode continuar visível ao lado do contador recalculado como zero. Não foi feita medição da frequência desse estado em contas reais.

## Decisões que faltam à spec

1. Definir se `casualMatchesPlayed` e vitórias significam **histórico de toda a vida** ou apenas salas ainda retidas. Os rótulos de troféu, marco e ranking devem seguir a mesma definição ou declarar períodos diferentes.
2. Se o desempenho for vitalício, escolher uma fonte durável e verificável antes de apagar salas: registro autoritativo por partida, agregado com recibo e reconciliação, ou outro modelo que suporte correção, exclusão e fusão sem aceitar atribuição unilateral de terceiros.
3. Definir o que acontece quando a materialização pessoal falha, quando alguém confirma o vínculo tardiamente ou quando a sala já passou pelo TTL. `materializeOwnCasualMatchHistory` hoje precisa reler a sala e devolve `not-found` após exclusão.
4. Conciliar o critério de partida em rajada da ficha (`durationMs` no histórico) com a projeção nova, que fixa `durationMs: null`, e com a qualificação de troféus, que usa carimbos da sala e limite diário próprios. Não presumir que os dois filtros têm o mesmo resultado.

## Limites da verificação

Este contraexemplo executa o corpo real do cálculo, mas usa respostas falsas do banco; não é teste de Function implantada. Rules, agendamento e chamada do cliente foram lidos no código. Não houve alteração de código de produto, dados ou publicação.
