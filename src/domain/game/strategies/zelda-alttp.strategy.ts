import { type KnowledgeIndex } from "../../knowledge/knowledge-index.js";
import {
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../../progression/progression-rules.js";
import { type GameStrategy } from "../game-strategy.js";

/**
 * Estratégia específica de The Legend of Zelda: A Link to the Past.
 * Gating baseado em pré-requisitos de dungeon e itens-chave (ex.: Book of
 * Mudora para o Desert Palace, Agahnim/Hyrule Castle Tower para o Dark World).
 */
export const zeldaAlttpStrategy: GameStrategy = {
  slug: "zelda-alttp",
  displayName: "The Legend of Zelda: A Link to the Past",
  initialArea: "light-world-hyrule",
  optionalAreas: ["secret-caves"],
  profilerConfig: {
    bootstrapEvents: 5,
    speedMedianMs: 120_000,
    completionSecrets: 2,
    completionCollects: 3,
  },

  findGating(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined {
    const activeId = state.activeLevel;
    if (!activeId) return undefined;

    const dungeon = index.levels.find((l) => l.id === activeId);
    if (!dungeon || dungeon.prerequisites.length === 0) return undefined;

    const missing = dungeon.prerequisites.filter(
      (prereq) => !state.completedLevels.includes(prereq),
    );
    if (missing.length === 0) return undefined;

    const keyItem = index.powerUps.find((item) =>
      item.recommendedFor.includes(dungeon.id),
    );
    const itemHint = keyItem
      ? ` e leve o ${keyItem.name} (${keyItem.effect})`
      : "";

    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `Acesso bloqueado em ${dungeon.name}: conclua antes ${missing.join(", ")}${itemHint}.`,
      evidence: { wikiPage: `openwiki/zelda-alttp/levels/${dungeon.id}.md` },
    };
  },

  findBossItem(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined {
    if (state.bossEngaged === undefined) return undefined;
    const { boss, level } = state.bossEngaged;
    const dungeon = index.levels.find((l) => l.id === level);
    const item =
      index.powerUps.find((p) => p.recommendedFor.includes(boss)) ??
      index.powerUps.find((p) => p.recommendedFor.includes(level)) ??
      index.powerUps.find((p) => p.recommendedFor.includes("bosses"));
    if (item === undefined) return undefined;

    return {
      source: "progression-advisor",
      profile: state.profile,
      message: `Boss em ${dungeon?.name ?? level}: leve o ${item.name} — ${item.effect}.`,
      evidence: { wikiPage: `openwiki/zelda-alttp/power-ups/${item.id}.md` },
    };
  },

  formatGoalMessage(goal): string {
    return `Próximo objetivo: avançar em ${goal.area} até a dungeon ${goal.castle.name}.`;
  },
};
