# Frescor do elenco na análise de inscritos

**Base examinada:** `e44edd705` (08/12/2026). `renderEnrollmentReportPage` executado em VM com Function de leitura simulada. Não houve Firestore, navegador completo nem dados reais. A [auditoria anterior da análise](auditoria-estimativa-analise-inscritos.md) cobriu o estimador de tempo, não a fonte do elenco.

## Fonte e contrato

Em torneio com `canonicalRegistrationMigration.fingerprint`, `registrations` é a fonte das inscrições. `getCanonicalTournamentRoster` confere o recibo na transação e devolve à organização `participants`, `standbyParticipants`, reservas e definições de categoria. A análise deve mostrar a situação atual dessa fonte, inclusive a espera, e não substituir uma fotografia mais recente por uma anterior guardada na página. Ações de atribuição usam identidade estável e precisam validar o estado fresco no servidor; o relatório não se torna autoridade de escrita.

## Trilha observada

`renderEnrollmentReportPage` chama `loadCanonicalTournamentRoster` somente quando `_erCanonicalLoaded[tId]` é falso. Guarda `participants`, `placeholderReservations` e `categoryDefinitions` em `_erCanonicalRosterById`, mas **não guarda `standbyParticipants`**. Depois, em toda renderização, atribui o `participants` em cache ao objeto `t` do AppStore. Para acrescentar a espera à análise, chama `_getWaitlist(t)`, que lê `t.waitlist`, `t.standbyParticipants` e `t.monarchWaitlist`; não consulta a lista devolvida nessa leitura canônica.

Os mapas `_erCanonicalLoaded` e `_erCanonicalRosterById` persistem no módulo durante a vida da página. Há invalidação explícita depois da edição direta de atleta na análise. O salvamento de atribuições força `window.location.reload()` após sucesso, o que reinicia o módulo. Não foi localizada invalidação para uma mudança de inscrição feita em outra sessão ou para reabrir a análise sem recarregar a página.

## Provas dirigidas

Executei o `renderEnrollmentReportPage` real com stubs de AppStore, DOM mínimo e leitor canônico:

| Cenário sintético | Resultado observado |
| --- | --- |
| Primeira leitura devolve `participants:[old]`; fonte muda para `[new]`; AppStore recebe novo objeto do mesmo torneio e a análise é renderizada novamente | Uma leitura total; o novo objeto recebeu `participants:[old]` do cache. |
| Leitura canônica devolve `standbyParticipants:[waiting]`, enquanto `t.standbyParticipants:[]` no AppStore | Uma leitura total; `_getWaitlist(t)` continuou vazia porque a resposta de espera foi descartada. |

O teste existente `enrollment-report-current-categories.test.js` confirma deliberadamente que a segunda renderização usa uma única leitura e preserva definições de categoria mais recentes. Ele não verifica frescor de inscrições nem a lista de espera. As provas em VM mostram efeitos do leitor e da projeção em memória; não afirmam que um AppStore real esteja desatualizado em dado torneio, nem que uma escrita inválida passaria no servidor.

## Especificação a fechar

Definir um contrato de frescor para o relatório: ao reabrir ou receber nova revisão do elenco, revalidar a fonte canônica ou invalidar o cache com uma revisão confiável. Projetar, na mesma fotografia, participantes, espera e reservas; distinguir inscrições de vagas reservadas. Durante uma atribuição, o servidor deve continuar conferindo identidade, categoria de origem e revisão necessária, e a tela deve explicar conflito sem aplicar uma fotografia velha.

Provar no navegador e na Function duas sessões com inscrição, retirada, espera e atribuição concorrentes; verificar contagem, identidade e categoria antes/depois, reabertura sem reload e recibo de conflito. A solução não deve depender do nome ou ID do torneio nem de um reload como única garantia de frescor.
