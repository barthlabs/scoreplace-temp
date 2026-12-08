# Treino e frequência cardíaca nos relógios: contrato reconstruído

Leitura estática do checkout em 07/12/2026. Esta capacidade é separada do placar oficial: batimentos e sessões de exercício pertencem ao dispositivo/conta de saúde da pessoa, não definem ponto, classificação ou resultado. A existência do código não comprova entrega, permissão ou gravação em aparelho real.

## Trilha atual

| Etapa | Wear OS e Android | Apple Watch |
| --- | --- | --- |
| Início e amostragem | `android/wear/src/main/java/app/scoreplace/wear/MainActivity.java` registra sensor enquanto há partida ao vivo. Acumula média, mínimo, máximo e amostra de BPM a cada cinco segundos; só prepara registro de duração de pelo menos 60 segundos. | `ios/App/Watch/ScoreplaceWatchCompanionApp.swift` liga `HeartRateMonitor` pelo estado `active`; `ios/App/Watch/HeartRate.swift` pede autorização e inicia `HKWorkoutSession` com coleta de BPM. |
| Encerramento | `finishWorkoutAndSend()` é chamado quando a partida deixa de estar ativa ou a Activity para. Copia o resumo, chama `resetWorkout()`, então busca nós conectados e chama `sendMessage` em `/scoreplace/workout`. | `stop()` espera 25 segundos para filtrar desativação transitória; `encerrarAgora()` encerra coleta e chama `finishWorkout` no próprio relógio. |
| Persistência | `android/app/src/main/java/app/scoreplace/ScoreplaceWatchPlugin.java` recebe a mensagem no celular e chama `WorkoutRecorder.onWorkoutJson`. `android/app/src/main/java/app/scoreplace/WorkoutRecorder.kt` põe o JSON em `SharedPreferences` e tenta inserir sessão e amostras no Health Connect. A fila do celular guarda no máximo 20 resumos; ao exceder, remove os mais antigos. | O código chama o HealthKit local; esta passagem não verificou o resultado da gravação nem sincronização com o iPhone. |
| Tipo de exercício | `ExerciseSessionRecord.EXERCISE_TYPE_TENNIS` fixo. | `HKWorkoutConfiguration.activityType = .tennis` e `locationType = .outdoor` fixos. |

O campo `id` do resumo Android é criado antes do envio e permite deduplicar somente itens que **ainda estão na fila do celular**. `WorkoutRecorder` remove o item após `insertRecords` e não demonstra idempotência em reenvio posterior nem uma confirmação de gravação ao relógio. Também não há mutex visível entre chamadas concorrentes de `flushPending`; a segurança dessa fila sob simultaneidade requer prova específica.

## Contradição verificável

O comentário no Wear OS afirma que o esforço não é descartado. A ordem do código não sustenta essa garantia: `resetWorkout()` apaga os acumuladores antes de `getConnectedNodes()` retornar. Com lista vazia não há envio; uma falha de consulta ou de `sendMessage` tampouco restaura o resumo. A fila persistente do Android só começa **depois** de `onMessageReceived`; portanto não cobre perda entre relógio e celular. Isto é uma conclusão da trilha estática, não uma medição de falha em produção.

## Contrato de produto a fechar

1. Uma sessão elegível recebe identidade estável no relógio e permanece lá até confirmação explícita de recebimento durável no celular. Desconexão, reinício e erro de transporte não transformam tentativa em entrega. O recibo deve indicar qual etapa confirmou: celular, Health Connect ou Saúde/HealthKit.
2. O celular conserva a fila até resultado verificável da gravação, aplica a mesma identidade para impedir duplicação após reenvio e torna observável o descarte por limite, permissão negada ou registro inválido. Política de retenção e recuperação não pode ser inferida do limite atual de 20.
3. A modalidade esportiva deve vir de uma definição geral da partida ou de uma política explícita do produto, caso outras modalidades sejam atendidas. Não selecionar comportamento pelo nome ou ID de torneio.
4. A permissão de saúde e a opção de registrar treino são da pessoa. A ausência de sensor/permissão não deve alterar o resultado esportivo. Definir separadamente o que a interface comunica sobre treino pendente, registrado ou indisponível.
5. A equivalência entre plataformas se refere à intenção e ao estado verificável, não ao uso de APIs idênticas. No Apple Watch, verificar o retorno de `finishWorkout` e a recuperação após falha; no Wear OS, verificar cada elo relógio → celular → Health Connect.

## Provas pendentes

- Encerrar sessão elegível com celular desconectado, reconectar e observar uma única gravação; repetir com falha de envio, reinício do relógio e duas tentativas do mesmo `id`.
- Receber mensagem no Android sem permissão, conceder permissão depois e conferir fila e inserção; exceder 20 pendências e conferir a política decidida para descarte.
- Forçar duas chamadas concorrentes de `flushPending` e falha entre inserção e retirada da fila; conferir que não há duplicação nem perda.
- No Apple Watch, testar desativação transitória menor/maior que 25 segundos, permissão negada e erro de `finishWorkout`; conferir o estado real no app Saúde.
- Configurar partida de modalidade distinta de tênis e verificar a política escolhida para ambos os sistemas, sem referência a nome de torneio.

**Evidência:** nível **T** para a trilha Wear OS → Android e Apple Watch, com contraexemplo lógico para a ordem reset/envio. Não houve execução de app, dispositivo, Health Connect ou HealthKit nesta passagem. O contrato acima é alvo proposto; retenção, modalidade e interface exigem decisão do produto antes de implementação.
