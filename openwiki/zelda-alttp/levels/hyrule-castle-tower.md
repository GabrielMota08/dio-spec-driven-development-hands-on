---
title: "Hyrule Castle Tower"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Hyrule Castle Tower

A torre de **Agahnim**. Exige os 3 Pendentes (para retirar a **Master Sword** em Lost Woods e quebrar a barreira elétrica). Derrotar Agahnim abre o **Dark World**.

## Conexões

- **Área**: [Light World (Hyrule)](../areas/light-world-hyrule.md)
- **Item-chave**: [Master Sword](../power-ups/master-sword.md)
- **Boss**: [Agahnim](../bosses/agahnim.md)
- **Pré-requisitos**: [Eastern Palace](eastern-palace.md) · [Desert Palace](desert-palace.md) · [Tower of Hera](tower-of-hera.md)

## Dados

```yaml
type: level
id: hyrule-castle-tower
name: Hyrule Castle Tower
area: light-world-hyrule
kind: main
exits:
  - kind: normal
    goes-to: palace-of-darkness
prerequisites: [eastern-palace, desert-palace, tower-of-hera]
rewards: [dark-world-access]
boss: true
```
