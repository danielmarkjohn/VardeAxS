# The tablet when nobody is touching it

Design research on the wall tablet's resting state. Read-only pass; no file under `Source/` was
changed.

> **Nothing in this document is verified by execution.** No build, no `dotnet test`, no `yarn`
> gate, no browser was run. Every claim is either a citation to a file and line, or reasoning that
> is marked as reasoning. Where I derive a number — angular sizes, pixel budgets — I give the
> assumption it rests on so it can be checked rather than believed.

---

## 0. The short version

The resting screen should be **a clock, the household's faces, and one line about the household's
day** — in that order of importance, and in one fixed layout that does not change by the hour.

It should not be a dashboard, it should not carry a single number attached to a person, and between
the hours the household itself declared as quiet it should drop the line and become a clock and
nothing else.

The three things that make this the answer rather than a preference:

1. **From two metres, standing, in peripheral vision, the screen has room for one glyph run and one
   short sentence.** Everything else on it is furniture for the person already standing at it.
   Section 3 derives this.
2. **This codebase has refused clock-driven behaviour twice, in writing, for the same reason both
   times** — `Anchor.cs:7`–`24` and `useTheme.ts:305`–`313`. A time-of-day carousel is that
   mistake a third time. Section 4.
3. **The signed-out screen can legally fetch almost nothing**, and the cheap thing it could fetch
   is also the calm thing. The security constraint and the design constraint point the same way,
   which almost never happens and should be taken as a gift. Section 6.

---

## 1. What the resting state actually is today

`Source/Varde/Household/Members/Listing/MemberPicker.tsx` is the whole of it, and its own opening
line is accurate: *"The sign-in screen, and the resting state of the wall tablet."*
(`MemberPicker.tsx:21`).

What it draws, in order (`MemberPicker.tsx:128`–`207`):

| Element | Token | Renders at (kiosk root, 20 px) |
|---|---|---|
| `h1` "Hvem er det?" | `text-home-display` | 60 px |
| Member tiles, wrapped, centred | `Avatar size='picker'` | 180 px avatar |
| Member name inside the tile | `text-home-title-s` | 30 px |
| Hint "Trykk på ditt eget bilde" | `text-home-body-l` | 25 px |
| Theme / surface / language, three ghost buttons | `Button size='sm'` | — |

It is mounted outside the router, directly on `status === 'anonymous'` (`.frontend/App.tsx:49`–`50`),
so it has no route and no navigation. `useAmbientState` and `useIdleSignOut` are wired above it, on
the shell, so both run while it is showing (`App.tsx:33`–`34`).

### Five things about it that are not in any record I found

**1.1 — The burn-in drift is switched off on the one screen that is up all day.**
`PageShell` takes a `drift` prop that applies `.home-kiosk-drift` (`PageShell.tsx:49`, `103`). Exactly
one caller passes it: `Chores/Board/BoardView.tsx:173`. `MemberPicker.tsx:129` does not. So the
screen displayed for ninety seconds at a time has the pixel-drift defence, and the screen displayed
for the other fifteen hours and fifty-eight minutes does not. `UX.md` §4.2 lists pixel drift as the
first of four burn-in measures; on the resting state it is not running. This is a one-word change.

**1.2 — `size='picker'` is 180 px on the kiosk, not the 144 px `UX.md` §3.1 specifies.**
`Avatar.tsx:41` sets `picker: 'size-36'`, which is 9 rem. `UX.md:170` reads *"144 px avatars"* — true
at a 16 px root, which is the phone. `tokens.css:661`–`663` puts the kiosk root at 20 px, so the same
class is 180 px there. Not a defect; the documentation is written for one surface and read as though
it covered both.

**1.3 — The resting screen is on the one `PageShell` variant that cannot scroll, and it is the one
screen whose height grows with the size of the family.** `variantClasses.kiosk` is
`overflow-hidden` (`PageShell.tsx:59`), and the variant's own doc warns that anything overflowing it
*"is silently cut off at the bottom rather than scrolled, which on a wall tablet means the content
does not exist"* (`PageShell.tsx:20`–`24`). Four tiles fit across the content box; a fifth wraps to a
second row. Section 5 turns this into a degradation order rather than a bug.

**1.4 — The picker never received the chrome fix the household shell already made.**
`HouseShell.tsx:203`–`207` records it explicitly: *"A theme button and a two-button language switch
used to sit in a row of their own… three controls nobody touches twice a year, in front of the thing
the person came for, on the surface that is on display in a kitchen all day. They are behind the gear
now."* The gear is `DeviceSettingsButton` (`HouseShell.tsx:228`). `MemberPicker.tsx:204` still renders
the three ghost buttons. The correction was made on the screen you navigate to and not on the screen
that is always up.

**1.5 — `--text-home-hero` was designed for a clock this app has never built.**
`tokens.css:91` names its two uses: *"kiosk level number, kiosk clock."* Grepping the tree, the only
consumer is `LevelBadge.tsx:32`. There is no clock anywhere in `Source/Varde`. The token carries a
guard-rail — *"ONE GLYPH RUN THAT NEVER WRAPS… 106 px of ink in a 90 px line box"* (`tokens.css:93`–
`98`), measured when a routine sentence was set in it (`RoutineTodayView.tsx:268`–`289`) — and a clock
is the one thing in a user interface that structurally cannot wrap. The token is waiting for the
screen this document is about.

---

## 2. What the corpus already decided, and the one place it disagrees with itself

Two backlog records cover this ground and I am not going to restate them:

- `Planning/backlog/IDEA-PLATFORM-the-wall-tablet-shows-a-sign-in-screen-all-day.md` — the gap, the
  Screen Wake Lock problem, and the anonymous-query-versus-standing-session ruling the owner owes.
- `Planning/backlog/IDEA-PEOPLE-the-ambient-board-publishes-each-persons-day.md` — the split
  (faces and the household's day stay; every per-person number goes), grounded in `domain.md` rather
  than in the PDA literature, which it correctly declines to lean on.

I agree with both and this document assumes them.

**They disagree with each other on one point, and it is the interesting one.**

`IDEA-PLATFORM-…:95`–`100` says:

> **07:00 and 19:00 are different screens.** … `useAmbientState`'s own comment argues against a
> wall-clock rule for *dimming* … *and that reasoning is about brightness, not about content.* What a
> household needs to see genuinely is a function of the hour.

`IDEA-PEOPLE-…` and `NEURODIVERGENCE.md` §3.5 pull the other way: predictability, stable ordering
promoted to a principle, *"never let a change arrive as a surprise"* (`NEURODIVERGENCE.md:756`–`757`).

Section 4 resolves it. My conclusion is that the first record is right about the *observation* and
wrong about the *mechanism*, and that the mechanism it proposes is not available anyway.

---

## 3. The glanceability budget

This is the part nobody has computed, and it decides the whole layout.

### 3.1 The rendering scale

Every token is in `rem`; `html[data-surface='kiosk']` puts the root at 20 px (`tokens.css:661`–`663`).
So the kiosk scale is:

| Token | rem | Kiosk px | Line box |
|---|---|---|---|
| `--text-home-hero` | 4.5 | **90** | 90 (lh 1) |
| `--text-home-display-l` | 3.75 | **75** | 90 (lh 1.2) |
| `--text-home-display` | 3 | **60** | 66 (lh 1.1) |
| `--text-home-title-l` | 2.25 | **45** | 54 |
| `--text-home-title-m` | 1.875 | **37.5** | 47 |
| `--text-home-title-s` | 1.5 | **30** | 39 |
| `--text-home-body-l` | 1.25 | **25** | 37.5 |
| `--text-home-body` | 1.125 | **22.5** | 35 |
| `--text-home-body-s` | 1 | **20** | 30 |
| `--text-home-caption` | 0.875 | **17.5** | 24.5 |

### 3.2 What that is in the room — derived, not cited

*Assumptions, so they can be argued with:* a 10.1" 16:10 panel; the CSS viewport 1280 × 800, which is
the geometry `DEFECT-HOME-the-kiosk-surface-is-the-broken-one.md` used for its kiosk capture; Lexend's
cap height at roughly 0.72 em. A 10.1" 16:10 screen is 217 mm wide, so 1280 CSS px spans 217 mm →
**5.90 CSS px per mm**.

Angular size at **2 metres**, in arcminutes:

| Token | Kiosk px | Cap height | At 2 m |
|---|---|---|---|
| `--text-home-hero` | 90 | ~11.0 mm | **~19′** |
| `--text-home-display-l` | 75 | ~9.2 mm | ~16′ |
| `--text-home-display` | 60 | ~7.3 mm | ~13′ |
| `--text-home-title-l` | 45 | ~5.5 mm | ~9′ |
| `--text-home-title-s` | 30 | ~3.7 mm | ~6′ |
| `--text-home-body-l` | 25 | ~3.1 mm | ~5′ |
| `--text-home-body-s` | 20 | ~2.4 mm | ~4′ |

Against the standard thresholds (general vision science, not a repo citation): ~5′ is the acuity
limit for a legible letter at 20/20 under good conditions; comfortable *sustained* reading wants
16–20′; and a glance taken in **near-peripheral vision**, 5–15° off axis, needs roughly two to three
times the foveal threshold — call it 15′ and up.

**The budget, stated plainly:**

- **`--text-home-hero` (90 px) is the only token in the scale that is readable without looking at
  it.** One glyph run, from across the room, out of the corner of an eye.
- **`--text-home-display` (60 px) is readable when a person turns their head.** One short sentence.
- **`--text-home-title-l` (45 px) and below is for the person standing at the tablet.** At two
  metres a name at `title-s` is at the acuity limit — recognisable because you already know it is a
  name under a face you recognise, not because you read it.
- **Everything at `body` and below is invisible from two metres.** Including today's hint line at
  `--text-home-body-l` (`MemberPicker.tsx:200`). It is not a bad hint; it is a hint nobody standing
  two metres away has ever seen.

### 3.3 So: the one thing

**The one thing is the time.**

Not because a clock is exciting, but because it is the only content that (a) earns
`--text-home-hero`, (b) is what a person actually glances at a kitchen wall for, (c) is true of
nobody, and (d) costs no query, no role, no security ruling and no domain argument. Everything else
on the resting screen is a second-order decision made after the clock has taken the one slot the
room has room for.

The second thing — the one `--text-home-display` sentence — is section 6.

---

## 4. Should it be time-of-day aware? No. One exception, and the household owns it

### 4.1 This codebase has already refused clock-driven behaviour twice, for the same reason

**`Routines/Anchor.cs:7`–`24`**, on why a routine hangs off a named transition and not a time:

> *This is the module's central design decision, and it is deliberately not a clock time.* … *"Kl.
> 08:00" is therefore a number she can recite and cannot act on, whereas "etter frokost" is an event
> she has just lived through.* … **Do not add a clock-time member, and do not add a time-of-day field
> beside this.** *The moment a routine can say 08:00 it will, because that is how adults think about
> mornings, and the app stops working for the person it is for.*

**`DesignSystem/useTheme.ts:305`–`313`**, on why the ambient dimming is idle-driven:

> *a kitchen at 07:15 on a winter morning is dark and a kitchen at 21:00 in June is bright, so
> wall-clock rules get it wrong half the year. Activity is the honest signal.*

Both refusals are the same refusal: **the clock is a proxy, and this app prefers the thing the proxy
stands for.** For light, the thing is "is somebody here". For routines, the thing is "has the
transition happened". A time-of-day content carousel is the clock used as a proxy for "what does the
household need right now", and it is wrong in exactly the same seasonal, household-specific way. A
screen that switches to "evening mode" at 18:00 is wrong on a June Saturday and wrong on a December
Tuesday, and it is wrong differently in each house.

Add the predictability argument on top. `NEURODIVERGENCE.md:784`–`790` asks for stable ordering to be
promoted from a member-picker rule to a principle. A screen with four modes has four surprises, and
they arrive at the household on a schedule nobody in it can name.

And `NEURODIVERGENCE.md` §6.8 (`:1754`–`1760`) rules out *"predicting the user"* — *"the moment the app
knows your pattern, deviating from the pattern becomes a thing the app has noticed."* A time-of-day
carousel is the mild form of this: the app deciding, on its own authority, what you want at 07:20.

### 4.2 The observation the other record is right about

`IDEA-PLATFORM-…:95` is not wrong that a kitchen at 07:20 and a kitchen at 19:40 want different
things. It is wrong that the way to get them is a mode.

**A fixed layout whose one line names the nearest undone thing produces different words at 07:20 and
19:40 without ever having a mode.** The layout never moves, the rule never changes, and the screen is
predictable in exactly the sense §3.5 means: you always know *where* the answer will be and *what
kind* of answer it is, even before you know what it says. That is the design that satisfies both
records.

### 4.3 Except that the backend cannot do it, and that is recorded

`Planning/backlog/IDEA-HOME-what-today-looks-like-at-seven.md` found this and stated it exactly:

> **"Is it on right now" cannot be computed from a `DateOnly`.**

`IHouseholdClock` is three lines and offers `DateOnly Today()` and nothing else
(`Source/Varde/Identity/HouseholdClock.cs:12`–`16`). There is no household-local time of day anywhere
in the serving tree. So *"the next thing"* is not a query anyone can write today.

**Which means the honest resting screen is stable at day granularity right now**, and becomes
"nearest undone thing" later without the layout moving a pixel — because it is the same slot with a
better rule in it. That is a good property of the design, not a compromise: the upgrade is invisible
to the household.

⚠️ Do not solve this in the browser. Four separate files warn against the tablet's own clock deciding
anything (`Kitchen/Calendar/MealWeekPage.tsx:78`, `Kitchen/Tonight/TonightPanel.tsx:53`,
`Kitchen/Usually/UsuallyPage.tsx:44`, `Kitchen/Planner/MealPlannerPage.tsx:92`). A drifted tablet
clock picking which occurrence is "next" is the same defect those four are about.

### 4.4 The one clock-driven change I do endorse

**Quiet hours**, because the household typed them.

`HouseholdQuietHours` holds two whole hours on the well-known `"household"` stream, defaulting to
21 → 07 (`Notifications/Preferences/QuietHours/QuietHours.cs:128`, `:142`), with `IsQuiet` already
written as a pure function of an hour (`:156`–`:158`). Its `<remarks>` argues it is a household
setting rather than a per-member one precisely because *"the thing being protected is the kitchen
wall tablet"* (`:48`–`:52`).

That is the principled line, and it is `Anchor`'s rule generalised:

> **The app may act on a clock the household set. It may never act on a clock it inferred.**

Under that rule there is exactly one automatic content transition on the resting screen, it happens
at an hour a parent chose on a settings screen, and any member of the household can say what it is
and why. Everything else about the screen is the same at 07:20 and 19:40.

---

## 5. The layout

One layout, three content states. The states differ by **removal only** — nothing moves, nothing
resizes, nothing enters from a side.

Geometry: 1280 × 800 CSS at `data-surface="kiosk"`; `PageShell variant='kiosk'` applies
`p-kiosk-gutter` = 2.5 rem = **50 px** (`tokens.css:127`), so the content box is 1180 × 700.

### 5.1 Day — the default

```
┌─ 1280 × 800 · data-surface="kiosk" · data-ambient="awake" ──────────────────┐
│                                                                             │
│   ← 50 px --spacing-kiosk-gutter                                            │
│                                                                             │
│                             21:47                                           │
│                       --text-home-hero · 90 px · lh 1 · .home-tnum          │
│                       --home-text-primary                                   │
│                                                                             │
│                       tirsdag 12. august                                    │
│                       --text-home-title-l · 45 px                           │
│                       --home-text-secondary                                 │
│                                                                             │
│                                                                             │
│                   I kveld: fiskegrateng                                     │
│                   --text-home-display · 60 px · lh 1.1                      │
│                   --home-text-primary                                       │
│                   ⚠ prose, so display and NOT hero — tokens.css:93          │
│                                                                             │
│                                                                             │
│    ╭──────────╮    ╭──────────╮    ╭──────────╮    ╭──────────╮             │
│    │   🦊     │    │   🐻     │    │   🦉     │    │   🐧     │             │
│    │          │    │          │    │          │    │          │             │
│    │  Emily   │    │  Oskar   │    │  Mamma   │    │  Pappa   │             │
│    ╰──────────╯    ╰──────────╯    ╰──────────╯    ╰──────────╯             │
│     180 px avatar (size='picker') · ring = identity colour                  │
│     name --text-home-title-s · 30 px · --home-text-primary                  │
│     tile: min-h-tap-kiosk, rounded-home-2xl, bg-home-surface,               │
│           border-home-border-subtle, shadow-home-card                       │
│                                                                        ⚙︎    │
│                                                       min-h-tap (44 px)     │
└─────────────────────────────────────────────────────────────────────────────┘
```

Notes that carry decisions:

- **The clock is `.home-tnum`** (`tokens.css:724`–`727`). Without tabular figures the whole run shifts
  left and right as digits change, which on a permanently displayed clock is a small movement in
  peripheral vision, once a minute, for years.
- **No seconds, and a static colon.** Seconds are 86,400 repaints a day of two glyph positions
  nobody wants. A blinking colon is a 1 Hz autoplay animation; `NEURODIVERGENCE.md:810` sets the
  default for autoplay at *"Never… includes video, sound, and any animation that starts without an
  interaction."*
- **The one line is `--text-home-display`, never `--text-home-hero`.** `tokens.css:93`–`98` and
  `RoutineTodayView.tsx:268`–`289` both record what happens when prose is set in `hero`: 106 px of ink
  in a 90 px line box, overlapping lines, reading as a rendering fault. `display` is the largest token
  in the scale meant for words. The clock gets `hero` because a clock is the one thing that cannot
  wrap — which is what the token was minted for.
- **The `h1` is visually hidden.** A clock is not a heading, and `react.md` requires ordered
  headings and a real `<main>`. `Hjemme` is the app's existing word for this household
  (`Calendar/Ics/IcsEndpoints.cs:51`), and there is no household name in the model to use instead —
  there is deliberately no `HouseholdId` at all (`domain.md`, Roles).
- **The gear is `DeviceSettingsButton`**, bottom-right, at `min-h-tap` (44 px) — the WCAG floor,
  which `tokens.css:119` reserves for *"Adult chrome"*. It is deliberately the only control on the
  screen not sized for a child, because it is not for a child. This is the fix `HouseShell.tsx:203`–
  `207` already made and the picker did not get.
- **The hint line is gone.** At `--text-home-body-l` it is ~5′ at two metres (section 3.2) — invisible
  to anyone not already standing at the tablet, and redundant to anyone who is, because the faces are
  the only tappable thing on the screen. If it stays anywhere it belongs on the phone surface.

### 5.2 Night — inside the household's declared quiet hours

```
┌─ data-surface="kiosk" · quiet hours · data-ambient follows idle as usual ───┐
│                                                                             │
│                                                                             │
│                                                                             │
│                             03:12                                           │
│                       --text-home-hero · --home-text-tertiary               │
│                                                                             │
│                       tirsdag 12. august                                    │
│                       --text-home-title-l · --home-text-tertiary            │
│                                                                             │
│                                                                             │
│    ╭──────────╮    ╭──────────╮    ╭──────────╮    ╭──────────╮             │
│    │   🦊     │    │   🐻     │    │   🦉     │    │   🐧     │             │
│    ╰──────────╯    ╰──────────╯    ╰──────────╯    ╰──────────╯             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
        the html::after scrim is doing the dimming, independently
```

**What changed: the household's line is gone.** That is the whole difference. Nothing moved.

Two deliberate choices here:

- **The night state changes *content*; `data-ambient` changes *photons*. They do not know about each
  other.** This is `useTheme.ts:6`–`15`'s own framing — *"Three separate axes … deliberately
  independent"* — and it matters practically: if the night state also dimmed the ink, it would
  compound with the 68 % scrim (`tokens.css:704`–`706`) and the clock would be genuinely unreadable
  at 03:00, which is the hour a clock is most useful.
- **Text drops from `primary` to `tertiary`** because at night the palette is likely dark and
  `--home-text-primary` there is `#F2F4FC` (`tokens.css:531`) — a 90 px glyph run in near-white is a
  lamp. `--home-text-tertiary` is `#949CB8` (`:533`). ⚠️ **Unverified:** `tokens.css:376` documents the
  4.6:1 floor for the *light* tertiary on the light surface; the dark pair carries no measured ratio
  and I did not compute one. Large text needs 3:1 (`UX.md:736`), so this very probably passes with
  room, but it should be measured before it ships.

### 5.3 Off — a person long-pressed

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                                                                             │
│                                    (nothing)                                │
│                                                                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
        the DOM is unchanged · html::after scrim at opacity 1
        any pointerdown returns to 5.1 or 5.2
```

Implementation shape, and it is small: **add a fourth value to `AmbientState`**
(`useTheme.ts:30`) — `'awake' | 'dim' | 'asleep' | 'off'` — and one CSS rule beside the two that exist
(`tokens.css:698`–`706`) at `opacity: 1`. The DOM does not change, nothing unmounts, nothing
re-renders, and the existing wake path already ends it: `useAmbientState` sets `awake` on any
`pointerdown` (`useTheme.ts:339`–`342`). The one real change is that the idle timers must not step on
`off` while it is held.

This is the change I am least able to justify from the corpus alone, because it contradicts one:
see section 8.

### 5.4 The degradation order, which is what the budget is really for

`PageShell variant='kiosk'` does not scroll and silently clips (`PageShell.tsx:20`–`24`, `:59`). Four
tiles fit the 1180 px content box; a fifth wraps. So the screen needs a stated order in which things
give up their room, and it follows straight from section 3.2:

| Priority | Element | Why it outranks the next one |
|---|---|---|
| 1 | **The faces** | Without them there is no way into the app at all. This is `UX.md` §4.1 rule 1 and `D4`. |
| 2 | **The clock** | The only element readable without looking. Drop it and the screen stops being furniture. |
| 3 | **The date** | Cheap, and the thing a household actually gets wrong. |
| 4 | **The one line** | Genuinely useful and genuinely first to go. |

Concretely: at five or more members, drop the line; at seven or more, step the clock to
`--text-home-display-l` (75 px, still ~16′) and the avatars to `size='xl'` (140 px at kiosk). Never
drop or shrink a face to make room for information — that inverts the screen's purpose.

---

## 6. The one line, and the security decision behind it

### 6.1 The test

The resting screen is signed out. Everything it can show has to come through a route with no session
on it, and today there is exactly one: `Listing.AllMembers` is the only `[AllowAnonymous]` query in
the application (`Household/Members/Listing/Listing.cs:58`). Everything else in the candidate set is
`[Roles(Child, Parent, Administrator)]` — I checked each one:

| Query | File | Gate |
|---|---|---|
| `CalendarDay.Today` | `Calendar/Day/Day.cs:44` | all three roles |
| `HouseholdAgenda.Today` | `Calendar/Agenda/Agenda.cs:136` | all three roles |
| `KitchenWeek.ThisWeek` | `Kitchen/Calendar/Calendar.cs:89` | all three roles |
| `DinnerTonight.WhatMakesItself` | `Kitchen/Tonight/Tonight.cs:55` | all three roles |
| `TaskBoardEntry.ForMember` / `.ForHousehold` | `Planning/Tasks/Board/Board.cs:64`, `:94` | all three roles |
| `RoutineToday.ForMember` | `Routines/Today/Today.cs:114` | all three roles |
| `MemberInbox.ForMember` | `Notifications/Inbox/Inbox.cs:78` | all three roles |
| `MemberProfile.Everyone` | `Progression/Profile/Profile.cs:78` | all three roles |
| `HouseholdQuietHours.Current` | `…/QuietHours/QuietHours.cs:169` | all three roles |
| `HouseholdPeriods.Current` | `Household/Periods/Register/Register.cs:97` | all three roles |

So any content beyond faces and names is a publication decision. The proposed test:

> **The resting screen may show what a note on the fridge would show.**
>
> A fridge note is readable by the guest and the babysitter; it is about the household rather than
> about a person's performance; and it is there because a person *put* it there. That last clause is
> the one that does the work: the ambient screen may show what the household **declared**, and never
> what the app **derived** about a member.

### 6.2 Ranked by what an unauthenticated LAN client would learn

The backlog record asks the owner for one ruling. I think it is four rulings and they have different
answers, which is why they should be separated:

| # | Data | What a stranger on the LAN learns | My reading |
|---|---|---|---|
| 1 | `HouseholdQuietHours.Current` | two integers — "quiet 21 to 07" | **Publish.** It is a setting, not a fact about anyone. Enables section 5.2 without a device clock deciding when night is. |
| 2 | Today's planned dinner (one `DishName` off `KitchenWeek`) | "fiskegrateng" | **Publish.** Declared by a person, about the household, names nobody. `NEURODIVERGENCE.md:1219` already puts it in the keep column. |
| 3 | `HouseholdPeriods.Current` | a name and a kind | **Publish the name; withhold the kind.** ⚠️ `PeriodKind.Borte` means *the household is not at home*, with dates (`PERIODS.md`, the kinds table). That is the single most valuable fact on this list to anyone who should not have it, and it is the one item where the LAN-is-the-boundary argument is weakest — because the thing being published is precisely "nobody is inside the boundary". |
| 4 | `CalendarDay.Today` | titles, times, locations **and owners** (`Calendar/Occurrence.cs:31`–`41`) | **Do not publish anonymously.** "Emily, svømming, 17:00, Bryne" is a child's whereabouts on a repeating schedule, on an unauthenticated route. This is a bigger disclosure than the progress row the corpus already refuses. |
| 5 | `Profile.Everyone` | per-member level, XP, earnings | **Do not publish** — and the domain argument (section 9) reaches it before the security one does. |

The precedent worth reading before ruling on any of these is `Calendar/Ics/IcsEndpoints.cs`. It faced
the identical question, answered it with a shared secret in the query string, **off by default**, and
wrote down why: *"With no secret configured the feeds answer 404 rather than serving the household's
calendar to the network. Off by default is the only safe default for a surface authentication cannot
reach"* (`IcsEndpoints.cs:39`–`43`; the mapping rationale is at `Program.cs:260`–`266`). Items 1 and 2
above are so thin that a secret would be ceremony. Item 4 is exactly the shape that secret exists for.

### 6.3 On the standing-kiosk-session alternative

The backlog record offers it as the other branch. My view: **the choice of mechanism should follow
the choice of content, not the reverse.**

If the resting screen shows items 1–3, anonymous queries are right and cheap — three thin,
household-scoped reads. A standing session would be a fifth role, a permanently authenticated device,
and a direct contradiction of the thing `useIdleSignOut` exists to guarantee (`IdentityContext.tsx:139`–
`146`): that a tablet nobody is using is *nobody*.

If the resting screen is ever to show item 4, the session is the only defensible mechanism and the
anonymous route must never be built. Deciding the content first means the owner never has to weigh
two mechanisms in the abstract.

### 6.4 Which makes the line, today

**`I kveld: fiskegrateng`** — today's planned dinner, or nothing.

It is the most-asked question in the house, and this codebase says so in its own words:
*"'What's for dinner' is the most-asked question in the house and has to be answerable by whoever is
standing at the tablet"* (`Kitchen/Tonight/Tonight.cs:50`–`53`). It changes once a day, at midnight,
which is as calm as a changing thing gets. It is about nobody. And when a period is running, the
period's *name* replaces it — `Sommerferie` is more useful in July than any dinner.

**When there is no plan, the line is absent, not apologetic.** No "no dinner planned yet", no empty
state, no prompt. An empty slot on an ambient screen is silence; a sentence in an empty slot is the
app asking the household for something, on a surface with no dismiss button. That distinction is the
whole of `NEURODIVERGENCE.md` §6.6's argument about uninvited demands, applied to a layout.

---

## 7. How it wakes

**One affordance for people. One for the device. They must not look alike.**

- **Tapping a face signs that member in**, or advances to the keypad on the same screen. Unchanged,
  and it must stay the only thing on the screen that reads as tappable. `UX.md` §4.1 rule 1 and
  §3.1, and `NEURODIVERGENCE.md:1235`–`1249` calls the avatar-tap *"some of the best autistic-friendly
  interaction design in the app"*. Nothing here touches it.
- **Nothing else is a target.** Not the dinner line, not the date, not the clock. The moment a
  non-face region opens a screen, the faces stop being *the* affordance, and a seven-year-old learns
  that taps on this screen do unpredictable things. There is no swipe, no "tap the meal to open
  meals", no edge gesture to a household screen.
- **Long-press anywhere → off. Any touch → back.** This is the one addition, and it is not
  information — it is a light switch, and a room is allowed to have one. `NEURODIVERGENCE.md:805` and
  `:1229`–`1233` both ask for it by name.
- **The gear.** `DeviceSettingsButton`, bottom-right, 44 px, quiet. Set up once per device and then
  never touched, which is precisely the argument `MemberPicker.tsx:211`–`219` already makes for these
  living on the picker rather than on a child's board. The placement is right; the prominence is not.

Two mechanical notes:

- **The screen has to still be on in the morning.** `data-ambient` is a CSS attribute and cannot hold
  a backlight (`IDEA-PLATFORM-…:44`–`66`). Screen Wake Lock is `[SecureContext]`, so it does not work
  over a plain `http://` LAN address, and the lock is released whenever the document is hidden and
  must be re-acquired on visibility change. The belt-and-braces answer is an OS setting on the device
  — "never sleep while charging" — and it is a deployment instruction, not code.
- **Render once a minute, not once a second.** Schedule the next tick to the minute boundary rather
  than on an interval: 1,440 renders a day instead of 86,400, and the date re-derives on the tick that
  crosses midnight. The device clock is the source, and this is the one place in the app where that is
  correct — the four warnings in section 4.3 are about a drifted clock *silently deciding* something;
  a clock that is displayed is self-correcting, because the household notices a wrong one within a day.
- **Pin the hour cycle rather than deriving it from the language toggle.** `Intl.DateTimeFormat` with
  `hourCycle: 'h23'`, so switching the app to English does not turn the kitchen clock into "9:47 PM".
  The device is in a Norwegian kitchen regardless of which language is showing. The *date* line does
  follow the locale.

---

## 8. Should it ever be information-free? Yes — and here I contradict the corpus

`UX.md:652`–`654` states it as an absolute:

> The screen is **never blanked**. The board's whole value is being readable from across the room at a
> glance; going black would make it a switched-off appliance. `asleep` dims — it does not sleep.

**I think this is right about the board and wrong as a rule about the resting screen, and the two have
been conflated.** Naming the file, as required: `Planning/design/UX.md` §4.2.

Two separate positions:

**8.1 — Automatically, at night: information-free about the household, but not blank.**
Section 5.2. The clock stays. A kitchen screen showing a dim clock at 03:00 is not "an appliance
somebody switched off" — it is a clock, which is the most useful thing that rectangle can be at that
hour. §4.2's objection survives intact; it just does not reach this state, because the state is not
blank. What goes is the household's day, and it goes because at 03:00 there is nobody to act on it
and it is only light.

**8.2 — Deliberately, by a person: fully blank.**
Section 5.3. `NEURODIVERGENCE.md:805` puts the case better than I can — *"a lit rectangle in a shared
room that no household member can turn off is a continuous cost with no exit"* — and the corpus's own
counter is answered by the trigger: a screen a person switched off *is* a switched-off appliance, and
that is fine, because a person switched it off. §4.2's argument is about the screen going dark **by
itself**, and it is completely correct about that.

The distinction that reconciles them, and that I would put into `UX.md` §4.2:

> The screen never blanks **on a timer**. It blanks when a person says so, and comes back on the next
> touch.

`IDEA-PEOPLE-…:121` reaches the same place from the other side: *"If the blank becomes a timeout"* is
listed as the thing that would make the idea bad.

---

## 9. What it must never become

*Written in the register of `domain.md`'s deliberate absences: each one names the harm, and each one
anticipates the version a future agent will propose in good faith.*

**9.1 — No number attached to a person. None.**
Not a level, not an XP bar, not a coin total, not a streak flame, not a count of anything. This is
`domain.md`'s *"nothing ranks one member against another"*, and the ambient board is the one surface
where breaking it cannot be dismissed, closed or walked away from. `Profile.Everyone` sorts by role
then name *deliberately* (`Profile.cs:78`; `domain.md`, deliberate absences) — four rows of numbers
side by side reintroduces at the presentation layer exactly the comparison that sort order exists to
refuse.

**9.2 — And "2 left" is a number attached to a person.**
`UX.md` §4.1 rule 2 stops one step short, and `NEURODIVERGENCE.md:1198`–`1205` is right that *"«2
left» next to «all done ✓» is the same device with the details removed"*. The good-faith version of
this proposal is *"it's only a count, and it's neutral in tone"*. Tone is not the mechanism. Four
counts side by side is the comparison.

**9.3 — No "next up for Emily".**
This is the proposal I would bet on arriving first, because `Routines/Today.ForMember` exists,
`StepRevelation` is genuinely lovely, and *"just show whoever's routine is active"* sounds like
service rather than surveillance. It publishes one member's next unmet demand to the room, on a
screen with no dismiss. It is §4.5's argument with a friendlier noun.

**9.4 — No presence board.**
"Who is home" — a per-member version of `Household/Periods`, or a tap-in/tap-out row. It records when
a teenager came in, and the first time that record is used in an argument, the device is over.
`HOUSEHOLD.md:260`–`266` already makes this case about housework and it transfers exactly: *"A
measurement … between cohabiting adults gets used in an argument. Not maybe, not eventually — it is
what such numbers are for."* `PERIODS.md`'s `Borte` is about the household on purpose; the per-member
version is a different feature wearing its name.

**9.5 — No count of unread anything.**
`HouseShell.tsx:90`–`102` already argues that a count must never be drawn in a status tone, because
*"a number that has been sitting there for three weeks is an open loop, and colouring it as a failure
makes the reader the mechanism that applies pressure to somebody else."* On the ambient screen the
problem is worse in kind, not degree: an inbox badge is dismissible by opening the inbox. A number on
a wall is not dismissible by anyone.

**9.6 — No photo slideshow.**
The most-requested kitchen-display feature in the world, and the harm here is narrow and specific: it
is peripheral motion on a permanently lit display in the room the household lives in
(`NEURODIVERGENCE.md:804`, and WCAG 2.2 SC 2.2.2), and it turns the screen into something you look
*at*, which competes for the one glanceable slot the room has. A photo frame costs three hundred
kroner and does it better.

**9.7 — No weather, without a network decision first.**
The genuinely tempting one, because it is useful, it is about nobody, and it breaks no domain rule.
But it puts an outbound internet dependency on a box whose entire security model is that the LAN is
the boundary (`domain.md`, Roles), and it puts a live external call on the one screen that must still
be legible when the line is down. This is a decision about the deployment's network posture, not a
widget, and it should be taken as one.

**9.8 — No generated prose.**
No "God morgen, familie!", no "Travel dag i dag", no summary sentence. `NEURODIVERGENCE.md` §6.11:
*"a script written by software about a specific family's life will be subtly wrong."* Every word on
this screen is either a number the clock produced or a noun a person typed.

**9.9 — No countdown to anything.**
§6.12. *"Count up, started by a person, no end state."* A countdown on a wall is a deadline nobody
consented to.

**9.10 — No animation but the drift and one cross-fade.**
No blinking colon, no ticking seconds, no rotating panel at 45 seconds. `UX.md` §4.1 rule 5's panel
was justified as much for burn-in as for information — but `.home-kiosk-drift` already covers burn-in
for that region (`NEURODIVERGENCE.md:804`), so what remains is 96 movements an hour in a room people
live in. If the line ever does rotate between two facts, five minutes and a cross-fade.

**9.11 — And it must never become a second navigation.**
"Tap the dinner to open meals" is one tap away from the faces no longer being the affordance. The
resting screen has one door and the door is a face.

---

## 10. The smallest honest first step

Ranked by ratio of effect to risk. None of these needs the security ruling.

1. **Pass `drift` on the resting screen.** `MemberPicker.tsx:129`. One word. The burn-in defence is
   currently on the wrong screen (§1.1).
2. **Replace the three ghost buttons with `DeviceSettingsButton`.** `MemberPicker.tsx:204`. The
   correction already made in `HouseShell.tsx:203`–`207`, applied to the screen it was written about.
3. **Add the clock and the date.** No query, no role, no ruling — a device clock rendered at
   `--text-home-hero` and `--text-home-title-l`, and the token that was minted for it finally has its
   consumer (§1.5). This alone changes what the tablet *is* more than anything else on the list.
4. **Drop the hint line** (invisible at two metres, §3.2) and make the `h1` visually hidden.
5. Then, and only then, the ruling in §6.2 and the one line it unlocks.

Step 3 is the one that matters. A wall tablet showing a large clock, the date and four faces is
already furniture; a wall tablet showing "Hvem er det?" is a login prompt with good typography.

---

## 11. What I did not do, and what would change my mind

**Not verified by execution.** No gate was run — not `dotnet build`, not `dotnet test`, not `yarn
compile | lint | test | build`, not `scripts/smoke.sh`, not `browser-check.mjs`. Nothing here has been
seen on a screen.

**Numbers I derived rather than cited**, all in §3.2: the panel geometry (10.1", 16:10, 217 mm wide),
the 1280 × 800 CSS viewport, Lexend's 0.72 em cap height, and the arcminute thresholds. A different
panel changes the table but not its shape — the ordering of the tokens against the two-metre threshold
is robust to a fairly wide range of assumptions, and that ordering is what the design rests on.

**Contrast at night is unmeasured.** §5.2: `--home-text-tertiary` on `--home-canvas` in the dark
palette carries no documented ratio in `tokens.css` (only the light pair does, at `:376`). Measure
before shipping.

**Files I did not read**: `UX.md` §§1–2 and 6–7; `NEURODIVERGENCE.md` §§1–2 and 5 beyond the sections
cited; `CALENDAR.md`, `KITCHEN.md`, `NOTIFICATIONS.md`, `ROUTINES.md`, `NAMING.md` in full; the D1–D16
decision records other than through quotations elsewhere; `Components/DeviceSettings.tsx`; the
`Kitchen/Calendar` read-model shape in detail — I confirmed its query and its gate
(`Calendar.cs:89`) but not the exact field that carries today's dish name; and the whole of
`Planning/backlog/` apart from the four records named here.

**What would change the recommendation**: if the household, having used a clock-and-faces resting
screen for a month, says it wants the progress back. `IDEA-PEOPLE-…:124`–`127` names this as the honest
counter-case and gives the right sequencing — *"ship it without, add back only what is asked for"* —
and that ordering is reversible in a way that the opposite ordering is not.
