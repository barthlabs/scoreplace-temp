# Acesso da pessoa em espera ao elenco canônico

**Base:** `functions/index.js::getCanonicalTournamentRoster`, `functions/canonical-registration-boundary-core.js::memberUids`, `functions/test-mode-core.js`, `js/firebase-db.js::_montaDeSubcolecoes` e `functions/test-public-canonical-roster-emu.js`, examinados em 08/12/2026. Sonda com documentos sintéticos em VM; não houve Firestore nem torneio real.

O índice `memberUids` inclui contas com inscrição canônica não retirada, inclusive `waitlisted`, salvo quando `organizerOnly` é verdadeiro. Ele é usado na entrega e nas Rules do documento do torneio. A callable `getCanonicalTournamentRoster` usa outro critério: `belongsToRoster` consulta apenas `checked.participants`, projetados dos registros `confirmed`. Se o torneio não é público geral e a pessoa não é da organização nem está em `participants`, a callable devolve `permission-denied`. A espera completa só é projetada para a organização; o cliente usa essa callable ao hidratar o elenco canônico.

Executei o corpo real da callable em dois modos: `isPublic:false` sem modo restrito explícito (estado histórico) e `isPublic:false, membersOnly:true`. Em ambos havia uma inscrição `confirmed`, uma `waitlisted`, ambas no `memberUids`, e um organizador. O retorno foi igual nos dois modos:

| Sessão | Resultado da callable |
| --- | --- |
| Pessoa em espera | `permission-denied`: `elenco indisponível neste torneio`. |
| Pessoa confirmada | Um participante; espera vazia. |
| Organização | Um participante e uma pessoa na espera. |

O ensaio usou a fronteira real `verifiedRoster`, o projetor real e um Firestore simulado; categoria e autorização de organização foram fornecidas por stubs simples. Portanto a prova cobre a decisão interna da callable, não o acesso completo do navegador ao torneio. A suíte de emulador `functions/test-public-canonical-roster-emu.js` verifica inscrito confirmado, organização e espectador; não cobre uma pessoa apenas em espera no modo `membersOnly`. O resumo do torneio pode sinalizar `standbyUids`, mas essa indicação não substitui a leitura autorizada do próprio estado da inscrição.

## Contrato alvo

Separar acesso ao torneio, acesso ao elenco confirmado e consulta da **própria** inscrição. Se uma pessoa pode entrar na espera de um torneio privado, ela deve conseguir verificar seu status, categoria, posição ou ausência de posição garantida, e motivo de bloqueio, sem receber nomes ou registros privados da espera alheia. A ficha de configuração deve deixar explícito quando o torneio não aceita inscrições de quem não pode consultá-lo; a Function deve aplicar a mesma política da entrada à leitura posterior. `memberUids` não deve ser interpretado como autorização irrestrita ao elenco.

Critério de aceite: testar organização, confirmado, apenas em espera, pendente, retirado e visitante em torneio público geral, `membersOnly`, privado e `organizerOnly`; conferir documento visível, recibo pessoal, elenco e ausência de vazamento de terceiros. Repetir após promoção e retirada, com transações reais no emulador e dois IDs sintéticos.

**Evidência P:** corpo da callable executado em VM com fronteira e projetor reais. **Evidência T:** Rules, cliente e testes existentes inspecionados. Pendente: emulador, navegador e política de privacidade aprovada.
