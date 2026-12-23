# Project Map

Visual map of Band Rehearsal Helper: structure, data flow and business logic.
Every diagram is a separate ` ```mermaid ` block: copy one into
[mermaid.live](https://mermaid.live) or view it on GitHub.

Complements `ARCHITECTURE.md` (text, gotchas). If this file disagrees with the
code, trust the code and update this file.

## 1. System context

Static SPA, no backend. The public Google Sheet holds the shared data; every
personal setting stays in the browser's `localStorage`.

```mermaid
flowchart LR
    User([Musician])
    Admin([Admin with edit access])

    subgraph Browser["Browser (PWA, HashRouter)"]
        App[React SPA]
        LS[(localStorage<br/>personal data + songsCache)]
    end

    subgraph Google
        Sheet[(Public Google Sheet<br/>songs database)]
        GIS[Google Identity Services<br/>Sign-In]
        Drive[Drive API<br/>edit-access check]
        SheetsAPI[Sheets API v4<br/>write]
    end

    Pages[GitHub Pages<br/>docs/ = committed build]

    Pages -- serves static files --> App
    User --> App
    App <--> LS
    App -- "gviz (read, no API key)" --> Sheet
    Admin --> App
    App -- OAuth token --> GIS
    App -- "checkCanEdit" --> Drive
    App -- "appendSong / updateSong" --> SheetsAPI
    SheetsAPI --> Sheet
```

## 2. Routes and pages

`RootLayout` (in `src/App.tsx`) wraps every page. It owns the header, bottom
tab bar, global modals, pull-to-refresh and the songs query, and passes data
to pages through `RootOutletContext`.

```mermaid
flowchart TD
    Root["RootLayout (App.tsx)<br/>Header, BottomTabBar, Loader,<br/>pull-to-refresh, Toaster, ConfirmDialogHost"]

    Root --> List["/ SongListPage"]
    Root --> Detail["/song/:songName SongDetailPage"]
    Root --> SetlistD["/setlists/:setlistId SetlistDetailPage"]
    Root --> Settings["/settings/:section? SettingsPage"]

    Root -. global modals .-> MM[MetronomeModal]
    Root -. global modals .-> SM[ShareModal]
    Root -. global modals .-> SF[SongFormDialog<br/>add / edit song]
    Root -. global modals .-> LP[LocalePromptModal]

    List --> SongList[SongList + SearchBar + filters]
    List --> SetlistsView[SetlistsView]
    Detail --> SongContent[SongContent + ChordLine]
    Detail --> Controls[SongControlsPanel<br/>transpose, capo, zoom, columns]
    Detail --> Play[Play mode<br/>PlayModeBar, auto-scroll]
    Settings --> Sections["Appearance, Language, Song display,<br/>Chord diagrams, Metronome,<br/>Google Sheets, My data, Backup, About"]
```

## 3. Layers of the code

```mermaid
flowchart TB
    subgraph UI
        pages[src/pages]
        components[src/components<br/>layout, song-list, song-detail, song-form,<br/>setlists, settings, metronome, chords,<br/>play-mode, modals, shared, ui]
    end

    subgraph State
        contexts[src/contexts<br/>MenuContext]
        hooks[src/hooks<br/>one hook per concern]
        RQ[TanStack Query<br/>songs, canEdit, sheetTitle]
    end

    subgraph Logic["src/lib (no React)"]
        sheets[sheets/<br/>gviz, songsCache]
        google[google/<br/>auth, drive, sheetsWrite, sheetId]
        songsLib[songs/<br/>search, sortAndFilter, effectivePins, songNumber]
        chordsLib[chords/<br/>parseLine, transpose, chordSyntax, chordDiagrams]
        stores[Local stores<br/>favorites, pins, groups, setlists,<br/>keyPrefs, lineNotes, metronomePresets,<br/>displayConfig, appPreferences, chordPositions]
        transfer[Backup and transfer<br/>settingsBackupFormat, songSettingsTransfer,<br/>setlistFileTransfer, deepMerge]
    end

    pages --> components
    pages --> hooks
    components --> hooks
    hooks --> RQ
    hooks --> stores
    RQ --> sheets
    RQ --> google
    components --> songsLib
    components --> chordsLib
    hooks --> contexts
    stores --> LS[(localStorage)]
    sheets --> LS
    transfer --> stores
```

## 4. Reading songs (Sheet to screen)

Cold start shows the last good copy at once, then refreshes in the
background. A failed refresh with data on screen only shows a toast. It is a
page-level error only when there is no data at all.

```mermaid
sequenceDiagram
    actor U as User
    participant R as RootLayout
    participant Q as useSongsQuery
    participant C as songsCache (localStorage)
    participant G as gviz.ts
    participant S as Google Sheet

    U->>R: opens /#/?tableId=SHEET_ID
    R->>Q: useSongsQuery(tableId)
    Q->>C: readCachedSongs(tableId)
    C-->>Q: last copy (up to 3 sheets) or none
    Q-->>R: initialData, shown instantly
    alt copy older than staleTime (5 min), or no copy
        Q->>G: fetchSongs(tableId)
        G->>S: GET gviz/tq?tqx=out:json&tq=select *
        S-->>G: JSON wrapped in a callback
        G->>G: parseGvizResponse, normalizeRows<br/>headers from row 1, _rowIndex = index + 2
        G-->>Q: SheetData { songs, headers }
        Q->>C: writeCachedSongs (keeps 3 newest)
        Q-->>R: fresh data
    end
    R->>R: effective pins, then sortForDisplay
    R-->>U: Outlet context allSongs
```

## 5. Admin Mode (writing to the sheet)

```mermaid
sequenceDiagram
    actor A as Admin
    participant H as useGoogleAuth
    participant GIS as Google Identity Services
    participant E as useEditAccess
    participant D as Drive API
    participant F as SongFormDialog
    participant W as sheetsWrite.ts
    participant S as Sheets API
    participant Q as React Query

    A->>H: Sign in
    H->>GIS: request token (sheets, drive.metadata.readonly, email)
    GIS-->>H: accessToken (rotates about every 55 min)
    H->>H: authStorage keeps the session
    H-->>E: accessToken
    E->>D: checkCanEdit(tableId)
    D-->>E: true / false
    Note over E: canEdit = true shows Add song and pencil icons
    A->>F: Add or edit a song
    F->>F: validation/songForm.ts
    F->>W: getFirstSheetTitle (same tab gviz reads)
    alt new song
        F->>W: appendSong(headers, song)
        W->>S: POST values:append, A:lastColumn
    else existing song
        F->>W: updateSong(rowIndex, headers, song)
        W->>S: PUT values A{row}:lastColumn{row}
    end
    S-->>F: ok
    F->>Q: refetch songs
```

## 6. Song list: search, filter, order

```mermaid
flowchart TD
    A[allSongs from the sheet] --> B[Drop songs without Name]
    B --> C[Sort A-Z by Name]
    C --> D{Effectively pinned?}
    D -- yes --> E{SortingPriority is a number?}
    E -- yes --> F[Pinned, sorted by SortingPriority]
    E -- no --> G[Pinned, A-Z]
    D -- no --> H[Everything else, A-Z]
    F & G & H --> I[Display list]
    I --> J{Active filters}
    J --> K[Group: sheet GroupBy OR local label]
    J --> L[Languages: multi-select]
    J --> M[Search query]
    M --> N["searchSongs: fuzzy, weighted fields<br/>name 5, tag 4, group 4, setlist 3, text 2, language 1<br/>exact phrase in lyrics beats fuzzy name match"]
    K & L & N --> O[Visible list]

    P[Local override in localPins] -.-> D
    Q[Sheet column PinedByDefault] -.-> D
```

**Effective pin rule:** the local override wins if the user toggled it.
Otherwise the sheet's `PinedByDefault` applies
(`src/lib/songs/effectivePins.ts`).

## 7. Prev / next navigation in a song

```mermaid
flowchart TD
    Start[Song opened] --> Ctx{Opened from a setlist?}
    Ctx -- yes --> SL["Setlist order<br/>customIndex first, rest A-Z<br/>songs missing from the sheet are dropped"]
    Ctx -- no --> Fav{Any local favorites?}
    Fav -- yes --> FL[Navigate among favorites]
    Fav -- no --> PL[Navigate among effectively pinned songs]
    SL & FL & PL --> Nav["useSongNavigation: prev / next / currentIndex"]
    Nav --> Swipe[Swipe, buttons, or hold-to-confirm in Play mode]
```

## 8. Song view: chords, transposition, capo

```mermaid
flowchart LR
    Text[Song.Text<br/>lyrics with chords] --> Sections["splitIntoSections<br/>(parseLine.ts)"]
    Sections --> Seg["splitLineIntoSegments<br/>text / chord"]
    Seg --> Tr["transposeChord(steps, useFlats)<br/>(transpose.ts)"]
    Prefs[(songKeyPrefs<br/>key and capo per song)] --> Steps[steps = key offset + capo]
    Tonality[Song.Tonality] --> Opts["getTransposeOptions<br/>list of target keys"]
    Opts --> Steps
    Steps --> Tr
    Tr --> Not["formatChordNotation<br/>american / german"]
    Not --> Render[ChordLine]
    Render -- tap a chord --> Pop[ChordPopover]
    Pop --> Diag["chordDiagrams.ts<br/>guitar, ukulele, piano from databases<br/>mandolin, banjo, bass, DropD, DADGAD generated, experimental"]
    Diag --> Pos[(chordPositions<br/>saved fingering index<br/>per instrument and chord)]
    Notes[(songLineNotes<br/>personal line notes)] --> Render
    Display[(songDisplayConfig<br/>columns, zoom, hide chords/text)] --> Render
```

The `Text` column needs spaces between chord symbols, or parsing fails.

## 9. Metronome

```mermaid
flowchart TD
    Open[Metronome opened<br/>MetronomeModal or Play mode] --> Song{Song open?}
    Song -- yes --> Preset{Preset saved for this song?}
    Preset -- yes --> UsePreset[metronomePresets: bpm, timeSignatureId,<br/>accentPatternId, customAccentPatterns]
    Preset -- no --> Sheet["Song.BPM and Song.TimeSignature<br/>(blank or unknown = 4/4)"]
    Song -- no --> Defaults[Global defaults from Settings:<br/>sound, tempo, time signature]
    UsePreset & Sheet & Defaults --> Panel[MetronomePanel<br/>edits stay in React state]
    Panel -- Save --> Save["useSyncedMetronomePreset.save()"]
    Save --> Presets[(metronomePresets)]
    Panel -- Reset --> Presets
    Panel --> Engine["useMetronomeEngine<br/>lookahead scheduler:<br/>setTimeout schedules clicks on AudioContext clock,<br/>rAF syncs the visual beat"]
    Engine --> Audio[Web Audio click<br/>sounds.ts + accent pattern]
    Engine --> Visual[BeatIndicator, BeatFlashOverlay]
    Audio --> Out["Audio output device<br/>(setSinkId, Chromium only)"]
    Next[Switch song] --> Has{Next song has BPM?}
    Has -- yes --> Engine
    Has -- no --> Stop[Metronome stops]
```

## 10. Play mode (stage view)

```mermaid
stateDiagram-v2
    [*] --> Browsing
    Browsing --> SongOpen: open /song/:name
    SongOpen --> PlayMode: enterPlayMode()<br/>metronome.mount()
    PlayMode --> PlayMode: hold-to-confirm prev / next<br/>metronome play / pause<br/>auto-scroll
    PlayMode --> SongOpen: exit button<br/>stopMetronome()
    PlayMode --> Browsing: navigate away from the song<br/>stopMetronome()
    SongOpen --> Browsing: back
```

Play mode is derived from the route: it can only be on while a song page is
open. Songs opened from a setlist show a number (`№3/12`).

## 11. Local data (store pattern)

Every category has the same shape: a module in `src/lib/` (module-level state,
`localStorage`, a listener set) read through `useSyncExternalStore` in a hook
from `src/hooks/`.

```mermaid
flowchart LR
    subgraph Store["src/lib/xxx.ts"]
        State[module state] <--> LS[(localStorage)]
        State --> Listeners[listener set, pub-sub]
        Reset[reset function]
    end
    subgraph Hook["src/hooks/useXxx.ts"]
        USES[useSyncExternalStore]
    end
    Listeners --> USES
    USES --> Comp[Components]
    Comp -- write actions --> State
    Comp --> MyData[Settings, My data<br/>view and reset]
    State --> Backup[Settings, Backup<br/>export / import JSON]
```

| Category                   | Store                  | Hook                                               |
| :------------------------- | :--------------------- | :------------------------------------------------- |
| Favorites                  | `localFavorites.ts`    | `useLocalFavorites`                                |
| Pins (override)            | `localPins.ts`         | `useEffectivePins`                                 |
| Labels                     | `localGroups.ts`       | `useLocalGroups`                                   |
| Setlists                   | `localSetlists.ts`     | `useLocalSetlists`                                 |
| Key/capo per song          | `songKeyPrefs.ts`      | read directly                                      |
| Line notes                 | `songLineNotes.ts`     | `useSongLineNotes`                                 |
| Metronome presets per song | `metronomePresets.ts`  | `useSyncedMetronomePreset`                         |
| Display defaults           | `songDisplayConfig.ts` | `useSongDisplayConfig`, `useGlobalDisplayDefaults` |
| Appearance                 | `appPreferences.ts`    | `useDarkMode`, `useLocale`                         |
| Saved chord fingerings     | `chordPositions.ts`    | `useChordPositions`                                |
| Saved sheets (the list)    | `savedSheets.ts`       | `useSavedSheets`                                   |

### Storage scopes: data per sheet

Each saved sheet has its own per-song data. The per-song stores read and write
`<key>::sheet:<tableId>` (`storageScope.ts`). Global: appearance, audio output,
global chord positions, `songsCache`, `savedSheets`.

```mermaid
sequenceDiagram
    participant URL as URL ?tableId
    participant R as RootLayout
    participant SC as storageScope
    participant S as Per-song stores
    participant SS as savedSheets
    Note over SC: start-up: scope from the URL,<br/>one-time copy of old unscoped keys
    URL->>R: tableId changes (menu, Settings, link)
    R->>SC: setActiveScope("sheet:" + tableId)<br/>(layout effect)
    SC->>S: reload() of each registered store
    S-->>R: listeners: pages re-render with the new sheet's data
    R->>SS: markSheetOpened(tableId)
    Note over R: Outlet key = tableId, pages remount
```

## 12. Backup and sharing

```mermaid
flowchart LR
    Stores[(All local stores)] -- "Settings → Backup" --> Full["ExportedSettings v3 (JSON)<br/>favorites, pinOverrides, customGroups,<br/>tonalityPrefs, lineNotes, setlists,<br/>metronomePresets, chordPositions, displayOverrides,<br/>appearanceDefaults, appPreferences<br/>+ sheet, or sheets[] for all saved sheets"]
    Stores -- "per song" --> One["songSettingsTransfer<br/>same format, filtered to one song"]
    Stores -- "per setlist" --> SLF[setlistFileTransfer]
    Full --> Import[Import]
    One --> Import
    SLF --> ImpS[Import setlist]
    Import --> Merge["deepMerge into stores"]
    ImpS --> Conf{Name already exists?}
    Conf -- yes --> Dlg[SetlistImportConflictDialog]
    Conf -- no --> Add[importSetlist]
    Song[Song] --> Share[ShareModal<br/>song or filtered list]
    Other[(Data of another sheet)] -- "Settings → Google Sheets<br/>Copy settings from…" --> Copy["applySheetData<br/>merge or replace"]
    Copy --> Stores
```

## 13. Data model

Sheet columns are read from the header row, so a new column appears in `Song`
without code changes. Only the columns below are special-cased.

```mermaid
erDiagram
    SHEET_ROW {
        string Name "required, unique key for local data"
        boolean PinedByDefault "default pin for everyone"
        string Language
        string Tonality "original key"
        number BPM
        string TimeSignature "4/4, 6/8, 7/8, ..."
        string Text "lyrics and chords, required"
        url Holychords
        url YouTube
        url Chordify
        string GroupBy "filter group"
        number SortingPriority "order among pinned"
        number _rowIndex "not a column, row number for writes"
    }
    SETLIST {
        string id
        string name
        number createdAt
        number customIndex "manual order"
    }
    SETLIST_SONG {
        string songName
        number customIndex "sparse manual order"
    }
    LOCAL_GROUP {
        string songName
        string label "personal tag"
    }
    SONG_LOCAL_DATA {
        string songName
        boolean favorite
        boolean pinOverride
        string keyAndCapo
        map lineNotes
        object metronomePreset
        object displayConfig
    }

    SHEET_ROW ||--o{ SETLIST_SONG : "referenced by Name"
    SETLIST ||--o{ SETLIST_SONG : contains
    SHEET_ROW ||--o{ LOCAL_GROUP : "tagged by Name"
    SHEET_ROW ||--o| SONG_LOCAL_DATA : "personal settings by Name"
```

Local data is linked to songs by `Name`, not by an id. Renaming a song in the
sheet detaches its personal data. A song removed from the sheet is dropped
from a setlist's view.

## 14. Build and delivery

```mermaid
flowchart LR
    Src[src/ and public/] --> Build["npm run build<br/>tsc -b + Vite"]
    Build --> Docs["docs/ (committed output)"]
    Docs --> Commit[git commit and push]
    Commit --> GH[GitHub Pages serves docs/]
    Public["public/: landing, faq, privacy, terms<br/>(10 languages)"] --> Build
    Loc[src/locales/*.json<br/>9 languages] --> Build
    Release["npm run release<br/>version, CHANGELOG, tag"] --> Build
```

`docs/` is not generated by CI and must never be hand-edited. Rebuild before
pushing, or the live site keeps serving the old version.
