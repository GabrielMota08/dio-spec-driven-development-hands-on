---
title: "Hyrule Castle"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Hyrule Castle

A primeira dungeon do jogo, logo no início em **Light World (Hyrule)**. Link invade as masmorras para resgatar a Princesa Zelda e fugir pela passagem secreta até o Santuário.

## Conexões

- **Área**: [Light World (Hyrule)](../areas/light-world-hyrule.md)
- **Próximo destino**: [Eastern Palace](eastern-palace.md)

## Dados

```yaml
type: level
id: hyrule-castle
name: Hyrule Castle
area: light-world-hyrule
kind: main
exits:
  - kind: normal
    goes-to: eastern-palace
  - kind: secret
    goes-to: sanctuary-sewers
prerequisites: []
rewards: [lantern]
boss: false
```
