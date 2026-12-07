# Partida casual: sala viva, resultado e confirmação da gravação

Leitura do commit `a326d7577` em 07/12/2026. Esta passagem confronta a criação da sala e o encerramento em `bracket-ui.js`/`firebase-db.js` com `firestore.rules`. Não acessou salas reais nem executou o emulador; conclusões sobre a Rule abaixo são do texto vigente no repositório e de payload sintético.

## Invariante que a implementação precisa cumprir

Uma sala em preparação ou jogo permite entrada e placar colaborativo. Depois de um resultado efetivamente gravado, o jogo vira histórico e o placar não muda por update comum; a identidade de quem participou pode ser confirmada depois. Fechar a tela ou preparar outro jogo não deve fabricar uma confirmação nem deixar os demais clientes presos na sala anterior.

## Divergência entre o documento criado e a Rule

Os caminhos de criação em `js/views/bracket-ui.js` gravam `result:null` tanto para sala `waiting` quanto `active`, inclusive no novo documento de uma revanche. `FirestoreDB.saveCasualMatch` passa pelo `_cleanUndefined` de `persist-core.js`, que preserva `null`. Já a Rule de `casualMatches` escolhe o ramo de histórico por **`'result' in resource.data`**. Esse teste de presença não distingue `null` de um resultado concluído. No ramo histórico, `affectedKeys()` só pode conter `players`, `playerUids`, `participants` e `createdBy`.

Executei `_cleanUndefined` real com `{createdBy:'dono', playerUids:['dono'], status:'waiting', result:null}`: a saída conservou a chave `result` e o valor `null`. Extraí a lista de campos do ramo histórico da Rule e comparei as escritas do cliente:

| Operação no documento com `result:null` | Campos fora da lista do ramo histórico |
| --- | --- |
| Entrar alterando apenas `players`/`playerUids` | Nenhum por esse filtro; as outras guardas ainda precisam ser satisfeitas. |
| Iniciar ou sincronizar jogo | `status`, `liveState` |
| Salvar resultado final | `status`, `finishedAt`, `result`, `isDoubles`, `liveState` |
| Encerrar sala já gravada | `hostClosed` |
| Preparar migração para revanche | `nextRoomCode`, `restartReady` |

Assim, a Rule do repositório trata uma sala criada normalmente com `result:null` como histórica e não autoriza as transições principais. O teste `tests/rules/casual-apagar-e-lancar.mjs` semeia a sala ativa **sem o campo `result`**; por isso seu caso de lançamento não cobre o documento que a ficha realmente cria. A execução no emulador com `result:null` é a prova integrada pendente. Não infiro daqui quais Rules estão publicadas hoje.

Mesmo depois de um resultado não nulo, há outra divergência: o cliente tenta gravar `hostClosed`, `restartReady` e `nextRoomCode` em documentos encerrados, enquanto a mesma whitelist histórica não permite esses campos. O listener dos demais jogadores usa `hostClosed`/`nextRoomCode` para sair ou migrar. A ordem assíncrona pode fazer um sinal chegar antes do resultado e passar pelo ramo de sala viva; isso seria uma corrida, não um contrato de encerramento confiável.

## Recibo de resultado que não acompanha a escrita

`_saveResult` define `_resultSaved=true`, mostra confirmação e grava histórico local antes de esperar a escrita em `casualMatches`. O caminho normal chama `FirestoreDB.updateCasualMatch`; esse método captura o erro de `.update`, registra log e **resolve a Promise sem lançar**. Executei o método real extraído de `js/firebase-db.js` com `.update` rejeitando `write-denied`: o retorno foi uma Promise resolvida com `undefined`. Portanto, o `.then(_afterSave)` de `_saveResult` roda como se a sala tivesse sido gravada. `_afterSave` tenta materializar histórico pessoal, mas a confirmação visual e o estado `_resultSaved` já não correspondem a um recibo da fonte. O registro detalhado casual em `localStorage` também é montado sem aguardar o Firestore; ele pode ser útil como cache, mas não é prova de resultado remoto.

O caminho de torneio em `_saveResult` é distinto: `commitResultTx` confirma a Function antes de criar histórico individual e mostrar sucesso. Isso prova a existência de uma fronteira mais forte no próprio produto, sem determinar automaticamente que a mesma implementação serve para partida casual.

## Contrato e provas pendentes

1. Representar estados de sala e resultado sem ambiguidade: `result:null` em sala viva deve seguir as regras de sala viva; resultado concluído imutável deve ter critério autoritativo único, compatível com documentos antigos. `status` e presença de `result` não podem divergir silenciosamente.
2. Definir quais sinais operacionais podem ser escritos após o resultado (`hostClosed`, migração de sala, confirmação tardia de participante), por quem, e se pertencem ao mesmo documento histórico ou a estado operacional separado. Preservar a imutabilidade do placar.
3. Só apresentar “resultado salvo” e produzir derivados oficiais após confirmação da escrita da fonte; distinguir cache local, tentativa pendente e recibo persistido. Reenvio após falha deve ser possível sem duplicar jogo ou estatísticas.
4. Executar Rules no emulador com a **mesma forma de documento criada pela UI** (`result:null`), cobrindo início, placar, conclusão, fechamento, revanche e delete. Simular falha de gravação no cliente e verificar tela, `_resultSaved`, histórico pessoal e recuperação. Repetir com documento legado sem `result` e com resultado já concluído.

Esta auditoria não altera Rules, código de produto ou dados. A [spec de partidas casuais](spec-partidas-casuais.md) conserva as demais transições ainda não cobertas.
