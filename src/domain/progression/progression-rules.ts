import { type PlayerProfile } from "../events/game-events.js";
import { type GameStrategy } from "../game/game-strategy.js";
import {
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../knowledge/knowledge-index.js";

export type AdvisorSource = "progression-advisor";

export interface PlayerWorldState {
  sessionId: string;
  profile: PlayerProfile;
  completedLevels: string[];
  secretExitsTaken: string[];
  bossesDefeated: string[];
  currentArea: string;
  activeLevel?: string;
  bossEngaged?: { boss: string; level: string };
}

export function emptyWorldState(
  sessionId: string,
  profile: PlayerProfile,
  initialArea = "yoshis-island",
): PlayerWorldState {
  return {
    sessionId,
    profile,
    completedLevels: [],
    secretExitsTaken: [],
    bossesDefeated: [],
    currentArea: initialArea,
  };
}

export interface ProgressionRecommendation {
  source: AdvisorSource;
  profile: PlayerProfile;
  message: string;
  evidence: { wikiPage: string };
}

/** O estado de progresso da sessão, agregado da telemetria. */
export function observeWorld(
  state: PlayerWorldState,
  event: {
    type: string;
    ts: number;
    data: {
      area?: string;
      level?: string;
      exit?: string;
      boss?: string;
      reason?: string;
    };
  },
  index?: KnowledgeIndex,
): PlayerWorldState {
  const next: PlayerWorldState = { ...state };
  if (event.type === "game/telemetry/area_entered" && event.data.area) {
    next.currentArea = event.data.area;
  }
  if (event.type === "game/telemetry/level_started" && event.data.level) {
    next.activeLevel = event.data.level;
  }
  if (event.type === "game/telemetry/level_completed" && event.data.level) {
    const level = event.data.level;
    next.completedLevels = state.completedLevels.includes(level)
      ? state.completedLevels
      : [...state.completedLevels, level];
    if (event.data.exit !== undefined && event.data.exit !== "normal") {
      next.secretExitsTaken = state.secretExitsTaken.includes(level)
        ? state.secretExitsTaken
        : [...state.secretExitsTaken, level];
    }
    if (state.activeLevel === level) {
      delete next.activeLevel;
    }
    if (state.bossEngaged?.level === level) {
      delete next.bossEngaged;
    }
    const levelMeta = index?.levels.find((l) => l.id === level);
    if (levelMeta?.boss && !state.bossesDefeated.includes(level)) {
      next.bossesDefeated = [...state.bossesDefeated, level];
    }
  }
  if (event.type === "game/telemetry/boss_engaged" && event.data.boss) {
    next.bossEngaged = {
      boss: event.data.boss,
      level: event.data.level ?? "",
    };
  }
  return next;
}

function prereqDepth(
  index: KnowledgeIndex,
  levelId: string,
  visiting = new Set<string>(),
): number {
  if (visiting.has(levelId)) return 0;
  const level = index.levels.find((l) => l.id === levelId);
  if (!level || level.prerequisites.length === 0) return 0;
  visiting.add(levelId);
  const maxParent = Math.max(
    ...level.prerequisites.map((p) => prereqDepth(index, p, visiting)),
  );
  visiting.delete(levelId);
  return maxParent + 1;
}

function isExternallyBlocked(
  index: KnowledgeIndex,
  level: KnowledgeLevel,
  completedLevels: readonly string[],
): boolean {
  return level.prerequisites.some((prereqId) => {
    if (completedLevels.includes(prereqId)) return false;
    const prereq = index.levels.find((l) => l.id === prereqId);
    return prereq !== undefined && prereq.area !== level.area;
  });
}

/** A próxima área/dungeon principal ainda não concluída (ordem de área; desbloqueadas por outras áreas primeiro). */
export function nextGoalArea(
  index: KnowledgeIndex,
  state: PlayerWorldState,
  optionalAreas: readonly string[] = ["star-road"],
): { area: string; castle: KnowledgeLevel } | undefined {
  const order = [...index.areas].sort((a, b) => a.order - b.order);
  const areaOrder = new Map(order.map((a, i) => [a.id, i]));
  const candidates = index.levels.filter(
    (level) =>
      !optionalAreas.includes(level.area) &&
      level.boss &&
      level.kind === "main" &&
      !state.bossesDefeated.includes(level.id),
  );
  if (candidates.length === 0) return undefined;

  const castle = [...candidates].sort((a, b) => {
    const extA = isExternallyBlocked(index, a, state.completedLevels) ? 1 : 0;
    const extB = isExternallyBlocked(index, b, state.completedLevels) ? 1 : 0;
    if (extA !== extB) return extA - extB;

    const orderA = areaOrder.get(a.area) ?? Number.MAX_SAFE_INTEGER;
    const orderB = areaOrder.get(b.area) ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;

    const missingA = a.prerequisites.filter(
      (p) => !state.completedLevels.includes(p),
    ).length;
    const missingB = b.prerequisites.filter(
      (p) => !state.completedLevels.includes(p),
    ).length;
    const readyA = missingA === 0 ? 0 : 1;
    const readyB = missingB === 0 ? 0 : 1;
    if (readyA !== readyB) return readyA - readyB;

    const depthA = prereqDepth(index, a.id);
    const depthB = prereqDepth(index, b.id);
    if (depthA !== depthB) return depthA - depthB;
    return missingA - missingB;
  })[0];

  return castle ? { area: castle.area, castle } : undefined;
}

export function progressionRecommendation(
  index: KnowledgeIndex,
  state: PlayerWorldState,
  strategy: GameStrategy,
): ProgressionRecommendation | undefined {
  // 1. Gating específico do jogo (loop em SMW, pré-requisito/item em Zelda ALttP).
  const gating = strategy.findGating(index, state);
  if (gating !== undefined) return gating;

  // 2. Power-up ou item-chave para o boss engajado.
  const bossItem = strategy.findBossItem(index, state);
  if (bossItem !== undefined) return bossItem;

  // 3. Próximo objetivo na área principal ainda não concluída.
  const goal = nextGoalArea(index, state, strategy.optionalAreas);
  if (goal !== undefined) {
    return {
      source: "progression-advisor",
      profile: state.profile,
      message: strategy.formatGoalMessage(goal),
      evidence: { wikiPage: `openwiki/${strategy.slug}/areas/${goal.area}.md` },
    };
  }
  return undefined;
}

export function levelWithSecret(index: KnowledgeIndex, id: string) {
  const level: KnowledgeLevel | undefined = index.levels.find((l) => l.id === id);
  return level;
}
