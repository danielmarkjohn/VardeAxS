# The accessibility defects, measured

🟡 **Seven findings from the 2026-08-11 audit that are real, small, and none of them user-facing
enough to have been noticed.** Two more from the same pass were fixed immediately and are recorded
at the bottom. The largest finding got its own record —
[`DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`](DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md).

Source: [`../agent-reports/2026-08-11-can-everyone-actually-use-it.md`](../agent-reports/2026-08-11-can-everyone-actually-use-it.md).
⚠️ Everything below is read off source or computed from token values. **No browser, no screen
reader, no axe run, no physical device.**

## The list

| | What | Where |
|---|---|---|
| 1 | **The skip link skips nothing.** `<main id='main'>` wraps the shell, the header, the nav *and* the board, so `href="#main"` lands **above** everything the link exists to jump past. It works only on the member picker, which has no nav | `.frontend/App.tsx:44` |
| 2 | **`Sheet` has no focus trap and no focus restore** — all thirteen of them. Tab walks out of the sheet into the page behind it, and closing one drops focus to the document | `Components/Sheet.tsx` |
| 3 | **The XP bar's fill is 1.24:1 against its own track** in the light theme — see below, it is not the obvious fix | `Components/XpBar.tsx`, `tokens.css` |
| 4 | **`/house/*` is drawn in parent chrome.** Nav pills are `min-h-tap` = 44 px against `UX.md` §5.2's **64 px child floor**; `text-home-caption` (14 px on a phone) appears in eleven places including the inbox badge and every `Chip size='sm'`; sheet close buttons are `size='md'`. This is the surface D13 built *so a child could reach the family's week* | `HouseShell.tsx:37` and the household screens |
| 5 | **A refused command is silent to assistive tech** — no `role='alert'`, unlike twenty-six other places that get it right | `Routines/Today/RoutineTodayView.tsx:104` |
| 6 | **Heading order skips h1 → h3 on three screens**, and `EmptyState` renders its title as a `<p>`, so both shells' refusal states and the list-not-found page have **no h1 at all** | `Components/EmptyState.tsx` and callers |
| 7 | **Eight Norwegian strings break §5.3's eight-word ceiling, and five of them are glosses** — the worst is `rewards.kind.cash.gloss` at fifteen words with an inverted concept. A gloss is the sentence that introduces a term to a seven-year-old, so it is the worst place to be long | `Locales/no/rewards.ts` |

**Reading level otherwise came out well**: LIX 19.8 across 72 child-facing Norwegian strings — the
"very easy" band — at 11.2 words per sentence and 8.6 % long words.

## ⚠️ The XP bar is not the fix it looks like

The obvious move is darkening the track. **It makes it worse.** The gold fill `#FFC93D` is *darker*
than the track `#E2E7F5`, so darkening the track moves the two toward each other: measured,
`#D3DAEE` → 1.10:1, `#C7CFE6` → 1.01:1, `#BAC4DF` → 1.13:1. All worse than the 1.24:1 it starts at.

Only two honest directions exist: **darken the fill** — which changes the brand gold, and the gold is
part of what the app looks like — or **give the filled portion a boundary** that carries the
distinction instead of the fill/track luminance difference, which is what WCAG 1.4.11 is actually
asking for. The second is probably right, and it is a design decision rather than a token tweak, so
it belongs with the design-system pass rather than in a drive-by edit.

This matters more than a ratio suggests: the XP bar is *the* component whose purpose is that a child
who cannot yet read numbers can see how far along she is.

## ⚠️ Lexend never loads, and the type is still tuned for it

There is **no `fonts/` directory and no `.woff2` anywhere in the repository**, and the built
`wwwroot/assets/style-*.css` carries `src:url(./fonts/Lexend-Variable.woff2)` un-fingerprinted — so
every page load requests `/assets/fonts/Lexend-Variable.woff2` and gets a 404.

The fallback renders acceptably, which is why nobody chased it. But **the negative letter-spacing on
every display token (−0.01 to −0.03 em) was calibrated to correct Lexend's unusually wide tracking**,
and `tokens.css:86` says so. It is still being applied to Roboto and SF Pro, which were never loose.
So the headings are slightly too tight everywhere, for a reason that no longer exists.

Two ways out — ship the font, or drop the tracking correction — and they give different type. Worth
deciding rather than defaulting. ⚠️ Note also that the evidence for Lexend improving reading
proficiency is largely the designer's own and not independently replicated, so "it is the
accessibility font" is not by itself the argument.

## ✅ Rows 2 and 6 fixed, and row 3's premise corrected

**`Sheet` has a real focus trap** — `Components/focusTrap.ts`, 30 specs, verified in Chrome by
driving it from the keyboard. Hand-rolled rather than `inert`, and the reason is worth keeping:
`inert` must go on the **ancestors** of the open dialog, and a `Sheet` renders *inline inside the
page it covers*, so using it would mean portalling all thirteen sheets to `document.body`. Three
further defects surfaced while fixing it — the effect depended on `onClose`, an inline arrow at most
call sites, so it re-ran on every render of the page above and re-focused the panel out from under
whatever was being typed; two sheets' `autoFocus` was being stolen; and Escape while a `Select`
overlay was open closed the whole sheet.

**`EmptyState` takes a `headingLevel`**, defaulting to `h2`. The split was measured, not guessed: of
51 call sites, **40 are inline** inside a page that already has an `h1`, and 11 are the whole page.
Tying the level to `size` was considered and rejected — it sorts today's callers correctly and would
silently restructure the outline the first time an inline panel was made roomier.

⚠️ **Row 3's `IconButton` suspicion was wrong, and it was settled by measurement.**
`px-0 aspect-square` over `min-h-*` produces a **square** in Chrome at every size — 44, 64 and 88,
each matching its `--spacing-tap*` token exactly. No 26 × 44 box exists and nothing was changed.
`scripts/measure-iconbutton.mjs` is committed so this is re-measured rather than re-reasoned.

## ✅ Rows 1, 5 and 6 closed, 2026-08-11

**Row 1 — the skip link skips something now.** `<main>` stays where it is as the landmark; the target
moved to a `#content` region below the chrome, declared **three times, once per owner** — both shells
and `App.tsx` — because D13 keeps the shells independent and forbids the shared helper. The child's
routes are wrapped one at a time, since two nested elements sharing an id resolve to the outer one.
Proven with a known-positive control: reverted to the old target, focus fell to `BODY` and the next
Tab reached the first nav pill. The label is `skipToContent` now — *"the board"* was true of one
screen out of sixteen.

**Row 5 — the refused routine tick is announced**, copying `Components/Field.tsx:66–70`, the precedent
that pairs `role='alert'` with the `errorText` token. ⚠️ There are **28** such sites, not 26, and
`Chores/Board/BoardView.tsx:255` uses `role='status'` instead — the one remaining odd one out, left
alone.

**Row 6 — all eleven whole-page empty states carry the `h1` their screens never had**, and the three
`h3` card titles are `h2`. ⚠️ Ten line numbers still matched; `ChoresView`'s had moved 156 → 226, so
each site was checked rather than patched by number.

## Still open



**Eleven `EmptyState` call sites want `headingLevel='h1'`** — they are the whole page, so there is
currently no `h1` at all. Three are states a household sits in: `AppShell.tsx:136` (refusal),
`HouseShell.tsx:134` (locked refusal), `Planning/Lists/Detail/ListDetailPage.tsx:200` (list not
found). Eight are pre-query placeholders: `AppShell.tsx:196`, `HouseShell.tsx:188`,
`.frontend/App.tsx:47`, `Chores/Board/BoardPage.tsx:285`, `Calendar/Agenda/AgendaPage.tsx:80`,
`Calendar/Week/CalendarWeekPage.tsx:96`, `Calendar/Events/Detail/EventDetailPage.tsx:99`,
`Routines/Today/RoutineTodayPage.tsx:174`.

**The three `h1 → h3` skips are not reachable from `EmptyState`** — each is a card title in a screen,
and the fix is `h3` → `h2` in place: `Chores/Catalog/ChoresView.tsx:156`,
`Rewards/Catalog/RewardsView.tsx:118`, `Kitchen/Usually/UsuallyView.tsx:102` and `:138`.

**Row 4 is confirmed by measurement**: the `Sheet` close button is `size='md'` = 44 px and appears on
`/house/today`, a child surface with a 64 px floor.

## ✅ Fixed the same day

- **`--home-text-tertiary` failed AA on fifteen of sixteen light surfaces**, passing only on pure
  white — which is exactly what its own annotation claimed. Now `#5F6884`, which clears all sixteen.
- **`PinKeypad` carried its accessible name on a bare `<div>`**, which maps to `generic`; screen
  readers drop the name of a generic element, so the keypad announced as twelve unrelated buttons.

**Done when:** each row above is either fixed or carries a note saying why it stays.

**Verify by:** a browser with a screen reader, which is the one instrument none of this used. ⚠️ Two
specific claims need a real viewport before being trusted: `IconButton`'s rendered width — `px-0
aspect-square` with `min-h-*` and no width may produce a 26 × 44 box rather than a square, which
would affect every icon-only control — and line length on the kiosk, where `PageShell` sets the
measure to `100%`.

**Size by:** rows 1, 5 and 6 are single edits. Row 2 is a real component change. Row 4 is a pass over
one shell. Rows 3 and the Lexend question are design decisions first.

## ⚠️ A related claim from the design audit was wrong, and the correction is the useful part

The design-system pass reported that `ProfilePage` and `ShowcasePage` passed `variant={surface}` and
therefore **lost everything below the fold on the kiosk**, citing `PageShell`'s own documentation that
content past the fold there "does not exist". It was inferred from that documentation and never
observed.

**It is not true at the app root.** `#root` is `min-height: 100dvh` (`.frontend/index.css:82–84`),
not a fixed height, so the `overflow-hidden` box grows past the viewport and the **document** scrolls
instead. Measured in Chrome at 1280 × 800: `window.scrollTo(0, 99999)` moved **1096 of 1096** possible
pixels on `/progress` and **658 of 658** on `/rewards`. These two mount directly under `main` rather
than inside a shell, which is what makes them different from the six views where the same shape
genuinely did clip.

Both moved to `variant='wall'` anyway, and the reason is worth keeping: asking for the board's
non-scrolling layout on a page that is not the board is wrong on its own terms, and it becomes a live
clip the moment any ancestor bounds the height.

**What was actually costing content was the layout.** `/progress` was **1896 px** tall and is now
1296; `/rewards` was 1458 and is now 1040. Both were phone screens stretched across a 1180 px column —
progress spent 620 px on four centred lines before the first fact. What sat below the fold was the
day's completions, every preference switch, the saving goal and the whole locked band.

⚠️ **`HouseholdView`'s kiosk table defect was also not real.** Measured 1178 px of table in a 1178 px
box at 1280 × 800, and 922 in 922 at 1024 × 768. The audit reasoned by analogy from `ChoresView`'s
eight-column table because the two share cell helpers; this one has four columns. Nothing was changed.

**The honest gap:** none of this is covered by a spec. The layout decisions live in JSX rather than in
a state module, so nothing in either suite goes red if the `wall` variant is reverted tomorrow.
