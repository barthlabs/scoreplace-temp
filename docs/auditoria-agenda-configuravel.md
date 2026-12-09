# Auditoria da agenda configurável

Leitura do código em 07/12/2026, sobre o commit `64f6b873c` e mudanças locais ainda não publicadas. Este documento registra a intenção do proprietário e o comportamento encontrado. Ele não define a ordem nem o desenho final do editor; o fluxo anterior foi rejeitado e será redesenhado no design system.

## Contrato de produto

O organizador escolhe as categorias, os dias e as faixas de horário de cada uma. Pode querer uma categoria concentrada, distribuída pelo evento, várias categorias começando ou terminando juntas, ou algumas terminando antes de outras. O sistema propõe uma grade usando quantidade de jogos, duração, quadras e precedência entre fases. Deve apontar quando a configuração não cabe e sugerir ajustes concretos, como ampliar uma faixa, adicionar um dia ou disponibilizar quadras. A política escolhida e a agenda publicada devem ser persistidas. Nenhum nome ou ID de torneio decide a política.

## Rastreamento do estado atual

| Trecho | O que foi observado | Limite |
| --- | --- | --- |
| `js/views/create-tournament.js`, `_readEstimatedGameHours` | Salva `scheduleWindow.days`, `categoryWindows`, `categoryDistribution` e `categoryCourts` por categoria/dia. | Na política v1, `categoryWindows` integra a projeção e continua no documento. A interpretação legada de `categoryPlacement='grid'` sem v1 não aplica essas janelas. A edição agora oferece grade de cartões com preferência persistida; esta auditoria conserva as lacunas históricas anteriores ao corte. |
| `functions-autodraw/category-window-core.js` | Valida dia, categoria, faixa e inclusão no horário geral. `assessGenerated` pode sinalizar agenda gerada que não cabe. | Valida a forma da configuração; não cria proposta nem corrige capacidade. |
| `js/domain/phase-grid-plan.js`, `suggestProjected` | Projeta jogos, sugere distribuição por grupos e quadras e cria grade datada. `preset` oferece concentração ou espalhamento global. | O plano novo força `categoryPlacement:'grid'`, limpa `job.windows` e ignora `categoryWindows`. O modo de distribuição é ação sobre a grade, não decisão persistida por categoria. `allowOverflow:true` admite proposta além do horário informado. |
| `js/views/phase-grid-editor.js` | Mostra blocos fora do horário em destaque e oferece botões globais “Concentrar antes” e “Espalhar ao longo do torneio”. | O aviso diz que os blocos excedentes podem ser salvos. Não há proposta calculada de ajuste da janela, número de quadras ou distribuição por categoria. |
| `js/views/schedule-poll.js` | A agenda operacional lê `categoryWindows`, usa `categoryFlow` por dia e calcula `cabe`, excedentes e slots. | É caminho diferente da grade de fases. Quando há `interleavedPlan`, `_schGradeEstimada` desvia para `_schGradeIntercalada` antes do ramo das janelas por categoria. A existência de janelas no modelo não prova que a proposta ou a operação as respeitem nesse caminho. |
| `js/views/tournaments-draw.js`, revisão pré-sorteio de competição por times | Salva `categorySchedule.slots` (categoria, dia e ordem) e `scheduleWindow.days[].categoryFlow` (categorias concentradas ou rodadas alternadas naquele dia). Uma categoria pode ocupar mais de um dia. | A tela é particular desse fluxo de sorteio, não a configuração geral da grade de fases. Não representa, por si, preferência por categoria ou alinhamento de início/fim entre categorias. |
| `functions-autodraw/index.js`, criação de sorteio | Valida planos e janelas e preserva jogos publicados em alterações posteriores. | Para plano intercalado `schema:2` com `allowOverflow:true`, o servidor aceita agenda completa mesmo quando `cabe:false`; `_pendingInitialScheduleExceedsWindow` também permite esse rascunho. A distinção entre proposta excedente e agenda viável precisa ser explícita antes da publicação. |
| `js/domain/phase-grid-plan.js`, `moveerStart`, `moveerAnchorCourts` e `suggestProjected` | Um ID específico recebe horários por texto da categoria, quadras de abertura, seis quadras obrigatórias e outra ordenação. | A configuração equivalente em outro ID tem outro comportamento; o teste `tests/moveer-tournament-draw.test.js` hoje consolida essa divergência. |

## Divergências verificadas

1. `tests/universal-phase-grid.test.js` afirma expressamente que a grade regenerada pode colocar jogos no primeiro dia apesar de `categoryWindows` limitar aquela categoria ao segundo. Isso prova que o campo é descartado nesse caminho.
2. `tests/moveer-tournament-draw.test.js` afirma horários especiais para um ID e outro resultado quando apenas o ID muda. Esse teste deve passar a afirmar igualdade quando a configuração for igual.
3. O planejador diferencia capacidade física e aceitação de extrapolar horário. `allowOverflow:true` preserva todos os jogos, mas não satisfaz a decisão do organizador de terminar dentro da faixa. A interface precisa distinguir proposta provisória de programação viável/publicável.
4. “Concentrar” e “Espalhar” atualmente agem sobre a grade inteira. O pedido do produto exige escolha também por categoria, inclusive relações de início e fim entre categorias. Uma preferência global não representa todas essas combinações.
5. O editor e a chamada pré-sorteio guardam decisões complementares em `scheduleWindow` e `categorySchedule`. A correção deve definir uma única interpretação operacional das janelas e prioridades quando ambas existirem; não criar outra política que os consumidores interpretem de forma diferente.

## Critérios de aceite para a correção

- Dois torneios sintéticos com nomes e IDs diferentes e configuração igual recebem a mesma política, proposta e validação. Trocar apenas a configuração muda o resultado.
- O organizador consegue guardar janelas por categoria/dia e escolher concentração ou distribuição por categoria. A proposta usa essas decisões; editar a grade não apaga as janelas sem escolha explícita.
- A projeção considera duração, quadras, jogos e dependência classificatória/eliminatória. Se não couber, mostra categoria/dia e déficit, e calcula alternativas verificáveis. Não altera silenciosamente as janelas escolhidas.
- Alterações antes do sorteio recalculam a proposta e invalidam reservas incompatíveis. Depois do sorteio, jogos publicados permanecem protegidos; qualquer mudança segue o fluxo de remarcação apropriado.
- Testes cobrem início simultâneo, término antecipado, categoria em vários dias, janela insuficiente, alteração de quadras e preservação da agenda ao reabrir/salvar. A agenda operacional e a grade de fases concordam sobre os limites escolhidos.

## Limites desta auditoria

Foram examinados os módulos e testes citados na tabela, não todos os consumidores da agenda. Não houve leitura ou alteração dos documentos reais do Firestore. A remoção do ramo histórico por ID depende de verificar a configuração e os jogos publicados do evento afetado, com eventual migração segura. Nenhuma mudança de comportamento da agenda foi feita nesta auditoria.

Passaram localmente `tests/universal-phase-grid.test.js`, `tests/moveer-tournament-draw.test.js` e `tests/schedule-organizer.test.js` (106 casos). Esses testes incluem expectativas antigas que hoje consolidam a divergência por ID e o descarte das janelas na proposta. `tests/neon-sandbox-schedule-replay.test.js` exige `NEON_BACKUP_PATH` e não foi executado sem esse arquivo privado.

## Implementação local posterior à auditoria

O trabalho na branch `codex/reconstrucao-specs-20261207` acrescentou `scheduleWindow.categoryDistribution[]` e planos novos com `schedulePolicyVersion:1`. A proposta nova usa janelas e dias escolhidos, conserva essas escolhas ao editar a grade, calcula déficit e alternativas de capacidade e impede o sorteio de uma agenda nova inviável. O consumidor operacional verifica a mesma capacidade. Testes sintéticos com nomes e IDs diferentes comparam os planos; o Chromium percorre a escolha no editor. Planos anteriores sem essa marca mantêm a interpretação histórica e não são regravados por uma edição de nome.

Ainda há o ramo por ID para a agenda histórica de um evento real. Seu desligamento depende do censo e da migração segura do documento publicado. As faixas atuais definem horários permitidos; elas não garantem que duas categorias comecem ou terminem no mesmo instante. Se esse alinhamento for uma obrigação rígida, precisará de contrato próprio e teste de capacidade, em vez de inferência a partir de duas faixas iguais. Esta implementação permanece local, sem alteração de dados reais nem publicação.
