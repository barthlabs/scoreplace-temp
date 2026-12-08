# Identidade de categoria nas decisões do torneio

Base: commit `555acdbf4`, 07/12/2026. Auditoria transversal de código e núcleos locais, sem dados de torneios reais. Esta especificação não define a ordem visual da ficha nem altera categorias existentes.

## Intenção do produto

Uma categoria tem identidade estável durante criação, edição, inscrição, agenda, disputa e cobrança. Alterar o texto que a representa não deve, por si só, alterar limite, preço, horário, formação de confrontos ou inscrição. Remover, fundir ou dividir categorias são decisões diferentes de renomear; dependências e fatos já materializados exigem revisão explícita. Uma configuração equivalente deve funcionar em qualquer torneio, sem seleção por nome ou ID do evento.

## Fontes observadas

| Decisão ou fato | Chave no código atual | Efeito verificado ou risco localizado |
| --- | --- | --- |
| Definição e inscrição canônica | `categoryDefinitions[].id`; `registrations[].categoryId` | O ID é a chave de inscrição. `setTournamentCategoryDefinitions` aceita definição cujo mesmo ID tenha novo `label`, quando suas demais guardas permitem. A ficha legada recompõe definições por rótulo em `_categoryDefinitionsForLabels`, de modo que um novo rótulo pode ser tratado como remoção e criação. Os dois escritores de modelo copiam categorias e limites por rótulo, mas não `categoryDefinitions`; o modelo atual não transporta uma identidade estável de categoria. |
| Limite de vagas | `maxParticipantsByCategory[label]` | `canonical-enrollment-core` consulta pelo rótulo da definição. A [auditoria da fronteira](auditoria-inscricao-presenca-sorteio.md) reproduziu que trocar só o rótulo pode deixar de aplicar um limite anterior. A callable de definições recusa renomeação/exclusão que deixe uma chave de limite obsoleta; isso é proteção da porta, não identidade estável da política. |
| Preço da inscrição | `registrationSettings.pricing.centsByCategory[label]` | `registration-payment-core.priceForCategory` recebe ID, resolve a definição e busca o preço pelo rótulo. A callable de definições também recusa renomeação/exclusão com preço preso ao rótulo antigo. [Cobrança](spec-cobranca.md). |
| Agenda | `scheduleWindow` usa `category`, `categories`, `before`, `after` com rótulos; `categorySchedule.slots[].category` também | `category-window-core.validate` compara com `combinedCategories` por texto. A callable `setTournamentCategoryDefinitions` grava novas definições e `combinedCategories`, sem remapear ou validar `scheduleWindow` no corpo examinado. A edição da ficha trata referências órfãs de maneiras diferentes. [Auditoria da agenda](auditoria-agenda-reutilizacao.md). |
| Competição por times | `fmt2.teamCompetition.schedule` usa mapas `pairsPerTeamByCategory`, `gamesPerPairByCategory`, `groupFormationByCategory` por rótulo | O editor, a prévia e o validador de intenção leem esses mapas pelo nome da categoria. `team-competition.js` normaliza as chaves textuais; preservar o ID da definição não move automaticamente uma entrada do mapa. |
| Regras esportivas por categoria | Arrays como `rotationCategoryRules`, `groupCategoryRules`, `qualificationCategoryRules` e regras de formação da eliminatória usam `category` textual | `format-intent-validation-core` e `format2.js` conferem ou consomem esses textos contra a lista de categorias. A existência do ID canônico da inscrição não prova que essas regras se liguem a ele. |

O censo acima cobre as famílias localizadas, não todos os consumidores de categoria no repositório. A mesma palavra `category` pode ser rótulo de exibição, referência de configuração ou projeção histórica; sua função precisa ser conferida antes de migrar.

A [auditoria de exclusão com inscrição ativa](auditoria-exclusao-categoria-inscrita.md) mostra que a porta canônica pode transformar uma inscrição confirmada numa inscrição confirmada `__uncategorized__`, embora o gerenciador só apresente “Excluir categoria” quando o cartão está vazio. Essa preservação de dados não equivale a aprovação da experiência nem a reatribuição esportiva. A operação deve ter nome, prévia e consequências coerentes em todas as portas.

## Contraexemplo e alcance

Em `registration-payment-core.priceForCategory`, uma configuração sintética `{pricing:{mode:'category',centsByCategory:{Azul:5000}}}` com definição `{id:'cat-1',label:'Azul'}` devolveu `5000`. Mantendo `id:'cat-1'` e mudando apenas o rótulo para `Verde`, o núcleo lançou “Categoria sem valor de inscrição configurado.” O resultado prova a dependência do rótulo no cálculo puro; **não** demonstra que uma porta de edição permita gravar o estado inconsistente, nem que cobrança real tenha falhado. A callable de definições contém uma guarda que exige retirar antes preço e limite associados ao rótulo antigo.

O contraexemplo da agenda está documentado separadamente: alterar `combinedCategories` de `Azul` para `Verde` sem reatribuir `categoryDistribution` torna a janela inválida. A callable de definições não executa esse validador no corpo examinado, então a revisão de referências da agenda precisa ser especificada para **cada porta de edição**, não só para a ficha geral.

A [prova dirigida da janela específica](auditoria-janela-categoria-renomeada.md) mostra um efeito distinto da distribuição inválida: com ID estável e a referência `categoryWindows` ainda em `Azul`, o planejador sugere `Verde` na janela geral, deslocando os primeiros jobs de 11/12 às 13h para 10/12 às 8h sem erro. Essa prova executou o planejador, não a transação da callable de definições.

A [auditoria da cota de classificados](auditoria-cota-classificados-renomeacao-categoria.md) executou o compilador e o resolvedor da transição: com corte `Azul:1` e corte geral 2, renomear o rótulo para `Verde` sem remapear a regra faz a leitura de `Verde` usar 2. A validação geral detecta o órfão, mas a porta específica de definições não chama esse validador no corpo examinado. A prova não incluiu transação nem chave publicada.

A [auditoria da formação anterior à eliminatória](auditoria-formacao-apos-renomear-categoria.md) reproduziu a mesma fronteira em outra política: com `formationCategoryRules` de sete rodadas para `Azul`, o compilador preservou a linha antiga após receber `Verde` e o resolvedor passou a cinco rodadas. A validação completa recusou o rótulo órfão; a callable específica de definições não revalida a política no corpo lido. Não houve transação nem prova de incidência real.

A [auditoria da mesclagem com jogo concluído](auditoria-mesclagem-categorias-jogos.md) mostra outra semântica de mudança: a porta legada aceita o envelope sintético após sorteio e o núcleo troca a categoria do jogo e da classificação já preenchidos. A desmesclagem devolve o elenco às categorias originais, mas mantém o jogo na categoria mesclada. O efeito foi provado em memória até a fronteira do escritor; falta confirmar persistência e leituras no torneio dividido.

## Contrato alvo e provas

1. Cada política por categoria deve declarar se aponta para a identidade estável, para um rótulo de apresentação ou para uma cópia histórica. Novas decisões devem usar ID estável, e a ficha deve mostrar o rótulo atual ao organizador.
2. Renomear preserva a identidade e as políticas ligadas a ela; remoção, divisão e fusão pedem reatribuição ou encerramento explícito das referências. O servidor valida as dependências de inscrição, preço, limite, agenda, equipes e avanço na mesma operação lógica, antes de gravar. Política já materializada em jogos ou cobrada exige versionamento e proteção própria.
3. Compatibilidade com documentos que guardam rótulos requer migração verificável: mapa inequívoco rótulo antigo → ID, identificação de órfãos e colisões, prévia, recibo e bloqueio quando não houver correspondência segura. Não deduzir ID por similaridade textual nem reinterpretar preço ou resultado retroativamente.
4. Um modelo reutilizável transporta escolhas por identidade interna ao modelo e associa essas referências às categorias da nova ficha de forma revisável. Hoje ambos os escritores omitem `categoryDefinitions`, por isso essa identidade ainda é contrato alvo, não comportamento entregue. Não transportar IDs do torneio de origem como se fossem IDs globais; os exemplos de torneio são casos de prova, não tipos do produto.
5. Prova futura por cada porta: criar categoria → configurar limite, preço, agenda e regra esportiva → inscrever e cotar → renomear mantendo ID → verificar que decisões e fatos permanecem coerentes; depois remover e dividir com dependências, incluindo cliente antigo e modelo salvo. Executar com dois IDs sintéticos de torneio e distinguir teste puro, transação e Rules.
