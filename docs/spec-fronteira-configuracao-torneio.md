# Fronteira de configuração de torneio

Leitura estática do código em 07/12/2026. Este documento descreve a cadeia técnica observada; não define a ordem visual das decisões do organizador. A proposta anterior desse fluxo foi rejeitada pelo proprietário e continua fora do contrato.

## Intenção e projeções

`fmt2` guarda a intenção esportiva de torneios novos. `FORMAT2.normalize` prepara essa intenção e `FORMAT2.compileToPhases` deriva `phases[]` e campos estruturais de topo usados pelos motores existentes. O editor lê `_f2GetConfig()` e compila antes de salvar; se o configurador ou compilador faltar, o salvamento aborta. Categorias, datas, inscrições, pontuação e apresentação também têm campos de topo, alguns com espelho na fase. O código atual ainda precisa reconciliar cada par de espelhos; chamar `fmt2` de canônico não prova, sozinho, que todo leitor usa a cópia certa.

## Portas de escrita confirmadas

| Operação | Entrada e verificação | Efeito observado |
| --- | --- | --- |
| Criar (`functions-autodraw/tournament-create.js::createTournament`) | ID `tour_<13 dígitos>_<32 hex>` dentro da janela de validade, autenticação, campos permitidos, `fmt2` validado, agenda e regras de inscrição verificadas. O servidor recompila `fmt2` e rejeita configuração excessiva. | Transação cria raiz dividida em partes canônicas, recibo de idempotência e resumo leve. O torneio começa sem participantes, partidas, rodadas ou grupos e recebe `rulesContractVersion:2`. Retry com mesmo autor e mesmo hash devolve o registro; intenção diferente com o mesmo ID é recusada. |
| Editar (`functions-autodraw/index.js::updateTournamentConfiguration`) | A ficha envia patch pela Function; ela relê o torneio em transação, autoriza organização, confere lista de campos, valida a intenção e espelhos, recompila quando necessário. Após sorteio, a porta estrutural aceita somente caminhos ativos delimitados ou plano de fase futura válido. | Grava o documento fresco e devolve a versão canônica ao cliente. O cache da ficha só incorpora essa resposta. Campos estruturais enviados mas iguais são descartados por comparação de conteúdo; mudança real é recusada ou passa pelo plano permitido. |
| Aplicar formato (`functions-autodraw/index.js::applyTournamentFormat`) | Recebe `fmt2` cru, clona e valida antes de compilar; exige organização, contrato aplicável, torneio não encerrado e ausência de chave sorteada. | Compila topo e fases no servidor e grava o formato. Essa terceira porta precisa conservar as mesmas regras de configuração que a criação e a edição. |
| Salvar template (`js/views/create-tournament.js::_f2TemplateCopy`) | Copia uma lista de campos declarativos do `fmt2` do editor. | Preserva decisões reutilizáveis e zera datas da instância. Não deve copiar participantes, resultados, identidade do torneio ou IDs de partida. Cada campo novo de configuração precisa entrar aqui explicitamente. |

## Provas já existentes

`tests/l7-tournament-config-cf-only.test.js` verifica que a edição passa pela Function e não altera o cache antes da resposta. `tests/edicao-torneio-escreve-no-fresco.test.js` verifica o patch e a leitura fresca. `tests/format-intent-validation.test.js` exercita validação nas portas de formato. `tests/category-rotation-sliders-emulator.test.js` e `tests/universal-phase-grid-emulator.test.js` exercitam criação, edição, espelhos e recusa após sorteio em cenários específicos. Os espelhos JS do compilador e dos domínios devem passar `scripts/check-vendor-fresh.js` e `scripts/build-domain.js --check`.

## Invariantes para cada capacidade nova

1. A decisão aparece ao organizador e tem um campo persistido; o valor default e a ausência histórica têm semântica distinta quando mudam o resultado.
2. O servidor valida a intenção crua antes que o normalizador tolerantemente a substitua. Criação, edição e aplicação de formato precisam concordar na mesma regra.
3. O compilador propaga a escolha para todas as fases e campos de compatibilidade necessários; leitores de classificação, sorteio, agenda, operação, título e TV usam a fonte correta.
4. Template copia a escolha e descarta fatos de uma instância. Reabrir o editor não deve preferir um espelho antigo ao `fmt2` canônico, nem gravar uma política só por ter aberto a tela.
5. Depois de materializar confrontos, mudanças estruturais são recusadas ou limitadas às fases futuras de forma explícita; jogos e placares anteriores não são refeitos.
6. Dois torneios sintéticos com nomes e IDs distintos e a mesma configuração produzem o mesmo comportamento. Documentos históricos são migrados com censo, prévia, backup e prova de equivalência antes de remover um fallback.

A classificação por times expôs uma lacuna concreta de reabertura e leitura entre `fmt2.teamCompetition` e o espelho do topo. Ela está detalhada em [spec-classificacao-times.md](spec-classificacao-times.md); não deve ser tratada como regra específica do evento que revelou o problema.
