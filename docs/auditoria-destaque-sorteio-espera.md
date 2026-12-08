# Destaque de sorteio calculado a partir de pessoas na espera

Base: commit `f731128f3`, 08/12/2026. Passagem da contagem até o detalhe do torneio com dados sintéticos. Não houve navegador, Firestore ou alteração do produto.

## Trilha observada

`js/views/tournaments.js::_countCompetitors` reúne e deduplica `participants`, `waitlist`, `standbyParticipants` e `placeholderReservations`. Seu total inclusivo é apresentado como **Inscritos** na dashboard (`dashboard.statEnrolled`) e no detalhe. A mesma tela mostra **Espera** em caixa separada; esses dois números não são parcelas disjuntas por definição. A política de contar espera em “Inscritos” está declarada no comentário do contador; esta passagem não a altera.

No detalhe, `_ccDetail.people` vira `individualCount`. O cálculo rotulado `_confirmedPlayers` subtrai somente `t.waitlist.length` desse total inclusivo, ignora `standbyParticipants` e subtrai entradas de dupla como uma unidade. Em seguida `_enoughForGame` compara o resultado com `teamSize` e `_glowGame` acrescenta `btn-shine` aos botões de sorteio/avanço quando ainda não houve sorteio. Esse brilho é uma indicação visual, não a autorização do servidor para executar a ação.

## Prova dirigida

Executei `_countCompetitors` e `_cardCompetidores` do cliente real com `participants:[]`, quatro UIDs em `standbyParticipants`, `waitlist:[]` e `teamSize:2`. O cartão devolveu `people:4`, `confiavel:true`; o elenco de `participants` isolado continha **0** pessoas; a expressão literal de `_confirmedPlayers` resultou em **4** e `_enoughForGame` em `true`. Assim, o código acende o sinal de gente suficiente mesmo quando todas as quatro pessoas estão na espera. O resultado depende de a tela renderizar um botão aplicável, não prova clique, sorteio nem aceitação pelo servidor.

Uma segunda sonda com duas duplas apenas em `waitlist` gerou quatro pessoas no total; a subtração de duas **entradas** deixou `_confirmedPlayers:2`, embora houvesse zero confirmados. Esse exemplo não acendeu `_enoughForGame` com `teamSize:2`, mas prova que a subtração mistura unidades.

## Fronteira real do sorteio

Na inscrição canônica, `functions-autodraw/index.js::_leTorneio` confere o recibo e usa `rosterFromRegistrations` para montar `participants` somente de registros `confirmed`; a espera é projetada separadamente. `drawRound` aplica decisões ao agregado fresco dentro da transação, chama `drawInitial` e recusa o resultado sem chave ou sem partida real. O motor recebe `participants` como fonte de entrada para formar duplas e o pool inicial. Uma escolha explícita do organizador pode alterar esse pool antes da geração; o brilho do botão não é parte desse pacote.

Executei `functions-autodraw/draw-core.js::drawInitial` com o mesmo cenário sem `participants` e quatro contas em `standbyParticipants`, formato de eliminação simples e `teamSize:2`. O núcleo devolveu `{ok:false, reason:'store-failed', error:'no-entrants'}` e zero jogos. A callable não foi executada com Firestore; sua guarda `!res.ok` foi localizada no código, não testada nessa sonda.

## Contrato alvo verificável

1. O total inclusivo de inscritos pode continuar servindo à apresentação e capacidade se esse for o significado escolhido. A indicação de “há elenco suficiente para sortear” precisa seguir a política do motor para participantes confirmados, reservas/vagas válidas e formato do jogo. Não se deduz confirmação subtraindo o tamanho de uma lista do total de pessoas deduplicadas.
2. A UI deve distinguir total inclusivo, confirmados aptos, espera e pendentes. Quando a fonte necessária está incompleta, o destaque não pode afirmar prontidão. O servidor continua decidindo a operação com fotografia fresca.
3. Regressão: somente `standbyParticipants`, somente `waitlist` com duplas, listas com duplicatas, reserva materializada, pendentes canônicos e `teamSize` variável. Comparar o predicado visual com o pool e a resposta do motor, depois conferir no navegador os botões efetivamente mostrados e no emulador a recusa da callable.

Nível **P** para contador, predicado e motor em memória; **T** para ligação aos templates de botão e guarda da callable. Sem prova integrada ou incidência em torneios reais.
