# Integração tardia e múltiplas categorias da mesma pessoa

**Base:** `functions-autodraw/index.js::_canonicalLateCandidates` e `_promoteCanonicalLateEntries`, `functions/canonical-enrollment-core.js`, `functions/index.js::getCanonicalTournamentRoster` e `functions-autodraw/vendor/tournaments-draw.js`, examinados em 08/12/2026. Entradas sintéticas; nenhum torneio real foi lido ou alterado.

A inscrição canônica aceita registros separados por `(pessoa, categoriaId)` em categorias paralelas. Antes de integrar tardios, `_canonicalLateCandidates` conta **todos** os registros da pessoa cujo status não é `withdrawn`. Se a contagem for diferente de 1, bloqueia cada registro `waitlisted` com `categoria-tardia-ambigua`. O teste não distingue dois registros em espera de um registro em espera mais outro já confirmado. O projetor de candidatos somente recebe os não bloqueados; `_promoteCanonicalLateEntries` só altera para `confirmed` quem recebeu vaga física, preservando `createdAt` e a identidade do documento.

Executei o corpo real de `_canonicalLateCandidates` em VM com o projetor gerado. Uma inscrição isolada `x/a` em espera foi elegível. Duas inscrições `x/a` e `x/b` em espera foram **ambas** bloqueadas. Com `x/a` em espera e `x/b` confirmada, `x/a` também foi bloqueada. Nos dois últimos casos, `entries` ficou vazio antes do motor de colocação. Os registros tinham fingerprint válido, categorias distintas, horário de criação e nenhuma cobrança; o bloqueio decorreu da contagem por pessoa. Não executei o motor de chave completo nem a transação de promoção.

O texto associado a `categoria-tardia-ambigua` no motor diz que “a mesma pessoa aguarda em mais de uma categoria”. Esse texto não descreve o caso confirmado + espera que também dispara o motivo. O [pedido simultâneo](auditoria-espera-categorias-paralelas.md) pode colocar duas categorias em espera quando só uma está cheia; a integração tardia então barra ambas por esta guarda. O [recibo de inscrição](auditoria-recibo-espera-inscricao.md) também não informa que isso pode acontecer.

## Contrato alvo a decidir

O organizador precisa poder configurar participação em categorias paralelas e a regra de destino sem depender do nome do torneio. Uma inscrição válida em B não deve tornar A permanentemente inelegível sem uma regra explícita de exclusividade, conflito de horário ou capacidade. Se o motor não consegue distinguir a vaga física por `registrationId` e `categoryId`, a interface deve mostrar essa limitação antes de aceitar a combinação ou oferecer resolução administrativa específica; não basta um motivo que só aparece na integração.

Critério de aceite: repetir os casos `A espera`, `A+B espera` e `A espera/B confirmada` com duas categorias independentes e com categorias exclusivas; conferir elegibilidade, seleção de vaga por categoria, status de cada documento, jogo criado, recibo e motivo mostrado ao organizador. Testar uma dupla fixa e reenvio da integração. A política de inscrição conjunta versus independente permanece aberta; esta auditoria não escolhe uma em nome do organizador.

**Evidência P:** seletor real de candidatos e projetor executados em memória. **Evidência T:** encadeamento do writer, resposta e texto lidos no código. Pendente: emulador, tela e dados históricos.
