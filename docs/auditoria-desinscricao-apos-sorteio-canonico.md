# Desinscrição após sorteio: legado e inscrição canônica

**Base:** leitura do código em 08/12/2026; execução sintética dos dois núcleos e da fronteira canônica, sem Firestore, navegador ou torneio real. Esta auditoria trata da saída individual pela callable `deenrollParticipant`, não da escolha coletiva de inativos entre fases.

## Regra histórica e caminhos atuais

`enroll-core.computeDeenroll` codifica uma decisão explícita: pessoa já colocada em grupo ou jogo não desaparece de `participants`; a saída a marca `ligaActive:false` e registra `selfDeactivatedAt`, preservando vaga e histórico. `isPlacedInDraw` procura o UID em grupos e confrontos. `deenrollParticipant` chama esse núcleo no ramo legado após autenticação e autorização.

No ramo com `canonicalRegistrationMigration.fingerprint`, a mesma callable chama `registration-mutations-core.withdraw` e `_writeCanonicalRosterUpdates`. `withdraw` muda as inscrições da pessoa para `withdrawn` e dissolve a dupla fixa, sem receber o torneio ou consultar jogo, grupo, fase ou status. A fronteira `canonical-registration-boundary-core.applyUpdates` aceita a transição; `rosterFromRegistrations` materializa apenas `confirmed`. O gravador atualiza documentos de inscrição e `memberUids`, sem alterar jogos ou grupos. A guarda especial de reserva manual impede removê-la após sorteio, mas não cobre uma inscrição canônica comum.

## Prova dirigida

Usei duas pessoas sintéticas, `u1` e `u2`, num torneio `finished` com uma final decidida que ainda referencia `u1` em `team1Uids`. Para `u1`, `computeDeenroll` retornou `deactivated`, conservou duas entradas no elenco e marcou a primeira inativa; sua proposta de escrita não inclui `matches`. Com duas inscrições canônicas confirmadas e o mesmo fato esportivo, `withdraw` retornou `changed`; `applyUpdates` aceitou o estado, marcou `u1` como `withdrawn` e projetou elenco apenas com `u2`. O jogo original continuou referenciando `u1` no objeto de entrada. Isso prova divergência entre os núcleos e a projeção; a callable completa e a persistência ainda não foram executadas. A leitura do handler mostra que não existe guarda esportiva entre `withdraw` e `_writeCanonicalRosterUpdates` para inscrição comum.

## Contrato alvo

1. Sair voluntariamente, remoção administrativa, W.O. e decisão coletiva de fase devem declarar operações e efeitos próprios. Para pessoa já alocada, preservar a identidade estrutural e o histórico; decidir separadamente elegibilidade futura, vaga, parceiro, cobrança e notificações. Uma simples mudança de `confirmed` para `withdrawn` não representa a desativação histórica se ela faz a pessoa sumir do elenco materializado.
2. Aplicar a mesma precondição esportiva no servidor para inscrições legadas e canônicas, distinguindo inscrição em espera, inscrição confirmada ainda não alocada e pessoa já presente em grupo/jogo. `finished` ou resultado publicado não devem apagar silenciosamente a identidade da vaga; uma correção retrospectiva precisa de operação própria e revisão dos derivados.
3. Regressão: dois IDs sintéticos; solo e dupla; antes e depois da alocação; jogo pendente e decidido; inscrição legada/canônica; autosaída e organizador; repetição. Conferir recibo, elenco projetado, grupo, jogo, classificação, parceiro, status financeiro e `memberUids` na mesma fotografia. Provar no emulador a transação e a leitura posterior.

**Evidência P:** núcleos e fronteira canônica executados em memória, além da leitura das callables e do gravador. **Pendente T:** transação Firestore, materialização do sorteio e interface após a retirada.
