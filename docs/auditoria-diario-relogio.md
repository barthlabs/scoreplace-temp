# Diário do relógio: identidade da partida, ordem e resultado oficial

Leitura do commit `59f5fdecf` em 07/12/2026. O contrato em [smartwatch-bridge.md](smartwatch-bridge.md) define que o relógio pode contar localmente, mas o celular reproduz o diário no motor JS e daí sai o resultado oficial. Esta passagem percorreu o receptor JS, a emissão em watchOS/Wear e o transporte nativo até o evento `watchIntent`. Não prova comportamento de dispositivo ou persistência após encerramento do processo.

## Cadeia observada

| Etapa | Fonte e comportamento | Limite |
| --- | --- | --- |
| Produção local | `WatchMatchSession.swift` e `WearMatchSession.java` armam motor nativo no início da partida quando o snapshot traz `matchEpoch` e `scoring`. Cada toque gera evento `n` no diário; `WatchSession.swift` e `MainActivity.java` enviam o lote `evlog` e o reenviam ao receber estado. | Diário e `deviceId` ficam em memória da sessão/processo nesta implementação. Não foi localizada persistência do diário em armazenamento durável. |
| Transporte | Plugin iOS recebe mensagem ou `userInfo` do WatchConnectivity; plugin Android recebe `/scoreplace/intent` do Wear Data Layer; ambos entregam `watchIntent` ao JS. | A entrega ao listener não é recibo de aplicação do diário nem de gravação oficial. |
| Reprodução | `js/watch-bridge.js::applyEventLog` ordena eventos **dentro do lote** por `n`, deduplica por `deviceId#n` em memória e chama as funções do placar JS. O `push` devolve snapshot. | O receptor não confronta `intent.matchEpoch` com o `matchEpoch` da partida ativa; não valida sequência sem lacunas nem reordena lotes entre si. `seenEvents` é zerado quando chega uma época diferente e após mais de 2.000 eventos. |

O teste existente `tests/watch-diario-de-eventos.test.js` passou com **21 verificações**. Ele prova ordenação dentro de um lote, reenvio imediato da mesma época, duas identidades de dispositivo e reinício de `n` numa época nova. Não exercita lote antigo chegando depois do novo nem lotes de uma mesma partida recebidos fora de ordem.

## Contraexemplos no receptor real

Executei `js/watch-bridge.js` em VM com partida ativa sintética `matchEpoch='nova'` e `_liveScorePoint` instrumentado:

1. Enviar `nova/device=watch-A/n=1` aplicou um ponto. Enviar em seguida `antiga/watch-A/n=1` aplicou **outro ponto na partida nova**. Reenviar `nova/watch-A/n=1` aplicou **um terceiro**. A sequência observada foi `[1,1,1]` para um único evento legítimo da partida atual. O lote antigo alterna `lastEvlogEpoch` e limpa `seenEvents` a cada troca; não é descartado por identidade da partida.
2. Em outra VM, enviar primeiro um lote apenas com `n=2`, depois um lote com `n=1,2`, ambos da mesma época, produziu ordem **`[2,1]`**. O segundo `n=2` foi deduplicado, mas o `n=1` tardio foi aplicado depois. A ordenação local do array não implementa a ordem global do diário.

Os exemplos usam a função real do receptor e eventos sintéticos. Mostram uma divergência do contrato no celular; não afirmam que a rede efetivamente entregou esses lotes nessa ordem em produção. Como o receptor chama as funções do placar real, o risco pode alcançar o resultado oficial quando esse fluxo de transporte ocorrer. A frase anterior de que qualquer divergência dos motores seria apenas cosmética precisa ser condicionada à integridade da reprodução do diário.

## Contrato a fechar e provas necessárias

1. Vincular cada lote à partida ativa antes de executar eventos. Um lote antigo deve ser recusado ou arquivado sem tocar na partida nova. Uma época inédita não deve substituir a identidade corrente só porque chegou depois.
2. Definir sequência por dispositivo e partida, comportamento para lacuna (`n=2` antes de `n=1`), duplicata, lotes de dois dispositivos e conflito entre pontos do celular e do relógio. O texto histórico propõe mescla por `t`/`deviceId`; o receptor atual usa apenas `n` dentro de cada lote e ordem de chegada entre lotes.
3. Persistir ou confirmar de forma verificável o que for necessário para reenvio após reinício do relógio, da WebView ou do celular. Determinar o limite de retenção sem permitir que limpar o cache torne um evento antigo novamente aplicável.
4. Provar a cadeia com dois IDs de partida sintéticos, atraso/reordenação, reinício, configuração de pontuação própria, encerramento e correção. Comparar diário aceito, estado JS, resultado salvo e recibo no servidor em teste de integração; os contraexemplos em VM não cobrem essas fronteiras.

Nenhum dado real, app nativo ou código de produto foi alterado nesta auditoria.
