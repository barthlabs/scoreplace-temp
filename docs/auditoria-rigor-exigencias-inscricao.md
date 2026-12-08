# Rigor e exigências de perfil na inscrição

Base: commit `37e0a1d78`, 08/12/2026. Leitura de código e execução do decisor canônico com dados sintéticos; nenhuma inscrição real, Firestore ou Rule foi acionado. Esta auditoria separa o nível geral (`rigor`/`enrollmentRigor`) dos quatro toggles `rigorRequire` (gênero, nível, idade e histórico do Letzplay).

## Caminhos observados

| Elo | Comportamento localizado |
| --- | --- |
| Configuração | A ficha oferece `casual`, `moderado` e `oficial`, com quatro toggles fora do casual. Na criação/edição, grava `rigor` e `rigorRequire`; ao reabrir torneio existente, restaura ambos. A porta de criação permite `rigorRequire.history` como configuração, e a edição inclui os dois campos. |
| Tela de inscrição | `_checkEnrollmentEligibility` lê os toggles. Se faltar um campo selecionado, bloqueia no oficial ou avisa no moderado. Para histórico, procura `letzplayImport` ou `letzplayHandle` no perfil. A função é chamada no fluxo de inscrição da própria tela, portanto atua como pré-checagem do cliente. Há também guardas antigas por gênero/idade derivados das categorias. |
| Servidor canônico | `canonical-enrollment-core.decide` usa `enrollmentRigor` ou converte `rigor` para os valores internos. `category-eligibility-core.decideEnrollment` decide pelos **critérios das definições tipadas de categoria** e pelo perfil; nenhum dos dois lê `rigorRequire`. Os handlers de inscrição canônica chamam esse decisor com o torneio e o perfil fresco. |
| Modelos | Nem `_saveCurrentFormAsTemplate` nem `_saveAsTemplate` inclui `rigor` ou `rigorRequire`; `_prefillFromTemplate` também não os restaura. A ficha nova começa em `casual`, com toggles desmarcados. Um torneio oficial salvo como modelo não carrega essas escolhas para a nova instância. |

## Contraexemplo e alcance

Executei `functions/canonical-enrollment-core.js::decide` para uma categoria sintética `open` sem critérios, rigor `official`, perfil vazio e mesmo UID/ID sintéticos. Com `rigorRequire.history:false`, retornou `enrolled`, `approved` e `confirmed`; com `history:true`, retornou **o mesmo**. A prova mostra que o toggle não é guarda autoritativa nessa porta. Não prova comportamento de UI, chamada transacional, produção ou outros critérios; uma categoria tipada que declare `age`, `gender` ou `skill` tem verificação própria no servidor.

## Contrato a fechar

1. Definir a semântica de cada toggle e de cada rigor. “Histórico” pode significar apenas presença de @/importação ou compatibilidade verificada com uma regra objetiva; o texto atual da ficha e a pré-checagem do cliente só sustentam a primeira leitura. Sem esse contrato, não prometer validação esportiva automática do Letzplay.
2. Uma exigência que bloqueia inscrição deve ser validada na porta canônica, inclusive cliente antigo, acesso direto à callable, inclusão manual e reativação quando aplicável. O cliente pode antecipar a mensagem, mas não decidir sozinho. No moderado, falta definir se ausência de campo gera pendência de revisão ou apenas aviso; os critérios tipados hoje podem gerar `pending_review`, os toggles isolados não.
3. Reconciliar `rigorRequire` com critérios tipados por categoria e com disputa geral: exigência global não deve contrariar ou duplicar uma restrição por categoria sem precedência declarada. Ausência histórica, combinação oficial sem categoria e mudança após inscrições precisam de política de transição.
4. Os dois caminhos de salvar modelo devem preservar intenção de rigor e exigências editáveis, sem copiar perfis ou avaliações de pessoas. Provar origem → modelo → ficha → criação → inscrição em dois IDs sintéticos, com rigor casual, moderado e oficial, todos os toggles e perfis completos/incompletos.
