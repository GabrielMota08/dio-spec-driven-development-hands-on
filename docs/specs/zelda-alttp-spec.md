# Spec · Expansão multi-jogo: The Legend of Zelda: A Link to the Past (`zelda-alttp`)

> Esta spec segue o formato de issue-pai + sub-issues descrito em [`docs/agents/issue-tracker.md`](../agents/issue-tracker.md), pronta para publicação nas Issues do seu fork no GitHub.

## Contexto e objetivo

Levar o **Game Copilot** de um único jogo (`super-mario-world`) para suportar um segundo jogo — **The Legend of Zelda: A Link to the Past (SNES)** (`zelda-alttp`) — sem duplicar o motor de regras (`PlayerProfiler`, `ProgressionAdvisor`), o barramento MQTT, o `knowledge-loader` ou o `console-ui`.

## Decisões de especificação

| Dimensão | Super Mario World (`super-mario-world`) | Zelda: A Link to the Past (`zelda-alttp`) |
|---|---|---|
| **Eventos** | 7 tópicos canônicos `game/#` | **Os mesmos 7 tópicos** (envelope idêntico); `AreaId` passa a aceitar slugs de qualquer jogo |
| **Áreas** | `yoshis-island` → `donut-plains` → `forest-of-illusion` → `chocolate-island` → `valley-of-bowser` (+ opcional `star-road`) | `light-world-hyrule` → `dark-world-main` → `death-mountain` (+ opcional `secret-caves`) |
| **Dungeons / Levels** | Fases e castelos com `normal`, `secret`, `keyhole` | Dungeons e marcos (`hyrule-castle`, `eastern-palace`, `desert-palace`, `tower-of-hera`, `hyrule-castle-tower`, `palace-of-darkness`, `swamp-palace`, `skull-woods`, `ganons-tower`) |
| **Gating** | Auto-loop da Forest of Illusion (`normal.goesTo === levelId`) → saída secreta | **Pré-requisitos de progressão e itens-chave**: ex. `desert-palace` exige `kakariko-book-of-mudora` (ou `eastern-palace` + `book-of-mudora`); `palace-of-darkness` exige `hyrule-castle-tower` (Agahnim derrotado) |
| **Power-ups / Itens** | `cape-feather`, `fire-flower`, `yoshi` (`recommended-for: [castelos]`) | `bow`, `book-of-mudora`, `magic-hammer`, `moon-pearl`, `master-sword` (`recommended-for: [bosses, dungeon-id...]`) |
| **Perfis (thresholds)** | `bootstrap=5`, `speedMedianMs=60000`, `completionSecrets=2`, `completionCollects=4` | `bootstrap=5`, `speedMedianMs=120000` (dungeons são mais longas), `completionSecrets=2`, `completionCollects=3` |
| **Vocabulário** | fase, castelo, saída secreta, keyhole, power-up | dungeon, boss, entrada secreta, item-chave (*Avoid*: "quest", "batalha") |

## O que ficou de fora (non-goals explícitos)

- ❌ Todas as 12 dungeons completas + overworld inteiro pixel a pixel — a primeira entrega cobre o arco essencial (Light World Pendants, Agahnim, primeiras dungeons do Dark World e Ganon's Tower) com gating real verificável.
- ❌ Tracking granular de cada Heart Piece individual ou das 13+ garrafas/medalhões.
- ❌ Alterar o `WorldAdvisor` em Python neste estágio (fica como próxima evolução em um PR separado).
- ❌ Captura de tela / leitura de memória de emulador SNES.
- ❌ Quebrar ou renomear os 7 tópicos MQTT ou as fitas originais de Super Mario World.

## Fronteira arquitetural (Strategy)

- **Interface comum**: `GameStrategy` (`src/domain/game/game-strategy.ts`) + registro `GAME_STRATEGIES` (`src/domain/game/game-registry.ts`).
- **Motor compartilhado**: `PlayerProfilerService`, `ProgressionAdvisorService`, `inferProfile`, `progressionRecommendation`, `loadKnowledge`, `playthrough-runner`, `console-ui`.
- **Estratégias isoladas**:
  - `src/domain/game/strategies/super-mario-world.strategy.ts`
  - `src/domain/game/strategies/zelda-alttp.strategy.ts`

Veja os detalhes em [ADR-0003](../adr/0003-multi-game-strategy-boundary.md).

## Tickets (sub-issues sugeridas para o GitHub)

### Ticket 1 — Wiki OpenWiki de `zelda-alttp` + fonte de detonado
- **Label**: `ready-for-agent`
- **Bloqueadores**: nenhum
- **Critérios de aceite**:
  - `knowledge/sources/zelda-alttp-walkthrough.md` registra as fontes canônicas (Zelda Wiki / resumo de detonado SNES).
  - `openwiki/zelda-alttp/` contém `schema.md`, `world-map.md`, `index.md`, `areas/`, `levels/`, `power-ups/`, `bosses/`.
  - `npm run check:wiki` passa sem erros para os dois jogos.

### Ticket 2 — Contrato `GameStrategy`, registro por slug e desacoplamento do motor
- **Label**: `ready-for-agent`
- **Bloqueadores**: nenhum
- **Critérios de aceite**:
  - `AreaId` aceita slugs de qualquer jogo sem quebrar o contrato de eventos.
  - `GameStrategy` define `slug`, `displayName`, `initialArea`, `optionalAreas`, `profilerConfig`, `findGating`, `findBossItem`, `formatGoalMessage`.
  - `inferProfile` e `progressionRecommendation` usam a `GameStrategy` sem strings hardcoded de Super Mario World.
  - `AppModule.forGame(gameSlug)` carrega wiki e estratégia correspondentes; `AppModule` padrão continua usando `GAME ?? "super-mario-world"`.
  - Todos os testes existentes de SMW continuam verdes.

### Ticket 3 — Fitas de playthrough de `zelda-alttp` e seleção pela CLI na demo
- **Label**: `ready-for-agent`
- **Bloqueadores**: Ticket 1, Ticket 2
- **Critérios de aceite**:
  - Fitas em `src/game/fitas/zelda-alttp/{casual,completionist,speedrunner}.json`.
  - `src/game/demo.ts` aceita `game=<slug>` (padrão `super-mario-world`) e resolve as fitas do jogo escolhido.
  - Testes automatizados provam os 3 perfis e recomendações com `evidence.wikiPage` apontando para páginas reais de `openwiki/zelda-alttp/`.

### Ticket 4 — Documentação, ADR-0003 e atualização do `issue-tracker.md`
- **Label**: `ready-for-human`
- **Bloqueadores**: Ticket 3
- **Critérios de aceite**:
  - `docs/adr/0003-multi-game-strategy-boundary.md` documenta a fronteira.
  - `README.md`, `ARCHITECTURE.md`, `SCOPE.md`, `GLOSSARY.md` e `AGENTS.md` refletem o suporte multi-jogo e trazem a saída real do console para `zelda-alttp`.
  - `docs/agents/issue-tracker.md` avisa para substituir o repositório pelo fork do aluno.
