# ADR-0003 · Fronteira multi-jogo via GameStrategy

## Contexto

O Game Copilot nasceu atendendo apenas **Super Mario World** (`super-mario-world`). Embora a wiki já estivesse organizada por slug em `openwiki/<game-slug>/`, o motor de regras ainda carregava acoplamentos explícitos ao Mario:

- `AdvisorModule` fixava `loadKnowledge("super-mario-world")`.
- `emptyWorldState()` iniciava `currentArea` como `"yoshis-island"`.
- `nextGoalArea()` ignorava `"star-road"` por string literal.
- `progressionRecommendation()` conhecia apenas o gating de auto-loop da *Forest of Illusion* (`normal.goesTo === levelId`) e o contexto de power-up `"castelos"`.
- `inferProfile()` usava thresholds fixos de duração de fase (`60_000ms`), adequados a fases curtas de plataforma, mas estreitos para dungeons de ação-aventura.
- `AreaId` em `game-events.ts` era uma união fechada das 6 áreas do Mario.

Ao evoluir o copiloto para um segundo jogo — **The Legend of Zelda: A Link to the Past** (`zelda-alttp`) — precisamos suportar os dois jogos sem duplicar `PlayerProfilerService`, `ProgressionAdvisorService`, `loadKnowledge`, `EventBusService` ou `console-ui`.

## Decisão

Introduzir o contrato **`GameStrategy`** (`src/domain/game/game-strategy.ts`) e um **registro por slug** (`src/domain/game/game-registry.ts`), mantendo o motor de regras único e determinístico:

1. **O que é comum (fica no motor)**:
   - Os 7 tópicos MQTT `game/#` e o envelope `{ type, sessionId, ts, data }`.
   - O `EventBusService` (`MqttEventBus` em runtime, `EventBusDouble` nos testes).
   - O `loadKnowledge(gameSlug)` e o `KnowledgeIndex` (`areas`, `levels`, `powerUps`, `bosses`, `switchPalaces`).
   - O algoritmo de agregação de sinais de `PlayerProfilerService` e `inferProfile(state, config)`.
   - O ciclo de vida, deduplicação e publicação de recomendações de `ProgressionAdvisorService`.
   - O `playthrough-runner` (`parseFita`, `runPlaythrough`) e a `console-ui`.

2. **O que é específico de cada jogo (vai para a `GameStrategy`)**:
   - Identidade: `slug`, `displayName`, `initialArea`, `optionalAreas`.
   - Configuração de inferência de perfil: `profilerConfig` (`bootstrapEvents`, `speedMedianMs`, `completionSecrets`, `completionCollects`).
   - Regras de gating customizadas: `findGating(index, state)` — SMW detecta auto-loop (`normal.goesTo === levelId`); Zelda ALttP detecta dungeon/área acessada com pré-requisitos ainda não cumpridos (ex.: `desert-palace` sem `book-of-mudora` ou `palace-of-darkness` sem derrotar `agahnim`).
   - Seleção de item/power-up para boss: `findBossItem(index, bossLevel)`.
   - Mensagens e vocabulário de domínio na recomendação (ex.: *"castelo"* e *"power-up"* no SMW; *"dungeon"* e *"item"* em Zelda ALttP).

3. **Seleção do jogo no runtime**:
   - `AppModule.forGame(gameSlug)` injeta `KNOWLEDGE_INDEX` (carregado de `openwiki/<gameSlug>/`) e `GAME_STRATEGY` (resolvida pelo registro).
   - `AppModule` padrão continua carregando `process.env.GAME ?? "super-mario-world"` para compatibilidade total.
   - `demo.ts` aceita `game=<slug>` e resolve automaticamente a fita em `src/game/fitas/<game>/<fita>.json` (ou `src/game/fitas/<fita>.json` para `super-mario-world`).

## Alternativas consideradas

- **Duplicar `ProfilerService` e `AdvisorService` por jogo**: rejeitado — duplica orquestração, deduplicação, assinatura MQTT e testes, violando o objetivo do desafio.
- **Colocar condicionais `if (game === "zelda-alttp")` dentro das regras**: rejeitado — dificulta adicionar um terceiro jogo e mistura vocabulário de domínios diferentes no mesmo arquivo.
- **Criar um barramento ou contrato de eventos separado para Zelda**: rejeitado — quebraria a promessa central do projeto (*"amanhã você pluga o jogo que quiser na mesma interface"*).

## Consequências

- **Positivas**: adicionar um 3º jogo exige apenas (a) pasta `openwiki/<slug>/`, (b) uma nova implementação de `GameStrategy`, (c) registro no `GAME_STRATEGIES` e (d) fitas JSON. Nenhum serviço Nest, transporte ou script de validação muda.
- **Positivas**: zero regressão em `super-mario-world` — os testes, fitas e thresholds originais permanecem preservados.
- **Atenção**: `scripts/check-wiki.mjs` e `knowledge-loader.ts` continuam exigindo os tipos estruturais canônicos (`area`, `level`, `power-up`, `boss`, `switch-palace` opcional). Em Zelda ALttP, dungeons são modeladas como `level`, itens-chave como `power-up` e chefes como `boss` — a prosa e as mensagens usam o vocabulário Zelda.
