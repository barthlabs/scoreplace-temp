# Auditoria: espera em pedido com categorias paralelas

Base: `a4590563e` (07/12/2026). Escopo: decisão de capacidade e espera no núcleo canônico de inscrição. Entradas sintéticas; nenhuma inscrição real foi consultada ou alterada.

## Decisão e implementação observada

O registro canônico permite que uma pessoa peça categorias de grupos de exclusividade diferentes e guarda uma inscrição por `(pessoa, categoriaId)`. A capacidade geral conta pessoas únicas; a capacidade por categoria conta inscrições ativas naquela categoria (`functions/canonical-enrollment-core.js:50-69,88-109`). Cada registro tem seu próprio `status`, mas `decide` calcula um único `mustWait` para o **pedido inteiro**: se qualquer categoria pedida está cheia e existe lista de espera, `mutations.enroll` recebe `status:'waitlisted'` para todas elas (`functions/canonical-enrollment-core.js:64-76`). A lista de espera mede ocupação por pessoa única.

Essa é uma política implícita de destino conjunto: uma categoria cheia pode impedir a confirmação simultânea em outra com vaga. O código não declara ao organizador se o pedido de várias categorias é uma unidade indivisível ou se cada categoria deve avançar de forma independente. A [especificação de categorias](contrato-categorias-e-elegibilidade.md) afirma que categorias paralelas podem coexistir, mas não fecha essa escolha de capacidade e espera.

## Prova dirigida

Executei `functions/canonical-enrollment-core.js::decide` com duas definições válidas, `cat-a` e `cat-b`, em grupos de exclusividade distintos; teto A=1, B=2, espera=2 e uma inscrição confirmada existente em A. A mesma pessoa `u2` fez três pedidos sobre o mesmo estado:

| Pedido | Resultado do núcleo |
| --- | --- |
| Somente B | `enrolled`; B `confirmed`. |
| Somente A | `waitlisted`; A `waitlisted`. |
| A e B juntas | `waitlisted`; A **e B** `waitlisted`. |

O caso executa o núcleo real e mostra que B perde a vaga imediata apenas por vir no mesmo pedido que A. Não executei a callable, transação, pagamento, promoção da espera nem tela. O comportamento pode ser intencional se o produto exigir inscrição conjunta indivisível; essa política não foi localizada como escolha explícita do organizador.

A [auditoria do recibo e da mensagem](auditoria-recibo-espera-inscricao.md) seguiu a espera por capacidade até o retorno da callable e o leitor da tela. O retorno reduz o estado a `waitlisted:true`; a mensagem da UI atribui toda espera a uma fase já sorteada e promete convocação, mesmo quando a capacidade lotou antes do sorteio.

A [auditoria da integração tardia](auditoria-integracao-tardia-categorias-paralelas.md) executou o seletor posterior: tanto duas categorias em espera quanto uma em espera mais outra confirmada da mesma pessoa são bloqueadas antes de chegar ao motor de colocação. Assim, a política conjunta implícita na entrada não tem promoção genérica demonstrada para essas combinações.

## Contrato a decidir e provar

1. Definir se um pedido com categorias paralelas é **atômico** (todas confirmadas ou todas em espera/recusadas) ou se a capacidade é decidida por categoria (B confirmada, A em espera). A UI e o recibo precisam mostrar a consequência antes e depois da ação. Se houver configuração, a escolha pertence ao torneio, não ao seu nome ou ID.
2. Declarar a unidade de `waitlistCapacity`: pessoas, inscrições ou pares, inclusive quando a mesma pessoa aguarda duas categorias. O núcleo atual conta pessoas; isso precisa concordar com promoção da espera e com o número exibido na ficha.
3. Prova de integração: pedir A e B em uma chamada e em duas chamadas, com tetos e rigor iguais; depois liberar vaga em A e promover. Comparar estados, cobrança por categoria, elegibilidade, projeção do elenco, recibo e visibilidade. Repetir com uma categoria já confirmada, lista cheia, retirada e dois IDs sintéticos de torneio.
