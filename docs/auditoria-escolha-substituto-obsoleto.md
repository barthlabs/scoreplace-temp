# Escolha de substituto obsoleta muda a pessoa confirmada

**Base:** execução sintética em 08/12/2026 do motor real e do corpo real de `resolveWOSubstitutionChoice`, com leitura e gravador Firestore simulados. Não houve escrita em banco, navegador ou torneio real.

## Sequência reproduzida

Uma pendência de W.O. de `ana` oferecia somente `clara`. Antes da confirmação, `clara` ficou ausente; `dora`, também na espera, estava presente, mas **não** constava das opções da pendência. A organização enviou `substituteUid:'clara'`.

O handler em `functions-autodraw/index.js` relê o torneio e confere que `clara` está em `choice.options`. O núcleo `js/views/wo-core.js::_resolveWoSubChoiceToTournament` encontra `clara` na espera, marca seu check-in, marca a pendência como resolvida e chama `_applyWoSubsToTournament`. Este último exclui `clara` por ainda constar em `absent`. Como o override solicitado não aparece na lista presente, usa índice zero (`_oi === -1 ? 0 : _oi`) e escolhe `dora`.

Com dois UIDs sintéticos na espera e um jogo pendente, `resolveWOSubstitutionChoice` devolveu `ok:true`, `subDetails[0].subUid:'dora'`, jogo com `p1Uid:'dora'` e pendência `resolved:true`. Ao executar o **corpo real da callable** com transação e gravador simulados, a resposta também foi `ok:true` e a fotografia entregue ao gravador tinha `p1Uid:'dora'`. A guarda de opções, portanto, não garante que a pessoa escolhida seja quem entra. O teste existente `tests/wo-server-core.test.js` confirma aceite de opção válida e recusa de UID arbitrário, mas não cobre a opção que se torna indisponível antes da confirmação.

## Contrato alvo

Ao confirmar uma pessoa específica, o servidor deve revalidar sua disponibilidade na fotografia fresca e exigir pós-condição `subDetails`/vaga alterada com o **mesmo UID solicitado** e o ausente/jogo da pendência. Se essa pessoa saiu da fila, ficou ausente, passou a ocupar vaga incompatível ou deixou de atender à decisão, a operação deve recusar e devolver opções atuais; não deve escolher automaticamente outra pessoa. Uma escolha de W.O. sem substituto é comando distinto e deve produzir o efeito anunciado. Marcar a pendência resolvida e gerar recibo só depois da pós-condição; concorrência e retry não podem alterar a identidade decidida.

**Evidência P:** núcleo e handler reais com objetos sintéticos, leitura e gravador simulados. **Pendente T:** `_gravaTorneio`, Firestore/emulador, outbox, tela e replay após resposta perdida.
