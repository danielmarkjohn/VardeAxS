# Every screen was looked at, and the wall tablet is the surface that breaks

🟠 **Twenty screens, three surfaces, two themes — the first visual audit this project has had.**
The phone is good. The desktop is good. **The kiosk is broken, and the kiosk is the wall tablet the
product is designed around.**

Captured 2026-08-10 with `scripts/browser-check.mjs` against a live seeded stack: all 20 routes
(3 top-level, 8 `/house/*`, 9 `/parent/*`), signed in as a child and as a parent. Every one mounts;
the only failing request on any of them is the known webfont 404.

## ✅ Two of the three are fixed, and the mechanism was not the grid

`HouseShell.tsx:180` reads `surface === 'desktop' ? 'desktop' : 'phone'` — so **kiosk was handed the
*phone* `PageShell`.** `contentWidths.phone` is `38rem`, and `html[data-surface='kiosk']` sets the
root font to `20px`, so that column is **760 CSS px at any viewport**. The cap is expressed in `rem`
and `rem` is exactly what kiosk scales; desktop escapes only because `72rem` at a 16px root is 1152px
with no scaling. That is the whole of "a wider display buys nothing", and it is one ternary.

So the wall tablet has been rendering every `/house/*` screen into a phone-width column at 20px type.
The two week grids merely broke loudest: a seven-column grid in 760px is impossible, while a stacked
list only looks odd.

**Both week views now draw seven tappable day tiles with one day open full-width beneath** — and
**this has been photographed after the fix**, not merely reported. The calendar reads
*"Mon 10 August · Today · Nothing on"*; the meals week reads *"Mon · PLANNED · Taco · Beef, Quick,
Needs watching"*. All seven days stay drawn, because both state modules argue the free Thursday is
the most useful thing the view renders, and a tile with no count says that from a metre away.

⚠️ Still open: the routine sentence, the parent tables, and the chrome. And whether kiosk should get
its own `PageShell` variant at all is now the live question — widening that column would change all
eight house screens at once, none of which has been seen at a new width.

## The finding, as originally measured

`data-surface` has three values. `phone` and `desktop` render well everywhere. `kiosk` — which
`tokens.css` scales type and spacing *up* for, because it is read standing up from across a kitchen —
breaks three screens:

| Screen | What happens on kiosk |
|---|---|
| `/house/calendar` — the week strip | Seven day columns overlap and clip. Headings read *"Mon 10 Augus / Tue 11 Augus"*, and the cell text below collapses into unreadable fragments |
| `/house/meals` — the week grid | Same shape. Seven columns of dish names at kiosk type size, squeezed to illegibility |
| `/house/routines` — the next step | The one sentence the whole screen exists to show — *"Når jeg våkner står jeg opp og trekker fra gardinene"* — is **cut off mid-sentence** at the card's bottom edge |

⚠️ **It is not "kiosk needs a wider screen."** The controlled comparison was run at **1920×1080** and
the same screens break identically: the content column is width-capped, so extra viewport buys
nothing while the type keeps growing. `desktop` at 1280×800 renders all three cleanly. The variable
is the surface, not the display.

That control matters, because the obvious reading — *"of course a seven-column grid is tight on a
tablet"* — is wrong, and would have sent someone at responsive breakpoints instead of at the
interaction between capped width and scaled type.

## Two smaller things the same pass found

- **The nav chrome is now three rows on kiosk and four on phone.** Eight `/house/*` pills wrap, and a
  theme/language row sits *above* the page title. On kiosk the content starts roughly 100 px down.
  [D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md) specified **six** pills;
  there are eight, and the second integrator pass already flagged the density as unreviewed.
- **The parent tables clip their right-hand columns on kiosk** — `/parent/chores`, `/parent/rewards`
  and `/parent/kitchen` all lose the last column or two off the edge.

## What is good, and should not be touched while fixing this

The phone surface is genuinely well made: the week views stack to one column and read cleanly, the
routine's next step is large and unambiguous with a single obvious action, and the board's decline
sits legibly under each card. The desktop surface is clean throughout. `/house/today`, `/house/inbox`,
`/parent/payouts`, `/parent/household` and `/parent/family` are good on **all three** surfaces.

**Done when:** the three broken screens are legible at kiosk on a 1280×800 tablet, with no clipped
sentence and no overlapping column, and the phone and desktop surfaces are unchanged.

**Verify by:** looking. `COOKIE=… THEME=dark SURFACE=kiosk ROUTES='cal|/house/calendar|1280,800' node scripts/browser-check.mjs`
and read the PNG. ⚠️ A spec cannot settle this and neither can a compile — the whole class of defect
survived 1233 backend specs, 641 frontend specs and four green gates, because none of them looks at
anything.

**Size by:** no slices. Three screens' layout, one shell, and whatever the tables need.

## What is not verified

- ✅ **Light mode has since been captured** on six representative screens across both shells, at
  `desktop`. It is **good** — clean, legible, nothing clipped, and the palette inverts correctly.
  No finding. Two screens surface their own invariant to the reader, which is worth keeping:
  `/parent/payouts` says *"Not a scoreboard. The order is role and then name, and never how much is
  owed."* and `/parent/family` says *"Nobody is ahead of anybody, and this list never re-sorts
  itself."* Light mode on **kiosk** is still uncaptured.
- **Nobody has touched a real tablet.** These are headless Chrome at emulated sizes; real device
  pixel ratio, real touch targets and real viewing distance are all unmeasured.
- The screenshots were taken with the **webfont missing** (a documented, unfinished setup step), so
  every measurement here is in the `system-ui` fallback. Lexend has different metrics, and it could
  make the clipping better or worse.
- `/parent/*` was captured as an administrator only; a plain Parent may see less.
