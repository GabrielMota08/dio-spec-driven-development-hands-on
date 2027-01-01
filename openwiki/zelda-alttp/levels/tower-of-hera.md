---
title: "Tower of Hera"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Tower of Hera

Dungeon no topo de **Death Mountain**, lar do **Pendant of Wisdom** e da **Moon Pearl** — essencial para manter a forma humana ao entrar no Dark World.

## Conexões

- **Área**: [Death Mountain](../areas/death-mountain.md)
- **Item-chave**: [Moon Pearl](../power-ups/moon-pearl.md)
- **Boss**: [Moldorm](../bosses/moldorm.md)
- **Pré-requisito**: [Desert Palace](desert-palace.md)

## Dados

```yaml
type: level
id: tower-of-hera
name: Tower of Hera
area: death-mountain
kind: main
exits:
  - kind: normal
    goes-to: hyrule-castle-tower
prerequisites: [desert-palace]
rewards: [moon-pearl, pendant-of-wisdom]
boss: true
```
