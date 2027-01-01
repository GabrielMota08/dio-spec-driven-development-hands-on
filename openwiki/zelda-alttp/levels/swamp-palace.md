---
title: "Swamp Palace"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Swamp Palace

Segunda dungeon coberta no **Dark World**. Contém o **Hookshot**, usado para puxar a proteção de **Arrghus** e atravessar fendas.

## Conexões

- **Área**: [Dark World](../areas/dark-world-main.md)
- **Boss**: [Arrghus](../bosses/arrghus.md)
- **Pré-requisito**: [Palace of Darkness](palace-of-darkness.md)

## Dados

```yaml
type: level
id: swamp-palace
name: Swamp Palace
area: dark-world-main
kind: main
exits:
  - kind: normal
    goes-to: ganons-tower
prerequisites: [palace-of-darkness]
rewards: [hookshot, crystal-2]
boss: true
```
