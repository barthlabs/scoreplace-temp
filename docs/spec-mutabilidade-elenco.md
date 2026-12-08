# Mutabilidade do elenco e elegibilidade esportiva

**Estado:** contrato alvo reconstruído em 08/12/2026 a partir das portas atuais e das decisões registradas. Não é afirmação de que todos os caminhos já o implementem. Não define ordem de telas nem autoriza migrar torneios reais.

## Distinções que o produto precisa manter

Uma inscrição responde **quem tem vínculo com o torneio, categoria e obrigação financeira**. O elenco materializado responde **quem ocupa vaga esportiva**. Grupo, confronto, resultado e classificação registram **fatos históricos**. Elegibilidade para a próxima rodada/fase responde **quem ainda pode receber uma vaga futura**. Essas quatro fotografias se relacionam por identidade estável, mas uma mudança em uma delas não pode ser presumida nas outras.

O organizador escolhe o formato, a formação de duplas, quem pode formá-las e, nas transições previstas, o destino de pessoas inativas ou com W.O. Integridade de resultado, identidade histórica e coerência entre vaga e jogo são invariantes do sistema, não toggles para permitir apagar fatos publicados. Uma fase posterior pode formar duplas novas a partir de classificados: sua janela e pool pertencem à **regra dessa fase**, não à edição irrestrita do elenco inicial.

## Matriz de decisões e efeitos alvo

| Situação da pessoa e fato existente | Comando comum permitido | Efeito que precisa ser explícito |
| --- | --- | --- |
| Convite pendente, sem dupla constituída | Cancelar ou recusar convite por autorizado | Remover proposta e avisar; não alterar inscrição, jogo ou resultado. |
| Inscrição em espera, sem vaga esportiva | Sair da espera ou retirar inscrição conforme autoridade | Liberar posição e vínculo; conciliar parceiro, cobrança e recibo sem tocar fato esportivo inexistente. |
| Inscrição confirmada, ainda não alocada em grupo/jogo | Retirar, trocar categoria ou formar/desfazer dupla quando regra da etapa permitir | Recalcular vaga e parceiro na mesma transação; conferir cobrança e identidade. Chave em rascunho exige revalidação antes de publicar. |
| Pessoa já alocada em grupo ou jogo | Desativar, registrar W.O. ou substituir por comando próprio, conforme formato | Preservar a identidade da vaga histórica. Declarar elegibilidade futura, parceiro, agenda, presença e comunicação; não apagar o inscrito da fotografia esportiva já usada. |
| Jogo publicado ou concluído | Corrigir o fato por operação de revisão com autoridade e recibo | Revisar confrontos dependentes, classificação, títulos e avisos no mesmo contrato; preservar auditoria do valor anterior. Saída e edição comuns não reescrevem o passado. |
| Transição para fase seguinte | Organização decide entre as opções oferecidas pela regra de fase | Corte usa elegibilidade atual além da colocação histórica. Pontos passados continuam no histórico, mas não autorizam pessoa inativa a ganhar confronto novo. |
| Torneio encerrado | Comandos de correção/reabertura com origem explícita | Convites, formação, desfazimento e retirada comum não alteram a estrutura concluída. Revisão decide efeitos em `finishedAt`, títulos e derivados. |

O bloqueio é por **fato e alvo**, não simplesmente por `status` global: uma pessoa na espera pode sair após o sorteio enquanto outra já ocupa um jogo; uma fase futura ainda não materializada pode admitir formação específica. O servidor deve reler a mesma fotografia que decide a escrita, identificar UID/ID manual e categoria, e devolver recibo com operação e efeito. Nome de torneio, nome de pessoa e modelo não selecionam regra.

## Elegibilidade do substituto

A [comparação das portas atuais](auditoria-elegibilidade-substitutos-portas.md) mostra pools e guardas diferentes. A regra da etapa precisa declarar de onde pode vir o substituto (espera, folga ou outra fonte autorizada), a ordem de chamada, a condição de presença, as restrições de categoria/proporção e o efeito em pontos. A autoridade para escolher ou colocar diretamente é independente dessa elegibilidade. O servidor deve refazer a decisão no estado fresco e impedir UID repetido em posições de um mesmo grupo ou alocação incompatível na rodada; o passado disputado continua atribuído a quem jogou. Esses campos são decisões a formalizar na configuração, não uma afirmação de que a ficha atual já os oferece de ponta a ponta.

Quando a organização confirma uma pessoa específica, a identidade efetivamente colocada deve ser a mesma do pedido; indisponibilidade posterior requer recusa e nova escolha. A [sonda da opção obsoleta](auditoria-escolha-substituto-obsoleto.md) mostrou a pendência de uma candidata resolvida com outra pessoa porque o motor caiu no primeiro nome elegível da fila. Essa pós-condição é estrutural e não deve depender da política de prioridade da fila.

## Divergências medidas que motivam o contrato

- [Formação e desfazimento de duplas](spec-formacao-duplas.md): convite em torneio encerrado alcançou o gravador simulado; núcleos aceitam desfazer dupla depois de final decidida. Cancelar proposta é operação distinta.
- [Autosaída após sorteio](auditoria-desinscricao-apos-sorteio-canonico.md): legado desativa e preserva a vaga; `withdraw` canônico remove a inscrição do elenco projetado com o jogo ainda referenciando a pessoa.
- [Remoção administrativa](auditoria-remocao-administrativa-apos-jogo.md): núcleo legado retira pessoa de `participants` após final decidida e deixa o jogo referenciá-la.
- [Inativos e W.O. entre fases](auditoria-inativos-wo-elenco-canonico.md) e [elegibilidade seguinte](auditoria-elegibilidade-inativos-proxima-fase.md): `remove` canônico é barrado; o corte atual pode recolocar pessoa inativa com pontos históricos na próxima chave.
- [Atribuição de categoria](auditoria-atribuicao-categoria-apos-sorteio.md): lote canônico recusa após jogo; porta legada chegou ao escritor simulado com categoria do inscrito alterada e jogo anterior intacto.
- [Substituição canônica](auditoria-substituicao-grupo-historico.md): a porta explícita preserva jogo concluído e altera futuro, mas `patchTree` mudou membros de grupo da fase passada na sonda, mantendo jogo e classificação congelada com a identidade anterior. `projectStandings` aplicou evento da fase seguinte a um grupo antigo sem `phaseIndex`; com índice explícito, `eligibleRows` filtrou pela fase atual e ocultou o vencedor histórico. Falta definir se a lista do grupo é histórica ou ocupação atual versionada e usar a fase consultada em toda a classificação.
- [Substituição direta da Liga](auditoria-substituicao-direta-liga-candidato.md): o motor aceitou como substituto alguém já ativo no mesmo grupo, ausente da espera, e produziu duas vagas com o mesmo UID. A callable resolve candidatos também em `participants` e não verifica disponibilidade nesse ponto. O guard de placar de `_rewriteSlot` preservou jogo concluído; a linha de classificação congelada passou ao novo UID com os pontos anteriores. Falta validação da origem/ocupação e separação entre autoria histórica e posição herdada.
- [Ocupação de placeholder](auditoria-placeholder-jogo-concluido.md): a porta legada aceita uma pessoa da espera e troca o rótulo em todos os jogos sem conferir resultado. Com final concluída sintética, o handler entregou ao gravador `p1` novo e `winner` antigo. Falta gate por fato esportivo e comando específico de revisão.

Cada prova tem alcance próprio nos documentos vinculados. O conjunto demonstra ausência de um contrato uniforme; não demonstra que todas essas transações foram persistidas em produção.

## Critério de aceitação

Testar a matriz por comando, autoridade, status de inscrição, alocação e fato esportivo, com dois IDs sintéticos de torneio e identidade estável. Em cada caso: resultado da callable, documentos `registrations`, projeção `participants`, grupos e jogos físicos, histórico de placar, classificação, parceiro, cobrança, `memberUids`, outbox e recibo. Repetir pedido e simular concorrência entre leitura e gravação. A prova integrada deve usar emulador e incluir legado, canônico e sandbox; UI e modelos devem refletir a mesma regra após reabrir. Até essa prova, cada linha acima é especificação alvo, não funcionalidade declarada pronta.
