# Contagem do elenco canônico durante hidratação parcial

Base: commit `32b1c4dba`, 08/12/2026. Esta passagem executa os helpers reais no harness do cliente com torneios sintéticos. Não consulta Firestore, navegador ou torneios reais. O problema é transversal à lista, ao detalhe e à dashboard; não depende do nome ou do formato esportivo.

## Trilha observada

`functions-autodraw/tournament-summary-core.js` publica `competitorsCount` como derivado do elenco. O documento completo de torneio dividido pode trazer `canonicalRegistrationMigration.fingerprint`, `participants:[]` ou uma lista parcial enquanto a subcoleção ainda chega. `js/store.js::_parteFalta` e `::_elencoCarregado` já distinguem esse intervalo pelos contadores `_nPartes` e pelas partes anunciadas em `_semPesados`.

`js/views/tournaments-utils.js::_cardCompetidores` usa a lista imediatamente quando vê o recibo canônico e `participants` é array. Esse ramo retorna antes de consultar `_elencoCarregado`. A função serve `js/views/tournaments.js` e `js/views/dashboard.js`; ambos passam a contagem para a apresentação. O contrato anterior do cartão exigia `null`/carregando quando a quantidade ainda não era conhecida, mas o teste de hidratação existente usa documento parcial **sem** o recibo canônico. Outro teste cobre recibo com lista completa e resumo antigo. A interseção dos dois estados ficou sem prova.

## Prova dirigida

No harness real de renderização, preparei dois IDs sintéticos com `canonicalRegistrationMigration.fingerprint`, `_semPesados:['participants']`, `_nPartes.participants:14`, `competitorsCount:14` e `participants` ainda incompleto:

| Lista recebida | `_parteFalta` / `_elencoCarregado` | `_cardCompetidores` observado |
| --- | --- | --- |
| `[]` | `true` / `false` | `people:0`, `carregando:false`, `confiavel:true` |
| Dois UIDs | `true` / `false` | `people:2`, `carregando:false`, `confiavel:true` |

Os testes `hidratacao-nao-congela-no-primeiro-quadro.test.js` e `cartao-le-resumo-ou-documento.test.js` passaram no mesmo commit; não exercitam essa combinação. A prova demonstra a resposta do helper em memória, não a duração da janela no dispositivo ou o conteúdo de um documento real.

## Contrato e prova restante

1. Contagem canônica baseada em `participants` só é fato depois que o recibo/contador de hidratação comprova que a lista está completa. Antes disso, a UI deve distinguir desconhecido de zero, inclusive com recibo canônico e uma lista parcialmente preenchida.
2. O resumo pode oferecer uma contagem quando sua versão for compatível com a fonte atual; seu número pode estar atrasado e não deve simplesmente vencer uma lista canônica incompleta por preferência arbitrária. Definir precedência por revisão/fingerprint e recibo, ou mostrar carregando até a parte chegar.
3. Regressão: testar raiz dividida com e sem recibo, 0/2/14 de 14 pessoas, resumo ausente/atual/antigo, troca de fingerprint e chegada da subcoleção. Conferir lista, detalhe e dashboard e provar no emulador a ordem real de raiz, resumo e partes. Nenhum contador de apresentação deve autorizar inscrição, sorteio ou pagamento.
