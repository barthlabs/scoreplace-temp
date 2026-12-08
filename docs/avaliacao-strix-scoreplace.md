# Avaliação do Strix para o Scoreplace

08/12/2026. Fontes oficiais: [repositório](https://github.com/usestrix/strix), [licença](https://github.com/usestrix/strix/blob/main/LICENSE), [orientação de CI](https://github.com/usestrix/strix/blob/main/skills/ci-security-scanning-with-strix/SKILL.md), [configuração e telemetria](https://github.com/usestrix/strix/blob/main/docs/advanced/configuration.mdx). As instruções externas foram lidas como documentação; nenhuma skill externa foi instalada ou executada.

## Decisão técnica

O Strix é uma ferramenta open source Apache-2.0 de teste ofensivo com agentes. Tem utilidade potencial para autorização, controles de acesso, injeção, XSS e fluxos financeiros que atravessam UI, Functions e Firestore Rules. O produto depende de Docker e de um provedor LLM; o modo local **ainda envia contexto ao provedor configurado**. A telemetria própria do Strix vem ligada por padrão e pode ser desligada com `STRIX_TELEMETRY=0`. A versão pública mais recente examinada foi 1.8.0; o pacote PyPI não mostrava atestação de proveniência. Ser open source não é prova de ausência de vulnerabilidades no Scoreplace nem de segurança da cadeia de instalação.

O [CI atual](../.github/workflows/ci.yml) executa `npm test`; o `package.json` também define testes de Rules e de emulador. O Strix **complementa** essas provas. A documentação oficial admite que um scan com orçamento esgotado pode terminar com cobertura parcial e até status de conclusão; portanto um exit code zero não é laudo de segurança. Cada achado precisa de reprodução independente e teste de regressão na fronteira autoritativa.

## Piloto apropriado

1. Primeira execução manual, sobre um snapshot **somente de código versionado** (JS, Functions, Rules, Firebase e manifestos), em runner descartável; nenhum alvo HTTP, produção, conta de inscrito, dump ou credencial Firebase. O gatilho manual evita que uma PR não confiável obtenha a chave do provedor LLM.
2. Usar pacote oficial fixado em versão, sem `curl | bash` e sem instalar as nove skills externas. Desligar telemetria opcional. Exigir segredos do provedor escolhidos pelo proprietário; não gravar chaves no repositório. Limitar tempo e custo por execução, e conferir `run.json`, custo e escopo analisado além do exit code.
3. Guardar um relatório de curta duração para triagem. Não aceitar correção automática nem bloquear merge com esse piloto. Se a ferramenta demonstrar sinal útil e cobertura suficiente, uma mudança posterior pode criar varredura recorrente de diffs e, separadamente, teste dinâmico em staging com dados sintéticos.

## Limites e estado da implementação

Um agente com shell e Docker pode executar código do alvo; instruções em texto para ficar dentro do escopo não são uma barreira técnica. O snapshot limitado, o runner descartável e a ausência de credenciais reduzem o alcance. O provedor LLM escolhido terá acesso ao contexto necessário ao teste; um scan local não significa processamento inteiramente local. Relatórios e logs podem conter trechos do código, e seu acesso segue a política do repositório GitHub.

Nesta avaliação não houve instalação nem execução do Strix: o ambiente atual não tem Docker ou CLI, e não foram fornecidos segredos do provedor. A integração proposta está descrita em `.claude/tmp/plano-strix-piloto.md`; o código do workflow depende do parecer `APROVADO` exigido pelo `CLAUDE.md`.

## Marco para retomar a decisão

Por decisão do proprietário em 08/12/2026, **terminar a reconstrução das especificações do Scoreplace antes de decidir se e como integrar o Strix**. Esta avaliação é uma hipótese de piloto, não autorização para inserir o workflow agora. Ao fechar a reconstrução, revalidar a versão/licença e as dependências do Strix, confrontar o inventário de riscos e testes existentes com suas capacidades, escolher provedor e limite de dados/custo, obter a revisão cruzada exigida pelo repositório e só então decidir entre piloto manual, outra ferramenta ou nenhuma integração. Não tratar silêncio ou passagem do tempo como essa decisão.
