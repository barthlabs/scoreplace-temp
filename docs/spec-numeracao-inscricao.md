# Numeração da inscrição e posição atual na fila

**Estado:** contrato alvo reconstruído em 08/12/2026; a política de sequência histórica ainda precisa de confirmação. Não altera regras esportivas nem autoriza migração.

São grandezas diferentes:

| Grandeza | Uso | Fonte/limite atual |
| --- | --- | --- |
| Identidade da inscrição | Vincular pessoa e categoria, inclusive após retirada | ID determinístico de `registrations`; UID ou ID manual, nunca nome. [Contrato canônico](contrato-registro-canonico.md). |
| Sequência de chegada (`enrollSeq`, `p1Seq`, `p2Seq`) | Ordenar quem chegou primeiro, inclusive ao formar/desfazer dupla | No legado, `src/domain/waitlist.ts` atribui acima do maior valor **atualmente materializado**. A criação canônica nova não grava esse ordinal: o projetor usa `createdAt` para ordenar e atribui posição densa a uma pessoa individual. Na dupla sem ordinal, põe o timestamp em milissegundos em `p1Seq`/`p2Seq`; o alocador usa esse valor e deu `1767265200001` à entrada seguinte na sonda. [Legado](auditoria-sequencia-inscricao-maximo-retirado.md) e [canônico](auditoria-sequencia-inscricao-canonica.md). |
| Posição exibida (`1..N`) | Mostrar a ordem compacta entre pessoas atualmente contadas | `js/store.js::_buildEnrollOrderMap` calcula ranking denso da fila devolvida pelo domínio. No legado, o tradutor preserva a ordem física do elenco; se ela vier permutada, a posição pode divergir da sequência. A projeção canônica ordena os registros antes de formar o elenco. |
| Posição na espera para convocação | Decidir quem recebe vaga, sob a política da etapa | A fila pode seguir ordem de inscrição, presença ou sorteio travado; não é necessariamente a posição exibida entre todos os inscritos. |

A decisão em aberto é se a sequência de chegada deve ser **única por toda a vida do torneio**, mesmo após retirada do último inscrito, ou apenas ordenar a população atual. O comentário do domínio promete a primeira semântica; o núcleo legado medido garante somente a segunda quando desaparece o maior valor. A projeção canônica também recalcula posições dos confirmados. Se a sequência for vitalícia, a autoridade precisa manter um máximo persistente ou derivá-lo de um histórico imutável na mesma transação que concede a próxima sequência, e gravar o ordinal nas inscrições novas. A posição exibida, se descrita como ordem de inscrição, precisa ser calculada por ordem cronológica e desempate estável, sem depender da ordem física de arrays. `p1Seq`/`p2Seq` não podem misturar ordinal e milissegundos. Reabrir, importar, clonar modelo ou formar dupla não pode inventar um número menor nem confundir o ranking denso com a sequência histórica. A identidade continua por UID/ID manual e categoria, não pelo número.

Critério de aceite para a política escolhida: entradas em elenco e espera, dois homônimos manuais, dupla que se forma/desfaz, retirada do meio e do maior número, inscrição posterior, duas inscrições concorrentes e reabertura em cliente com elenco parcial. Conferir valor persistido, ordem de convocação e número mostrado separadamente. Nenhuma posição é calculada a partir de elenco incompleto.
