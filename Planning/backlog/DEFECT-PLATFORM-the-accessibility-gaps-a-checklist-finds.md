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
