# Identidade da dupla no resumo de inscrição e espera

Base: commit `d9de65a1d`, 08/12/2026. Passagem dirigida no produtor do resumo e nos leitores reais, com quatro UIDs sintéticos. Não houve consulta a torneios reais nem alteração do produto. O comportamento independe do nome do torneio.

## Trilha e divergência

`functions-autodraw/tournament-summary-core.js::buildSummary` publica `participantUids` e `standbyUids` escolhendo apenas `uid || p1Uid` de cada entrada. Em uma dupla estrutural, `p2Uid` fica fora. `js/views/tournaments-utils.js::_cardSouInscrito` e `::_cardSouEspera` consultam esses vetores no resumo. `js/store.js::_souInscrito` declara `participantUids` completo por construção e converte ausência em `false`. A dashboard usa essas portas; o detalhe pode operar sobre o documento hidratado, que consulta `_userMatchesParticipant` e reconhece os dois slots.

Para a espera, a divergência existe também no resumo: o documento completo usa `_userMatchesParticipant` para `standbyParticipants`/`waitlist` em `_cardSouEspera`, mas `standbyUids` perde o segundo UID. `memberUids` não substitui esses vetores porque mistura estados de participação/reserva e serve a outra consulta.

## Prova dirigida

Executei `buildSummary` com o harness de renderização, uma dupla inscrita `{p1Uid:'synthetic-a',p2Uid:'synthetic-b'}` e outra em espera `{p1Uid:'synthetic-c',p2Uid:'synthetic-d'}`. Comparei o documento completo e o resumo no mesmo cliente:

| Conta | Documento completo | Resumo |
| --- | --- | --- |
| `synthetic-a` inscrita, primeiro slot | inscrita | inscrita |
| `synthetic-b` inscrita, segundo slot | inscrita | **não inscrita** (`false`) |
| `synthetic-c` em espera, primeiro slot | em espera | em espera |
| `synthetic-d` em espera, segundo slot | em espera | **fora da espera** (`false`) |

O resumo gerado contém `participantUids:['synthetic-a']` e `standbyUids:['synthetic-c']`. Os testes existentes `resumo-do-torneio.test.js` (27 verificações) e `inscrito-continua-inscrito-com-parte-atrasada.test.js` (43 verificações) passaram. O primeiro testa contagens e peso, não paridade de identidade dos dois slots; o segundo usa vetores de UID montados manualmente e assume que eles são completos.

## Contrato alvo e prova restante

1. Uma conta inscrita ou em espera deve receber o mesmo estado ao ler o resumo ou o documento completo. A projeção precisa preservar **todos os UIDs estruturais** que representam pessoas, inclusive `p2Uid`, e distinguir inscrito de espera. Nome e e-mail não concedem identidade.
2. Antes de ampliar campos de um documento lido sem autenticação, verificar a política de divulgação de participação e o tamanho do resumo. Caso a exposição de todos os UIDs não seja aceitável, usar projeção privada por conta ou outra consulta com autorização; `memberUids` não resolve sozinho a distinção de estados.
3. Regressão: solo, dupla, segundo slot sem primeiro UID, subparticipantes, entrada manual sem UID, reserva, espera e inscrição canônica; comparar lista, dashboard e detalhe antes e depois da hidratação. Testar frescor do resumo após mudança de estado e impedir que uma indicação visual incorreta autorize inscrição/desistência na porta do servidor.

Nível **P** para o produtor puro e leitores do cliente em memória. A apresentação exata de botões, a atualização assíncrona do resumo e a incidência em documentos reais permanecem em **T**.
