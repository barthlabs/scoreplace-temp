# Fronteira de configuração de torneio

Leitura estática inicial do código em 07/12/2026; contrato de hidratação atualizado em 08/12/2026 após o release `1c34506c4`. Este documento separa a cadeia técnica observada do contrato corrigido pelo proprietário: **uma tela de criação/edição, com duas operações de persistência**. A proposta anterior da ordem visual das decisões foi rejeitada e continua fora do contrato.

## Contrato de produto corrigido

Se o torneio ainda não existe, o organizador o cria; se já existe, edita sua configuração na mesma tela. O formato é parte dessa configuração. As escolhas persistidas determinam quais caminhos dos motores são executados; não existe uma ação de produto separada chamada “aplicar formato”. `#novo-torneio` e `#novo-torneio/<id>` compartilham o formulário. O link antigo `#formato/<id>` é redirecionado à edição; a callable `applyTournamentFormat` continua exportada só para não excluir o endpoint durante a transição, mas recusa sem escrever. Clientes em cache que ainda exibirem o botão antigo precisarão atualizar o aplicativo.

**Ao editar, a configuração persistida precisa ser carregada antes de tornar a ficha editável.** O formulário representa a configuração completa devolvida pela leitura canônica do torneio, e não o resumo do cartão, um objeto parcial no cache, placeholders visíveis ou valores padrão do formulário. Enquanto a leitura está pendente, a ficha permanece em carregamento; falha ou falta de autorização não pode abrir um formulário com defaults que pareçam salvos. Abrir, atualizar e descartar não grava dados. Campos ainda não decididos sobre uma edição permanecem rascunho até o organizador salvar.

O editor recebe a mesma fotografia carregada que autorizou a rota; o montador `fmt2` e os demais campos de configuração usam essa fotografia. Uma nova entrada na edição exige nova leitura. Uma resposta que chega depois de sair da rota não pode reabrir a ficha nem substituir a tentativa mais recente. Ver a [auditoria de hidratação da configuração persistida](auditoria-hidratacao-editor-configuracao-persistida.md).

### Edição incompleta como rascunho

Ao editar um torneio existente sem jogos publicados, `Salvar` deve aceitar escolhas ainda incompatíveis com o sorteio e guardar a intenção em `editorDraftV1`. Isso não altera a configuração esportiva ativa nem executa sorteio. A ficha reabre a cópia da configuração canônica coberta pelos campos do rascunho; o resumo e os inscritos continuam refletindo o torneio ativo. A interface identifica a pendência e os controles para resolvê-la, especialmente quando “Cruzar grupos” foi escolhido sem classificatória em duplas com rodízio e classificação por grupo. A escolha entre completar esses requisitos e mudar o tipo de sorteio pertence ao organizador.

A callable de rascunho aceita apenas campos declarativos, exclui participantes, mídia, resultados, credenciais e ACL, limita o tamanho e usa revisão CAS. Salvar uma configuração válida promove a intenção via `updateTournamentConfiguration` e remove o rascunho na mesma transação. Enquanto ele existir, sorteio manual, automático e ensaio recusam a operação. Escritores integrais do documento devem preservar `editorDraftV1` do snapshot fresco; clientes não podem alterá-lo diretamente pelas Rules. Pendências de agenda ou de compilação do formato também podem ser guardadas e apresentadas como rascunho.

## Intenção e projeções

O [catálogo de decisões](catalogo-decisoes-organizador.md) lista condições de
aplicabilidade e fontes das escolhas esportivas, operacionais e de reutilização.
É inventário de domínio, não proposta de fluxo visual. Cada linha só pode ser
chamada de configurável depois de atravessar esta fronteira de criação/edição
e os consumidores pertinentes.

`fmt2` guarda a intenção esportiva de torneios novos. `FORMAT2.normalize` prepara essa intenção e `FORMAT2.compileToPhases` deriva `phases[]` e campos estruturais de topo usados pelos motores existentes. O editor lê `_f2GetConfig()` e compila antes de promover a configuração ativa. Se o configurador não carregou, a gravação aborta; se a intenção editada ainda não compila, uma edição existente pode guardar apenas o rascunho. Categorias, datas, inscrições, pontuação e apresentação também têm campos de topo, alguns com espelho na fase. O código atual ainda precisa reconciliar cada par de espelhos; chamar `fmt2` de canônico não prova, sozinho, que todo leitor usa a cópia certa.

A [auditoria do botão Salvar](auditoria-salvamento-ficha-unica.md) encontra uma segunda fronteira: em edição, qualquer alteração visual ou da TV toma um ramo que salva somente personalização e retorna antes de montar a configuração da ficha. Uma escolha simultânea de esporte ou fase nem chega ao servidor para ser aceita ou recusada. A proteção de jogos publicados que motivou o ramo é necessária, mas a ficha única precisa declarar e confirmar todas as mudanças pedidas no clique.

A [auditoria do comando de avanço](auditoria-avanco-reenvio-configuracao.md) identifica uma terceira porta de mutação: `advanceTournamentPhase` recebe de volta `rounds` de todas as fases da cópia do cliente e os aplica ao torneio fresco antes de materializar. Avanço operacional não deve servir de edição implícita da configuração; valores novos precisam de decisão e pré-condição explícitas.

A [auditoria de escolha incompatível](auditoria-escolha-incompativel-normalizada.md)
mostra uma divergência anterior à escrita: `grupos=2` com Rei/Rainha,
sorteio por rodada ou Super 8 passa pelo validador de intenção, mas o
compilador troca `parceria` por `fixa`. A ficha também normaliza após mudar
grupos. Incompatibilidade precisa ser explicada e decidida, não descoberta
somente na configuração salva.

A [matriz de opções de fase](auditoria-opcoes-fases-normalizadas.md) mostra a
mesma falha de fronteira em quatro outras combinações aceitas pelo validador:
nenhuma fase, Super 8 literal com eliminatória, dupla eliminação com três linhas
e ida e volta em dois grupos. O compilador altera uma das decisões em cada caso.
Uma variante de rodízio de oito pessoas conserva a eliminatória; a relação
exata entre ela e o requisito de produto “Super 8 seguido de eliminatória”
ainda precisa ser decidida.

A [auditoria da reabertura sem `fmt2`](auditoria-reabertura-fases-sem-fmt2.md)
mostra outro ponto de perda: a ponte que reconstrói a intenção a partir das
fases reduz uma eliminatória sintética de duas linhas e duas vagas a uma linha
e uma vaga; também perde nome, pontuação própria, prazo e série final. Essa
prova também alcançou o handler de edição com Firestore simulado: antes do
sorteio, um patch de nome mais a configuração reconstruída foi aceito e
substituiu as fases; com jogo publicado, a mudança estrutural foi recusada.
Não demonstra que tal envelope exista em dados reais nem substitui prova
transacional ou no navegador.

## Portas de escrita observadas no código atual

| Operação | Entrada e verificação | Efeito observado |
| --- | --- | --- |
| Criar (`functions-autodraw/tournament-create.js::createTournament`) | ID `tour_<13 dígitos>_<32 hex>` dentro da janela de validade, autenticação, campos permitidos, `fmt2` validado, agenda e regras de inscrição verificadas. O servidor recompila `fmt2` e rejeita configuração excessiva. | Transação cria raiz dividida em partes canônicas, recibo de idempotência e resumo leve. O torneio começa sem participantes, partidas, rodadas ou grupos e recebe `rulesContractVersion:2`. Retry com mesmo autor e mesmo hash devolve o registro; intenção diferente com o mesmo ID é recusada. |
| Editar (`functions-autodraw/index.js::updateTournamentConfiguration`) | A ficha envia patch pela Function; ela relê o torneio em transação, autoriza organização, confere lista de campos, valida a intenção e espelhos, recompila quando necessário. Após sorteio, a porta estrutural aceita somente caminhos ativos delimitados ou plano de fase futura válido. | Grava o documento fresco e devolve a versão canônica ao cliente. O cache da ficha só incorpora essa resposta. Campos estruturais enviados mas iguais são descartados por comparação de conteúdo; mudança real é recusada ou passa pelo plano permitido. |
| Endpoint antigo (`functions-autodraw/index.js::applyTournamentFormat`) | Ainda exportado para não acionar remoção implícita da Function. | Recusa com `failed-precondition` sem abrir transação nem gravar. Sua retirada física exige inventário de clientes e corte específico. |
| Salvar modelo pela ficha (`js/views/create-tournament.js::_saveCurrentFormAsTemplate`) | Lê a ficha atual, exige `fmt2` disponível e chama `_f2TemplateCopy`. | Monta um objeto de modelo com várias decisões de topo e a intenção esportiva sem datas de instância. O campo novo deve ser conferido tanto nessa lista quanto na cópia de `fmt2`. A agenda `scheduleWindow` não é copiada. |
| Salvar modelo pela lista (`js/views/tournaments-organizer.js::_saveAsTemplate`) | É acionado pelo botão em `js/views/tournaments.js`; lê o torneio no cache e chama `_f2TemplateCopy(t.fmt2)` se disponível. | Usa uma projeção reduzida dos campos da ficha. Em torneio legado sem `fmt2`, remove o campo do modelo; não reconstrói a intenção esportiva. A lista inclui categorias de idade/personalizadas, mas omite visibilidade, `tvLayout`, `tvScreens` e `resultEntry`. O envio do regulamento é permissão fixa e não pertence ao modelo. [Censo histórico de campos](auditoria-modelos-projecao-configuracao.md). |
| Clonar, função exportada (`js/views/tournaments-organizer.js::_cloneTournament`) | Monta `newT` com uma terceira lista explícita e chama `AppStore.addTournament`, que encaminha a criação nova. A busca de chamadas no código de produto não encontrou botão ou outro invocador; `js/main.js` ainda anuncia “Clonar” na ajuda. | Se invocada, cria diretamente sem revisão na ficha e sem `fmt2`. O servidor aceita criação sem `fmt2` quando há `format`, portanto esse caminho pode criar um torneio no contrato legado. Não é prova de reutilização nem deve ser divulgado como capacidade operacional verificada. |

## Provas já existentes

`tests/l7-tournament-config-cf-only.test.js` verifica que a edição passa pela Function e não altera o cache antes da resposta. `tests/edicao-torneio-escreve-no-fresco.test.js` verifica o patch e a leitura fresca. `tests/format-intent-validation.test.js` exercita validação nas portas de formato. `tests/category-rotation-sliders-emulator.test.js` e `tests/universal-phase-grid-emulator.test.js` exercitam criação, edição, espelhos e recusa após sorteio em cenários específicos. Os espelhos JS do compilador e dos domínios devem passar `scripts/check-vendor-fresh.js` e `scripts/build-domain.js --check`.

`tests/editor-capacity-save-browser.test.js` percorre a montagem real do editor no Chromium com documentos sintéticos e um leitor servidor simulado: verifica que local, quadras e limites por categoria da resposta carregada são exibidos, que a configuração é salva uma vez e que resposta tardia não navega de volta. Isso prova integração da tela com o contrato do loader sob esse harness, não leitura ou gravação no Firestore real. A [auditoria de hidratação](auditoria-hidratacao-editor-configuracao-persistida.md) mantém essa fronteira explícita.

## Invariantes para cada capacidade nova

A [matriz de mutabilidade por fato produzido](contrato-mutabilidade-configuracao-torneio.md) detalha as exceções de calendário, rodadas e fase futura. Pertencer à lista de campos da ficha não basta para garantir edição em qualquer etapa.


1. A decisão aparece ao organizador e tem um campo persistido; o valor default e a ausência histórica têm semântica distinta quando mudam o resultado.
2. O servidor valida a intenção crua antes que o normalizador tolerantemente a substitua. Criação e edição precisam concordar na mesma regra; a porta separada de aplicação deve ser aposentada.
3. O compilador propaga a escolha para todas as fases e campos de compatibilidade necessários; leitores de classificação, sorteio, agenda, operação, título e TV usam a fonte correta.
4. Os dois caminhos de salvar modelo precisam preservar a escolha declarativa e descartar fatos de uma instância. Reabrir o editor não deve preferir um espelho antigo ao `fmt2` canônico, nem gravar uma política só por ter aberto a tela. Se a ação de clonar voltar à interface, ela deve entrar na criação/edição para revisão e seguir o mesmo contrato, após decisão de produto; a função exportada atual não atende esse critério.
5. Depois de materializar confrontos, mudanças estruturais são recusadas ou limitadas às fases futuras de forma explícita; jogos e placares anteriores não são refeitos.
6. Dois torneios sintéticos com nomes e IDs distintos e a mesma configuração produzem o mesmo comportamento. Documentos históricos são migrados com censo, prévia, backup e prova de equivalência antes de remover um fallback.

A classificação por times expôs uma lacuna concreta de reabertura e leitura entre `fmt2.teamCompetition` e o espelho do topo. Ela está detalhada em [spec-classificacao-times.md](spec-classificacao-times.md); não deve ser tratada como regra específica do evento que revelou o problema.
