import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { MQTT_SERVER_OPTIONS } from "../infrastructure/mqtt/mqtt-config.js";
import { AppModule } from "../app.module.js";
import { EventBusService } from "../application/event-bus/event-bus.service.js";
import {
  DEFAULT_GAME_SLUG,
  resolveGameStrategy,
} from "../domain/game/game-registry.js";
import {
  startBroker,
  startMqttxObserver,
  stopMqttxObserver,
  waitForBroker,
} from "../infrastructure/mqtt/broker.js";
import { attachConsole } from "../presentation/console/console-ui.js";
import { existsSync, readFileSync } from "node:fs";
import { type ChildProcess } from "node:child_process";
import { parseFita, runPlaythrough } from "./playthrough-runner.js";

const args = process.argv.slice(2);
const argValue = (key: string, fallback: string): string => {
  const found = args.find(
    (a) => a.startsWith(`--${key}=`) || a.startsWith(`${key}=`),
  );
  return found === undefined
    ? fallback
    : found.split("=").slice(1).join("=");
};

const gameSlug = argValue("game", process.env.GAME ?? DEFAULT_GAME_SLUG);
const fitaNome = argValue("fita", "casual");
const speed = Number(argValue("speed", "1"));

function resolveFitaUrl(game: string, fita: string): URL {
  const scoped = new URL(`./fitas/${game}/${fita}.json`, import.meta.url);
  if (existsSync(scoped)) return scoped;
  if (game === DEFAULT_GAME_SLUG) {
    return new URL(`./fitas/${fita}.json`, import.meta.url);
  }
  throw new Error(
    `Fita "${fita}" não encontrada para o jogo "${game}" (esperado em src/game/fitas/${game}/${fita}.json).`,
  );
}

async function demo(): Promise<void> {
  const strategy = resolveGameStrategy(gameSlug);
  const fitaUrl = resolveFitaUrl(strategy.slug, fitaNome);
  const json = readFileSync(fitaUrl, "utf8");
  const fita = parseFita(json);

  startBroker();
  await waitForBroker();

  const app = await NestFactory.createMicroservice(
    AppModule.forGame(strategy.slug),
    {
      ...MQTT_SERVER_OPTIONS,
      logger: false,
    },
  );
  await app.listen();

  const bus = app.get(EventBusService);
  attachConsole(bus, (line) => console.log(line));

  console.log(
    `▶ Game Copilot — jogo "${strategy.displayName}" (${strategy.slug}) · fita "${fitaNome}" (speed ${speed}x)\n`,
  );
  const observer: ChildProcess = await startMqttxObserver();
  try {
    await runPlaythrough(fita, bus, { speed });
    await bus.drain();
  } finally {
    await stopMqttxObserver(observer);
    await app.close();
  }
}

void demo();
