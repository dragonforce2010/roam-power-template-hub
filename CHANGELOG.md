# Changelog

## 1.0.0 — 2026-12-01

First release.

- **Zero migration.** Reads Roam's own templates (`roam/templates`, `#roam/templates`) plus category pages like `roam/templates/Work/Meetings`.
- **Find, preview, insert.** Fuzzy search over names, categories and content; favorites and recents; a live preview.
- **Light variables.** `${today}` `${tomorrow}` `${date:YYYY-MM-DD}` `${time}` `${page}` `${input:Name|default}` `${select:Name|A,B}` `${cursor}` — asked once, in one form.
- **Inserts the Roam way.** An empty block becomes the first template block; headings, view types and fold state are kept; one Undo removes it all.
