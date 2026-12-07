# Auditoria dirigida: perfil de inscrito após fusão de contas

Base: checkout `1be2a3757`, 07/12/2026. Capacidade examinada: vincular a projeção restrita de perfil à linha da análise de inscritos quando uma inscrição ainda refere o UID absorvido em uma fusão. Não é censo de todas as 6.681 linhas de `js/views/tournaments-enrollment-report.js` nem prova de que exista um torneio real nessa situação.

## Contrato e trilha atual

UID identifica a inscrição; nome e e-mail não identificam pessoa. Uma conta fundida pode ter uma referência histórica ao UID antigo, mas a consulta de perfil deve indicar claramente se encontrou o perfil vivo da mesma pessoa e manter separado o UID que a inscrição realmente guarda. A análise só recebe campos mínimos depois de o servidor verificar organização e pertencimento ao elenco.

| Elo | Comportamento observado |
| --- | --- |
| Pedido | `_fetchProfiles` em `js/views/tournaments-enrollment-report.js:248-269` envia `{key: índice, uid: UID da linha}` a `FirestoreDB.carregarPerfisDaAnalise`. O cliente em `js/firebase-db.js:3560-3587` conserva apenas `key` e `uid`. |
| Autorização e resolução | `getTournamentEnrollmentProfiles` em `functions/index.js:15004-15081` verifica organização, reconstrói o elenco, exige UID pertencente e chama `_userVivo.userVivo(db, uid)`. Pode devolver `{key, uid: UID sobrevivente, profile}`. `tournament-enrollment-profile-core.js:52-55` não autoriza pesquisa por nome/e-mail. |
| Junção na tela | `_fetchProfiles` indexa `byUid[row.uid] = row.profile`, ignora `row.key` e devolve `resolvedFor` sempre vazio. `_buildRows` (`:406-437`) procura `profileMap[p.uid]`. Se o pedido partiu de `old` e a resposta trouxe `survivor`, o perfil fica fora da linha. |
| Efeito visível | A linha usa nome/gênero antigos do participante, perde idade e habilidade do perfil vivo e pode marcar “gênero”, “habilidade” e “data de nascimento” como faltantes (`:455-525`). O diagnóstico também procura `profileMap[r.uid]` (`:935-946`). Nenhuma dessas leituras altera a inscrição. |

Os comentários sobre “resgate via email/displayName” e `resolvedFor` (`:417-424`, `:930-937`) descrevem um caminho que essa porta atual não executa. Isso é coerente com a restrição de privacidade atual: `getTournamentEnrollmentProfiles` só aceita UID que pertença ao elenco. Não reintroduzir resolução por nome/e-mail para preencher a lacuna da fusão.

## Prova dirigida

Com `userVivo` real e uma fonte sintética `{old: {mergedInto:'survivor'}, survivor: {displayName:'Nome sobrevivente'}}`, a resolução de `old` retornou `survivor` com `viaLapide:true`. Depois, executei as funções reais `_fetchProfiles` e `_buildRows` em VM, simulando a resposta permitida pela callable com `key:'0'`, `uid:'survivor'` e perfil completo. Torneio e categoria sintéticos; nenhum dado real ou banco foi acessado.

| UID da inscrição | Índice de perfil recebido | Nome na linha | Gênero/habilidade/data |
| --- | --- | --- | --- |
| `old` | `survivor` | `Nome antigo` | Ausentes na análise. |
| `survivor` (controle) | `survivor` | `Nome sobrevivente` | Presentes; nenhum campo marcado como faltante. |

A reprodução prova a perda de associação **no cliente** para uma resposta de fusão válida pelo contrato da callable. Não prova a frequência do estado em produção, pois uma fusão bem-sucedida pode já ter atualizado a referência da inscrição. A [auditoria das referências na fusão](auditoria-fusao-referencias-torneio.md) localizou, porém, caminhos em que referências de subcoleção podem permanecer com o UID absorvido.

## Contrato alvo e critérios de prova

1. A resposta deve ser relacionada à linha pelo `key` que o cliente enviou e correlacionou ao UID da inscrição. O servidor autoriza o **UID pertencente ao elenco**, mas apenas devolve a chave fornecida; a chave sozinha não é prova de identidade. Preservar separadamente `registrationUid` e `resolvedProfileUid`; não trocar o UID da inscrição no cliente nem enviar o UID sobrevivente como alvo de edição sem a validação autoritativa da operação.
2. Respostas ausentes, duplicadas, de chave não solicitada ou com UID sobrevivente que não corresponda a uma resolução segura devem ser tratadas como inconclusivas, não anexadas por nome, e-mail ou posição implícita.
3. Testar inscrição direta, A→B, A→B→C, conta sem perfil vivo, dupla e espera; confirmar que a análise mostra o perfil correto e que salvar uma categoria continua atingindo o registro correto. Testar a callable e a Rule/fronteira de inscrições com dados sintéticos, inclusive uma fusão parcialmente concluída.
4. Remover ou atualizar os textos de “resgate via email/displayName” somente depois de fechar o contrato de apresentação; eles hoje anunciam uma capacidade inativa.

Esta capacidade chega ao nível **P dirigido**: núcleo de resolução e junção da tela foram executados com dados sintéticos. Callable Firestore, transação de fusão e navegador não foram executados nesta passagem. Nenhum código do produto ou dado de torneio foi alterado.
