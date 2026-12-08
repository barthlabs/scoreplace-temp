# Desempate da cronologia na projeção canônica

**Base:** `src/domain/registration-roster.ts`, fachada `functions/registration-roster-core.js` da cópia gerada `functions/vendor/registration-roster.js`, `functions/index.js::_writeCanonicalRosterCreates` e `functions/test-registration-roster-core.js`, examinados em 08/12/2026. Entradas sintéticas em memória; não houve consulta ao Firestore nem dados reais.

Inscrições canônicas novas não gravam `enrollSeq`; o escritor acrescenta `createdAt:serverTimestamp()`. O projetor usa a data como chave principal. Em `orderOf`, um registro com data recebe `{ rank: timestamp, fallback:'', index }`. `compareOrder` compara `rank`, depois o texto vazio, depois o **índice de entrada**. A ordenação externa só compara `registrationId` quando `compareOrder` devolve zero; para dois registros distintos empatados na data, os índices são distintos, então o ID nunca participa. O comentário da função afirma que o ID é desempate final e que a ordem da leitura da subcoleção não deve embaralhar o elenco; essa garantia não vale para empate de data.

Executei `rosterFromRegistrations` com duas contas confirmadas, IDs `a` e `b`, ambas com `createdAt:'2026-01-01T10:00:00.000Z'`. A entrada `[a,b]` gerou `a:1,b:2`; `[b,a]` gerou `b:1,a:2`. Repeti com objetos `{seconds:1767261600,nanoseconds:100000000}` e `{seconds:1767261600,nanoseconds:900000000}`: o ramo que recebe objetos sem `toMillis` usa só `seconds`, ignorou `nanoseconds`, e a ordem também seguiu a entrada. O teste existente prova independência da ordem da consulta apenas quando `enrollSeq` é diferente; não cobre empate de data nem ausência simultânea de data/ordinal.

Isso prova uma dependência do projetor em relação à ordem do array recebido **se** a chave cronológica empatar. Não demonstra que uma leitura Firestore real entregue os mesmos documentos em ordens diferentes, que duas inscrições reais já tenham empatado, ou que uma tela em produção tenha trocado posições. O `serverTimestamp()` de documentos criados na mesma transação e a conversão para milissegundos tornam o empate uma possibilidade que precisa de teste integrado, não um incidente confirmado.

## Contrato alvo

Uma ordem apresentada como cronologia deve ser determinística para a mesma coleção de registros, independentemente da ordem de leitura. O ordinal histórico persistido, se adotado, resolve a precedência principal. Para timestamps empatados ou ausentes, definir desempate estável por identidade técnica, categoria e uma regra explícita para múltiplas inscrições da mesma pessoa; o desempate não pode usar a posição acidental do array. Preservar resolução suficiente do timestamp quando ela existir. A posição densa é derivada dessa ordem; retirada, promoção e reabertura não devem trocar pessoas empatadas sem novo fato que justifique a mudança.

Critério de aceite: fornecer os mesmos registros em permutações, com `enrollSeq` distintos, iguais e ausentes; `createdAt` distintos, no mesmo milissegundo, em objeto com nanos e ausentes; conta, manual e dupla. Comparar roster, espera, posição exibida e resultado após reabertura no emulador. O teste atual de sequência distinta deve continuar passando.

**Evidência P:** projetor real executado nas permutações. **Evidência T:** escritor e testes existentes lidos. Pendente: transação, navegador e dados históricos.
