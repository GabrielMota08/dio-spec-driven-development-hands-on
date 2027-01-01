---
title: "Palace of Darkness"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Palace of Darkness

Primeira dungeon do **Dark World**. Requer ter derrotado **Agahnim** na `hyrule-castle-tower` (e recomenda-se fortemente levar a **Moon Pearl**). Contém o **Magic Hammer**, decisivo contra **Helmasaur King**.

## Conexões

- **Área**: [Dark World](../areas/dark-world-main.md)
- **Item-chave**: [Magic Hammer](../power-ups/magic-hammer.md)
- **Boss**: [Helmasaur King](../bosses/helmasaur-king.md)
- **Pré-requisito**: [Hyrule Castle Tower](hyrule-castle-tower.md)

## Dados

```yaml
type: level
id: palace-of-darkness
name: Palace of Darkness
area: dark-world-main
kind: main
exits:
  - kind: normal
    goes-to: swamp-palace
prerequisites: [hyrule-castle-tower]
rewards: [magic-hammer, crystal-1]
boss: true
```
