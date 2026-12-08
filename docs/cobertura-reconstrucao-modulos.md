# Cobertura verificável da reconstrução

Inventário do checkout local em 07/12/2026, após `91316c5ae`. O [manifesto por arquivo](inventario-fontes-reconstrucao.tsv) é um censo mecânico de fontes selecionadas, **não** um certificado de revisão linha por linha. Cada linha tem caminho, família, número de linhas físicas e presença literal do caminho completo em `docs/spec-*`, `docs/auditoria-*`, `docs/contrato-*` ou `docs/especificacao-*`.

## Alcance medido

Usei `rg --files` em `js`, `functions`, `functions-autodraw`, `functions-stripe`, `src`, `extension`, `css`, `ios`, `android` e entradas principais (`index.html`, `sw.js`, Rules e `capacitor.config.json`). Mantive JS, TS, CSS, HTML, Rules, Swift, Kotlin, Java e XML pertinente. Excluí `vendor`, `node_modules`, diretórios de build e arquivos de teste. O censo ainda não inclui `scripts/`, testes, assets binários, projeto Xcode/Gradle, configurações de hosting além das entradas nomeadas, nem todos os arquivos de outras extensões. Não é o tamanho total do repositório.

| Família | Arquivos | Linhas físicas | Caminho completo mencionado nas specs |
| --- | ---: | ---: | ---: |
| `js/views` | 88 | 166.079 | 34 |
| Outros `js` | 33 | 43.357 | 19 |
| `js/domain` gerado | 23 | 4.983 | 6 |
| `functions` | 129 | 32.230 | 30 |
| `functions-autodraw` | 49 | 21.117 | 11 |
| `functions-stripe` | 2 | 214 | 0 |
| `src` | 9 | 2.179 | 2 |
| `extension` | 10 | 4.032 | 3 |
| `css` | 8 | 7.997 | 3 |
| iOS | 13 | 3.093 | 0 |
| Android | 26 | 3.287 | 0 |
| Entradas e Rules | 5 | 3.543 | 5 |
| **Total deste recorte** | **395** | **292.111** | **113** |

“113 mencionados” significa apenas ocorrência literal do caminho completo. Um documento pode citar `bracket-logic.js` sem o prefixo `js/views/`; nesse caso o manifesto marca “não”. Um caminho citado pode ter sido examinado em um único trecho, não por inteiro. Portanto **não** uso `113/395` como percentual de cobertura. Os 23 arquivos `js/domain` são espelhos gerados; sua fonte deve ser rastreada em `src` e a paridade conferida pelo build, sem contar cópia como especificação independente.

## Escala de evidência por capacidade

| Nível | O que precisa existir | O que ainda não autoriza afirmar |
| --- | --- | --- |
| I — inventariado | Caminho, papel provável, origem própria/gerada/externa e entradas no produto. | Que o módulo foi lido ou que está ativo. |
| T — trilha localizada | Escritores, leitores, fonte do fato, portas e trechos relevantes identificados. | Que todos os caminhos têm o mesmo comportamento. |
| C — contrato reconstruído | Intenção do proprietário, comportamento observado, estados, invariantes e contradições separados, com referências ao código. | Que a implementação atende ao contrato. |
| P — prova dirigida | Contraexemplo ou teste significativo executado na autoridade adequada, com entradas e resultado registrados. | Que funciona em integração, dispositivo ou produção. |
| G — integração e regressão | Rules/Functions/cliente, concorrência, dados históricos e superfícies afetadas verificados no estado pertinente. | Que uma mudança futura não exigirá atualizar contrato e prova. |

O nível é atribuído **à capacidade e ao cenário**, não automaticamente ao arquivo: um módulo grande pode conter vários contratos em níveis diferentes. O manifesto só preenche I. A [especificação fundadora](especificacao-fundadora-scoreplace.md) e o [mapa de capacidades](mapa-rastreabilidade-capacidades.md) contêm os contratos já localizados; suas limitações continuam válidas. O histórico em `CHANGELOG.md` explica decisões, mas não substitui leitura do código atual.

## Próximas passagens de maior acoplamento

O censo destaca módulos volumosos sem caminho completo nas specs atuais: `js/views/bracket-logic.js` (8.514 linhas), `tournaments-enrollment-report.js` (6.681), `tournaments-utils.js` (3.905), `tournaments-draw-prep.js` (3.654) e `tournaments-categories.js` (3.504). Há menções por nome curto a trechos dos dois primeiros; não os chamo de inéditos. A prioridade não decorre só do tamanho: esses módulos atravessam classificação, sorteio, identidade de participante, categorias e apresentação. iOS/Android e `functions-stripe` também exigem trilha explícita, mesmo tendo menos linhas.

Cada passagem seguinte deve escolher uma capacidade, fixar o commit, mapear **todos os caminhos do fato** nesses módulos e nos servidores, executar caso sintético onde possível e atualizar spec, manifesto de evidências e skill. Não criar uma spec por arquivo sem relacionar comportamentos que atravessam módulos. A ordem do editor do organizador continua pendente da construção do design system com o proprietário; este inventário não a determina.

Primeira passagem dirigida após o censo: [estimativa da análise de inscritos](auditoria-estimativa-analise-inscritos.md) examinou `_suggestForCount` de `js/views/tournaments-enrollment-report.js` e comparou sua saída à intenção compilada por `FORMAT2`. O nível **P** vale somente para esse cartão e o cenário reproduzido; montagem de elenco, edição, LetzPlay e efeitos do restante do módulo permanecem abertos. O manifesto TSV acima é a fotografia do commit indicado na abertura, anterior a esta nova referência literal.

A [passagem pelo histórico de competições do perfil](auditoria-historico-torneio-ranking-perfil.md) executou `_lzJuntarScoreplace` com um item oficial sintético marcado `tournamentFormat:'Liga'` e o `_isLigaFormat` real. O item foi para “Torneios” (`tour:1`, `rank:0`) porque o helper recebeu a string em vez de um objeto. Nível **P** para agrupamento em memória com stubs, **T** para navegador, Firestore e base real. O teste existente de 46 verificações passou, mas só inspeciona presença de nomes na função; não cobre o resultado da classificação.

A mesma passagem seguiu `format` da raiz pela Function paginada e pelo leitor de terceiros até `tournamentFormat` em ambas as rotas. O compilador real mostrou duas topologias (`classification` e `classification → elimination`) com o mesmo `topLevel.format:'Liga'`; o rótulo não resolve sozinho a aba da competição híbrida. Nível **P** para a compilação em memória, **T** (trilha localizada) para o fluxo estático entre rotas; não houve composição integrada. Os testes do histórico paginado e da ficha com placar passaram, mas não testam essa classificação editorial.

A [segunda passagem dirigida no mesmo módulo](auditoria-perfil-inscrito-apos-fusao.md) seguiu pedido de perfil, resolução de UID fundido no servidor e junção na linha da análise. Reproduziu a perda do perfil vivo no cliente quando o UID da inscrição é antigo. O nível **P** também se limita a essa junção sintética; os demais caminhos do módulo e a integração no Firestore permanecem abertos.

A [terceira passagem](auditoria-atribuicao-categoria-apos-sorteio.md) percorreu o botão de salvar e os servidores canônico/legado. A prova **P** executou o handler legado até a fronteira `_gravaTorneio` com jogo publicado sintético; não executou o escritor real nem o emulador. A política de edição por estado esportivo continua aberta.

A [passagem por identidade no motor de rodadas](auditoria-homonimos-folga-pareamento.md) iniciou a trilha de `js/views/bracket-logic.js`: classificação por UID → array de nomes → folga → partida. Dois dispatchers reais em memória, incluindo a cópia do servidor, produziram slot inválido com dois homônimos; o nível **P** é restrito a esse cenário. Avanço, fechamento, repescagem, classificação final e publicação do restante do módulo não foram auditados por essa prova.

A [passagem pelo pré-sorteio e pela política da chave](auditoria-dupla-decisao-politica-chave.md) percorreu `js/views/tournaments-draw-prep.js`, o núcleo de decisões, o servidor e o motor de fases. Quatro sorteios sintéticos do núcleo do servidor mostram que `bye`/`playin` do painel mudam o recibo, enquanto a política da ficha governa o desenho. Nível **P** somente para eliminatória simples inicial com seis entradas; navegador, transação, outras políticas, inscrição tardia e fases futuras não foram provados.

A [passagem pela recomendação do pré-sorteio](auditoria-recomendacao-pre-sorteio-nash.md) seguiu a nota do painel, a marca da enquete, a gravação no servidor e o selo no voto. A aritmética e o helper em memória sustentam nível **P** somente para os cenários de opções descritos; transporte e exibição têm nível **T**. O rótulo de equilíbrio e a afirmação sobre desvio individual não têm o modelo necessário no código. O restante de `tournaments-draw-prep.js` não foi coberto por essa prova.

A [passagem pela aplicação da enquete](auditoria-enquete-pre-sorteio-efeito.md) executou criação e apuração reais com Firestore simulado, mais o despacho no cliente após replay. Nível **P** apenas para a aceitação de chave sem ação e para a interrupção entre `resolved:true` e a contingência; navegador, transação real, concorrência e cada alternativa esportiva permanecem fora da prova.

A [passagem pela admissão tardia](auditoria-entrada-tardia-politica-chave.md) seguiu o painel, sua callable e o integrador atual. Quatro execuções do núcleo do servidor com quatro inscritos e um tardio confirmaram que `p2Resolution` de `bye`/`repescagem` não seleciona a inclusão: `politicaDaChave` decide entre proposta pendente e integração. Nível **P** só para esse cenário em memória; não abrange a transação, `standby`, navegador, confirmação do redesenho nem outros formatos.

A [passagem pelo push Web/nativo](auditoria-push-multidispositivo.md) iniciou a trilha móvel do inventário: cliente → callable de registro → perfil → trigger de envio → limpeza de token inválido. Os handlers reais em VM com dependências simuladas provaram substituição de token e remoção concorrente do token novo. Nível **P** apenas nesses cenários; iOS/Android instalados, FCM, regras de entrega e outros emissores não foram integrados.

A [passagem por `functions-stripe`](auditoria-assinatura-pro-stripe.md) separou a assinatura Pro das cobranças de torneio. Executar os handlers com HTTP, Stripe e Firestore sintéticos confirmou checkout sem vínculo de UID/preço no handler e extensão duplicada de validade por reenvio da mesma fatura. Nível **P** restrito a essas entradas; conta Stripe, Function implantada, eventos históricos e conciliação financeira não foram consultados.

A [passagem pela exclusão de categoria](auditoria-exclusao-categoria-inscrita.md) percorreu a UI em `js/views/tournaments-categories.js`, três portas servidoras e `functions/category-removal-core.js`. O núcleo real em memória retirou uma inscrição confirmada e criou `__uncategorized__` confirmado; cobrança pendente bloqueou. Nível **P** para o plano, **T** para os handlers; emulador, confirmação da UI, agenda e efeitos posteriores não foram executados nesta passagem.

A [passagem pela mesclagem de categorias](auditoria-mesclagem-categorias-jogos.md) executou o handler legado e o núcleo compartilhado com jogo concluído sintético: a categoria do jogo e da classificação mudou, e desmesclar preservou o jogo na categoria mesclada. Nível **P** para mutação em memória e chegada ao escritor simulado, **T** para persistência e classificação posterior. O restante do gerenciador de categorias não foi coberto por esse cenário.

A [passagem pela identidade da fase do jogo](auditoria-identidade-fase-jogo-sem-indice.md) executou três helpers de `tournaments-utils.js`, `bracket-model.js` e `wo-claim.js` com duas fases sintéticas. Sem índice no jogo, avançar `currentPhaseIndex` mudou a fase e a classificação de W.O., mas não a pontuação. Nível **P** restrito aos helpers; dashboard/store foram ligados por leitura estática, sem navegador, servidor ou censo atual. A E08 histórica terminou com índices corretos em todos os 360 jogos daquele corte.

A [passagem pela pontuação padrão fora da ficha](auditoria-pontuacao-padrao-fora-ficha.md) executou `setDefaultTournamentScoring` com leitura/transação e gravador simulados. Um torneio encerrado com placar e um objeto `sets` inválido alcançaram o gravador. Nível **P** até essa fronteira e **T** para `bracket-ui.js`, persistência e interpretação posterior. O teste de formato por fase passou, mas não cobre essa porta.

A [passagem pelo reparo da chave](auditoria-reparo-chave-escopo-fase-categoria.md) executou `_ensureFutureRounds` do navegador e da Function com controles e cenários de fases e categorias misturadas. O handler real com transação simulada levou jogos extras e ligações cruzadas ao gravador simulado. Nível **P** até essa fronteira; persistência Firestore, navegador e censo atual permanecem fora da prova. O restante de `bracket-logic.js` não foi coberto.

A [passagem pela reconciliação](auditoria-reconciliacao-chave-fechamento.md) mapeou os seis reparos de `reconcileBracket` e executou o handler com seus predicados reais de autoridade, núcleo real e transação simulada. Um participante levou a final sintética decidida ao gravador com `status:'finished'` e um título; a repetição retornou `changed:false` sem estado do torneio. Nível **P** para handler até gravador simulado e **T** para navegador, persistência e avisos reais. Os demais reparos não foram reexecutados nesse cenário.

A [passagem pelo relógio e pela janela operacional](auditoria-relogio-janela-operacional.md) percorreu `js/views/tournaments-utils.js`, a origem de datas em `js/store.js`, o classificador em `js/views/bracket.js`, a ficha e o validador da agenda. Duas execuções das funções reais com a mesma janela diária e datas gerais diferentes retornaram marcos distintos. Nível **P** só para o helper em memória; painel, detalhe, servidor e dados históricos não foram integrados nesta prova.

A [passagem pela cota de classificados e pela identidade da categoria](auditoria-cota-classificados-renomeacao-categoria.md) executou `FORMAT2` com uma renomeação sintética e percorreu a porta específica de definições. O núcleo manteve o corte antigo no rótulo órfão e aplicou o corte geral ao novo rótulo. Nível **P** para o compilador/resolvedor, **T** para a callable; transação, navegador e avanço completo ainda não foram executados.

A [passagem pelo reenvio da configuração no avanço](auditoria-avanco-reenvio-configuracao.md) percorreu os dois despachos da UI e o bloco de `advanceTournamentPhase` que aplica `phaseChoices`. Executar o bloco literal com estado fresco e eco divergente mudou `rounds` da fase atual e posterior. Nível **P** apenas para essa mutação em memória, **T** para os gates adjacentes; não houve prova de corrida transacional nem de chave publicada.

A [passagem pela espera em categorias paralelas](auditoria-espera-categorias-paralelas.md) executou `canonical-enrollment-core.decide` com categoria cheia, categoria livre e pedido combinado. O núcleo deixou ambas em espera no pedido combinado, enquanto a livre sozinha foi confirmada. Nível **P** só para a decisão pura; callable, pagamento, promoção da espera e navegador permanecem abertos.

A [passagem pelo recibo da espera](auditoria-recibo-espera-inscricao.md) seguiu a decisão canônica até a resposta pública da callable e o leitor da inscrição. Executar `_applyEnrollResult` com resposta `waitlisted:true` e torneio ainda sem jogos produziu a promessa de fase sorteada e convocação. Nível **P** para o leitor em memória, **T** para a transformação da callable; integração transacional e navegador permanecem abertos.

A [passagem pelo encerramento após abandono](auditoria-encerramento-apos-abandono.md) ligou a varredura, o retorno inicial de `finishTournament`, o único botão disponível na UI e `reopenTournament`. O fechamento por inatividade grava `finished` com `autoClosed:true`, e a finalização oficial retorna `changed:false` antes de resolver títulos para qualquer `finished`. Nível **T** para essa composição estática; os testes locais cobrem partes separadas, mas a sequência completa ainda não foi executada no emulador. O manifesto TSV é anterior a esta passagem e não representa cobertura linha por linha.

A [passagem pela correção de placar após abandono](auditoria-correcao-placar-apos-abandono.md) executou `result-core.applyResult` com organizador, jogo vencido e `finished + autoClosed:true`. O núcleo aceitou `reopen-result` e produziu `active + autoClosed:true` com datas vencidas. Nível **P** para o núcleo e **T** para o transporte da callable; transação, Rules e UI integrada seguem sem prova. O manifesto TSV não muda por esta referência de fonte já inventariada.

A [passagem pela identidade da classificação congelada](auditoria-identidade-classificacao-congelada.md) cruzou `bracketPhaseGroups`, `capturePhaseGroupStandings`, `advanceTournamentPhase` e seus testes. O capturador real recusou duas linhas com UIDs distintos e mesmo nome; também recusou dois grupos de mesmo rótulo em categorias diferentes numa entrada sintética. Nível **P** apenas para a captura, **T** para a reconexão por nome no avanço. A geração comum de grupos por categoria prefixa seus rótulos, portanto a segunda entrada não prova uma falha do sorteio normal. O manifesto TSV antecede esta passagem.

A [passagem pela janela de categoria renomeada](auditoria-janela-categoria-renomeada.md) executou `ScoreplacePhaseGridPlan.suggestProjected` com o mesmo ID e rótulos Azul/Verde: uma janela específica em 11/12 às 13h virou lista vazia para Verde, e os jobs foram sugeridos em 10/12 às 8h. Nível **P** para a projeção em memória, **T** para a callable `setTournamentCategoryDefinitions`, que não remapeia a agenda no corpo examinado. Não houve transação, sorteio ou escrita em dados reais.

A [passagem por abertura fixa e ordem](auditoria-agenda-abertura-ordem-contraditoria.md) executou o validador e o planejador com A=10h, B=9h e ordem de início A antes de B, depois inverteu só a ordem. A combinação impossível passou na validação e retornou busca inconclusiva; o controle inverso produziu grade. Nível **P** para esses núcleos em memória, **T** para ficha, transação e grade publicada. Os testes atuais passaram sem cobrir a combinação.

A [passagem pela entrega do snapshot ao relógio](auditoria-entrega-snapshot-relogio.md) seguiu `js/watch-bridge.js` aos plugins Swift/Java. Em VM, falha síncrona de `sendState` seguida de estado idêntico produziu uma tentativa e nenhuma entrega; plugin adicionado depois não recebeu o mesmo corpo e não ganhou listener de intenções. Nível **P** para os ramos JS e **T** para os plugins; não houve teste em dispositivo. O manifesto TSV é anterior a esta passagem e não deve ser lido como censo atualizado de contratos nativos.

A [passagem por treino e saúde nos relógios](spec-treino-saude-relogio.md) seguiu amostras Wear OS, envio ao telefone, fila Android e gravação no Health Connect; comparou com a sessão HealthKit do Apple Watch. A ordem estática limpa o resumo no Wear OS antes de saber se há nó conectado ou envio bem sucedido. Nível **T** para as duas trilhas e contraexemplo lógico da ordem; não houve teste em dispositivo ou confirmação da gravação. O manifesto TSV inicial não contabiliza estas novas referências nativas.

A [passagem pela rodada extra em fase posterior](auditoria-rodada-extra-fase-posterior.md) comparou a callable `generateExtraTournamentRound` ao driver de classificatória incremental posterior. O teste do driver passou com 38 asserções. Em cenário Node com duas fases classificatórias, o driver normal criou `phaseRounds[1].rounds[0]`; `_generateNextRound(t)`, usado pela porta extra, acrescentou uma rodada em `t.rounds` e nenhuma em `phaseRounds[1]`. Os dois testes da porta extra passaram, mas não cobrem essa combinação. Nível **P** para a mutação do motor em memória e **T** para a ligação à callable; emulador, UI e escrita transacional não foram executados.

A [passagem pela progressão com cortes](spec-progressao-rodadas-classificatorias.md) executou `FORMAT2.compileToPhases` em quatro configurações sintéticas. Ele gerou uma classificatória, classificatória→eliminatória, eliminatória direta e a formação Rei/Rainha específica; uma propriedade adicional `fmt2.phases` com dois cortes não alterou a fase compilada. Nível **P** para essas saídas do compilador, **T** para consumidores de transição e rodadas. Não houve criação/edição no navegador, Function ou Firestore; a ausência de cortes intermediários foi delimitada à ficha e aos caminhos lidos.

A [passagem pelo torneio sem categorias](auditoria-torneio-sem-categorias-rigor.md) executou o decisor canônico com definições vazias em três rigores: casual confirmou, moderado marcou revisão pendente, oficial lançou erro por falta de definições tipadas. Nível **P** somente no núcleo `canonical-enrollment-core.decide`; criação, UI, callable, sorteio e classificação foram trilhados estaticamente (**T**), sem integração ou dados reais.

A [passagem pela conclusão de rodadas](auditoria-conclusao-precoce-fase-rodadas.md) executou compilador, sorteio e leitor de conclusão do núcleo do servidor com oito UIDs sintéticos. Tanto a disputa geral quanto a de uma categoria planejaram três rodadas, materializaram só a primeira em `t.matches` e retornaram `phaseComplete=true` após resolvê-la. Nível **P** para esse motor em memória e **T** para a ligação à callable de avanço; publicação, cliente e gatilhos automáticos não foram executados. O manifesto TSV antecede esta passagem.

A [passagem pela validade da varredura](auditoria-validade-varredura-classificatoria.md) executou a suíte histórica e observou 517 falhas; o runner imprime apenas 80. Na primeira combinação instrumentada, classificatória completa em memória chamou `advanceTournamentPhase`, mas o harness não dispõe de `FirestoreDB` para obter recibo, e o teste verificou o índice imediatamente. Nível **P** para essa combinação e para a falha da porta no harness; **T** para o restante da suíte. Não interpretar o total como quantidade de defeitos independentes no motor.

A [passagem pelo marcador de categoria](auditoria-marcador-categoria-com-jogo-pendente.md) executou o ramo real de reparo da porta automática com chave oficial instalada, um jogo classificatório decidido e outro pendente. Ele marcou a categoria como materializada; a guarda da callable de resultado usa esse marcador para recusar placares seguintes quando não há plano preparado de versão 1. Nível **P** para o ramo em memória, **T** para a composição com a guarda. Três testes existentes passaram, mas seus cenários não incluem reparo antes do último resultado; não houve transação ou dado real.

A [síntese de estados e transições](spec-estados-transicoes-fases.md) consolida contratos e contraexemplos dessas passagens em invariantes por fase/escopo, comandos e provas exigidas. Nível **C** para o contrato reconstruído; não acrescenta uma prova **G** de integração, uma decisão de interface ou um novo schema aprovado. O manifesto TSV inicial não muda por esta síntese.

O [catálogo de decisões do organizador](catalogo-decisoes-organizador.md) organiza as intenções localizadas em participação, classificatória, eliminatória, operação e reutilização. É síntese de contratos existentes e do `FORMAT2.defaultConfig`/validador, não uma passagem linha por linha de todos os controles nem uma ordem de interface aprovada. Não eleva o nível de prova das capacidades listadas.

A [passagem pela escolha incompatível](auditoria-escolha-incompativel-normalizada.md) executou validador e compilador reais para três parcerias com dois grupos e o controle de Rei/Rainha com um grupo. As três combinações incompatíveis foram aceitas pelo validador e compiladas como `fixa`. Nível **P** para essa diferença em memória, **T** para criação/edição e evento da ficha; não houve transação, navegador nem torneio real.

A [matriz de opções de fase](auditoria-opcoes-fases-normalizadas.md) ampliou a prova dirigida no validador e compilador para quatro pares aceitos e convertidos: ambas as fases desligadas, `super_eight` com eliminatória, dupla eliminação com três linhas e ida e volta com dois grupos. `rotation_groups_8` com eliminatória foi o controle que conservou as duas fases. Nível **P** para essa diferença em memória, **T** para transação, navegador, recibo e modelos. Os testes existentes de intenção e controles de fase passaram, mas não cobrem esses pares.

A [passagem pela reabertura sem `fmt2`](auditoria-reabertura-fases-sem-fmt2.md) exercitou `compileToPhases` → envelope sintético só com topo/fases → `configFromTournament` → nova compilação. Duas linhas e duas vagas viraram uma linha e uma vaga; nome, pontuação própria, prazo e série final também se perderam. O corpo real de `updateTournamentConfiguration`, executado com Firestore simulado, aceitou o patch pré-sorteio com a configuração reduzida e recusou a mesma mudança com um jogo publicado. Nível **P** para núcleo e handler simulado, **T** para DOM, transação, censo histórico e modelos. Três testes relacionados passaram, mas não cobrem o cenário sem injeção dirigida.
