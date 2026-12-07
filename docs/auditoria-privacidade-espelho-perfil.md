# Privacidade da ficha e espelho público: divergência reproduzida

Leitura do commit `123a9c952` em 07/12/2026. Este documento registra o contrato observado; não aprova a política de exposição nem altera código ou dados reais. A entrada do domínio está em [spec-perfil-estatisticas.md](spec-perfil-estatisticas.md).

## Intenção, portas e leitores

A interface em `js/views/auth.js` apresenta `statsVisibility` como escolha de quem vê desempenho e conquistas **na ficha de jogador**. `functions/profile-presence-core.js` aceita `public`, `friends` e `private`. Em `firestore.rules`, `matchHistory`, `trophies` e `milestones` permitem o dono e, para terceiros autenticados, aplicam `statsVisibleToCaller`. Ausência de preferência assume `public`.

O gatilho `espelhoDoPerfilPublico` em `functions/index.js` projeta `users/{uid}` para `usersPublic/{uid}` usando a allowlist de `functions/perfil-publico-core.js`. A Rule do espelho permite leitura por **qualquer conta autenticada**, sem consulta a `statsVisibility` ou à amizade. A projeção inclui `birthDate`, `_rankStats`, `_trophyIds` e `xpSnapshot`, mas não inclui `statsVisibility`. `js/trophies.js` lê os contadores e XP do espelho para o ranking entre amigos; `js/views/trophies-view.js` lê os IDs para comparação de troféus. Esses leitores limitam a interface a amigos; a Rule do documento não impõe esse limite.

| Dado/porta para terceiro autenticado | `public` | `friends` sem prova | `private` | Autoridade observada |
| --- | --- | --- | --- | --- |
| `users/{uid}` inteiro | Negado | Negado | Negado | Rule do perfil privado, salvo exceção legada de ID igual ao e-mail do token |
| `matchHistory`, `trophies`, `milestones` | Permitido | Negado | Negado | `statsVisibleToCaller` nas Rules; amigo comprovado tem acesso na coluna `friends` |
| `usersPublic/{uid}` com `_rankStats`, `_trophyIds`, `xpSnapshot`, `birthDate` | Permitido | Permitido | Permitido | Rule do espelho, independente da preferência |
| Resultado físico de torneio | Conforme visibilidade do torneio | Conforme visibilidade do torneio | Conforme visibilidade do torneio | Política do torneio, não `statsVisibility` |

## Contraexemplo sintético

Execução local de `perfilPublico` com perfil fictício: `statsVisibility: 'private'`, `birthDate: '1980-01-01'`, `_rankStats: {casualMatchesPlayed: 8, tournamentWins: 2}`, `_trophyIds: ['trofeu-sintetico']`, `xpSnapshot: 140`, `email: 'privado@example.invalid'`.

Resultado: o espelho reteve data de nascimento, contadores, ID de troféu e XP; excluiu e-mail e a própria preferência. `espelhoPrecisaMudar` devolveu `false` ao trocar somente `statsVisibility: 'public'` por `'private'`. Assim, a preferência atual não altera os campos do espelho nem provoca sua regravação. Essa é prova do núcleo puro; a exposição a outra conta é inferida diretamente da Rule `usersPublic`, ainda sem execução do emulador nesta passagem.

## Autoridade dos resumos

`_rankStats` está em `serverOwnedProfileFields()` e não pode ser alterado por `allow update` do dono. `_trophyIds` e `xpSnapshot` não constam de `privilegedUserFields()` nem de `serverOwnedProfileFields()`; a Rule permite ao dono atualizar os demais campos do próprio perfil. Portanto, a leitura estática indica uma porta de escrita direta nesses dois campos, que o gatilho espelharia. Falta a prova comportamental no emulador, inclusive para verificar se outra regra ou forma concreta da requisição muda esse resultado. A existência de escritor normal no servidor não basta para autenticar um valor lido no espelho.

## Decisões de especificação pendentes

1. Definir o alcance exato de `statsVisibility`: somente ficha detalhada ou também resumos, comparação, ranking e XP. O texto atual da interface restringe a promessa à ficha, mas o mesmo desempenho reaparece em superfícies públicas; essa relação precisa ser explícita.
2. Definir quais campos de `usersPublic` qualquer autenticado realmente precisa ler. O desempate por idade citado no código não demonstra necessidade de distribuir a data bruta de nascimento. Identificar o leitor e a alternativa de cálculo autoritativo antes de mudar a projeção.
3. Declarar `_trophyIds` e `xpSnapshot` como derivados do servidor ou como campos editáveis, segundo seus usos efetivos. Se forem derivados, a proteção deve cobrir a escrita e a recomposição após correções/fusões.
4. Caso a preferência passe a modificar a projeção, incluir a preferência na condição de atualização do gatilho, cobrir transições entre os três estados e testar o efeito em perfis legados. Mudar só a allowlist deixaria espelhos antigos defasados.

## Verificação e limite

O contraexemplo acima executou o núcleo localmente. As Rules e os leitores foram inspecionados estaticamente. A prova de autorização cruzada e escrita direta exige duas contas no emulador Firestore; não foi realizada aqui. Nenhum perfil real foi consultado e nenhuma mudança no produto foi publicada.
