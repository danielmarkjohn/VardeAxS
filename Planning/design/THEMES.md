# Looks — a member picks the colours her app is drawn in

*"BTW the kids 'view' of the application and pages should be customizable and maybe have themes. My
daughter loves pink, princesses and all things girly (and so does my wife to be honest)."* — the
owner, 2026-08-11.

The parenthetical is the whole brief. This is not a kids' mode: it is a person's taste, and two
members of this household share it. Everything below is designed for **any member**, per
[D7](../Decisions/DECIDED-D7-the-whole-household-not-a-kids-chore-app.md).

## Why this is not a value of `Palette`

`Palette` is a **chroma** axis. Its job is to turn stimulus *down* —
[`Preferences.cs`](../../Source/Varde/Household/Members/Preferences/Preferences.cs) calls
`LowStimulus` *"the same layout and the same tokens at reduced chroma"*, and the locale says it in a
child's words: «Samme skjerm med fargen skrudd ned.» A pink is decoration and points the other way.

Fusing them would mean a member cannot have **calm** and **pink** at the same time, so a child who
needs low stimulus would be offered a choice between her sensory need and her taste. That is the
shape [D19](../Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md) refused for sound —
*"two answers, because these are two machines and a single 'Sound' switch would fuse them"* — and it
is refused here for the same reason.

So there is a new, orthogonal dimension. `Look` says **which** colours; `Palette` says **how much**
of them. They compose, and the composition is measured rather than hoped for — see below.

⚠️ **The name is `Look`, not `Theme`, and the collision is real rather than stylistic.**
`DesignSystem/useTheme.ts` already exports `export type Theme = 'light' | 'dark'` and already writes
`data-theme`. A second `Theme` would be two types with one name in one frontend. It would also break
the flat `SensoryChoice` union in `memberPresentationState.ts`, whose doc comment records that its
seven member names *"are globally distinct, and that is a constraint rather than a coincidence"* —
`'standard'` is already spoken for by `Palette`.

## The model

| | |
| --- | --- |
| **Module** | `Household` |
| **Feature** | `Members/Preferences` |
| **Slices** | **No new slice.** `Household/Members/Preferences/Set` (State Change) gains one field; the `MemberPreferences` read model (State View) gains one column |
| **New enum** | `Look` — `None = 0` · `Blueberry = 1` · `Rose = 2` · `Fjord = 3` · `Sand = 4` |
| **Device half** | `DesignSystem/useTheme.ts` and `Components/DeviceSettings.tsx`. No backend at all |

### The fact, and whose stream it lands on

There is no new fact. `MemberPresentationSet` gains a `Look` and lands where it already lands — the
member's own stream. `Set.cs`'s remarks already say why one command carries the whole record:
*"thirteen commands would be thirteen round trips and twelve ways to end up half-applied, and a delta
event would make the current value a fold rather than a read."* A look is one more presentation
field on a record that is entirely presentation.

### Which read models change

One: `MemberPreferences`, and `Presentation.Default` beside it, which gains `Look.Blueberry`.
Nothing else in the tree reads it.

⚠️ **The migration hazard is sharp and it fails on the save, not the read.** `Set` replaces every
dimension at once, and the panel sends the record back untouched. A `MemberPresentationSet` already
in the store has no `look` key, so the read model materializes `Look.None` — and if `SetValidator`
gains the `NotEqual(Look.None)` rule the other six enums carry, **every member who has ever saved a
preference becomes unable to save any preference**, with a refusal about a field she never touched.
The build is green, the specs are green, and it bites the first person who moves a switch.

The fix is the one `MemberStanding` already uses for absent projected properties: **normalise on the
way out**, through an explicit `init`/`get` accessor that answers `Look.Blueberry` when the stored
value is `None`. Then the panel never sees `None`, and the validator rule is safe to add. ⚠️ **This
must be settled by seeding an old-shaped event and reading it back, not by reasoning about the
deserializer** — what a missing non-nullable enum does on materialization is exactly the sort of
thing this repository has been wrong about before. There is no production data yet, so the
development answer if it misbehaves is `./scripts/dev.sh reset`.

## How `Look` and `Palette` compose — measured, not assumed

All figures below were measured in headless Chrome against the real
[`tokens.css`](../../Source/Varde/DesignSystem/tokens.css) on 2026-08-11.

`Look` redefines the **raw** `--home-*` tokens. `Palette` already writes `--home-*-lowered` values
derived *from* the raw tokens, and section 2's `@theme inline` aliases read
`var(--home-x-lowered, var(--home-x))`. So the quiet palette derives from whatever the look left
behind, with no new mechanism, no ordering rule and nothing to remember.

Measured, with a candidate rose accent under `lowStimulus`: the alias resolves to
`oklch(0.502 0.078 0.63)` — the **rose** hue at reduced chroma, against `oklch(0.545 0.085 281.6)`
for the unthemed default. The look is honoured and quieted at once.

### The specificity story, written out

| Selector | Specificity | Beats |
| --- | --- | --- |
| `:root` | (0,1,0) | the initial value |
| `[data-theme='dark']` | (0,1,0) | `:root`, on document order alone — it is later in the file |
| `html[data-look='X'][data-theme='light']` | (0,2,1) | both of the above |
| `html[data-look='X'][data-theme='dark']` | (0,2,1) | both of the above; disjoint from the line above |
| `html[data-palette='lowStimulus']` | (0,1,1) | nothing — it writes different property names |

⚠️ **Every look selector must name `data-theme`, and a look block that does not is catastrophic
rather than untidy.** `html[data-look='rose']` alone is (0,1,1), which **beats** `[data-theme='dark']`
at (0,1,0) — so a look authored light-only paints its light canvas underneath dark's light text.
Measured: `--home-text-primary` on `--home-canvas` came out at **1.03:1**, against 16.85:1 for the
same pair with no look. Naming both attributes makes a missing dark block fail *safe*: the selector
simply does not match, and the base dark palette answers. `applyTheme` always writes `data-theme`,
so there is no third state for the pair to fall through.

**This is the structural half of the design.** The rule is not "remember to write a dark block"; it
is "a look selector that omits `data-theme` matches nothing you wanted", which the next author
discovers immediately rather than at 22:30 on a kitchen wall.

### What a look may redefine

A closed list of **fourteen** tokens, and nothing else:

| Group | Tokens |
| --- | --- |
| Accent ramp | `--home-primary-50` … `--home-primary-900` (10) |
| Accent ink | `--home-primary-on` |
| Paper | `--home-canvas`, `--home-surface`, `--home-subtle` |

Nothing in an `html[data-look=…]` block may set a property that is not on that list. What is
deliberately **out**:

- **The four status tones and the eight member identity hues.** [`UX.md`](UX.md) §5.4: the member
  hues are Okabe–Ito derived so they stay distinguishable under three kinds of colour blindness, and
  *"remove all colour and the board still parses"* is the test the status tones exist to pass. A look
  that repaints them trades a child's taste against another member's ability to read the board.
- **The XP gradient.** `tokens.css` says the gold *"is the ONLY place in the app that uses one. That
  exclusivity is what makes the bar instantly findable on a busy board."*
- **Text, borders, shadows and `--home-muted`.** These are where the contrast floor lives. Holding
  the ink fixed means every look is measured against the same text, which is what keeps the pair
  matrix finite.
- **Anything that is not a colour.** No radius, no spacing, no type scale, no motion. The moment a
  look can move a box, `Palette`'s promise — «Samme skjerm» — stops being true for the member who
  changed her look, and the predictability guarantee in
  [`NEURODIVERGENCE.md`](NEURODIVERGENCE.md) §3.5 goes with it.

### One prerequisite refactor, and it is small

`--home-border-focus` and `--home-level-fill` are **literal duplicates of the accent ramp** —
`#6353E6` in light for both, `#A497F6` and `#8271EF` in dark. A look that changes the ramp and not
these leaves the app half-repainted: rose buttons with a blueberry focus ring.

Point them at the ramp (`var(--home-primary-500)`, and `var(--home-primary-600)` for focus in dark)
before the first look lands. `--home-ring-focus` already `color-mix`es from `--home-primary-500` and
follows for free. This turns "keep three tokens in step" into "there is one token", which is the
difference between a rule and a structure.

## The contrast contract

**Contrast is not negotiable, and this project has already paid for authoring by eye.**
`../NEXT-WAVE.md` records four failing pairs found in one pass, the worst at
**3.86**, and the correction that 16 px counts as large text only at 18.66 px *when bold*. A pink
authored by eye will fail WCAG on a seven-year-old's screen.

### The guarantee is a script, not a promise

`scripts/measure-contrast.mjs` — headless Chrome over the DevTools protocol, the same shape as
[`measure-iconbutton.mjs`](../../scripts/measure-iconbutton.mjs) and with no new dependency. It
needs **no running stack, no Docker, no Mongo and no signed-in member**: it loads `tokens.css` into a
blank page, sets `data-theme` / `data-look` / `data-palette` on `<html>`, paints each token onto an
element, reads the pixel back through a canvas — which is what forces `oklch()` and `color-mix()` to
resolve to sRGB — and computes the ratio. It exits non-zero on any pair under its floor.

| Configuration axis | Values |
| --- | --- |
| Look | every declared value of `Look` |
| Theme | `light` · `dark` |
| Palette | absent · `lowStimulus` |

| Pair class | Floor |
| --- | --- |
| `text-primary` / `text-secondary` / `text-tertiary` against canvas, surface, subtle, muted, the 8 member `soft` tints and the 4 status `soft` tints | 4.5:1 |
| `primary-on` on `primary-500` and `primary-600` | 4.5:1 |
| `xp-edge` against track, canvas and surface | 3:1 |
| `border-focus`, `border-default`, `border-strong` against canvas and surface | 3:1 |

⚠️ **No pair is treated as large text.** The 18.66 px-when-bold correction is what makes that the
only safe default; a gate that grants a 3:1 exemption by guessing a type size will grant it wrongly.

### The instrument is proven before its numbers count

A gate that cannot reproduce a number already known is decoration. The harness was run against the
figures `tokens.css` writes into its own comments:

| Pair | tokens.css says | Measured |
| --- | --- | --- |
| `text-tertiary` on `surface`, light | 5.53 | **5.53** |
| `text-tertiary` on `canvas`, light | 5.08 (line 399) / 5.11 (line 422) | **5.08** |
| `text-tertiary` on `subtle`, light | 4.78 | **4.78** |
| `text-tertiary` on `member-plum-soft`, light | 4.61 | **4.59** |
| `xp-edge` on `xp-track`, light | 6.05 | **6.05** |
| `xp-edge` on `surface`, light | 7.48 | **7.48** |
| `xp-edge` on `xp-track`, dark | 3.08 | **3.08** |
| `xp-edge` on `canvas`, dark | 4.15 | **4.15** |

Six exact. Two worth recording rather than rounding away: **`tokens.css` states two different figures
for the same pair thirty lines apart**, 5.08 and 5.11, and the measurement says 5.08 — so the second
mention is the stale one. And the stated worst case of 4.61 measures **4.59**; both clear 4.5, but
the written number is 0.02 optimistic and the *worst* case is the one nobody has margin on.

### What a look costs in contrast, measured

A candidate rose (`--home-primary-500: #C22463` light, `#E05A8C` dark; canvas `#FDF6F8`, subtle
`#F9E9EF`):

| Pair | Default | Rose |
| --- | --- | --- |
| `primary-on` on `primary-500`, light | 5.37 | **5.64** |
| `primary-on` on `primary-500`, dark | 4.77 | **5.27** |
| `text-tertiary` on `canvas`, light | 5.08 | **5.19** |
| `text-tertiary` on `subtle`, light | 4.78 | **4.72** |
| `primary-on` on `primary-500`, rose + `lowStimulus`, light | — | **5.27** |

A hand-picked pink clears AA everywhere here. The one that moved the wrong way is the **tinted**
surface, which is exactly where the risk lives and exactly why the gate exists.

### The other separation the gate has to check

`tokens.css` says blueberry was chosen *"because it sits far from every member hue and from all four
status tones, so 'the app is talking' never reads as 'this is Emma's'."* A look moves the accent and
can undo that. Measured hue distances in OKLCH:

| | Nearest saturated member hue | Distance |
| --- | --- | --- |
| Blueberry (default), light | `plum` | **23.4°** |
| Blueberry (default), dark | `plum` | **18.6°** |
| Candidate rose, light | `berry` | **17.0°** |

So the accent already sits between 18° and 24° from its nearest neighbour, and a rose at H≈3° sits at
17° — tighter than the default, inside the range the dark theme already ships. It is the pair to
watch, and it is the concrete reason a look cannot be *any* pink. (`locked` sits only 10.9° from the
default accent and confuses nobody, because its chroma is low — separation is a function of hue *and*
chroma, so the gate must check both.)

⚠️ **And this is the measured argument for a small set.** The app already spends thirteen hues on
member identity and status. There is room for roughly three more accents at safe separation, not for
ten and not for a colour wheel.

## The looks themselves

Four, including the one that already exists. Named in both languages per
[D5](../Decisions/DECIDED-D5-localization-from-day-one.md); the strings belong in
`Locales/{en,no}/household.ts` and are not written here.

| `Look` | English | Norwegian | Roughly |
| --- | --- | --- | --- |
| `Blueberry` | Blueberry | Blåbær | The app as it is today. H ≈ 282 |
| `Rose` | Rose | Rose | H ≈ 3 — the pink |
| `Fjord` | Fjord | Fjord | H ≈ 200 — the widest genuinely free gap in the hue map |
| `Sand` | Sand | Sand | A warm near-neutral. Needs no hue room, because its chroma is low |

Hue values are **proposals for the gate to settle**, not measured-safe values.

### Why not «Prinsesse»

The owner said pink, princesses, girly. That is the taste to serve. The question is how to serve it
without the app being the thing that tells a seven-year-old what girls like.

**A look is named for a thing in the world that is that colour — never for a person, an age or a
taste.** That is not a new rule: `memberColors.ts` already names its eight hues `sky`, `grass`,
`sun`, `flame`, `ocean`, `berry`, `plum`, `honey`. Concrete nouns, both languages, no audience named.

A colour name ages with her and a stereotype does not. «Prinsesse» is a label a nine-year-old outgrows
publicly, on a screen in the kitchen, in front of her family — and the moment she stops picking it,
the app has recorded a small statement about growing out of something. «Rose» is a rose at seven and
at fourteen. The same rule is why the set is four and not two: with two, the second one is *marked*,
and a household of four ends up with "the normal look and the girl look".

⚠️ **This is a recommendation, not a ruling — it is his daughter and his call.** What it costs to
name it «Prinsesse» is written above; if he wants it, the model does not care.

### The princesses are the avatars, not the look

A colour ramp does not give anybody princesses. `public/avatars/` holds **twelve** SVGs today —
including `unicorn.svg` and `dragon.svg`, so the register is half-served already. Adding two or three
(a crown, a fairy, a horse) is an asset drop plus a locale key, touches no model and no CSS, and is
the most literal answer to what was actually asked for.

[`NEURODIVERGENCE.md`](NEURODIVERGENCE.md) §3.10 licenses exactly this, in the project's own words:
*"The avatar is a horse because she likes horses"* sits in the **legitimate** column, the interest as
medium.

## Deliberately not modelled

Each will be proposed in good faith. Marked **structural** where the model has no place to put it,
and **remembered** where only this document and a reviewer stand in the way.

- ⛔ **No unlockable look. Not at level 5, not ever.** *(structural, weakly)*
  `UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)` needs an `unlocksAt`, and a `Look` is an
  enum value on `MemberPreferences` with nowhere to hold one. There is no `LookOffering` and there
  must not be one.

  The reasoning matters more than the mechanism, because the mechanism is one new record away from
  existing. A locked look a child can see and cannot have is a **visible ranking**, which
  [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) refuses; and
  [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)'s ladder gates *work*
  — a look is not work, so putting it on the ladder is not an extension of D1 but a new mechanic
  wearing its clothes. [`NEURODIVERGENCE.md`](NEURODIVERGENCE.md) §3.10 names the harm precisely:
  the interest as **lever** rather than **medium**, where *"on the day you are least able to perform,
  the thing that would have helped you is withdrawn."* Her colours are a regulation resource on a bad
  day. They must not be contingent on a good one.

  ⚠️ **What it must never be allowed to become**: a look you earn, a look that expires, a look tied
  to a streak, a "seasonal" look that arrives and leaves, or a look another member can see you do not
  have. The cheapest hard guard is a spec asserting that `Look` is referenced nowhere in
  `Progression/` or `Rewards/` — proven, as always, against a planted positive first.

- ⛔ **No free colour picker.** *(structural — the gate can only measure a finite set)*
  An arbitrary colour cannot carry a contrast guarantee, and
  [`NEURODIVERGENCE.md`](NEURODIVERGENCE.md) §3.7 already rules on the ergonomics: *"an open field is
  more expensive than three options."* The hue-map measurement above says the same thing from the
  other direction.

- ⛔ **No layout, type, radius, spacing or motion in a look.** *(structural — the CSS contract is a
  fourteen-token list)* See above.

- ⛔ **No look on the status tones or the member identity hues.** *(remembered — a reviewer and the
  gate's pair matrix)* Colour-blind safety and the redundancy rule.

- ⛔ **No sparkle, particles, background video or decorative animation.** *(remembered)*
  [`NEURODIVERGENCE.md`](NEURODIVERGENCE.md) §3.6 puts autoplay at **never**, and
  [D19](../Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md) is the register.

- ⛔ **No per-member look on anybody else's screen.** *(structural)* `data-look` is written from the
  signed-in member's own record, exactly as `data-palette` is. `HelpingBoardView` already draws one
  member's presentation around another member's board, and that stays true: helping does not repaint.

- ⛔ **No household-scoped look, and no record of who chose the device's.** *(structural)* The device
  look is `localStorage`, like `data-theme` and `data-surface`. No event, no stream, nothing to
  audit, nothing to be held to.

## What the wall wears when nobody is signed in

`../NEXT-WAVE.md` §2b: the kiosk idle sign-out is 90 seconds, so the surface
actually on the kitchen wall for about sixteen hours a day is the **member picker**, signed out.
`MemberPresentationProvider` mounts inside `SignedIn`, so no per-member setting can reach it.

**Recommendation: the device gets a look, in the panel that already sets light/dark and size.**
`Components/DeviceSettings.tsx` draws Language, Theme and Size, and `MemberPicker.tsx` already opens
it through `DeviceSettingsButton` — deliberately, *"even while the household is still empty"*. A
fourth control there costs one `localStorage` key (`home-look`), one applier in `useTheme.ts`, and no
backend at all.

⚠️ **This is not the shared-speaker problem D19 refused.** A speaker has no audience control and its
output reaches a sibling in the next room. A look is visible, instantly reversible, addressed to
whoever is standing in front of it, and carries no comparison. Light/dark and surface size already
work exactly this way, set by whoever last touched the gear.

| Option | Verdict |
| --- | --- |
| **A device look in the gear, `localStorage`** | ✅ **Recommended.** Cheapest, consistent with the two device axes that already exist, reachable from the signed-out picker |
| The wall stays Blåbær; a look is member-only | Defensible, and it is what happens if nothing is built. But the screen the household looks at most would then be the one screen nobody can make theirs |
| A household look on the well-known `"household"` stream | The honest shape *if* the owner wants the wall's look to be a household decision a parent declares — the `QuietHours` / `Household/Periods` pattern. It buys authority nothing else here needs, and costs a command, a reducer and a screen. **Not recommended for a first version** |

⚠️ **One writer, and one resolver.** `useTheme.ts` opens with the warning that *"a second place that
writes attributes onto `<html>` is how two of them come to disagree."* So `applyLook(look?: Look)`
resolves `look ?? storedDeviceLook()` **inside the function**, and both callers — the boot sequence
and `MemberPresentationProvider` — go through it. **And something must call `applyLook(undefined)` on
sign-out**, or the wall wears whoever used it last for the next sixteen hours, invisibly. That is the
one wiring detail here with a real failure mode and no gate that can see it.

## Reachability

*A decision is not landed until a person can reach it.* Reachability is **per role and per shape**,
never per command.

### The member's own look — shape 1 of `SetValidator`

| | |
| --- | --- |
| **Screen** | `/progress` — the member's own progress page, where `MemberPreferencesCard` already draws her switches |
| **Control** | A **look picker**: a row of tappable swatches, each painted in that look's own accent with its name under it, `tap-child` sized. `AvatarPicker` is the worked example of the shape |
| **Who** | Any member — Child, Parent or Administrator. `Set` is already `[Roles(Child, Parent, Administrator)]` |

**A swatch, not a segmented control.** The three sensory rows use `SegmentedControl` with at most
three word-labelled options; four options at `child` size is a layout risk at 390 px, and more to the
point a look is chosen by **looking at it**. A seven-year-old should be able to pick her colours
without reading four nouns.

**Its own card, above the sensory card.** `MemberPreferencesView` already splits the panel in two —
*"what do I want to be part of"* and *"how much can I take today"*. A look is a third question,
*what do I want it to look like*, and it is the only cheerful one in the panel. Folding it into the
sensory card would also put two rows about colour under one heading, when `palette` is already
labelled 'Colours' / «Farger».

### A parent setting a child's look — shape 2 of `SetValidator`

`SetValidator` admits `session.Is(memberId) || session.IsParent`, and its remarks justify the second
caller for `Celebration`: *"turning a young child's celebration down after watching her flinch at it
is a legitimate thing for a parent to do."*

**That justification does not carry to a look, and no screen should be built for it.** A look is
taste. A parent choosing her daughter's taste for her is the one shape that turns this feature into
the opposite of what it is for.

⚠️ **The validator stays wide** — it guards thirteen fields and the on-behalf shape is right for most
of them — **so the absence is remembered, not structural, and the standing reachability audit is
blind to it** by its own method: `Set` already has a `.tsx` caller, so it is recorded as closed. This
note must be repeated in `Set.cs`'s remarks or it will be found as a gap and "fixed".

### The device look

| | |
| --- | --- |
| **Screen** | The gear, on the member picker and in both shells (`MemberPicker.tsx`, `AppShell.tsx`, `HouseShell.tsx` — all three already render `DeviceSettingsButton`) |
| **Control** | A fourth control in `DeviceSettingsPanel`, after Language, Theme and Size |
| **Who** | Anybody standing at the tablet, signed in or not — the same authority light/dark already has |

## Build order

| | Step | Needs | Why here |
| --- | --- | --- | --- |
| 0 | Point `--home-border-focus` and `--home-level-fill` at the accent ramp | nothing | One token instead of three to keep in step. Independent, and worth doing whatever happens next |
| 1 | `scripts/measure-contrast.mjs`, with its positive control green | nothing — no stack | **First.** A look authored before the gate exists is a look authored by eye, and the corpus records what that costs |
| 2 | `tokens.css` section 8 — all four looks, both themes each | 1 | All four at once: shipping Blåbær + Rose alone leaves one option marked |
| 3 | Device look — `applyLook` / `useLook` in `useTheme.ts`, a control in `DeviceSettingsPanel` | 2 | **This ships the whole visible feature with no backend.** The wall can be pink the same day |
| 4 | Backend — `Look`, `Set`, `MemberPresentationSet`, the `None` → `Blueberry` accessor, `Presentation.Default`. Debug **and** Release | 2 | Release regenerates the proxy the frontend needs |
| 5 | Specs under `Set/when_setting_preferences/` and `for_MemberPreferences/` | 4 | Including one that reads back an event stored without a `look` |
| 6 | Frontend — `memberPresentationState.ts` gains `look`, the cache string gains a fourth word, the provider applies it, `LookPicker` lands on `/progress` | 4, 5 | Localize before linting |

**No existing defect blocks this**, and one that looked like it does not:

⚠️ `../NEXT-WAVE.md` records a latent defect — *"under `data-palette=lowStimulus`
the PrimeReact bridge variables do not follow the palette, because `useTheme.ts` points them at raw
tokens."* **The claim still holds**: `BRIDGE_CSS` maps `--p-*` and `--cratis-*` onto `var(--home-*)`,
the raw tokens, while `lowStimulus` only ever writes `--home-*-lowered`.

**But a look does not widen it — measured, and this is the opposite of what was assumed.** Because a
look redefines the *raw* tokens, the bridge follows it for free: with the rose look applied, the
bridged `--p-primary-color` resolved to `rgb(179, 18, 94)` in every configuration tested, light and
dark. The bridge is injected once at boot and points at variables rather than values, so it needs no
change. The residual gap is exactly what it was before — `lowStimulus`, on widget slots nothing
paints from today — and it is not a prerequisite.

---

## Corrections from building it, 2026-08-11

The design above was written before any of it existed. Five things it got wrong or left out, found by
implementing and measuring rather than by re-reading. **The document is not edited above** — a design
corrected in place stops recording which parts survived contact.

### 1. Blåbær needs its own block, and the gate could not see that it did not have one

The design implies the base tokens *are* Blåbær, so no `data-look='blueberry'` block is needed. False,
and the failure is instructive: a swatch inherits `<html>`'s look, so **the Blueberry swatch rendered
pink** while a member was on Rose. **Every contrast gate passed the whole time**, because a swatch
painted in the wrong hue is perfectly legible. Fixed with an explicit block and a drift gate.

⚠️ **A contrast gate measures legibility, not correctness.** It cannot see a colour that is wrong,
only one that is unreadable — and "the preview shows you the look you are already on" is exactly the
defect a swatch row exists to prevent.

### 2. The hue-separation argument compared the wrong pair

The design says a rose sits 17° from `berry` and treats that as the tight constraint. Measured: it is
**19.7°** — but **blueberry's own nearest neighbour is `locked` at 11.0°**. So the default look is
*more* crowded than any of the three new ones, and all three are better separated than what shipped.
The conclusion — four looks, no colour picker — is unchanged; the reasoning behind it was wrong.
Sand moved 70° → 62° to clear `sun`.

### 3. The prerequisite refactor is four duplicated values, not two

`shadow-pop`'s halo is `rgba(99, 83, 230, .14)`, which is `primary-500` exactly, in both themes.
Putting it on the ramp is what brought the focus ring inside the gate — so the miscount was not
bookkeeping: two of the four were load-bearing for whether a focus ring follows the look at all.

### 4. The stated pair matrix includes a pair `tokens.css` deliberately excludes

`text-tertiary` on `muted` is in the design's matrix and is excluded by `tokens.css`'s own audit.
Reported rather than gated, because silently gating a pair the design system has deliberately
exempted would make the gate disagree with the tokens it measures.

### 5. ⚠️ A real pre-existing defect the matrix found, which is not about looks at all

**`text-tertiary` on `member-honey-soft` in dark measures 4.28 against a 4.5 floor** — failing with
**no look applied**, on shipped code. It survived because **§3's original audit was light-only**, and
dark's translucent member tints were never checked.

**This is the fourth failing contrast pair this project has found, and the first found by a gate
rather than by a person looking.** It needs a decision — the fix is a global text token, which
touches every surface — so it is recorded here rather than taken. ⚠️ It now **prints on every run of
`scripts/measure-contrast.mjs` as a known baseline failure**, which is the honest shape: a gate that
silently excluded it would be a gate that had been taught the defect is acceptable.

### What the build did not check

- **Whether the four looks are pleasant.** Contrast and hue separation are measured; nobody with taste
  has seen Fjord or Sand, and **Emily has not seen Rose.**
- **`Palette` under a look on a running app** — gate-verified across all 20 configurations, never set
  to `lowStimulus` live.
- **Kiosk `data-surface`** — every screenshot was `phone`, so the 1024×600 shot is phone-sized type at
  wall-tablet dimensions rather than the real wall rendering.
- **The name.** «Rose» ships; «Prinsesse» remains the owner's call and is one locale string.
