# Pódio calculado sem resultado em encerramento legado

Base: commit `797acb47c`, 08/12/2026. Leitura das portas de encerramento e do cartão, mais execução do renderizador real com dados sintéticos. Não houve Firestore, navegador, torneio real ou alteração do produto.

## Trilha observada

A [prova da callable de encerramento antigo](auditoria-encerramento-legado-jogo-pendente.md) mostrou que `finishTournament` pode gravar `status:'finished'` e `finishedAt` com jogo pendente em `rulesContractVersion:1`, sem `titleAwards`. Em `js/views/tournaments.js`, o cartão chama `_renderPodiumsAndClassif(t)` quando `isFinished` é verdadeiro, exceto se `_isAutoClosed(t)` indicar abandono. O `finished` legado da callable não recebe essa marca.

Em `js/store.js::_renderPodiumsAndClassif`, o ramo de Liga/Suíço sem chave chama `_computeStandings(t)` sempre que há `rounds`. Se a lista tem entradas, ele usa as três primeiras para `_buildPodiumHtml` com o rótulo “Campeão”. Esse ramo não exige que todas as partidas tenham resultado, nem `titleAwards`, nem fechamento esportivo validado. O cabeçalho produzido é “🏆 Torneio Encerrado”.

## Prova dirigida

Executei `window._renderPodiumsAndClassif` pelo `tests/render-harness.js` com quatro participantes sintéticos, uma rodada contendo dois confrontos, `format:'Liga'`, `rulesContractVersion:1` e `status:'finished'`:

| Resultados na rodada | Texto do HTML renderizado |
| --- | --- |
| A venceu B; C × D pendente | “🏆 Torneio Encerrado”, “🥇 A Campeão”, demais posições calculadas |
| A × B e C × D pendentes | “🏆 Torneio Encerrado”, “🥇 A Campeão”, demais posições calculadas |

A segunda linha demonstra que a primeira posição pode sair da ordem da classificação sem vitória alguma. Chamar o renderizador diretamente com `status:'in_progress'` produziu o mesmo bloco; na página normal, a guarda do cartão restringe quando ele é chamado. A leitura conjunta da callable e do cartão indica um caminho possível para expor esse pódio após encerramento legado, mas a cadeia completa não foi executada em Firestore/navegador. Os campos sintéticos simplificam placares e não medem incidência em dados históricos.

## Contrato alvo verificável

1. `finished` legado com pendências deve ser interpretado como fechamento administrativo ou estado histórico incerto até que a conclusão esportiva seja demonstrada. O leitor público não deve conceder medalha ou “Campeão” por posição de uma tabela parcial.
2. Pódio, classificação definitiva e `titleAwards` devem compartilhar um fato de finalização autoritativa e a política esportiva configurada. Classificação parcial pode permanecer visível com rótulo próprio, se fizer sentido para o formato.
3. Regressão integrada: Liga com zero, um e todos os placares; contrato ausente, 1 e 2; abandono automático; empate por título; correção posterior; dois IDs sintéticos. Conferir `finishTournament`, cartão, renderizador, avisos e títulos no emulador/navegador antes de migrar documentos históricos.

Nível **P** para o renderizador executado e para o ramo antigo da callable provado na auditoria vinculada. Nível **T** para a composição de ambos no cartão e a persistência integrada. Não há incidência medida.
