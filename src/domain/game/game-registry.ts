import { type GameStrategy } from "./game-strategy.js";
import { superMarioWorldStrategy } from "./strategies/super-mario-world.strategy.js";
import { zeldaAlttpStrategy } from "./strategies/zelda-alttp.strategy.js";

export const DEFAULT_GAME_SLUG = superMarioWorldStrategy.slug;

const STRATEGIES: ReadonlyMap<string, GameStrategy> = new Map<string, GameStrategy>([
  [superMarioWorldStrategy.slug, superMarioWorldStrategy],
  [zeldaAlttpStrategy.slug, zeldaAlttpStrategy],
]);

export function registeredGames(): string[] {
  return [...STRATEGIES.keys()];
}

export function resolveGameStrategy(slug: string): GameStrategy {
  const strategy = STRATEGIES.get(slug);
  if (!strategy) {
    throw new Error(
      `Jogo desconhecido "${slug}". Registrados: ${registeredGames().join(", ")}`,
    );
  }
  return strategy;
}
