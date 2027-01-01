import "reflect-metadata";
import { describe, expect, it } from "vitest";
import {
  areasInOrder,
  levelById,
  type KnowledgeIndex,
} from "../src/domain/knowledge/knowledge-index.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";

describe("loadKnowledge — integração com as páginas reais de Zelda ALttP", () => {
  const index: KnowledgeIndex = loadKnowledge("zelda-alttp", "openwiki");

  it("carrega o arco curado completo de Light World → Dark World", () => {
    expect(index.game).toBe("zelda-alttp");
    expect(index.areas).toHaveLength(4);
    expect(index.levels).toHaveLength(8);
    expect(index.powerUps).toHaveLength(5);
    expect(index.bosses).toHaveLength(6);
    expect(index.switchPalaces).toHaveLength(0);
  });

  it("ordena as áreas começando por light-world-hyrule e terminando em secret-caves", () => {
    const ordem = areasInOrder(index).map((a) => a.id);
    expect(ordem).toEqual([
      "light-world-hyrule",
      "death-mountain",
      "dark-world-main",
      "secret-caves",
    ]);
  });

  it("declara os pré-requisitos canônicos de gating em Desert Palace e Palace of Darkness", () => {
    const desert = levelById(index, "desert-palace");
    expect(desert?.prerequisites).toEqual(["eastern-palace"]);
    expect(
      desert?.exits.some(
        (e) => e.kind === "keyhole" && e.requirement === "book-of-mudora",
      ),
    ).toBe(true);

    const pod = levelById(index, "palace-of-darkness");
    expect(pod?.prerequisites).toEqual(["hyrule-castle-tower"]);

    const tower = levelById(index, "hyrule-castle-tower");
    expect(tower?.prerequisites).toEqual([
      "eastern-palace",
      "desert-palace",
      "tower-of-hera",
    ]);
  });
});
