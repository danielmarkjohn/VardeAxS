# D3 — No punishments, quality scores, deductions or leaderboards

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** **not verified** — no spec asserts the *absence* of a
> concept. The mutation that would settle it: add a `Quality` field to `ChoreCompleted` and confirm
> nothing rejects it. Nothing would. This is enforced by `.ai/rules/domain.md` and by review only.
> **Raised by:** the original brief asked for "rewards / punishments for not delivering on time"

## Decision needed
The brief asked for punishments for missed chores. Build them?

## Why it's needed
Punishment mechanics are the part of a chore app most likely to do real harm, and the evidence is
unusually clean about it.

## Decision
**No punishments. No quality scoring. No point deduction. No sibling leaderboards. Nothing in the
system may decrease.** The app **reports**; a parent acts in person.

## Reason
Three separate findings, each independently sufficient:

- **Quality scoring is the single most damaging available mechanic.** Performance-contingent rewards
  where the child does not always earn the maximum produced ***d* = −0.88** in Deci, Koestner & Ryan's
  meta-analysis — the largest undermining effect in it — and the authors note the literature
  *understates* it, because most experiments gave everyone top marks. It is also the most tempting
  mechanic, because it looks like good product design.
- **Response cost buys nothing.** A 2016 token-economy meta-analysis over 88 phase contrasts found
  **no moderating effect** of including response cost. Jowett Hirst et al. found reinforcement and
  response cost equally effective. But Iwata & Bailey found only the *reward* version increased adult
  approval comments — the cost version changed adult behaviour not at all. **In a family app the
  adult's behaviour is at least half the intervention**, so a cost system quietly removes the
  mechanism that makes the whole thing work, in exchange for nothing.
- **A sibling leaderboard is automated parental differential treatment.** Parental differential
  treatment is linked to internalizing symptoms, externalizing behaviour and lasting damage to the
  sibling relationship. A leaderboard is that, engineered, quantified and permanently visible.

Loss aversion is present from age four, so a deduction *will* land hard emotionally. "Produces a
strong negative feeling" is not "produces learning."

## Scope
Applies to every module, present and future. Concretely, these concepts **must never exist**:
`Quality` / `Rating` / `Stars` on a completion; `Penalty` / `Deduction` / negative experience; any
cross-member ranking; a "missed" or "overdue" flag on a child-facing surface.

`Progression/Standing/` totals are monotonic. `Rewards/` has no negative amount. `Routines/` records
what was done and never what was not. `Progression/Profile/Everyone` returns members ordered by role
then name and **must not gain a sort-by-experience control**.

The app instead *reports* a missed chore as a plain visible fact a parent can act on in person.
Children rate **logical consequences** as most acceptable and they are equally effective as mild
punishment for compliance — but children subjected to mild punishment obey for controlled rather than
autonomous reasons, which is worse internalisation for the same compliance.
