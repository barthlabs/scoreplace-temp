# Estados e transições de fases do torneio

Reconstrução de domínio em 07/12/2026. Esta spec combina a intenção aprovada pelo proprietário — torneios compostos por decisões configuráveis, independentes do nome/ID do evento — com as portas e fatos atualmente observados. **Não define a ordem dos controles na ficha** nem declara que o código já cumpre todos os invariantes. O fluxo visual rejeitado anteriormente não é fonte desta spec.

## Unidade do estado

A unidade esportiva é **fase × escopo de disputa**. O escopo pode ser o torneio inteiro, um grupo ou uma categoria, conforme as decisões de classificação e avanço. `currentPhaseIndex` é um indicador operacional global; não representa sozinho o progresso de cada categoria quando há agenda intercalada.

| Fato distinto | O que significa | Representação observada e limite |
| --- | --- | --- |
| Plano da fase | Quantidade de rodadas, formação, grupos, confrontos, pontuação, corte e destino escolhidos | `fmt2` e `phases[]`; `rounds` e políticas podem ser reenviados pelo cliente no avanço. Um campo salvo não prova que todos os jogos existem. |
| Rodada/jogo materializado | Confronto físico criado para aquela fase | `t.matches`, `t.rounds` ou `t.phaseRounds[i]`; `phaseGames` lê os três caminhos, mas a contagem de rodadas planejadas em `phaseComplete` não é uniforme. |
| Resultado decidido | Vencedor oficial de cada jogo exigido pela fase | `phaseGames`/`pendingMatches` leem jogos existentes; essa leitura não prova, sozinha, que todas as rodadas planejadas foram produzidas. |
| Classificação consolidada | Colocações da origem calculadas e fixadas para a transição | `capturePhaseGroupStandings`, `phaseGroupStandings`, `classifCongelada` e decisões de desempate; cobertura e identidade variam por porta. |
| Chave prevista | Destinos e IDs de confrontos planejados antes de todos os resultados | `phaseBracketPlanV1` e política de chave oficial; previsão não é resultado nem vaga esportiva fixada. |
| Chave instalada/ativada | Jogos da fase seguinte disponíveis para operação | `t.matches`, `_phaseMaterialized` e/ou `phaseCategoryMaterialized`; o mesmo marcador de categoria é escrito pela materialização após resultado, pela ativação por chamada e pelo reparo de chave já instalada. Não inferir conclusão da origem apenas desse marcador. |
| Início/posição global | Marco da fase seguinte e índice apresentado ao torneio | `phaseStartedAt` e `currentPhaseIndex`; podem mudar após todas as categorias, enquanto uma categoria já tem jogos da fase seguinte. |

A [auditoria da ativação por chamada](auditoria-ativacao-precoce-bloqueia-placar.md) executou um cenário com duas categorias: o último jogo classificatório foi chamado, as chaves foram ativadas e o índice global avançou sem nenhum resultado da origem; a guarda de placar do contrato novo então recusou o jogo anterior. Isso reforça que **chamada operacional** não é **conclusão esportiva**. O resultado ainda requer teste da porta transacional completa.

A [auditoria da fase incompleta sem pendências](auditoria-fase-incompleta-sem-jogos-pendentes.md) executou uma liga posterior de duas rodadas com só a primeira resolvida: `phaseComplete=false`, `pendingMatches=[]`, decisor servidor `phase-incomplete`, mas o cliente mandou “Conclua todos os jogos”. O motivo de bloqueio e a próxima ação precisam distinguir geração de rodada de lançamento de resultado.

Esses são **fatos conceituais**, não proposta de novos campos ou migração. Os nomes de armazenamento acima descrevem a implementação atual; qualquer alteração física exige compatibilidade, censo e prova próprios.

## Invariantes verificáveis

1. **Plano antes de conclusão.** Uma fase de `N` rodadas não está concluída se alguma rodada obrigatória ainda não foi materializada, mesmo quando todos os jogos existentes têm vencedor. Contar jogos/rodadas no armazenamento efetivo e respeitar BYE/folga, grupos sorteados de uma vez e rodadas incrementais.
2. **Mesmo fato para todas as portas.** Avanço manual, resultado que libera categoria, ativação de chave preparada, desempate, título e encerramento devem conhecer a mesma origem de colocação e o mesmo estado de vagas. Cada porta pode ter um *gatilho operacional* diferente, mas não pode atribuir duas classificações incompatíveis à mesma disputa.
3. **Previsão não é classificação.** Chave planejada e horário reservado podem existir antes do último placar quando o formato permitir. Publicar ou chamar um jogo dessa chave exige política explícita sobre vagas ainda variáveis e sobre a revisão após mudança de resultado. Um marcador de instalação não pode, por si, atestar que a classificatória acabou.
4. **Correção governada pelo estado esportivo.** Antes de recusar placar tardio ou correção, o servidor deve distinguir jogo pendente, vaga fixada, chave apenas prevista e chave já usada. Se uma mudança afetaria confronto publicado, responder com operação de revisão identificável, sem reescrever silenciosamente jogo/dupla/agenda.
5. **Identidade, atomicidade e repetição.** Classificados atravessam fases por UID/ID manual, inclusive homônimos. Leitura fresca, validação, materialização, snapshot e recibo pertencem à mesma decisão transacional quando o efeito é imediato. Repetir o mesmo comando não duplica jogos nem altera semente, ordem ou marco temporal.
6. **Categorias não são modos fechados.** As mesmas escolhas produzem o mesmo comportamento com nomes e IDs de torneio distintos. Uma disputa geral sem categorias não cria uma categoria fictícia; uma categoria que termina em ranking não precisa de chave eliminatória. O índice global é consequência do estado de todos os escopos relevantes, não autorização para ignorar uma categoria ainda em jogo.
7. **Fase do jogo é imutável.** O vínculo de cada confronto à fase deve ser fixado quando ele nasce e usado por pontuação, rótulos, W.O. e resultado. Avançar `currentPhaseIndex` não reclassifica jogos anteriores. Para jogo sem vínculo demonstrável, a [auditoria do fallback](auditoria-identidade-fase-jogo-sem-indice.md) exige tratamento explícito da ambiguidade, sem inferência pelo índice global.
8. **Reparo respeita o escopo da chave.** Completar uma rodada eliminatória usa somente os jogos da mesma fase e categoria, ou da disputa geral configurada. O [reparador atual](auditoria-reparo-chave-escopo-fase-categoria.md) mistura jogos de fases e categorias em cenários sintéticos e pode ligar a classificatória à eliminatória.

## Comandos e provas exigidas

| Comando/gatilho | Condição necessária | Efeito e recibo que devem ser observáveis | Estado da prova atual |
| --- | --- | --- | --- |
| Criar/editar configuração | Validar escolhas condicionais, agenda e efeitos em fatos já publicados | Uma intenção persistida por decisão; reabertura e template reproduzem a configuração | Ficha e compilador parciais; ver [fronteira da configuração](spec-fronteira-configuracao-torneio.md). |
| Gerar próxima rodada | Fase corrente aceita nova rodada; população, grupos e regras de repetição válidos | Rodada identificada, confrontos, folgas e histórico no escopo da fase | Há caminhos de armazenamento distintos e [rodada extra posterior](auditoria-rodada-extra-fase-posterior.md) divergente. |
| Registrar/corrigir resultado | Ator autorizado, jogo e fase identificados, placar válido; verificar descendentes publicados | Jogo oficial e derivados síncronos consistentes, recibo para replay | [Resultado oficial](spec-resultado-oficial.md) e [derivados](contrato-derivados-resultado-oficial.md) têm lacunas; [marcador de categoria](auditoria-marcador-categoria-com-jogo-pendente.md) pode antecipar bloqueio. |
| Consolidar classificação e avançar | Plano cumprido; resultados e desempates suficientes; política de pendência explicitada | Colocações congeladas, classificados por identidade, chave da próxima fase, índice/marco quando cabíveis | [Conclusão precoce](auditoria-conclusao-precoce-fase-rodadas.md) em motor; [varredura histórica](auditoria-validade-varredura-classificatoria.md) não certifica a Function. |
| Ativar chave preparada | Plano íntegro, escopo correto e condições de chamada/publicação da política escolhida | Jogos oficiais ativados sem trocar IDs/duplas já publicados; vagas variáveis identificadas | [Três portas](auditoria-transicao-fases.md) localizadas; falta prova transacional comparada com resultado tardio. |
| Encerrar a disputa | Todos os escopos exigidos chegaram ao estado esportivo final e títulos foram derivados | Status, classificação, títulos, instante e comunicação coerentes | [Ciclo de vida](spec-ciclo-vida-torneio.md) distingue fechamento operacional de finalização esportiva. |

## Decisões de produto ainda abertas

- Em quais condições uma chave oficial **pode ser ativada antes de todos os resultados**, quais vagas permanecem variáveis e qual comando fixa/revisa essas vagas? O código tem caminhos diferentes por plano preparado e por agenda intercalada; esta spec não inventa uma política única.
- Quando um jogo pendente não altera vagas nem ordem, o organizador pode avançar automaticamente, deve confirmar ou deve encerrá-lo? O decisor atual admite algumas pendências; a política final e sua apresentação precisam ser validadas com o proprietário.
- Qual recibo apresenta, por fase e categoria, o que está previsto, materializado, concluído, consolidado e ativado? A ficha única e o design system definirão a apresentação depois do contrato de domínio.

## Sequência mínima de prova

Usar duas configurações idênticas com IDs e nomes sintéticos diferentes. Em cada uma: criar/editar → inscrever → sortear → jogar uma de três rodadas → tentar transição → completar as demais → consolidar/desempatar → avançar → corrigir resultado → revisar se necessário → encerrar. Repetir com zero e várias categorias, fase sem eliminatória, eliminatória direta, rodadas incrementais e plano oficial preparado. Conferir resposta da Function e documento fresco, não apenas objeto local ou painel. A prova de integração não foi executada nesta reconstrução.
