# Inscrito sem dupla no pré-sorteio — trilha atual

**Base examinada:** `16aa23793` (08/12/2026). Cenários sintéticos; nenhum torneio real foi lido nesta passagem.

## Contrato do produto

Em competição cuja inscrição exige dupla, uma entrada individual não pode virar dupla por causa do nome exibido. A escolha explícita do organizador no sorteio deve acompanhar o elenco fresco até a chave e a lista de espera; cancelar a preparação deve permitir nova escolha. A regra depende da configuração e da estrutura da inscrição, não do nome ou ID do torneio. A política geral para todos os modos de inscrição e formação manual ainda precisa de contrato próprio.

## Trilha verificada

1. `_handleSortearClick` em `js/views/tournaments.js` captura `participants`, `waitlist`, `standbyParticipants`, `monarchWaitlist` e `teamOrigins` antes dos painéis. Quando `_isTeamEnrollMode`, `teamSize===2` e `_listSoloEntries(t).length>0`, abre `_showSoloResolutionPanel`.
2. `_listSoloEntries` em `js/views/tournaments-draw-prep.js` usa `_entryTeamMembers`. O painel oferece `flex`, `manual`, `waitlist` e `exclude` com pelo menos dois avulsos; com um, omite `flex`. `waitlist` e `exclude` aplicam `_soloMoveOut` no objeto local e guardam `solo` no pacote por ID. `flex` forma duplas como prévia e envia `flexibilize:true, balanceMode:'equilibrado'`. A prévia não é o commit autoritativo.
3. `generateDrawFunction` em `js/views/tournaments-draw.js` lê `_getDrawDecisions(tId)` e chama `_callDrawRound`. `functions-autodraw/index.js` chama `drawInitial(t,{decisions})` no documento transacional; `functions-autodraw/draw-core.js` aplica `_applyDrawDecisions` antes de gerar jogos. O núcleo compartilhado em `js/views/draw-decisions.js` processa `solo` antes do auto-move; `flexibilize` impede que o auto-move drene os avulsos antes da formação.
4. Antes do despacho, `tournaments-draw.js` descarta `_drawPrepSnapshots`: a Function lê o documento fresco, sem restaurar elenco pelo cliente. Ao cancelar, `_cancelDrawResolution` chama `cancelDrawPreparation`, aplica o torneio retornado e só então limpa a prévia e as decisões locais. A Function é o escritor da chave. Esta passagem não executou o navegador nem o commit Firestore.

## Prova dirigida

`node functions-autodraw/test-draw-decisions.js`: 20 verificações passaram. Com 16 duplas formadas e três entradas individuais, `drawInitial` sem pacote deixou espera vazia e produziu nove jogos na primeira rodada; com `{solo:'waitlist'}`, manteve 16 duplas, enviou três entradas à espera, gerou oito jogos na primeira rodada e zero BYEs. Reaplicar a decisão preservou 16/3. `node functions-autodraw/test-draw-decisions-parity.js`: 40 verificações passaram; incluiu 12 avulsos com `flexibilize` formando seis duplas e `flexibilize + p2:standby` deixando quatro duplas na chave e duas na reserva. São testes de núcleo em memória; não provam diálogo visual, snapshot sob atualização concorrente, transação ou Rules.

## Documento histórico e lacunas

`docs/sorteio-ciclo-decisoes.md` foi levantado na v1.2.28 e ainda contém afirmações anteriores à migração para a Function. Seu item S1 enumera três opções e omite `flex`; S3/S4 descrevem auto-moves no cliente como etapa corrente; a seção 4 apresenta a perda do delta como furo aberto. O teste acima mostra que o pacote hoje corrige **aquele cenário de núcleo**. Não usar esses trechos como especificação vigente.

Falta provar cada opção no navegador, o cancelamento após prévia, a reentrada depois de `onSnapshot`, a confirmação no documento fresco, formação manual e inscrições tardias. Cobertura **P** para os cenários sintéticos do núcleo e **T** para o encadeamento estático cliente–Function.
