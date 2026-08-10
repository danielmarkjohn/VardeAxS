# D2 — Plikt vs Oppdrag: only an Oppdrag carries money

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** `Source/Varde/Chores/Define/when_defining_a_chore/`
> (a Plikt carrying a reward is rejected) and `Progression/for_UnlockLadder/` (`RewardFor` returns
> nothing for a Plikt at payment time)
> **Raised by:** the product research in `Planning/agent-reports/a9beb3ccd97fb6cdd.md`

## Decision needed
Does every chore pay money, or is there a distinction between what a family member simply does and
what the household pays for?

## Why it's needed
The Norwegian practice is already decoupled and the research is unambiguous about it: **62% of
Norwegian children receive lommepenger, but only about 4 in 10 have tasks they must do to get it.**
The majority practice is ukelønn *not* tied to chores.

The failure mode this prevents has a name in every Norwegian parenting discussion: the child who
answers every request with *"hva får jeg for det?"*. That is what happens when belonging to a family
becomes a series of paid transactions. It is also the one place genuine intrinsic motivation exists
and can be destroyed — 20-month-olds given a *material* reward for helping subsequently helped
**less** than those given praise or nothing.

## Decision
Two kinds, and the distinction is enforced in the type system:

- **Plikt** — a responsibility. Part of belonging to the household. Earns experience, **never money**.
- **Oppdrag** — a job. Genuinely optional work above what is expected. Earns experience and kroner.

The sorting test: **could the household plausibly have paid someone else to do this?** Making your
own bed fails it. Washing the car passes it.

## Reason
It resolves the argument inside the data model rather than forcing the product to pick a camp, and
it matches what Norwegian families already do. Enforcing it at **both** definition and payment is
deliberate: a validator alone could be bypassed by a later code path, and a payment-time guard alone
would silently discard what a parent typed. Rejecting it at definition tells them *why*.

Norwegian terms in both language trees, deliberately. No English word carries *plikt* without either
softening it ("task") or hardening it ("duty"), and the distinction is precisely the one the
household argues about.

## Scope
`Chores/ChoreKind.cs` is the enum. `Chores/Define/Define.cs` rejects a paying Plikt and zeroes the
reward in `Handle()` regardless. `Progression/UnlockLadder.RewardFor` returns `RewardAmount.Nothing`
for a Plikt, so the invariant holds at the point money is actually awarded. `ChoreCompleted` copies
the kind onto the event, so converting a Plikt to an Oppdrag later cannot rewrite history.

**Open, and deliberately not built:** an unconditional weekly *ukelønn* decoupled from the board
entirely. The research recommends ~30 kr/week for ages 6–8, arriving regardless of chores, with
Oppdrag on top. That is the fuller expression of this ruling and is not yet modelled.
