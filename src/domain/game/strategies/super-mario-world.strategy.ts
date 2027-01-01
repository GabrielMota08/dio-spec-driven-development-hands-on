import { type KnowledgeIndex } from "../../knowledge/knowledge-index.js";
import {
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../../progression/progression-rules.js";
import { type GameStrategy } from "../game-strategy.js";

/**
 * Estratégia específica de Super Mario World.
 * Preserva 100% do comportamento original: auto-loop da Forest of Illusion,
 * recomendação da Cape Feather para castelos e Star Road como área opcional.
 */
export const superMarioWorldStrategy: GameStrategy = {
  slug: "super-mario-world",
  displayName: "Super Mario World",
  initialArea: "yoshis-island",
  optionalAreas: ["star-road"],
  profilerConfig: {
    bootstrapEvents: 5,
    speedMedianMs: 60_000,
    completionSecrets: 2,
    completionCollects: 4,
  },

  findGating(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined {
    const looped = state.completedLevels.find((levelId) => {
      const level = index.levels.find((l) => l.id === levelId);
      const normal = level?.exits.find((exit) => exit.kind === "normal");
      return normal !== undefined && normal.goesTo === levelId;
    });
    if (looped === undefined) return undefined;

    const secret = index.levels
      .find((level) => level.id === looped)
      ?.exits.find((exit) => exit.kind === "secret");
    if (secret === undefined) return undefined;

    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `A saída normal de ${looped} não progride — o caminho é a saída secreta, que leva a ${secret.goesTo}.`,
      evidence: { wikiPage: `openwiki/super-mario-world/levels/${looped}.md` },
    };
  },

  findBossItem(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined {
    if (state.bossEngaged === undefined) return undefined;
    const castle = index.levels.find(
      (level) => level.id === state.bossEngaged?.level,
    );
    const powerUp = index.powerUps.find(
      (p) => p.recommendedFor.includes("castelos") && castle !== undefined,
    );
    if (powerUp === undefined) return undefined;

    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `Boss em ${castle?.name ?? state.bossEngaged.level}: leve o ${powerUp.name} — ${powerUp.effect}.`,
      evidence: { wikiPage: `openwiki/super-mario-world/power-ups/${powerUp.id}.md` },
    };
  },

  formatGoalMessage(goal): string {
    return `Próximo objetivo: progredir na área ${goal.area} até o castelo ${goal.castle.name}.`;
  },
};
