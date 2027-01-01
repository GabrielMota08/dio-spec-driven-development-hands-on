---
title: "Desert Palace"
type: "Referência"
sources:
  - id: zelda-source-walkthrough
    resource: repo://knowledge/sources/zelda-alttp-walkthrough.md
---

# Desert Palace

Dungeon do **Pendant of Power**. **Ponto clássico de gating**: a entrada é bloqueada por inscrições em Hylian antigo. Sem concluir `eastern-palace` (para obter as Pegasus Boots com Sahasrahla) e pegar o **Book of Mudora** na biblioteca ao sul de Kakariko Village, não é possível abrir a entrada.

## Conexões

- **Área**: [Light World (Hyrule)](../areas/light-world-hyrule.md)
- **Item-chave**: [Book of Mudora](../power-ups/book-of-mudora.md)
- **Boss**: [Lanmolas](../bosses/lanmolas.md)
- **Pré-requisito**: [Eastern Palace](eastern-palace.md)

## Dados

```yaml
type: level
id: desert-palace
name: Desert Palace
area: light-world-hyrule
kind: main
exits:
  - kind: keyhole
    goes-to: tower-of-hera
    requirement: book-of-mudora
prerequisites: [eastern-palace]
rewards: [power-glove, pendant-of-power]
boss: true
```
