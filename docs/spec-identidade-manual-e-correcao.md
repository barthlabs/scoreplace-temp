# Identidade manual e correção de nome

Leitura estática do cliente e das Functions em 07/12/2026. Esta spec distingue uma ação de gestão do elenco de uma recomposição administrativa de um ensaio histórico. A sequência visual do organizador será definida no novo design system.

## Contrato observado

Uma vaga manual tem `manualParticipantId`; uma pessoa com conta tem `uid`. Nas listas, o lápis chama `_athleteEditButtonHtml` para a organização quando há uma identidade manual editável. A tela de edição direta (`tournaments-enrollment-report.js`) distingue “corrigir nome da mesma pessoa” de “trocar atleta”: a primeira conserva a identidade, a segunda exige política para a pontuação da vaga. O nome de quem tem conta vem do próprio perfil; o organizador não renomeia essa conta pelo torneio.

`functions/index.js::renameTournamentParticipant` é a porta comum para corrigir nome. Ela relê o documento na transação, exige identidade manual e usa `manualParticipantId` para localizar a vaga. Em elenco canônico, `rename-canonical-participant-core` prepara a atualização da inscrição e das projeções; em elenco não canônico, `participant-rename` prepara a alteração do documento dividido. O servidor grava o novo nome e o registro de alteração. A ação não deve depender do ID ou nome do torneio.

O caminho `editCamisManualParticipant` tem escopo diferente: ele exige proprietário e ID específicos e altera, na mesma transação, raiz, inscrições, jogos, histórico e `tournamentRehearsalBaselines`. Essa fotografia pós-sorteio é usada para restaurar o ensaio. Usar a porta comum no CAMIS sem tratar a fotografia poderia fazer o nome anterior voltar após um reset. Esse comando é uma operação histórica delimitada, não um formato esportivo nem uma permissão geral do organizador.

## Decisão de engenharia

Continuar oferecendo correção de nome manual pela identidade e pela autorização do organizador, sem seletor por torneio. Manter a operação de recomposição do ensaio restrita até haver contrato genérico para fotografias e reset, com prova de equivalência. Não espalhar novas chamadas a `editCamisManualParticipant`. O link que faz o próprio nome abrir edição no CAMIS é apresentação específica e difere do padrão em que o nome abre a ficha e o lápis edita; sua retirada ou substituição deve preservar o acesso às ações nas vistas de chave e lista.

## Prova e lacunas

`tests/direct-athlete-editor-browser.test.js` cobre o caminho comum e o desvio do CAMIS; `tests/camis-manual-name-ui.test.js` cobre o link específico. `tests/rename-canonical-participant.test.js` verifica a projeção de jogos, e `tests/rename-canonical-participant-handler.test.js` exercita a callable em transação simulada. Falta uma prova integrada com emulador de que corrigir a vaga manual fora do CAMIS atravessa inscrição canônica, jogos e histórico sem trocar a identidade, e uma prova separada de reset do ensaio CAMIS após a edição. A auditoria estática não demonstra que todos os torneios publicados possuem `manualParticipantId` ou fotografia de ensaio.
