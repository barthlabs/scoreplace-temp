# Indicadores da organização: pessoa, inscrição e escopo da identidade

Passagem dirigida em 08/12/2026, sem dados reais nem alteração de produto. A unidade de cada indicador é decisão de domínio, não consequência do formato do array `participants`.

A [passagem sobre resumos e carregamento](auditoria-indicadores-resumos-carregamento.md) encontrou uma falha anterior às duas contagens abaixo: o feed normal entrega documentos leves sem `participants`, e o modal mostra zero até que torneios sejam abertos. Tratar as divergências desta página depois de fixar a fonte e a completude do agregado.

## Caminho localizado

`js/views/tournaments-analytics.js::_showPlayerStats` inclui `_buildOrganizerAnalyticsForModal` na ficha própria. O bloco exige UID da conta visualizada igual ao atual, pelo menos dois torneios elegíveis e `organizerUid`/`creatorUid` igual ao UID. O leitor `_statsEligibleTournaments` determina quais torneios entram; sua abrangência ainda precisa de prova integrada. `index.html` carrega o módulo. `js/views/dashboard.js::_buildAnalyticsSection` contém uma cópia da lógica, mas a busca de referências no JavaScript localizou apenas sua definição; portanto não a trato como painel em uso.

No modal, `total` conta torneios; `uniqueCount` une as chaves de `_participantIdentityKeys(p)` entre todos eles; `avgParts` soma `tour.participants.length` e divide pelo número de torneios. `js/domain/participant-identity.js::participantIdentityKeys` retorna `uid:<uid>` ou `manual:<manualParticipantId>` por pessoa da entrada. UID tem escopo global; ID manual de uma inscrição não prova que pessoa de outro torneio é a mesma. `functions/tournament-import-core.js::individualId` calcula ID do slot apenas com categoria e ordinal, sem ID do torneio.

## Contraexemplos executados

Executei em VM o domínio gerado e o corpo real de `_buildOrganizerAnalyticsForModal`, com `AppStore` sintético e helpers de desenho substituídos somente para extrair cartões:

| Dois torneios do mesmo organizador | Cartões observados | Divergência |
| --- | --- | --- |
| Uma inscrição individual por torneio, pessoas diferentes com mesmo ID manual | `Participantes Únicos: 1`, `Média por Torneio: 1` | A união por `manual:<id>` entre torneios funde duas pessoas. O importador pode gerar essa igualdade para mesma categoria e ordinal. |
| Uma dupla por torneio, quatro UIDs distintos | `Participantes Únicos: 4`, `Média por Torneio: 1` | A média mede entradas do elenco; cada entrada da amostra tem duas pessoas. |

O primeiro cenário usa ID manual igual para isolar a regra de junção. `individualId` mostra um produtor concreto dessa igualdade; não executei dois imports completos. O segundo confirma que o resolvedor reconhece as quatro pessoas, embora a média conte duas entradas. `parts.length` também inclui lacunas nulas ignoradas pelo laço de identidades; isto vem da leitura do código, não de terceira prova executada.

`Mês Mais Ativo` usa `createdAt || startDate`: mede mês de criação quando presente e mês de início na ausência. Não há unidade temporal única; `new Date` e `getMonth` aplicam fuso local. A política precisa especificar evento e fuso. Os gráficos de formato usam `_formatLabel(tour)`, rótulo derivado da configuração; não identifiquei seleção por nome de torneio nesta passagem.

## Contrato a decidir e implementar

1. **Pessoas únicas:** UID autenticado pode ser unido entre torneios. ID manual só identifica pessoa dentro do torneio, salvo vínculo comprovado por outra autoridade. Para o agregado, chave provisória segura é `torneio + manualParticipantId`.
2. **Média de participantes:** decidir entre pessoas inscritas e entradas/duplas. O rótulo atual exige slots de pessoa válidos por torneio; se a intenção for duplas, o rótulo deve dizê-lo. Definir inclusão de espera, retirados e vagas sem pessoa.
3. **Mesmo universo:** total, únicos, média e gráficos devem usar a mesma lista de torneios, com filtros de visibilidade e ciclo de vida explícitos. Separar ausência de dado, zero e elenco não hidratado.
4. **Mês:** escolher criação ou início, fuso e desempate; não misturar datas sem indicação no rótulo.

Nível **P** para os dois cartões reproduzidos em memória com funções reais. Nível **T** para a ligação do modal, a cópia sem chamada localizada e o produtor do ID de importação. Sem navegador, Firestore, import completo ou censo real. Uma correção deve provar UID repetido entre torneios, duas pessoas manuais com mesmo ID em torneios distintos, dupla, inscrição sem identidade e status escolhidos.
