# D8 — The app never moves money

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner (in the original brief)   ·   **Enforced by:** `Rewards/PayOut/when_paying_out/`
> **Raised by:** the original brief, and confirmed against Norwegian regulatory reality

## Decision needed
Should completing a paid job transfer money, or record a debt for a parent to settle by hand?

## Why it's needed
It was the owner's instinct from the first brief, and the research turned that instinct into a
requirement.

## Decision
**The app tracks what is owed and records what a parent says they settled. The coins change hands in
the kitchen.** A completed Oppdrag creates a debt that lands in the parent payout queue.

## Reason
Three reasons, in increasing order of how binding they are:

1. It keeps a payment integration, and a child's bank details, out of a household LAN app.
2. It preserves the thing that actually matters — a parent and a child having the conversation.
3. **There is no legal path to automating it anyway.** Vipps ePayment requires an
   organisasjonsnummer; PSD2 payment initiation requires konsesjon fra Finanstilsynet plus liability
   insurance. Both Norwegian products in this space (Ukelønn.no, Kroni) are deliberately ledger-only
   for exactly this reason, and say so.

Useful fact for the payout UI: **BankID is 12+**, so a seven-year-old has no digital financial
identity for five years — but **Vipps works under 15**. A parent adds the child from their own Vipps,
a second parent approves by SMS, no BankID involved, and *receiving works even with sending
disabled*. So "open Vipps with the amount pre-filled, send, confirm in the app" is both the only
lawful design and a genuinely good one.

## Scope
`Rewards/PayOut/` records `RewardSettled` — **settled**, not *paid*, because no payment happened in
the system; a parent asserted that one happened outside it. The distinction matters if an integration
is ever added: that would be a different fact appended alongside, not a replacement.

`Rewards/Queue/` is the follow-up list the whole loop depends on. If it is not in front of a parent,
the promise to the child quietly breaks — which is worse for trust than never having promised.

**Not built:** splits (Bruke/Spare percentage allocations), parent-paid interest on savings, and a
weekly payday batch. Batching is the specific mechanism that prevents parent burnout and should be
next.
