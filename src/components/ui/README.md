# UI conventions

shadcn/radix-ui primitives — always use `Button`/`Select`/`Dialog` from here.

**Reuse before you write.** Before a new control, look in
`src/components/ui/` and `src/components/shared/`, and use what is there:

- A choice from a list: `Select` (`select.tsx`). Never a native `<select>`:
  it looks different on each system and does not follow the app theme.
- A menu of actions: `DropdownMenu`. A modal: `Dialog`. A side panel: `Sheet`.
  A phone panel (More):
  `<SheetContent side="bottom">`. It has a grab handle and a scroll.
- A placeholder while data loads: `Skeleton` (`skeleton.tsx`). Give it the
  size of the final content. A small spinner in a button: `Spinner`
  (`spinner.tsx`, size `button` or `page`). A page load: `ProgressBar`
  (`layout/ProgressBar.tsx`), a thin bar under the header. Never cover the
  song text with a loader.
- Form field classes: `INPUT_CLASS`, `LABEL_CLASS`, `HINT_CLASS` from
  `src/components/shared/formStyles.ts`. Do not copy the class string into
  a new constant.
- A label for a `Select`: give the label an `id` and the `SelectTrigger`
  `aria-labelledby` (a `<label htmlFor>` does not reach the trigger).
- `button.tsx` documents its sizing formula at the top. `cursor: pointer` for
  all buttons is one global rule in `src/index.css`.

**Tokens** (`src/index.css`, both themes). Use the token, never a raw color.

- Surfaces: `bg-background`, `bg-card`, `bg-popover`, `bg-muted` (a quiet
  fill: skeletons, chips, hover). Text: `text-foreground`,
  `text-muted-foreground`.
- Edges: `border-border` (a control, 3:1 or more), `border-border-subtle`
  (a divider that is not a control).
- Blue: `bg-primary` is the fill of the main action and of the active item.
  `text-brand-ink` is blue text: chords, links, active icons.
- `h-target`, `min-h-target`: 48 px, the touch size. 44 px is the minimum.
  `Button` sizes `xs` and `sm` (32 and 36 px) are for dense desktop rows only.
- `shadow-sheet`: the shadow of a bottom sheet.
- Print is black on white in both themes (`useDarkMode` removes `dark`
  while the page prints).

**Dialogs.** Only the content scrolls; title, close button and action buttons
stay put. Never put `overflow-y-auto` on `DialogContent` itself (the close
button would scroll away):

```tsx
<DialogContent className="max-h-[80vh] flex flex-col overflow-hidden">
  <DialogTitle>…</DialogTitle>
  {/* min-h-0 is required, or the flex child won't shrink and won't scroll */}
  <div className="min-h-0 overflow-y-auto -m-1 p-1">…</div>
  <div className="flex justify-end gap-2">
    <Button variant="outline">Cancel</Button>
    <Button>Save</Button>
  </div>
</DialogContent>
```

The scroll area clips everything outside its box, also the focus ring of an
input. `-m-1 p-1` gives the ring space and keeps the content in place.

Width: pass only the desktop size (`max-w-md`/`max-w-lg`/`max-w-[800px]`;
default `max-w-sm`) — the mobile margin comes from `DialogContent` itself.
No `sm:` prefixes or `calc()` widths. Exception: `w-auto` modals restore the
margin with `max-w-[min(660px,calc(100%-2rem))]`.

**Icon buttons outside `ui/button.tsx`** (print, zoom, toggles, "⋮" menus):
import `NEUTRAL_ICON_BUTTON_CLASS` / `ACTIVE_ICON_BUTTON_CLASS` from
`src/components/shared/iconButtonStyles.ts`; padding (`p-2.5`) at the call
site. White, not grey — grey means disabled in this app. `hover:bg-muted` is
allowed: the `muted` token is visible in both themes. Icon-only buttons need `aria-label`, not just
`title`.

**Metadata colors** (`src/components/shared/chipStyles.ts`) — one hue, one
meaning: blue key/chords, orange BPM, teal local labels, purple `GroupBy`,
amber notes. Soft chips (`bg-*-100 text-*-800`).

**Confirmations:** `await confirmAction(msg, { confirmLabel })` from
`src/lib/confirm.ts`, never `window.confirm`.
