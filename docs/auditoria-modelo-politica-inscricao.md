# Modelo de torneio e política financeira da inscrição

Base: commit `013d38c6a`, 08/12/2026. Esta passagem examina a reutilização da **configuração** de inscrição; não lê pagamentos nem torneios reais. Valor da inscrição, taxa repassada, meios de recebimento, obrigação de uma pessoa e contrato de cobrança do torneio são fatos diferentes.

## Cadeia observada

| Fronteira | Comportamento do código |
| --- | --- |
| Ficha de criação/edição | `js/views/create-tournament.js::_readRegistrationSettings` monta `source`, `pricing` único ou por categoria, `passServiceFeeToParticipant` e `paymentMethods`. A edição de um torneio existente restaura esses controles de `t.registrationSettings`; um novo começa com origem Scoreplace, preço único e inscrição gratuita. Ao salvar um torneio novo, a ficha envia `registrationSettings`. |
| Servidor | `functions-autodraw/tournament-create.js` valida `registrationSettings` com `registration-settings-core.validate`. Origem externa ou inscrição paga inicia com `status:'closed'`; uma inscrição gratuita pelo Scoreplace começa aberta. A política de cobrança e o estado financeiro seguem contratos próprios em [cobrança](spec-cobranca.md). |
| Salvar modelo pela ficha | `_saveCurrentFormAsTemplate` grava várias escolhas de inscrição, como modo, limite e lista de espera, mas seu objeto `template` não inclui `registrationSettings`. |
| Salvar modelo pela lista | `js/views/tournaments-organizer.js::_saveAsTemplate` também não inclui `registrationSettings`. |
| Aplicar modelo | `_prefillFromTemplate` não restaura origem, preço, repasse ou meios de pagamento. O caminho que reabre um torneio existente restaura esses controles, portanto a ausência é específica da reutilização como modelo. |

## Contraexemplo e alcance

Executei em VM o corpo atual de `_saveAsTemplate` com um torneio **sintético** de preço único de 2.500 centavos, taxa de serviço repassada e chave Pix fictícia. O objeto enviado a `_saveTemplate` não tinha `registrationSettings`. A ausência no escritor da ficha e no leitor do modelo foi conferida no código. Assim, salvar um modelo de torneio pago e aplicá-lo a uma ficha nova não preserva a decisão de cobrança; os controles novos partem do gratuito. A VM não executou a ficha, a callable nem Firestore. `tests/template-fmt2-canonical.test.js` verifica decisões esportivas do modelo, mas não cobre política financeira.

## Contrato a fechar

1. A projeção única de modelo deve separar política reutilizável (`source`, modo e valores de preço, repasse) de dados vinculados à conta ou ao evento (chave Pix, URL de pagamento, aceite de termos, débitos, recibos e contrato de cobrança). **Não copiar chave Pix ou URL automaticamente**: o destinatário pode ser outro organizador. Decidir se valores e repasse também exigem confirmação expressa na nova ficha.
2. Ao aplicar o modelo, apresentar a política pretendida e sinalizar cada decisão financeira pendente. Não assumir “gratuito” nem cobrar com dados de recebimento de outro evento sem confirmação. Origem externa deve continuar incompatível com preço no Scoreplace.
3. Revalidar preço por categoria contra as identidades/categorias atuais, inclusive renomeações e categorias ausentes. O vínculo por rótulo existente está descrito no [contrato de categorias](contrato-identidade-categoria-configuracao.md); copiar o mapa antigo sem remapeamento pode trocar valor ou invalidar a criação.
4. Provar com dois IDs sintéticos: origem paga → modelo por ambas as entradas → ficha → criação validada → status inicial, valor cotado e regras de abertura. Repetir para gratuito, externo e preço por categoria; conferir que obrigações, aceites e meios privados não atravessam. A criação nova deve gerar seu próprio contrato financeiro quando aplicável.
