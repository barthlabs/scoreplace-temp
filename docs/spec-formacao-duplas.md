# Formação de duplas: decisão, autoridade e momento

Base: commit `f3307cf88`, 08/12/2026. Trilha da ficha única ao compilador, convite, aceite e mutação do elenco; casos sintéticos executados em memória. Não houve Firestore, navegador, torneio real ou alteração do produto.

## Decisões distintas

| Pergunta do organizador | Fonte e efeito observados |
| --- | --- |
| A disputa usa duplas? | `fmt2.disputa` e `teamSize` determinam a unidade esportiva. |
| A dupla chega formada ou é sorteada? | `fmt2.formacaoDupla` e a parceria da classificatória compilam `enrollmentMode`, `fixedPairs` e a formação dos jogos. Dupla formada é uma decisão diferente de equipe sorteada ou parceiro rotativo. |
| Quem pode formar a dupla manual? | A ficha oferece “Organização”, “Atletas” e “Organização e atletas” em `fmt2.manualPairingPolicy`. `FORMAT2.compileToPhases` projeta `manualPairing:'organizer_only'|'athletes_only'|'open'` quando a formação manual faz sentido no ramo inicial. |
| Em que momento a dupla pode mudar? | Hoje `requestTournamentPair`, `formPair`, `splitPair` e os núcleos de convite/formação/desfazer não consultam `status`, jogo publicado ou fase para decidir se uma mutação é permitida. Essa fronteira temporal precisa de contrato explícito. |

`requestTournamentPair` exige duas pessoas inscritas e delega a proposta a `team-formation.requestPair`; o aceite recíproco devolve os IDs para `formPair`. Na formação, `_pairInvitationForCaller` permite à organização agir sem convite em `organizer_only`/`open` e exige que o atleta convidado aceite em `athletes_only` ou quando não é organizador. O ramo canônico de `formPair` usa `registrations` e `categoryId`; o legado usa `pair-core.computeFormPair`. Essa divisão protege identidade e categoria, mas não estabelece sozinha quando o elenco está congelado pelos jogos.

## Provas e divergência

Passaram `functions-autodraw/test-format2.js` (119 verificações, incluindo os três valores e paridade cliente/servidor), `functions/test-pair-core.js` (52) e `js/views/team-formation.test.js` (22). São provas de compilação e núcleos, não da transação completa.

Com torneio sintético `status:'finished'`, final publicada com vencedor e duas entradas individuais, `team-formation.requestPair` retornou `pending`, e `pair-core.computeFormPair` retornou `formed`, propondo trocar o elenco para uma dupla. Executei também o corpo real de `requestTournamentPair` em VM, dublando a leitura/transação e o gravador: ele retornou `action:'pending'` e entregou ao gravador simulado tanto a alteração do torneio quanto `pair_invite` para a outbox. A callable não verificou `finished` ou a final antes desse ponto. Não executei `formPair` integrado nem persistência Firestore, e não medi se a UI oferece o gesto após encerrar.

O desfazer apresenta a mesma lacuna na porta comum. `splitPair` consulta o elenco canônico ou legado, confere os dois IDs e exige organizador ou membro da dupla, mas não examina `status`, jogos ou fase antes de gravar. Em caso sintético legado `finished`, com final decidida, `pair-core.computeSplitPair` retornou `split`, substituiu a dupla por dois solos e não incluiu alteração de `matches` em `updateData`. Em elenco canônico sintético, `registration-mutations-core.splitParticipants` retornou `split` e limpou os dois `fixedPairId`; esse núcleo não recebe o torneio. A prova canônica é do núcleo e a legada é do núcleo mais a leitura do handler, não de transação Firestore integrada. Cancelar convite (`cancelTournamentPairRequest`) remove apenas `pairRequests` e emite aviso; é uma decisão de limpeza de proposta, distinta de desfazer uma dupla participante de jogos.

## Contrato alvo verificável

1. A política de autoridade (`organizer_only`, `athletes_only`, `open`) deve ser aplicada pelo servidor sobre o documento fresco e refletida sem promessa contraditória na ficha e no gesto. Nome serve para exibição; UID/ID manual e `categoryId` identificam os dois inscritos.
2. A janela de formação e desfazimento deve ser uma decisão explícita do ciclo esportivo. Antes de jogo que dependa da dupla, convite, aceite e desfazimento podem ser permitidos conforme a política. Depois de chave ou resultado publicado, alterar uma dupla exige revisão específica dos jogos, classificação e títulos afetados; `finished` não pode receber convite ou mutação de elenco por estas portas comuns. Cancelamento de convite ainda pendente deve ter regra própria, sem reescrever o elenco ou resultado.
3. Um torneio de várias fases pode formar duplas depois de uma classificatória individual por regra de fase ou por resultado. Isso não deve ser confundido com formar livremente duplas do elenco inicial; o contrato deve declarar qual pool é elegível, quando a fase abre e se a formação é automática ou manual.
4. Regressão: três autoridades × antes/depois da chave × resultado pendente/decidido × `finished`, com convite novo, recíproco, aceite, desfazer dupla e cancelar convite pendente; elenco legado e canônico; dois IDs sintéticos. Testar rejeição sem escrita de `pairRequests`, `registrations`, `participants` e outbox quando o momento não permite alterar a dupla; testar limpeza de convite separadamente.

Nível **P** para compilador, núcleos e corpo de `requestTournamentPair` até o gravador simulado; também para o resultado de `computeSplitPair` e `splitParticipants` em memória. Nível **T** para `formPair`/`splitPair` integrados, interface, emulador e dados históricos.
