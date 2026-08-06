# Feature opportunities — what is not built, not specified, and not deliberately absent

> Product research, 2026-08-07. Read after
> [`a9beb3ccd97fb6cdd.md`](a9beb3ccd97fb6cdd.md), which produced the unlock ladder, the Norwegian
> *ukelønn* numbers and most of the settled rulings. **This document does not redo it.**
>
> Everything here was checked against three filters before it earned a line: it is **not built** in
> `Source/Varde/`, it is **not specified** in `Planning/design/`, and it is **not one of the
> deliberate absences** in [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md). Where an idea
> touches a decided ADR, the ADR is named and the consistency is argued rather than assumed. Nothing
> here proposes undoing D1–D12.

---

## What I would build next

Given a seven-year-old primary user, a household of three, one adult doing all the authoring, and a
frontend that exists for four modules out of twelve.

| # | Opportunity | Why it is here | Size |
|---:|---|---|---|
| 1 | **A household chore, done once** | An unassigned chore stays on every other member's board after somebody does it, and pays each of them. The household pays twice for one dishwasher. | 1 slice + 1 composed view |
| 2 | **The claimed treat nobody has to deliver** | The reward loop closes for coins and not for *filmkveld*. A claimed experience leaves the ledger settled and the world unchanged, with no follow-up list anywhere. | 1 slice + 1 composed view |
| 3 | **A board that reads without reading** | `UX.md`'s one design rule is that she can do the loop "without reading a full sentence". A chore card's only distinguishing feature today is its text. | 1 concept + 1 field + frontend |
| 4 | **What the board is worth this week** | D1's honest tradeoff is that a parent now authors the ladder by hand and owns the household's weekly spend. Nothing shows them what they have published. | 1 composed view |
| 5 | **From the week's dinners to the shopping list** | The two things a household actually does every week are planned in two modules that do not touch. This is the retention spine, one round trip shorter. | 1 composed view + 1 slice |
| 6 | **A starter household** | Parent authoring effort is the single most-cited killer in this category, and Varde asks for more of it than most. The content already exists in the dev seeder. | 1 slice + content |
| 7 | **Graduating a chore** | D1 already names graduation as the win condition. The model can only *retire*, which is bookkeeping, and reads to a child as the thing being taken away. | 1 slice |
| 8 | **A savings goal that only fills** | The LEGO bar is computed from what she still holds, so it shrinks on payday. Something visibly decreases on a child's screen, in shipped code. | 1 slice + 1 field |

**If only three get built: 1, 2 and 3.** One is a live money leak with a missing concept behind it,
two is the half of the reward promise the app forgot to keep, and three is the app's own top-line
design rule going unmet on its most-used surface.

---

## 1. A household chore, done once

**What it is.** A chore can be defined with no owner — "Tømme oppvaskmaskinen", open to whoever gets
to it. Today that means it sits on *everyone's* board, and doing it removes it from only the doer's.
Pappa empties the dishwasher at 17:00; at 17:30 the card is still on Emily's board, she taps it, and
the household owes 20 kr for one dishwasher. Give the model a way to say **one job, whoever gets to
it, once** — and, later, **one job, several people, together**.

**Why it earns its place.** This is not a hypothetical. `Chores/Board/Board.cs:118` puts every chore
with `AssignedTo == MemberId.NotSet` on every member's board, and `CompleteValidator`
(`Chores/Complete/Complete.cs:120`) is handed the caller's own `MemberCompletionLog` by event-source
id — so the only history it can see is the caller's. Five of the nine chores in `SeedContent.cs` are
unassigned, including the 10 kr daily Oppdrag. The seed avoids the collision by never scheduling two
people on the same chore on the same day; the model does not.

The second half is worth as much as the first. A card that is still there after the job is done
teaches a seven-year-old that the board does not describe the house — and the board's entire value
is that it does. That is the same argument `HOUSEHOLD.md` §3 already makes for unassigned tasks
appearing on everyone's board rather than nobody's: the failure is never the job somebody owns.

**Modules and slices.**

| Piece | Type | Note |
|---|---|---|
| `Chores/Complete` | state change | The rule becomes "has *anybody* done this chore today", for an unowned chore. Needs a household-wide read of today's completions, which is a `IReadModels` read rather than an injection — the same shape `Rewards/Claim` uses for `RewardOffering`. |
| `Chores/Board` | composed view | Drops an unowned chore that anybody completed today, and shows it under the done divider naming who did it. |
| `Chores/Define` | state change | An `Assignment` concept (`Mine` · `Anyone` · `Together`) replacing the bare `AssignedTo` sentinel, if the third value is wanted. `Anyone` alone needs no new concept. |

**ADRs and invariants.** Consistent with everything. D3 is untouched — nothing decreases, and naming
who did it is the same courtesy `NEURODIVERGENCE.md` §4.15 already requires for complete-on-behalf.
D8 is untouched. It *tightens* D2 rather than loosening it, because it stops one Oppdrag paying
twice.

**Size.** The `Anyone` half is one slice's worth of change across two files plus specs. `Together`
is a second, larger piece and should wait.

**What would make it a bad idea.** Two things. First, "one job, once" is wrong for a chore the
household genuinely wants done by each person — "Rydde rommet" open to anyone would mean one tidy
room ends everybody's obligation. That is why the flag has to be explicit rather than inferred from
`AssignedTo == NotSet`, and why the migration question ("what do the five existing unassigned seed
chores become?") is real. Second, a household-wide completion read on the hottest command in the app
is a cost; at three members and tens of chores it is a few document reads, but it is a read the
command path does not do today.

⚠️ **Traced in code, not exercised.** I read the validator and the board composition; I did not run
two members against a live stack. Given [`../backlog/DUPLICATE-COMPLETION-LIVE.md`](../backlog/DUPLICATE-COMPLETION-LIVE.md),
that distinction matters here more than anywhere.

---

## 2. The claimed treat that nobody has to deliver

**What it is.** When Emily claims "Filmkveld med popcorn" for 25 kr, `RewardClaimed` lands on her
stream and `MemberStanding.TotalClaimed` goes up, so `Owed()` drops by 25 kr. From the ledger's point
of view the transaction is complete. In the world, nothing has happened: there is no film evening
until a parent makes one. Give a claimed experience a **second fact** — it was actually delivered —
and put the undelivered ones in front of a parent the way unpaid kroner already are.

**Why it earns its place.** `NOTIFICATIONS.md` opens with exactly this argument and then only closes
half of it: *"A reward claimed is a promise made to a child, and the app cannot keep it… A claim
nobody finds out about is a promise that breaks quietly."* The module's answer was a notice in an
inbox. A notice can be marked read; a queue cannot be emptied until the thing happens. `Rewards/Queue`
— the follow-up list the design says the whole loop depends on — is driven by
`standing.Owed().Value > 0`, and a claimed *filmkveld* has already been subtracted out of that
number. So the one reward kind the design argues is *worth more than money* (`RewardKind.Experience`:
"what a seven-year-old is actually buying is an evening with her parents") is the one with no
follow-up at all.

The asymmetry is stark: 25 kr of coins gets a queue, a grouped screen, a breakdown and an undo. A
25 kr film evening gets one line in an inbox that has no frontend.

**Modules and slices.**

| Piece | Type | Note |
|---|---|---|
| `Rewards/Grant` (or `Deliver`) | state change | `RewardGranted(ClaimId)` on the member's stream, parent-only. Needs a `ClaimId` on `RewardClaimed` — a `ConceptAs<Guid>` identifying a claim *within* the member's history, exactly as `CompletionId` does for a completion. Today two claims of the same reward are indistinguishable, which `NOTIFICATIONS.md` §1 already had to work around in its reducer. |
| `Rewards/Queue` | composed view | Gains a second list — outstanding *experiences* beside outstanding *kroner*. Grouped per member, one button each, the same shape `UX.md` §3.6 already specifies. |
| Child surface | — | **Nothing.** She sees that she claimed it. She never sees how long it has been waiting. |

**ADRs and invariants.** D8 is the one to check and it holds: this records that something happened
outside the app, exactly as `RewardSettled` does, and moves nothing. The naming should follow D8's
own rule — `RewardGranted`, not `RewardFulfilled`, and certainly not `RewardCompleted`.
`NEURODIVERGENCE.md` §4.7 is the constraint that shapes the UI: **never let the child be the
mechanism that applies pressure to the parent.** No age badge, no red, no "since 12 July" on her
screen; one neutral line on the parent's.

**Size.** One state-change slice, one field on an existing event, one list added to an existing
composed view. Small — and it is the completion of a design the repository has already argued for.

**What would make it a bad idea.** It adds a second thing a parent has to discharge, and parent
burnout is the failure mode the whole notification design is arranged around. The honest mitigation
is that this queue should be *shorter* than the money queue by construction — a household offers
three or four experiences — and that it should batch with the payday batch already in
[`../BACKLOG.md`](../BACKLOG.md) rather than being a second Saturday ritual. If the household finds
it nagging, the fix is fewer priced experiences, not a removed queue.

---

## 3. A board that reads without reading

**What it is.** Every chore carries a picture, chosen from a closed set the way a member's `Avatar`
already is, and any text on a child surface can be tapped to hear it read aloud. The board becomes
recognisable from across the kitchen without decoding a word, and the word stays on the card.

**Why it earns its place.** [`../design/UX.md`](../design/UX.md) states one design rule and puts
everything else downstream of it:

> A seven-year-old must be able to do the whole loop — arrive, sign in, see her chores, complete one,
> see the reward — without reading a full sentence and without an adult standing next to her.

The sign-in half is done, and done well: she finds her face. The board half is not. Looking at
`Components/ChoreCard.tsx` and the mock in `UX.md` §3.2, the only thing distinguishing "Re opp senga"
from "Tømme oppvaskmaskinen" is the string. Everything else on the card — the status disc, the
experience pill, the coin pill — is identical between them. The app's central surface fails the app's
central rule.

This is a factual claim about Norwegian schooling rather than an empirical one about efficacy: the
LK20 competence aims for **2. trinn** place "combine letter sounds into words" and "read with
coherence and comprehension" at the *end* of Year 2
(<https://www.udir.no/lk20/nor01-06/kompetansemaal-og-vurdering/kv116?lang=eng>) — that is, decoding
is the thing being learned during exactly the period Varde is being used. Everything beyond that
about working-memory cost is **reasoning, not evidence**, and I am labelling it as such.

`NEURODIVERGENCE.md` §6.10 is the guardrail and it argues against the *wrong* version of this:
stripping text on an assumption of low reading ability is wrong about a population where early
fluent reading is common. So the rule is `UX.md` §5.3's, unchanged — **icon first, word second, never
icon instead of word.**

**Modules and slices.**

| Piece | Type | Note |
|---|---|---|
| `Chores/ChoreIcon.cs` | concept | A stable key string, the same shape and reasoning as `Common/Avatar.cs` — "so the artwork can be redrawn without rewriting history". A closed picker, not free text and not an emoji: `Components/AvatarPicker.tsx` is the template and already exists. |
| `Chores/Define` + `ChoreDefined` | state change | One more field. Copied onto `ChoreCompleted`? **No** — a picture is a description, not a promise, and `KITCHEN.md` §2 already states the test ("whether the copied value was a promise to somebody"). |
| `Household/Members/Preferences` | state view | `ReadAloud` as a per-member boolean, defaulting **off** and named for what it does — `NEURODIVERGENCE.md` §6.5's rule about never naming a setting for who is assumed to need it. |
| Frontend | — | `speechSynthesis` with a `nb-NO` voice, on tap only. Never on load, never on completion — `NEURODIVERGENCE.md` §3.6 puts autoplay in the "never" column. |

**ADRs and invariants.** No ADR is touched. It is consistent with `UX.md` §5.4 (colour is never the
only signal — a picture is a fourth signal, not a replacement) and with D5, since a picture needs no
translation and the spoken text comes from the locale files that already exist.

**Size.** The icon is one concept, one event field, one form control and one card change — genuinely
small. Speech is frontend-only plus one preference field.

**What would make it a bad idea.** Three honest risks. **The picker is parent effort**, and a
twelve-picture set will not cover "Legge klærne i skittentøyskurven" — a household ends up with three
chores wearing the same generic icon, which is worse than none because it *looks* like a distinction.
**A Norwegian voice is not guaranteed.** `speechSynthesis` uses whatever the OS installed; an
Android kitchen tablet usually has nb-NO, a Linux kiosk browser frequently does not, and the failure
mode is either silence or a chore title read in an American accent. **I have not verified nb-NO voice
availability on the actual tablet** and this should be checked on the device before the feature is
designed around. And speech on a shared kitchen display is a sound in a room, which `UX.md` §6.1 is
already right to be careful about — tap-only and off-by-default is the whole mitigation.

---

## 4. What the board is worth this week

**What it is.** One number on the parent's chore catalogue: what the chores currently published could
pay out over the coming week, if every scheduled Oppdrag were done by somebody. Plus the same figure
split by unlock level, so a parent can see what publishing the next tier costs before they publish
it.

**Why it earns its place.** This is the missing instrument for the tradeoff
[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) accepted with its eyes
open. D1's argument for the unlock ladder over reward decay includes:

> Weekly spend becomes bounded by construction — it is the sum of the jobs a parent has actually
> published, rather than an emergent property of a formula.

That is true and it is the ladder's best property. But a bound nobody can read is not a control. The
prior research measured the *old* model at 210 kr/week against a Norwegian norm somewhere between 20
and 50 kr/week and called it a seven-times overspend — and the new model replaces the formula with a
parent's arithmetic, done in their head, across nine chores with different weekday masks. Nothing in
the app adds it up. `Chores/Catalog` shows the table; it has no total.

It is also the **missing evidence for a blocked ruling.** [`../BACKLOG.md`](../BACKLOG.md) has
unconditional *ukelønn* blocked on the owner, needing an amount and a cadence. You cannot sensibly
decide "30 kr/week arriving regardless, with Oppdrag on top" without knowing what the Oppdrag on top
already come to. This is the cheapest thing that unblocks it.

**Modules and slices.** One composed view in `Chores/`, parent-only, computed at the query edge from
`ChoreDefinition` — for each non-retired Oppdrag, `Reward × (days its mask includes)`. Nothing
stored. It is the same shape as `Chores/Board` and takes no new events at all.

**ADRs and invariants.** This is the one to check carefully against
[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md), and it passes because of
*what it counts*: it is a statement about **the board**, never about a member. It sums what has been
published, not what anybody earned. It must never gain a per-member breakdown — that is a comparison
between siblings with a budgeting excuse, and it is the exact line `Progression/Profile.Everyone`
already refuses to cross. `NEURODIVERGENCE.md` §3.11.2 argues for exactly this shape: consequences
stated inline, at the point of decision, so the parent does not have to simulate the system mentally.

**Size.** One composed view and a line on an existing screen. The smallest item in this list and
arguably the highest leverage per hour.

**What would make it a bad idea.** The number is a ceiling, not a forecast — nobody does every
scheduled Oppdrag every week — and a ceiling that reads as a prediction will either alarm a parent or
be dismissed as noise. The phrasing has to be honest about that ("at most", "if everything got
done"), and honest phrasing makes it less useful as a budget. If the household would rather see
*actual* weekly spend, that number already exists as a sum over settlements and is a different
feature with a different risk profile: a running total of what a child cost this month is one
sentence away from being said out loud in front of her.

---

## 5. From the week's dinners to the shopping list

**What it is.** The Kitchen week already knows what the household means to eat. Planning already has
lists. Nothing connects them, so somebody plans five dinners and then types the shopping by hand from
memory. Add one action: **put this week's planned dinners onto a list** — one line per dish, the
dish's name as the line title and its ingredient note as the line's note.

**Why it earns its place.** [`../design/CALENDAR.md`](../design/CALENDAR.md) names the failure point
of this whole category precisely, and it is not the grid: *"It is manual entry."*
[`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) makes the same argument for lists — the module is
"the half of the app that is still running in March". Meal planning and the shopping list are the two
things a Norwegian household with a seven-year-old actually does every single week, and Varde makes
them twice.

The fit with the existing model is unusually clean, which is the strongest argument for it. A list
line is already `(ItemTitle, Quantity, Note)` with `Quantity` deliberately free text and `Note`
deliberately holding "the context that makes an instruction transferable". A dish is already
`(Name, IngredientNote)`. Nothing new has to be invented; the two shapes line up.

**Modules and slices.**

| Piece | Type | Note |
|---|---|---|
| `Kitchen/Shopping` | composed view | Reads `PlannedMeal` + `Dish` for a week, returns the proposed lines. Pure composition across two read models in one module — no coupling, deletable, the same discipline `Calendar/Agenda` uses across three. |
| `Planning/Lists/AddItem` | state change | Reused as-is, one call per line, exactly as `Lists/Clear` fans out today. **No new command needed** if the frontend drives it; a `Lists/AddFromWeek` slice buys provenance in the log and is the reversible-later choice. |

**ADRs and invariants.** None touched. Crucially it does **not** create the plan-adherence link
`domain.md` forbids and `KITCHEN.md` §6.4 keeps blocked: this reads *plans*, produces a shopping
list, and writes nothing back to Kitchen. No making is ever linked to a plan.

**Size.** One composed view plus frontend, if the client drives `AddItem`. One extra slice if the
household wants the log to record that seven lines arrived together because of the meal plan — and
`HOUSEHOLD.md` already argues that "seven lines leaving together because the shopping came home is a
different fact", so the symmetric argument for arrival is available.

**What would make it a bad idea.** The honest one: **the ingredient note is prose, not a list.**
"torsk, makaroni, melk, smør, hvetemel, revet ost, egg" as a single line's note produces a shopping
list with five paragraphs on it. The fix that seems obvious — parse it, or make ingredients
structured — is precisely the seam [`../design/KITCHEN.md`](../design/KITCHEN.md) §5 refuses to open:
the ingredient note is not editable specifically because "an edit command for it is also the exact
seam a full recipe editor grows out of, which is out of scope by decision, not by accident."

So the version worth building is the modest one — a line per *dish*, with the note attached, that a
person then edits down in the shop. That is still strictly better than typing five dish names from
memory, and it does not touch the recipe question. If it turns out the household wants ingredients on
separate lines, that is a decision about whether Kitchen becomes a recipe book, and it belongs in
KITCHEN.md's §6, not in this feature.

---

## 6. A starter household

**What it is.** A real household's first hour in the app is currently: define nine chores, price
them, pick weekday masks, choose unlock levels that pace correctly, and offer five rewards — from an
empty screen, with no examples. Ship an adoptable starting point: a set of Norwegian chores spread
across the unlock ladder and a small reward catalogue, which the household **adopts and then edits**,
one command, before anything else exists.

**Why it earns its place.** Parent authoring effort is the failure mode with the most first-hand
evidence behind it in the prior research, and D1 makes Varde *more* exposed to it than the model it
replaced, in its own words:

> The elegant one-formula pricing model is gone, and a parent now authors the ladder by hand. That
> authoring is real parent effort, and parent effort is the single biggest killer of apps in this
> category.

Nothing has been done about that since. `NEURODIVERGENCE.md` §3.11.5 proposes "same as" duplication,
which helps with the *tenth* chore and not with the first. And §3.11 is blunt that the app dies when
the adult's executive-function budget runs out, not when the child gets bored.

The unusual thing about this opportunity is that **the content already exists and is good.**
`Development/SeedContent.cs` holds nine chores tuned so the ladder demonstrably works, four plikter
and five oppdrag chosen to illustrate the D2 sorting test, a five-item catalogue with one of each
`RewardKind`, and a 300 kr LEGO-sett deliberately priced at about three months of saving. Its
`<remarks>` explain the arithmetic. That is a starter household written by somebody who thought hard
about it, currently reachable only in a Development container.

**Modules and slices.** One state-change slice, Administrator-only, refused once any chore exists —
`Household/Adopt` or `Chores/AdoptStarter`. It fans out into ordinary `Define` and `Offer` events, so
nothing about the resulting household is special or marked, and every one of them is editable
afterwards like any other. The starter content moves from `Development/` to a place a Release build
keeps.

**ADRs and invariants.** D1 (the ladder is authored — this authors a first draft of it), D2 (the
starter split is the sorting test made concrete, which is the best possible way to teach it). The
one to watch is `NEURODIVERGENCE.md` §6.2: a starter catalogue is where "chores for conduct" would
enter if anybody wrote one, and it is also the cheapest place to demonstrate the *right* shape — the
seed's titles are already concrete physical outcomes.

**Size.** One slice, plus moving content and writing the Norwegian for a second language. The
per-chore picture from opportunity 3 would ship with it for free.

**What would make it a bad idea.** A starter household is a set of opinions about somebody else's
family — what a seven-year-old should be responsible for, what a bathroom clean is worth — and prices
that are wrong for a household are worse than a blank screen, because they get adopted unexamined and
then argued about six weeks later. It is also a maintenance surface: it will drift out of step with
the ladder maths the first time `Levelling` is retuned. The mitigation for both is that adoption is
one command producing ordinary editable events, and that the screen should present it as a draft to
change rather than as a recommendation.

---

## 7. Graduating a chore

**What it is.** A way to say **"you do not need this on the board any more"** — a chore leaving a
member's day because it has become automatic, recorded as a positive fact and marked as an
achievement, distinct from the parent retiring a chore for household reasons.

**Why it earns its place.** [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)
already names this and it was never built:

> It doubles as the fading mechanism the token-economy literature says to ship in v1. When a plikt
> becomes automatic, it *graduates off the board* with a small ceremony — *"å pusse tenner er bare
> noe du gjør nå"* — which is the win condition, not churn.

The model's only exit is `Chores/Retire`, whose event carries nothing and whose doc comment is
entirely about bookkeeping: history stays valid, kroner stay owed. That is right for "we do not do
this any more". It is exactly wrong for "she has outgrown it": the card vanishes, nothing is said,
and the child's reading of a card disappearing without explanation is the one
`NEURODIVERGENCE.md` §3.5.4 warns about — *"a change nobody announced is worse than a change nobody
made."*

There is a second reason, and it is about what the app is *for*. The prior research's closing line is
that the success condition is the app becoming unnecessary for any given chore. Right now the app has
no vocabulary for its own success. Everything it can say about a chore is either "due", "done" or
"gone".

**Modules and slices.** One state change on the chore's stream — `Chores/Graduate` →
`ChoreGraduated`, parent-only. `Chores/Board` drops it from tomorrow's board; `Chores/Catalog` shows
it as graduated rather than retired; the member's profile keeps it as something achieved.

**ADRs and invariants.** D1 (this is the mechanism D1 names), D3 (this must be a permanent, never
revocable positive record — it is the badge-shaped thing the app currently lacks, and a badge that
can be taken back is a punishment). The design question that has to be settled first, and it is not
small: **is graduation a fact about a chore or about a member?** A chore assigned to Emily graduates
for Emily. A chore open to anyone graduates for the household, which is just retirement. My reading
is that graduation should only be offered for a chore with a named owner, and that this is the honest
constraint rather than a limitation.

**Size.** One slice, if the owner-scoped reading is accepted. A module-sized problem if it has to
work per member for unowned chores — which is another reason opportunity 1's explicit `Assignment`
concept is worth having first.

**What would make it a bad idea.** Graduation is a judgement about a person made by a parent through
software, which is uncomfortably close to the quality scoring D3 forbids — "you are good enough at
this now" is an evaluation even when it is a nice one. It can also be experienced as a loss: a plikt
that graduated is experience she no longer earns, and for a child who likes the number going up, the
ceremony is a pay cut with a party. Both are real. The mitigation is that graduation must be
something the household *agrees* out loud and the parent then records, never something the app
proposes — and it should never be automatic, which rules out the version everybody will suggest
("graduate after 30 consecutive days"), that being a streak wearing a hat and against
[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md).

---

## 8. A savings goal that only fills

**What it is.** A member commits to one catalogue item as the thing they are saving for, and the
progress bar toward it measures **what they have earned since committing**, not what is currently
left in their balance. The bar only ever fills.

**Why it earns its place.** There is a concrete, live consequence in shipped code.
`Rewards/Showcase/Showcase.cs:180` computes `ProgressTowards` as `spendable / price`, where
`spendable` is `MemberStanding.Owed()` — earned minus paid out minus claimed. So the moment a parent
hands Emily coins on Saturday, the LEGO bar goes backwards. Buy a 15 kr *skjermtid* and it goes
backwards again. The seed puts her at 55 kr against a 300 kr LEGO-sett and calls the resulting 18%
bar "the honest shape of the only part of this model that teaches anything about money" — which is
true of the bar at rest, and not true of the bar over time.

That collides with the product's own constitution. `domain.md`'s first deliberate absence is that
**nothing in this app can decrease**, and `NAMING.md` makes the same point as the reason for the
product's name: *"nobody takes a stone off a cairn."* A bar on a child's screen that shrinks when she
is paid is the one place in the app where a stone comes off — and it is worse than a bare number
going down, because a bar toward a named object is the thing she has attached the wanting to.

**Modules and slices.**

| Piece | Type | Note |
|---|---|---|
| `Rewards/Aim` | state change | `SavingsGoalChosen(RewardId, EarnedAtStart)` on the member's stream. Stamping the total earned at the moment of committing is what makes the denominator monotonic — the same "copy what it was worth at the time" discipline `ChoreCompleted` uses. |
| `Rewards/Showcase` | composed view | Progress toward the aimed-at goal becomes `(TotalEarned − EarnedAtStart) / price`, clamped. The affordability figure stays exactly as it is: what she can *claim* today is still governed by `Owed()`, and that must not change. |

**ADRs and invariants.** D3 directly — this is the fix, not a risk to it. D8 is untouched; nothing
moves. It sits alongside the split allocations (`Bruke`/`Spare`) that
[D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) records as not built, but it is not the
same feature and is much smaller: a split is an allocation rule applied at settlement, this is a
statement of intent with a bar.

**Size.** One state-change slice and a change to one existing computation.

**What would make it a bad idea.** Two numbers over one pot of money is exactly the shape
`domain.md` warns about under **one balance, not two**: "two balances over one pot of money
eventually disagree, and the disagreement surfaces as a child being told she can afford something she
cannot." That risk is real here and the design has to be explicit that the aim bar is a **record of
progress**, never an entitlement — the claim validator keeps reading `Owed()` and nothing else. A
full bar next to a refused claim ("you have saved 300 kr but spent some of it") is a genuinely bad
moment and the copy has to handle it. Second, committing to a goal is itself a small demand, and one
you can be wrong about; it has to be changeable at no cost, which means re-stamping the baseline and
losing the old bar — which is, awkwardly, a decrease. The least-bad answer is probably that changing
your aim starts a new bar and never rewinds an old one.

---

## Three that are smaller than a slice

**A rationale line on a chore.** One field: what the chore is *for*, in the household's language —
«Så vi kan spise sammen ved bordet». It belongs on the `Chores/Describe` command
`NEURODIVERGENCE.md` §5.2 already specifies (which replaces `Steps`, `DoneLooksLike` and `FirstMove`
at once), so it is a fourth field on a command that does not exist yet rather than a new slice.

This is the best-evidenced item in this document per character of code. Joussemet, Landry & Koestner
(2008), *Canadian Psychology* 49(3):194–200, DOI [10.1037/a0012754](https://doi.org/10.1037/a0012754)
— **a review article, not an experiment** — states the operationalisation of autonomy support used
across this literature, and I read the paper rather than the abstract
(<https://selfdeterminationtheory.org/SDT/documents/2008_JoussemetLandryKoestner_CanPsych.pdf>):

> Autonomy support was operationalized in terms of four ingredients: (1) providing rationale and
> explanation for behavioural requests; (2) recognising the feelings and perspective of the child;
> (3) offering choices and encouraging initiative; (4) minimising the use of controlling techniques.

The same page makes the point that decides where it applies: *"when the targeted tasks are not
inherently enjoyable (e.g., clean-up, homework) and internalization needs to take place, supporting
children's autonomy takes a more proactive form."* That is precisely a plikt. Varde already ships
ingredients (2), (3) and (4) — D10's free decline, `NEURODIVERGENCE.md` §3.7's choice of order and
§3.1's declarative phrasing. Ingredient (1) is the one with no field.

⚠️ **What I did not verify:** the underlying experimental work the review points to is Koestner,
Ryan, Bernieri & Holt (1984), *Journal of Personality* 52:233–248. I have not read it and cannot
state its sample size or design. Treat the claim as "this is how the SDT parenting literature defines
autonomy support", not as "an experiment showed rationales work on seven-year-olds".

**«Velge middag på lørdag» should actually plan the meal.** It is already on the seeded catalogue at
20 kr. When Emily claims it, the honest next step is that she picks a dish from `Kitchen/Registry` and
it lands on Saturday. `Kitchen/Plan` is parents-only today, and `KITCHEN.md` §6.5 leaves "a child
recording what was made" blocked — but that is a different question from a child exercising a reward
she paid for. One claimed reward granting one `Plan` is a small, contained slice and it is the only
place in the app where a reward *happens* rather than being promised.

**Map the iCalendar feed.** `Calendar/Ics/IcsEndpoints.cs` is written, specified and unmapped.
[`../design/CALENDAR.md`](../design/CALENDAR.md) §5.1 says the fix is one line in `Program.cs`, calls
subscribe-out "the largest reduction in typing this module can offer", and records that it was left
undone only because `Program.cs` was out of scope. Listed here because it is the only item in this
document that costs a line and delivers a whole feature — and because a subscribed phone gives the
household calendar reminders for free, which §5.5 correctly argues is a good reason to build no
notification at all.

---

## Considered and set aside

Written down so the next pass does not re-file them.

| Idea | Why not |
|---|---|
| **A child proposing an Oppdrag** — "can I wash the car for 15 kr?" | It is the *"hva får jeg for det?"* reflex given a button. The whole D2 architecture exists to keep belonging to a family from becoming a series of negotiated transactions, and this is the negotiation surface. The prior research's rule stands: only pre-agreed, listed items earn anything. Related evidence: Warneken & Tomasello (2008), <https://pubmed.ncbi.nlm.nih.gov/18999339/> — 20-month-olds given a material reward for helping subsequently helped less than those given praise or nothing. **I did not re-trace its sample size or design**; it is cited here as the prior research traced it. |
| **A shared household goal everyone fills together** | Attractive — relatedness is the one SDT need Varde serves least directly — but it is a reward announced in advance in exchange for work, which is mechanism 2 of `NEURODIVERGENCE.md` §2.4 ("the reward is never the reason offered") and the one thing that turns a record into a price. A non-contingent household savings jar survives the objection and is much weaker as a feature. Worth raising with the owner rather than building. |
| **A "this one's boring" tap** | Suggested in the prior research and genuinely autonomy-supportive, but it is a per-member-per-chore signal one `GROUP BY` from being a compliance metric, which is the failure [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) went to structural lengths to make unrepresentable. If it is ever built it must use `MemberSetAside`'s exact storage shape — one entry per chore holding a latest state, never a row per tap — and even then D10's author should rule on it. |
| **Presence — "who is home?"** | In the prior research's Phase 2. Needs device or network presence detection, which is a new class of infrastructure on a LAN box, and it is a surveillance surface pointed at the household's own members. Nothing has asked for it. |
| **Backup and export** | I went looking for this gap and it is closed. [`../../deploy/README.md`](../../deploy/README.md) has a nightly `mongodump`, retention, a pre-deploy snapshot and a written restore procedure — and because Chronicle stores its events in the same MongoDB instance, the dump covers the event log and not only the read models. Nothing to propose. |
| **A mood or wellbeing check-in, adaptive difficulty, trend charts, streak repair, countdown timers** | All explicitly forbidden by `NEURODIVERGENCE.md` §6 with the harm named. Listed only so nobody re-derives them as new. |

---

## What I did not verify

- **Nothing in this document was run.** Every claim about current behaviour is a claim about source I
  read. The one that most deserves a live check is opportunity 1's double payment on an unassigned
  chore, and the repository's own history — a duplicate-completion defect that survived two "fixed"
  reports and every spec — is the reason to insist on that.
- **No mutation testing.** Where I say a rule is absent I mean I could not find it in the code path;
  I did not plant a defect and watch a gate stay green.
- **The Norwegian *ukelønn* figures** referenced under opportunity 4 (OBOS/YouGov at 50 kr/week for
  ages 7–9; Ukelønn.no's aggregate at 20–30 kr for 6–8; DNB/Ipsos on 62% receiving and about 4 in 10
  having tasks attached) come from [`a9beb3ccd97fb6cdd.md`](a9beb3ccd97fb6cdd.md). **I did not
  re-trace the underlying surveys**, and the prior report does not give direct URLs for them. Before
  any of those numbers is load-bearing in a ruling, trace them.
- **`speechSynthesis` with an nb-NO voice has not been tested on the household's tablet**, and the
  feature in opportunity 3 is worth nothing without it.
- **The Koestner et al. (1984) experiment** behind the rationale citation was not read. See the note
  there.
- **Frontend coverage** was surveyed by file listing, not by running the app. Kitchen, Planning,
  Calendar, Routines and Notifications have no `.tsx` at all, which is recorded in
  [`../SESSION_HANDOVER.md`](../SESSION_HANDOVER.md) §6 and is a larger body of work than anything
  proposed here.
