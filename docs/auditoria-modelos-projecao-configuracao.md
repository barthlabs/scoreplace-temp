# Auditoria da projeção de configuração para modelos

Base: commit `4fecbe91a`, 07/12/2026. Esta é uma medição histórica. Desde 10/12/2026, o envio do regulamento é permissão fixa da organização e dos árbitros confirmados; o campo de permissão citado abaixo é obsoleto e não pertence aos modelos. Um modelo é um ponto de partida editável na mesma ficha de criação/edição. Esta passagem compara os **campos de topo construídos** pelos dois comandos de salvar modelo; não declara equivalência esportiva integral nem autoriza alterar torneios existentes.

## Censo reproduzível dos escritores

O AST dos dois objetos `template` no código atual tem **81 campos na ficha** (`_saveCurrentFormAsTemplate`) e **32 na lista** (`_saveAsTemplate`). Os 32 nomes da lista também aparecem na ficha; **49 nomes só aparecem na ficha**. Ambos chamam `_f2TemplateCopy` para projetar `fmt2`; isso preserva a maioria das decisões esportivas internas, mas não iguala os campos externos.

| Grupo de decisões | Ficha | Lista | Consequência da diferença |
| --- | --- | --- | --- |
| Público da ficha | `isPublic`, `membersOnly`, `organizerOnly` | Nenhum dos três | Ao aplicar modelo salvo pela lista, `_prefillFromTemplate` não chama `_setVisibility`, pois o modelo não tem `isPublic`. Uma ficha nova nasce em “Geral”; um torneio de origem restrito não transfere sua escolha de visibilidade. |
| TV e regulamento | `tvLayout`, `tvScreens`, `tvResultVisibility`, `resultEntry`, `regulationUploadPolicy` | Só `tvResultVisibility` | Seleção de resultados sobrevive, mas disposição/telas da TV, quem lança resultado e permissão de envio do regulamento não. |
| Categorias e inscrição | Inclui `ageCategories`, `customCategories`, `excludedCategories`, lotação, espera, sorteio de vagas, chamada, inscrição tardia e regras de dupla mista | Inclui **idade** e **personalizadas**, além das categorias comuns e limites básicos; omite exclusões, espera e demais opções citadas | A documentação anterior que dizia que idade/personalizadas faltavam na lista estava desatualizada. As demais omissões continuam reais. |

| Operação e local | Inclui nomes e número de quadras, chamada, aquecimento, setup, duração e identidade completa do local | Número de quadras, duração e parte da localização | A lista não reproduz tempos, quadras nomeadas nem todos os atributos do local. |
| Visual e agenda | Inclui capa, logo, cores e tipografia; nenhum escritor inclui `scheduleWindow` | Não copia capa/logo/cores nem `scheduleWindow` | Visual da ficha é carregado como dado do evento, o que exige decisão de produto. Agenda reutilizável precisa de projeção própria: datas e plano materializado não são transplantáveis diretamente. |

Ambos os escritores copiam `combinedCategories` e `maxParticipantsByCategory`, mas nenhum copia `categoryDefinitions`. As referências por rótulo de limite, preço, agenda e regras esportivas exigem um contrato de identidade e associação ao reutilizar um modelo; ver [identidade transversal de categoria](contrato-identidade-categoria-configuracao.md).

O núcleo servidor `functions/own-library-core.js::normalizeTemplate` valida que o envelope seja JSON e tenha até 800 KiB, retira metadados de dono/ID, normaliza `tvResultVisibility`; a callable normaliza `tvLayout` se existir. Isso é proteção de armazenamento, **não** equivalência com a configuração de um torneio nem validação completa das 81 escolhas. Aplicar o modelo e salvar o novo torneio passa depois pela validação de criação.

## Contraexemplo e alcance

Foi executado em memória o corpo atual de `_saveAsTemplate` com um torneio sintético restrito (`membersOnly:true`), `regulationUploadPolicy:'participants'`, layout/telas de TV, `resultEntry`, categoria de idade e personalizada. O objeto enviado a `_saveTemplate` continha 32 chaves, preservou **idade** e **personalizada**, mas não tinha nenhuma das três flags de visibilidade, política de regulamento, layout/telas ou permissão de resultado. Isto prova a projeção da lista sob os stubs usados; não executa DOM, Firestore nem aplicação do modelo. O código de `_prefillFromTemplate` só restaura visibilidade se `tpl.isPublic` existe, e o formulário novo declara `tourn-visibility='public'`.

## Contrato alvo e prova necessária

1. Uma única projeção declarativa recebe a configuração efetiva, remove fatos do evento e atende os comandos “salvar modelo” da ficha e da lista. A escolha de cada campo tem semântica: reutilizável, dado próprio do evento, derivado ou plano materializado. Não basta copiar as 81 chaves indiscriminadamente.
2. O modelo aplicado deve mostrar na ficha as escolhas transportadas e as que exigem revisão. Nunca converter silenciosamente torneio restrito em geral, nem usar nome/ID do modelo como seletor de regra. Visibilidade pode exigir confirmação explícita na nova instância.
3. A agenda de modelo deve preservar apenas preferências reutilizáveis, com remapeamento de datas, categorias e quadras sujeito à revisão. `interleavedPlan`, jogos e horários publicados não entram.
4. Provar origem configurada → salvar por cada entrada → documento de modelo → pré-preenchimento → criação validada → comparação de configuração e consumidores, com dois IDs sintéticos. Cobrir especialmente visibilidade, resultado, regulamento, TV, inscrição, agenda e identidade visual.
5. `tests/template-fmt2-canonical.test.js` passou nesta passagem e prova campos internos de `fmt2` e alguns caminhos de template. Não cobre paridade dos 81/32 campos de topo nem o round trip completo. A diferença de chaves foi obtida por AST local e o contraexemplo da lista por VM; nenhuma operação real foi gravada.
