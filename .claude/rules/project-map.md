---
paths:
  - 'src/App.tsx'
  - 'src/pages/**'
  - 'src/lib/sheets/**'
  - 'src/lib/google/**'
  - 'src/lib/songs/**'
  - 'src/hooks/useSongsQuery.ts'
  - 'src/hooks/useSongNavigation.ts'
  - 'src/hooks/useSongListContext.ts'
  - 'src/types/**'
---

Before a change that spans several layers (pages, hooks, stores, the Sheets
layer), or adds a feature, a page or a local data category, read
`PROJECT_MAP.md` (Mermaid diagrams of structure and business logic). For a
change inside one file, skip it.

After changing routes, layers, the read/write flow of the sheet, song
ordering/search/navigation, or the data model, update the matching diagram in
`PROJECT_MAP.md`.
