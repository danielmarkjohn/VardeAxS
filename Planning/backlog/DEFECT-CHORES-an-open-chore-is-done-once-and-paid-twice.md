# An open chore is one job and two payments the day a second child exists

🟠 **Nothing stops two members completing the same open chore on the same day, and both being paid
in full.** `Vaske bilen`, open to anyone, 15 kr: two children, one washed car, 30 kr owed.

⚠️ Dormant today — there is one child. It arrives fully formed the day there are two, which is the
day nobody is watching for it.

## What is actually true

Traced by reading; see *Verify by* for the mutation that settles it.

- `Chores/Board/Board.cs` puts a chore on a member's board when
  `chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet`. An open chore is therefore
  on **every** member's board, every day its schedule includes.
- `Chores/Complete/Complete.cs` — `CompleteValidator` is constructed with
  `MemberCompletionLog completionLog`, injected by the command's event source id, which is **the
  acting member's**. The once-a-day rule is `!completionLog.HasCompleted(command.ChoreId, today)`.
  It is a fact about one person's day, and that is the right shape for the rule it was written for.
- There is no rule, anywhere, about anybody else's day.
- `ChoreCompleted` lands on the completing member's stream, carrying the reward as it stood. Both
  copies are valid, both feed `MemberStanding.TotalEarned`, and both appear in
  `PayoutQueueEntry.Unsettled` as separate line items with the same title and the same date.

So the app's model of an open chore is **"a duty every member owes individually"**, and it is used
for both that and **"a job the household needs done once"**. Those are different things and the
model cannot tell them apart.

`Rydde stua`, Plikt, open to anyone, both children tidy, both earn 6 experience — correct, and the
whole point of an open chore. `Vaske bilen`, Oppdrag, open to anyone — one car. The model treats
them identically.

## Why it earns its place

**The concrete situation.** Saturday. The Oppdrag «Vaske bilen» is on the board at 15 kr, open,
because a parent did not want to decide in advance which child would feel like it. The nine-year-old
does it at eleven. The seven-year-old, who did not see her do it, taps the card at two — the card is
still on her board, because the board is composed per member and hers knows nothing about her
sister's morning. The app credits her 15 kr, tells her she earned it, and puts it in the payout
queue.

There is now no good outcome. Paying twice for one car is the household deciding the app is
unreliable. **Not** paying is a parent explaining to a seven-year-old that the number the app showed
her was wrong — and [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) says the queue is
*"the only thing standing between a child earning something and actually receiving it — if it is not
in front of a parent, the promise quietly breaks, which is worse for trust than not having
promised."* A promise the app makes and then withdraws is worse still, and there is no event that can
withdraw it: [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) means there is no
deduction, by construction. The only available repair is a parent silently paying less than the queue
says, which is the exact failure the queue exists to prevent.

**And the second, quieter harm:** whoever gets there first is paid and whoever does not is not, which
is a race between siblings for money. Nothing in the app announces it as a race — but a card that
pays the first tapper is a race whether or not it is labelled one, and cross-sibling competition is
the one thing `domain.md` refuses absolutely.

## What it is

**One boolean on the chore definition**, set by the parent who already knows the answer:

| `ChoreDefinition.IsSharedWork` | Meaning | Behaviour |
|---|---|---|
| `false` *(default)* | Everybody's, individually | Today's behaviour, unchanged. Both children make their own beds and both earn. |
| `true` | One job, once a day, whoever gets to it | Completed by anybody, it leaves **everybody's** board for the day and cannot be completed again by anyone. |

Named for the household's question — *is this one job or everybody's job?* — and not for the
mechanism. The form asks it in one line beside the assignee field, where the parent is already
deciding whose work this is.

**A defensible default matters more than the flag.** `false` preserves exactly today's behaviour, so
landing this changes nothing until a parent ticks it. The tempting default — infer it from
`ChoreKind`, since an Oppdrag is usually one job and a Plikt usually is not — is wrong: «Tømme
oppvaskmaskinen» is a Plikt and there is one dishwasher.

## What it touches

| Rule | Consistent? |
|---|---|
| [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) | Yes. This is orthogonal to kind, and deliberately not derived from it. |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases, nothing compares | Yes, **and it is what makes the fix necessary rather than optional**: with no deduction event, an over-credit is permanent. Prevention is the only available correctness mechanism. |
| [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) — a chore leaves today's board when set aside | The precedent for a card disappearing already exists and is already argued. The difference is that a decline is *your* action; a shared chore vanishing is *somebody else's*, and that is a real UX cost — see the honest section. |
| [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) — locked teasers | Unaffected. A shared chore that is done today is gone from today's board; a locked one was never on it. |
| `slice.md` — uniqueness is a Chronicle `IConstraint`, never a validator read | **This is the hard part.** See below. |

### Where the guard actually goes, honestly

`slice.md` is explicit: *"Uniqueness is a Chronicle `IConstraint`, never a validator read — a
validator reads before the append and two requests can both pass it."* That is exactly this rule.
The uniqueness key here is **(`ChoreId`, `CompletedOn`) across every member's stream**, and the one
worked example in the tree, `UniqueMemberNameConstraint`, is a single-property `.Unique(...)` on one
event property.

**Whether `IConstraintBuilder` supports a composite key is not known here and must be settled before
this is sized.** If it does, the constraint is the whole fix and it holds under a race. If it does
not, the fallback is a validator reading every `MemberCompletionLog` through `IReadModels` — the
pattern `ClaimValidator` already uses for a differently-keyed read model — with a race window of
milliseconds in a household of four people who are standing in the same room. That is a real
weakening of a money rule and it should be recorded as one, not glossed.

## Which module and which slices

**Chores.**

| Slice | Type | What changes |
|---|---|---|
| `Chores/Define` | state change | `Define` and `ChoreDefined` gain `bool IsSharedWork` |
| `Chores/Catalog` | state view | `ChoreDefinition` carries it |
| `Chores/Complete` | state change | a constraint (or a validator rule) refusing a second completion of shared work on the same day, by anybody; message key `Complete_AlreadyDoneByAnother` |
| `Chores/Board` | composed view | a shared chore completed by anybody today is off everybody's board — **except the person who did it**, who still sees it under the done divider, because `Board.cs` already rules that done cards sink rather than vanish |

`ChoreCompleted` is unchanged. The completion is still a fact about one person's day; what changed is
who else may append one.

## The second half: one ladder, two ages — a question for the owner

Not a defect, and not proposed here. Stated because it arrives on the same day.

`UnlocksAt` is a property of the **chore**, so it is one ladder for the whole household. A nine-year-old
and a four-year-old climbing the same ladder means either the four-year-old sees work she cannot do,
or the nine-year-old's board is set for a four-year-old. The only way out with today's model is to
define every chore twice, once per child, with different unlock levels — which **doubles the
catalogue and doubles every future edit**, and parent effort is the thing
[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) already names as its own
biggest cost and the research names as failure mode #3.

The alternative shape the original research recommends is per-member availability — *"difficulty is
authored per-child… store difficulty on the Assignment, not the ChoreDefinition"*
([`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §3.6). That does
**not** contradict D1 — levels would still gate availability and still never touch price — but it is a
new concept between chore and member, and it is the kind of change that should be made once, on
purpose, when the second child actually exists and their real levels can be looked at.

**The question, stated so it can be answered in one sitting:** *when there are two children of
different ages, does a chore have one unlock level or one per member?* Nothing should be built for it
until that is answered.

## What is owed

Scoped to the defect half only.

**Done when:** a chore can be marked as one job rather than everybody's job; a second completion of
such a chore on the same day is refused whoever attempts it; the refusal is a localized validation
message rather than a 500; and unmarked chores behave exactly as they do today.

**Verify by:**
- **First, the mutation that proves the finding:** a spec in which two different members complete the
  same open chore on the same day, asserting both are accepted and both earn. It passes today. That
  is the record.
- `Source/Varde/Chores/Complete/when_completing_a_chore/and_a_sibling_already_did_this_shared_chore_today.cs`
  — refused, with `ChoresMessages.Complete_AlreadyDoneByAnother`.
- `…/and_a_sibling_already_did_this_ordinary_chore_today.cs` — **accepted.** The regression guard for
  the fix leaking into the default and quietly halving what a household of two children earns.
- `…/and_the_same_member_does_it_twice.cs` — still refused by the existing rule; nothing about that
  rule may be removed on the grounds that the new one covers it, because the two are keyed differently.
- `Source/Varde/Chores/Board/for_boardState/when_building_the_board/and_a_shared_chore_was_done_by_somebody_else.cs`
  — absent from this member's board.
- `…/and_a_shared_chore_was_done_by_this_member.cs` — present, under the done divider.
- If the constraint route is taken: assert it **by name**, the way
  `UniqueMemberNameConstraint.Name` is asserted, rather than by message.

**Size by:** one changed state-change slice for the flag, one changed state view, one constraint or
validator rule on `Chores/Complete`, one changed composed view. Three slices touched, none new.

## What would make this a bad idea

- **A card vanishing because somebody else tapped it is a bad moment for a child**, and there is no
  version of this that avoids it. She walks up, the card was there this morning, it is gone, and the
  app cannot tell her why without naming her sister — which is the comparison the whole product
  refuses. The least-bad copy is about the work («Denne er gjort i dag») and it is still a
  disappointment the app caused.
- **It is a flag on the form to prevent a thing that has never happened.** There is one child. Every
  field added to the chore form is charged against the surface where this app actually dies, and a
  flag whose default is "no change" is the easiest kind to add and the easiest to never tick.
- **The constraint may not be expressible**, in which case the fix is a validator read that
  `slice.md` explicitly warns against for exactly this class of rule. Shipping that and calling the
  problem solved would be worse than shipping nothing, because the next reader will believe it holds.
- **A household of two might simply want the race.** "First one to the car gets the fifteen kroner"
  is a thing some families would cheerfully run. This record assumes they would not, on the strength
  of the sibling-comparison evidence (parental differential treatment and sibling outcomes —
  <https://pmc.ncbi.nlm.nih.gov/articles/PMC6329658/>, a review rather than a trial), and the
  household is entitled to disagree.
