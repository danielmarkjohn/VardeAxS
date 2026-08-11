# Nine of the twelve member preferences are set by nothing and read by nothing

🟠 **The shape this project keeps producing, at four times the scale of anything else in the standing
audit.** Not a broken rule — a rule built carefully, validated, specced, proxied, and wired to no
control and no consumer.

Found 2026-08-11 by the accessibility pass —
[`../agent-reports/2026-08-11-can-everyone-actually-use-it.md`](../agent-reports/2026-08-11-can-everyone-actually-use-it.md).
⚠️ Established by reading and grepping; nothing here was verified by running the app.

**Largely closed 2026-08-11 by three agents in one wave.** Ten of the twelve now have a control and a
consumer. Three rows remain without one, and each is that way for a different reason — see *Where
this stands*. The original text is kept below, corrected in place rather than rewritten, because
three of the things it got wrong are the interesting part.

## Where this stands

| Dimension | Control | Consumer |
|---|---|---|
| `ShowLevels` · `ShowStreak` · `ShowLockedWork` | ✅ `MemberPreferencesView`, first card | ✅ `Board.cs`, `Showcase`, `Claim`, `Profile` |
| `Celebration` | ✅ `MemberPreferencesView`, *Finishing something* | ✅ `ChoreCard`, `LevelBadge`, `XpBar` via `data-celebration` |
| `Motion` | ✅ `MemberPreferencesView`, *Movement* | ✅ everything, via `data-motion` and `tokens.css` §7 |
| `Palette` | ✅ `MemberPreferencesView`, *Colours* | ✅ every `--home-*` chromatic token, via `data-palette` |
| `Steps` · `BoardCap` | ✅ the board-shaping section | ✅ `Board.cs` |
| `ShowMoneyWaiting` | ✅ **2026-08-11**, `MemberPreferencesView`, fourth row | ✅ `Tally.AsSeenBy` and `ProfilePage`, and the board header follows — see below, and read the question it leaves open |
| `BoardOrder` | ❌ **and should not be built** — see below | ❌ |
| `TimeDisplay` | ❌ **and deliberately so** | ❌ **cannot be built today** — see below |
| `TickSteps` | ❌ | ❌ — probably belongs in the removed column |

⚠️ **The `BoardOrder` row above used to read `Steps · BoardCap · BoardOrder | ✅ the board-shaping
section | ✅ Board.cs`, and it was wrong on both halves.** `BoardShapingSection.tsx` says in as many
words that `BoardOrder` is deliberately absent from it, and `git grep BoardOrder -- Chores/Board/`
returns nothing at all — the only hits anywhere are the three lines in `boardShapingState.ts`
explaining why there is no control. So the table claimed a control and a consumer for a dimension
that has neither, in the very row that was meant to be the record of what shipped. It was written by
grouping three names that happened to be adjacent in the model, which is how a table of this shape
goes wrong: the row is a sentence about three things and only two of them were checked.

### `TimeDisplay` — blocked, not skipped, and not a candidate for removal

`AnchorWithClock` shows «Etter frokost · ca. 08:15». **No clock time exists for an anchor to carry,
and `Routines/Anchor.cs` forbids adding one in as many words** — *"do not add a clock-time member,
and do not add a time-of-day field beside this"*, because the moment a routine can say 08:00 it will,
and the app stops working for the person it is for. The only clock times in the model are on calendar
events, where they are the event's own fact rather than a reading of an anchor.

So honouring it needs a **household anchor-time table** — "when does `EtterFrokost` usually happen
here" — which is a slice, an event and a product decision, none of which this was sized for.

⚠️ **It should not be removed from the read model.** §3.4 of
[`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) calls the routine anchor the
strongest single empirical endorsement of an existing Varde decision in the whole document
(Landsiedel, Williams and Abbot-Smith 2017 — event-based prospective memory largely intact in autism,
time-based impaired), and `TimeDisplay` is the escape hatch that keeps it usable for the adults who
have to plan a week against a plumber. The dimension is right; the data underneath it does not exist
yet. A stored dimension with no control and a paragraph saying why is the correct state, and it is
recorded where a reader will hit it — `memberPreferencesState.ts`.

### `ShowMoneyWaiting` — built for her own screens, 2026-08-11, and the question is still a question

**Shipped.** Control and consumer in the same change, which is this record's own rule.

| | |
|---|---|
| **The screen** | `/progress` — her own progress screen, the one she reaches by tapping her face on the board |
| **The control** | the fourth row of *What I want to see*, labelled **Money waiting** — a `Toggle` beside *Levels and experience*, *Streak* and *Coming soon* |
| **Who taps it** | the **`Child`** whose money it is. `SetValidator` allows a member her own (`session.Is(memberId) || session.IsParent`), and the panel is on her screen rather than behind a parent gate |
| **What obeys it** | `Tally.AsSeenBy` zeroes `Owed` for the member reading her own profile; `figureTiles` drops the *Waiting* tile from the progress screen and lays the row out for what is left |
| **And the board** | the header draws the dashed coin only when the figure is above zero, so the server's zero removes it there too — with **no edit to `Chores/`** |

⚠️ **The board is covered by consequence rather than by a flag, and that is worth a follow-up.**
`boardChrome` exists precisely because the board once drew the streak and the ladder from the numbers
instead of the preferences — and the money coin is now the one thing on that header still decided by
its own value. It renders correctly today, because a suppressed zero and a suppressed preference look
the same and the header already suppressed zero for its own reasons. The tidy version is a
`showsMoney` on `BoardChrome`, and it was not written because `Source/Varde/Chores/` was another
agent's territory in this wave.

❓ **The question, unchanged and still the owner's: may a member's own presentation preference hide
her balance from a *parent's* household overview?**

What shipped answers only the half that needed nobody's permission — *her* screens honour *her*
choice. The rest is deliberately untouched and the code says so out loud in three places:

- `MemberProfile.Everyone` does not call `AsSeenBy`, and its `<remarks>` say why.
- `FamilyView.tsx` receives `showsMoneyWaiting` and deliberately does not read it, with the reasoning
  written at the exact line where a future branch goes. It is the only field on that card whose
  member answer is ignored — the two rows above it honour `showsLevels` and `showsStreak`.
- `and_a_parent_opened_it_instead.cs` is a spec whose entire job is to go red if somebody widens the
  rule without meaning to.

**The argument for keeping them apart**, for whoever takes the decision: `ShowsLevels` and
`ShowsStreak` govern the game, and D11 rules the game declinable — a member who leaves it leaves it
everywhere, and a parent seeing "opted out" is the correct reading. `Owed` is not the game. It is a
debt, and the person it is hidden from would be the person who has to pay it. That is a different
kind of setting, and building it would have been answering the question rather than asking it.

**Two boundaries the shipped rule deliberately does not cross**, both worth confirming rather than
inheriting:

- **`Rewards/Showcase` still shows `Spendable`**, which is the same krone figure under another name.
  The reading taken here is that this setting governs the *ambient* pending figure that follows her
  around — the board header and the progress tile — and not the number she goes looking for when she
  opens the shop to choose a treat. Turning off a reminder is not asking to be locked out of
  spending. If the owner disagrees, `Showcase.cs` is the third consumer.
- **`TotalEarned` and `TotalPaidOut` stay on the progress screen.** They are history — work done and
  money already handed over — while the dashed figure is the one still pending, and pending is what
  the setting is named for. They also do not reconstruct it: `Owed` is *earned − paid out − claimed*,
  and claims are not on that screen.

### `BoardOrder` — should not be built, and that is a stronger claim than "not yet"

`BoardOrder.Mine` is «an order the member arranged for themselves», and **nothing in the model can
hold one** — there is no arrangement event and no slice that appends one. Offering the control would
be the broken promise one layer in: she would arrange her board and watch it ignore her.
`boardShapingState.ts` carries the full reasoning at the place a future implementer will hit it.

### `TickSteps` — probably the removed column

There is no tick command and no tick event for a chore's steps, deliberately — that absence is what
keeps steps from gating completion. So there is nothing for the preference to switch on, and there
should not be. Removing it from the read model is a real change with a spec cost; recording that it
is a candidate is the cheap half.

## Two things this record itself had wrong

⚠️ **`ShowComingSoon` does not exist, and this record counted it as a twelfth dimension.** What the
table below called `ShowComingSoon` is `ShowLockedWork` **under its UI name** — the `comingSoon` row
that has been on `MemberPreferencesView` since D11, consumed by `Board.cs`. So the table listed one
field twice, once as done and once as control-less, which is why the prose says *nine* of twelve over
a table that accounts for twelve. The real figure was eight.

Proven rather than asserted: `grep -rn 'ShowComingSoon\|showComingSoon'` over every `.cs`, `.ts` and
`.tsx` under `Source/Varde` returns nothing, and the same grep for `showLockedWork` returns
twenty-five lines — so the pattern can match the shape it is looking for. That check is the only
reason this was caught rather than inherited.

⚠️ **`Steps` was listed as having a consumer and no control; it now has both**, and the note below
about that being "the mirror of the failure this record is about" was right and is now spent.

## What exists

`Source/Varde/Household/Members/Preferences/Preferences.cs` implements
[`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.12 **essentially in full**: twelve
dimensions, with validation, a generated proxy, and a spec guaranteeing that saving one never resets
the others.

| Dimension | Has a control? | Honoured by anything? |
|---|---|---|
| `ShowLevels`, `ShowStreak`, `ShowLockedWork` | ✅ `MemberPreferencesView` | ✅ `Board.cs`, and now `boardChrome` |
| ~~`ShowComingSoon`~~ | — | — *no such field; it is `ShowLockedWork` under its UI name* |
| `Steps` | ✅ **since 2026-08-11** | ✅ **`Board.cs`, since 2026-08-11** — `StepVisibility.Never` means the steps never leave the server, so "off" is an absence rather than a filter applied in the browser |
| `Celebration` · `Motion` · `Palette` | ✅ **since 2026-08-11** | ✅ **since 2026-08-11** |
| `BoardCap` | ✅ **since 2026-08-11** | ✅ **since 2026-08-11** |
| `ShowMoneyWaiting` | ✅ **since 2026-08-11** | ✅ **since 2026-08-11** — `Tally.AsSeenBy`, `figureTiles`, and the board header follows |
| `BoardOrder` | ❌ **nothing, and correctly so** — this row used to be joined to `BoardCap` and claimed both | ❌ **nothing** |
| `TimeDisplay` · `TickSteps` | ❌ **nothing** | ❌ **nothing** |

`MemberPreferencesView.tsx` switches over a `GameSetting` union of exactly four.

## Why this one is worse than the others in the audit

The three that shipped are about the *game* — levels, streak, locked work. D11 made those declinable
and that mattered. **The ones that did not ship are the sensory ones**, and they are the app's entire
answer to a bad day:

- `Motion: Reduced` — for someone who cannot take the celebration today.
- `Celebration: Quiet` / `Still` — same, one step further.
- `Palette: LowStimulus` — for a day when the colour is too much.
- `BoardCap` — for a day when six cards is four too many.

So the member who most needs to turn the app down is the one member who cannot. And the failure is
invisible from every angle an agent checks: the slice is built, the specs pass, the proxy exists, and
the read model round-trips.

⚠️ **Theme, surface and language are device-scoped** (`DesignSystem/useTheme`, `Locales/useLocale`),
which is right for a shared tablet and makes this worse rather than better: **one wall tablet with
four people currently has no per-person presentation control at all.** The per-member layer exists
in the model and reaches no pixel.

**That is the sentence this change was built to retire.** The layer is
`Household/Members/Preferences/MemberPresentationContext.tsx`: one `ForMember` call above the router,
three `<html>` attributes beside `data-theme` and `data-surface`, and `tokens.css` §7 answering all
three. Attributes rather than props, because `ChoreCard`, `LevelBadge` and `XpBar` are drawn from
slice folders that layer does not own and one forgotten call site is a setting that works everywhere
except the screen a child uses most.

## The thing to get right when building it

⚠️ **A switch for a setting nothing honours is a promise the app quietly breaks.** That is the rule
the D11 work followed when it shipped three switches rather than twelve, and it was the correct call
then. The corollary is that **each dimension must be wired to its consumer in the same change** —
control and honouring together, or neither.

⚠️ `Set` replaces the whole record, so any new control must read the other eleven back and re-send
them untouched. `MemberPreferencesView` already does this and there is a spec pinning it.

⚠️ `Motion: Reduced` must compose with the OS setting rather than fight it. `tokens.css` already has
a `prefers-reduced-motion` block that flattens every animation to 1 ms; a per-member preference is an
*additional* reason to reduce, never a way to re-enable what the OS turned off.

**How that was made structural rather than careful.** The attribute is written **only** for
`MotionPreference.Reduced` and removed for `FromSystem`, and there is no `html[data-motion='standard']`
rule anywhere in `tokens.css`. So the only thing a member preference can do to motion is add a second
reason to flatten it. Measured in a browser rather than argued: with the OS emulating
`prefers-reduced-motion: reduce` and the member set to the **full** celebration tier, the completion
pop computes `animation-duration: 0.001s` and the streak flame `0.001s`; lifting the OS flag returns
them to `0.42s` and `1.8s`. The member could restore the animation *names* and could not restore a
single millisecond of duration.

⚠️ **`Steps` gained a consumer before it gained a control**, which is the mirror of the failure this
record is about and is not obviously better. ✅ Closed in the same wave — it now has both.

⚠️ **`StepTicking` may belong in the removed column rather than the unbuilt one.** There is no tick
command and no tick event, deliberately — that absence is what keeps steps from gating completion —
so there is nothing for the preference to switch on, and there should not be. *(The field is spelled
`TickSteps` in the model; still true, still unbuilt.)*

**Done when:** every dimension in `MemberPreferences` either has a control that reaches it and a
consumer that honours it, or is removed from the read model with a note saying why. Twelve settings
where three work is worse than three settings.

**What is left, as of the close of 2026-08-11.** Ten of twelve are done. The remaining two are both
*"there is nothing to switch on"* rather than *"nobody got to it"*, and neither is a small job:

| Dimension | What it would take |
|---|---|
| `TimeDisplay` | a household anchor-time table — a slice, an event and a product decision. **Keep the dimension**; §3.4 of `NEURODIVERGENCE.md` calls the routine anchor the document's strongest endorsement of an existing Varde decision, and this is the escape hatch that keeps it usable for adults planning a week |
| `TickSteps` | nothing, and that is the point. No tick command, no tick event, deliberately. **Removing it from the read model is the honest close** — and it is a real change: `Set` replaces the whole record, so it touches the command, the event and every spec that constructs one |
| `BoardOrder` | an arrangement event and the slice that appends it. **Do not build the control first** |

**Verify by:** for each dimension, name the control and the consuming component, and change the value
in a browser to watch the surface change. ⚠️ **Not by grep** — the three that work and the nine that
do not are indistinguishable in the C#, which is the whole reason this went unnoticed.

## What was verified, and how

Done in a real Chrome against a real stack, signed in as Emily — the seeded seven-year-old — on a
port-shifted stack of this project's own, because the defaults on this machine belong to another
repository's live event store.

| Claim | Evidence |
|---|---|
| `Palette` reaches a pixel | `bg-home-done-fill` computes `rgb(47, 190, 119)` on *Usual* and `rgb(130, 174, 146)` on *Softer*; `bg-home-level-fill` `rgb(130, 113, 239)` → `rgb(132, 130, 179)`. Read as painted sRGB, not as a declaration |
| …without moving contrast | the low-stimulus value is `oklch(from <token> l calc(c * 0.4) h)` — chroma alone. Measured: `oklch(0.710834 0.0630466 156.117)` against the token's own `0.710834 … 156.117`. Same `l`, same `h`, chroma at exactly 0.4× |
| …and surfaces and text are untouched | `bg-home-surface` and `text-home-text-primary` identical in both palettes |
| `Motion` reaches a pixel | tapping *Less* takes the completion pop from `0.32s` to `0.001s` and the streak flame from `1.8s` to `0.001s` |
| `Motion` composes with the OS | see above — the full tier under an OS `reduce` still computes `0.001s` |
| `Celebration` reaches a real completion | a chore actually completed on Emily's board. **Full**: `home-pop 0.42s`, `home-check 0.32s`, the `+10 xp` float `display: block`. **Still**: pop `animation-name: none`, tick `none`, float `display: none` — and the card still turns done, still shows the tick, still books the experience |
| The settings survive a reload | after a reload the three attributes are correct **at 300 ms**, before the query can have answered, from the per-member `localStorage` cache. No flash |
| The control is reachable | `/progress` → *How this looks and moves*, three segmented rows at 64 px (phone) and 80 px (kiosk), tapped by the signed-in **child** — `SetValidator` allows a member her own |
| `ShowMoneyWaiting` reaches her progress screen | `/progress` as Emily. Before: `55 kr` under *Waiting*, switch `aria-checked=true`. Tapped *Money waiting*; the tile is gone within the same read and the switch reads `false`. Toggled back and the tile returns. The row of figures re-lays itself rather than leaving a hole |
| …and her board | header before `Hi, Emily! \| 15 day streak \| 55 kr \| 6 \| 18 xp to level 7`, after `Hi, Emily! \| 15 day streak \| 6 \| 18 xp to level 7`. **With no edit to `Chores/`** — the header draws the coin only above zero and the server now sends zero to her |
| …and reaches nobody else | `/parent/family` as **Pappa**, with Emily's switched off: her card still reads *WAITING TO BE PAID 55 kr* and the household total still `75 kr`. That is the half nobody has decided, left exactly as it was |
| `Owed` is not merely hidden | the figure is zeroed in `Tally.AsSeenBy` before it is sent, so it is not in the browser's memory on a shared kitchen tablet. `TotalEarned` `105 kr` and `TotalPaidOut` `25 kr` are untouched on the same screen — they are history, and they do not reconstruct `Owed`, which also nets off claims |

⚠️ **The run found a live defect no gate could see, and it was in the shipped D11 screen.**
`MemberPreferencesCard` called `refreshRef.current()` **with no arguments**. `PerformQuery` hands
whatever it is given straight to `queryInstance.perform(args)` and does not remember the mount-time
parameters, so the refetch left `memberId` undefined: **the POST returned 200 and no GET was issued
at all**, the result fell back to the generated `defaultValue` of `{}`, `hasResolved` went false, and
the whole panel collapsed to its *"That did not save"* empty state and never came back — after a save
the server had accepted. Every later tap was then swallowed by the `hasResolved` guard, so the
settings screen accepted **exactly one change per page load and lied about it**.

The card's own remarks said *"the refetch is what proves it landed"*. It was proving the opposite.
Nothing in the four gates can see this; it took a second tap in a browser. `Notifications/Preferences/NotificationSettingsPage.tsx:104`
has the identical shape and was **not** run — it is a different module and a different agent's
territory this wave.

⚠️ **The `ShowMoneyWaiting` run found a second one of the same family, and it is the more general
bug.** The panel refreshes the *preferences* query, which is what repaints the switch — and it knows
nothing about the other queries on the page. `MemberProfile` is a separate query, and it composes the
very figures these switches decide. So a member tapped *Money waiting* off, watched the switch move
inside a second, and the dashed coin two inches above it **held its 55 kr for the full five seconds
that were measured**, and would have held it until she navigated away and back.

This is not new with this dimension: `ShowLevels` and `ShowStreak` govern the level badge, the
experience bar and the streak tile on the same screen and had the same lag since D11. It just had
nothing pointing at it. Fixed by an `onSaved` callback on `MemberPreferencesCard` that `ProfilePage`
wires to its own profile refetch — **with the `memberId` passed again**, which is the same trap
recorded above and one line away from being repeated.

**Both of these were found by tapping a control twice.** A gate that reads "the command succeeded" is
blind to a screen that then shows the old answer, and a screen that shows the old answer is
indistinguishable, to the person holding the tablet, from a switch that does not work.

## What is not verified

- ~~Nobody has run the app to confirm the nine are inert~~ — superseded: nine of the twelve were run
  in a browser, tapped, and watched. ~~What has *not* been run is `ShowMoneyWaiting`, `TickSteps` and
  `TimeDisplay`~~ — `ShowMoneyWaiting` has now been run too, both directions, on her progress screen,
  her board and a parent's overview. `TickSteps` and `TimeDisplay` remain unrun, which is unsurprising
  as there is nothing to tap.
- **The `Rewards/Showcase` boundary was reasoned, not asked.** `Spendable` is the same krone figure
  and it is still drawn on `/rewards`. The argument — ambient reminder versus a number she opened the
  shop to look at — is written up above and is a judgement, not a measurement. It is the most likely
  thing about this change for the owner to disagree with.
- **The board header is honoured by consequence, not by a flag.** Verified in a browser that the coin
  disappears, and verified that it does so because the server sends zero and the header suppresses
  zero. It is the one figure on that header still decided by its own value rather than by a
  preference, which is the shape `boardChrome` exists to prevent. `Chores/` was held this wave.
- **`ProfilePage` was measured; `BoardPage` was not re-measured after the `onSaved` fix.** The board
  reads its profile through its own `refreshProfile` after a completion, and the coin was correct on
  every navigation observed — but nobody tapped a preference and then watched the board without a
  navigation, because the switch is not on that screen.
- ⚠️ **One reading in this run was wrong and could not be reproduced, and it is recorded rather than
  quietly dropped.** The first browser pass reported that the *switch itself* did not repaint after a
  tap, which would have been a much worse defect than the one that was real. Two follow-up runs
  showed the switch flipping inside a second — for `Streak` and for `Money waiting` alike — and the
  original reading never came back. The tile lag was real and is fixed; the switch lag was an
  artefact of the harness and was believed for about ten minutes. Re-running is what settled it, and
  it is the reason the fix is aimed at the query rather than at the component.
- ~~Whether `NEURODIVERGENCE.md` §3.12 still wants all twelve.~~ Read. It does, and D11 does not
  overlap it: §3.12's configurable table lists exactly these twelve and D11 ruled only on the three
  game switches. The one entry that does not survive contact with the code is `TimeDisplay`, and it
  fails on missing data rather than on being unwanted.
- The low-stimulus palette's contrast ratios have **not** been independently re-measured. The
  argument is that OKLCH `l` and `h` are carried through untouched and chroma alone moves relative
  luminance very little; that is a strong argument and it is not a measurement. Anything that later
  depends on a specific ratio in that palette should measure it.
- The `--p-*` / `--cratis-*` bridge in `useTheme.ts` points at the raw tokens, so **PrimeReact's own
  chrome keeps the standard palette** under `LowStimulus`. Known gap, small because the widgets Varde
  draws itself are the ones a child sees. Not measured on a screen that uses much PrimeReact chrome.
- Relative colour syntax is guarded by `@supports (color: oklch(from white l c h))`, so a browser
  without it degrades to the standard palette rather than to no fills at all. Verified present in the
  built stylesheet; **not** verified on a browser that actually lacks the feature.

**Size by:** no slices, no events, no commands. The model is already complete. This is a settings
screen and nine consumers, and the consumers are the work. *(Held up: the whole of it landed without
a new slice, a new event or a new command. The last dimension cost one read-model field, one pure
function and one row.)*

## One claim about this code that was reported and is false

A research pass reported that `memberPreferencesState.ts:123` *"tests the wrong condition for
'nothing is locked'"*. **It does not, and the report should not be acted on.**

- Line 123 is the `hasResolved` JSDoc. There is no locked-work test on it.
- The actual rule is `inEffect: preferences.showLevels` on the `comingSoon` row, and it is right:
  `UnlockLadder.IsUnlocked` short-circuits on `!levelsInPlay`, so with levels off the whole catalogue
  is open and `Board.cs`'s locked list is empty whatever `ShowLockedWork` says. Drawing the row as
  live would be a lie about what the tap does.
- **Settled by mutation rather than by reading**, which is the only way this is worth settling:
  changing the condition to `preferences.showLockedWork` turns
  `and_levels_are_off_so_nothing_is_locked.ts > should say the teaser switch would change nothing
  today` red, and only that one — 1 failed, 1117 passed. Edited back by hand.
