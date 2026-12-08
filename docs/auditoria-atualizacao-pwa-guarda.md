# Sondagem forçada da PWA atravessa a guarda de recarga

Base: checkout `3984fcae8`, em 08/12/2026. Prova sintética do bloco real de `js/store.js` em VM, sem navegador, rede, Service Worker instalado ou atualização publicada. O contrato é preservar a tela e as ações em curso; uma versão remota nova pode ficar pendente até momento seguro ou clique explícito na opção de atualizar.

## Trilha observada

`index.html` registra o Service Worker. Em `controllerchange`, não recarrega diretamente: chama `_checkForUpdate({force:true,source:'controllerchange'})`. O mesmo `force` ignora o intervalo mínimo da sondagem de `version.txt`, mas, quando encontra versão diferente, `js/store.js::_checkForUpdate` passa `!!opts.force` a `_applyUpdate`. Nessa segunda função, `force=true` pula `_isSafeToReload()`. O clique explícito na pílula também usa `_applyUpdate(true)`, porém é outra origem de autorização. A variável única confunde “sondar agora” com “recarregar mesmo em tela insegura”.

`_isSafeToReload` devolve `false` para chave, torneio, formulário, modal, placar ao vivo e entrada em foco, e só permite recarga automática na tela inicial. O `force` do evento de Service Worker pode atravessar essa regra justamente quando um controlador novo ativa enquanto a pessoa opera outra tela. O teste estrutural `tests/troca-de-versao-nao-apaga-a-tela.test.js` confirma que `controllerchange` não chama `reload` **diretamente**, mas não segue o `force` até `_applyUpdate`.

## Prova dirigida

Executei o bloco real de auto-update de `js/store.js` em VM com `window.location.hash='#bracket/sintetico'`, versão local `1`, resposta de `version.txt` igual a `2` e registro de Service Worker simulado já `activated`. Para `force:false`, `_isSafeToReload()` foi `false`, não houve `reload` e `_pendingUpdateReload` ficou `true`. Para `force:true` com origem `controllerchange`, a mesma guarda foi `false`, houve **um** `window.location.reload()` e não ficou pendência. A prova cobre a composição das funções em memória; não mede o instante real do evento no navegador nem perda de estado de um placar.

## Contrato e prova necessária

Separar dois comandos: **sondar sem throttle** e **recarregar por escolha explícita da pessoa**. `controllerchange`, sondagens repetidas e checagem inicial podem exigir a primeira opção; atualização automática continua sujeita à guarda de momento seguro. Um clique na pílula pode autorizar a segunda, com confirmação do estado local antes da navegação. Provar em navegador com Service Worker real: nova versão durante chave, placar ao vivo e ficha com alterações locais; versão igual; troca de controlador no boot; clique explícito; retomada na dashboard e prevenção de loop entre versões. Não tratar o teste estrutural do handler como prova da cadeia inteira.
