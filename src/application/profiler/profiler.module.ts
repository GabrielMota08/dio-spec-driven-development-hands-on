import { type DynamicModule, Module } from "@nestjs/common";
import {
  DEFAULT_GAME_SLUG,
  resolveGameStrategy,
} from "../../domain/game/game-registry.js";
import { GAME_STRATEGY } from "../../domain/game/game-strategy.js";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { PlayerProfilerService } from "./player-profiler.service.js";

const ACTIVE_GAME = process.env.GAME ?? DEFAULT_GAME_SLUG;

@Module({
  imports: [EventBusModule],
  providers: [
    PlayerProfilerService,
    {
      provide: GAME_STRATEGY,
      useFactory: () => resolveGameStrategy(ACTIVE_GAME),
    },
  ],
  exports: [PlayerProfilerService],
})
export class ProfilerModule {
  static forGame(gameSlug: string): DynamicModule {
    const strategy = resolveGameStrategy(gameSlug);
    return {
      module: ProfilerModule,
      imports: [EventBusModule],
      providers: [
        PlayerProfilerService,
        { provide: GAME_STRATEGY, useValue: strategy },
      ],
      exports: [PlayerProfilerService],
    };
  }
}
