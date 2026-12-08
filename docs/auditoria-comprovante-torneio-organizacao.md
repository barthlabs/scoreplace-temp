# Inscrição paga e comprovante em torneio só para a organização

Base: checkout de 07/12/2026, após `d08b7d92a`. Cenário sintético, sem inscrição nem pagamento real. O foco é a compatibilidade entre decisão de inscrição, índice de membros e autorização de upload do comprovante.

## Trilha observada

`functions/index.js::enrollParticipant` passa o torneio fresco a `canonical-enrollment-core.decide`, calcula o valor, aplica `awaitingPayment` e grava inscrições e `memberUids` pela fronteira canônica. Não localizei no ramo de inscrição canônica lido uma guarda por `organizerOnly`. O núcleo `enroll-core.enrollmentOpen` verifica origem, meio, aceite financeiro, sorteio e janela, mas não esse modo de visibilidade. O núcleo de inscrição também não o consulta.

`canonical-registration-boundary-core.memberUids` inclui contas `pending`, `confirmed` e `waitlisted` em modo comum, mas retorna **somente a organização** quando `organizerOnly:true`. A regra `storage.rules` do prefixo privado `tournamentPaymentProofs/{tournamentId}/{uid}/{proofId}` exige simultaneamente `request.auth.uid == uid` e que esse UID esteja em `tournaments/{id}.memberUids` para criar o arquivo. `submitTournamentPaymentProof` exige que o arquivo já exista e tenha metadados válidos antes de alterar a inscrição. Assim, o índice usado para ocultar o torneio também é pré-condição para apresentar comprovante financeiro.

## Prova dirigida

Executei `canonical-enrollment-core.decide`, `registration-payment-core.amountForCategory`/`awaitingPayment` e `canonical-registration-boundary-core.applyCreates`/`memberUids` reais, com `organizerOnly:true`, inscrição aberta, aceite financeiro e meio HTTPS sintéticos, preço único de 1.000 centavos, UID `u1` e organizador `org`. A decisão retornou `outcome:'enrolled'`; a obrigação ficou `status:'pending'`, `paymentState:'awaiting_payment'`, `paymentDueCents:1000`; a projeção final retornou `memberUids:['org']`. Pela condição literal da Rule, `u1` não satisfaz a autorização de `create` do comprovante. O mesmo núcleo em modo comum inclui o inscrito no índice, conforme o teste existente de fronteira.

Nível **P** para esses núcleos em memória e **T** para as portas de inscrição, Storage e comprovante. Não executei a callable inteira, emuladores Firestore/Storage, UI ou documento publicado. A conclusão está limitada a uma configuração sintética que os núcleos aceitam; falta verificar se outra validação de criação/edição impede que `organizerOnly` e inscrição paga aberta coexistam. A ausência de guarda no ramo lido não prova, sozinha, incidência em torneios reais.

## Contrato a fechar

1. Decidir se um torneio só para organização admite novas inscrições de participantes. Se não admite, o servidor deve recusar a inscrição e a ficha deve explicar a restrição; esconder o cartão não basta para proteger a callable por ID.
2. Se essa combinação for admitida, separar autorização de upload baseada na **própria obrigação pendente** da projeção `memberUids` de visibilidade, sem expor o torneio ou comprovantes de terceiros. A pessoa precisa conseguir receber instruções, apresentar prova e acompanhar a decisão sob a mesma identidade.
3. Testar em emulador modo comum e `organizerOnly`, inscrição paga pendente, espera sem cobrança, retirada, mudança de visibilidade, reenvio do arquivo e leitura pela organização. Conferir recibos, Rules e status financeiro antes de alterar a política.
