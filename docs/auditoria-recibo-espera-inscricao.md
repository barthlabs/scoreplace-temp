# Auditoria: recibo e mensagem da lista de espera

Base: `a485af96c` (07/12/2026). Escopo: espera por capacidade antes do sorteio, desde o núcleo canônico até a mensagem de inscrição. Cenário sintético, sem acesso a torneios reais.

## Trilha do fato

`canonical-enrollment-core.decide` pode devolver `waitlisted` **antes** de qualquer sorteio quando `maxParticipants` ou a cota de alguma categoria está cheia e `waitlistCapacity>0` (`functions/canonical-enrollment-core.js:50-76`). A callable `enrollParticipant` grava as inscrições canônicas e transforma esse desfecho num recibo com `waitlisted:true`; o ramo público não inclui `categoryIds`, estados por categoria nem o motivo da espera (`functions/index.js:3165-3240,3294-3313`). O leitor único da interface `_applyEnrollResult` recebe esse booleano e mostra a mesma mensagem para qualquer espera: “A fase atual já está sorteada. Sua inscrição está garantida e você é chamado no próximo confronto.” (`js/views/tournaments-enrollment.js:477-532`).

A mensagem pressupõe um sorteio realizado e promete convocação. Nenhuma dessas conclusões decorre de `waitlisted`. No cenário da [espera em categorias paralelas](auditoria-espera-categorias-paralelas.md), A cheia leva A e B à espera enquanto ainda não há jogos; B teria vaga se pedida sozinha. O recibo agregado também não explica essa consequência por categoria.

## Prova dirigida e limites

Executei o corpo real de `window._applyEnrollResult` extraído de `tournaments-enrollment.js` com torneio sintético `status:'open'`, `matches:[]` e resposta no formato que a callable monta `{waitlisted:true,participants:[],standbyParticipants:[]}`. Resultado: veredito `waitlisted`, toast de sucesso com a frase acima. A prova é do leitor em memória. A transformação da callable foi localizada por leitura estática; não executei transação, navegador completo, pagamento nem promoção da espera.

`tests/inscricao-outcomes-um-leitor.test.js` cobre o ramo `waitlisted` com objeto legado de retorno, mas não exige que o motivo da espera ou a promessa do texto correspondam ao estado do torneio. O fato de o teste passar não valida a mensagem para lotação anterior ao sorteio.

## Contrato a fechar

1. O recibo autoritativo deve distinguir, no mínimo, espera por **lotação**, espera por **fase já sorteada** e eventual outra política; se o pedido abranger categorias paralelas, declarar o resultado por categoria ou declarar explicitamente que o pedido é indivisível. Não deduzir motivo de `matches` em cache no cliente.
2. A UI deve confirmar somente o fato persistido: a inscrição ficou em espera. Não prometer vaga, partida futura ou convocação sem uma regra e estado que garantam esses efeitos. A unidade da capacidade e a política de promoção da espera precisam estar fechadas antes de prometer o próximo confronto.
3. Prova integrada: torneio ainda sem sorteio com A cheia/B livre, sorteio já publicado, espera cheia, promoção e retirada. Comparar inscrições físicas, resposta da callable, painel de organização e mensagem da pessoa em dois torneios sintéticos com nomes diferentes.
