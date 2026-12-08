# Vínculo de uma vaga manual à conta

Base: checkout `6f2c1ac7d`, 08/12/2026. Trilha em `js/views/tournaments-claim.js`, `functions/index.js`, `functions/manual-claim-link-core.js`, `functions/historical-athlete-claim-core.js` e `functions/registration-claim-core.js`. Os exemplos usam nomes, contas e inscrições sintéticos. Nenhuma conta ou vaga real foi consultada ou alterada.

## Três portas com provas diferentes

| Porta | Quem inicia e qual é a evidência | Limites observados |
| --- | --- | --- |
| Convite individual | A organização gera token para um `manualParticipantId`; a conta autenticada aceita. Se houver `suggestedUid`, o token fica vinculado àquela conta. | O servidor valida token, vaga, perfil e estado do torneio em transação. Novo convite substitui o anterior; após o primeiro jogo, a porta individual é recusada. |
| Link compartilhado | A organização gera um token para o torneio. Qualquer conta autenticada com o link recebe candidatas cujo nome de perfil coincide com o nome manual completo **ou** apenas primeiro e último nomes. A conta escolhe uma vaga. | O token dura 14 dias e pode ser usado por várias pessoas até ser substituído. A confirmação recalcula as candidatas na transação, impede que a mesma conta ocupe outra dupla ativa e só ocupa a vaga manual uma vez. Em sorteio publicado, exige correspondência estrutural do par/jogos; grupo publicado e alguns estados auxiliares bloqueiam. |
| Reconhecimento histórico | A própria conta consulta vagas manuais de torneios encerrados pelo índice de nome e confirma uma delas, sem token da organização. | Exige nome completo normalizado igual, conta criada antes da data inicial do torneio, vaga única desse nome, ausência de homônimo vinculado e jogos físicos consistentes. O plano altera vínculos de UID e espelho, preserva placar e registra auditoria. Conta criada depois da disputa ou identidade ambígua exige conferência fora desta porta. |

Esses são comandos de **identidade**, não tipos de torneio. A apresentação em `tournaments-claim.js` retira o token da URL após autenticação e o guarda em memória; a perda da sessão exige reabrir o link. O nome exibido orienta a pessoa, mas não é uma identidade estável da vaga.

## Contraexemplo do link compartilhado

Executei `manual-claim-link-core.suggestions` com uma vaga manual “Ana Costa” em uma dupla sintética. Os perfis distintos “Ana Maria Costa” e “Ana Paula Costa” receberam ambos o mesmo `manualParticipantId`. Isso decorre do fallback primeiro/último de `matchesName`; ambos são nomes diferentes e podem ser exclusivos entre contas. `acceptTournamentClaimLink` usa o mesmo resolvedor para conferir a escolha no servidor. A posse do token compartilhado e essa semelhança nominal, portanto, bastam ao caminho automático para disputar a vaga; a primeira transação válida a ocupa.

Os testes `manual-claim-link-core`, `tournament-claim-entry`, `historical-athlete-claim-core` e `historical-athlete-claim-handler` passaram. O teste existente do núcleo não contém os dois nomes do contraexemplo. Não executei o emulador nesta passagem; não afirmei que alguém de fato recebeu um link indevido. O diálogo de criação já alerta que nome de perfil não prova identidade.

## Contrato a decidir

Uma vaga deve ter identidade estável (`manualParticipantId`) e um único vínculo vigente com UID, com auditoria e preservação de jogos, inscrição, dupla, agenda e resultado. O produto precisa explicitar que evidência autoriza cada porta: o link individual pode ser direcionado a conta verificada; o link geral pode servir para descobrir candidatas, mas a confirmação automática por primeiro/último nome exige decisão expressa sobre risco de homônimos, aprovação da organização ou prova adicional. Reconhecimento histórico também requer política explícita para o que data da conta e coincidência de nome conseguem comprovar. A mesma política deve valer em qualquer torneio com o mesmo estado, sem seletores por evento.

Antes de alterar as portas, provar em emulador duas contas com primeiro/último nomes iguais, token geral, corrida pelo mesmo slot, revogação, sandbox, sorteio publicado, grupo e vínculo histórico. Verificar também consulta, confirmação e projeções de perfil após a transação; não converter uma sugestão de nome em fato de identidade.
