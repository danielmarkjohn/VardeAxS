# D1 — Unlock ladder replaces diminishing returns

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** `Source/Varde/Progression/for_UnlockLadder/`
> **Raised by:** the product research in `Planning/agent-reports/a9beb3ccd97fb6cdd.md`, against the
> originally specified RPG decay model

## Decision needed
The original brief asked for RPG-style diminishing returns: a chore pays less as the member levels
past its difficulty, the way a low-level monster stops giving gold. Build that, or something else?

## Why it's needed
It was built as specified and then measured. At three chores a day it paid **210 kr/week at level 1**
— seven times the Norwegian norm for a seven-year-old — and decay never brought it to a sane number:
still 84 kr/week after five months. Worse, the decay produced a curve where a member's daily
experience *income fell as the cost of a level rose*, so the documented pacing was out by 71%.

The structural problem is deeper than the numbers. **The RPG analogy only holds because an RPG gives
you dragons.** Emily is seven. She cannot level out of difficulty-2 chores by taking on difficulty-8
chores, because those chores do not exist in a household. So decay becomes a treadmill with no exit,
and the lived experience is months of pay cuts for getting better at your job — the inverse of how
competence works everywhere else.

## Decision
**Levels never reduce what a chore pays. A chore always pays exactly what it says.** Levelling
*unlocks* higher-paying work instead. Locked chores are shown as teasers with the levels remaining.

## Reason
It keeps the progression feel the owner wanted and removes the pay-cut affect entirely. An unlock is
a **reveal**, which is a stronger progression beat than a deduction. Weekly spend becomes bounded by
construction — it is the sum of the jobs a parent has actually published, rather than an emergent
property of a formula. And it doubles as the mechanism for scaling work to a growing child.

**The tradeoff, stated honestly:** the elegant one-formula pricing model is gone, and a parent now
authors the ladder by hand. That authoring is real parent effort, and parent effort is the single
biggest killer of apps in this category.

## Scope
`Progression/UnlockLadder.cs` replaced `RewardScaling.cs`, which was deleted. `Difficulty` was
removed in favour of `UnlocksAt` on the chore. `Chores/Board/Board.cs` shows unlocked chores plus
`LockedTeasersShown = 3` locked ones. The same mechanic governs the reward catalogue
(`Rewards/Showcase/`), so what a member can *spend on* also unlocks.
