# UI conventions

shadcn/radix-ui primitives — always use `Button`/`Select`/`Dialog` from here.
`button.tsx` documents its sizing formula at the top. `cursor: pointer` for
all buttons is one global rule in `src/index.css`.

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
site. White, not grey — grey means disabled in this app. No `hover:bg-muted`
(invisible in the light theme). Icon-only buttons need `aria-label`, not just
`title`.

**Metadata colors** (`src/components/shared/chipStyles.ts`) — one hue, one
meaning: blue key/chords, orange BPM, teal local labels, purple `GroupBy`,
amber favorites, filled neutral pins. Soft chips (`bg-*-100 text-*-800`).

**Confirmations:** `await confirmAction(msg, { confirmLabel })` from
`src/lib/confirm.ts`, never `window.confirm`.
