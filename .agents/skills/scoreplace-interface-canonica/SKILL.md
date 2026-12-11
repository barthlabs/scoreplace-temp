---
name: scoreplace-interface-canonica
description: Aplicar e manter os padrões de interface aprovados do Scoreplace ao criar ou alterar telas, cards, botões e controles. Use quando o usuário fixa um desenho como canônico ou pede uma tela semelhante a outra já aprovada.
---

# Interface canônica do Scoreplace

Procure primeiro o componente, as classes CSS, os tokens e a tela aprovada que resolvem o mesmo problema. Use o padrão existente como ponto de partida e preserve suas relações de tamanho, alinhamento, hierarquia e estados. Uma nova variante precisa de uma diferença funcional ou visual pedida, não apenas de um novo nome de evento.

Regra já aprovada: botões na mesma linha têm a mesma altura, o mesmo topo e a mesma base; a altura acompanha o mais alto. Use `.btn-row` e os estilos de `.btn` em `css/components.css` onde se aplicarem. O texto pode quebrar dentro do botão para a linha continuar íntegra. Confira `tests/botoes-da-linha-tem-a-mesma-altura.test.js` antes de substituir essa solução por CSS local.

Confira a árvore real de elementos: `.btn-row > .btn` estica somente filhos diretos. Um grupo interno com `align-items:center` pode deixar um botão de uma linha menor que o botão de duas linhas ao lado, mesmo quando o ancestral tem `.btn-row`. A [auditoria do card no dashboard](../../../docs/auditoria-altura-botoes-dashboard.md) localiza essa composição; o teste atual mede a chave, não o dashboard. Preserve grupos usados para atualização parcial e meça topo/base/altura de todos os botões efetivos depois da troca de estado.

Quando o usuário aprovar um desenho como definitivo, consolide o padrão no componente ou estilo compartilhado e atualize os exemplos/testes que o protegem. Verifique no viewport e escala de texto relevantes, inclusive após atualização de estado. Não declare o padrão preservado por inspeção de código quando o problema era de geometria visual. Conteúdo próprio do torneio, como marca e patrocinadores, pode variar nos controles previstos para isso.

Na ficha de torneio com abertura Rei/Rainha por grupos já formados, apresente um box por categoria/gênero e, dentro dele, cards dos quartetos oficiais e uma lista de inscritos ainda sem grupo. Reaproveite o card de classificação por grupos: posição, atleta, V em verde, D em vermelho, saldo de games e %. Antes dos jogos, a posição é apenas a ordem inicial definida pela organização e as métricas estão zeradas; após gerar partidas, a classificação real aparece no chaveamento da mesma ficha. A opção de sorteio mantém a grade comum de inscritos. Confira `tests/formed-opening-detail-browser.test.js` e o contraste dos dois temas.
O cabeçalho de saldo de games deve caber em duas linhas, com fonte menor, sem cortar o texto ou o valor; a tabela deve reservar espaço para as métricas e deixar o nome do atleta usar o restante. Meça também a largura estreita dos cards, pois conteúdo intrínseco pode alargar uma tabela com `table-layout:auto`.

Quando a abertura usa grupos formados, mantenha o botão “Sortear” e explique que ele ordena confrontos dentro dos grupos. A eliminatória futura aparece no card normal de jogo, com vaga de origem até a classificação resolver a dupla; não duplique a chave com um segundo card de prévia.

Na ficha de um torneio com abertura Rei/Rainha em quartetos formados, a caixa de configuração fica separada dos botões acima por `mt-2`. Seu resumo fechado descreve a eliminatória simples, a rodada preliminar, o tamanho do grupo e quantos avançam, derivados de `fmt2` e das fases salvas; em seguida mostra as categorias com o número de pessoas inscritas. O dashboard conserva o resumo genérico. Reutilize a contagem do card de categorias e suas regras de visibilidade; torneios legados ou configurações incompatíveis usam o resumo genérico. Confira `tests/formed-opening-config-summary.test.js`.

Listas operacionais que são recriadas ou ficam temporariamente ocultas devem voltar ao mesmo jogo e à posição escolhida pelo usuário. Verifique o comportamento no navegador após atualizar e revelar a lista; `tests/bracket-operations-strip.test.js` cobre a faixa de próximos jogos. Quando o navegador puder ajustar a rolagem automaticamente, defina o ancoramento no próprio elemento rolável e confira que a memória de posição acompanha a rolagem efetiva.

Preserve a posição manual da lista durante atualizações normais. Quando o usuário acionar explicitamente “Voltar aos controles do torneio”, zere a posição interna da lista e sua memória para focar o primeiro jogo pendente, além de posicionar a faixa de controles na janela.

Na busca das chaves, a consulta textual mostra apenas os jogos correspondentes e alinha o primeiro jogo na ordem da agenda abaixo do cabeçalho fixo. Os demais resultados permanecem abaixo para rolagem manual; atualização automática não muda essa posição. Clique manual numa aba principal, categoria ou rodada limpa a consulta do input e do estado da barra antes de mostrar a aba. A troca automática de aba feita pela própria busca mantém a consulta ativa. Não aplique a limpeza à navegação programática para um jogo.

No dashboard, digitar na barra canônica de busca alinha o primeiro card visível que corresponde à consulta, na ordem exibida, abaixo do cabeçalho e da própria barra. Os demais resultados ficam abaixo para rolagem. Atualização automática, retorno assíncrono do servidor, mudança de ordenação ou de outros filtros com a busca ativa e limpeza da consulta preservam a posição manual. O foco deliberado usa `_stickyFilterKeepRoom` com alvo explícito; consumidores sem alvo mantêm o comportamento anterior.
