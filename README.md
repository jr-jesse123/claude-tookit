# claude-tookit

Marketplace de plugins para [Claude Code](https://code.claude.com/docs). Um único
repositório que guarda vários plugins — cada um com qualquer combinação de
skills, agents, commands, hooks e MCP servers.

## Instalar

```
/plugin marketplace add jr-jesse123/claude-tookit
/plugin install code-review@jr-claude-toolkit
/plugin install mutation-testing@jr-claude-toolkit
/plugin install devops-tools@jr-claude-toolkit
/plugin install jev-code@jr-claude-toolkit
/plugin install typesafe@jr-claude-toolkit
/plugin install lavish@jr-claude-toolkit
/plugin install execution-router@jr-claude-toolkit
/plugin install knowledge@jr-claude-toolkit
/plugin install ui-evidence@jr-claude-toolkit
/plugin install ui-verify@jr-claude-toolkit
/plugin install review-tooling@jr-claude-toolkit
/plugin install course-builder@jr-claude-toolkit
```

Depois de instalado, tudo fica sob o namespace do plugin:
`/code-review:quick-review`, `/devops-tools:deploy-check`, `@devops-tools:...`.
O prefixo é obrigatório e não dá para remover.

Para atualizar quando este repo mudar:

```
/plugin marketplace update jr-claude-toolkit
```

### Auto-instalação neste repo

Este repositório consome os próprios plugins: `.claude/settings.json` registra o
marketplace via `extraKnownMarketplaces` e habilita todos os plugins via
`enabledPlugins`. Ao abrir o repo no Claude Code e confiar na pasta, ele
oferece instalar o marketplace e os plugins automaticamente — sem rodar
`/plugin install` na mão.

Nota: mesmo aqui os plugins rodam da cópia em `~/.claude/plugins/cache`, não
desta pasta (veja [Desenvolver localmente](#desenvolver-localmente) para iterar
sem reinstalar).

## Plugins

### `code-review`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/code-review:quick-review` | Revisa as mudanças não commitadas: correção, edge cases, sobras de debug, contratos quebrados, testes faltando. |
| skill | `/code-review:pr-tour` | Tour guiado de um PR ou branch antes de revisar: narrativa de como as mudanças se conectam (com diagramas Mermaid quando ajudam, inclusive múltiplos cortes/zooms), grupos independentes separados, seção de **contratos** quando o diff cria, muda ou remove uma promessa que outro código consome (tipos/interfaces, eventos, endpoints, schemas — delta da promessa citado na linguagem do contrato — antes→depois quando os dois lados existem; contrato novo não tem antes, removido não tem depois —, veredito de compatibilidade com direção, e raio de alcance incluindo consumidores *fora* do diff), e ordem de leitura com o motivo da posição e o foco de cada arquivo. Não aponta bugs — orienta. Com `--html`, o mesmo tour vira uma página aberta no Lavish (veja abaixo). |
| skill | `/code-review:plan-tour` | O espelho do `pr-tour` no tempo: aterra um plano de implementação no código real *antes* de codar. Explora o terreno que o plano toca, narra como funciona hoje e como o plano o transforma, pinta o delta prospectivo em Mermaid (existente esmaecido, ⊕ para o que vai nascer, ⊖ para o que vai sair — um ou mais diagramas, cada um respondendo uma pergunta diferente, como no `pr-tour`), nomeia os contratos que o plano vai criar, mudar ou remover (promessa de hoje citada do código → promessa planejada, compatibilidade, raio de alcance — consumidores que o plano não menciona viram discrepância), e reporta discrepâncias factuais plano-vs-código ("o plano assume X; o código mostra Y", sempre com citação) mais as perguntas que o plano deixou em aberto. Não planeja nem implementa — orienta. Também aceita `--html`. |
| skill | `/code-review:review-domain-alignment` | Revisa uma feature, bug, plano ou diff contra o compromisso do negócio. Expõe decisões implícitas, garantias da solução completa e limitações com aceite pendente, com evidências e exemplos de comportamento. |
| agent | `code-review:security-reviewer` | Subagente que audita injection, authn/authz, segredos, path traversal, desserialização e cripto. Só lê — nunca edita. |
| agent | `code-review:mapper` | Subagente do `pr-tour` para diffs grandes (>~20 arquivos ou vários grupos independentes): um mapper por grupo, em paralelo, em Sonnet. Traça o grafo de chamadas do grupo, cita os deltas de contrato verbatim com raio de alcance via Grep e devolve um mapa estruturado — só fatos. Narrativa, escolha/pintura de diagramas e vereditos de compatibilidade ficam na sessão, no modelo cheio: coleta delega bem, julgamento não. Em diff pequeno o tour segue inline, sem agente. |

Os dois tours compartilham as convenções de pintura (o `plan-tour` lê os
`examples/` do `pr-tour` dentro do plugin) e fecham um ciclo: o `plan-tour`
pinta o delta *prometido* e, depois da implementação, o `pr-tour` pinta o
delta *entregue* — dá para comparar os dois no fim. Fluxo típico:
plano → `plan-tour` → (ajusta o plano se houver discrepância) →
implementação → `pr-tour`.

**Modo `--html` (Lavish).** `/code-review:pr-tour 123 --html` (ou
`plan-tour … --html`) faz o mesmo mapeamento e o mesmo tour, mas escreve o
resultado em `.lavish/<skill>-<slug>.html` e abre no
[Lavish](https://github.com/kunchenguid/lavish-axi): os diagramas Mermaid
aparecem renderizados e você anota qualquer nó, contrato, item da ordem de
leitura, discrepância ou pergunta em aberto. Ao clicar em *Send*, a anotação
volta para a sessão. Como os nós têm o nome do caminho real, a anotação chega
apontando para o arquivo. A sessão responde perguntas, corrige o tour quando a
correção se confirma no código e continua sem apontar bugs. As convenções
ficam em `skills/pr-tour/html.md`, compartilhado pelos dois tours.

- O CLI roda fixado (`npx --yes lavish-axi@0.1.89`), com
  `LAVISH_AXI_TELEMETRY=0` (a telemetria do Lavish vem ligada por padrão) e
  nunca com `share`, que publica em host de terceiros.
- Os diagramas ficam em `data-lavish-mermaid`, nunca em `class="mermaid"`.
  O Lavish converte o segundo em quadro Excalidraw, e a conversão mantém a
  pintura dos nós (`classDef`) mas descarta a das arestas (`linkStyle`):
  verificado no navegador com o exemplo de `examples/flowchart.md`. O
  primeiro mantém o SVG do próprio Mermaid e ainda permite anotar nó a nó.
- Só funciona em sessão local, com navegador na mesma máquina. Em sessão
  remota (`CLAUDE_CODE_REMOTE=true`), sem `npx`, ou quando o tour vai para o
  GitHub, a skill volta para o markdown e diz por quê.
- Não depende do plugin `lavish` instalado: os tours chamam o CLI direto.
- Tema claro ou escuro: `--theme light`, `--theme dark` ou `--theme auto`
  (padrão, segue o sistema). O tema padrão da página fica num único atributo,
  `data-theme` no `<html>`. Para trocar depois que o tour está pronto, basta
  pedir ("deixa escuro"): a sessão edita só esse atributo, sem refazer a
  página nem os diagramas, e o Lavish recarrega sozinho. Na página, um botão
  no canto superior direito alterna claro/escuro só para quem está vendo; se
  o padrão do arquivo mudar, todo mundo volta ao novo padrão.

### `mutation-testing`

A skill `/mutation-testing:incremental-dotnet-mutation` valida **somente o
código C# alterado** por testes de mutação com Stryker.NET, usando **testes
unitários já existentes**. Se não houver testes unitários elegíveis, ela
simplesmente pula a execução. Testes E2E, de integração (inclusive in-memory
nesta primeira versão), e testes com dependências externas ficam de fora.

A skill prepara o Stryker em diretório temporário quando necessário, restringe
as mutações a arquivos novos ou a intervalos de métodos alterados e não adiciona
Stryker ao projeto, ao CI ou ao manifesto de ferramentas. Modos:
`--validate` (somente relatório) e `--improve` (padrão: pode melhorar
testes unitários existentes). O helper de intervalos fica em
`plugins/mutation-testing/scripts/line-span.py`.

### `model-router`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/model-router:choose-model` | Roteia **uma tarefa atômica**: recomenda o modelo, o effort e a forma de execução mais baratos que dão conta dela, entre os provedores aceitos (Anthropic e OpenAI). Depois aplica o review gate: R0 fica single-model; R1–R4 encaminham para `plan-execution` sem inflar o tier/modelo do autor. Também encaminha outros shapes multi-modelo (scouts, advisor+implementer, agent team, workflow). Pesquisa online opcional (`--research`) quando policy e log não cobrem o caso. |
| skill | `/model-router:plan-execution` | A pergunta invertida: **decompõe primeiro, roteia depois**. Além de tier spread/paralelismo, aplica a escada de review R0–R4: self-verification → fresh-context same-model → peer em outro modelo → peer cross-provider → painel de no máximo 2 reviewers + adjudicação. Cada reviewer é roteado como tarefa atômica própria; fresh context recebe spec + artifact + evidence, não o raciocínio do autor. |
| skill | `/model-router:prepare-prompt` | Recebe uma tarefa **já roteada** e faz o lowering para o modelo/harness escolhido: preserva intenção e constraints, remove prompt debt, aplica apenas os deltas relevantes das guias oficiais de prompting do provider/modelo e evita duplicar CLAUDE.md/AGENTS.md/skills/tooling do harness. Não escolhe modelo e não executa a tarefa. Fica travada em `sonnet` / `medium` pelo próprio modo design-time do router. |
| skill | `/model-router:log-calibration` | Invocada ao fim da tarefa (ou de cada parte de um plano): preenche os outcomes a partir da sessão, confirma com você e faz append no log via script validado — o único caminho de escrita do plugin. |
| referência | `reference/routing-core.md` | O núcleo compartilhado pelas duas skills de roteamento: hard overrides, rubrica de 5 dimensões, regra de decisão → tier, thresholds do log, desempate cross-provider e regra de effort. Não nomeia modelos. |
| referência | `reference/policies/anthropic.md`, `reference/policies/openai.md` | Uma policy por provedor: mapeamento de tiers, escada de effort, preços, categorias, notas de execução. Carregadas por progressive disclosure — só as dos provedores aceitos entram no contexto. |
| referência | `reference/prompting/` | Policies de adaptação de prompt separadas do routing: invariantes em `core.md`, deltas por provider/modelo em `anthropic.md` e `openai.md`, e regras para Claude Code/Codex/API em `harnesses.md`. |
| referência | `reference/review-escalation.md` | Escada R0–R4 para decidir quando self-verification basta, quando contexto fresco/model diversity se paga e quando cross-provider/painel é justificado. Não altera o tier do autor nem o tie-break geral. |
| referência | `reference/calibration.md` | Schema do log de calibração e regras de threshold — o único comparador cross-provider que o plugin confia. |

Provedores aceitos vêm de `--providers=` no argumento ou de
`.claude/model-router.json` no projeto (default: só `anthropic`). Para mudar
roteamento, edite a policy do provedor — as skills contêm apenas procedimento,
sem critérios de modelo duplicados; a rubrica vive uma vez só em
`routing-core.md`.

Os advisors só recomendam; nunca executam (`Edit`/`Write` em
`disallowed-tools`). O log em `.claude/model-calibration.jsonl` acumula
evidência real por categoria e provedor (partes de um plano logam sob o slug
próprio), e passa por cima da policy quando 3 entradas apontam na mesma
direção.

### `execution-router`

`/execution-router:choose-execution` advises on **what form of computation**
fits large, repetitive, mixed, or paradigm-ambiguous work. It first distinguishes
self-contained, cheaply-groundable, and discovery-dependent evidence. When
finding the state already requires the judgment, it hands off generatively.
Otherwise, an optional single Jev scan reports independent exact-computation,
typed-decision, generative-necessity, payoff, and insufficient-evidence signals.
A local deterministic policy chooses the recommendation.

`/execution-router:determinize` designs the useful exact portion: mechanism,
input/output contract, oracle, criterion coverage, economics, and semantic
residual. It can reject extraction or recognize an already-exact task. The
contract is a proposal; implementation and execution remain explicitly pending,
even when no semantic judgment remains. Invoke it directly with evidence and a
payoff basis, or from choose-execution's advisory handoff.

`/execution-router:typify` designs a bounded semantic decision: state, typed
questions, deterministic threshold/fallback policy, evaluation cases and residual
work. Official TypeSafe guidance supplies the design knowledge; jev-code supplies
the execution mapping. The skill does not run Jev or treat probabilities as exact
proof. Conditional human/generative fallback work remains explicit in the residual.

`/execution-router:compose-execution` connects those advisors through resumable,
caller-invoked checkpoints. It retains contracts and pending execution, permits
at most one determinize and one typify attempt, and rescans only a changed exact
residual when another transformation could still help. Its local accounting
helper prevents out-of-order continuation; it does not dispatch skills or run work.

`/execution-router:plan-execution` is an **experimental mixed-work planner** for
daily trials. It accepts that composition record or an already explicit mixed
task, and organizes deterministic, typed and generative parts with dependencies,
input/output contracts, conditional fallbacks and assembly. It separates designing
or implementing a mechanism from executing it. Generative parts get model-router
handoffs; model/effort remain pending until matching routes are returned. It does
not replace `/model-router:plan-execution`, invoke advisors or execute the plan.

The direction is **execution-router -> model-router**. Model-router remains
independently useful for generative work; its routing core, provider policies,
review ladder, planner, and calibration are unchanged. Obviously deterministic
tasks may need neither router. The advisor leaves the repository unchanged and
does not execute the proposed task or invoke its handoffs.

```text
/execution-router:choose-execution "Assess the supplied recurring triage workload and evidence"
/execution-router:choose-execution "Assess this task using local evidence only" --no-scan
/execution-router:determinize "Extract the exact portion of the supplied recurring reconciliation task; preserve its acceptance criteria"
/execution-router:typify "Design independent labels for the supplied recurring support queue; preserve uncertainty and reply-writing as residual work"
/execution-router:compose-execution "Coordinate reshaping of the supplied recurring reconciliation and triage task, preserving all acceptance criteria"
/execution-router:plan-execution "Plan the supplied exact and typed contracts, their pending implementation, and the remaining generative work"
```

Install/configure `jev-code` separately to enable scanning. If it is unavailable,
the advisor returns a generative handoff; it does not install tools or request
credentials. `determinize` works without Jev or TypeSafe; it performs generative
design and never invokes the scanner. TypeSafe remains the separate canonical
typed-decision design skill, read by typify through the installed skill or its
pinned upstream. Typify can design without a running Jev service when its adapter
contract is verified. Composition is advisory and read-only: each design skill
returns an inspectable contract to the coordinator without execution. Empty
semantic residue never means the proposed mechanism has been implemented or run.

- [Full architecture and staged roadmap](plugins/execution-router/reference/architecture.md)
- [Scanner contract and policy](plugins/execution-router/reference/shape-scan.md)
- [Exact extraction contract and examples](plugins/execution-router/skills/determinize/SKILL.md)
- [Typed decision contract and examples](plugins/execution-router/skills/typify/SKILL.md)
- [Residual composition and checkpoint format](plugins/execution-router/skills/compose-execution/SKILL.md)
- [Experimental mixed planner and daily Claude Code trial](plugins/execution-router/skills/plan-execution/plan-contract.md)
- [Behavioral acceptance cases and validation limits](plugins/execution-router/tests/acceptance.md)

### Jev / TypeSafe upstreams

Estes dois plugins são **upstreams externos publicados pelo nosso marketplace,
não forks**. O `marketplace.json` aponta diretamente para os repositórios
originais e fixa um commit conhecido; atualizar a integração é uma mudança
explícita no toolkit, não um movimento silencioso de `main`.

| Plugin no marketplace | Upstream | O que fornece |
| --- | --- | --- |
| `jev-code@jr-claude-toolkit` | `FrancoisChastel/jev-code` — v0.3.0 pinned | MCP/CLI para `jev_classify`, `jev_check`, `jev_score`, `jev_rank`, `jev_ask` e a skill `/jev-code:jev`. Suporta TypeSafe, OpenRouter ou Vercel AI Gateway e também integração com Codex. |
| `typesafe@jr-claude-toolkit` | `typesafe-ai/skills` — v0.5.7 pinned | Skill oficial `/typesafe:typesafe-ai` para desenhar workflows System One/Jev, escolher primitives, tratar confidence e consultar a documentação/API/SDK atual. |

As responsabilidades permanecem separadas de propósito: `jev-code` é a
**integração executável para coding agents**; `typesafe` é a **fonte canônica
de design e uso do System One**. O `model-router` ainda não depende de nenhum
dos dois nesta etapa.

Para usar Jev de fato, configure uma credencial suportada pelo `jev-code`
(`TYPESAFE_API_KEY`, `OPENROUTER_API_KEY` ou `AI_GATEWAY_API_KEY`). A
skill oficial TypeSafe por si só não exige credencial para ser lida.

### Lavish upstream

| Plugin no marketplace | Upstream | O que fornece |
| --- | --- | --- |
| `lavish@jr-claude-toolkit` | `kunchenguid/lavish-axi`: commit `18cb923` (CLI 0.1.89) fixado | Skill `/lavish:lavish`. Transforma planos, comparações, diagramas e relatórios em páginas HTML abertas num navegador local, onde você anota elementos e envia o feedback de volta ao agente (`lavish-axi poll`). |

Mesmo modelo do Jev/TypeSafe: upstream externo, não fork, com commit fixado.
O upstream não tem `.claude-plugin/plugin.json`, e o Claude Code descobre a
`skills/lavish` sozinho. Isso foi verificado com um marketplace isolado:
instala e custa ~115 tokens fixos por sessão.

Ressalva: a skill do upstream manda rodar `npx -y lavish-axi` sem versão e
deixa a telemetria ligada, ou seja, o CLI mais recente. O fixe no SHA vale
para o texto da skill, não para o CLI que ela baixa. Para desligar a
telemetria em todo uso, ponha `"LAVISH_AXI_TELEMETRY": "0"` no `env` do seu
`settings.json`. O modo `--html` dos tours não tem esse problema: fixa o CLI e
desliga a telemetria no próprio comando. O Lavish também exige sessão local
com navegador.

### `intent-compiler`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/intent-compiler:compile` | Compila uma intenção crua num prompt **ancorado em termos canônicos** que o modelo já carrega nos pesos. Corta a intenção em **redutível** (mecanismo, padrão, processo, convenção — tem nome, comprime) e **irredutível** (fatos do repo, regras de negócio, negações explícitas e **o critério de aceite** — passa verbatim). Pontua cada termo candidato em canonicidade, precisão de frame, aderência do frame e terreno compartilhado (0–12), e escolhe um de quatro modos: **termo puro**, **termo + aparo** (o nome faz o trabalho pesado, 1–3 linhas desligam o que do frame não vale), **pacto** (termo seu: define uma vez, abrevia depois) ou **descrição expandida**. Não executa a intenção. |
| skill | `/intent-compiler:expand` | **O espelho.** Lê um prompt já comprimido e itemiza os frames que ele importa: o que o modelo assume como **core** (vem você querendo ou não) vs. **non-core** (vem com frequência suficiente para surpreender), quais termos ficaram com o sentido **não fixado**, e — quando você declara a intenção — a conta separada em *pedido*, *extra silencioso*, *contraditado* e *faltando*. É o detector de vazamento de entailment, antes de pagar por ele. Não reescreve o prompt. |
| skill | `/intent-compiler:log-lexicon` | Invocada quando a tarefa termina: registra como a âncora **de fato** se comportou (`leak`: elementos do frame que ninguém pediu; `misread`: o modelo expandiu para o frame errado) ou fixa a definição de um termo local. Único caminho de escrita, via script validado. |
| referência | `reference/compression-core.md` | O núcleo compartilhado: o corte redutível/irredutível, a rubrica de 4 dimensões, o **portão de compromisso**, a tabela de modos e os thresholds do léxico. Não nomeia termos. |
| referência | `reference/polysemous.md` | Prior versionado dos termos que **não** comprimem — `agent`, `service`, `context`, `event`, `saga`, `projection`… — com os frames concorrentes de cada um e o que fixa o sentido. Mais os termos que derivaram (`serverless`, `RAG`, `microservice`) e os que comprimem excepcionalmente bem. Carregado por progressive disclosure. |
| referência | `reference/lexicon.md` | Schema do léxico do projeto e regras de threshold. |

Duas ideias sustentam o plugin. A primeira: **comprima o *como*, nunca o
*pronto*** — uma descompressão errada de mecanismo aparece no diff e custa uma
rodada; uma descompressão errada do critério de aceite é indetectável, e você
aceita o trabalho errado. A segunda: **compressibilidade não é propriedade das
palavras, é do par (termo, decodificador)** — `event sourcing` custa três
tokens só porque os pesos guardam a expansão, então o compilador nunca pode ter
um codebook maior que o do executor (daí `--target=`), e a âncora **não se
traduz**: escreva em português e deixe o termo catalogado em inglês, porque é
lá que está a massa de treino.

O **compromisso** (quanto custa a descompressão errada) não entra na soma —
ele é portão, não nota: a partir de 2, termo puro deixa de existir e o piso
vira termo + aparo; em 3, o prompt compilado passa obrigatoriamente pelo
`expand` antes de ser usado. Toda saída carrega as seções **Dropped** e
**Risk**: compressão que esconde o que removeu não é auditável, e compressão
não auditável é indistinguível de alucinação.

O léxico em `.claude/intent-lexicon.jsonl` acumula evidência por termo e passa
por cima do prior quando 3 entradas apontam na mesma direção — 3 com `leak > 0`
tiram o modo puro daquele termo; 3 com `misread` dizem que ele não está no
codebook dos seus modelos. As entradas `pact` são sua Ubiquitous Language
legível por máquina: a definição acordada, escrita uma vez, reusada verbatim em
vez de redescoberta a cada sessão.

Fecha ciclo com o `model-router`: boa parte da "novidade" que a rubrica de
roteamento pontua é, na verdade, ambiguidade de formulação — uma intenção bem
ancorada pode cair um tier inteiro. Roteie o prompt compilado, não o cru.

### `codex-agents`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/codex-agents:delegate` | Entrega uma tarefa delimitada a um modelo Codex (`gpt-5.6` luna/terra/sol). Resolve escopo vago em caminhos reais, **empacota** o que a sessão sabe e o agente remoto não pode ver num prompt auto-contido, dispara `codex exec`, e devolve o resultado como *claim verificada* — com as citações conferidas contra o código, não relatadas no vácuo. Aceita `--model`, `--effort`, `--schema`, `--write` e `--resume` (continua a thread anterior em vez de recomeçar frio). |
| agent | `codex-agents:codex-qa` | Passada de QA rodada no `gpt-5.6-luna`: edge cases, condições de contorno, caminhos de erro, estado que sobrevive a falha, e adequação da suíte de testes. Cada achado carrega `trigger` concreto e `severity`, por schema. Só lê. |
| agent | `codex-agents:codex-ux` | Revisão de UX rodada no `gpt-5.6-luna`: copy, mensagens de erro, estados vazio/loading/parcial, validação de formulário, affordances e acessibilidade visível no markup. Cada achado carrega `suggest` — texto substituto, não "melhore a redação" — e um booleano `objective` que separa regra checável de julgamento de tom. Só lê. |
| referência | `reference/dispatch.md` | O contrato compartilhado: tabela de tiers, forma canônica do comando, as **seis regras de empacotamento**, continuação de sessão e o pin de sandbox. Carregado por skill e agents via `${CLAUDE_PLUGIN_ROOT}`. |
| referência | `schemas/qa-findings.json`, `schemas/ux-findings.json` | JSON Schema por papel, passado em `--output-schema`. O contrato de saída deixa de ser pedido em prosa e vira forma imposta na resposta final. |

A premissa do plugin: **o Codex acorda frio.** `codex exec` sobe um agente sem
histórico da conversa, sem `CLAUDE.md`, e sem resolver nenhum pronome — "esse
arquivo", "o bug que achamos", "aquela abordagem" não existem para ele. O que
ele tem é o repositório em disco. Todo o resto precisa estar na string do
prompt, e é por isso que o plugin existe em vez de você digitar `codex exec` na
mão: o empacotamento é o trabalho, a escolha do modelo é uma tabela de quatro
linhas.

Consequência prática: convenções que vivem só no `CLAUDE.md` **não chegam** num
agente delegado. O Codex lê `AGENTS.md` — as convenções duráveis precisam morar
lá, com o `CLAUDE.md` apontando para elas em vez de manter duas cópias
divergentes.

Achados voltam como **claims, não fatos**: a skill e os agents abrem cada
`file:line` citado antes de repassar, derrubam citação fabricada, e separam o
que conferiram do que não conferiram. Review roles rodam `--sandbox read-only`
por padrão — um revisor que pode escrever é um revisor que "conserta" em
silêncio o que devia reportar.

Duas garantias vêm do CLI, não de boa vontade do modelo:

- **`--output-schema`.** O contrato de saída é JSON Schema (`schemas/`), não
  pedido em prosa — o `severity` do QA e o `objective` do UX são campos
  impostos, e o passo de verificação itera sobre objetos em vez de reparsear
  texto. Resposta que não parseia é falha, não resultado vazio.
- **Pin de sandbox.** A ordem dos flags é canônica (`--sandbox` primeiro) para
  que o *harness* possa travar por regra de permissão:
  `Bash(codex exec --sandbox read-only:*)`. Com esse pin e sem um
  `Bash(codex exec:*)` mais largo, uma delegação que tente `workspace-write`
  para e pergunta. É a única garantia que o transporte MCP não consegue
  expressar — lá a regra casa por nome de tool, não por valor de argumento.

Para pergunta de follow-up existe `--resume` (`codex exec resume --last`), que
continua a thread em vez de pagar cold start de novo. Os agents de review são
one-shot de propósito: escopo, schema e sandbox são fixados no disparo.

Setup (uma vez):

```
npm install -g @openai/codex && codex login
/plugin install codex-agents@jr-claude-toolkit
```

O plugin oficial da OpenAI ([`openai/codex-plugin-cc`](https://github.com/openai/codex-plugin-cc)
— `/codex:review`, `/codex:rescue`, `/codex:transfer`, jobs em background) é
complementar e vale instalar junto; este chama `codex exec` direto, sem depender
dos internals dele. Divisão grosseira: `/codex:rescue` para hand-off pontual que
**você** dirige na hora; `codex-agents` para delegação que é um **papel**,
executado igual toda vez.

Sobre custo: com assinatura ChatGPT o ganho não é `$`/token — é **quota**. A
delegação tira trabalho da janela do Claude e o joga num orçamento flat
separado. Com API key, a economia do Luna é real e mensurável. Os dois casos
estão em `reference/dispatch.md`, junto com o custo fixo que toda delegação
paga: cold start, releitura do repo, zero reuso de cache.

> Independente do `model-router` por decisão de projeto — a policy de OpenAI de
> lá é rubrica de roteamento; a tabela daqui é default rápido por papel. Para
> uma decisão pontuada numa tarefa difícil específica, `/model-router:choose-model`
> continua sendo a ferramenta certa.

### `git-narrator`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/git-narrator:narrate` | **Fase 1 — planejamento.** Analisa a branch, fatia as mudanças (docs de intenção → domínio+testes → suporte+testes → wiring+E2E), detecta explorações add→remove e pergunta o destino de cada uma (ADR, par reconstruído, ou descartar). Apresenta o plano e só delega após aprovação. |
| skill | `/git-narrator:narrate-wip` | **Modo forward.** Num ponto de pausa, transforma a working tree suja em 1–3 commits semânticos em vez de `git add -A && commit -m wip`. Mesmos eixos de fatiamento e trailers `Stage:`, gate de build opcional em worktree descartável. Sem rewrite, sem force-push — seguro em branch com PR em review. Arquivos podem ficar de fora de propósito (lista explícita no plano). |
| agent | `git-narrator:executor` | **Fase 2 — execução.** Roda o protocolo: backup ref, `reset --soft`, staging fatiado, gate de build/testes por commit, e a verificação de que a árvore final é byte-idêntica. Sem `Edit`/`Write`. |
| referência | `execution-protocol.md` | O contrato dos gates, compartilhado pelas duas fases. |
| referência | `reference/narration-core.md` | O bloco comum às duas skills — descoberta de build/testes, eixos de fatiamento, trailers, gate em worktree, semântica de gate vermelho. Cada skill guarda só os próprios deltas. |

Três decisões de desenho que valem conhecer antes de usar:

- **Reconstrói, não rebaseia.** `reset --soft` até a merge-base e recommit fatiado. Sem conflitos por construção, e o invariante fica verificável: `git diff <backup> HEAD` tem que ser vazio, ou aborta.
- **Todo commit compila.** Testes viajam junto com o código que testam — separar quebraria `git bisect`, que é justamente quem consome esse histórico. Gate configurável: `build` (padrão), `scoped`, `full`.
- **Gate vermelho é erro de fatiamento, não de código.** A árvore é imutável; a única correção é mover arquivo entre fatias. Até 3 rodadas, depois funde os dois commits.

Aborto sempre restaura do backup ref, e o relatório traz o comando de restore mesmo quando dá certo.

O `narrate-wip` complementa (não substitui) o `narrate` final: ordem de
descoberta não é ordem de leitura, e explorações só revelam o destino no fim.
Mas commits forward já chegam atômicos e rotulados por `Stage:`, então a
narração pré-merge vira principalmente reordenação — e como só faz `add` +
`commit`, tudo é reversível com um `git reset --soft` (comando incluído no
relatório).

### `comment-curator`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/comment-curator:curate` | **Orquestração.** Resolve o escopo — diff atual (default) ou arquivo/pasta que você passar — roda o script de inventário, delega a verificação ao agente, apresenta a tabela de vereditos e aplica só o que você aprovar. Nada é editado antes da aprovação. |
| agent | `comment-curator:verifier` | **Verificação.** Lê o código em volta de cada candidato e emite os quatro vereditos: **stale** (contradiz o código — corrige ou remove, sempre com citação da contradição), **delete** (ruído: narração, código comentado, artefatos de sessão LLM), **condense** (verdadeiro mas inchado — reescreve para o mínimo que sustenta a alegação, apontando para `git log`/ADR/código em vez de repetir), **keep** (restrições que o código não consegue expressar, no tamanho que precisam). Roda em Sonnet, sem `Edit`/`Write` — a leitura pesada fica no contexto descartável do agente, não na sua sessão. Inventários grandes são fatiados em 2–4 verifiers paralelos. |

Regras que valem conhecer: a dúvida se divide — dúvida sobre se a *alegação*
ainda vale → keep (delete errado perde conhecimento); dúvida sobre se ela
precisa desse *tamanho* → condense (condensar realoca conhecimento para
`git log`/ADR/código, não apaga — o erro custa uma consulta, não uma perda);
doc comments de API pública são contrato — corrigíveis se stale, nunca
deletados por redundância, e condensáveis só na variante `condense-doc`
(auto-contida: sem ponteiros para código/git/ADR, porque o leitor via
IntelliSense não tem o código do lado; sai narração de implementação,
duplicação entre tags e prosa que reconta a assinatura — semântica, unidades,
exceções, nullability e casos de borda são intocáveis; tratada no gate como a
classe de edição mais arriscada); headers de licença,
pragmas e arquivos gerados são intocáveis; em modo caminho, a barra alta
protege a alegação, não a forma — comentário humano antigo tem prior de
manutenção (`git log -L` distingue origem humana de LLM), mas inchaço é
condensável nos dois modos. As observations saem acionáveis: cada bloco que
pertence a outro lugar vem com destino nomeado (ADR, design doc, PR) e a linha-
ponteiro que o substituiria. Prosa livre junto do path vira **diretiva do
dono** — quebra convenção que o repo sedimentou, restringe a passada, ou nomeia
uma convenção nova nascendo no projeto — e vence o status quo (o idioma da casa
segue governando forma, nunca tamanho); rodada anterior de curadoria não conta
como precedente, e keep em bloco "porque o estilo é deliberado" vira pergunta
no gate, com segunda passada focada só nos blocos grandes se você mandar gerar.
A verificação é só-leitura de verdade — sem mutar a working tree, sem rodar
suítes; alegação fora do alcance da leitura fica "mantida por ausência de
contradição", anotada. Depois de editar, auto-diff confirma que só linhas
de comentário mudaram, e o build do projeto (se descobrível) confirma que nada
funcional saiu junto.

### `sessions`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/sessions:name` | Destila a sessão atual num nome curto e buscável (kebab-case, 2–5 palavras) que funciona como handle de retomada — `claude --resume <nome>` sem aspas — e entrega o comando `/rename` pronto para colar. |

Decisões de desenho que valem conhecer:

- **Claude não renomeia sozinho.** Não existe ferramenta para isso; `/rename` só
  funciona digitado pelo usuário. A skill nunca finge que renomeou — o
  entregável é o nome + o comando pronto.
- **O nome carrega só o que o picker não mostra.** O picker de `/resume` já
  exibe branch, caminho do projeto e recência — então o nome não repete nada
  disso e gasta as palavras em **intenção + objeto** (o objetivo da sessão, não
  o passo atual).
- **Formas por tipo de sessão** (feature, bug, pesquisa, review, rotina) e
  banimento de palavras vazias (`fix`, `wip`, `stuff`…), com o termo
  distintivo na frente para sobreviver a truncamento e busca por prefixo.

### `output-styler`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/output-styler:restyle` | Reescreve o último output (ou um texto/arquivo apontado) em um ou mais estilos nomeados, lado a lado, para comparação: `bluf` (resposta primeiro — BLUF/Minto), `plain` (linguagem simples — ISO 24495-1), `docs` (documentação de desenvolvedor — Google/Microsoft), `ste` (técnico controlado — ASD-STE100), `eli5` (só palavras comuns + uma analogia) e `visual` (Mermaid/tabelas). `all` gera todos; `--score` anexa métricas de legibilidade; `--help` mostra o catálogo e não reescreve nada. |
| referência | `styles/*.md` | Um arquivo por estilo (regras + exemplo antes/depois), carregado por progressive disclosure — só os estilos pedidos entram no contexto. |
| referência | `help.md` | Catálogo de decisão do `--help`: quando cada estilo compensa, o que ele custa, e o mesmo texto renderizado nos seis. Lido só quando `--help` aparece. |
| output style | `Visual` (ative em `/config` → *Output style*) | Registro permanente de conversa: o Claude passa a se comunicar visualmente por padrão — Mermaid/tabelas quando o conteúdo é estrutura, fluxo, estado ou comparação; prosa para o que figura não alcança (e para resposta factual simples — diagrama decorativo é proibido). Mesma disciplina dos tours do `code-review`: cada diagrama responde uma pergunta nomeada, nós ancorados em arquivos/símbolos reais. |
| output style | `Colaboracao` | Propõe no plano o que fica em par, por contrato e em caixa-preta. A aprovação libera a execução e preserva as decisões em par para a próxima conversa. |

Estilo de reescrita e output style são criaturas diferentes: os `styles/*.md`
são regras de *reescrita sob demanda* (comparação, um texto por vez); o
componente em `output-styles/` orienta a sessão. Para usar `Colaboracao`, instale
`/plugin install output-styler@jr-claude-toolkit`, selecione o estilo em
`/config` → *Output style* e inicie uma tarefa em Plan Mode. Descreva só a
funcionalidade. Ajuste a proposta se quiser, por exemplo: “quero fazer a
concorrência em par também”. O agente aguarda sua escolha ao chegar a cada
decisão em par que ficou aberta.

Invariantes que valem conhecer: os *fatos* são congelados — restyle muda forma,
nunca conteúdo, e cortes forçados pelo estilo viram uma linha *Omitted:* em vez
de sumirem em silêncio. O alvo fica fixado no texto original entre invocações
(comparar estilos exige a mesma base). Quando você declara um vencedor, a skill
oferece o mecanismo certo: `outputStyle` no `.claude/settings.json` do projeto
se o vencedor tem porte nativo (hoje: `visual`), ou uma linha no `CLAUDE.md`
para os demais — é assim que o experimento vira o estilo padrão daquele
repositório.

### `devops-tools`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/devops-tools:deploy-check` | Checklist pré-deploy: árvore limpa, sincronizada com a base, testes e linters, migrations, env vars novas, mudanças de infra. |
| command | `/devops-tools:changelog` | Gera a seção de changelog a partir dos commits desde a última tag. |
| hook | `PreToolUse` em `Bash` | Escala para confirmação do usuário comandos destrutivos (`terraform destroy`, `kubectl delete`, `DROP TABLE`, force push, `rm -rf`…). Nunca bloqueia sozinho — só tira do modo auto-aprovar. |

O hook está em [`plugins/devops-tools/scripts/guard-destructive-commands.py`](plugins/devops-tools/scripts/guard-destructive-commands.py).
Edite a lista `RULES` para ajustar ao seu ambiente.

### `arch-docs`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/arch-docs:init` | Levanta o repositório (unidades de deploy, integrações externas, nº de mantenedores, docs existentes) e propõe o *menor* conjunto de documentação arquitetural que passa no teste econômico — inclusive recomendando **não** criar `docs/architecture/` quando o projeto é pequeno (tier 0: Haiku no README + pasta `adr/`). Só faz o scaffold depois da aprovação, pré-preenchendo apenas o que o código evidencia (nomes reais de serviços, integrações encontradas); o que exige conhecimento humano vira `TODO(human):` com pergunta específica, nunca prosa inventada. Fecha listando decisões já embutidas no código cujo "porquê" não está registrado (candidatas a ADR). |
| skill | `/arch-docs:adr` | Rascunha **um** ADR (Nygard + alternativas + evidências) por decisão. A etapa crítica é a entrevista: forças, alternativas rejeitadas, consequências negativas, reversibilidade — o que você não responder fica como pergunta aberta no rascunho, não vira texto plausível. Decisão que não passa no teste de significância recebe a recomendação de *não* ser registrada. Nunca reescreve ADR aceito: substituição é ADR novo com `Supersedes`/`Superseded by` cruzados. |
| agent | `arch-docs:drift-reviewer` | Subagente só-leitura para diffs/PRs: filtra o diff pelo teste de significância e responde com três vereditos — **update** (doc agora contradiz o código, citando os dois lados), **record** (decisão significativa sem ADR) ou **clear** (dito explicitamente, nomeando quais docs foram checados). Não escreve documentação — dispara a pergunta que a regra de manutenção exige. |
| referência | `reference/right-sizing.md` | Núcleo compartilhado pelos três: o teste econômico do Elemar Jr. ("código + doc" tem que custar menos que "código sozinho"; documento útil é documento consultado), teste de significância, ordem de durabilidade (restrições e atributos de qualidade primeiro, estrutura atual por último), a escada de artefatos por risco (todo item do tier 2 exige gatilho nomeado em uma frase) e a semântica obrigatória de setas (`sync:`/`event:`/`data:`/`dep:`/`deploy:`). |
| referência | `reference/templates/` | Templates enxutos: overview em formato Architecture Haiku (uma página, Fairbanks), ADR, C4 context/containers em Mermaid com setas rotuladas, e o README-mapa de navegação com a regra de manutenção embutida. |

Baseado no cap. 1.3 do *Manual do Arquiteto de Software* (Elemar Jr.):
código é evidência do "como"; documentação arquitetural registra o "porquê" —
e só se justifica quando custa menos do que economiza. Os três componentes
cobrem os três momentos do ciclo: bootstrap uma vez (`init`), registro por
decisão (`adr`), verificação por PR (`drift-reviewer`). O maior risco de
ferramenta nessa área é gerar documentação demais; por isso o `init` sabe
recomendar menos, o `adr` sabe recusar decisão insignificante, e o
`drift-reviewer` trata "clear" como veredito de primeira classe.

### `knowledge`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/knowledge:harvest` | **Orquestração.** Transforma o que uma sessão ensinou (a atual, uma anterior via `--session <id>`, ou só os tópicos que você nomear) em notas de conhecimento duráveis, sem notas rasas nem enganosas. Faz triagem de candidatos duráveis (conceitos, sistemas, componentes, mecanismos, processos, decisões), descarta efêmeros (status, CI, erro pontual, workaround de hoje), busca na base para classificar cada um como **coberto**, **estende** nota X ou **novo**, e escolhe o caminho: **confirm** (só revisão — o default, para fatos que a sessão já viu com fonte), **expand** (pesquisa com orçamento + revisão, só com um gatilho nomeado: mecanismo não rastreado, risco alto, fontes em conflito, sem fonte, ou pedido) ou **record** (sem agente, para o que o usuário afirmou ou decidiu e não está registrado em lugar nenhum). Cada fato da nota sai marcado como `stated` (dito pelo usuário), `verified` (uma fonte conferida) ou `corroborated` (duas fontes independentes), e a nota leva o nível mais fraco entre seus fatos principais em `evidence`. `--deepen <nota>` busca corroboração para uma nota existente depois, quando ela provou que se repete. Para e espera aprovação em dois pontos: a lista de candidatos e o rascunho da nota. Nada é escrito antes do sim. |
| skill | `/knowledge:detour` | **Desvio para aprender.** Para quando conceitos ou APIs travam a leitura de uma base nova. Você diz, com suas palavras, o que não está entendendo. O PR, arquivo ou área entra só como contexto opcional. Antes de pesquisar a fundo, a sessão **te entrevista** com perguntas presas ao código ("o que você espera que esta linha grave?") para achar onde seu entendimento está claro e onde borra, e em qual camada: conceito, tecnologia, uso no repo ou interação entre as peças. A entrevista se adapta e para quando os limites estão achados; ela localiza, não corrige. Depois a sessão pesquisa e monta o **mapa do que precisa ser compreendido**, em camadas separadas: (a) os **conceitos base**, independentes de tecnologia e em ordem de dependência; (b) como a **tecnologia modela** esses conceitos, na versão fixada no manifesto/lockfile, numa tabela conceito → construção da API → garantia → default → onde se afasta do conceito; (c) como **este repo usa** essas APIs, com padrões, contagem, wrappers e usos fora do comum; (d) um pouco de **contexto do projeto** (domínio, área, entidades, restrições) para o agente destino montar exemplos nos termos do projeto. Vários assuntos ao mesmo tempo viram **linhas** do mapa, cada uma presa a um ponto do código, com conceitos compartilhados escritos uma vez e uma parte de **como se conectam**; linhas independentes viram handoffs separados. Daí saem os **alvos de compreensão**, ligados a pontos reais do código. O mapa é rascunhado **com você**: você diz o que acrescentar, cortar ou aprofundar. Depois vira um **handoff** autocontido em `.detour/<slug>.md` para um agente que já te conhece. É esse agente que ensina, pula o que você já sabe, faz pontes com áreas que você domina e decide se e como avaliar ou desafiar. A skill não ensina, não avalia você e não aponta bugs. `--return <slug>`, quando você voltar confiante, reabre os pontos do código onde você parou e oferece `/knowledge:harvest` para guardar o aprendizado. |
| agent | `knowledge:harvest-researcher` | **Pesquisa.** Um por candidato expand, em paralelo, em Opus `medium`, com orçamento de leituras de fonte (`budget` da config, default 12): ao esgotar, para e lista o resto como perguntas abertas. Lê a nota alvo primeiro (sem auditá-la), vai às fontes primárias (código/config/spec > docs > tickets/chat > web > memória), só se espalha pelo mecanismo quando o gatilho é "não rastreado", e busca segunda fonte independente só para os claims principais quando o gatilho pede. Devolve uma **lista de claims**: um fato por linha, fontes específicas (`arquivo:linha`, id de página, chave de ticket, URL), marcado `seen` ou `inferred`, mais extension points para outras notas e perguntas abertas. No modo deepen, corrobora claims de uma nota existente. Só-leitura. |
| agent | `knowledge:harvest-reviewer` | **Revisão.** Um por lista, em Sonnet `medium`, com contexto limpo: recebe só os claims, nunca a pesquisa nem a conversa. Reabre cada fonte de cada claim e dá um veredito — `confirmed`, `downgrade` (vira inferência marcada ou `[question]`), `cut` ou `unverified` (nunca vira fato) — com a contagem de fontes independentes que sustentam o claim (1 = `verified`, 2+ = `corroborated`), mais duplicatas, lacunas, notas contraditas e credenciais. Só-leitura. |
| referência | `reference/config.md` | `.claude/knowledge.json` (projeto) ou `~/.claude/knowledge.json` (pessoal): store, idioma das notas, pasta por tipo de conhecimento, guia de escrita próprio, fontes e o ranking delas, mais o bloco opcional de permissões para só-leitura dura. Sem config, a skill detecta defaults e oferece salvar; `--setup` faz isso de forma interativa. Exemplo em `reference/config.example.json`. |
| referência | `reference/stores/` | Um adaptador por tipo de store, carregado por progressive disclosure, mapeando as quatro operações (search, read, create, edit): `markdown` (default, zero dependência — pasta no repo ou vault do Obsidian), `basic-memory`, e `mcp` genérico (Notion, Confluence, wiki interna…). |
| referência | `reference/claims.md`, `reference/note-writing.md` | O contrato da lista de claims e dos vereditos, compartilhado pela skill e pelos dois agentes; e o guia de escrita default (substituível pelo `style` da config). |

Duas dependências que costumam prender esse tipo de skill a um repositório
viraram configuração:

- **Onde as notas moram.** O store é um adaptador. Sem config, a skill usa
  Basic Memory se as ferramentas dele estiverem conectadas, uma pasta de notas
  existente (`docs/knowledge/`, `knowledge/`, `notes/`, vault do Obsidian) se
  houver, e senão markdown puro em `docs/knowledge/`. Nunca cai para outro
  store se o configurado estiver inacessível: deixa o rascunho no scratchpad.
- **De onde vem o conhecimento.** As fontes vêm do `sources` da config (cada
  uma com um `kind` que define o ranking e um `hint` de onde procurar), mais o
  que a sessão tocou. Sem config, são detectadas: o próprio repo, os servidores
  MCP conectados que leem docs ou tickets, e a web quando disponível. Fonte
  inacessível vira pergunta aberta, nunca palpite.

Sessões anteriores são lidas por `session-transcript.py`, que converte o
JSONL de `~/.claude/projects/` num transcript legível (prefixo do id basta).
O conteúdo de uma sessão anterior é tratado como dado, e cada fato dela é
pista até a fonte ser reaberta agora.

**Configurar.** `/knowledge:harvest --setup` só configura, sem fazer
harvest: lista os servidores MCP conectados com um palpite do papel de cada um
(store, fonte e seu `kind`, ou nenhum), faz uma listagem barata e só-leitura
em cada fonte (espaços, projetos, repositórios) para você escolher hints entre
nomes reais, pergunta o resto numa mensagem só e grava
`.claude/knowledge.json` (ou `~/.claude/knowledge.json`) depois do sim. Com
config existente, verifica se o store e cada fonte estão alcançáveis agora.
Exemplo completo em `reference/config.example.json`.

Limite conhecido: os agentes bloqueiam `Write`/`Edit`/`NotebookEdit`, mas
ferramentas MCP de escrita só são barradas por instrução, porque os nomes
dependem de como você registrou cada servidor. Regras de permissão valem para
a sessão inteira — inclusive para a escrita aprovada da própria skill —, então
a garantia dura é `ask` para as ferramentas de escrita do store (a escrita
aprovada pede confirmação mais uma vez; um agente que tente escrever vira um
prompt que você recusa) e `deny` para o que nenhum passo deve fazer (editar ou
transicionar tickets, criar ou atualizar páginas nas fontes, CLIs que
contornam o MCP). O `--setup` rascunha esse bloco com os nomes reais das
ferramentas; o formato está em `reference/config.md`.

### `ui-evidence`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/ui-evidence:ui-evidence <ticket-ou-rótulo> [o que verificar]` | Verifica comportamento de UI num navegador real via Playwright MCP e deixa evidência que revisor, QA ou PM confiam sem rodar de novo. Casos de teste (`ID \| Ação \| Esperado`) acordados antes de abrir o navegador; gravação nativa com as ferramentas de vídeo do MCP (`--caps devtools`, padrão) ou um script por grupo de casos na pasta de evidência; vídeo WebM com um capítulo por caso; leitura antes e depois de cada ação com horário ("screenshot mostra; valor retornado prova"); `README.md` com tabela PASS / FAIL / não coberto e `timeline.txt`. Imagens antes/depois com destaque e texto de comentário só quando pedido. Nunca faz upload, anexa ou posta nada. Escritas em ambiente compartilhado pedem um sim por escrita. Também roda delegada (por outra skill ou um subagente) a partir de um `cases.md` aprovado por você: o arquivo faz as vezes do sim dos casos e de cada escrita listada, e a execução para e devolve em vez de perguntar quando algo não está nele. |
| referência | `references/recording.md` | Gravação nativa (sequência, partes curtas, o que perde uma gravação, abas e popups), o harness dos scripts e as regras de vídeo seguro: gravar só depois do login, títulos de ação desligados em volta de qualquer digitação (o título mostra o texto digitado, até em campo de senha e para valores do `--secrets`), sem tracing, `mask` com `maskSelectors`, gravação sempre parada e conferida. |
| referência | `references/config.md`, `compose.md` | Config `.claude/ui-evidence.json` (achada por `$UI_EVIDENCE_CONFIG` ou subindo a partir do diretório atual) e composição antes/depois. |

O que é do projeto (como subir o app local, como ler os componentes e telas
que o app tem, dados de teste) não vira campo de config: fica em arquivos de referência do
próprio projeto, listados em `references` da config. O plugin não traz servidor
MCP; fixe a versão do `@playwright/mcp` que você usa. Respostas verificadas (permissões, nomes de ferramenta, versão do Playwright)
e o que foi testado de ponta a ponta estão em
[`plugins/ui-evidence/README.md`](plugins/ui-evidence/README.md).

### `ui-verify`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/ui-verify:ui-verify <ticket-ou-descrição> [repro\|verify] [<alvo>]` | Planeja, executa e julga uma verificação de UI num ambiente nomeado (int, local, staging...). `repro` reproduz um bug (o resultado real do ticket é o desfecho esperado); `verify` confere uma feature contra os critérios de aceite. Roda na sessão principal, porque só ela pergunta ao usuário: enquadra, planeja, pergunta, roda os estágios só de leitura, replaneja se a medição contradiz uma pré-condição, aprova as escritas, roda os estágios de escrita e gravação (via `ui-evidence`), dá o veredito e fecha com README, traces empacotados e vídeos aparados. Confere a conta depois de cada troca de usuário. Tudo é referido por nomes hierárquicos (verificação › estágio › passo), nunca por `S7` ou `W4`. |
| agente | `ui-verify:ui-planner` | Opus. Expande as pré-condições a partir do código, do catálogo de UI e das notas de planejamento do projeto; escolhe estágios, o tier de executor de cada escrita e as leituras do oráculo; escreve `plan.md`. Nunca abre navegador. |
| agente | `ui-verify:ui-browser`, `ui-verify:ui-browser-measure` | Sonnet ou Haiku, como o plano manda. Executam um estágio aprovado pelo Playwright MCP, dentro de um trace, e devolvem fatos. O `measure` acrescenta leituras `evaluate` somente-leitura, só com a expressão exata listada no plano. |
| script | `scripts/pack-trace.py`, `trim-idle-video.py`, `trace-summary.py`, `session-usage.py` | Empacota um trace por id sem misturar os da sessão; apara os trechos parados de uma gravação e junta as partes de um caso; resume um trace Jaeger por span; mede o consumo de tokens de uma sessão por papel, com janela `--since`/`--until`. |
| referência | `references/plan-format.md`, `target-profile.md`, `project-config.md`, `catalog-contract.md` | O contrato do plano, o que o projeto escreve por ambiente, a config `.claude/ui-verify.json` e o catálogo de UI opcional. |

O que é do projeto fica no projeto: perfis de alvo (hosts, login, conferência de
conta, política de escrita com autor e data da decisão, evidência de backend,
checagem de build), catálogo de UI, notas de planejamento e, se houver, um
agente que lê logs e traces. Um perfil pode declarar o alvo como sandbox: as
escritas são anunciadas e rodam sem parada de aprovação, e o que o perfil
reserva (resets, apagar dados existentes) continua pedindo um sim. Detalhes,
requisitos (Playwright MCP com `--caps devtools`, plugin `ui-evidence`) e o que
não foi verificado estão em [`plugins/ui-verify/README.md`](plugins/ui-verify/README.md).

### `review-tooling`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/review-tooling:build` | Constrói, para um sistema ou grupo de repos, ferramentas que aceleram e afinam a revisão de MRs. Levanta o histórico de revisão pela API da forja, cataloga os canais arquiteturais onde componentes se encontram (rotas, clientes HTTP, filas, GraphQL, atualizações ao vivo, telas, stores, config) com o alcance medido de cada um, guia um extrator determinístico que lê o código em qualquer ref sem compilar e desenha views base × head: contexto na base, diff por canal, perguntas por tipo de elemento tiradas de revisões passadas. Mede antes de desenhar, congela expectativas antes do código e prova que nada se perdeu a cada camada. Termina gerando as duas skills do próprio sistema. Não revisa nada. |
| referência | `references/worked-example.md` | Um build completo (.NET com MassTransit, EventFlow e Refit, pacotes NuGet, BFFs NestJS GraphQL, UIs React/Apollo, Helm): a ordem, o que cada passo ensinou, e por stack o que ler, o que junta as duas pontas e as armadilhas que apareceram. |
| referência | `references/review-ticket-template.md`, `review-gap-template.md` | Moldes da skill que revisa os MRs de um ticket pela view (sem postar nada) e da que transforma um erro da view numa correção medida e com regressão, mais os contratos dos dois scripts que a primeira usa. |

O plugin não traz código: o extrator e a view são escritos para o sistema-alvo,
no workspace dele. O exemplo é um ponto de partida para pesquisar, não um molde.

### `course-builder`

| Componente | Nome | O que faz |
| --- | --- | --- |
| skill | `/course-builder:build` | Constrói um curso de domínio verificado sobre um produto e o seu código, para um aprendiz. Entrevista o aprendiz, mapeia os pontos de contato (código, telas, specs, tickets, ambientes) num dossiê com nível de confiança por item, desenha o currículo, produz o capítulo 1 como modelo de qualidade e depois os demais sem paradas. Cada afirmação é conferida contra a fonte reaberta antes de qualquer áudio; o que não se confirma vira pergunta aberta. Funciona no dia um, sem base de conhecimento: o dossiê faz esse papel. |
| agent | `course-claim-verifier` | Relê um capítulo com contexto limpo, reabre a fonte de cada afirmação e aponta o que não sustenta a frase, o que não tem fonte e inferência apresentada como fato. Só lê. |
| kit | `kit/` | Copiado para a pasta de cada curso: o builder com checagem mecânica das afirmações (trecho no código na ref publicada, nota, dossiê, captura) e fixação da data e dos commits verificados, diagramas SVG (ER, visão de serviços, sequência) com checagem de sobreposição, índice com busca, navegação, servidor local e narração local opcional (Piper no navegador). |
| exemplo | `examples/m1/c1.chapter.mjs` | Um capítulo completo de um produto fictício, com todos os campos que o builder lê. |

Extraído de um curso real de 28 capítulos. O que esse curso provou e o que foi
acrescentado sem prova está em [`plugins/course-builder/EVOLUTION.md`](plugins/course-builder/EVOLUTION.md).

## Estrutura do repositório

```
claude-tookit/
├── .claude-plugin/
│   └── marketplace.json              # catálogo: lista todos os plugins do repo
├── plugins/
│   ├── code-review/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── skills/quick-review/SKILL.md
│   │   ├── skills/pr-tour/
│   │   │   ├── SKILL.md
│   │   │   ├── html.md              # modo --html (Lavish), compartilhado com o plan-tour
│   │   │   └── examples/            # few-shot por tipo de diagrama + prosa + contratos, via ${CLAUDE_SKILL_DIR}
│   │   ├── skills/plan-tour/
│   │   │   ├── SKILL.md             # delta prospectivo: reusa os examples do pr-tour via ${CLAUDE_PLUGIN_ROOT}
│   │   │   └── examples/prospective.md
│   │   └── agents/
│   │       ├── security-reviewer.md
│   │       └── mapper.md            # pr-tour em diff grande: fatos por grupo, em Sonnet
│   ├── mutation-testing/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── skills/incremental-dotnet-mutation/SKILL.md
│   │   ├── reference/runbook.md
│   │   ├── scripts/line-span.py
│   │   └── tests/                # conversão de spans + casos de aceitação
│   ├── model-router/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── reference/               # compartilhado pelas skills, via ${CLAUDE_PLUGIN_ROOT}
│   │   │   ├── routing-core.md      # rubrica, tiers, desempate, thresholds — sem modelos
│   │   │   ├── review-escalation.md # R0–R4: quando comprar uma perspectiva independente
│   │   │   ├── policies/            # uma por provedor, progressive disclosure
│   │   │   │   ├── anthropic.md
│   │   │   │   └── openai.md
│   │   │   ├── prompting/
│   │   │   │   ├── core.md          # invariantes: semantic lock + transformação mínima
│   │   │   │   ├── anthropic.md     # deltas Haiku/Sonnet/Opus/Fable
│   │   │   │   ├── openai.md        # deltas Luna/Sol/Astra
│   │   │   │   └── harnesses.md     # Claude Code, Codex, API
│   │   │   ├── calibration.md
│   │   │   └── calibration.example.jsonl
│   │   ├── skills/choose-model/SKILL.md    # roteia tarefa atômica; multi-modelo → encaminha
│   │   ├── skills/plan-execution/SKILL.md  # decompõe primeiro, roteia cada parte depois
│   │   ├── skills/prepare-prompt/SKILL.md  # adapta prompt ao modelo/harness já escolhidos
│   │   └── skills/log-calibration/
│   │       ├── SKILL.md
│   │       └── log-calibration.py   # único caminho de escrita (append-only)
│   ├── execution-router/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── skills/choose-execution/SKILL.md
│   │   ├── skills/compose-execution/SKILL.md # bounded advisory checkpoints
│   │   ├── skills/plan-execution/
│   │   │   ├── SKILL.md           # experimental cross-family advisory plan
│   │   │   └── plan-contract.md   # family contracts, examples and daily trial
│   │   ├── skills/determinize/
│   │   │   ├── SKILL.md           # exact extraction contract and semantic residual
│   │   │   └── examples.md        # partial, rejected, uneconomic and already-exact cases
│   │   ├── skills/typify/
│   │   │   ├── SKILL.md           # state, questions, policy, evaluation and residual
│   │   │   └── examples.md        # independent labels, ranking and rejected designs
│   │   ├── reference/
│   │   │   ├── architecture.md    # end-state design and staged delivery
│   │   │   ├── shape-scan.md      # optional Jev contract and local policy
│   │   │   ├── scan-request.json  # fixed independent questions and thresholds
│   │   │   ├── residual-record.md # resumable accounting and termination cases
│   │   │   └── typed-decisions.md # canonical TypeSafe guidance and Jev adapter mapping
│   │   ├── scripts/route-scan.mjs # pure policy; stdin JSON -> stdout JSON
│   │   ├── scripts/compose-residual.mjs # pure residual accounting; no dispatch
│   │   └── tests/                # policy tests and behavioral acceptance cases
│   ├── intent-compiler/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── reference/               # compartilhado pelas skills, via ${CLAUDE_PLUGIN_ROOT}
│   │   │   ├── compression-core.md  # corte redutível/irredutível, rubrica, portão, modos
│   │   │   ├── polysemous.md        # prior dos termos que não comprimem (progressive disclosure)
│   │   │   ├── lexicon.md
│   │   │   └── lexicon.example.jsonl
│   │   ├── skills/compile/SKILL.md  # intenção crua → prompt ancorado, com o que foi removido
│   │   ├── skills/expand/SKILL.md   # o espelho: a conta dos frames que o prompt importa
│   │   └── skills/log-lexicon/
│   │       ├── SKILL.md
│   │       └── log-lexicon.py       # único caminho de escrita (append-only)
│   ├── codex-agents/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── reference/dispatch.md    # tiers + comando + as 6 regras de empacotamento
│   │   ├── schemas/                 # contrato de saída via --output-schema
│   │   │   ├── qa-findings.json
│   │   │   └── ux-findings.json
│   │   ├── skills/delegate/SKILL.md # "delegue ao codex X" → prompt auto-contido
│   │   └── agents/                  # papéis que rodam a análise no luna
│   │       ├── codex-qa.md
│   │       └── codex-ux.md
│   ├── git-narrator/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── reference/narration-core.md  # bloco comum às duas skills
│   │   ├── skills/narrate/
│   │   │   ├── SKILL.md             # fase 1: análise e plano
│   │   │   └── execution-protocol.md
│   │   ├── skills/narrate-wip/SKILL.md  # modo forward: commits semânticos do WIP
│   │   └── agents/executor.md       # fase 2: execução mecânica
│   ├── comment-curator/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── skills/curate/SKILL.md   # orquestra: escopo, inventário, aprovação, edição
│   │   └── agents/verifier.md       # vereditos em Sonnet, read-only
│   ├── sessions/
│   │   ├── .claude-plugin/plugin.json
│   │   └── skills/name/SKILL.md
│   ├── output-styler/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── output-styles/visual.md  # registro visual permanente (ative em /config → Output style)
│   │   └── skills/restyle/
│   │       ├── SKILL.md
│   │       ├── help.md              # catálogo do --help (só entra em contexto com --help)
│   │       └── styles/              # um por estilo, lidos via ${CLAUDE_SKILL_DIR}
│   ├── devops-tools/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── skills/deploy-check/SKILL.md
│   │   ├── commands/changelog.md
│   │   ├── hooks/hooks.json
│   │   ├── scripts/guard-destructive-commands.py
│   │   └── .mcp.json.example
│   ├── arch-docs/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── reference/
│   │   │   ├── right-sizing.md      # núcleo: teste econômico, significância, escada de artefatos
│   │   │   └── templates/           # haiku/overview, adr, c4 context/containers, readme-mapa
│   │   ├── skills/init/SKILL.md     # scaffold na medida certa (sabe recomendar menos)
│   │   ├── skills/adr/SKILL.md      # um ADR por decisão, entrevista obrigatória
│   │   └── agents/drift-reviewer.md # update | record | clear por diff
│   ├── knowledge/
│   │   ├── .claude-plugin/plugin.json
│   │   ├── reference/
│   │   │   ├── config.md            # .claude/knowledge.json: store, idioma, pastas, fontes, ranking
│   │   │   ├── config.example.json  # exemplo completo: basic-memory + várias fontes
│   │   │   ├── claims.md            # contrato claim list + vereditos (skill e agentes)
│   │   │   ├── note-writing.md      # guia de escrita default (substituível via `style`)
│   │   │   └── stores/              # um adaptador por store, progressive disclosure
│   │   │       ├── markdown.md
│   │   │       ├── basic-memory.md
│   │   │       └── mcp.md
│   │   ├── skills/harvest/
│   │   │   ├── SKILL.md             # triagem → pesquisa → revisão → rascunho, com dois gates
│   │   │   └── session-transcript.py # JSONL de sessão anterior → transcript legível
│   │   ├── skills/detour/
│   │   │   ├── SKILL.md             # o que não entendo → entrevista → camadas + contexto → alvos → mapa com você → handoff
│   │   │   └── examples/            # handoff.md (uma linha, EF Core) e multi-thread.md (várias linhas conectadas)
│   │   └── agents/
│   │       ├── harvest-researcher.md # claims com fonte, Opus medium, read-only
│   │       └── harvest-reviewer.md   # veredito por claim, contexto limpo, Sonnet medium
│   └── ui-evidence/
│       ├── .claude-plugin/plugin.json
│       ├── README.md                # requisitos, fatos verificados, aceite
│       └── skills/ui-evidence/
│           ├── SKILL.md             # casos → preparar → gravar → antes/depois → restaurar → entregar
│           └── references/
│               ├── recording.md     # harness + vídeo seguro + formato do README/timeline
│               ├── config.md        # .claude/ui-evidence.json
│               └── compose.md       # imagens antes/depois
│   └── ui-verify/
│       ├── .claude-plugin/plugin.json
│       ├── README.md                # o que fica no projeto, requisitos, origem
│       ├── agents/                  # ui-planner (Opus), ui-browser, ui-browser-measure
│       ├── scripts/                 # pack-trace, trim-idle-video, trace-summary, session-usage
│       └── skills/ui-verify/
│           ├── SKILL.md             # enquadrar → planejar → perguntar → estágios → veredito → fechar
│           └── references/          # plan-format, target-profile, project-config, catalog-contract
│   └── review-tooling/
│       ├── .claude-plugin/plugin.json
│       └── skills/build/
│           ├── SKILL.md             # escopo → o que revisões pegam → canais → extrator → view → camadas → skills do sistema
│           └── references/          # worked-example, review-ticket-template, review-gap-template
│   └── course-builder/
│       ├── .claude-plugin/plugin.json
│       ├── README.md, EVOLUTION.md  # o que é, o que está provado e o que não
│       ├── agents/                  # course-claim-verifier (contexto limpo, só lê)
│       ├── kit/                     # builder, diagramas, navegação, servidor, narração; copiado para cada curso
│       ├── examples/m1/             # um capítulo completo, produto fictício
│       └── skills/build/
│           ├── SKILL.md             # briefing → dossiê → currículo → capítulo modelo → produção sem paradas
│           └── references/          # interviews, recon-dossier, curriculum, chapter-cycle, capture, production
├── scripts/validate-marketplace.mjs  # validação local e no CI
├── scripts/validate-diagrams.mjs     # valida os diagramas mermaid dos plugins
└── .github/workflows/validate.yml
```

Nenhuma pasta dentro de um plugin é obrigatória. Um plugin pode ter só uma skill,
só um hook, ou os cinco tipos de componente.

## Adicionar um plugin novo

1. Crie `plugins/<nome>/` com os componentes que quiser:

   | Pasta | Conteúdo | Vira |
   | --- | --- | --- |
   | `skills/<nome>/SKILL.md` | markdown com frontmatter | `/<plugin>:<nome>` |
   | `commands/<nome>.md` | markdown "solto" (mesma coisa que skill, sem pasta) | `/<plugin>:<nome>` |
   | `agents/<nome>.md` | frontmatter com `name` + `description` | subagente `<plugin>:<nome>` |
   | `hooks/hooks.json` | matchers de evento | roda automaticamente |
   | `.mcp.json` | servidores MCP | ferramentas MCP |

2. Crie `plugins/<nome>/.claude-plugin/plugin.json`. Só `name` é obrigatório.

3. Adicione a entrada em `.claude-plugin/marketplace.json`:

   ```json
   {
     "name": "meu-plugin",
     "source": "./plugins/meu-plugin",
     "description": "O que ele faz",
     "category": "utilities"
   }
   ```

4. Rode `node scripts/validate-marketplace.mjs` antes de commitar.

## Desenvolver localmente

Plugins são **copiados** para `~/.claude/plugins/cache` na instalação — não rodam
a partir desta pasta. Para iterar sem publicar:

```
/plugin marketplace add ./caminho/para/claude-tookit
/plugin install devops-tools@jr-claude-toolkit
```

Mudanças em `SKILL.md` valem na hora. Mudanças em `hooks/`, `agents/`,
`.mcp.json` e `plugin.json` exigem `/reload-plugins` ou reinstalar o plugin.

Se você tiver a CLI à mão, `claude plugin validate ./plugins/<nome> --strict`
complementa o validador deste repo (ele checa frontmatter contra o schema real).

## Validação

```
node scripts/validate-marketplace.mjs
node scripts/validate-diagrams.mjs
```

Sem dependências, Node 18+. Rodam no CI a cada push ([`validate.yml`](.github/workflows/validate.yml)).
O `validate-diagrams.mjs` valida todo bloco de código `mermaid` sob `plugins/`
(inclusive indentado ou em blockquote) em duas
camadas: sintaxe pelo parser oficial do Mermaid (via
`npx @zabaca/mermaid-validate`, pulado com aviso se `npx` faltar ou com
`--no-npx`) e checagens estruturais que o parser não faz — índice de
`linkStyle` dentro do número de arestas e `class`/`:::` apontando para
`classDef` declarado.
Verifica:

- `marketplace.json` — JSON válido, `name` kebab-case e não reservado, `owner.name`, nomes de plugin únicos;
- toda `source` relativa aponta para um diretório que existe, sem `../`;
- cada `plugin.json` — `name` kebab-case, tipos corretos, caminhos de componente dentro do plugin;
- cada skill tem `SKILL.md` com `description`; cada agent tem `name` + `description` e não usa campos proibidos (`hooks`, `mcpServers`, `permissionMode`);
- `hooks.json` — scripts referenciados existem, são executáveis e usam `${CLAUDE_PLUGIN_ROOT}`;
- diretórios em `plugins/` que ficaram de fora do catálogo.

## Pegadinhas

- **Sem `../`.** Um plugin não pode referenciar arquivos fora da própria pasta.
  Para código compartilhado, duplique ou use symlink.
- **`${CLAUDE_PLUGIN_ROOT}` em todo caminho** dentro de hooks e `.mcp.json`.
  Caminho relativo à raiz do projeto quebra, porque o plugin roda do cache.
- **Nome de marketplace é único por usuário.** Adicionar outro marketplace com
  `name: "jr-claude-toolkit"` sobrescreve este.
- **`version` está omitido de propósito** nos `plugin.json` daqui. Sem ele, o
  Claude Code usa o SHA do commit — todo commit vira uma versão nova e o
  auto-update funciona sozinho. Se um dia quiser releases fixos, adicione
  `"version": "1.0.0"` e faça o bump manualmente a cada mudança.
- **Nomes reservados.** `anthropic-*`, `claude-*-plugins`, `agent-skills` e
  parecidos são bloqueados para marketplaces de terceiros — o validador checa.

## Docs

- [Plugins](https://code.claude.com/docs/en/plugins.md)
- [Plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces.md)
- [Plugins reference](https://code.claude.com/docs/en/plugins-reference.md)
- [Skills](https://code.claude.com/docs/en/skills.md)
- [Hooks](https://code.claude.com/docs/en/hooks.md)

## Licença

MIT
