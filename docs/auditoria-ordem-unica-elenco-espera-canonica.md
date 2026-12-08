# Ordem de inscrição entre confirmados e espera canônica

**Base:** `functions/index.js::getCanonicalTournamentRoster`, `src/domain/registration-roster.ts`, `src/domain/waitlist.ts`, `js/views/waitlist-core.js` e `js/store.js::_buildEnrollOrderMap`, examinados em 08/12/2026. Projeção, domínio e leitor executados em memória; nenhum torneio real foi consultado.

A callable projeta `participants` de todos os registros `confirmed` e, só para a organização, projeta `standbyParticipants` dos registros `waitlisted` em **outra chamada** a `rosterFromRegistrations`. Sem `enrollSeq` gravado, cada chamada atribui `posição + 1` no próprio subconjunto. O domínio `enumerateEnrollQueue` depois percorre `participants` antes da espera, sem ordenar as duas populações por `seq` ou `createdAt`; o leitor `_buildEnrollOrderMap` transforma essa ordem em ranking denso. Portanto, há dois ordinais locais e um ranking global que põe todos os confirmados antes da espera.

Executei o projetor gerado, a ponte real de `waitlist-core.js` e o corpo real de `_buildEnrollOrderMap` com três inscrições sintéticas em duas categorias: `occupant` confirmado em A às 9h, `waiting` em espera em A às 10h e `later` confirmado em B às 11h. O arranjo é compatível com A cheia e B livre, sem depender de nome de torneio. A leitura da organização deu `participants` `[occupant:1, later:2]`, `standbyParticipants` `[waiting:1]` e números exibidos `occupant:1, later:2, waiting:3`. A pessoa das 10h ficou atrás da pessoa das 11h. Ao mudar somente o status de `waiting` para `confirmed`, a nova projeção deu `occupant:1, waiting:2, later:3`. A promoção alterou a posição exibida de duas pessoas sem alterar seus horários de entrada.

Isso não prova que a tela completa renderize esses três cartões nem que a promoção seja possível em toda chave. Demonstra a composição do leitor usada pelo cliente organizacional. `tests/numero-de-inscricao-conta-a-espera.test.js` cobre a fila legada com sequência já atribuída ou alocada em um agregado; não cobre a projeção canônica feita separadamente para `confirmed` e `waitlisted`.

## Contrato alvo

Se o número apresentado significa ordem de inscrição, confirmados e espera precisam participar da mesma ordenação cronológica, com identidade por pessoa e categoria, desempate estável e uma regra explícita para várias categorias da mesma pessoa. `status` de espera, confirmação ou promoção não deve, por si, recolocar alguém na cronologia. A posição visual pode ser densa após retirada; ela deve ser derivada da mesma ordem para todos os estados visíveis à organização. Não usar `enrollSeq` calculado separadamente em cada subconjunto como se fosse ordinal global.

Critério de aceite: testar a sequência A cheia/B livre acima, duas pessoas que entram na espera em instantes diferentes, dupla fixa, retirada do meio, promoção e reabertura. Conferir documento canônico, roster da organização, ordem da fila operacional, número mostrado e política de divulgação ao participante. Repetir em torneio com outro ID e com inscrições concorrentes.

**Evidência P:** projetor, domínio, ponte e leitor executados com dados sintéticos. **Evidência T:** montagem da resposta da callable lida no código. Pendente: emulador, navegador e política final de ordinal histórico.
