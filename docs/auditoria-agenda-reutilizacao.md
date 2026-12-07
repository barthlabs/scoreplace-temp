# Auditoria da agenda entre edição e reutilização

Base: código local de 07/12/2026, sem leitura ou escrita de torneios reais. Esta passagem examina o contrato da agenda, a edição e a projeção para modelos. Não define a ordem das telas do organizador.

## Decisão, instância e plano

| Dado | Semântica observada | Tratamento exigido para um modelo reutilizável |
| --- | --- | --- |
| `mode` | Escolha entre horários definidos pelo organizador e combinação pelos participantes. | Preservar como intenção, sujeita à compatibilidade com o formato escolhido. |
| `categoryDistribution` | Preferência `compact` ou `spread` por rótulo de categoria. | Pode ser intenção reutilizável, mas exige associação explícita à categoria da nova ficha. |
| `categoryTimingGroups` e `categoryTimingOrders` | Relações entre categorias, vinculadas a um dia concreto e a seus rótulos. | Preservar a intenção relacional somente se as categorias e o dia de destino forem escolhidos e validados novamente. |
| `days`, `categoryWindows`, `categoryCourts`, `categoryOpenings` | Datas, horas e números de quadras concretos; as três últimas estruturas também apontam para rótulos. | Recolher novas datas, horários e quadras; apresentar as restrições para revisão. Copiar os números ou datas da origem pode tornar a proposta inválida. |
| `interleavedPlan`, `phaseCallOrder` | Grade materializada e ordem calculada/validada contra a configuração efetiva. | Recalcular para o novo evento. Nunca transportar como fato da origem. |

Os escritores `_saveCurrentFormAsTemplate` e `_saveAsTemplate` não incluem `scheduleWindow`; `_prefillFromTemplate` também não o restaura. Portanto, **nenhuma** dessas intenções de agenda percorre hoje o ciclo origem → modelo → nova ficha. A tabela acima é classificação de produto proposta a partir do significado dos campos, não capacidade já entregue.

## Acoplamento das categorias

O [contrato transversal de identidade de categoria](contrato-identidade-categoria-configuracao.md) registra a mesma fronteira em vagas, preço e regras esportivas. Uma associação por categoria na agenda deve ser compatível com essas decisões; reatribuir só a janela deixa outras políticas para trás.

`category-window-core.validate` compara `category`/`categories`/`before`/`after` com `combinedCategories`, que contém rótulos. A inscrição canônica, por sua vez, usa `categoryDefinitions[].id` como chave estável. No formulário, `_readEstimatedGameHours` detecta rótulos antigos ausentes: recompõe distribuição e janelas apenas com rótulos atuais; quadras e reservas de abertura obsoletas geram erro de revisão, assim como relações de tempo obsoletas. No servidor, `updateTournamentConfiguration` mescla a agenda existente com o patch e a valida contra os rótulos finais. Não foi localizado nesse caminho um remapeamento por ID de categoria para todas as estruturas da agenda.

Contraexemplo executado no validador, com um evento sintético de um dia: `categoryDistribution:[{category:'Azul',mode:'compact'}]` é aceita quando `combinedCategories:['Azul']`; trocar apenas a categoria para `['Verde']` produz `invalid-argument` (“Distribuição por categoria inválida.”); trocar também a referência da distribuição para `Verde` é aceita. A prova cobre o validador puro, não uma transação nem a interface completa. A inferência de produto é que renomear categoria e reaplicar uma intenção de agenda exigem associação explícita, preservação ou descarte deliberado e validação; não é seguro equiparar rótulos por semelhança.

## Contrato alvo verificável

1. A ficha de criação/edição deve mostrar a agenda como escolhas revisáveis e distinguir preferências de datas, quadras e plano calculado. O modelo transporta só intenções que possam ser ligadas às categorias do destino, sem decidir silenciosamente a associação por texto.
2. Uma mudança de categoria na mesma ficha deve informar quais restrições ficaram órfãs antes de salvar; o organizador decide reatribuir ou remover. A identidade estável da categoria deve ser considerada na futura evolução do contrato da agenda, sem reinterpretar documentos históricos por aproximação de nomes.
3. Após escolher datas, categorias e quadras de destino, a criação passa pela validação de `category-window-core` e pela proposta/capacidade de `phase-grid-plan`. Só uma grade validada pode ser publicada; uma busca inconclusiva não prova inviabilidade matemática.
4. Prova futura: origem sintética com distribuição, janelas, quadras, abertura e relações → salvar modelo pela ficha e pela lista → abrir em nova ficha com datas/categorias diferentes → revisar referências → criar → comparar comportamento. Exercitar também renomeação da categoria na edição, categoria removida e quadras insuficientes. Nenhum nome ou ID de torneio escolhe a regra.

Essa especificação não muda torneios existentes, não aplica modelo e não publica uma agenda.
