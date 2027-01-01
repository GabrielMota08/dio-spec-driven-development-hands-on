import { type DynamicModule, Module } from "@nestjs/common";
import {
  DEFAULT_GAME_SLUG,
  resolveGameStrategy,
} from "../../domain/game/game-registry.js";
import { GAME_STRATEGY } from "../../domain/game/game-strategy.js";
import { KNOWLEDGE_INDEX } from "../../domain/knowledge/knowledge-index.js";
import { loadKnowledge } from "../../infrastructure/knowledge/knowledge-loader.js";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { ProgressionAdvisorService } from "./progression-advisor.service.js";

const ACTIVE_GAME = process.env.GAME ?? DEFAULT_GAME_SLUG;

/**
 * O advisor de progressão: assina a telemetria e o perfil, consulta o
 * KnowledgeIndex e delega as regras específicas do jogo para `GameStrategy`.
 */
@Module({
  imports: [EventBusModule],
  providers: [
    ProgressionAdvisorService,
    {
      provide: GAME_STRATEGY,
      useFactory: () => resolveGameStrategy(ACTIVE_GAME),
    },
    {
      provide: KNOWLEDGE_INDEX,
      useFactory: () => loadKnowledge(ACTIVE_GAME),
    },
  ],
  exports: [ProgressionAdvisorService],
})
export class AdvisorModule {
  static forGame(gameSlug: string): DynamicModule {
    const strategy = resolveGameStrategy(gameSlug);
    const index = loadKnowledge(strategy.slug);
    return {
      module: AdvisorModule,
      imports: [EventBusModule],
      providers: [
        ProgressionAdvisorService,
        { provide: GAME_STRATEGY, useValue: strategy },
        { provide: KNOWLEDGE_INDEX, useValue: index },
      ],
      exports: [ProgressionAdvisorService],
    };
  }
}
