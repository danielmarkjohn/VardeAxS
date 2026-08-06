# Nobody can be shown why the balance is 47 kr, because two of the three events have no date

🟠 **`ChoreCompleted` carries `CompletedOn`. `RewardClaimed` and `RewardSettled` carry no date at
all.** So the three facts that move a member's money cannot be put in order, and neither the parent
nor the child can be shown the arithmetic behind a number the household is meant to act on.

## What is actually true

| Event | Date on it | Effect on the balance |
|---|---|---|
| `ChoreCompleted` | ✅ `DateOnly CompletedOn` | `TotalEarned` up |
| `RewardClaimed` | ❌ none | `TotalClaimed` up — the balance goes **down** |
| `RewardSettled` | ❌ none | `TotalPaidOut` up — the balance goes **down** |

`MemberStanding.Owed()` is `TotalEarned − TotalPaidOut − TotalClaimed`, computed rather than stored,
and that is right — `csharp.md`: *"a derived number is computed, never stored… storing a derived
value creates a second thing that can disagree with the first."* The number is correct. **It is
simply unexplainable.**

What exists instead is a reconstruction. `Rewards/Queue/Queue.cs` → `UnsettledFrom` sets
`remainingCovered = TotalPaidOut + TotalClaimed` and walks the member's completions oldest-first,
dropping the ones the money covers. Its own comment is honest about what it is doing: *"Settlement is
recorded as an amount rather than as a list of chores, because a parent hands over coins, not line
items — so the queue works out which completions those coins covered rather than pretending the
parent chose."*

That is a good design and it is **a model, not a record**. The line items in the payout queue are the
app's inference about which chores the money went to, rendered indistinguishably from facts. And
because a partial settlement can land mid-completion, the queue will show `«Vaske bilen — 8 kr»` for
a chore that paid 15, with nothing on the screen explaining the eight.

Meanwhile there is no list of settlements anywhere. `RewardSettled` projects into one integer and is
never read again.

## Why it earns its place

**Two concrete conversations, one on each side.**

*The child's.* It is Saturday. Emily thinks she is owed 47 kr; the app says 7. She is not wrong about
anything — she claimed a filmkveld on Tuesday and does not connect the two. There is nothing either of
them can open. `MemberProfile` gives her `TotalEarned`, `TotalPaidOut` and `Owed` — three lifetime
totals and no events — so the only available answer is a parent's recollection, which is exactly the
authority the app was supposed to remove from the conversation. `RewardKind`'s own `<remarks>` say
what the catalogue is for: *"choosing filmkveld over a LEGO-sett is a real trade, and it is the child
making it."* A trade she cannot see the record of is not a trade she can learn from.

*The parent's.* Three weeks later: *"did I pay you last Saturday?"* The app cannot answer. Not
"answers unclearly" — it does not hold the fact. The only record of the largest recurring act of
trust in the household is an integer that went up by an unknown number of unknown payments on unknown
days.

**Why this is not a nice-to-have.** [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) is the
decision that makes it load-bearing: the app deliberately does not move money, so **the ledger is the
only thing it contributes.** Strip the record-keeping and what remains is an app that tells you a
number and asks you to trust it — which is the position the household was in before it existed. D8's
own reasoning is that keeping the transfer outside the software *"preserves the part that matters,
which is a parent and a child having the conversation."* The conversation needs something to be about.

And it is the mechanism against the failure the research puts first in the money section: every severe
complaint in the commercial category is a money complaint
([`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §1, failure mode #4).
Self-hosting removes the vendor from that; it does not remove the disagreement.

## What it is

**1. The two undated events get a household date.** `RewardClaimed` gains `ClaimedOn`,
`RewardSettled` gains `SettledOn`, both `DateOnly`, both supplied from `IHouseholdClock` in `Provide`
— exactly as `Chores/Decline` already does and exactly as `ChoreCompleted.CompletedOn` is.

`slice.md` invariant 2 says an event never carries a wall-clock stamp and that *"a business date a
person chose is a `DateOnly`"*. **A settlement is that kind of date.** A parent handing over coins is
an act on a household day — it is what a receipt says, what a payday is named after, and what the
ledger sorts by. The instant is the event context's business and stays there.

**2. A settlement log, and a claim log, as their own read models.** ⚠️ Not on `MemberStanding`:
that model already carries root-level `[AddFrom<RewardSettled>]` and `[AddFrom<RewardClaimed>]`, and
`slice.md` invariant 8 is that a `[ChildrenFrom<T>]` collection and a root `[AddFrom<T>]` of the same
event type on one model leave the collection **silently empty while the total projects correctly**.
`Progression/Standing/CompletionLog.cs` is the four-way reproduction of that defect and exists for
precisely this reason. Two new read models on the member's key, siblings of `MemberCompletionLog`.

⚠️ Whether *two different* `[ChildrenFrom<T>]` collections can share one read model is **not known
here**. Until somebody proves it, one log per event type — the conservative reading, and the cheap one
to undo.

**3. `Rewards/Ledger` — one composed view, dated, ordered, with a running balance.**

```
lør 14. mars   Utbetalt (kontant)              −50 kr      7 kr
tir 10. mars   Filmkveld                       −40 kr     57 kr
tir 10. mars   Vaske bilen                     +15 kr     97 kr
man  9. mars   Tømme oppvaskmaskinen            +0 kr     82 kr
```

Two renderings from one query: **hers** — this week, few rows, big numbers — and **theirs** — the
whole history. Same data, and that is the point: the parent and the child are looking at the same
record, which is the difference between a ledger and a report.

**The property that makes it trustworthy, and it is testable:** the running balance of the newest
entry **equals `MemberStanding.Owed()`**. If those two ever disagree, one of them is wrong and the
disagreement is visible instead of silent. That single assertion is worth more than the screen.

## What it touches

| Rule | Consistent? |
|---|---|
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases | Yes. A negative *row* is spending, never punishment — `domain.md` and the original glossary both draw that line: *"negative entries only ever represent spending, never punishment."* The rendering must never colour a claim as a loss. |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — no cross-member comparison | **Yes, conditionally.** A ledger is per member and reached from that member's own profile. There must be **no household ledger** — that is the surface `PayoutQueueEntry.Outstanding` is `[Roles(Parent, Administrator)]` to prevent. |
| [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) | Yes. The ledger records assertions a parent made; it initiates nothing. |
| `domain.md` — one balance, not two | Yes, **and the ledger is the proof of it.** A running balance that reconciles to `Owed()` is the strongest available evidence that the single-pot design holds. |
| `NEURODIVERGENCE.md` §6.4 — no trend chart about a person | **The line to hold.** A ledger is a list of things that happened; a chart is a claim about a person. Rows and dates, never a graph, never "earned per week", never a sparkline. The moment it aggregates by period it has become §6.4. |
| `csharp.md` — a derived number is computed, never stored | Yes. The running balance is computed per row at the query edge and stored nowhere. |

## Which module and which slices

**Rewards**, reading from **Progression**.

| Slice | Type | What changes |
|---|---|---|
| `Rewards/PayOut` | state change | `RewardSettled` gains `SettledOn`; `Provide` gains `IHouseholdClock` |
| `Rewards/Claim` | state change | `RewardClaimed` gains `ClaimedOn` |
| `Rewards/Settlements` *(new)* | state view | `MemberSettlementLog(MemberId, IEnumerable<SettlementEntry>)`, `[ChildrenFrom<RewardSettled>]` |
| `Rewards/Promises` *(new, shared)* | state view | `MemberClaimLog` — the same model [`IDEA-CHORES-a-claimed-treat-is-a-promise-nobody-tracks.md`](IDEA-CHORES-a-claimed-treat-is-a-promise-nobody-tracks.md) needs, and it needs the `ClaimId` that record adds |
| `Rewards/Ledger` *(new)* | composed view | `LedgerEntry(DateOnly On, LedgerEntryKind Kind, string Title, RewardAmount Change, RewardAmount RunningBalance)` + `ForMember(memberId, …)` |
| `Progression/Profile/ProfilePage.tsx` | React | a link from the balance to the ledger — the number is where somebody asks the question |

⚠️ `[ChildrenFrom<RewardSettled>]` needs a key, and `RewardSettled` has no id. It needs one, on the
same argument `CompletionId` and `ClaimId` rest on: a member is paid many times and neither the
amount nor the date identifies which payment. **`SettlementId` is a prerequisite, not a nicety.**

⚠️ Two event-shape changes to already-stored event types. See
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md), and land
them with the other pending ones rather than separately.

## What is owed

**Done when:** a member and a parent can open one dated list explaining every krone that entered and
left; the newest running balance equals `MemberStanding.Owed()`; settlements and claims are ordered
correctly against completions; and no household-wide ledger exists.

**Verify by:**
- `Source/Varde/Rewards/Ledger/for_ledgerState/when_reconciling/and_there_have_been_completions_claims_and_settlements.cs`
  — the newest running balance equals `Owed()`. **This is the spec that earns the feature**; write it
  first and drive it from real events rather than a seeded standing, the way
  `when_completing_a_chore/and_the_same_chore_is_completed_twice_in_one_day` does.
- `…/and_a_settlement_and_a_completion_land_on_the_same_day.cs` — ordering is stable and stated. A
  ledger whose rows reshuffle between reads is worse than no ledger.
- `…/and_nothing_has_happened_yet.cs` — an empty ledger with a zero balance, not a crash. This is the
  brand-new-member path `MemberStanding`'s nullable totals exist for.
- `Source/Varde/Rewards/PayOut/when_paying_out/and_the_household_date_is_recorded.cs` — `SettledOn` is
  the clock's date, pinned rather than "today".
- **A mutation:** change `Owed()` to ignore `TotalClaimed` and confirm the reconciliation spec goes
  red. If it does not, the ledger is computing its own arithmetic instead of checking the model's, and
  it is decoration.

**Size by:** two changed state-change slices, two new state views, one new composed view, one changed
React page. Five slices, three new — the largest item in this set, and the one with the most
downstream value, because the payday screen, the promise list and any future receipt all read from it.

## What would make this a bad idea

- **A ledger is a rabbit hole with no natural end.** Filters, exports, date ranges, per-chore
  subtotals, "this month" — each one reasonable, and the last few steps land in §6.4 without anybody
  deciding to go there. The version worth building is dated rows and a running balance, and the
  discipline is refusing the second feature.
- **A seven-year-old may not be able to read it at all.** Friedman's work on children's temporal
  cognition — cited in the original research and not re-verified here
  (<https://pubmed.ncbi.nlm.nih.gov/11016556/>) — has 6–8-year-olds unable to use a calendar to
  relate past and future. A dated list may be an adult artefact wearing a child's colours. If the
  child-facing rendering cannot be made to work in three rows without dates, ship only the parent's.
- **It may be solving a disagreement that never happens.** With one child and a diligent parent, the
  conversation the ledger arbitrates might occur twice a year. The counter is that the cost of not
  having it is concentrated entirely in the moments that matter most — but that is an argument about
  severity, not frequency, and severity arguments are how large features get justified.
- **The reconstruction it replaces is not wrong.** `UnsettledFrom` is a good piece of code with an
  honest comment. This record does not fix a bug; it adds the facts that would let the reconstruction
  be checked. Anyone reading it as a bug report will rewrite working code.
