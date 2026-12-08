# Fronteira entre inscrição, presença e sorteio

Leitura estática e testes locais em 07/12/2026. Esta auditoria atualiza o [contrato inaugural de inscrições](contrato-registro-canonico.md), que ainda descrevia recursos já implementados como futuros. Torneios reais não foram consultados ou migrados. A ordem visual das decisões do organizador continua pendente do design system aprovado pelo proprietário.

## Fontes e transições observadas

| Conceito | Fonte e autoridade | Efeito sobre o sorteio |
| --- | --- | --- |
| Inscrição canônica | `tournaments/{id}/registrations/{registrationId}` é privada nas Rules. ID determinístico por `participantKey` (`uid:` ou `manual:`) e `categoryId`. `canonicalRegistrationMigration.fingerprint` e `registrationCount` marcam e conferem o corte de autoridade. | `_leTorneio` lê os documentos dentro da transação e projeta `participants` em memória. Falta ou excesso em relação ao recibo aborta; não há fallback ao elenco legado para sortear. |
| Estados da inscrição | `pending`, `confirmed`, `waitlisted` e `withdrawn`; `validationState` e campos financeiros têm ciclos adicionais. `fixedPairId` liga duas inscrições da mesma categoria. | Inscrever, retirar, sair da espera, formar/desfazer dupla e reclassificar usam a fronteira canônica quando existe marcador. A dupla não duplica a inscrição de cada integrante. |
| Entrada nova | `requestCanonicalRegistration` inaugura torneio novo ainda não sorteado com `fingerprint:'native:<id>'`; `enrollParticipant` atende torneio já canônico e legado sem marcador. | A primeira cria inscrição, recibo e `memberUids` na mesma transação. A segunda calcula elegibilidade, capacidade, espera e inscrição tardia no servidor. Conta exige o próprio UID; só organização inclui pessoa sem conta. |
| Presença operacional | `setTournamentPresence` escreve `checkedIn`, `absent` e `checkedInConfirmed`, separados de `registrations`. | Estar inscrito não prova presença física; presença não muda `registrationId` nem vínculo de dupla. A decisão sobre ausentes é aplicada no pré-sorteio, de acordo com a intenção da organização. [Presença](spec-presenca.md). |
| Formação da chave | `drawRound` relê o torneio, projeta inscrições canônicas, aplica pacote de decisões no documento fresco, valida categorias e agenda, registra semente e grava jogos. | Em certos formatos a chave nasce como rascunho privado, publicado depois por outra porta. Gerar e publicar não são o mesmo estado. [Ciclo histórico de decisões](sorteio-ciclo-decisoes.md). |

`getCanonicalTournamentRoster` expõe à tela uma projeção autorizada, não os documentos privados. A migração física tem prévia e aplicação próprias, também em lote, com fingerprint; a ferramenta não aparece como botão de conversão na lista comum do organizador. A existência dessa capacidade não implica que algum torneio real tenha sido convertido.

## Escolha de presença no pré-sorteio atual

`js/views/tournaments.js` oferece `scope:'all'` ou `scope:'present'` para o sorteio presencial; competição por times reúne essa escolha com outras decisões em uma tela. `draw-core.js` chama o mesmo `_applyDrawDecisions` vendorizado no servidor antes de formar a chave. O teste de núcleo `tests/draw-scope-all-ignores-presence.test.js` passou com 14 asserções:

| Pacote | Elenco de entrada sintético | Resultado do núcleo |
| --- | --- | --- |
| `scope:'all'` | Quatro pessoas, duas com check-in, uma marcada ausente. | As quatro permanecem no elenco; ninguém vai à espera por presença. |
| `scope:'present'` | Mesma entrada. | Só as duas com check-in permanecem; as outras duas vão à espera. |
| Sem `scope` | Mesma entrada. | A pessoa marcada ausente vai para `standbyParticipants`; a pessoa sem check-in e sem marca de ausência permanece. É compatibilidade de pacote vazio, não default aprovado para nova escolha presencial. |
| `absentees:'waitlist'` | Mesma entrada. | O núcleo filtra por check-in e move as outras duas para espera. |

Para dupla, `_entryIsPresent` exige todos os integrantes presentes; `_isParticipantPresent` também recusa a entrada se qualquer integrante estiver marcado ausente. Esta regra foi localizada no módulo compartilhado, mas falta nesta passagem uma matriz executada com dupla, presença vencida e cada tipo de espera. As mudanças de elenco feitas para gerar a chave são projeção de trabalho: `_preserveCanonicalRosterProjection` impede que a lista temporária substitua `registrations` na gravação. O jogo gerado registra quem entrou; a inscrição original não é apagada por uma decisão de presença.

## Contrato alvo

1. **Uma autoridade por torneio.** Sem marcador, o legado é explícito; com marcador, `registrations` define o elenco e o array `participants` é só projeção transitória. Contagem divergente bloqueia mutação e sorteio.
2. **Identidade estável.** UID, ID manual, `categoryId` e `fixedPairId` determinam pessoa, categoria e dupla. Nome, rótulo, presença e ordem visual não substituem identidade. Retirada preserva histórico; troca de categoria retira origem e cria destino na mesma transação.
3. **Decisão e fato separados.** Configuração da organização define elegibilidade, limites, espera, formação e política de ausentes; inscrição, presença, pagamento e jogos são fatos posteriores, com provas e autoridades distintas.
4. **Fotografia do sorteio.** O servidor usa elenco fresco e decisões explícitas. Rascunho e publicação têm gates próprios. Dois torneios com configuração e estado equivalentes seguem o mesmo caminho, sem selecionar regra por nome ou ID; a semente registrada explica variação aleatória.
5. **Migração comprovada.** Prévia, fingerprint, contagem, identidade e estado de fase devem concordar antes de trocar autoridade. Nenhum placar, presença ou vínculo é reconstruído por semelhança de nomes.

## Lacunas verificáveis

- O documento histórico de pré-sorteio registra tratamentos divergentes de ausentes em três entradas. O caminho atual de `scope:'all'` e `scope:'present'` foi conferido no núcleo e já difere daquele retrato. Falta a matriz integrada **escolha × presente/ausente × dupla × espera × fase**, inclusive pacotes contraditórios como `scope:'all'` junto de `absentees:'waitlist'` e caminhos automáticos sem escolha de UI.
- `canonical-enrollment-core.js` consulta `maxParticipantsByCategory` pelo **rótulo** da categoria, enquanto a inscrição usa `categoryId`. Contraexemplo sintético executado no núcleo: uma inscrição confirmada em `cat-a`, limite `{ 'Categoria A': 1 }` e pedido de outra pessoa para `cat-a` produzem `capacityFull`. Mudando apenas o label da definição para `Categoria Renomeada`, com o mesmo ID e mapa de limite, o núcleo devolve `enrolled`. Isto prova dependência do rótulo no núcleo; não prova que o editor permita salvar exatamente essa combinação sem ajustar o mapa. A política deve ser ancorada e testada pelo ID estável.
- Verificar ponta a ponta que a ficha escolhe a porta inaugural apenas para torneio novo e depois usa a inscrição normal; estados `pending`, `waitlisted`, pagamento e confirmação precisam corresponder ao que a pessoa vê.
- A [auditoria da espera em categorias paralelas](auditoria-espera-categorias-paralelas.md) executou um pedido simultâneo para A cheia e B com vaga: o núcleo pôs as duas em espera. A unidade do pedido e a promoção futura precisam ser decisões explícitas; a prova não inclui transação nem tela.
- A [auditoria do destaque de sorteio](auditoria-destaque-sorteio-espera.md) confirmou a diferença entre total inclusivo para exibir **Inscritos** e pool de entrada do motor: quatro contas somente em `standbyParticipants` fizeram a UI calcular prontidão, mas `drawInitial` retornou `no-entrants` e nenhum jogo. O destaque deve seguir a política do sorteio, sem substituir as guardas da callable.
- Testes de núcleo e inspeção de código não comprovam concorrência, Rules, rascunho/publicação e leitura de torneio dividido no emulador. Também não provam que todas as telas usam a projeção autorizada.

## Evidência desta passagem

Lidos `functions/index.js::requestCanonicalRegistration`, `::enrollParticipant`, `_loadCanonicalRosterForMutation`, `getCanonicalTournamentRoster`, `functions/canonical-enrollment-core.js`, `canonical-registration-boundary-core.js`, `registration-mutations-core.js`, `functions-autodraw/index.js::_leTorneio`, `_preserveCanonicalRosterProjection` e `::drawRound`, `functions-autodraw/draw-core.js`, `js/views/draw-decisions.js`, `tournaments.js`, `firestore.rules` e testes relacionados. Passaram `functions/test-canonical-registration-boundary-core.js` (17), `test-registration-mutations-core.js` (36), `tests/l7-canonical-registration-cf-only.test.js`, `tests/materializacao-inscricoes-organizador.test.js` (8), `tests/inscricoes-e-sorteio-vagas-cf-only.test.js` e `tests/draw-scope-all-ignores-presence.test.js` (14 asserções). O contraexemplo de capacidade foi executado em memória com `node`, sem Firebase. Não foi executado emulador nesta passagem.
