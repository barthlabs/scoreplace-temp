# Entrega do snapshot celular → relógio

Base: `d8c6f54c7` (07/12/2026). Passagem pela ponte JS e pelos plugins nativos iOS/Android. Casos sintéticos em VM; nenhum aparelho, partida real ou serviço remoto foi usado.

## Contrato do produto

O relógio deve exibir o estado atual da partida e distinguir **estado calculado**, **pedido de transporte** e **estado recebido**. A deduplicação de snapshots idênticos reduz tráfego, mas não pode impedir a recuperação após indisponibilidade do plugin ou falha de envio. Intenções do relógio precisam de listener ativo quando o transporte estiver disponível; a autorização e o resultado oficial continuam no motor/servidor.

## Trilha observada

`js/watch-bridge.js::push` calcula o corpo, compara com `lastBody` e, para corpo novo, atualiza `lastBody` e `seq` **antes** de consultar `ScoreplaceWatch.sendState`. Se o plugin estiver ausente ou `sendState` lançar erro síncrono, o erro é engolido e o corpo continua marcado como enviado. Uma chamada posterior com estado idêntico é descartada. `pushCurrent()` força um novo envio, inclusive de corpo igual; o `hello` do relógio pode pedir essa recuperação quando a intenção consegue chegar ao JS.

Na inicialização da ponte, `addListener('watchIntent', …)` é tentado uma única vez. `push` consulta o plugin dinamicamente, mas não registra o listener quando ele aparece depois. Os plugins nativos também não fornecem recibo de entrega ao JS: `ScoreplaceWatchPlugin.swift::sendState` resolve após tentar `updateApplicationContext` e `sendMessage`, descartando erros; `ScoreplaceWatchPlugin.java::sendState` resolve imediatamente, antes de `getConnectedNodes()` e dos `sendMessage()` assíncronos, sem observar seus resultados. `sendState` concluído significa somente que a chamada ao plugin terminou, não que o snapshot chegou ao relógio.

## Provas dirigidas

1. Executei o `js/watch-bridge.js` real em VM com plugin presente cujo primeiro `sendState` lança erro síncrono. Enviei duas instâncias iguais do snapshot ativo. Resultado: **1 tentativa, 0 entregas**; a segunda chamada foi deduplicada.
2. Iniciei a mesma ponte sem plugin, enviei snapshot ativo, adicionei o plugin e enviei outra instância igual. Resultado: **0 envios** após a adição. `pushCurrent()` forçado entregou o snapshot com `seq:2`. Em uma execução separada, o plugin adicionado depois recebeu `sendState` no envio forçado, mas **nenhum `addListener`** foi registrado.

Nível **P** para os ramos JS em VM e **T** para os plugins Swift/Java. Não executei WatchConnectivity, Wear Data Layer, inicialização real do Capacitor nem entrega em aparelho. A entrada tardia do plugin é um cenário condicional, não uma ocorrência comprovada no app instalado. Mudança de estado ou `hello` recebido pode recuperar o snapshot; a prova não demonstra perda permanente.

## Especificação a fechar

1. Separar dedup do último corpo **confirmado para transporte** do último corpo apenas calculado. Definir tentativa, falha, retry e recuperação após retorno do plugin ou da conexão. O recibo nativo precisa declarar seu alcance: enfileirado, enviado ao transporte ou recebido pelo relógio; não inferir a última etapa de `call.resolve()`.
2. Registrar o listener de intenções quando o plugin ficar disponível, com proteção contra registro duplicado; tratar erro de Promise e desmontagem/reinicialização da WebView. Uma recuperação só de saída não restaura os gestos que chegam do relógio.
3. Provar em iOS e Android: plugin presente/ausente no carregamento, falha síncrona/assíncrona, desconexão/reconexão, `hello`, dois snapshots iguais e nova época. Comparar estado do motor, sequência emitida, snapshot recebido e diário aplicado. Vetores de paridade de pontuação não substituem teste de transporte.
