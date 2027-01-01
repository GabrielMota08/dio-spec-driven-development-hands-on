import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import {
  registeredGames,
  resolveGameStrategy,
} from "../src/domain/game/game-registry.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

describe("game-registry e fronteira GameStrategy", () => {
  it("registra super-mario-world e zelda-alttp", () => {
    expect(registeredGames()).toContain("super-mario-world");
    expect(registeredGames()).toContain("zelda-alttp");
  });

  it("falha rápido para jogo não registrado", () => {
    expect(() => resolveGameStrategy("jogo-inexistente")).toThrowError(
      /Jogo desconhecido "jogo-inexistente"/,
    );
  });

  it("compila AppModule.forGame('zelda-alttp') sem duplicar serviços", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.forGame("zelda-alttp")],
    }).compile();

    expect(moduleRef.get(AppModule)).toBeInstanceOf(AppModule);
    expect(moduleRef.get(PlayerProfilerService)).toBeInstanceOf(
      PlayerProfilerService,
    );
    expect(moduleRef.get(ProgressionAdvisorService)).toBeInstanceOf(
      ProgressionAdvisorService,
    );
  });

  it("o mesmo PlayerProfilerService aplica thresholds distintos por GameStrategy", () => {
    const busSmw = new EventBusDouble();
    const busZelda = new EventBusDouble();
    const profilesSmw: string[] = [];
    const profilesZelda: string[] = [];

    new PlayerProfilerService(busSmw, resolveGameStrategy("super-mario-world"));
    new PlayerProfilerService(busZelda, resolveGameStrategy("zelda-alttp"));

    busSmw.subscribe(GAME_TOPIC.profileChanged, (e) =>
      profilesSmw.push(e.data.profile),
    );
    busZelda.subscribe(GAME_TOPIC.profileChanged, (e) =>
      profilesZelda.push(e.data.profile),
    );

    // Dungeons de 85s são rápidas para Zelda (limite 120s), mas longas para SMW (limite 60s).
    const eventos: GameEvent[] = [
      { type: GAME_TOPIC.areaEntered, sessionId: "s1", ts: 0, data: { area: "light-world-hyrule" } },
      { type: GAME_TOPIC.levelStarted, sessionId: "s1", ts: 100, data: { level: "hyrule-castle" } },
      { type: GAME_TOPIC.levelCompleted, sessionId: "s1", ts: 200, data: { level: "hyrule-castle", exit: "normal", durationMs: 85_000 } },
      { type: GAME_TOPIC.levelStarted, sessionId: "s1", ts: 300, data: { level: "eastern-palace" } },
      { type: GAME_TOPIC.levelCompleted, sessionId: "s1", ts: 400, data: { level: "eastern-palace", exit: "normal", durationMs: 85_000 } },
    ];

    for (const ev of eventos) {
      busSmw.publish(ev);
      busZelda.publish(ev);
    }

    expect(profilesSmw.at(-1)).toBe("casual");
    expect(profilesZelda.at(-1)).toBe("speedrunner");
  });

  it("o mesmo ProgressionAdvisorService detecta gating específico de Zelda ALttP", () => {
    const bus = new EventBusDouble();
    const recs: { message: string; evidence: { wikiPage: string } }[] = [];
    const index = loadKnowledge("zelda-alttp", "openwiki");
    new ProgressionAdvisorService(
      bus,
      index,
      resolveGameStrategy("zelda-alttp"),
    );
    bus.subscribe(GAME_TOPIC.recommendations, (e) => recs.push(e.data));

    bus.publish({
      type: GAME_TOPIC.areaEntered,
      sessionId: "z1",
      ts: 0,
      data: { area: "light-world-hyrule" },
    });
    bus.publish({
      type: GAME_TOPIC.levelStarted,
      sessionId: "z1",
      ts: 100,
      data: { level: "desert-palace" },
    });

    const gating = recs.find((r) => r.message.includes("Acesso bloqueado"));
    expect(gating).toBeDefined();
    expect(gating?.message).toContain("eastern-palace");
    expect(gating?.message).toContain("Book of Mudora");
    expect(gating?.evidence.wikiPage).toBe(
      "openwiki/zelda-alttp/levels/desert-palace.md",
    );
  });

  it("preserva yoshis-island / Iggy's Castle como primeiro objetivo de Super Mario World", () => {
    const bus = new EventBusDouble();
    const recs: { message: string; evidence: { wikiPage: string } }[] = [];
    const index = loadKnowledge("super-mario-world", "openwiki");
    new ProgressionAdvisorService(
      bus,
      index,
      resolveGameStrategy("super-mario-world"),
    );
    bus.subscribe(GAME_TOPIC.recommendations, (e) => recs.push(e.data));

    bus.publish({
      type: GAME_TOPIC.areaEntered,
      sessionId: "m1",
      ts: 0,
      data: { area: "yoshis-island" },
    });

    expect(recs[0]?.message).toContain("Iggy's Castle");
    expect(recs[0]?.evidence.wikiPage).toBe(
      "openwiki/super-mario-world/areas/yoshis-island.md",
    );
  });
});
