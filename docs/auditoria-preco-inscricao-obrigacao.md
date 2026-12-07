# Da configuração de preço à obrigação da inscrição

Base: leitura estática do commit `746f66769` em 07/12/2026, com execução sintética de `functions/registration-payment-core.js`. Este recorte acompanha a cobrança **do participante ao organizador**; a taxa do torneio ao Scoreplace segue em `spec-cobranca.md`. Nenhum pagamento real foi consultado.

## Identidades e instantes

| Instante | Fonte e ação observada | Limite do contrato atual |
| --- | --- | --- |
| Configuração | A ficha coleta valor único ou `pricing.centsByCategory` indexado pelo **rótulo** da categoria, além do repasse da tarifa e Pix/link. `registration-settings-core.validate` exige uma entrada para cada rótulo atual. | `categoryId` é a identidade da inscrição, mas não a chave do preço. Alterar rótulo exige atualizar o mapa de preços, mesmo mantendo o ID. |
| Nascimento da cobrança | `enrollParticipant` calcula `amountForCategory` no servidor e grava `paymentDueCents`, moeda e `paymentState:'awaiting_payment'` na inscrição canônica. Lista de espera não recebe cobrança antes da vaga. | `paymentDueCents` é a fotografia do valor devido; não há revisão de tabela nem decomposição explícita entre preço base e tarifa dentro da inscrição. |
| Instrução e prova | `getMyTournamentRegistrationPayments` lê `paymentDueCents` da inscrição e os meios **atuais** de `registrationSettings`. Comprovante e revisão usam a inscrição e seus campos financeiros, com auditoria. | A instrução de pagamento não é uma fotografia versionada ligada à cobrança. O bloqueio de edição após débito protege o caminho normal, mas histórico e acerto assistido exigem contrato próprio. |
| Mudança na ficha | `updateTournamentConfiguration` compara a configuração nova à atual; se mudou e há qualquer documento de inscrição com `paymentDueCents > 0`, recusa valor, repasse e meios em torneios com `billingContract.schema=1` fora de sandbox. | A consulta inclui inscrição retirada se ainda conservar débito; retirada sem pagamento normalmente limpa campos financeiros. Não existe revisão de preço para futuras inscrições depois da primeira cobrança. |
| Reclassificação | `planReclassificationPayment` compara novo valor com `source.paymentDueCents`; se pago ou em análise e diferente, exige acerto assistido. Para cobrança aberta, cria nova obrigação no destino e limpa campos da origem. | O preço anterior é recalculado pela configuração atual para parte da análise, enquanto o débito persistido é a referência de valor nos casos pagos/em análise. Uma revisão histórica de tabela tornaria essa diferença ainda mais importante. |

## Contraexemplos de semântica

Executei o núcleo puro com `categoryId='cat-a'`, rótulo `A`, preço base `0`, repasse ativo e tarifa homologada de `2000` centavos. Resultado: `base=0`, `due=2000`. A configuração exibida como categoria de R$ 0,00 pode gerar uma obrigação de R$ 20,00. Esse é o cálculo atual e está coberto em `tests/registration-payment-core.test.js`; falta decidir e apresentar claramente se uma categoria de preço base zero deve pagar a tarifa.

Mantendo `categoryId='cat-a'` e renomeando apenas o rótulo para `B`, `priceForCategory` lança `Categoria sem valor de inscrição configurado.` quando o mapa ainda contém `A`. Isso prova a dependência do rótulo no núcleo; não prova que a porta de renomeação deixe uma configuração inválida persistida, pois há guardas próprias de categoria e edição.

## Contrato de produto a fechar

1. Cada preço configurável pertence a um `categoryId` estável, com revisão, moeda, componente base, tarifa repassada e data de vigência. O rótulo fica para apresentação. Preço único é uma regra explícita sem chave de categoria.
2. Cada cobrança grava a revisão aplicada e os componentes do valor, além do total. O participante vê total e destinatário antes de aceitar/pagar; uma categoria de base zero com tarifa positiva não deve parecer gratuita.
3. Depois da primeira obrigação, alteração de preço para **inscrições futuras** precisa de transição versionada. Cobranças já emitidas conservam valor e instruções ou passam por acerto explícito; trocar o mapa em silêncio é proibido.
4. Renomeação, reclassificação, retirada, reativação e mudança de meio devem ser testadas em sequência contra inscrições abertas, comprovantes em análise e quitações. `paymentDueCents` e auditoria não são apagados para reinterpretar um pagamento anterior.

## Limite da prova

Os dois contraexemplos executaram apenas funções puras. A leitura da ficha, Function, consulta de inscrições e relatório foi estática. Não houve transação Firestore, emulador de Storage, Pix ou provedor de pagamento nesta passagem. O bloqueio pós-cobrança foi localizado na porta de edição; não representa auditoria de todas as portas administrativas de preço.
