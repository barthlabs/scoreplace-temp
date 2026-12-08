# Auditoria: recomendação no pré-sorteio e na enquete

Base: commit `49a59d671`, 07/12/2026. Recorte: recomendação de resolução de elenco no painel e na enquete. A leitura não cobre todas as opções esportivas nem uma votação real.

## Intenção e fronteira

O organizador escolhe as regras esportivas na configuração do torneio. Se o elenco exigir uma contingência ainda aberta, o pré-sorteio pode explicar as alternativas e seu efeito. Uma sugestão do produto precisa declarar critérios, premissas e limites; não pode passar uma preferência editorial por garantia matemática de justiça ou por decisão já tomada pelo organizador. A [auditoria da dupla decisão](auditoria-dupla-decisao-politica-chave.md) mostra por que política de chave e contingência de elenco devem ser separadas.

## Trilha observada

1. `js/views/tournaments-draw-prep.js::showUnifiedResolutionPanel` filtra opções conforme fase e diagnóstico do elenco. Atribui notas fixas de 0 a 10 para justiça (`f`), inclusão (`i`) e esforço (`e`), com pesos `0,45`, `0,35` e `0,20`. Para `reopen`, a nota de esforço sobe de 3 para 8 quando `missing + remainder <= 2`. A soma ponderada ordena cartões e define a opção inicial `window._unifiedSel`, salvo uma seleção anterior ainda válida. O organizador pode escolher outra antes de confirmar.
2. O painel calcula `(nota - menorNota)/(maiorNota - menorNota || 1)` **entre as opções ativas** e exibe `Nash 0–100%`. Esse percentual é uma escala relativa do conjunto exibido: pode mudar ao excluir outra opção sem que a nota original mude. A cor segue a posição da nota, não a porcentagem. `js/i18n-pt.js` e `js/i18n-en.js` dizem que as cores indicam “equilíbrio de Nash”.
3. A enquete usa outra tabela fixa em `window._computeNashRecommendation`, com os mesmos pesos, e escolhe a maior soma entre opções recebidas. O argumento `context` não é lido nessa função; `info` só ajusta duas notas de esforço. O comentário a chama de equilíbrio em estratégias puras e a explicação ao usuário afirma que nenhum participante ganharia ao desviar, mas o cálculo não contém utilidades por participante, perfis de estratégias nem verificação de melhor resposta.
4. A opção marcada `isNash` segue de `_showPollCreationDialog` a `_createDrawPoll`. `functions-autodraw/index.js::createDrawPoll` aceita esse booleano do cliente, grava a opção e `nashRecommendation` no documento da enquete. `window._showPollVotingDialog` mostra o selo “Recomendado” a participantes. A busca por `nashRecommendation` no código próprio localizou a gravação, não um uso como regra de apuração. O servidor valida quantidade e unicidade das opções, mas não recalcula a recomendação.

## Prova dirigida e alcance

Com somente `bye` e `playin` no painel, as notas são respectivamente `6×0,45 + 10×0,35 + 9×0,20 = 8,0` e `8×0,45 + 10×0,35 + 6×0,20 = 8,3`. A fórmula exibe `0%` e `100%`: os extremos decorrem da normalização, não de probabilidade, consenso ou bem-estar medido. No helper real da enquete executado em VM, as opções `bye`, `playin`, `standby`, `exclusion`, com `missing:3` e `excess:2`, recomendaram `playin` tanto com `context:'p2'` quanto com `context:'incomplete'`; apenas `exclusion` disponível retorna `exclusion`. Isso demonstra seleção por nota no cenário, não efeito da recomendação numa enquete publicada.

`node tests/painel-resolucao-conta-como-o-sorteio.test.js` passou: 31 verificações. O teste cobre a correspondência entre o painel e o sorteio que ele descreve, não a validade do rótulo “Nash”, a origem das notas ou o comportamento de participantes diante do selo. Navegador, Firestore, votos e parâmetros de outros diagnósticos não foram exercitados nesta passagem. Nível **P** para a aritmética e o helper de recomendação em memória; **T** para transporte e exibição da enquete.

## Contrato a fechar

Tratar as notas atuais como **heurística editorial observada**, não como equilíbrio de Nash demonstrado. A soma ponderada pode apoiar uma sugestão transparente se os critérios, pesos, restrições esportivas e unidade do percentual forem definidos e aprovados. Recomendação não substitui regra escolhida na ficha nem prova viabilidade da opção. A decisão de manter, configurar ou retirar uma sugestão automática permanece aberta; o código atual não fornece fundamento para a afirmação sobre desvios individuais. Antes de mudar o produto, verificar as alternativas para cada contexto, as regras já persistidas, o impacto de pré-selecionar uma escolha, a exibição histórica de enquetes e o comportamento dos clientes antigos. A prova futura deve cobrir uma mudança de opção disponível, empate de notas, dados de elenco, confirmação e voto com servidor fresco.

A [auditoria do efeito da enquete](auditoria-enquete-pre-sorteio-efeito.md) segue a marca e as opções além da votação: o servidor aceita uma chave sem ação correspondente e fixa o vencedor antes de o navegador iniciar a contingência. Uma resposta perdida pode deixar o resultado marcado como resolvido sem efeito esportivo.
