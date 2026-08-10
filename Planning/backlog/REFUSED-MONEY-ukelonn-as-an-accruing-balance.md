# Ukelønn as an accruing balance — refused

⛔ **Refused by the owner on 2026-08-10, after being started and stopped.** Filed so the next pass
does not re-derive it in good faith, because the case *for* it is genuinely well-argued and lives in
two places that an agent will find first.

## What was proposed

A weekly amount a child receives **because she lives here**, decoupled from the board: *"Emily gets
30 kr on Saturday. Washing the car is extra."* Accruing as a pure function of Saturdays-since-the-rate-was-set
minus what has been settled, computed at the query edge with no scheduler, landing in
`MemberStanding.TotalEarned` and settled through the existing payout queue.

⚠️ **It has a standing invitation in the corpus**, which is why this record exists.
[D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md)'s Scope says in as many words: *"Open, and
deliberately not built: an unconditional weekly ukelønn decoupled from the board entirely."* And
[`../agent-reports/2026-08-10-what-varde-should-become.md`](../agent-reports/2026-08-10-what-varde-should-become.md)
ranks it **first of five**. Both remain worth reading; the argument below is what they missed.

## Why it is refused

**1. Every other number in this app records an act. This one would record the passage of time.**

`ChoreCompleted` — she did something. `RewardSettled` — a parent handed coins across a table.
`MemberJoinedHousehold` — somebody joined. Each is a fact about the household that the app is
*writing down*. An allowance accrual is a fact about **the calendar**: nothing happened, nobody did
anything, and the app manufactures an obligation on its own initiative.

That inverts the relationship every other part of the design maintains. `domain.md` puts it as *the
app never moves money* — it records what is owed and what a parent says they settled. An accruing
allowance is the app deciding what is owed, weekly, forever, with no human act behind any instance
of it. `RewardSettled`, not `RewardPaid`, exists precisely because the software must not be the
actor. This would make it one.

**2. The problem it was recruited to solve is already solved, by D2.**

The argument for ukelønn is that *"every krone in this app is currently contingent on work"*, which
risks the *"hva får jeg for det?"* failure — a child learning that being in a family is a series of
paid transactions.

But that is exactly what **Plikt** is for. The work of belonging earns experience and **never**
money, by construction, enforced twice — once in `DefineValidator` as a courtesy and once in
`UnlockLadder.RewardFor` as the invariant. The counterweight is already in the model, at the level of
the type system.

Adding an unconditional payment does not reinforce that. It mildly undercuts it: belonging now *does*
pay, just on a timer instead of per chore. A second answer to a solved problem, pointing slightly the
wrong way.

**3. The rule that keeps it clean of D3 also makes it rigid in a way real households are not.**

[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) means **no command may skip,
reduce or pause a week** — an allowance that can be withheld is a fine, which is a penalty. The
brief was explicit that the absence had to be structural rather than remembered.

Follow that honestly and you get an accruing debt with **no legitimate off-ramp**. Money is tight
this month; she is at her grandparents for three weeks; the family agrees to stop for a while. There
is no move available except setting the rate to zero and back, which is withholding wearing a
different hat — and now the rule is a fiction the household routes around, which is worse than not
having had it.

**4. It works fine without software, and adding it creates a number nobody acts on.**

Ukelønn is a conversation and a coin on a Saturday. Varde tracking it adds a ledger to something that
is not broken — and because the app never moves money, that ledger would show a balance growing on
its own that nobody ever clears, which is the exact shape most likely to drift away from what
actually happened in the kitchen. A record that disagrees with reality is worse than no record,
because somebody will eventually trust it.

## What is *not* refused

- **Pocket money itself.** Nothing here is a claim about whether the household should give it. It is
  a claim that the app should not model it.
- **A parent handing over money for no reason.** `Rewards/PayOut` already records a settlement
  against what is owed. If the household wants that flexibility inside the app, the honest shape is
  an *act a parent performs*, not an accrual the app performs — and that is a different feature with
  a different argument, not this one.

**Verify by:** nothing to verify. If this is revisited, the burden is on the proposal to answer
point 1 — what human act does the event record? — before anything else.
