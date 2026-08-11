# What breaks when she is ten

Design research on the one variable Varde has never been under: time. The primary user is seven
today. This asks what the model does when she is ten, and when she is thirteen.

> ⚠️ **Established by reading and grepping. Nothing here was verified by running the app.** No
> `dotnet build`, no `dotnet test`, no `yarn` gate, no browser, no running stack. Every claim is
> either a citation to a file and line, arithmetic over cited constants, or reasoning that is labelled
> as reasoning. Where a claim rests on an absence I say which pattern I ran and which known-positive
> proved it, because [an unproven grep returning zero is this project's most expensive
> instrument](../../.ai/rules/general.md).
>
> ⚠️ **The tree moved while this ran, which is the ordinary condition here and not a caveat to wave
> at.** Reading began at `3cc46bb`; wave-two item G — the board-shaping preferences — landed at
> `1b3ff86` mid-pass, changing `Chores/Board/BoardView.tsx`, `boardState.ts` and
> `Preferences/MemberPreferencesCard.tsx`. **Every citation into those three files was re-read at
> `1b3ff86` and the line numbers below are that commit's**, not the ones I first wrote down; the
> §4 entry for G is rewritten as a note on shipped code rather than on a brief. Nothing else in the
> report's file list changed.

This is the sibling of [`2026-08-11-what-a-second-child-does-to-every-screen.md`](2026-08-11-what-a-second-child-does-to-every-screen.md),
which landed this morning. That report holds the *breadth* axis — one household, two children, one
ladder. This one holds the *depth* axis — one child, six years. Where they meet, I say so and defer
rather than re-derive.

---

## 0. The short version

**Varde does not age out. Three of its mechanisms already have.**

The deliberate absences in [`domain.md`](../../.ai/rules/domain.md) age *better* than any alternative,
and the argument for them gets stronger every year, not weaker. That is section 3 and it is the most
important part of this document, because the pressure to relax them arrives precisely when she is old
enough to "handle it".

What has already aged out is the progression system, and the finding is sharper than expected:

| | |
|---|---|
| The reward catalogue's ladder is exhausted | in **five to ten days** |
| The chore ladder's own vocabulary runs out of words | at **level 9** — under a month |
| The seeded chore ladder is exhausted | in **five to eleven weeks** |
| The experience curve reaches its ceiling | in **eleven months to two years** |

So the question in the brief has a blunt answer. **At ten the game is not breaking; it broke a year
ago and has been counting quietly ever since.** By thirteen she has been at «Toppnivå!» for four
years, under a bar that has been full since she was eight or nine.

That is not a disaster, and the honest reading is not "add mechanics" — the record that first found
the ladder problem argues its own strongest counter-case
([`IDEA-CHORES-the-ladder-is-authored-to-fifteen…`:186-191](../backlog/IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md)):
the progression system may be allowed to fade, having done its job. **The question that decision
forces is what is underneath it**, and that is section 2.4. There is an app underneath — it is
[D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md)'s household shell, nine
screens the server already opens to a Child — and **nothing in the application navigates her into
it**. Item L is building that door right now. Item L is therefore not a routing tidy-up. It decides
whether Varde still has a use at thirteen.

---

## 1. The mechanism table

Rated at three ages against what the code actually does. "Strains" means it still works and the
reason it was given no longer holds. "Breaks" means a person meets a surface that is wrong, empty or
inert.

| Mechanism | At 7 | At 10 | At 13 | Verdict |
|---|---|---|---|---|
| `Levelling` curve — `Levelling.cs:29`-`38` | level 2 on the first evening | at the ceiling for 1–2 years | at the ceiling for 4–5 years | **breaks** |
| `UnlockLadder` availability gate — `UnlockLadder.cs:50` | a reveal every week or so | nothing above her is authored | inert | **breaks** |
| Locked teasers — `Board.cs:104`, `:233`-`247` | three cards to aim at | empty list | empty list | **breaks** |
| The ladder's own words — `UnlockMeter.tsx:22`, `:39`-`46` | five words over levels 1–9, all in use | everything reads "Open from the start" | inert | **breaks** |
| Savings bar — `Showcase.cs:217`-`219` | 35 % on the LEGO set, honest | full on everything | full on everything | **breaks** |
| The "nothing is locked" rule — `memberPreferencesState.ts:123` | correct | a live switch that changes nothing | same | **breaks** (small) |
| `Chores/Describe`, Parent-only — `Describe.cs:78` | correct — she cannot read yet | strains | a parent writing instructions she cannot correct | **breaks** |
| `SetPin`, Administrator-only — `SetPin.cs:47` | correct | strains | her credential is her mother's to change | **breaks** |
| A child's route into `/house/*` — [`NEXT-WAVE.md:89`](../NEXT-WAVE.md) | costly | costly | fatal | **breaks** — being fixed by L |
| Experience on every card — `BoardView.tsx:148` → `ChoreCard.tsx:302` | correct | leaks past the opt-out | leaks past the opt-out | **strains** |
| `Preferences/Set`, a parent may set a child's — `Set.cs:88` | correct | strains | strains | **strains** |
| `TimeDisplay` default by role — `Preferences.cs:339`, reason at `:327` | correct | wrong | wrong | **strains** |
| `MaximumReward = 500` — `Define.cs:65` | far above anything real | plausible | plausibly binding | **strains** |
| Four-digit PIN, LAN as the boundary — `Pin.cs:9`-`22` | correct | correct | the threat model changes shape | **strains** |
| Kiosk as the design centre — [`UX.md:28`](../design/UX.md), `:577` | correct | strains | wrong | **strains** |
| Eight-word ceiling, ~6-year vocabulary — [`UX.md:706`-`708`](../design/UX.md) | correct | condescending | wrong | **strains** |
| 90-second kiosk sign-out — `IdentityContext.tsx:149` | correct | correct | irrelevant, harmlessly | **ages well** |
| `ShowLevels` off unlocks everything — `UnlockLadder.cs:81`-`82` | available, unused | the exit | the exit | **ages well** |
| …and it is reachable by her — `ProfilePage.tsx:221`, `App.tsx:122`-`129` | hers already | hers | hers | **ages well** |
| Nothing decreases — [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) | kind | load-bearing | the whole argument | **ages well** |
| No comparison between members — `domain.md` §absences | right | righter | rightest | **ages well** |
| Roles are authority, not age — `MemberRole.cs:7`-`9` | right | right | right | **ages well** |
| The app never moves money — [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) | right | right | right | **ages well** |
| Whole kroner — `Experience.cs:49`-`53` | right | right | right | **ages well** |
| Plikt / Oppdrag sorting test — [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) | right | right | right, under pressure | **ages well** |
| `ChoreCompleted` snapshots the day — `Complete.cs:84`-`89` | right | right | right | **ages well** |
| «Ikke i dag» costs nothing — `Board.cs:360`-`373` | right | right | right | **ages well** |
| Nothing is triggered by a birthday — see §3.3 | right | right | right | **ages well** |

---

## 2. The breaks

### 2.1 The ladder, computed

[The existing record](../backlog/IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md)
established that the curve runs to 50 and the suggested ladder is authored to 15, at one assumed
tempo — 60 experience a day, taken from `Levelling.cs`'s own docstring. Three things it does not
have, and all three matter for the age question.

**A measured tempo, not an assumed one.** The seeder replays a real history. Emily's completions in
`SeedContent.cs:314`-`336`, priced against the chores in `:281`-`290`:

| Chore | Experience | Completions | Total |
|---|---:|---:|---:|
| Pusse tenner | 5 | 17 | 85 |
| Rydde rommet | 15 | 6 | 90 |
| Dekke bordet | 10 | 4 | 40 |
| Tømme oppvaskmaskinen | 25 | 7 | 175 |
| Sortere sokker | 20 | 3 | 60 |
| Støvsuge stua | 30 | 2 | 60 |
| | | | **510** |

Spanning `daysAgo` 17 to 0, so **eighteen days at 28.3 experience a day**. Two independent
cross-checks that this arithmetic is right rather than plausible: `Levelling.LevelFor(510)` is 6, and
`SeedContent.cs:255`-`256` says *"At level 6 she can see and take everything up to «Støvsuge stua»"*;
the same completions at their rewards give 105 kr, and `SeedContent.cs:224` says *"Twenty-five kroner
of Emily's 105"*. The seed and my arithmetic agree on both axes.

The docstring's own second claim implies a third tempo: `Levelling.cs:19` promises *"around level
19–20 after twelve weeks"*, and `total(20) = 3648` over 84 days is **43.4 a day**.

**So, three tempos, and the whole ladder priced in days:**

| Level | Total experience | @ 28.3 (measured) | @ 43.4 (implied) | @ 60 (stated) | What is up there |
|---:|---:|---:|---:|---:|---|
| 2 | 48 | 2 d | 1 d | 1 d | the first evening, as designed |
| 5 | 288 | 10 d | 7 d | 5 d | **top of the seeded reward catalogue** |
| 6 | 400 | 14 d | 9 d | 7 d | where the seed puts her |
| 9 | 832 | 29 d | 19 d | 14 d | **top of the unlock vocabulary** |
| 10 | 1 008 | 36 d | 23 d | 17 d | |
| 15 | 2 128 | 75 d | 49 d | 35 d | **top of the seeded chore catalogue** |
| 20 | 3 648 | 129 d | 84 d | 61 d | |
| 50 | 21 168 | **748 d** | **488 d** | **353 d** | **top of the curve** |

**The reward ladder is the number that is new, and it is the worst one.** The seeded catalogue
(`SeedContent.cs:351`-`358`) offers rewards at levels 1, 1, 2, 3 and 5. `RewardShowcase.ForMember`
gates on the same `UnlockLadder.IsUnlocked` (`Showcase.cs:140`) and shows three locked teasers
(`Showcase.cs:92`, `:170`-`176`). Above level 5 that list is empty forever. **Forty-five of the fifty
levels reveal no reward at all, and she crosses level 5 in the second week.** For the thing the
levels are *for* — [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)'s
reveal, which replaced the pay cut — the game is over before the first month.

**The vocabulary runs out before the content does.** `UnlockMeter.tsx:22` sets a drawing ceiling of
10 and `:39`-`46` maps every level from 9 upward onto one word — `nearTheTop`, «åpner nesten øverst».
Above level 8 the ladder cannot say anything new *even if a parent authors it*, and above her own
level every chore reads `fromTheStart`. The comment at `:11`-`21` is right that a bar is an
impression and the announced level is a fact — but the fact is announced only to assistive tech
(`common.ts` `unlock.meter`), so what a person reads is the impression, and the impression saturates
at 9.

**The ceiling has an age.** `Levelling.cs:35`-`37` says the maximum level *"is meant to take a long
time, not to be a wall a child actually hits"*. At the measured tempo it is 748 days; at the
docstring's own tempo, 353. **She hits it between eight and nine.** From that morning:
`ProgressThroughLevel` returns exactly 1 (`Levelling.cs:101`-`103`), `ExperienceToNextLevel` returns
zero (`:121`-`123`), `profileState.ts:35` reads the full bar as the ceiling, and `XpBar.tsx:126`
renders `strings.progression.xpBar.topLevel` — «**Toppnivå!**», exclamation mark included
(`Locales/no/progression.ts:9`). That sentence is correct the first morning and is then the same
sentence every morning for the next four years, above a bar that cannot move.

None of this is a bug. Every piece of it is specified — `for_Levelling/when_placing_a_total_on_the_curve/and_the_total_is_far_past_the_top_of_the_curve.cs`
asserts the clamp deliberately. It is a design that was tuned for a season and is being asked to run
for a decade.

**One genuinely unguarded edge, found while checking the above.** `Level` has no
`ConceptValidator` — `DefineValidator` and `OfferValidator` require only `UnlocksAt >= Level.Start`
(`Define.cs:99`-`101`, `Offer.cs:73`-`75`), and both forms cap their stepper at 50 client-side only
(`DefineChoreDialog.tsx:36`, `OfferRewardDialog.tsx:21`). A chore authored above 50 can never unlock,
because `LevelFor` clamps there. *Pattern proof:* `grep "ConceptValidator<ExperiencePoints>"` returns
`Experience.cs:20`; the same pattern for `Level` returns nothing. A proven instrument, an honest zero.

### 2.2 The savings bar stops carrying information

[D14](../Decisions/DECIDED-D14-a-savings-bar-measures-total-ever-earned.md) is correct and this is not
a proposal to reopen it. It is a statement about what its own named tradeoff does over six years.

`Showcase.From` computes `progress = everEarned / price`, clamped to one (`Showcase.cs:217`-`219`),
where `everEarned` is `MemberStanding.TotalEarned` — the one monotonic total (`Standing.cs:76`-`80`).
D14 named the cost at `:92`-`96`: *"The bar can now read full on a reward she cannot claim."* It
lists three things that keep that from becoming a lie, and all three still hold at thirteen —
`StillNeeded` is exact, the reward stays under *saving up for*, and the server refuses the claim.

What changes is not correctness. It is **information content**, and it decays monotonically:

- At the measured tempo, 105 kr over 18 days is **5.8 kr a day**.
- The seeded LEGO set is 300 kr. `everEarned` crosses it on **day 52** — about five weeks from now.
- By ten, lifetime earnings are roughly **6 400 kr**. By thirteen, roughly **12 800 kr**.

So from a few weeks in, every bar in the catalogue is full, all the time, for every reward a
household would plausibly price. The bar stops distinguishing anything and becomes a decoration
beside the number that is doing the work. **The one visual idiom D14 argues a seven-year-old reads
instantly and without help (`:85`-`88`) is the first one to stop meaning anything.** To keep it
informative at thirteen a savings goal must be priced above ~12 800 kr — authorable (`Offer.cs:62`-`64`
sets no maximum) and not a thing anyone will do.

⚠️ **And the seed's own documentation is already wrong about this, which is the cheapest proof that
the mechanism is not visible from the inside.** `SeedContent.cs:346`-`348` says the LEGO set *"At 300
kr against her 55 kr balance… renders as an eighteen-per-cent bar."* Under D14 it renders at
**105/300 = 35 %**. `git log -S "eighteen-per-cent"` puts that sentence at or before `23bdeb5`
(2026-08-07); D14's code landed in `dcf434b` (2026-08-10). The comment describes behaviour the code
has not had for four days, in the one file whose whole job is to make the design legible on a first
boot.

### 2.3 With the game switched off, the board is still priced in the game's currency

[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) is the mechanism this report most expected
to find hollow, and it is the opposite — see §3.1. But there is one hole, and it is on the surface she
uses.

`boardState.ts:488`-`491` gates the header chrome on the preference and not the number, and the
comment at `:474`-`487` records why: the badge and the bar were being drawn from zeroed values, *"the
board, the surface she actually uses, was the one that did not"* consult the flags. That fix is right
and it is complete for the header.

**The cards were not part of it.** `BoardView.tsx:148` passes `experience={card.entry.experience}`
unconditionally, and `ChoreCard.tsx:293`-`303` draws it as a chip — `{experience} xp` — on every card
including the done ones, with the same number read aloud in the complete action's accessible name
(`:371`-`372`). A member who has left the levelling game still sees every chore priced in experience
points, all day, on the wall.

**Two honest readings, and I am not certain which is right.** Experience is a fact about the *chore*,
and `Board.cs:69`-`70` states a deliberate position that chore-facts travel regardless of the
member's preference — `UnlocksAt` is sent *"whether or not the member is in the levelling game"*. By
that reading the chip is consistent. Against it: the model already draws the line elsewhere.
`LevelsUntilUnlocked` is zeroed for a levels-off member with the reason spelled out at
`UnlockLadder.cs:107`-`112` — sending the true number *"would put '3 levels away' back on a screen
belonging to somebody who switched levels off precisely so that nothing would measure the gap"*. And
`Profile.For` zeroes `TotalExperience` in the payload rather than letting a reader find it
(`Profile.cs:222`, `:199`-`203`: *"the moment it is a number in a payload somebody will render it"*).
By that reading, the chip is the game reaching around its own off switch — the same phrase the
level-up line at `BoardView.tsx:265`-`268` uses about itself.

I file this as a question rather than a defect because no rule in the corpus settles it, and it is
exactly the shape of decision the owner has reserved. **What is not in question is the consequence:
at thirteen, "switch the game off" currently means "the badge goes away and every card still says
+20 xp".**

### 2.4 What is left underneath — and the door into it

This is the sharpest question in the brief and it has a precise answer.

**Read the code for what `ShowLevels = false` removes:** the availability gate (`Board.cs:210`,
`Showcase.cs:140`), the locked teasers on both surfaces (`Board.cs:233`, `Showcase.cs:170`), the badge
and bar and level-up line (`BoardView.tsx:239`, `:254`, `:268`), the level and lifetime experience in
the payload (`Profile.cs:222`, `:232`-`236`), and the showcase's level (`Showcase.cs:180`).

**What remains:** today's chores unsorted by any ladder, with «ikke i dag» on each; the money — owed,
the catalogue, claims, the payout queue; the experience chip on every card (§2.3); and **the whole of
[D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md)'s household shell** —
calendar, upcoming, meals, usually, lists, routines, inbox, today. Eight pills
(`houseShellState.ts:152`-`161`), every one of them `requires: 'member'`, and
`resolveHouseAccess` (`:243`-`250`) states the position in as many words: *"a ten-year-old writing
down her own football training is the shared calendar working."*

**So yes: there is an app underneath the game, it was designed on purpose, and the design already
says it is hers.** The problem is the door.

Nothing on a child's three screens navigates to `/house/*`. The board's footer offers `/progress`
(`BoardView.tsx:191`) and `/rewards` (`:363`) and, gated on role, `/parent` (`:370`-`375`). The only
edges into the household shell anywhere in the application are inside the shell itself, plus
`ParentHomePage.tsx:27` — a parent route, built only when the inbox is non-empty. This is item 1.0 in
[`NEXT-WAVE.md:89`](../NEXT-WAVE.md) and the headline of
[`DEFECT-PLATFORM-commands-nobody-can-reach.md:44`-`47`](../backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md);
I re-confirmed it by import path rather than by type name, and I add nothing to their finding.

**What I add is the stake.** Those records argue the gap as a reachability defect against D13 —
correct, and it costs nine screens today. Read against six years it is more than that. The
progression system is the thing that makes Varde compelling at seven and it is spent by nine. The
household shell is the thing that makes it useful at thirteen — and it is the *only* part of the
product that a thirteen-year-old would open on her own initiative, because it is the only part that
answers a question she actually has. **The mechanism designed to carry the second half of her
childhood is the one with no entrance.** If item L lands only as "a pill on the parent shell", the
door exists and she still cannot find it; the control has to be on the board, which is the one screen
she is certain to be looking at.

### 2.5 Two authorities that are correct at seven and wrong at thirteen

**Her sign-in code is her mother's to change.** `SetPin` is `[Roles(nameof(MemberRole.Administrator))]`
(`SetPin.cs:47`) and the remark at `:21`-`23` gives the reason, which is a good one: *"changing a code
is how one member becomes another."* The command carries no `session.Is(command.MemberId)` ownership
rule — the pattern that `Complete.cs:138`, `Decline.cs:109`, `Claim.cs:98` and `Set.cs:88` all use — so
**nobody in the household can change their own PIN**, including the other parent. The only route is
`/parent/household` → `SetPinSheet` (`HouseholdPage.tsx:8`). At seven this is invisible, because
[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md) means she has no PIN at all.
At thirteen it is the first thing she will want and the one thing she must ask for.

**A parent writes what finished looks like.** `Describe` is `[Roles(Parent, Administrator)]`
(`Describe.cs:78`) and gives four fields — the first move, the order, `DoneLooksLike`, and why the
chore exists. The slice's reasoning is careful and, at seven, right: these are sentences addressed to
the person doing the work by somebody who has done it before. The member's only power over them is
`StepVisibility.Never`, honoured server-side (`Board.cs:180`-`184`). **She can mute the instructions;
she cannot correct them.** At thirteen, a parent stating what finished looks like for a job she does
better than they do is a different act than at seven — and the app's answer to disagreement is
silence.

Note what this is *not*. It is not the autonomy boundary
[`NEURODIVERGENCE.md:822`-`832`](../design/NEURODIVERGENCE.md) draws, which is *"choice over sequence
and timing is nearly free… choice over what exists is expensive and is the parent's job"*. That line
is right and I am not proposing to move it: a description is not what exists, what it pays, or
whether it appears. It is a sentence about how a job goes, and the person doing the job is the one
who knows.

---

## 3. What ages well, and why

This section is as valuable as section 2, and one of its arguments is the reason not to touch
anything in it.

### 3.1 The opt-out is real, and it is already hers

Of everything examined here this is the strongest, and it is worth stating plainly because it is the
thing an "improvement" would most easily break.

- The rule is in the domain, not the UI — `UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)`
  (`UnlockLadder.cs:81`-`82`), with the reasoning at `:76`-`79`.
- Every composition passes it: `Board.cs:210`, `Showcase.cs:140`, `Claim.cs`'s validator — and
  `MemberPreferences.ForMember` (`Preferences.cs:259`-`264`) is the single resolver they all go
  through, so "what is in force" has one implementation.
- All three surfaces honour it, including the one that used not to — `ProfilePage.tsx:131`, `:142`;
  `FamilyView.tsx:65`, `:68`; `BoardView.tsx:239`, `:254`, `:268`.
- **And the switch is reachable by the child herself, today.** `ProfilePage.tsx:221` mounts
  `MemberPreferencesCard`; `/progress` is one of the three routes open to any signed-in member
  (`App.tsx:122`-`129`); the board's own footer navigates there (`BoardView.tsx:191`,
  `BoardPage.tsx:304`); and the panel is deliberately always in the same place, never behind a
  disclosure (`MemberPreferencesView.tsx:27`-`29`). `NEURODIVERGENCE.md:1126`-`1131` requires the
  escape hatch be *"reachable without a conversation about it"*, and it is.

A thirteen-year-old switching the whole game off is the designed outcome, and the design delivers it.
That is rarer in this tree than it sounds — three decisions were found unreachable in one day
([general.md](../../.ai/rules/general.md), *verification discipline*) — and it is the single best
evidence that Varde was built for a person rather than for a phase.

One asymmetry worth recording without proposing a change: `Set.cs:88` lets a parent set a child's
preferences (`session.Is(memberId) || session.IsParent`), and
[`NEURODIVERGENCE.md:1506`](../design/NEURODIVERGENCE.md) states that as the intended rule, while
`:1593`-`1594` gives the quiet-day declaration to *"the member themselves"* alone. So the household
can turn her game back on and cannot declare her capacity for her. At seven that split is fine and
probably necessary. It is the kind of thing that will be argued about at fourteen, and the corpus has
never noticed it is a split.

### 3.2 Nothing decreases — and the argument gets *stronger*, not weaker

The pressure to relax [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) will
arrive with a specific sentence: *she is old enough to handle it now.* The sentence is wrong, and the
reason is written in the corpus already.

`NEURODIVERGENCE.md:19` records that *"nothing can decrease" was adopted because it is kind to a
seven-year-old, and it happens to be the single most important anti-compliance guarantee available.*
The age was the accidental reason. The durable reason — that a losable quantity converts a record
into a price, and a price into compliance training (`:514`-`515`) — has nothing to do with age. And
`:63` is the one developmental claim in 2 853 lines of design documentation: the executive-function
difference *"does not narrow with age."* The document argues, once and in passing, the exact opposite
of ageing out.

Then the stakes. At seven, a decrement is a bad afternoon. At thirteen, a system that can take
something away from her is a system she will simply stop using — and, unlike at seven, she can. The
failure mode of a penalty against a teenager is not distress; it is abandonment, which is invisible
until the app is dead. **Every mechanic that can decrease is more dangerous at thirteen than at
seven, not less.** Seasons ([`NEXT-WAVE.md:164`-`168`](../NEXT-WAVE.md)) are refused for this reason
and the refusal should be read as getting firmer with each birthday.

### 3.3 Nothing in Varde is triggered by time

`MemberRole.cs:7`-`9`: *"Deliberately not an age or a birthday… A teenager can be promoted to
`Parent` without the model learning about adolescence."* Every age-shaped mechanism in the tree is
triggered by a human decision and never by the calendar — a level by work done, an unlock by a level,
a role by a promotion, a preference by a tap. There is no birthday field, no age band, no
scheduled anything.

**This is the correct position and it should be defended by name.** The reason is stated in
[`DEFECT-PEOPLE-a-member-cannot-change-role.md:127`-`131`](../backlog/DEFECT-PEOPLE-a-member-cannot-change-role.md):
*"a birthday field is the first step to a birthday rule, and a birthday rule is a thing that changes
what a person may do without anybody deciding it."* It is also the reason
[the ukelønn refusal](../backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md) holds: an accrual
records the passage of time rather than an act, and every other number in Varde records an act.

The consequence, stated honestly so that nobody reads this report as asking for the opposite:
**everything in this document that "should change as she grows" must change because somebody in the
household decides it, on a screen, out loud.** That is more work than a rule. It is also the whole
product.

### 3.4 Money

[D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) survives money going digital completely,
and the reason is that its binding argument was never about her age. `:23`-`26` — Vipps ePayment needs
an organisasjonsnummer, PSD2 initiation needs konsesjon fra Finanstilsynet — is a fact about *the
app*, and no birthday changes it. `RewardSettled` records an assertion by a parent
(`SettlementKind.cs:8`-`11`), and a parent asserting "I sent you 40 kr on Vipps" is exactly as true a
statement as "I put four ten-kroner coins in your hand".

Whole kroner ages well for the same reason: `RewardAmount` is what the household *writes down*
(`Experience.cs:49`-`53`), and a Vipps transfer of a whole number of kroner is what anybody sends.
Nothing about a bank card creates a 3.75.

`MemberStanding.Owed()` — one balance, `earned − paid out − claimed` (`Standing.cs:129`-`130`) — is
the load-bearing one, and it holds at any scale. Two balances over one pot would have started
disagreeing years ago.

**Two things that strain, neither of which is a model change.**

*The worked example in `SettlementKind`'s docstring ages out.* `:18`-`21` files *"Bank transfer,
Vipps, the envelope on the shelf and the sparegris"* all under `Savings`, and the enum's own
distinguishing question at `:12`-`15` is *where the money is now, from the child's point of view* —
"in your wallet" versus "in the sparegris". At seven, Vipps is a thing her parents have. At thirteen
Vipps *is* her wallet, so the same transfer is `Cash` by the enum's own test. The enum has exactly the
right two members; only the example list is dated. `TotalPaidOut` treats both identically
(`Standing.cs:92`-`97`), so nothing about the money is wrong — one paragraph is.

*`MaximumReward = 500` is a fixed number in a growing world.* `Define.cs:63`-`65` documents it as a
guard against a slipped decimal point rather than a budget, which is the right framing and the reason
it does not need a rule. It is worth knowing that at thirteen a weekend job can genuinely be worth
more than 500 kr, so the guard will one day refuse a real chore — and when it does, the fix is to
raise the constant, not to make it a household setting.

### 3.5 Plikt and Oppdrag, and the pressure that arrives at thirteen

The sorting test — *could the household plausibly have paid an outsider to do it?* — is the rare
design rule that does not move at all, because it is a question about the **job**, not about the
person. Mowing the lawn passes it at seven and at thirteen; making your own bed fails it at both.
That invariance is exactly why [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) ages well where an
age-banded rule would not.

What moves is the *set of jobs she can do*. At thirteen both lists are longer, and the Oppdrag list
grows fastest — the jobs a household would pay an outsider for are mostly the ones that need size,
skill or a licence. So the honest reading is the opposite of the one in the brief's prompt: **a
thirteen-year-old's earning capacity grows faster than her Plikt list**, and the model handles that
without changing.

⚠️ **The real hazard is a conversion, and the corpus already forbids it for a different reason.**
The sentence that arrives at thirteen is *"you're old enough, this is just what you do now"* — which
is an Oppdrag becoming a Plikt, which is a pay cut for getting older. That is D1's rejected
diminishing-returns model wearing a birthday as a hat, and it is exactly what
`UnlockLadder.cs:9`-`17` argues against. `ChoreCompleted` copies the kind as it stood that day
(`Complete.cs:209`-`212`), so history is immune either way; the question is tomorrow's board.
[`DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md:69`-`73`](../backlog/DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md)
already rules `Kind` uneditable, on the grounds that it is *"a different household conversation"*.
**That ruling protects the ageing case and the record does not know it.** Retire-and-redefine is the
right cost precisely because it forces the conversation to happen out loud — which is §3.3 applied to
the one field where it matters most.

### 3.6 The refusal of a parent-facing view of the child

[`NEXT-WAVE.md:169`-`174`](../NEXT-WAVE.md) and `NEURODIVERGENCE.md:1789`-`1793` refuse any
parent-facing trend, chart or score about a child. This ages well and **the justification has to be
restated**, because half of it expires.

The refusal rests on two arguments. The first — *"a trend creates a baseline, a baseline creates a
deviation, and a deviation gets used in an argument"*, and during burnout a chart presents lost
capability as declining effort — is age-independent and gets *worse* with age, because the arguments
get bigger. The second is at `NEURODIVERGENCE.md:1726`: the harm is at least as true of *"a
seven-year-old, who cannot argue back."*

**That second clause is a paternalism argument, and it expires on the day she can argue back.** A
thirteen-year-old *can*, which will be offered as a reason to relax the rule. It is not one: the first
argument alone carries the refusal, and the symmetry argument replaces the paternalism argument
cleanly — a measurement of housework between people who live together gets used in an argument, which
`HOUSEHOLD.md` §4 already establishes about adults. Keeping the refusal is right; keeping the
*sentence* is not, because it will be quoted back as the whole reason and then defeated.

---

## 4. What this implies for the work in flight

Five briefs are open ([`NEXT-WAVE.md:38`-`54`](../NEXT-WAVE.md)). Four of them touch something in this
report and the notes are cheap now.

| Brief | The age question | What to do about it |
|---|---|---|
| **F — sensory preferences** (`Celebration`, `Motion`, `Palette`, `TimeDisplay`) | `TimeDisplay` is one of only two defaults that differ by role (`Preferences.cs:339`), and its stated reason is *"only the adults plan weeks"* (`:327`). A thirteen-year-old plans weeks — she has a timetable, a bus and a training session. But §3.3 forbids the model learning about age, so the default cannot be fixed by a rule | **Do not touch the default.** The whole answer is that the control must be on her own card, beside the three that are already there (`MemberPreferencesView.tsx:69`-`89`), reachable from `/progress` — which F already has in scope. Just make sure `TimeDisplay` lands on the *member's* panel, not only on a parent's view of her |
| **G — board-shaping** — ✅ **landed at `1b3ff86` while this pass ran**, as `BoardShapingSection.tsx` + `boardShapingState.ts` beside the existing panel (`MemberPreferencesCard.tsx:132`, `:145`); `BoardOrder` deliberately not built | ⚠️ The one age finding is in the switch G did **not** touch. `ShowComingSoon`/`ShowLockedWork` **becomes a live control that changes nothing** once the ladder is exhausted: `memberPreferencesState.ts:123` marks the row `inEffect: preferences.showLevels`, which is one of the *two* ways a locked list is empty. At level 20 against a catalogue authored to 15 it draws as live and the tap does nothing — on the panel whose whole job is honesty. The app already owns the right sentence, «Ingenting er låst» (`Locales/no/household.ts:164`), and tests the wrong condition | The honest condition is *levels off **or** nothing in the catalogue is above my level*. The state module cannot know the second — it only sees preferences — so it needs one boolean from the server. Now a follow-up rather than a brief note: **§6.2**. `BoardCap` and `Steps` themselves age well and want nothing: both are a member's own decision about her own screen, and `Preferences.cs:158`-`163` already forbids the app adjusting either on her behalf |
| **H — chore authoring** (`Chores/Amend`, estimated minutes) | Two separate age findings, and both confirm decisions already taken | **(a) `Kind` must stay uneditable** and the age argument in §3.5 is a second, independent reason — put it in the event's `<remarks>`, because "we made her chore a plikt when she turned thirteen" is what somebody will read in two years. **(b) Do not store estimated minutes.** [`NEXT-WAVE.md:91`](../NEXT-WAVE.md) already says so on §4.12's grounds; the ageing argument is stronger still — an estimate authored for a seven-year-old is wrong for a ten-year-old by roughly a factor of two, it is a per-chore constant nobody will ever revisit, and a stale one is *"this should have taken ten minutes"* about a person who has since got faster. A calculator forgets. A field does not |
| **I — the weekly board ceiling** | The ceiling is a total, and a total invites a comparison against a norm. Every norm in the corpus is **age-banded**: [D2:15](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) cites *"~30 kr/week for ages 6–8"* and [`IDEA-CHORES-payday…:48`-`52`](../backlog/IDEA-CHORES-payday-is-four-conversations-instead-of-one.md) cites *"ages 6–8 at 20–30 kr/week… ages 7–9 at 50 kr/week"* | **Ship the number and never a verdict.** No "that's high for her age", no target, no colour. Encoding a band would make the model learn about age through the back door (§3.3), and the band goes stale on a birthday nobody told the app about. ⚠️ Also carry [§1c](../NEXT-WAVE.md)'s correction from the sibling report — the per-chore term is `reward × scheduledDays × members on the board` for unshared work |
| **L — a child's way into the household shell** | **This is the highest-stakes brief on the board and its stake is not routing.** §2.4: the progression system is spent by nine and the household shell is what remains; it is the only surface a thirteen-year-old opens on her own initiative | Put the entrance **on the board**, not only in a shell she has to already be in. She will never see a pill on a shell she cannot reach. Everything else in this table is a nicety beside it |
| **E — household periods** (earlier wave) | At thirteen the divergence is *she* is away while the household is home — a sleepover, a training camp, out until nine | This is the **same per-member axis** the sibling report already opened on the second-child case; the mechanism and the fix are identical. Deferring to [`what-a-second-child-does-to-every-screen`](2026-08-11-what-a-second-child-does-to-every-screen.md) rather than filing a second version of one record. The rule to protect is unchanged and is the one that matters at every age: **no period may produce a catch-up list** |

---

## 5. Requests for a decision — not proposals

Everything below needs a decision the owner has already made, or has explicitly reserved. None of it
is a design and none of it should be built by an agent. Filed under this heading on purpose.

### 5.1 Does "leave the game" include the experience on a card?

§2.3. No rule settles it. `Board.cs:69`-`70` says chore-facts travel regardless; `UnlockLadder.cs:107`-`112`
and `Profile.cs:199`-`203` say a number the member declined must not be in the payload. Both are
written down and they point opposite ways at this one field.

**Why it needs a ruling rather than a patch:** the fix, if it is a fix, is a server-side zeroing on
`BoardEntry.Experience` for a levels-off member, which is a change to what a query returns based on a
presentation preference — and that is the exact shape D11 chose deliberately for `LevelsUntilUnlocked`
and deliberately *not* for `UnlocksAt`. Getting it wrong in either direction is a product decision.

### 5.2 The level cap, and whether the second year needs anything at all

Already open as [`IDEA-CHORES-the-ladder-is-authored-to-fifteen…`](../backlog/IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md).
The numbers in §2.1 sharpen it — the reward ladder is over in a fortnight and the ceiling arrives at
eight or nine, not at "about a year" from a hypothetical tempo — but they do not change the question,
and the record's own counter-case (`:186`-`191`) is still the strongest thing in it.

The one thing worth adding to that record rather than to a new one: **it names lowering `MaxLevel`
from 50 to 20 as the smaller change it did not recommend** (`:178`-`182`). At the measured tempo,
level 20 arrives in 129 days — a season, not a season and a half — which is a different proposition
than the record's own arithmetic suggested. Whichever way it goes, it is one constant.

### 5.3 May a member change their own sign-in code?

§2.5. `SetPin` is Administrator-only for a stated and good reason (`SetPin.cs:21`-`23`). Adding
`session.Is(command.MemberId)` would let any member set their own — which is not the power the
remark is guarding against, since setting *your own* code is not "how one member becomes another".
But it is a change to the one command the corpus calls the most powerful thing the household screen
can do, so it is the owner's.

⚠️ **Do not solve this by giving her a PIN by default.** That re-closes
[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md), which is decided.

### 5.4 May a member describe her own chores?

§2.5. `Describe` is `[Roles(Parent, Administrator)]` (`Describe.cs:78`). The change is small — the
same `session.Is(memberId) || session.IsParent` shape used four times elsewhere — and the question
underneath it is not small: it moves one field across
[`NEURODIVERGENCE.md:822`](../design/NEURODIVERGENCE.md)'s autonomy line, which has never been
re-drawn.

⚠️ **This is not a request to weaken the money side.** Who authors chores, what they pay and whether
they appear stay the parent's, per D1 and the same line. Only the sentences addressed to the person
doing the work are in question.

---

## 6. Follow-ups, shaped like backlog records

Each names the Module, Feature and Slice, and what it deliberately does not model. None is written as
a record yet; that is a separate act.

### 6.1 The seed's savings-bar comment describes behaviour D14 replaced

**Module** `Development`. **Slice** — none; `SeedContent.cs:346`-`348`. Two sentences.

The remark says eighteen per cent and the code renders thirty-five. Correct it to name the quantity
D14 chose — total ever earned over the price — because this file is where a first boot is explained.
**Does not model:** anything. It is a comment.

### 6.2 «Ingenting er låst» tests the wrong condition

**Module** `Household`. **Feature** `Members`. **Slice** `Preferences` (`memberPreferencesState.ts:123`,
`MemberPreferencesView.tsx:79`-`85`), plus one boolean from `Chores/Board` or from
`MemberPreferences.ForMember`.

`inEffect` is `preferences.showLevels`, which is one of the two ways a locked list is empty. The
other — the catalogue holds nothing above the member's level — is the permanent state after the first
season and draws as a live switch that does nothing. **Does not model:** how many locked chores there
are, or which. One boolean, "is anything locked for me", and nothing else — a count is a measure of
how far behind the catalogue she is.

### 6.3 The unlock vocabulary has one word for levels 9 to 50

**Module** — none; `Components/UnlockMeter.tsx:22`, `:39`-`46`, and `Locales/*/common.ts` `unlock`.

Five words spread over levels 1–9. Whether this wants more words, a different scale, or nothing at
all depends entirely on §5.2 — if `MaxLevel` drops to 20 the meter is close to right already.
**Deliberately blocked on that decision**; filed so it is not "improved" independently and then
contradicted.

### 6.4 The corpus has no word for what the app is to her at ten

**Module** — none; [`UX.md:26`-`32`](../design/UX.md).

The persona table's last row says the app is, to the child, *"a game she is winning"*. That row
predates [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md), which made the game declinable,
and predates D13's shell. It is the only statement in the corpus of what Varde *is* from her side,
and it describes a relationship the product now lets her end. Neither
[`UX.md`](../design/UX.md) nor [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) contains a single
forward-looking developmental sentence — the only numeric age in 2 853 lines is `UX.md:26`.
**Does not model:** an age band, a second persona, or a "teen mode". One honest sentence about what
the app is to a member who has switched the game off, which is a thing a seven-year-old can also be.

### 6.5 `Level` has no upper bound on the server

**Module** `Progression` (`Experience.cs:35`-`43`), consumed by `Chores/Define` and
`Rewards/Catalog/Offer`.

A `ConceptValidator<Level>` bounding at `Levelling.MaxLevel`, matching `ExperiencePointsValidator`
and `RewardAmountValidator` beside it. A chore authored above 50 can never unlock and nothing says
so. **Does not model:** a household-configurable cap. One constant, one rule, one localized message.

---

## 7. What I did not check

- **Nothing was executed.** No build, no test, no lint, no browser, no running stack. Every number in
  §2.1 and §2.2 is arithmetic over constants I read, cross-checked against the tree's own claims
  where those existed (`SeedContent.cs:224`, `:255`-`256`) and stated as unverified where they did
  not. The projections to ages 10 and 13 assume the seeded tempo continues, which is a demo history
  and not a measurement of a household.
- **I did not read the specs.** `Progression/for_Levelling/`, `for_UnlockLadder/`,
  `Rewards/Showcase/for_RewardShowcase/` and the preference specs were listed but not opened beyond
  their filenames. Some claim in §2 may already be pinned by a spec I have not seen, and some may be
  contradicted by one.
- **I did not settle §2.3 by mutation, and it cannot be settled by reading.** Whether the experience
  chip *should* be hidden is a product question; whether it currently *is* shown to a levels-off
  member I established from `BoardView.tsx:148` and `ChoreCard.tsx:293`-`303` by reading, with no
  conditional between them. I did not run the app with `ShowLevels: false` to look at the board.
- **I did not audit the Kitchen, Calendar, Planning, Routines or Notifications modules for age.**
  Nine of the household shell's screens are named in §2.4 and none of their internals were read. The
  digest, quiet hours and the teenager's phone at 23:00 are already recorded in
  [`IDEA-PEOPLE-the-evening-is-not-only-after-nine.md:59`-`64`](../backlog/IDEA-PEOPLE-the-evening-is-not-only-after-nine.md)
  and I did not go past that record.
- **I did not verify the localized strings behind any claim about what a person reads**, beyond the
  four I quoted (`progression.ts:7`, `:9`, `household.ts:164`, `chores.ts:32`). Norwegian is what the
  household reads and English is the source; I checked both only where I quoted.
- **The 90-second sign-out at thirteen** I rated "ages well, harmlessly" on the reasoning that a
  phone is not a shared device and the timer is kiosk-only (`App.tsx:82`). I did not check whether
  anything else keys off `surface === 'kiosk'` in a way that would follow her onto a phone, and
  `getStoredSurfaceMode` (`useTheme.ts:51`-`55`) is a per-device localStorage value with no detection
  behind it, so a device in the wrong mode is possible and unexamined.
- **Role promotion at thirteen** is the obvious next question and I did not pursue it, because
  [`DEFECT-PEOPLE-a-member-cannot-change-role.md`](../backlog/DEFECT-PEOPLE-a-member-cannot-change-role.md)
  already holds it, including *"the child who turns thirteen"* (`:34`-`39`) and the avatar she picked
  at seven (`:47`-`53`). Nothing here supersedes it.
- **I did not check what a household with an empty ladder looks like.**
  [`IDEA-PLATFORM-a-real-household-starts-with-an-empty-ladder.md`](../backlog/IDEA-PLATFORM-a-real-household-starts-with-an-empty-ladder.md)
  argues that no real family gets the seed at all. Every number in §2.1 is computed against the
  seeded catalogue, so for a real household the exhaustion points are wherever a tired parent stopped
  typing — which is at most as high as the seed's, and probably lower.
