# A chore that has stood on the board for a month without once being done is news about the chore

🟡 **The catalogue has no way to tell a parent which chores are dead.** Show it — **about the chore,
never about the person**, on the parent's surface only, as a fact and not as a rate.

⚠️ This is the one record here that walks straight up to
[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) and `NEURODIVERGENCE.md` §6.4.
Most of it is about where the line is.

## What it is

A parent-only composed view over the chore catalogue: chores that have been **available** on
somebody's board on every scheduled day for four weeks and have **never once** been completed by
anybody.

Rendered in the chore catalogue, phrased about the chore:

> «Denne har stått på tavla i fire uker uten å bli gjort.»
> *"This has been on the board for four weeks without being done."*

Not a number. Not a percentage. Not a member's name. Not a history. A boolean on a chore, computed
at read time from facts that already exist, and stored nowhere.

## The line, stated before the feature

The difference between this and a compliance metric is not a matter of tone, and it is not
protected by good intentions. It is protected by **the shape of the value**:

| This | Not this |
|---|---|
| **Zero completions in four weeks** — a binary | A completion rate, a percentage, a fraction, "done 3 of 12 times" |
| Keyed on the **chore** | Keyed on the member |
| Computed at read time, stored nowhere | A projection anyone can trend |
| One threshold, one boolean, no history | A series, a chart, a "getting worse" |
| Phrased about the chore | Phrased about the person, or with the person's name first |
| On the chore-catalogue screen a parent opens to do maintenance | On the board, on the family view, or on anything a child sees |

**Why the binary is the whole design.** A rate creates a baseline; a baseline creates a deviation;
a deviation gets used in an argument — `NEURODIVERGENCE.md` §6.4, and `HOUSEHOLD.md` §4 makes the
identical case for adults: *"a measurement of housework between cohabiting adults gets used in an
argument. Not maybe, not eventually — it is what such numbers are for."* A rate is also **wrong as a
signal**: a drop during a burnout period is a loss of capability
(Raymaker et al. 2020, community-based participatory research defining autistic burnout with **loss
of skills** as its core feature — <https://doi.org/10.1089/aut.2019.0079>), and a chart will present
it as a decline in effort.

"Never once, by anybody, in four weeks" cannot be trended into anything, because it has two states
and one of them is the ordinary one. It is the same design move `MemberSetAside` already makes for
declines under [D10](../Decisions/DECIDED-D10-a-decline-is-free.md): *the count is not merely absent;
it is unrepresentable without a new projection.*

## Why it earns its place

**The concrete situation.** In August a parent defined «Tørke av kjøkkenbenken» on school days,
6 experience, Plikt. It is now October. It has never been done. Not once. What the household
believes is happening is that Emily is ignoring it. What is actually happening is one of:

- she does not know what "tørke av" means as an instruction and the card gives her no way to find out;
- the bench is above her reach at the point in the evening it needs doing;
- nobody ever agreed to it — it was typed into a form on a Sunday and never discussed;
- it is scheduled for a slot that is already full;
- it is simply not a chore, and the household does it without noticing.

Every one of those is a defect in the chore. **None of them is a defect in the child**, and the app
currently gives the parent no way to see the difference — because it correctly records nothing about
non-completion. `NEURODIVERGENCE.md` §3.8 makes exactly this the one sanctioned exception, and the
reason is the one above: *"usually it is priced wrong, described wrong, or was never actually agreed
to."*

The second reason is the catalogue-maintenance one. The unlock ladder's stated cost, in
[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md), is that *"a parent now
authors the ladder by hand. That authoring is real parent effort, and parent effort is the single
biggest killer of apps in this category."* Authoring has an inverse — **retiring** — and there is
currently no signal at all telling a parent which of thirty chores is worth their Sunday. A board
that only ever grows is a board that becomes a wall of things nobody does, and at that point the
child stops reading it, which is the actual death of the product.

## What it touches

| Rule | Consistent? |
|---|---|
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — no "missed" or "overdue" flag on a child-facing surface | Yes, **conditionally**: parent surface only, enforced by `[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]` on the query, the same way `PayoutQueueEntry.Outstanding` is. |
| [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) — a decline records nothing countable | **Yes, and it must never read `MemberSetAside`.** A chore set aside is not a chore not done, the two must never be summed, and D10's scope section forbids "a parent-facing list of what anyone declined". This view reads completions and the schedule, and nothing else. |
| `domain.md` — nothing ranks one member against another | Yes. There is no member in the output. |
| `NEURODIVERGENCE.md` §6.13 — no compliance score for a parent's eyes | **This is the invariant most at risk.** §6.13 exists because somebody will propose a private performance record "just to keep an eye on things". The defence is that the output names no member and carries no quantity — if either changes, this record has become §6.13. |
| `Chores/Board` — *"there is deliberately no state for 'not done'"* | Yes. Nothing here reaches the board. The board's `<remarks>` should gain a sentence pointing here, so the next reader knows the exception exists and where it is allowed to live. |

## Which module and which slices

**Chores.** One new composed view, no new event, nothing stored.

| Slice | Type | What it does |
|---|---|---|
| `Chores/Upkeep` *(new)* | composed view | `StaleChore(ChoreId, ChoreTitle Title, bool HasNeverBeenDone)` composed at the query edge from `ChoreDefinition`, every `MemberCompletionLog`, and `IHouseholdClock` |
| `Chores/Catalog/ChoresView.tsx` | React | one line under the affected chore, with the retire and adjust actions already beside it |

Composition rules that are load-bearing rather than incidental:

- **`IReadModels.GetInstances<T>()`, never an injected `IMongoCollection<T>`** — `slice.md`
  invariant 11. A one-shot `Find` through an Arc-injected collection resolves against the default
  namespace and returns nothing at all, with no error.
- **A chore nobody could reach does not count.** A chore whose `UnlocksAt` is above every member's
  level has never been on anybody's board; it is a locked teaser, and calling it stale would tell a
  parent to retire the top of their own ladder. Filter through
  `UnlockLadder.IsUnlocked(level, chore.UnlocksAt, levelsInPlay)` for at least one member.
- **A chore younger than the threshold does not count**, and neither does a retired one.
- `Upkeep.WeeksWithoutBeingDone = 4` is a named `const` with a doc comment saying why four and not
  another number — four weeks is roughly the point at which "we have not got round to it" stops
  being the likely explanation, and it is a full month of every scheduled day. `csharp.md` requires
  the named constant; the reason for the number is the part that has to be written down.

## What is owed

**Done when:** the chore-management screen marks chores that have been available and never completed
for four weeks; the marking names no member and carries no count; no child-facing surface can reach
it; and a chore that has been done even once, ever, is never marked.

**Verify by:**
- `Source/Varde/Chores/Upkeep/for_staleChores/when_a_chore_has_never_been_done/and_four_weeks_have_passed.cs`
  — marked.
- `…/and_it_was_done_once_three_weeks_ago.cs` — **not** marked. This is the spec that pins the binary:
  it goes red the moment somebody turns the rule into a rate, which is the change this record most
  expects somebody to make in good faith.
- `…/and_nobody_has_levelled_far_enough_to_see_it.cs` — not marked.
- `…/and_it_was_defined_last_week.cs` — not marked.
- `…/and_it_was_set_aside_every_day.cs` — **not marked**, and asserted explicitly. A chore somebody
  actively declined every day is the case where reading `MemberSetAside` would feel most helpful and
  would most clearly violate D10.
- `Source/Varde/Chores/Upkeep/when_deciding_what_leaves_the_server/` — the returned shape carries no
  `MemberId` and no integer. Pin the property list, the way
  `Household/Members/Listing/for_Member/when_deciding_what_leaves_the_server` already does, so a
  member id cannot be added quietly.
- **A mutation:** add `[Roles(nameof(MemberRole.Child))]` to the query and confirm a spec goes red.
  If none does, the parent-only guarantee is a comment.

**Size by:** one new composed-view slice, one changed React view, two locale keys. No event, no
projection, no stored state.

## What would make this a bad idea

- **With one child, "nobody has done it" and "Emily has not done it" are the same sentence.** This is
  the weakest point in the whole record and it does not have a technical answer. The mitigation is
  entirely in the phrasing and the placement — the chore's name first, on a screen about chores, with
  a retire button next to it — and phrasing is a convention that erodes. A household of one child
  should be honest that the anonymity is nominal.
- **It is one hop from the thing it is not.** Every increment is reasonable in isolation: first the
  boolean, then "3 of 12 school days" because a parent asks how bad it is, then per-member because
  there are two children now, then a sparkline. The end state is §6.13, and nobody will have decided
  to build it. If this ships, the property list spec is the mechanism, not the prose.
- **The signal may be the wrong one.** A chore that is never done might be perfectly well specified
  and simply low priority, and retiring it on the app's say-so removes something the household
  actually wanted. The output must read as *a question to ask*, never as *a recommendation to retire*.
- **A parent already knows.** They live in the house. The strongest version of the counter-argument
  is `HOUSEHOLD.md`'s: *"if the household wants to know who bought the milk, they ask."* The reason
  this survives that objection and a decline count does not is that a parent genuinely cannot see
  "this specific card has been ignored for a month" among thirty cards — but that is an assertion
  about attention, and it has not been checked against anybody's actual experience of the board,
  because nobody has used the board ([`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md)).
