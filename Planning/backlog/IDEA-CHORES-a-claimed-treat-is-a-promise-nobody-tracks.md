# A claimed treat discharges a debt the app tracks and creates one it does not

✅ **Fixed 2026-09-06: a claim is individually tracked until the household fulfills it.**

`ClaimId`, `MemberClaimLog`, `Grant`, `RewardGranted` and payout-queue promises are implemented.
Claims consume the balance once; Grant changes no total. A real child claim of «Filmkveld med
popcorn» appeared beside **Gjort** in the Norwegian parent queue, then left after Grant while the
ledger stayed at 43 kr. The claim-accounting, Grant-message and promise-only-queue mutations each
turned their named spec red. The final live contention run produced two accepted zero-price Claims
and eighteen exact-revision conflicts, then one accepted Grant and one conflict.

## Original findings before implementation

The diagnosis and proposal below are historical: `ClaimId`, household claim dates, `RewardGranted`
and the promise queue are implemented.

- `Rewards/Claim/Claim.cs` → `RewardClaimed(RewardId, Title, Kind, Price)` on the member's stream.
- `Progression/Standing/Standing.cs` → `TotalClaimed` is `[AddFrom<RewardClaimed>(nameof(RewardClaimed.Price))]`,
  and `Owed()` is `TotalEarned − TotalPaidOut − TotalClaimed`. `domain.md` argues that shape and the
  argument is right: _"two balances over one pot of money eventually disagree, and the disagreement
  surfaces as a child being told she can afford something she cannot."_
- `Rewards/Queue/Queue.cs` → `UnsettledFrom` sets `remainingCovered = TotalPaidOut + TotalClaimed`
  and walks completions oldest-first, dropping the ones it covers. Its comment says exactly what it
  is doing and why: _"Rewards claimed off the catalogue cover completions the same way coins do — the
  treat was the payment."_
- And then nothing. **`RewardGranted` does not exist.** No event, no read model, no query, no screen.
- `RewardClaimed` carries **no claim id**. Two filmkveld claims a month apart are two identical
  records distinguishable only by their position in the stream.

So the accounting is complete and correct in one direction and absent in the other. The app knows the
kroner left; it does not know whether the thing they were exchanged for arrived.

## Why it earns its place

**The concrete situation.** Tuesday. Emily has 47 kr waiting and spends 40 of it on «Filmkveld» from
the catalogue. She has made a real trade — `RewardKind`'s own `<remarks>` say so: _"choosing filmkveld
over a LEGO-sett is a real trade, and it is the child making it."_

Then:

- **Saturday's payout queue shows 7 kr.** Not 47. The forty are gone, correctly, because she spent
  them. But the queue's line items are the _completions_ those coins would have covered, so what a
  parent sees is a shorter list, not a line saying «Filmkveld — 40 kr». The money did not vanish; the
  _explanation_ did.
- **Nothing anywhere says the household owes a film night.** Not on the parent's surface, not on
  hers, not in the queue that exists precisely so promises do not quietly break.
- **Three weeks later** nobody can answer whether it happened. Not because anyone lied — because the
  app never had the fact.

This is the same failure [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) already reasons
about, applied to the half of the catalogue that is not money. D8's scope says the payout queue is
_"the follow-up list the whole loop depends on. If it is not in front of a parent, the promise
quietly breaks — which is worse for trust than never having promised."_ **A filmkveld is a promise
with exactly the same properties as a 40 kr debt** — deferred, physical, discharged in person by a
parent who has other things on — and it has no queue at all.

**It is also the more fragile half.** A coin owed is remembered by the child, who will mention it. A
film night is a thing that needs an evening, and an evening is what a household runs out of. The
mechanism the research identifies against parent burnout is putting the follow-up somewhere it can be
seen; here there is nowhere.

**And the numbers are bigger than they look.** `RewardKind.SavingsGoal` is documented as
_"deliberately expensive relative to a week's earnings: the point is the weeks of saving"_ — a
LEGO-sett at 300 kr. Claiming it discharges 300 kr of parental debt in one command and creates an
undocumented obligation to buy a specific toy. That is ten weeks of a seven-year-old's work,
converted into something the app cannot see.

## What it is

Three pieces, and the first is a prerequisite for the other two.

**1. `RewardClaimed` gains a `ClaimId`.** The reasoning already exists verbatim in
`Chores/Complete/Complete.cs`, about `CompletionId`: _"the same member completes the same chore on
many different days, so neither the chore nor the date alone identifies the entry."_ Identical for
claims. `ClaimId` is a `ConceptAs<Guid>`, **not** an `EventSourceId<T>` — it identifies an entry
_within_ the member's stream, exactly as `CompletionId` does, and `slice.md` calls that case out by
name.

**2. `Rewards/Grant` — a parent records that a claimed reward was actually given.** One command, one
event, `RewardGranted(ClaimId, DateOnly GrantedOn)`, on the member's stream.

⚠️ **Granting is recording, not approving.** There is no refusal, no rejection and no "not yet" state
that gates anything. `domain.md` forbids _"a parental approval step gating the reward"_, and this must
not become one by the back door: the treat was already bought, the balance already moved, and this
event says the household did what it said it would.

**3. An outstanding-promises list, beside the kroner in the payout queue.** Claims with no grant,
oldest first — the same ordering and the same argument as `Outstanding`, which already sorts by
longest-waiting.

## The read-model shape, which is not a free choice

`MemberStanding` already carries `[AddFrom<RewardClaimed>(...)]` at the root. `slice.md` invariant 8:
_"A `[ChildrenFrom<T>]` collection and a root-level `[AddFrom<T>]` of the same event type cannot live
on one read model… the collection stays empty while the root total projects correctly, and nothing
throws."_

So the list of claims **must be its own read model**, keyed on the member, exactly as
`MemberCompletionLog` is and for exactly the same reason. That precedent is not an analogy — it is
the same defect, and `Progression/Standing/CompletionLog.cs` carries a four-way reproduction of it.
In the old harness, "tidying" `MemberClaimLog` back into `MemberStanding` produced a silently empty
list and a correct-looking total. Split production models work; the combined real-kernel shape
remains explicitly unverified.

## What it touches

| Rule                                                                                                         | Consistent?                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases                   | Yes. `RewardGranted` moves no total. It is a fact about the world, not about the ledger.                                                                                                                                                                                                                                                                     |
| [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) — the app records what a parent says they settled | Yes, and this is the same pattern one step over: `RewardSettled` is a parent asserting coins changed hands; `RewardGranted` is a parent asserting the film night happened. **Name it `RewardGranted`, never `RewardDelivered` or `RewardCompleted`** — the household granted something, the app delivered nothing.                                           |
| `domain.md` — one balance, not two                                                                           | Yes, **and this is the constraint that shapes the whole design.** The promise list must never carry a kroner total that looks like a second balance. It is a list of _things_, and the money already left.                                                                                                                                                   |
| `domain.md` — no parental approval gating a reward                                                           | **The invariant most at risk.** A "pending grant" state is one product decision away from "the parent has not approved this yet". The defence is that the balance moves at claim time and never at grant time, so there is nothing for an approval to withhold. If a future change moves the balance to grant time, that change has built the approval gate. |
| `slice.md` invariant 8                                                                                       | Addressed above, and it is the reason this is two read models.                                                                                                                                                                                                                                                                                               |
| `slice.md` invariant 5 — copy onto the event what it was worth                                               | Already done by `RewardClaimed`, which copies title, kind and price. `RewardGranted` needs none of it: it points at a claim that already carries them.                                                                                                                                                                                                       |

## Which module and which slices

**Rewards.**

| Slice                      | Type          | Contents                                                                                                                                                                                                                                           |
| -------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Rewards/Claim`            | state change  | `RewardClaimed` gains `ClaimId`; `Handle` mints it with `ClaimId.New()`, as `Complete.Handle` does for `CompletionId`                                                                                                                              |
| `Rewards/Grant` _(new)_    | state change  | `Grant(MemberId, ClaimId)`, Parent/Administrator; `RewardGranted(ClaimId, DateOnly GrantedOn)`; validator refuses a claim that does not exist or is already granted                                                                                |
| `Rewards/Promises` _(new)_ | state view    | `MemberClaimLog(MemberId, IEnumerable<ClaimEntry>)` — claims are keyed by `ClaimId`; `RewardGranted` sets `GrantedOn`. The date itself is the one source of whether the promise is still open. **Its own read model**, per the shape section above |
| `Rewards/Queue`            | composed view | `PayoutQueueEntry` gains the outstanding promises beside the kroner                                                                                                                                                                                |

`Grant` carries one event-source concept (`MemberId`) and one ordinary Guid concept (`ClaimId`). Arc
therefore resolves the member stream unambiguously by convention; adding `ICanProvideEventSourceId`
would restate a choice the types already make.

## What is owed

**Done when:** every claim is individually identifiable; a parent can record that a claimed treat was
given; the payout queue shows outstanding promises next to outstanding kroner; and no balance moves
when a promise is granted.

**Verify by:**

- `Source/Varde/Rewards/Claim/when_claiming_a_reward/and_the_same_reward_is_claimed_twice.cs` — two
  distinct entries in `MemberClaimLog`. This is the spec that proves the id is real; without it two
  claims collapse and the grant points at an ambiguity.
- `Source/Varde/Rewards/Grant/when_granting_a_reward/` — `and_it_was_claimed`,
  `and_it_was_already_granted` (refused), `and_no_such_claim_exists` (refused),
  `and_a_child_tries_to_grant_their_own` (refused by `[Roles]`).
- `Source/Varde/Rewards/Promises/for_MemberClaimLog/when_a_reward_is_granted/` — the entry is marked
  and **`MemberStanding.Owed()` is unchanged**. Assert the balance explicitly; it is the assertion that
  goes red the day somebody moves the accounting to grant time.
- `Source/Varde/Rewards/Queue/for_payoutQueueState/when_a_treat_is_waiting/` — a member owed nothing
  in kroner but owed a film night still appears in the queue. Today they would not appear at all,
  because `Outstanding` filters on `standing.Owed().Value > 0`.
- **A mutation:** merge `MemberClaimLog` into `MemberStanding` and confirm the claims list comes back
  empty while the total stays right. That is invariant 8 demonstrated rather than believed, and it is
  the reason the split exists.

**Size by:** one new state-change slice, one new state view, one changed state-change slice (the id),
one changed composed view. Four slices touched, two new.

⚠️ Adding `ClaimId` to `RewardClaimed` is an event-shape change — see
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md). Cheap
today, a migration after the first real deployment.

## What would make this a bad idea

- **A promise nobody honours has no exit.** If the film night genuinely cannot happen — she is ill,
  the household's month collapsed — there is no way back. Releasing the claim would return the
  kroner, which is an _increase_ and so is permitted by D3, but it needs a command, an event and a
  decision about whether a child can be told her treat was cancelled. **This record deliberately does
  not propose one**, and that leaves a real hole: a claim is currently irreversible and this change
  makes the irreversibility visible without fixing it.
- **It could become a chore list for parents.** «Du skylder Emily en filmkveld» sitting on a screen
  is exactly the nagging surface `NEURODIVERGENCE.md` §6.6 and §3.11 argue against, and the parent it
  nags is the one whose burnout ends the app. The queue is already a list of obligations, so the
  precedent exists — but doubling its length is not free.
- **The grant may never be recorded even when the film night happens.** Then the promise list grows
  monotonically and becomes wrong, which is worse than empty, because a wrong list is one a parent
  learns to ignore and then ignores the kroner beside it too.
- **Most claims may not need it at all.** «Velge middag» is granted the same evening, in the same
  conversation, and recording it afterwards is pure ceremony. If the split is really between
  _immediate_ treats and _deferred_ ones, the honest smaller feature is a flag on the offering saying
  which kind it is — and only the deferred ones enter the promise list.
