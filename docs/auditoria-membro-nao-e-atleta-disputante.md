# Membro de torneio não é necessariamente atleta disputante

Passagem dirigida em 08/12/2026, com objetos sintéticos e sem alteração de produto. O acesso a um torneio e a participação esportiva nele têm autoridades e estados diferentes.

## Caminho localizado

`js/views/persist-core.js::_computeMemberUids` inclui `creatorUid`, coorganizadores ativos, `participants`, `standbyParticipants` e `waitlist`. O campo é índice de relacionamento para consulta e leitura. `functions-autodraw/tournament-summary-core.js::summaryIndexFields` o leva ao resumo (ou acrescenta criador e administradores em visibilidades restritas). O resumo deliberadamente não leva `participants`.

Na ficha `js/views/tournaments-analytics.js::_showPlayerStats`, a participação é procurada primeiro em `t.participants`; se não houver correspondência, qualquer `_viewedUid` em `t.memberUids` vira `isParticipant`. Depois de constatar início ou fim do torneio, o código incrementa `stats.tournamentsPlayed`, adiciona nome, esporte e formato, e usa essa lista para “Torneios Disputados” e para a entrada de torneios do cartão LetzPlay. O fallback para `memberUids` também ocorre quando existe elenco completo e a pessoa não está nele; não é restrito aos resumos.

## Reprodução

Executei o trecho real de `_showPlayerStats` que constrói `stats`, junto com `_statsEligibleTournaments` e `buildSummary`, em VM. Um torneio sintético encerrado tinha `creatorUid='org'`, `participants=[{uid:'player'}]`, `waitlist=[{uid:'wait'}]` e `memberUids=['org','player','wait']`. A função retornou:

| Objeto da lista | Criador, fora do elenco | Atleta no elenco | Pessoa na espera |
| --- | ---: | ---: | ---: |
| Documento completo | 1 torneio disputado | 1 | 1 |
| Resumo derivado | 1 torneio disputado | 1 | 1 |

Só `player` estava no elenco. O resumo não contém elenco e depende inteiramente da chave de relacionamento; no completo, o fallback promove os outros dois mesmo após a busca no elenco falhar. O cenário não testa se uma espera pode permanecer após `finished` no ciclo de vida real; ele isola a semântica do predicado. O criador não inscrito basta para mostrar a divergência em qualquer estado de torneio aceito pelo contador.

`loadScoreplaceMatchHistory` consulta resultados oficiais e histórico casual para os números de partidas no painel persistente. Quando retorna, `_showPlayerStats` redesenha esse painel, mas acrescenta o rodapé calculado anteriormente a partir de `stats.tournamentsPlayed` e `tourListHtml`. Portanto a chegada do histórico não corrige a lista local de torneios disputados. Este último elo é leitura de código, sem execução do ciclo assíncrono no navegador.

## Contrato a decidir

- Definir “participou”, “inscreveu-se”, “ficou na espera” e “disputou” separadamente. A lista “Torneios Disputados” deve derivar de inscrição esportiva elegível ou de jogo oficial do UID, conforme a intenção aprovada; `memberUids` só prova relacionamento e permissão de leitura.
- Um resumo leve não tem evidência suficiente para decidir se um membro disputou. A fonte agregada deve carregar a participação com status e identidade corretos, ou exibir estado ainda não disponível. Não inferir participação da simples presença no índice.
- O histórico persistente pode ser fonte de jogos concluídos, mas não representa por si inscrições sem jogo. Reconciliar as duas no mesmo contrato antes de calcular quantidade, rótulo e lista.
- Casos de aceitação: criador que nunca jogou; coorganizador; atleta inscrito; pessoa na espera; desistente; atleta com jogo oficial e torneio indisponível na lista; resumo e completo do mesmo torneio.

Nível **P** para o predicado de participação e a contagem executados com funções reais em memória. Nível **T** para o rodapé, cartão LetzPlay e atualização assíncrona. Sem navegador, Firestore ou torneio real. Não concluo que vitórias/derrotas persistentes estejam erradas por este predicado; elas usam outra fonte após o carregamento.
