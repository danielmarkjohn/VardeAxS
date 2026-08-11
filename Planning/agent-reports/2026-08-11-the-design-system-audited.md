# The design system, audited

A read-only design review of `Source/Varde/DesignSystem/`, `Source/Varde/Components/` and every
screen that consumes them, against `.ai/rules/frontend.md`, `Planning/design/UX.md` and
`Planning/design/NEURODIVERGENCE.md`.

> **Nothing in this report is verified by execution.** No build was run, no test suite, no lint
> pass, no browser. Every claim rests on reading files and on greps whose patterns were first proved
> against a known-positive case (the method is described in §2.1). Where I am reasoning rather than
> citing, the paragraph says so.

**Every line number here is against commit `16c6a6d`**, which is the tree I read. Other agents were
writing to this repository throughout, and four of the files cited below have moved since. To
re-locate a citation, add the offset:

| File | Insertion point | Offset after it |
|---|---|---|
| `DesignSystem/tokens.css` | 376 | +13 |
| `Components/PinKeypad.tsx` | 106 | +7 |
| `Household/Members/Listing/MemberPicker.tsx` | 125 | +3 |
| `Calendar/Events/Detail/EventDetailView.tsx` | 34 / 67 / 202 | +4 / +6 / +36 |

None of it changes a finding. The `tokens.css` edit moves `--home-text-tertiary` from `#6B7492` to
`#5F6884` — a contrast fix, and a good one, orthogonal to everything recommended here. **No token was
added or removed, so §2's census still holds**, and the ΔE table in §3.2.4 reads status and member
fills that edit did not touch.

Two process notes, since they cost verification time and are the exact hazards `CLAUDE.md` documents.
This report was **committed by another agent while I was still writing it** (`e99f8ea`, which swept
in all four of the day's agent reports) — the "`git commit` commits the whole index" trap. And the
concurrent `tokens.css` edit landed between my reading the file and my citing it, so the first
version of this preamble described it as uncommitted; by the time I checked again it was `c206ae7`.
Both are recorded rather than tidied away.

---

## 0. The verdict

**It is a token system and a component library, and about six-sevenths of a design system.**

The six-sevenths that work are genuinely good, and I want to be precise about that before taking
anything apart. The token layer is disciplined: 106 `--home-*` values, 95 inline
aliases so a theme flip re-points a variable rather than regenerating a class, 54 static scale
tokens, and — measured, not assumed — **zero hard-coded hex colours anywhere in application code**.
The reasoning is written down where a reader will hit the trap rather than in a design document
nobody opens; `PageShellVariant` (`Source/Varde/Components/PageShell.tsx:8-35`), `UnlockMeter`'s
"drawing scale, not a domain limit" (`Source/Varde/Components/UnlockMeter.tsx:8-22`) and
`ChoreCard`'s explanation of why the tick is an inline path
(`Source/Varde/Components/ChoreCard.tsx:213-224`) are better than most published design-system
documentation.

The missing seventh is not tokens and not components. **It is a composition layer.** Nothing in the
repository says how a screen is *assembled*, so each of roughly twenty-five screens re-decides,
independently and in isolation, what a page heading is, how big a control is at two metres, how a
section is separated from the next, and what "this is a surface" looks like.

The cleanest single piece of evidence: `PageHeader` exists, is well documented, and is used by most
screens — and it produces **five different `h1` sizes across screens mounted on the same shell, read
from the same distance**:

| Screen | Call | Kiosk `h1` | Phone `h1` |
|---|---|---|---|
| `Progression/Profile/ProfilePage.tsx:68` | `size={kiosk ? 'kiosk' : 'md'}` | 75 px | 36 px |
| `Rewards/Showcase/ShowcasePage.tsx:60` | `size={kiosk ? 'kiosk' : 'md'}` | 75 px | 36 px |
| `Calendar/Agenda/AgendaView.tsx:145` | `size={kiosk ? 'kiosk' : 'md'}` | 75 px | 36 px |
| `Calendar/Week/CalendarWeekView.tsx:266` | `size={kiosk ? 'kiosk' : 'md'}` | 75 px | 36 px |
| `Chores/Board/BoardView.tsx:197-201` | bare `<h1>`, `kiosk ? 'text-home-display' : 'text-home-title-l'` | 60 px | 36 px |
| `Household/Members/Listing/MemberPicker.tsx:133` | bare `<h1>`, `text-home-display`, no branch | 60 px | 48 px |
| `Kitchen/Calendar/MealWeekView.tsx:374` | `<PageHeader …>` with no `size` | 45 px | 36 px |
| `Planning/Lists/Detail/ListsView.tsx:57` | `<PageHeader …>` with no `size` | 45 px | 36 px |
| `Routines/Today/RoutineTodayView.tsx:102` | `size={kiosk ? 'md' : 'lg'}` — inverted | 45 px | 48 px |

(Sizes computed from `tokens.css:62-89` at the kiosk root of 20 px, `tokens.css:661-663`.)

Nine screens, five heading sizes, and the child's routine screen has the **smallest** heading on the
wall tablet and the **largest** on the phone — exactly backwards from every sibling on its own
shell. `PageHeader` exists precisely to prevent this and cannot, because the decision it encodes is
made at the call site.

And the table understates it, because the parent shell is missing from it entirely: **not one of the
seven parent screens passes `size` to `PageHeader`** (`RewardsView.tsx:213`,
`PayoutQueueView.tsx:371`, `ChoresView.tsx:255`, `TaskBoardView.tsx:235`, `HouseholdView.tsx:62`,
`ParentHomeView.tsx:257`, `InboxView.tsx:246`), so all seven draw the 45 px `md` title on the wall
tablet — including `InboxView`, which is mounted on the *household* shell beside four screens that do
pass it. `PageHeader.tsx:39-43` carries a `kiosk` step written specifically for that surface, and
`:30-38` explains why. Sixteen screens, and the step is used on four.

That is the diagnosis in one sentence: **the system tokenises values and components, and leaves
*decisions* untokenised.** `kiosk ? 'kiosk' : 'md'` is a decision. It is written **49 times across
nine files** (§5.1). Every one of those is a place two screens can drift apart in silence, and most
of them have.

---

## 1. Where the system is inconsistent

### 1.1 Five design comments argue from a premise that stopped being true on 10 August

This is the most consequential finding in the report, because each of these is a *deliberate
downgrade* still being applied for a reason that no longer exists.

Five files carry long, careful, correct-at-the-time comments that all argue from the same fact:
`HouseShell` and `AppShell` give the wall tablet the **phone's** `PageShell`, whose column is capped
at `38rem` — 760 CSS px at the kiosk root — so wide layouts and large type do not fit.

| File | What it argues | What it does instead |
|---|---|---|
| `Chores/Catalog/ChoresView.tsx:113-138` | "Both parent screens are drawn by `AppShell` into `PageShell variant='phone'`, whose content column is capped at 38 rem" | a whole second component, `ChoreCards`, replacing the table on the kiosk |
| `Routines/Today/RoutineTodayView.tsx:275-290` | "the household shell caps the content column at 38 rem; at the kiosk root that is 760 px" | the routine sentence set in `display` rather than up the scale |
| `Routines/Today/RoutineTodayView.tsx:92-101` | "`PageHeader size='kiosk'` sets the h1 in `--text-home-hero`" | `size={kiosk ? 'md' : 'lg'}` — the inversion in §0's table |
| `Kitchen/Calendar/MealWeekView.tsx:326-338` | "`HouseShell` gives every `/house/*` screen the **phone** `PageShell`, whose column is `38rem`" | a seven-tile strip instead of the `xl:grid-cols-7` the phone uses |
| `Calendar/Week/CalendarWeekView.tsx:232-241` | the same sentence, near-verbatim | a seven-tile strip plus one open day |

**All five premises are false now.** `houseShellState.ts:197-198` and `appShellState.ts:202-203`
both read `surface === 'kiosk' ? 'wall' : surface`, and `PageShell.tsx:73` sets
`contentWidths.wall = '100%'`. The wall tablet has had a content width of its own since
`57d5d48`. `PageHeader.tsx:39-43` sets `kiosk: 'text-home-display-l'`, not `hero`, since the same
commit.

The git record is unambiguous and worth stating plainly:

```
b745567  Set the kiosk sentence in a prose token, and give the parent tables a shape that fits
03c18ad  Stop giving the wall tablet a phone, and the chrome a second row
57d5d48  Split width from scroll in PageShell, and stop setting sentences in hero
```

All three landed on 2026-08-10, in that order. `b745567` wrote the workarounds; the two commits
after it removed the reason for them; none of the five was revisited.

Two of the five even name their own release condition. `ChoresView.tsx:137-138`: *"If `PageShell`
ever grows a content width for the kiosk surface, the table becomes viable here again and this
component can go."* `RoutineTodayView.tsx:288-289`: *"if the kiosk surface ever gets a content width
of its own, this can go back up the scale."* Both conditions were met the same day and neither
trigger fired.

And `PageHeader.tsx:35-38` predicted the third one in writing: *"A screen worked around that by
asking for `size='md'` on a kiosk, which reads backwards and is the kind of workaround that outlives
the reason for it."* It did. `RoutineTodayView.tsx:102` is that exact line, still there, with its own
justification underneath it.

**This is not five bugs. It is one missing habit**: when a constraint is removed, nothing goes
looking for the code that was shaped around it. The corpus has no "workarounds pending release"
list, and comments are not greppable by their premise.

### 1.2 Two of the three child screens are silently clipped on the wall tablet

`PageShell.tsx:18-24` states the rule about its own `kiosk` variant in bold: *"Nothing that can be
longer than one screen belongs here — a page that overflows this is silently cut off at the bottom
rather than scrolled, which on a wall tablet means the content does not exist."*

Five call sites pass the raw `SurfaceMode` straight through, so on the wall tablet they render
`variant='kiosk'` — `overflow-hidden`:

| Call site | Content | Bounded? |
|---|---|---|
| `Chores/Board/BoardView.tsx:173` | the board | **defends itself** — `BoardView.tsx:275` puts `min-h-0 flex-1 overflow-y-auto` on the inner list |
| `Progression/Profile/ProfilePage.tsx:65` | avatar, badge, XP bar, four stat tiles, the day's completions, the preferences card | **no** |
| `Rewards/Showcase/ShowcasePage.tsx:57` | three unbounded bands of reward rows | **no** |
| `Household/Members/Listing/MemberPicker.tsx:132` | the member grid | bounded by household size — acceptable |
| `Chores/Board/BoardPage.tsx:284`, `.frontend/App.tsx:46` | loading states | fine |

`ProfilePage` and `ShowcasePage` are the two screens a child reaches by tapping her own face and by
tapping "Rewards" from the board. On the kitchen tablet, everything past the fold on either of them
does not exist, and nothing in the DOM or in any gate says so. `BoardView` found the workaround;
its two siblings did not, and there is no reason for the difference beyond which screen was written
when.

The structural fix is one line each — `variant={houseShellVariantFor(surface)}` — but the deeper
point is that **`variant={surface}` type-checks**, because `SurfaceMode` and `PageShellVariant`
share three of four member names. The type system cannot tell the correct call from the dangerous
one.

### 1.3 One class string, four copies, and a `styles.ts` that says not to

`styles.ts:1-11` sets the rule: a constant earns its place when it is used in two or more components.
`headerCell` is used in three, and is written out longhand in all three:

- `Chores/Catalog/ChoresView.tsx:48`
- `Rewards/Catalog/RewardsView.tsx:46`
- `Household/Members/HouseholdView.tsx:31`

all three byte-identical:
`'px-4 py-3 text-left text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary whitespace-nowrap'`

with a fourth near-copy at `DesignSystem/homePtPreset.ts:361` for the PrimeReact table slot.

`fieldLabel` (`styles.ts:36-37`) is the same story in reverse — the constant exists and is used in
seven places, and is *also* written out by hand in eight:

`Progression/Profile/FamilyView.tsx:83, 98, 111, 120, 155` · `Rewards/Queue/PayoutQueueView.tsx:375` ·
`Notifications/Inbox/InboxView.tsx:263` · `Kitchen/Planner/DishTagFields.tsx:48`

and cloned with the tracking changed from `0.07em` to `0.06em` at
`Kitchen/Calendar/MealWeekView.tsx:181` and `:204` — a drift small enough that nobody will ever see
it and large enough that the two labels are not the same label.

`errorText` (`styles.ts:43`) is inlined verbatim at `Kitchen/Calendar/MealWeekView.tsx:407` and
`Kitchen/Tonight/TonightView.tsx:179`, and inlined *at a different size* at
`Planning/Lists/Detail/ListDetailView.tsx:198` and `Planning/Tasks/Board/TaskBoardView.tsx:267`
(both `text-home-body` rather than `text-home-body-s` — the same sentence, two sizes).
`helperText` is inlined at six sites. `Routines/Catalog/RoutineCatalogView.tsx:97, 133, 210, 221, 264`
uses the constants correctly throughout and is the reference implementation; `TaskBoardView` is the
opposite pole — it imports nothing from `styles.ts` at all (`:3-13`).

`bodyCell` is the same story as `headerCell`, tripled byte-for-byte at `RewardsView.tsx:47`,
`ChoresView.tsx:49` and `HouseholdView.tsx:32`. And the whole table scaffold around them —
`<Card padding='none' className='overflow-hidden'>` → `<div className='overflow-x-auto'>` →
`<table className='w-full border-collapse'>` → `<caption className='sr-only'>` →
`<thead className='bg-home-subtle'>` → `<tbody className='divide-y divide-home-border-subtle'>` —
is written out identically three times (`RewardsView.tsx:280-377`, `ChoresView.tsx:322-423`,
`HouseholdView.tsx:98-179`). Even the label-and-value pair inside the kiosk cards is duplicated: a
private `Detail` component with the same props, the same body and the same JSDoc sentence exists
twice, at `RewardsView.tsx:55-69` and `ChoresView.tsx:81-95`.

### 1.4 A component that should exist and does not: the experience amount

`CoinAmount` exists (`Components/CoinAmount.tsx`) — five sizes, four tones, tabular numerals, a
localised unit, an icon, and a documented reason for each. Money is the app's *secondary* currency
by explicit design (`domain.md` → Plikt and Oppdrag; `ChoreCard.tsx:60-63`).

Experience is the primary one, and it has no component. It is hand-rolled:

- `Components/ChoreCard.tsx:259-269` — the pill, with a sparkle
- `Progression/Profile/ProfilePage.tsx:171-178` — the same pill, same tokens, no sparkle, different
  text size
- `Components/ChoreCard.tsx:295-301` — the floating `+N xp`
- `Progression/Profile/ProfilePage.tsx:138-140`, `Progression/Profile/FamilyView.tsx:89`,
  `Chores/Catalog/ChoresView.tsx:195` and `:394` — the bare `{n} {experienceSuffix}` pair

Seven renderings of the app's central number, and the two that are meant to be the same object
(`ChoreCard` and the profile's completion row) differ in whether the sparkle is there and in which
type token carries it. An `<ExperienceAmount>` sibling to `CoinAmount` is the obvious missing
component, and it is missing for a revealing reason: **`CoinAmount` was built because money is
fiddly, and experience was never built because it looked simple.**

Two more absences of the same shape:

- **A `Meter` primitive.** `XpBar` (`Components/XpBar.tsx:82-109`) and `ShowcasePage`'s local
  `SavingBar` (`Rewards/Showcase/ShowcasePage.tsx:204-222`) are the same element — `role='progressbar'`,
  `rounded-home-pill`, `shadow-home-inset`, `transition-[width] duration-[var(--home-duration-celebrate)]
  ease-home-out`, an inline `style={{ width }}` — written twice, differing only in the fill. The
  gold-gradient exclusivity rule (`tokens.css:424-426`, restated at `ShowcasePage.tsx:201-203`) is
  the *only* thing that should differ, and it is expressible as a prop.
- **A `WeekStrip`.** `Kitchen/Calendar/MealWeekView.tsx:256-311` and
  `Calendar/Week/CalendarWeekView.tsx:166-213` are the same forty-five lines twice, with the count
  badge byte-identical
  (`MealWeekView.tsx:301` / `CalendarWeekView.tsx:204`:
  `'home-tnum flex size-7 items-center justify-center rounded-home-pill bg-home-primary-500 text-home-body-s font-bold text-home-primary-on'`)
  and the tile differing only in where the class string was split.

### 1.5 The two week grids are two different designs of the same object

Beyond the duplicated strip, `MealWeekView` and `CalendarWeekView` — repeatedly described in their
own comments as deliberate siblings — disagree on every dimension of "a week of seven days":

| | `MealWeekView` | `CalendarWeekView` |
|---|---|---|
| Non-kiosk layout | `:437` `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7` — a real week | `:315` `grid grid-cols-1` — a stack |
| Day heading | `:162` `<h3>` at `text-home-body` (18 px) | `:111` `<h2>` at `text-home-title-s` (24 px) |
| "Today" mark | `:170-176` a real `<Chip size='sm' tone='primary'>` | `:114-118` a bare `<span>` in chip colours, plus an extra `border-home-primary-500` at `:106` |
| Add control | `:221`, `:226-231` `<Button size='sm'>` — 44 px | `:143-152` `<Button size='child' block>` — 64 px |
| Overflow | none | `:87-96, 107, 121` a documented `fillsHeight` prop with inner scroll |
| Past days | `:159` `opacity-80` | nothing |

The same conceptual object, at two heading levels, in two type tokens, with two tap sizes for the
identical action, and only one of the two protected against a busy day pushing the page off the
board.

### 1.6 Two press languages, and one of them was written by hand

`react.md` states the rule: *"Everything tappable carries the shared `pressable` style… it is
identical everywhere so 'it moved' always means the same thing."*

There is exactly one bespoke press treatment in the repository:
`Planning/Lists/Detail/ListsView.tsx:105` — `'home-focus-ring active:scale-[0.99]'`, against
`pressable`'s `active:scale-[0.97] active:brightness-[0.97]` (`styles.ts:29`). Every other
`active:scale` in the tree is a legitimate `disabled:active:scale-100` guard. A shopping list opened
one-handed on the way into a shop presses 1.5× less than every other card in the app.

Worse, two controls have **no** press treatment. `Rewards/Queue/PayoutQueueView.tsx:160-168` and
`Notifications/Inbox/InboxView.tsx:147-155` are the same hand-rolled disclosure button written twice,
with byte-identical class strings:

```
'inline-flex min-h-tap w-fit items-center gap-2 rounded-home-md px-2',
'text-home-body-s font-semibold text-home-primary-700',
'cursor-pointer hover:bg-home-primary-50 home-focus-ring'
```

`text-home-primary-700` + `hover:bg-home-primary-50` **is** `Button variant='ghost'`
(`Button.tsx:43-44`). Neither carries `pressable` or `transitionFast`. They are the only two tappable
elements in the seven parent screens that do not go through `Button`, and they are the only two that
do not move when a finger lands on them — on a tablet with no haptic motor, which is the entire
reason `styles.ts:22-27` exists. Their chevrons then hand-write
`'transition-transform duration-[var(--home-duration-fast)]'` (`:174`, `:161`) rather than using
`transitionBase`, at 150 ms where `pressable` uses 90 ms.

Hover, where the shared constant does not reach, has fragmented into three:
`Kitchen/Calendar/MealWeekView.tsx:127` (neutral border, **and no transition constant at all**, so
the border snaps), `Kitchen/Tonight/TonightView.tsx:90` (primary border, `border-2`),
`Calendar/EventRow.tsx:139` (background fill). And `Card`'s own `interactive` prop
(`Card.tsx:22, 64`), which exists for precisely this, is used **once** in the whole app
(`ListsView.tsx:96`).

`TonightView.tsx:90` also carries a bespoke `disabled:opacity-60` without the two clauses
`Button.tsx:99` uses to cancel `pressable` on a disabled control — so a row disabled by `busy`
still scales and dims under a finger, acknowledging a tap that will do nothing.

### 1.7 14 px on child surfaces, and a design-system component that guarantees it

`tokens.css:46-49` and `UX.md` §5.1 both say `--text-home-caption` is *"parent/admin chrome only —
never on a child surface."* Every screen under `/house/*` is child-reachable: `HouseShell`'s gate is
"signed in", and `houseShellState.ts:210-215` says so deliberately.

Direct violations:

| file:line | what it is |
|---|---|
| `Kitchen/Calendar/MealWeekView.tsx:165` | the date in every day column |
| `Kitchen/Calendar/MealWeekView.tsx:181`, `:204` | "Planned" / "Made" — 14 px **and uppercase**, breaking both halves of `UX.md` §5.1 |
| `Kitchen/Tonight/TonightView.tsx:42` | "how long since" under every shortlist dish |
| `Kitchen/Usually/UsuallyView.tsx:59`, `:71` | "never made" / "made N times" |
| `Notifications/Inbox/InboxView.tsx:181` | a timestamp on the child's own inbox |
| `Notifications/Inbox/InboxView.tsx:263` | the "N waiting" toolbar count — 14 px **and uppercase** **and** `text-home-text-tertiary`, so the smallest, lowest-contrast text in the file, on a child surface |
| `HouseShell.tsx:116` | the unread count on the child's own navigation bar |

`InboxView` is worth naming separately because it is the clearest case of a screen written to the
wrong register. It mounts at `HouseShell.tsx:308-314` with `requires='member'`, which
`houseShellState.ts:86-87` defines as *"Anybody who is signed in, child included."* It uses two
caption sizes, a 44 px `min-h-tap` control (`:152`) where `UX.md` §5.2 requires `tap-child` for
*"every control on a child surface"*, an 18 px icon (`:158`) against `Icon.tsx:283-285`'s floor of 24,
and the `md` page header. Every one of those choices is right for the parent screens it was written
alongside, and it is not on one.

And the structural one: **`Chip size='sm'` is 14 px by construction** (`Chip.tsx:41`), while
`size='md'` is 16 px (`Chip.tsx:42`). Six child-reachable files reach for `size='sm'`, including
`Calendar/EventRow.tsx:92, 94, 99, 116` (every calendar entry, in the agenda *and* the week grid
*and* the upcoming strip), `Planning/Lists/Detail/ListDetailView.tsx:102` (the quantity on every
shopping-list line — the one thing a person reads in an aisle) and `Calendar/Agenda/AgendaView.tsx:241`
(the overdue chip on the household landing screen).

The rule is unenforceable while the design system ships a caption-sized chip with no guard on it.
The honest fix is to delete `ChipSize` entirely and let `Chip` be one size at `text-home-body-s`;
density on parent tables is bought with layout, which is the rule `Button.tsx:70-73` already states
for itself.

### 1.8 Icon size is the one dimension nobody tokenised

Every other dimension in the app has a token family: type, radius, spacing, shadow, duration,
easing. Icon size has none. It is:

- six local `Record<Size, number>` maps with six different scales —
  `Button.tsx:59-65` (20/22/26/30/38), `Chip.tsx:45-48` (14/16), `CoinAmount.tsx:45-51` (16/20/26/32/48),
  `EmptyState.tsx:35-39` (40/56/80), `StreakFlame.tsx:32-37` (18/22/28/40), `TickRow.tsx:58-61` (26/34)
- plus `ChoreCard.tsx:135, 146` (32/48) and an inline `variant === 'kiosk' ? 26 : 18` at
  `ChoreCard.tsx:267`
- plus seven distinct free-hand literals in screens: `18, 20, 22, 24, 28, 32, 36`

`Icon.tsx:283-285` documents a floor — *"Child surfaces should not go below `24`; kiosk surfaces use
`32`–`48`"* — and the free-hand numbers break it. `Calendar/Agenda/AgendaView.tsx:100` and
`Calendar/EventRow.tsx:68` are both `size={kiosk ? 30 : 22}`: below the child floor on the phone and
below the kiosk floor on the wall, on the two screens a child meets first at `/house/today`.
`Notifications/Inbox/InboxView.tsx:158` is `size={18}` on the same shell.
`Rewards/Queue/PayoutQueueView.tsx:172` is `size={18}` and
`Planning/Tasks/Board/TaskBoardView.tsx:314` is `size={22}` — legitimate on parent chrome, but they
are the same construct as the Inbox one and nothing distinguishes them.

### 1.9 Two `DeviceSettings`, and they disagree about a seven-year-old

`Components/DeviceSettings.tsx:16-20` admits the duplication and asks the next editor to fix it.
The interesting part is not that there are two, it is that both are documented as deliberate and they
reach opposite conclusions:

| | `DeviceSettingsPanel` | `MemberPicker`'s local copy |
|---|---|---|
| Control size | `child` (64 px) at `:75, 82, 90`, argued at `:44-46`: *"`child`-sized here rather than the 44 px chrome size"* | `sm` (44 px) at `MemberPicker.tsx:232, 240` |
| Surface control | three-way `SegmentedControl` (`:67-71`) | two-way toggle, `MemberPicker.tsx:243`: `surface === 'kiosk' ? 'phone' : 'kiosk'` |

The second row is a real trap, not just a difference: a device set to `desktop` can never leave
`desktop` from the sign-in screen, because the toggle only swaps between the other two. And the
sign-in screen is the one `MemberPicker.tsx:217-222` argues is *the* place a device is configured.

### 1.10 The parent shell has drifted the same way, and one screen kept a fixed defect

The parent screens are allowed to be denser and wordier (`UX.md` §2.3). They are not allowed to be
seven different densities, and they are.

**One screen still ships a defect its two siblings fixed.** `ChoresView.tsx:112-138` documents the
kiosk table failure in measured detail — *"the table's intrinsic width is 1114 px in a 758 px box, so
356 px sat outside it"* — and both catalogues grew a card fallback for it (`ChoresView.tsx:312-321`,
`RewardsView.tsx:270-279`). `Household/Members/HouseholdView.tsx:98-179` renders the same
four-column table, from the same `headerCell`/`bodyCell` constants (`:31-32`), **unconditionally** —
no `surface` prop, no `useSurfaceMode` in its page, no `kiosk` anywhere in the file. Its own comment
(`:37-38`) is the justification: *"the only one an administrator opens on a desktop."* That is an
assumption about who opens what where, not a constraint — the screen is routed at
`AppShell.tsx:318-325` on the same shell as the two that were fixed, and `AppShell.tsx:188` hands it
the same `wall` variant. It is the one place in the app where a documented, measured layout failure is
answered with "nobody will be on that surface."

**"The server refused" has three shapes.** Four screens agree — `role='alert'` wrapper plus
`errorText`, at `RewardsView.tsx:243-251`, `ChoresView.tsx:285-293`, `InboxView.tsx:271-279`,
`PayoutQueueView.tsx:232-240`. `TaskBoardView.tsx:264-272` is the same shape at a different type
size (§1.3). And `PayoutQueueView` disagrees with *itself* inside one component: the refused block
(`:283-308`) is a plain `<div>`, the unrecorded block (`:310-328`) is a `<div role='alert'>` — same
screen, same kind of content, one announced to a screen reader and one silent.

(`HouseholdView` has no problems channel at all, and that one is fine: both of its actions open
sheets, and `Household/Members/SetPin/SetPinSheet.tsx:51, 77, 129, 156-162` owns its own refusals
properly. I checked, because the shape of the absence looks exactly like the defect and is not one.)

**A card title has three type treatments and two element types.** `h3` + `text-home-title-s` +
semibold (`RewardsView.tsx:118-125`, `ChoresView.tsx:156-161`); `p` + `text-home-body-l` + bold
(`PayoutQueueView.tsx:123`, `InboxView.tsx:129`); `p` + `text-home-body-l` + semibold
(`TaskBoardView.tsx:144`). Three of the four card lists emit no heading element at all, so those
cards are unreachable by heading navigation — which `react.md` asks for under "keep headings ordered".

**A section heading has four.** `ParentHomeView.tsx:69-70` (`gap-3`, `Icon size={24}`, secondary
colour); `TaskBoardView.tsx:308-316` (`gap-2`, `Icon size={22}`, colour varies per band);
`PayoutQueueView.tsx:266` (no icon, no gap); and `PayoutQueueView.tsx:285, 312`, where "Refused" and
"Unrecorded" are `<p>` elements, so they sit outside the heading order entirely.

**The same fact is shown in two tones.** What one member is owed is
`<CoinAmount tone='pending' size='xl'>` at `PayoutQueueView.tsx:154` and
`<CoinAmount size='md' tone='plain'>` at `ParentHomeView.tsx:114`. `ParentHomeView.tsx:165` carries
the comment *"Pending tone, dashed rather than solid: Varde never pretends money has moved"* — and
applies `pending` only to the **total** at `:166`, leaving the per-member lines directly beneath it
in plain body text. The dashed outline is the one visual carrying the app's central money rule
(`CoinAmount.tsx:69-72`), and on the parent's landing screen it is on the sum and off the rows.

**And "this pays nothing" has two answers in two screens that are otherwise copies.**
`RewardsView.tsx:146-149` renders words, with the comment *"Never `0 kr` — that reads as free, not as
unpriced"*. `ChoresView.tsx:189` and `:389` render an em dash. Both are defensible; they cannot both
be the house style.

Smaller, same category: `TaskBoardView.tsx:294` is the only loading `EmptyState` in the seven with no
`&& collection.length === 0` guard, so it replaces the whole board on every refetch rather than only
on first load. `RewardsView.tsx:126, 130, 321, 327` and `ChoresView.tsx:57-73, 166, 365` hand-roll six
chips and a local `KindChip` component that are `Chip tone='primary' | 'locked' | 'coin'` with the
border dropped — while the real `Chip` is used correctly one screen over at `TaskBoardView.tsx:155`
and `ParentHomeView.tsx:135`. And `opacity-55` / `decoration-2` — the dim-and-strike treatment for a
retired or withdrawn thing — are magic values repeated four times each with no token behind them
(`RewardsView.tsx:114, 121, 307, 315`; `ChoresView.tsx:153, 159, 351, 359`).

### 1.11 Smaller ones, cited

- `Calendar/EventRow.tsx:83` uses Tailwind's `tabular-nums`; every other numeral in the repository
  uses the project utility `home-tnum` (`tokens.css:723-727`). Sole exception.
- Layout rhythm is owned twice. `HouseShell.tsx:202` sets `contentClassName='gap-5'` and most
  household screens return fragments and inherit it — but `Kitchen/Calendar/MealWeekView.tsx:373`
  wraps itself in `gap-5` and `Kitchen/Usually/UsuallyView.tsx:197` in `gap-4`, so one screen in the
  shell quietly runs at a different vertical rhythm from its neighbours.
- Three hand-rolled "subtle tile" surfaces for the same object (a dish) across three sibling Kitchen
  screens: `MealWeekView.tsx:115` and `UsuallyView.tsx:81` (`rounded-home-md … px-3 py-2`), and
  `TonightView.tsx:77` at a different radius *and* padding (`rounded-home-lg … px-4 py-3`).
  `Card tone='subtle'` exists (`Card.tsx:36`).
- `Kitchen/Calendar/MealWeekView.tsx:454` writes `cardSurface` out longhand —
  `cn(cardSurface, 'flex flex-col gap-2 p-5')` — where `p-5` is exactly `Card`'s `padding='md'`
  (`Card.tsx:30`). Every other card on that screen goes through `Card`.
- A "retired/locked" pill is hand-rolled four times (`ChoresView.tsx:166, 365`,
  `RewardsView.tsx:130, 321`) as a near-copy of `<Chip tone='locked' size='sm'>` — same tokens,
  `px-3` instead of `px-2`, `font-bold` instead of `font-semibold`, no border.
- Two shapes for "the server refused": `ListDetailView.tsx:194-203` (`<div role='alert'>` + mapped
  `<p>`) versus `RoutineCatalogView.tsx:95-101` (`PlainList` + `<li className={errorText}>`). Only
  one gets list semantics.
- `Household/Members/HouseholdView.tsx:149` renders `memberColorLabels[colour]` — English literals
  from `memberColors.ts:54-63` — on screen. `react/jsx-no-literals` cannot see it because it arrives
  through a variable.

---

## 2. What is defined and unused, and what is used and undefined

### 2.1 Method, and the trap

The brief names both failure modes, so the instrument is described before its results.

A script enumerated all 255 declarations in `tokens.css` and searched every `.ts`/`.tsx`/`.css`/`.html`
under `Source/Varde` (excluding `node_modules`, `wwwroot`, `obj`, `bin` — 525 files) for each token
under **all** the utility prefixes Tailwind v4 generates for its namespace, plus `var(--token)`, plus
a bare mention. It then classified each token three ways: used in application code, referenced only
inside `tokens.css`, or referenced nowhere at all.

**Nothing is referenced nowhere at all.** The "fifteen unused tokens" trap is real and the script
reproduces it exactly: 89 of the 106 raw `--home-*` tokens appear only inside `tokens.css`, because
the `@theme inline` block bridges every one of them to a `--color-home-*` alias, and the alias is
what components use. Reporting those 89 as unused would be the same mistake in the same file.

A second bridge cost me a false positive before I caught it: `DesignSystem/useTheme.ts:81-163`
injects a PrimeReact/Cratis variable map that consumes `--home-primary-300`, `--home-due-fill`,
`--home-ring-focus` and eighteen others directly. `.frontend/index.css:110` consumes
`--home-shadow-lg`. Any audit that looks only at Tailwind utilities misses both.

Every absence below was then re-tested by a plain substring grep whose pattern was first proved
against a known-positive: `home-due-ink` → 3 files, `home-primary-500` → 16, `animate-home-check` → 1,
`home-duration-celebrate` → 2, `home-ring-focus` → 4. The instrument finds what is there.

### 2.2 Genuinely unreachable

| Token | `tokens.css` | Reality |
|---|---|---|
| `--home-content-max-width: 68rem` | `:363` | Referenced nowhere, including inside `tokens.css`. `PageShell.tsx:66-75` hard-codes `'38rem'`, `'100%'`, `'72rem'` in TypeScript. **The one layout constant the token layer owns is the one the layout ignores.** |
| `--home-header-height: 4.5rem` | `:361` | Referenced nowhere. No component measures a header. |
| `--home-kiosk-header-height: 6rem` | `:362` | Referenced nowhere. |
| `--home-duration-slow: 320ms` | `:506` | Referenced nowhere, and its comment claims it owns *"sheets, dialogs, page transitions"*. `Sheet` animates at 260 ms (`--animate-home-slide-up`, `:148`) — a number in no token. |
| `--home-ring-error` | `:500`, `:646` | Referenced nowhere. There is no error focus treatment; `PinKeypad.tsx:127` colours the *dots* on failure but the ring stays `--home-ring-focus`. |
| `--color-home-primary-100` · `-800` · `-900` | `:243, 250, 251` | Never used as a utility and never bridged. Three ramp tiers that paint nothing. |
| `--color-home-streak-fill` | `:283` | Never used. `StreakFlame.tsx:73` uses `streak-soft` + `streak-ink`; the fill is only reachable via a `--p-*`/`--cratis-*` bridge entry that does not exist. |
| `--color-home-due-fill` | `:260` | Not used by any component. Reachable only through `useTheme.ts:134` → `--p-blue-500`, i.e. it exists to colour PrimeReact widgets, not Varde ones. |

`ease-home-in-out` and `ease-home-spring` deserve their own line, because the naive reading is wrong
in an interesting way. Both are **zero as Tailwind utilities** — no component ever writes
`ease-home-spring` — but both are live inside `tokens.css` (`:140, 143, 144, 694`). The consequence
is not a dead token; it is that **the spring curve is reachable only through one keyframe**. See §4.

`--animate-home-drift` is likewise zero as a utility and fully alive: `tokens.css:736` consumes it
inside `.home-kiosk-drift`, which `PageShell.tsx:103` applies. Not a finding.

### 2.3 Emitted into the stylesheet and applied to nothing

This is the inverse trap, and it is sharper than an unused token because a grep *finds* it.

`memberColors.ts:82-147` builds a `Record<MemberColor, MemberColorClasses>` with six roles per hue.
Tailwind sees all forty-eight class strings and emits every one. **Two of the six roles are never
read by any consumer:**

- `.on` — `text-home-member-<hue>-on`, eight utilities, backed by eight tokens declared twice each
  in `tokens.css` (`:297, 302, 307, …` light and `:597, 602, 607, …` dark)
- `.border` — `border-home-member-<hue>-fill`, eight utilities

`Avatar.tsx:98, 102, 116` reads `soft`, `ring` and `ink`. `HouseholdView.tsx:146` reads `fill`, once,
for a swatch. Nothing anywhere reads `on` or `border`. A grep for `text-home-member-sky-on` returns a
hit; only following the consumer shows the hit is a lookup nobody looks up.

The finding underneath it is larger than sixteen dead utilities. **The member identity colour system
does not reach the product.**

- The backend has no colour field at all. `grep -rn "Colour\|Color" --include='*.cs' Household/ Identity/`
  returns nothing. A member's hue is `memberColorFor(seed)` (`memberColors.ts:160-166`) — a hash of
  her Guid.
- `Avatar` is the only component that paints it, and only as a tint, a ring and a fallback initial.
- `ChoreCard.ChoreAssignee` (`ChoreCard.tsx:32-42`) — the "whose chore is this" avatar for a shared
  board — is **never passed**. `BoardView.tsx:108-122` is the only `<ChoreCard>` call site and omits
  it. The interface, the `color` plumbing at `:286`, and the whole multi-member card path are dead.

So a system of 32 tokens, 8 aliased quadruples and 48 class strings, justified at `tokens.css:291-295`
and `memberColors.ts:1-24` as the colour-blind-safe through-line by which *"a child learns 'I am the
green one'"*, delivers exactly one visible element — and the child cannot choose her colour, no adult
can set it, and it appears on one badge.

`memberColors.ts:6` also names *"the leaderboard"* as one of the four surfaces the colour ties
together. There is no leaderboard and `domain.md` → The deliberate absences forbids one. **That line
contradicts the constitution and should be deleted.**

### 2.4 Implemented, typed, and never produced

`ChoreStatus` has four values (`ChoreCard.tsx:19-27`) and `statusVisuals` implements all four
(`:95-120`). `boardState.ts:195` produces three:

```ts
const status: ChoreStatus = isOutOfReach ? 'locked' : looksDone ? 'done' : 'due';
```

**`'overdue'` — the bell icon, the orange fill, the orange ink — can never appear on a chore card.**
That is the correct product state: `UX.md` §4.1 rule 3 says *"The chore board's own statuses are
`locked | done | due`, with no fourth"*, and `NEURODIVERGENCE.md` §4.13 rules the tone out for chores
by name. But the type still offers it, the component still implements it, and nothing marks the
branch as deliberately dead — so the next person to write a chore surface will reach for it in good
faith. It should be removed from `ChoreStatus` with the reasoning in its place. (`Chip`'s `overdue`
tone is a different matter and stays: calendar events and household tasks genuinely can be late, and
`Planning/Tasks/Board/taskBoardState.ts:114` produces it.)

Dead component surface, same category:

- `StreakFlame.atRisk` and `.compact` (`StreakFlame.tsx:15-22`) — never passed anywhere.
  `atRisk` is also loss framing on a mechanic `NEURODIVERGENCE.md` §4.11 says should be off by
  default; it should be deleted rather than left as an invitation.
- `Sheet side='left'` (`Sheet.tsx:34, 46`) — never used. `'right'` is used three times.
- `CoinAmount tone='muted'` documents itself at `CoinAmount.tsx:16` as *"an amount reduced by
  diminishing returns"*. **Diminishing returns is the mechanic `domain.md` → The unlock ladder says
  was rejected.** The tone is used (`ShowcasePage.tsx:178`, `ChoreCard.tsx:274`) but its doc describes
  a system that does not exist.
- `Button variant='success'` — one call site. `variant='danger'` — two.

---

## 3. The visual direction

This is the section I care most about too, so I will commit rather than survey.

### 3.1 What the app looks like today

Read the palette as a stranger would. `--home-canvas: #F4F6FC` is a cool blue-grey. `--home-subtle`,
`--home-muted`, every border, and every shadow (`rgba(27, 33, 56, …)`) are in the same blue-black
family. **There is not one warm neutral in the light theme.** The accent is a saturated violet, the
radii are large, the shadows are two-layer and soft, and there is a travelling sheen on the progress
bar.

That is a competent, current, entirely generic product palette. It is Linear with the corners turned
up. Nothing in it says *kitchen*, *household*, *Norwegian*, or *belongs to a family*. A
seven-year-old cannot tell it apart from a school portal, and a guest walking past the tablet reads
it as software.

And the typeface — the one element that would have carried real character — **is not installed**.
`Source/Varde/.frontend/fonts/` does not exist (checked; the directory is absent). `UX.md:911` says so
and is honest about it. So every argument in the corpus about Lexend's apertures and generous
tracking currently describes a font nobody in the household has ever seen; the stack falls through to
`system-ui`, which on the wall tablet is Roboto or SF. `index.css:75` then adds
`letter-spacing: 0.005em`, tuned for Lexend, on top of a face that did not need it.

### 3.2 The character it should have

**A family's kitchen object, not a family's app.** The reference is not another product; it is the
things already on that wall — a paper calendar, a magnetic whiteboard, a ceramic tile, a wooden
peg-board. Every one of those is **warm, matte, and physical**, and every one of them says
"belonging to this house" without a single decorative flourish.

The design has already reached for two of the three ingredients — chunky radii and generous scale —
and stopped short of the third, which is the one that does the work: **material.** Right now Varde
looks like glass on grey. It should look like ink on paper, with hard edges and one real shadow.

Five moves, ranked by character delta per unit of work.

**1. Warm the ground; keep the ink cool.** Two tokens, whole-app effect.

```
  --home-canvas:  #F4F6FC  →  a warm off-white, faint clay cast
  --home-subtle:  #EBEFF9  →  the same hue, one step down
```

Leave `--home-text-primary: #1B2138` exactly where it is. Cool ink on warm paper is what gives a
page depth without a shadow, and it is why a printed book reads warmer than a screen showing the same
grey. Contrast risk is nil in the safe direction: warming a near-white raises its luminance, so every
ratio measured against it goes **up**. This is the single highest-leverage change in the report and
it touches two lines.

*(Reasoning, not cited: I have not measured candidate hexes against the palette, and picking them is
a decision that wants a person's eye on a real tablet in a real kitchen at 07:00 and at 22:30.)*

**2. Depth by offset and border, not by blur.** `--home-shadow-card` (`tokens.css:492`) already
contains the good idea: `0 2px 0 0 rgba(...)` — a hard, unblurred 2 px drop — with a soft blur
bolted on beside it. Delete the blur and lean on the hard offset. Two arguments:

- `tokens.css:517-519` already concedes that *"shadows are near-useless on dark, so depth comes from
  surface separation and borders instead."* A system built on offset-plus-border is **the same system
  in both themes**, which the current one is not. Today the light theme is a shadow language and the
  dark theme is a border language, and every component has to work in both.
- A hard offset is what a physical card on a fridge actually does. Blur is what a floating pane does,
  and nothing in a kitchen floats.

**3. Give the app one signature form, and let it set the rhythm.** Nothing about a Varde screen is
recognisable from a photograph. The candidate is already there and already load-bearing: **the status
disc**. `ChoreCard.tsx:189-197` puts a 64/88 px disc hard against the left edge of every card, argued
at `:158-161` — *"where a left-to-right reader's eye starts and where a right-handed child's thumb
rests."* That argument is correct and it is being made in one component.

Make it the app's motif. The same disc, at five sizes, always on the left, always the thing whose
state changes:

```
   ┌──────────────────────────────────────────────────────┐
   │  ◉   Re sengen                        ✦ 12   6 kr    │   the card
   │  ◉   Vaske bilen                      ✦ 18          │
   │  ○   Tømme oppvaskmaskinen            ✦  8   4 kr    │
   ├──────────────────────────────────────────────────────┤
   │      ● ● ● ○ ○     ferdig i dag                      │   the day's marks
   └──────────────────────────────────────────────────────┘

   left edge is a single column of circles, top to bottom, every screen
```

`TickRow.tsx:109-114` already draws a `check-circle`/`circle` at the left. `ProgressDots.tsx:43-55`
already draws the same two glyphs. `Avatar` is a circle. `LevelBadge` is a circle. **Four components
are already drawing this and no rule says so**, which is why the fifth screen invents a square icon
plate instead (`AgendaView.tsx:97`, `EventRow.tsx:66`, `EventDetailView.tsx:96`:
`rounded-home-md`). Write the rule, convert those three plates to discs, and the app acquires a
left-hand rhythm that survives being photographed.

**4. Fix the four colour collisions.** This one is measured, not asserted. CIE76 ΔE between each
member hue and the nearest app tone, light theme, both `fill` values:

| Member hue | Nearest tone | ΔE |
|---|---|---|
| `sun` `#E69F00` | `coin` `#E8A317` | **2.8** |
| `grass` `#009E73` | `done` `#1B9A5F` | **9.3** |
| `flame` `#D55E00` | `overdue` `#D9480F` | **12.7** |
| `ocean` `#0072B2` | `due` `#1E74C8` | **13.0** |
| `honey` | `xp-from` | 23.5 |
| `sky` | `locked` | 28.5 |
| `plum` | `level`/`primary` | 32.6 |
| `berry` | `locked` | 36.6 |

For scale: the minimum separation *within* the member palette — the thing Okabe–Ito is bought for —
is `sky`/`ocean` at ΔE 26.4. **Four of the eight member hues sit closer to a status tone than any two
member hues sit to each other.** `sun` and `coin` at ΔE 2.8 are the same colour.

`tokens.css:386-387` makes exactly this argument for the *primary* accent — *"it sits far from every
member hue and from all four status tones, so 'the app is talking' never reads as 'this is Emma's'"* —
and the claim holds for `primary` (nearest member hue ΔE 32.6). It was never extended to the status
tones or to `coin`, and there it fails. A child assigned `sun` has a coin-coloured avatar; a child
assigned `grass` has a done-coloured one; a child assigned `flame` wears the overdue tone on a board
that is not allowed to have one.

The fix is not to redesign Okabe–Ito. It is to **move the four app tones**, because there are four of
them and eight of the others, and because the app tones have no accessibility mandate the member
hues have. Push `done` towards a deeper moss well clear of `grass`; push `coin` towards amber-brown
away from `sun`; and `overdue` is available to move freely on chores because it no longer appears
there (§2.4) — it only has to stay distinct on calendar and task surfaces, where `flame` is rarer.

**5. Ship the font.** One 100 KB file, four steps already written out at `UX.md:914-918`. Until it
lands, the most-argued-about design decision in the corpus is not in effect, and the tracking
compensation at `index.css:75` is being applied to the wrong face.

### 3.3 The actual creative problem: satisfaction without a target

The constraints — nothing decreases, nothing ranks, no quality score, no red state, no
progress-toward-a-target — remove the three mechanisms a conventional reward UI runs on. What a
progress ring supplies is *closure*, *anticipation*, and *legible cause*. Only the target is banned.
Three replacements, ranked.

**A. Accumulation you can see the shape of, never the fraction of.**

The XP bar survives the constraint because a level is unbounded and unlosable, and it is the best
element in the app. But it is still a fraction, and it is the only one that gets away with it.
Everywhere else, take the *form* and drop the denominator: **a pile, not a ring.**

`ProgressDots` is already this, and its doc comment (`ProgressDots.tsx:23-38`) is the best statement
of the principle anywhere in the repository: *"`2/5` is a completion rate, and a completion rate put
in front of a seven-year-old is a score she got on a Friday."* It is used on exactly one screen.

Promote it. `BoardView.tsx:308` currently separates the day's finished chores with a labelled rule
(`Divider`, `:355-361`). Replace the rule with a row of filled discs — one per chore done today,
growing left to right, no total, no denominator, no comparison, nothing that can shrink. The
satisfaction of a ring is watching a shape *complete*; the satisfaction of a pile is watching a shape
*grow*, and a pile has no failure state because it has no edge.

Same move on `ProfilePage`: the "Done today" section (`:126-143`) ends with a bare experience total at
`:138-140`. A row of marks above it would say the same thing in the channel a seven-year-old reads
first.

**B. Reveal, not approach — and give the reveal a beat it does not have.**

`UnlockMeter` is the one place the constraint is being violated in spirit. Five bars with a filled
prefix, saturating at level 10 (`UnlockMeter.tsx:80-86`), **is** a progress-toward-a-target ring in a
different shape. The component's own doc insists it is not a difficulty meter, and it is right about
that; but a partially-filled bar row on a locked chore reads as "how far you are from being allowed",
which is the distance-from-the-reader framing `NEURODIVERGENCE.md` §4.3 rules out by name.

**Drop the bars. Keep the word.** `unlockLabel` (`UnlockMeter.tsx:39-46`) already returns "from the
start / early / midway / later / near the top" — concrete, in vocabulary, and a fact about the chore
rather than about the child. §4.3 asks for «Åpner på nivå 9», which is the same idea with the number
in it. A meter is a measurement; a name is a fact, and only one of those can be missed.

Then spend what you save on the beat the app is missing entirely. **There is no keyframe anywhere for
"a new thing has appeared."** A level-up reuses `home-pop` on the badge — literally the same 420 ms
gesture as a chore completion (`LevelBadge.tsx:76` and `ChoreCard.tsx:195` apply the same class). The
unlock ladder's entire payoff, argued at length in `domain.md`, is the reveal, and the reveal has no
animation. The strongest untaken moment in this product is:

> When a level opens new work, that card arrives on the board **alone**, and is the only thing that
> moves. It carries the word «Ny» for one day. No modal, no dismiss, no confetti.

That is a moment worth more than any number, it cannot be lost, it cannot be compared, and it happens
roughly monthly — which is exactly the frequency at which a celebration still means something.

**C. Escalate by temperature, not by volume.**

A conventional app escalates by getting louder, and this one cannot: loudness is comparison-adjacent
and the tablet is in the room people eat in. Escalate by getting **warmer** instead. The completion
tick is cool (`due` blue → `done` green). The day-complete state is warm — `EmptyState tone='celebrate'`
is currently `text-home-done-fill` (`EmptyState.tsx:49`), the same green as one card. Move it into the
gold family, so finishing the day is the only time the *whole screen* changes temperature. Nothing
gets bigger, nothing gets brighter, nothing appears that can also fail to appear. A seven-year-old
feels a room get warmer without being able to name it, and there is no version of that she can lose.

---

## 4. Motion as a system

### 4.1 It is a good list, and it is not yet a language

There are nine named animations, six duration tokens and three easings, and the *individual*
decisions are careful — the reduced-motion collapse at `tokens.css:752-761`, the non-blocking rule,
the level-up staged 620 ms after the tap it came from (`BoardPage.tsx:39-45`). What is missing is
grammar: rules that let you predict what an unfamiliar element will do.

Four specific holes.

**Two parallel time systems that agree twice out of nine.** `--home-duration-*` (`tokens.css:502-508`)
is a six-step scale used by *transitions*. The durations of *animations* are baked as literals into
the `--animate-*` shorthands (`:140-148`): `420, 320, 900, 380, 1800, 1600, 900s, 200, 260`. Only
`420` (celebrate) and `320` (slow) exist in the scale — and `320` is the one duration token that is
used nowhere else (§2.2), so the agreement is coincidental rather than referential. `260 ms` for a
sheet and `200 ms` for a fade exist in no token at all.

**One curve does everything.** `ease-home-out` is the only easing reachable as a utility, and
`transitionFast`, `transitionBase` and `pressable` (`styles.ts:15, 19, 29`) all use it. `ease-home-spring`
appears in exactly one place in the entire codebase: inside `--animate-home-pop` (`tokens.css:140`).
`tokens.css:129-132` says the spring *"is what makes a completed chore feel like a reward rather than
a form submission"* — and it is confined to a single 420 ms keyframe on a 64 px disc. **The app's
personality is one curve, on one element, once per tap.**

**Nothing has an exit.** `Sheet.tsx:97` is `if (!open) return null`. Every sheet, dialog, scrim and
overlay in the app enters with an animation and leaves by ceasing to exist, in one frame. There is no
`home-slide-down`, no `home-fade-out`, no leave transition anywhere in `tokens.css` or in any
component. Half the motion vocabulary is missing and nothing names the absence.

**Escalation is staged but not amplified.** `UX.md` §6.1 rule 4: *"Escalation is earned. A chore
completion is small. A level-up is bigger."* Measure it. Completion: `home-pop` (420 ms, overshoot to
1.04) on the disc, plus the tick sweep, plus the float, plus the bar. Level-up: **`home-pop`, 420 ms,
overshoot to 1.04** on the badge (`LevelBadge.tsx:76`), plus one fading line (`BoardView.tsx:257-261`).
The two beats are the same gesture on different elements. The escalation exists entirely in *when*
(620 ms later, `BoardPage.tsx:45`) and not at all in *how much* — and delay is the one dimension a
child who is already looking at the badge will not perceive as escalation.

### 4.2 The grammar I would write

Four rules. Each is a sentence somebody can apply to an element they have never seen.

**One curve per intent, and make all three reachable.**

| Intent | Curve | Applies to |
|---|---|---|
| Something arrived, or changed state | `ease-home-out` | entrances, colour, the bar fill |
| Something returned to where it started | `ease-home-in-out` | shake, flame, the ambient scrim |
| Something is being celebrated | `ease-home-spring` | pop, the badge, the level card's arrival |

The change is small and the effect is not: put `ease-home-spring` on `ChoreCard`'s hover lift
(`ChoreCard.tsx:339`) and on `Sheet`'s entrance, and the app stops having *a* bounce and starts
*being* bouncy.

**One clock.** Rewrite the `--animate-*` shorthands to reference the duration scale
(`home-pop 420ms` → `home-pop var(--home-duration-celebrate)`), add tokens for the two orphans
(a sheet duration and a fade duration), and delete `--home-duration-slow` or make `Sheet` use it. Then
`prefers-reduced-motion`, ambient dimming and every future tuning pass have one place to reach.

**Exits are the entrance, reversed and quicker.** A thing that arrived by rising leaves by sinking, at
`--home-duration-fast` rather than `--home-duration-base`. The asymmetry is the rule and it is
justified: nobody is waiting to watch a thing go. Two keyframes (`home-slide-down`, `home-fade-out`),
one `useState` delay in `Sheet`, and half the motion vocabulary stops being missing.

**Escalate by amplitude, on one keyframe family.** Three tiers of the same gesture, so the escalation
is legible as *more of the same thing* rather than as a different thing:

| Tier | Moment | Overshoot | Extra |
|---|---|---|---|
| small | a chore done | 1.04 | the tick sweep |
| medium | a level gained | 1.10 | the gold ring gains `shadow-home-pop` |
| large | the day finished | — | no pop at all; the whole surface warms (§3.3C) |

Note the third tier deliberately does not pop. A bigger bounce for the biggest moment is the
gamified-app reflex, and the largest moment of the day should feel like the room changing rather than
like the app shouting.

**One thing to remove:** `--animate-home-sheen`. `XpBar.tsx:26-29` documents the problem in its own
prop — *"leaving it on permanently makes the board feel like it is loading."* An effect that must be
switched off to avoid reading as a spinner is the wrong effect; a travelling highlight is the visual
grammar of *waiting*, not of *reward*. Replace it with a one-shot: on gain, the newly-filled segment
brightens and settles over `--home-duration-celebrate`. Same information, no infinite animation on a
screen that is on all day.

---

## 5. Density, rhythm and hierarchy

### 5.1 `data-surface` has three values and two designs

`tokens.css:656-668`:

```css
html                        { font-size: 16px; }
html[data-surface='kiosk']  { font-size: 20px; }
html[data-surface='desktop']{ font-size: 16px; }
```

`desktop` is byte-identical to the default. Beyond the root size, everything a surface changes is:
the `PageShell` column (`38rem` / `100%` / `72rem`), the page padding, the ambient scrim and the
drift (kiosk only), and 49 hand-written ternaries. `Button`'s 44 px floor applies everywhere
(`Button.tsx:52`, argued at `:70-73`).

So the honest description is **two type scales at three names, and three column widths.** `UX.md`
§2.3 promises the parent desktop is *"denser"*; nothing implements density, because the only density
knob wired up is column width.

**My answer to "should they be three designs?" is no — they should be two, honestly named.**
`phone` and `wall`. Keeping a third name that resolves to the second is a large part of how the 49
ternaries came to be written: an author facing `SurfaceMode` has to decide what `desktop` means for
their screen, discovers it means "phone", and writes a `kiosk ? … : …` binary instead — which is
correct for their screen and invisible to every other one.

If `desktop` is to stay, give it something real: a 15 px root and a `compact` `Button` size below the
child floor. That is legitimate precisely because no child uses a desktop, and it would make
`UX.md` §2.3's claim true. Otherwise delete it and let the parent tables live at wall width.

There is also a seam worth naming. `data-surface` decides type size; `PageShellVariant` decides column
width; and the mapping between them is duplicated in two files with identical bodies
(`houseShellState.ts:197-198`, `appShellState.ts:202-203`). D13 keeps the shells independent
deliberately and I am not arguing with that — but *this* function encodes a fact about the design
system, not about either shell, and it belongs beside `PageShell`. As it stands, five screens bypass
both copies and pass `variant={surface}` directly (§1.2), which is how two child screens ended up
clipped.

### 5.2 There is no vertical rhythm system

Type has a scale. Radius has a scale. Touch targets have a scale, and a good one. **Vertical spacing
does not.** It is chosen per screen and per component:

- `contentClassName` is `'gap-5'` (`HouseShell.tsx:202`, `AppShell.tsx:231`), `'gap-6'`
  (`BoardView.tsx:173`, `ProfilePage.tsx:65`, `ShowcasePage.tsx:57`), `'gap-8 py-6'`
  (`MemberPicker.tsx:132`), and the `PageShell` default `'gap-5'` (`PageShell.tsx:104`)
- `Card padding` is `kiosk ? 'lg' : 'md'` in six places, a bare `'md'` in a dozen, `'sm'` in the
  Kitchen screens (`UsuallyView.tsx:101, 136`) and `'none'` once
- inside screens, `gap-2` through `gap-6` are picked freehand

The type scale solves this problem correctly and the answer is sitting right there: because the scale
is in `rem`, moving the root re-scales everything at once. Spacing should work the same way. A
`--spacing-rhythm` step (and `gap-rhythm`, `gap-rhythm-lg`) tied to the root would give the wall
tablet 25 % more air for free, exactly as it already gives it 25 % more type — and would delete a
category of per-screen decision.

### 5.3 What a screen looks like at two metres, and what it should

The single clearest symptom is §0's table: five `h1` sizes on one shell. The cause is that a heading
size is a *screen* decision instead of a *surface* decision.

Ninety per cent of the 49 ternaries would disappear if components read the surface themselves rather
than being told. `useSurfaceMode` is a hook; `PageHeader`, `Button`, `Card`, `Avatar`, `CoinAmount`,
`XpBar`, `LevelBadge` and `StreakFlame` could each read it and pick their own step, and every call
site would collapse from `size={kiosk ? 'kiosk' : 'md'}` to nothing at all. **The prop should express
the element's role in the page — `title`, `section`, `body` — and the surface should decide the
pixels.** That is precisely the relationship the type scale already has with the root font size, and
extending it to component sizing is the one change that would make the difference between "a set of
tokens that agree" and "one designed thing".

There is a related vocabulary problem which is smaller but which reads as carelessness. Fourteen
components each invent a size scale, and there are **five different names for "big on the wall
tablet"**: `kiosk` (Button, XpBar, LevelBadge, StreakFlame, CoinAmount, PageHeader), `child`
(Button, TickRow), `xl` (Avatar, CoinAmount), `picker` (Avatar), `lg` (UnlockMeter, EmptyState). So
`BoardView.tsx:99-100, 193, 214, 223, 231, 249` contains **seven consecutive surface ternaries with
seven different literal pairs**, and every one of them is a place to make a typo the type system will
accept.

---

## 6. The ranked change list

Ordered by (character delta + defect removed) per unit of work. My honest ranking, not a menu.

| # | Change | Why first |
|---|---|---|
| 1 | Delete the five stale workarounds (§1.1), give `ProfilePage`/`ShowcasePage` a scrolling shell (§1.2), and give `HouseholdView` the card fallback its two siblings already have (§1.10) | Three screens are losing content on the wall tablet today. Everything else here is quality; this is content that does not exist. |
| 2 | Warm the canvas (§3.2.1) and install the font (§3.2.5) | Three lines and one binary. The largest character change available, and both are already argued for in the corpus. |
| 3 | Let components read `useSurfaceMode` themselves; delete the 49 ternaries (§5.3) | Removes the mechanism by which every future screen drifts. Also fixes the five `h1` sizes as a side effect. |
| 4 | Move the four colliding app tones (§3.2.4) | Measured, small, and it repairs the one identity channel the app claims to have. |
| 5 | Extract `ExperienceAmount`, `Meter`, `WeekStrip`; delete the caption-sized `Chip` (§1.4, §1.7) | Four components' worth of duplication, and one of them is silently breaking `UX.md` §5.1 on every child surface. |
| 6 | The motion grammar: one clock, three curves, an exit, amplitude escalation (§4.2) | Cheap in tokens, and it is what turns nine animations into a language. |
| 7 | Drop `UnlockMeter`'s bars; add the "new work opened" arrival (§3.3B) | The unlock ladder's payoff has never been rendered. |
| 8 | Make the status disc the app's signature form (§3.2.3) | The one that makes a Varde screen recognisable. Slowest, and worth doing last so it lands on a warm ground rather than a cool one. |
| 9 | Housekeeping: remove `'overdue'` from `ChoreStatus`, `atRisk`/`compact`, `Sheet side='left'`, the dead member-colour roles; correct `CoinAmount`'s "diminishing returns" doc and `memberColors.ts:6`'s "leaderboard" | Each is small; together they stop the next author inheriting a wrong premise. |

---

## 7. What I did not read, and what I did not check

Stated plainly, because a confident partial audit is the expensive kind.

**Not run at all.** No `dotnet build`, no `dotnet test`, no `yarn compile`/`lint`/`test`/`build`, no
`scripts/dev.sh`, no browser. Nothing in this report has been observed in a running application. In
particular:

- Every rendered-size figure (75 px, 60 px, 45 px, 760 px) is **arithmetic from the token values and
  the kiosk root**, not a measurement. They should be confirmed in a browser before anything is
  changed on their strength.
- The claim that `ProfilePage` and `ShowcasePage` overflow the kiosk shell is inferred from
  `PageShell`'s own documented behaviour plus the content each page renders. I did not see it clipped.
- The colour ΔE table is computed from the light-theme hex values in `tokens.css`. I did not compute
  the dark theme, and I did not run any contrast check against WCAG.

**Read in full:** `tokens.css`, `useTheme.ts`, `index.css`, every file in `Components/` except
`AvatarPicker`, `DraftNotice`, `Field`, `NumberInput`, `PlainList`, `SegmentedControl`, `Select`,
`TextArea`, `TextInput`, `Toggle`, `Toolbar`, `WeekdayToggle`, `formDrafts.ts`, `useFormDraft.ts`,
`homeTwMergeTokens.ts` and `CommandForm/*`; and these screens: `BoardView`, `BoardPage`,
`RoutineTodayView`, `ProfilePage`, `ShowcasePage`, `ListsView`, `AppShell`, `HouseShell`,
`MemberPicker`, and `ChoresView` in part.

**Read by delegated search, spot-verified but not read by me end to end.** Two subagents read the
remaining fifteen screens in full and reported with line citations; I re-checked every citation this
report leans on against the file itself before using it.

- Household shell: `MealWeekView`, `CalendarWeekView`, `AgendaView`, `EventRow`, `TonightView`,
  `UsuallyView`, `ListDetailView`, `RoutineCatalogView`. Re-verified: `MealWeekView.tsx:437`, `:454`,
  `:301`, `:326-338`; `CalendarWeekView.tsx:315`, `:204`, `:232-241`; `Icon.tsx:283-285`.
- Parent shell: `RewardsView`, `PayoutQueueView`, `ChoresView`, `TaskBoardView`, `HouseholdView`,
  `ParentHomeView`, `InboxView`. Re-verified: `HouseholdView.tsx:18-32`, `:37-38`, `:96-106`;
  `PayoutQueueView.tsx:160-168`; `InboxView.tsx:147-155`; `TaskBoardView.tsx:294`; and
  `SetPin/SetPinSheet.tsx:51-162`, which corrected one of the subagent's findings before it reached
  this report.

Uncited claims from either pass were dropped rather than repeated.

**Not read at all:** `homePtPreset.ts` beyond greps (21 KB — the PrimeReact slot preset, which is
where the widget visuals for every Cratis-rendered form actually live, and which I have therefore
under-audited; it is the largest single gap in this report);
`Notifications/Preferences/NotificationSettingsView.tsx`, `Kitchen/Planner/*`, `Kitchen/Usually/*`
pages, `Calendar/Events/Schedule|Recur|Reschedule/*`, `Routines/Catalog/RoutineEditor.tsx` (25 KB,
the largest component in the app), `Components/CommandForm/*`, `formDrafts.ts`, `useFormDraft.ts`,
and all the `for_*State/` spec trees.

**Not checked:** whether Tailwind actually emits any given utility (that needs a build); whether any
contrast ratio in either theme meets its claimed figure; whether the `prefers-reduced-motion` collapse
behaves as written; anything about the backend beyond confirming that no C# file under `Household/` or
`Identity/` mentions a member colour.

---

## 8. Where this contradicts the corpus

Four places, named so they can be corrected.

1. **`Source/Varde/Components/memberColors.ts:6`** — lists *"the leaderboard"* as one of four
   surfaces the identity colour ties together. `domain.md` → The deliberate absences forbids
   leaderboards outright.
2. **`Source/Varde/Components/CoinAmount.tsx:16`** — documents `tone='muted'` as *"an amount reduced
   by diminishing returns"*. `domain.md` → The unlock ladder records diminishing returns as the
   rejected alternative.
3. **`Planning/design/UX.md:882`** — the component inventory lists `Difficulty`, which does not exist
   in `Components/` and which `UnlockMeter.tsx:34-38` explains at length must never come back.
   (The same list omits `Chip`, `DeviceSettings`, `DraftNotice`, `Toolbar`, `UnlockMeter` and
   `AvatarPicker`, which do exist.)
4. **`Planning/design/UX.md:756-761`** claims `prefers-reduced-motion` costs nothing because *"every
   celebration carries its information in the resulting state."* That holds for the tick, the fill
   and the colour change. It does not hold for `--animate-home-rise` — the floating `+N xp` at
   `ChoreCard.tsx:295-302` is the only rendering of *how much this particular tap was worth*, and at
   1 ms it is not shown at all. The number is recoverable elsewhere, which is what the comment at
   `:293-294` means, but "nothing is lost" is one step stronger than what is true.
   (`NEURODIVERGENCE.md` §4.4 independently recommends dropping that float from the default, which
   would settle the contradiction in the other direction.)
