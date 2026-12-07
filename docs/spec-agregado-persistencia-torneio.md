# Agregado e persistência do torneio

Base: commit `f40b5c4e8`, 07/12/2026. O torneio lógico é uma composição de documento principal, partes físicas e projeções. Esta spec reconcilia o desenho histórico de [arquitetura de dados](ARQUITETURA-DE-DADOS.md) com o código atual. Não decide a ordem da ficha nem transforma a estrutura física em configuração do organizador.

## Fontes e traduções observadas

| Fato | Fonte atual e leitura | Escrita e limite |
| --- | --- | --- |
| Regras e estado da ficha | `tournaments/{id}` guarda `fmt2`, categorias, agenda, estados, partes estruturais sem jogos embutidos e campos derivados. | `createTournament`/`updateTournamentConfiguration` validam decisões; edição posterior ao sorteio tem contenção própria. A raiz ainda não é uma configuração de tamanho constante. |
| Jogos | `tournaments/{id}/matches` é a parte canônica. Cada registro traz `_loc` para reconstruir a posição em `rounds`, `matches` ou `phaseRounds`. | `functions-autodraw/write-plan.js` calcula o delta físico e substitui a raiz na mesma transação. `results` não é fonte de jogos nesse planejador. |
| Elenco materializado | `tournaments/{id}/inscritos` representa `participants` no torneio dividido. Após migração canônica de inscrição, `registrations` com recibo é a fonte para sorteio e a lista materializada é projeção. | `functions/split-parts.js::hidratar` lê a parte antes de decidir e `::gravar` escreve o delta; o sorteio canônico ainda confere o número de `registrations` antes de projetar. Ver [inscrição e sorteio](auditoria-inscricao-presenca-sorteio.md). |
| Histórico de adversários | `opponentHistory` é terceira parte sempre externa. | A história não se reconstrói apenas dos jogos atuais; removê-la alteraria pareamentos futuros. |
| Grupos físicos históricos | Alguns documentos indicam `grupos` por contadores ou marcador legado; `montarDoBanco` os recupera e rejeita contagem/localização incoerente. | Novos torneios não precisam de quarta parte canônica. Escritor de grupo físico deve preservar sua posição e snapshot. |
| Cartões e descoberta | `tournaments_summary/{id}` é projeção derivada por gatilhos da raiz, jogos, inscritos, inscrições e grupos legados. Cliente consulta o índice e, quando `requiresFullRead`, hidrata o torneio canônico. | Reconciliador relê fontes e compara versões antes de publicar; limite de 600 documentos marca fallback para leitura completa. O resumo não é autoridade para editar ou concluir jogo. |

`js/views/tournament-split-core.js::partesDe` devolve sempre `matches`, `participants` e `opponentHistory`. `_semPesados` permanece por compatibilidade com app nativo antigo; a decisão de onde gravar não vem desse campo. `dividir` e `remontar` são o tradutor comum às cópias vendoradas. Para mudanças do motor, `_leTorneio` lê partes dentro da transação e `_gravaTorneio` usa `write-plan` com instante estável, delta, raiz e extras; o executor recusa coleção estranha e mais de 400 operações. Em `functions/index.js`, `split-parts` é uma segunda porta de integração que usa o mesmo tradutor físico. Uma escrita só de subcoleção também toca `updatedAt` da raiz para acordar o leitor do documento.

## Contrato alvo verificável

1. **Um agregado lógico.** Para uma operação esportiva, leitura de raiz e partes necessárias produz uma fotografia completa ou falha. Raiz vazia em `participants`/`matches` não é prova de elenco/jogo vazio. Contadores físicos e posições devem concordar com registros.
2. **Fonte por fato.** Inscrição com recibo, jogo físico, histórico de adversários e resumo têm autoridades distintas. Derivado é reconstruído; uma projeção não pode conceder resultado, membro ou cargo em desacordo com a fonte.
3. **Transação reproduzível.** O comando usa fotografia fresca, um instante estável e um plano único para limite e escrita. Rascunho, resultado, avanço e derivados diretamente dependentes são gravados juntos ou a operação falha sem meia fase.
4. **Evolução de schema.** Parte nova só entra depois de mapear todos os escritores e leitores, chave durável, round trip `remontar(dividir(t))`, migração e comportamento de clientes instalados. Marcador de compatibilidade não deve reabrir a decisão física.
5. **Leitura proporcional.** Lista usa resumo leve; abertura carrega somente o necessário quando o contrato da tela permitir. Falha de leitura não vira estado esportivo vazio. `requiresFullRead` é fallback explícito e observável.
6. **Limite de escala mensurado.** Além de contagem de operações, medir bytes da raiz e custo por consulta/atualização. Campos ainda crescentes na raiz precisam de destino e migração próprios antes de prometer tamanho constante.

## Distância entre o desenho histórico e o código atual

- O documento `ARQUITETURA-DE-DADOS.md` de 25/08/2026 propôs raiz de tamanho estável e mover também `history`/`standings`. No código atual, `PARTES_CANONICAS` contém apenas três partes. Um objeto sintético passado por `dividir(t, partesParaGravar(t))` colocou jogos, inscritos e histórico de adversários fora, mas manteve `history` e `standings` na raiz. Isso **não prova** que a raiz já passou do limite; prova que a propriedade “tamanho constante independentemente do evento” ainda não decorre da divisão atual. `standings` guarda classificação congelada e exige migração mais cuidadosa; `history` tem ordem/identidade histórica própria.
- O comentário do tradutor cita teste com 39 torneios reais em uma medição antiga. Nesta execução, `tests/traducao-do-torneio-nao-perde-nada.test.js` passou com 28 fixtures mais uma fixture CONFRA e avisou que o dump de produção não estava disponível. O resultado atual não revalida a população de 2026.
- A projeção `tournaments_summary` é posterior à transação de jogo. O reconciliador tenta rejeitar evento obsoleto e usa `requiresFullRead` quando estoura orçamento. O código captura falha considerada não transitória e retorna `action:'failed'`; portanto, sem inspeção de logs/monitoramento e prova de reparo periódico, não se pode prometer que todo resumo eventualmente converge após qualquer falha. O torneio canônico continua sendo a fonte.
- A unidade de trabalho é o agregado, mas os dois codebases de Functions ainda têm portas de persistência distintas (`write-plan` e `split-parts`). A reutilização do tradutor reduz deriva; não prova paridade de todas as guardas, contadores e recibos. O inventário de todos os escritores ainda falta.

## Evidência desta passagem

Lidos `js/views/tournament-split-core.js`, `functions/split-parts.js`, `functions-autodraw/index.js::_leTorneio` e `::_gravaTorneio`, `functions-autodraw/write-plan.js`, `tournament-summary-reconcile.js`, gatilhos de resumo e leituras de `js/firebase-db.js`. Passaram os testes locais de tradução (16), marcador de partes, resumo (27), meus torneios pelo resumo (6), remontagem e falha de partes (22 e 47), plano de visibilidade, grupos físicos e jogos embutidos. São provas de núcleo/cliente simulado; não houve emulador ou consulta de produção. O contraexemplo de `history`/`standings` usou um torneio sintético em memória.
