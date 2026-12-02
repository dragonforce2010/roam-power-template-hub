# Roam Power Template Hub

**A searchable gallery for all your Roam templates — organise them in roam/templates/* category pages, preview before inserting, and fill variables like ${input:Client} and ${today} in one form.**

![Roam Power Template Hub](docs/media/hero.png)

[简体中文说明](README.zh-CN.md)

## Why

- **Zero migration.** Reads Roam's own templates (`roam/templates`, `#roam/templates`) plus category pages like `roam/templates/Work/Meetings`.
- **Find, preview, insert.** Fuzzy search over names, categories and content; favorites and recents; a live preview.
- **Light variables.** `${today}` `${tomorrow}` `${date:YYYY-MM-DD}` `${time}` `${page}` `${input:Name|default}` `${select:Name|A,B}` `${cursor}` — asked once, in one form.
- **Inserts the Roam way.** An empty block becomes the first template block; headings, view types and fold state are kept; one Undo removes it all.

## Install

1. In Roam, open **Roam Depot** from the left sidebar.
2. Search for **Roam Power Template Hub** and click **Install**.
3. Settings live under **Settings → Roam Power Template Hub**.

## Using it

1. Type `/Template Hub` in a block (or click the top-bar button).
2. Search, press Enter, fill the fields, press Enter again.
3. Right-click any block → **Save as template** to add it to a category.

![demo](docs/media/demo.gif)

## Commands

- Template Hub: Insert a template
- Template Hub: Undo last template insert
- Slash command: Template Hub
- Block menu: Save as template

## Settings

- When the focused block has text: insert after it / under it
- Top-bar button
- Language

## Privacy and data

Reads template pages; writes only the blocks you insert or save. No network access.

## Known limitations

- Variables are resolved by Template Hub only; Roam's own `;;` menu inserts them as text.
- Conditions and loops are SmartBlocks' job.

## Quality

Built with Roam's own React and Blueprint (no bundled UI framework), English and 简体中文 interface, light and dark themes. Everything it adds is removed when you disable it. Tested with unit tests and an end-to-end suite in a real Roam graph.

## License

MIT © 2026 Michael Zhang (dragonforce2010)
