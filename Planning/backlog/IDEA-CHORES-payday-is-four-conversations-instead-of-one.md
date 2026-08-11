# Payday was four separate acts of remembering, and remembering is the thing that runs out

✅ **Shipped.** The whole household settles under a single confirm — `Rewards/Queue/payoutQueueState.ts:132`
(*"Payday — settling the whole household in one act"*), specced in
`for_payoutQueueState/when_settling_everyone/and_the_whole_household_is_on_one_page.ts` and
`for_PayoutQueueEntry/when_working_out_what_a_parent_still_owes/and_two_children_and_a_grown_up_are_all_owed_something.cs`.

**The D3 question this record raised was answered by the ordering, not by dropping the screen.**
`Queue.cs:60` records the reversal in its own words: sorting by amount *"stopped being defensible once
the whole household is on screen at once"*. The list is **role, then name** — never by what each is
owed, because arranging four people by their balance is the ranking D3 refuses, and putting them on
one page is precisely what makes the sort key load-bearing rather than cosmetic.

⚠️ Not everything below shipped: the Vipps hand-off is unbuilt and this record already said it
*"cannot be gate-verified"*. Read the scoping as the record of a decision, not as open work.

The filing follows unchanged.

## The filing, 2026-08-07

🟡 **Settlement is one member at a time, with a free-text amount, and no moment in the week that
means "payday".** [`BACKLOG.md`](../BACKLOG.md) already carries the row — *"a weekly payday batch
does not exist… blocked on nothing but unscoped"*. This is the scoping, and it ends somewhere
different from where it starts.

## What is actually true

- `Rewards/PayOut/PayOut.cs` — `PayOut(MemberId, Amount)`, Parent or Administrator, validated as
  `> 0` and `<= standing.Owed()`. One member, one amount, one command.
- `Rewards/Queue/Queue.cs` — `PayoutQueueEntry.Outstanding` returns one entry per member with a
  balance, longest-waiting first, each carrying the completions that make it up.
- `Rewards/Queue/PayoutQueuePage.tsx` renders that list.
- So the parent-side loop is: open the queue, pick a member, decide an amount, confirm, repeat.
  **Four times, in a household of four**, with a free numeric field in the middle of each one.
- `RewardSettled(Amount, SettledBy)` records how much and by whom, and **not how, and not what for**.

Nothing here is broken. It is simply the smallest thing that could work, and the shape of the loop is
the shape of the failure.

## Why it earns its place

**The concrete situation.** It is Saturday morning. There are 47 kr waiting for Emily from four
completions across nine days, the oldest of which she has forgotten and the newest of which she
mentioned twice. A parent has a coffee and four minutes. What the app asks for is: navigate, read a
balance, type a number, confirm, and then remember that this was one of the people who needed paying.

That is a task with no deadline, no external accountability, a physical-world step in the middle
(coins, from a wallet, that may not be in the house), and no natural end state.
`NEURODIVERGENCE.md` §3.11.7 names it precisely: *"the payout queue is the highest-EF-load surface in
the app, and it is on the critical path of the child's trust… the canonical shape of thing an
autistic or ADHD adult intends to do for three weeks."*

**The cost of it slipping is not a slipped payment; it is the whole reward loop.** The app deliberately
does not move money ([D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md)), so the queue is the
only mechanism converting an earned krone into a real one. D8's own scope section says it: *"if it is
not in front of a parent, the promise quietly breaks — which is worse for trust than never having
promised."* A seven-year-old who is owed money that keeps not arriving learns something about the
board, and what she learns is correct.

The prior-art evidence points the same way and is qualitative rather than measured: across ~45
products, *"the parent is the bottleneck and burns out first"* is failure mode #3, and batching is
the specific mechanism identified against it
([`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §1, §6). Treat that
as a strong pattern across user reports, not as an effect size.

**And weekly is the right cadence because it is the household's cadence already.** Norwegian
*ukelønn* is weekly by name. The research's figures put ages 6–8 at 20–30 kr/week (Ukelønn.no's
aggregate across ~6,000 families citing Finans Norge/SIFO) and ages 7–9 at 50 kr/week (OBOS/YouGov),
which is a spread rather than a number — but every source in it is weekly.

## What it is, and the constraint that reshapes it

A **payday screen**: the whole household on one page, Saturday morning, each member's balance with
its line items already expanded, and one confirm.

⚠️ **It cannot be one command, and this is the finding.** `slice.md`'s handler shapes are
`TEvent`, `(TIdConcept, TEvent)` and `IEnumerable<object>` — *"several events on **the command's
stream**"*. A settlement is appended to **the paid member's** stream, so a batch across four members
needs four streams. The architecture has exactly two ways to do that, and both are decisions rather
than implementations:

1. **An `IReactor`** observing a `PaydayConfirmed` fact and appending a settlement per member.
   `slice.md`: *"There is no reactor… anywhere in `Source/`. If a task seems to need one, that is a
   design decision to raise, not a pattern to copy."* It also buys eventual consistency on the one
   surface where a parent must be able to trust what they are looking at.
2. **The screen is the batch.** N sequential `PayOut` commands behind one confirm. No new backend
   slice at all.

**(2) is right, and it is right for a reason beyond cost.** The confirm is the parent asserting that
money changed hands — which happens per person, in the kitchen, one handover at a time. A single
atomic household fact would be modelling something that did not happen. The batch is a *screen*
affordance over facts that are genuinely per-member, and that is the honest shape.

⚠️ **Partial failure therefore has to be designed, not hoped for.** Three settlements succeed and the
fourth is refused because a claim landed between the queue rendering and the confirm — the amount is
now more than is owed and `PayOut_AmountIsMoreThanOwed` fires. The screen must report exactly which
member is unsettled, keep the three that landed, and never retry silently. `react.md` already
requires refusals to be rendered from `commandProblems` rather than reworded, and *"never leave a
refusal silent"*. On this screen a silent refusal is a child who does not get paid.

**Two additions to the settlement itself**, both small and both about the conversation:

| Addition | Shape | Why |
|---|---|---|
| `SettlementMethod` on `RewardSettled` | enum: `Kontant`, `Vipps`, `Bank` | It is what a parent will be asked in three weeks — *"did you actually give her that?"* — and the answer today is unrecoverable. It records what a parent asserts, which is the whole of what D8 permits the app to know. |
| A Vipps hand-off button | opens Vipps with the amount pre-filled; the parent sends; the parent confirms in the app | Verified in the research: **Vipps works under 15** with no BankID — a parent adds the child from their own Vipps and a second parent approves by SMS (<https://vipps.no/under-15>). There is no API path for a private individual, so hand-off plus manual confirmation is not a compromise, it is the only lawful design, and it is what both Norwegian products in this space do. |

## What it touches

| Rule | Consistent? |
|---|---|
| [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) — the app never moves money | Yes, and the naming stays `RewardSettled`. The Vipps button opens an app; it does not transact. If an integration ever exists, D8 says it is *"a different fact appended alongside"*, and `SettlementMethod` is the field that would make that legible in hindsight. |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — no cross-member comparison | **This is the risk the record carries.** A payday screen shows every child's balance side by side, which is the closest thing to a leaderboard the app would contain. It is already the case for `PayoutQueueEntry.Outstanding`, which is `[Roles(Parent, Administrator)]` precisely because *"a child seeing the household's whole payout ledger turns the reward loop into a comparison between siblings."* The payday screen inherits that restriction and must never become a kiosk surface. |
| `domain.md` — whole kroner | Yes. `RewardAmount` is an `int` and stays one. |
| `domain.md` — one balance, not two | Yes. Nothing here introduces a second pot. |
| `slice.md` — no reactor exists in this tree | Respected by choosing (2). If somebody later chooses (1), that is an ADR, not a refactor. |

## Which module and which slices

**Rewards.**

| Slice | Type | What changes |
|---|---|---|
| `Rewards/PayOut` | state change | `PayOut` gains `SettlementMethod`; `RewardSettled` gains it; validator rejects `None` |
| `Rewards/Queue` | composed view | `PayoutQueueEntry` unchanged in shape; the payday screen reuses `Outstanding` exactly as it stands |
| `Rewards/Queue/PayoutQueuePage.tsx` + `payoutQueueState.ts` | React | the payday layout, the sequential dispatch, and the per-member outcome. **The dispatch order, the amounts and the partial-failure outcome are decisions about what the data means, so they belong in `payoutQueueState.ts`**, which is pure and specifiable without a DOM |

No new slice. One event property, one enum, one screen.

## What is owed

**Done when:** a parent can settle everyone the app says they owe from one screen with one confirm;
each settlement records how the money was handed over; a refusal on one member leaves the others
settled and says which one failed; and no child-facing route can reach the screen.

**Verify by:**
- `Source/Varde/Rewards/PayOut/when_paying_out/and_no_method_is_given.cs` — refused.
- `…/and_it_was_handed_over_in_cash.cs` — `RewardSettled.Method` is `Kontant`; the totals move once.
- `Source/Varde/Rewards/Queue/for_payoutQueueState/when_settling_everyone/` — `and_one_member_is_refused`
  (the other outcomes stand, the refused member is named, nothing retries),
  `and_a_balance_changed_since_the_page_loaded`, `and_nobody_is_owed_anything` (the confirm is absent
  rather than a no-op that reports success). Pure functions, no DOM, no server.
- **A mutation:** point the payday route at a child role and confirm a spec goes red. `PayoutQueueEntry.Outstanding`
  is already `[Roles(Parent, Administrator)]`; the assertion that the *screen* honours it is separate
  and does not exist.
- Live, and this one cannot be gate-verified: the Vipps hand-off opens Vipps with the amount
  pre-filled on the actual tablet. See [`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md).

**Size by:** one changed state-change slice (one event property, one enum), one changed React page
and its state module. No new slice, no new read model, no reactor.

## What would make this a bad idea

- **The screen makes the comparison visible.** Four balances in a column is a ranking whether or not
  anything sorts by it, and the parent reading it is the person whose differential treatment does the
  damage. Sorting by longest-waiting rather than by amount is the mitigation, it is already what
  `Outstanding` does, and it is thin.
- **Weekly may be the wrong cadence for a seven-year-old.** Friedman's work on children's time
  knowledge, cited in the original research, has 6–8-year-olds unable to use a calendar to relate past
  and future (<https://pubmed.ncbi.nlm.nih.gov/11016556/> — review of children's temporal cognition; N
  and design not re-verified here). A week is at the edge of comprehensible. Batching optimises the
  parent's load at the cost of immediacy for the child, and the token-economy literature is clear that
  immediacy is what makes token systems work. **The experience credits instantly and only the money
  waits** — that split is what makes the trade acceptable, and it is worth stating out loud because a
  future change that batches the experience too would break it.
- **A payday that is missed is now a bigger event than a payment that is missed.** Establishing a
  ritual creates a thing that can be skipped, and skipping the ritual skips four payments at once.
  Nothing in the app should notice or announce that — but the household will.
- **`SettlementMethod` is a field somebody has to fill in every time.** If it defaults to `Kontant`
  and nobody ever changes it, it is a column of noise that looks like data. Either it is a real
  three-way choice on the screen or it should not exist.
