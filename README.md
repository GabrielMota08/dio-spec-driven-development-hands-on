# Game Copilot

Assistente de gameplay multi-jogo: **telemetria de gameplay → barramento de eventos → motor de regras determinístico → recomendações no console**. Desenvolvido em estágios, um por ticket, pelo ciclo de Spec-Driven Development com as Skills do Matt Pocock (`@grill-with-docs` → `@to-spec` → `@to-tickets` → `@implement`/`@tdd`/`@code-review` → `@retro`).

Hoje o mesmo motor atende dois jogos sem duplicar regras, serviços ou contratos:
- **Super Mario World** (`super-mario-world`) — projeto base do curso
- **The Legend of Zelda: A Link to the Past** (`zelda-alttp`) — evolução deste desafio

> Curso: [Spec-Driven Development (DIO)](https://github.com/thpoiani/dio-spec-driven-development) · Slides desta aula: [Spec-Driven Development: da spec ao produto](https://thpoiani.github.io/dio-spec-driven-development-hands-on/).

## Evolução do desafio: The Legend of Zelda: A Link to the Past (`zelda-alttp`)

### Jogo escolhido e decisões da spec

O segundo jogo escolhido foi **The Legend of Zelda: A Link to the Past (SNES)** (`zelda-alttp`), pelo gating clássico baseado em **dungeons**, **pré-requisitos** e **itens-chave**. A spec completa (com os tickets prontos para GitHub Issues) está em [`docs/specs/zelda-alttp-spec.md`](./docs/specs/zelda-alttp-spec.md) e a decisão arquitetural em [`docs/adr/0003-multi-game-strategy-boundary.md`](./docs/adr/0003-multi-game-strategy-boundary.md).

| Decisão | Super Mario World | Zelda: A Link to the Past |
|---|---|---|
| **Eventos** | 7 tópicos canônicos `game/#` | **Os mesmos 7 tópicos** (`AreaId` aceita qualquer slug) |
| **Wiki (`openwiki/`)** | `openwiki/super-mario-world/` (39 entidades) | `openwiki/zelda-alttp/` (23 entidades: 4 áreas, 8 dungeons, 5 itens-chave, 6 bosses) |
| **Gating** | Auto-loop da Forest of Illusion (`normal.goesTo === levelId`) → saída secreta | Pré-requisitos não concluídos ao iniciar dungeon (ex.: `desert-palace` exige `eastern-palace` e recomenda `book-of-mudora`) |
| **Item para boss** | `recommendedFor` contém `"castelos"` (ex.: `cape-feather`) | `recommendedFor` casa com `boss`, `level` ou `"bosses"` (ex.: `bow`, `magic-hammer`) |
| **Thresholds de perfil** | `speedMedianMs: 60_000`, `completionCollects: 4` | `speedMedianMs: 120_000`, `completionCollects: 3` (dungeons são mais longas que fases) |
| **Vocabulário** | fase, castelo, saída secreta, power-up | dungeon, boss, entrada secreta, item-chave (*Avoid*: "quest", "batalha") |

**O que ficou de fora (non-goals explícitos):**
- Todas as 12 dungeons e cada Heart Piece/garrafa/medalhão do overworld completo — a entrega cobre o arco essencial *Light World → Death Mountain → Dark World* (`hyrule-castle` até `ganons-tower`).
- Adaptação do `WorldAdvisor` em Python para o segundo jogo (fica como próxima evolução separada).
- Captura de tela ou leitura de memória de emulador SNES.

### Como o motor separa o comum do específico de cada jogo

A fronteira é a interface **`GameStrategy`** (`src/domain/game/game-strategy.ts`) combinada com o registro por slug **`game-registry.ts`**:

```mermaid
flowchart LR
    CLI["demo.ts / AppModule.forGame(slug)"] --> REG["game-registry.ts"]
    CLI --> LOADER["loadKnowledge(slug)"]
    REG --> SMW["superMarioWorldStrategy"]
    REG --> ZELDA["zeldaAlttpStrategy"]
    LOADER --> IDX["KnowledgeIndex"]
    SMW --> ENG["Motor único:<br/>PlayerProfilerService +<br/>ProgressionAdvisorService"]
    ZELDA --> ENG
    IDX --> ENG
    ENG --> OUT["game/recommendations → console-ui"]
```

- **Comum (zero duplicação):** os 7 tópicos MQTT `game/#`, `EventBusService`/`MqttEventBus`, `loadKnowledge`, `KnowledgeIndex`, agregação de sinais em `PlayerProfilerService`, deduplicação/publicação em `ProgressionAdvisorService`, ordenação de objetivos por prontidão/profundidade de pré-requisitos (`nextGoalArea`), `playthrough-runner` e `console-ui`.
- **Específico de cada jogo (`src/domain/game/strategies/`):** `slug`, `displayName`, `initialArea`, `optionalAreas`, `profilerConfig`, `findGating()`, `findBossItem()` e `formatGoalMessage()`.

Adicionar um terceiro jogo exige apenas uma nova pasta em `openwiki/<slug>/`, uma implementação de `GameStrategy`, o registro em `game-registry.ts` e as fitas JSON em `src/game/fitas/<slug>/`.

## Como executar

Requisitos: **Node 22+**, npm e **Podman com `podman compose`** (broker MQTT na porta 1883).

```bash
npm install
```

### Demo (o momento canônico)

O comando sobe o EMQX, espera o MQTTX CLI confirmar a subscrição em `game/#`, publica a fita no broker e imprime as recomendações no console enquanto os eventos aparecem no MQTTX — tudo sem comandos extras:

```bash
npm run demo                                     # padrão: super-mario-world, fita=casual
npm run demo -- game=zelda-alttp fita=casual     # Zelda: gating do Desert Palace + Bow
npm run demo -- game=zelda-alttp fita=completionist speed=2
npm run demo -- game=zelda-alttp fita=speedrunner speed=2
```

Uma fita específica do Super Mario World, acelerada:

```bash
npm run demo -- fita=casual speed=2
```

#### Saída real do console — `zelda-alttp` (capturada via `EventBusDouble`, sem broker)

```text
▶ Game Copilot — jogo "The Legend of Zelda: A Link to the Past" (zelda-alttp) · fita "casual"
[0ms] [progression-advisor] (perfil: casual)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Eastern Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[1050ms] [progression-advisor] (perfil: casual)
  Acesso bloqueado em Desert Palace: conclua antes eastern-palace e leve o Book of Mudora (traduz inscrições em Hylian antigo e libera a entrada do Desert Palace).
  evidência: openwiki/zelda-alttp/levels/desert-palace.md
[1350ms] [progression-advisor] (perfil: casual)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Eastern Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[1600ms] [progression-advisor] (perfil: casual)
  Boss em Eastern Palace: leve o Bow — ataque à distância indispensável contra inimigos e chefes blindados.
  evidência: openwiki/zelda-alttp/power-ups/bow.md

▶ Game Copilot — jogo "The Legend of Zelda: A Link to the Past" (zelda-alttp) · fita "completionist"
[0ms] [progression-advisor] (perfil: casual)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Eastern Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[1050ms] [progression-advisor] (perfil: completionist)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Eastern Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[1050ms] [progression-advisor] (perfil: completionist)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Desert Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[1800ms] [progression-advisor] (perfil: completionist)
  Próximo objetivo: avançar em death-mountain até a dungeon Tower of Hera.
  evidência: openwiki/zelda-alttp/areas/death-mountain.md

▶ Game Copilot — jogo "The Legend of Zelda: A Link to the Past" (zelda-alttp) · fita "speedrunner"
[0ms] [progression-advisor] (perfil: casual)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Eastern Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[320ms] [progression-advisor] (perfil: speedrunner)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Eastern Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[320ms] [progression-advisor] (perfil: speedrunner)
  Próximo objetivo: avançar em light-world-hyrule até a dungeon Desert Palace.
  evidência: openwiki/zelda-alttp/areas/light-world-hyrule.md
[480ms] [progression-advisor] (perfil: speedrunner)
  Boss em Palace of Darkness: leve o Magic Hammer — quebra o elmo do Helmasaur King e derruba estacas no mapa.
  evidência: openwiki/zelda-alttp/power-ups/magic-hammer.md
```

O broker também pode ser controlado à parte:

```bash
npm run broker:up     # podman compose up -d
npm run broker:down   # podman compose down
```

### App Nest

Microserviço MQTT puro (sem HTTP); exige broker já rodando:

```bash
npm run broker:up
npm start
```

A URL do broker é configurável por `MQTT_URL` (padrão: `mqtt://127.0.0.1:1883`). O broker é stock, sem usuário/senha — somente a porta 1883 é publicada. Ver [ADR-0001](./docs/adr/0001-mqtt-emqx.md).

### Qualidade

```bash
npm test             # suíte (vitest)
npm run test:watch   # suíte em watch
npm run typecheck    # tsc --noEmit
npm run check:wiki   # valida o schema da wiki OpenWiki
```

### Wiki visual (grafo do conhecimento)

A base de conhecimento (`openwiki/`) pode ser explorada como grafo interativo com leitor Markdown lado a lado:

```bash
npm install -g openwiki   # CLI (uma vez; Node 22.22+)
openwiki visualize        # abre o navegador (loopback, padrão porta 4321)
```

O grafo é construído dos links Markdown entre as páginas (`## Conexões` em cada conceito) e atualiza ao vivo conforme a wiki é editada. Opções úteis:

```bash
openwiki visualize --port 4400 --no-open    # porta específica, sem abrir o browser
openwiki visualize openwiki --export site/graph   # export estático (hospedável)
```

## O que roda hoje (`v0.8`)

| Componente | O que faz |
|---|---|
| **MqttEventBus** | contrato `EventBusService` sobre `@nestjs/microservices`: `ClientProxy.emit` com QoS 1, ponte `@EventPattern('game/#')`, `drain()` com ack antes de fechar |
| **EMQX + MQTTX CLI** | broker local sem credenciais (`compose.yaml`) e observador aberto automaticamente pela demo |
| **PlayerProfiler** | infere o perfil (`casual`, `completionist`, `speedrunner`) pela agregação dos eventos com timestamps |
| **ProgressionAdvisor** | gating (o loop da Forest of Illusion), power-up por contexto, objetivo da área — com `source` e `evidence` da wiki |
| **knowledge-loader** | wiki OpenWiki (OKF) → `KnowledgeIndex`, fail fast por arquivo/campo |
| **WorldAdvisor** | agente Python separado: assina `game/profile_changed`, lê a prosa da wiki via MCP e publica dica em pt-BR com `evidence.wikiPage` real — [como rodar](./agents/world-advisor/README.md) |
| **Console UI** | imprime perfis e recomendações com a origem e a evidência |

O contrato de eventos (7 tópicos, payloads tipados) está em `src/domain/events/game-events.ts` e documentado no [ARCHITECTURE.md](./ARCHITECTURE.md).

## Estrutura

```text
src/
├── domain/          # puro, sem Nest: tipos de evento, regras do profiler, KnowledgeIndex
├── application/     # serviços Nest: EventBus, profiler, advisor
├── infrastructure/  # adapters: knowledge-loader + mqtt (config e lifecycle do broker)
├── presentation/    # console-ui
└── game/            # fitas de playthrough (JSON), runner e demo
```

O transporte in-memory (`@nestjs/event-emitter`) foi removido; os testes usam um double síncrono do contrato em `tests/helpers/`.

## Documentação

| Documento | Conteúdo |
|---|---|
| [SCOPE.md](./SCOPE.md) | Escopo, decisões, non-goals, estágios |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitetura, componentes, contratos (eventos, perfis), fitas de demo |
| [GLOSSARY.md](./GLOSSARY.md) | Vocabulário canônico e lista de *Avoid* (naming) |
| [ADR-0001](./docs/adr/0001-mqtt-emqx.md) | Decisão do transporte MQTT/EMQX |
| [ADR-0002](./docs/adr/0002-world-advisor-python-mcp.md) | Decisão do agente `WorldAdvisor` em Python com MCP |
| [ADR-0003](./docs/adr/0003-multi-game-strategy-boundary.md) | Decisão da fronteira multi-jogo via `GameStrategy` |
| [docs/specs/zelda-alttp-spec.md](./docs/specs/zelda-alttp-spec.md) | Spec e tickets prontos para GitHub Issues do jogo `zelda-alttp` |
| [slides/outline.md](./slides/outline.md) | Esqueleto da apresentação (skill dio-slides) |
| [AGENTS.md](./AGENTS.md) | Guia para sessões de agente: estado, fluxo, decisões vinculantes |

## Como acompanhar

- **Issues**: specs e tickets de cada estágio (issue-pai + sub-issues com dependências nativas) — labels `ready-for-agent` / `ready-for-human`.
- **Pull Requests**: um PR por ticket, merged em ordem — os PRs merged são a evolução do projeto (as branches são removidas após o merge).
- **Wiki**: `openwiki/` (OpenWiki, formato OKF) — a base de conhecimento do mundo do jogo (Super Mario World).
