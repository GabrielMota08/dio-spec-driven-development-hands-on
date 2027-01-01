---
title: "Zelda: A Link to the Past — schema do conhecimento"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Zelda: A Link to the Past — schema do conhecimento

O conhecimento de **The Legend of Zelda: A Link to the Past (SNES)** reutiliza o mesmo formato estrutural OKF do Game Copilot para manter compatibilidade total com `knowledge-loader` e `check:wiki`. A prosa é em português (pt-BR) com vocabulário Zelda (*dungeon*, *item-chave*, *boss*, *entrada secreta*).

## Mapeamento semântico

| `type` (estrutural) | Significado em Zelda ALttP | Campos obrigatórios |
|---|---|---|
| `area` | Região do mapa (`light-world-hyrule`, `death-mountain`, `dark-world-main`, `secret-caves`) | `id`, `name`, `order`, `unlocks` |
| `level` | Dungeon ou marco principal (`eastern-palace`, `desert-palace`, `tower-of-hera`, `palace-of-darkness`...) | `id`, `name`, `area`, `kind`, `exits`, `prerequisites`, `rewards`, `boss` |
| `power-up` | Item-chave ou equipamento (`bow`, `book-of-mudora`, `moon-pearl`, `master-sword`, `magic-hammer`) | `id`, `name`, `effect`, `recommended-for` |
| `boss` | Chefe de dungeon (`armos-knights`, `lanmolas`, `moldorm`, `agahnim`, `helmasaur-king`, `arrghus`) | `id`, `name`, `castle` (dungeon), `defeated-unlocks` |

## Convenções

- `prerequisites` declara **todas** as dungeons/marcos necessários antes da entrada — é daqui que a estratégia `zelda-alttp` detecta gating.
- `rewards` registra Pendentes, Cristais ou itens obtidos na dungeon.
- **Provenance obrigatória**: todas as páginas apontam para `knowledge/sources/zelda-alttp-walkthrough.md`.
- Identificadores em inglês kebab-case. *Avoid*: "quest" e "batalha".
