# Atualização nativa: política, bundle, loja e operação segura

Leitura do commit `00f164a9a` em 07/12/2026. Esta passagem reconstrói o contrato de atualização dos apps iOS e Android. Os valores da política são declarações do repositório; não provam disponibilidade nas lojas, adoção pelos usuários nem qual binário está instalado.

## Estados e autoridades observados

| Fronteira | Comportamento encontrado | Prova e limite |
| --- | --- | --- |
| Política | `native-update-policy.json` declara mínimo `2.3.27` para cada plataforma, datas de disponibilidade/validação em 10/09/2026 e exigência em 17/09/2026. `NativeUpdatePolicy.validate` exige schema, versões e sete dias entre o maior dos dois primeiros marcos e a exigência. | A validação é sintática e cronológica. Não consulta Apple, Google ou aparelho para confirmar as datas declaradas. |
| Comparação no app | `js/native-update.js` só inicia em `ios`/`android`; lê política válida do cache, busca cópia nova sem cache e compara `window.SCOREPLACE_VERSION` do JS que roda. Falha de rede ou política inválida conserva a última válida. | O número comparado é o **JS embarcado**, não diretamente a versão do binário nativo. O verificador de corte compara ambos antes de um release, se o bundle local estiver presente. |
| Apresentação | Antes do prazo, versão abaixo do mínimo recebe aviso dispensável. Depois, recebe diálogo modal sem botão de adiamento; `render` consulta `_isSafeToReload` e só o mostra na tela inicial, fora de placar/formulário. Se `SP_LOJAS[plataforma].on` ou URL faltar, não cria um novo aviso/diálogo. | É uma barreira na interface, não uma autorização do servidor. O ramo visual tem teste Chromium no repositório, mas não foi reexecutado nesta auditoria. |
| Corte local | `scripts/check-nativo-pronto-para-corte.js` confere mínimo, prazo, versão dos projetos nativos, versão do JS embarcado e presença dos arquivos de atualização no bundle. | Neste checkout, `ios/App/App/public/js/store.js` e `android/app/src/main/assets/public/js/store.js` não existem. O verificador terminou com **exit 1** por “bundle não disponível para conferência” nas duas plataformas; logo, ele não certifica um corte agora. |

Executei o núcleo real com a política atual e data sintética 07/12/2026: `2.3.26` resultou em `required` em ambas as plataformas; `2.3.27` e `2.7.149`, em `none`. Isto prova apenas a decisão pura da política. O teste `tests/native-update-policy.test.js` contém casos para web inerte, aviso, tela segura, diálogo, offline e desativação, mas requer Chromium; uma execução anterior documentada em [reforma-etapas-3-4.md](reforma-etapas-3-4.md) falhou ao iniciar o navegador dentro da sandbox. Não trato essa execução histórica como teste desta passagem.

## Contrato a fechar

1. Separar **versão mínima de compatibilidade do JS**, **versão do binário instalado**, **disponibilidade da loja** e **política remota em cache**. O mínimo só pode virar exigência após prova do bundle correspondente e acesso real ao caminho de atualização em cada plataforma.
2. Declarar a escolha operacional quando a política exige atualização mas a loja está desligada ou a URL está ausente. O código atual não apresenta o diálogo nesse estado; isso evita um bloqueio sem saída, mas também deixa o mínimo sem efeito visual. Essa consequência precisa ser parte explícita da política.
3. Preservar operação em andamento: aviso ou exigência aparece ao voltar à tela segura; qualquer incompatibilidade realmente perigosa entre cliente antigo e servidor deve ter resposta de servidor própria, sem depender do modal do app.
4. Provar o ciclo em builds instaláveis e dispositivos: versão abaixo/igual/acima do mínimo, política nova/inválida/offline, partida ativa, retorno à tela inicial, loja indisponível, atualização instalada e versão antiga ainda ativa. Registrar qual bundle foi distribuído; o arquivo fonte atual não substitui essa prova.

Nenhum bundle foi gerado, nenhum mínimo foi alterado e nada foi publicado nesta auditoria.
