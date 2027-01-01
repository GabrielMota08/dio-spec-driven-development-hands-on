import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { GAME_TOPIC } from "../src/domain/events/game-events.js";
import { resolveGameStrategy } from "../src/domain/game/game-registry.js";
import { parseFita, runPlaythrough } from "../src/game/playthrough-runner.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { attachConsole } from "../src/presentation/console/console-ui.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

async function runZeldaFita(fitaName: string) {
  const bus = new EventBusDouble();
  const strategy = resolveGameStrategy("zelda-alttp");
  const index = loadKnowledge("zelda-alttp", "openwiki");
  new PlayerProfilerService(bus, strategy);
  new ProgressionAdvisorService(bus, index, strategy);

  const profiles: string[] = [];
  const recommendations: { profile: string; message: string; wikiPage: string }[] = [];
  const consoleLines: string[] = [];

  bus.subscribe(GAME_TOPIC.profileChanged, (e) => profiles.push(e.data.profile));
  bus.subscribe(GAME_TOPIC.recommendations, (e) =>
    recommendations.push({
      profile: e.data.profile,
      message: e.data.message,
      wikiPage: e.data.evidence.wikiPage,
    }),
  );
  attachConsole(bus, (line) => consoleLines.push(line));

  const json = readFileSync(
    new URL(`../src/game/fitas/zelda-alttp/${fitaName}.json`, import.meta.url),
    "utf8",
  );
  const fita = parseFita(json);
  await runPlaythrough(fita, bus, { speed: 0 });
  await bus.drain();

  return { profiles, recommendations, consoleLines };
}

describe("Fitas de playthrough — Zelda: A Link to the Past", () => {
  it("casual: infere casual, detecta gating do Desert Palace e recomenda Bow contra Armos Knights", async () => {
    const { profiles, recommendations } = await runZeldaFita("casual");
    expect(profiles.at(-1)).toBe("casual");
    expect(
      recommendations.some(
        (r) =>
          r.message.includes("Desert Palace") &&
          r.message.includes("Book of Mudora") &&
          r.wikiPage === "openwiki/zelda-alttp/levels/desert-palace.md",
      ),
    ).toBe(true);
    expect(
      recommendations.some(
        (r) =>
          r.message.includes("Armos Knights") || r.message.includes("Bow"),
      ),
    ).toBe(true);
  });

  it("completionist: infere completionist com segredos e coletas", async () => {
    const { profiles, recommendations } = await runZeldaFita("completionist");
    expect(profiles.at(-1)).toBe("completionist");
    expect(
      recommendations.every((r) => r.wikiPage.startsWith("openwiki/zelda-alttp/")),
    ).toBe(true);
  });

  it("speedrunner: infere speedrunner e recomenda Magic Hammer contra Helmasaur King", async () => {
    const { profiles, recommendations } = await runZeldaFita("speedrunner");
    expect(profiles.at(-1)).toBe("speedrunner");
    expect(
      recommendations.some(
        (r) =>
          r.message.includes("Magic Hammer") &&
          r.wikiPage === "openwiki/zelda-alttp/power-ups/magic-hammer.md",
      ),
    ).toBe(true);
  });
});
