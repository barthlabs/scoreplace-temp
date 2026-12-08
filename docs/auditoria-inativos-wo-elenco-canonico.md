# Decisão sobre desativados e W.O. entre fases

**Base examinada:** `c21a62b4a` (08/12/2026). Código atual, histórico da regra e corpo real de `resolvePhaseInactives` executado em VM com leitor e gravador simulados; sem Firestore, navegador ou dados de torneio real.

## Intenção vigente e trilha

Na transição, o organizador vê separadamente quem desativou a participação e quem foi desativado por W.O. e escolhe **Manter nas listas** ou **Excluir definitivamente do torneio** para todos os nomes exibidos. A versão 2.1.93 (`90432172b`) ampliou expressamente a escolha aos dois grupos. Comentários ainda presentes em `tournaments-draw-prep.js` e registros anteriores do changelog que dizem que W.O. é apenas informação são históricos e contradizem o código e a decisão posterior; precisam ser reconciliados, não retomados como política vigente.

`_phasePendingInactives` seleciona `ligaActive:false` sem `woDeactivatedAt` quando a autodesativação é permitida. `_phaseWoDeactivated` seleciona `ligaActive:false` com `woDeactivatedAt`; `_phaseNonEntrants` reúne ambas. `_advanceMultiPhase` abre o painel se qualquer lista tiver entradas. O painel oferece ambas as opções sem verificar `canonicalRegistrationMigration`. `_resolvePhaseInactives` envia `{tournamentId,choice}` à Function.

Na Function, `resolvePhaseInactives` relê o agregado e exige organizador. `keep` marca `_inactiveResolvedPhase` sem retirar entradas. `remove` primeiro chama `_assertLegacyRosterMutationAllowed`, depois retira objetos de `participants` e limpa mapas legados; a guarda recusa qualquer agregado com `canonicalRegistrationMigration.fingerprint`. Uma segunda chamada após a marca retorna `changed:false` antes de aplicar outra escolha.

## Prova dirigida

O corpo literal do handler foi executado com helpers reais do motor e `_leTorneio`/`_gravaTorneio` simulados. Entrada: três pessoas sintéticas, uma ativa, uma desativada voluntariamente e uma desativada por W.O.; fase atual 0, próxima 1.

| Elenco | Escolha | Resultado no handler |
| --- | --- | --- |
| Legado | `keep` | Três pessoas mantidas, `_inactiveResolvedPhase:1`, uma escrita simulada |
| Legado | `remove` | Apenas a ativa permanece, `_inactiveResolvedPhase:1`, uma escrita simulada |
| Canônico com fingerprint | `keep` | Três pessoas mantidas, `_inactiveResolvedPhase:1`, uma escrita simulada |
| Canônico com fingerprint | `remove` | `failed-precondition` antes da escrita, sem decisão gravada |

Os testes existentes `quem-nao-entra-no-sorteio-aparece`, `avanco-de-fase-nao-enfileira`, `decisoes-fase-cf-only` e `canonical-legacy-admin-barrier` passaram nesta leitura. O texto de `avanco-de-fase-nao-enfileira` ainda afirma que W.O. não entra na resolução, embora o teste apenas confira que `_phasePendingInactives` exclui W.O.; `_phaseNonEntrants` o acrescenta depois. Nenhum desses testes cobre a escolha `remove` do painel com inscrição canônica. O resultado da VM delimita o ramo do handler, não prova commit ou efeito da continuação do avanço.

## Fronteira a especificar

`functions/index.js::deenrollParticipant` possui transição canônica: autoriza a pessoa ou a organização, lê `registrations`, chama `registrationMutations.withdraw`, prepara retirada financeira e atualiza projeções. O painel de fase não chama essa porta. Portanto há **capacidade canônica de desinscrição**, mas ainda não há operação canônica para aplicar atomicamente a decisão coletiva da transição e registrar seu recibo com a fase. Encadear desinscrições individuais no cliente não equivaleria automaticamente a uma decisão única sob concorrência.

Contrato a fechar: quais inscrições de cada pessoa saem, efeitos em cobrança/reserva/espera, preservação de W.O., jogos e classificação, reversão ou mudança de escolha, e precondição quando alguma categoria já materializou a fase seguinte. Provar o conjunto no servidor com inscrições canônicas e legadas, transação, atualização concorrente, repetição, cliente e recibo antes de disponibilizar `remove` como decisão executável em ambos os elencos. O nome do torneio não participa da regra.
