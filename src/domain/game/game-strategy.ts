// Fronteira multi-jogo: tudo o que varia por jogo vive atrás de GameStrategy.
// O motor (PlayerProfilerService, ProgressionAdvisorService, EventBus, loader)
// permanece único e agnóstico ao título.

import {
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../knowledge/knowledge-index.js";
import {
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../progression/progression-rules.js";

/** Token de DI da estratégia do jogo ativo. */
export const GAME_STRATEGY = Symbol("GameStrategy");

/** Thresholds de inferência de perfil — ajustáveis por jogo sem duplicar o profiler. */
export interface ProfilerConfig {
  bootstrapEvents: number;
  speedMedianMs: number;
  completionSecrets: number;
  completionCollects: number;
}

/** Estratégia plugável que encapsula regras e vocabulário específicos de um jogo. */
export interface GameStrategy {
  readonly slug: string;
  readonly displayName: string;
  readonly initialArea: string;
  readonly optionalAreas: readonly string[];
  readonly profilerConfig: ProfilerConfig;

  /** Regra #1 (maior prioridade): detecta gating específico do jogo. */
  findGating(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined;

  /** Regra #2: recomenda o power-up ou item-chave adequado ao boss engajado. */
  findBossItem(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined;

  /** Regra #3: formata o próximo objetivo usando o vocabulário do jogo. */
  formatGoalMessage(goal: { area: string; castle: KnowledgeLevel }): string;
}
