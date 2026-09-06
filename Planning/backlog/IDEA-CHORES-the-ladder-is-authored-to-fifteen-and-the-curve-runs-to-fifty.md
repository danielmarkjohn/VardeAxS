# The curve runs to level 50, the ladder is authored to level 15, and level 10 arrives in under three weeks

🟡 **Past the top of the ladder, levelling stops meaning anything and keeps counting.** The
progression maths is sound and the _content_ it gates runs out long before it does. Add a **lifetime
rank** — a monotonic title derived from experience alone — as the cheapest thing that gives the
second year a shape.

✅ **The documentation half was fixed 2026-09-06.** `Levelling.cs` now says the three real
12-week outcomes — levels 19, 23 and 27 at two, three and four daily chores — and a pure spec pins
that spread. Mutating the middle expectation to 22 reddened exactly that spec. The lifetime-rank idea
below remains open and still needs the D3/owner ruling it names; it was not smuggled in with the
correction.

## The arithmetic, worked

`Levelling.TotalExperienceForLevel` is `40(L−1) + 8(L−1)²`, `MaxLevel = 50`. `ChoreCompleted`
carries `context.Chore.Experience` unmodified — **there is no experience scaling anywhere in the
tree**, because `RewardScaling.cs` was deleted with D1 and `UnlockLadder` never replaced that half of
it. So experience is flat, and the pacing is linear in chores done.

At the tuning the docstring itself assumes — three chores a day at about twenty points:

|  Level | Total experience | Days at 60/day |                                       |
| -----: | ---------------: | -------------: | ------------------------------------- |
|      2 |               48 |            0.8 | the first evening, as intended        |
|      5 |              288 |            4.8 |                                       |
| **10** |        **1 008** |       **16.8** | **under three weeks**                 |
|     20 |            3 648 |           60.8 |                                       |
|     30 |            7 888 |            131 |                                       |
|     50 |           21 168 |        **353** | the top of the curve, at about a year |

And the suggested ladder in `UnlockLadder`'s `<remarks>` — the guidance a parent actually authors
against — is four rungs: level 1, level 5, level 10, **level 15**.

**So the last new thing happens around day 25, and there are 35 levels after it.**

### The docstring was wrong, and is now fixed rather than deleted

`Levelling.cs` says: _"around level 19–20 after twelve weeks regardless of whether the week was
diligent or lax."_ Twelve weeks at three chores a day is 5 040 experience, which is **level 23**.
More importantly, _"regardless"_ was a property of the decay, not of this curve — the decay floor
compressed diligent and lax into the same place. Without it:

| Chores/day | Experience at 12 weeks |  Level |
| ---------: | ---------------------: | -----: |
|          2 |                  3 360 | **19** |
|          3 |                  5 040 | **23** |
|          4 |                  6 720 | **27** |

A spread of eight levels, not a convergence. The curve is still a good curve and the first-step
argument for it — 33% rather than a pure power curve's 83% — is untouched and still correct. Only the
pacing sentence is stale. **Correcting it is a two-line change and it is the highest
value-per-character work in this record**, because that paragraph is what the next person tuning the
constants will read.

## Why it earns its place

**The concrete situation.** It is late September. Emily is level 14. Everything on the ladder is
open; the board has looked the same for two weeks; the bar still fills, a little more slowly each
time, and filling it produces a number that is one higher than the last number. The only thing that
still changes is money, and money is deliberately the weaker motivator here — `RewardKind` says so
itself: _"Money is the obvious reward and the weakest one."_

This is the documented shape of how these products die, and it is not a mechanic problem. The
research surveyed ~45 of them and found novelty burning out in 2–12 weeks _regardless of mechanic
depth_, with a review of gamification studies describing a U-shape — decline from about week 4,
recovering between weeks 6 and 10
(<https://educationaltechnologyjournal.springeropen.com/articles/10.1186/s41239-021-00314-6>; a
review, effect sizes not re-verified here). Two conclusions from that, and the second is the
important one:

1. **The trough is expected and recovers**, so the correct response at week 5 is to hold steady, not
   to add mechanics. Nothing in this record should be built _in response to_ a quiet week.
2. **What survives past the trough is not the game.** The same survey found the durable function is
   the household-utility spine. So the goal here is modest and should be stated modestly: not to make
   month six exciting, but to stop the progression system from becoming visibly pointless while the
   rest of the app carries the household.

**And the ladder's own failure mode is parent effort.** D1 accepted, explicitly, that _"a parent now
authors the ladder by hand… and parent effort is the single biggest killer of apps in this
category."_ Thirty-five levels of authoring is not a thing a household will do. Whatever fills the
second year has to be **derived, not authored**.

## What it is

**A lifetime rank: a small ordered set of names, derived from `TotalExperience`, that never resets.**

A pure function in `Progression`, beside `Levelling` and `UnlockLadder` — a static class over a
static table, specifiable without the event store, which `slice.md` names as the only backend code
that can be. No event, no projection, no command, no stored state, nothing to migrate.

Why a rank does work a level does not:

- **It changes rarely, so it means something when it does.** A level moves weekly and is a number; a
  rank moves a handful of times a year and is a word. `NEURODIVERGENCE.md` §3.5 argues predictability
  and stable ordering; a rank is the slowest-moving thing on the profile.
- **It is honest about the second year.** The thresholds can be placed where the levels stop
  producing anything — the first two inside the first month, then wider, out to the top of the curve.
- **It cannot decrease and cannot be lost.** `TotalExperience` is monotonic on `MemberStanding` and
  nothing subtracts from it, so the rank inherits that property from the model rather than from a
  promise.
- **It costs one field on `MemberProfile` and nothing else.**

**What it must not be:** a badge you can miss, a title you can lose, a thing another member can have
first, or an achievement with a condition attached. It is a name for an amount.

## What it touches

| Rule                                                                                                                  | Consistent?                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) — a level gates availability, never price | Yes. A rank gates nothing at all. If anybody proposes unlocking work by rank, that is a second ladder and it should be one ladder or the other.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases                            | Yes, by construction.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — no ranking between members                   | ⚠️ **The word "rank" is doing dangerous work.** It is an ordinal derived from one person's own total, not a position in a field — but the name invites the other reading, and `Profile.Everyone` already sends every member's `Level` to the family view, so **a cross-member comparison is already on that screen today.** A rank does not create it; it makes it more legible. That is worth the owner looking at on its own terms, and if the answer is that the family view should not carry either, this record should follow that decision rather than lead it. |
| [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) — `ShowLevels` off means out of the game                   | **Must be honoured.** A member who switched levels off must not be sent a rank. `MemberProfile` already zeroes `Level` and `TotalExperience` and carries `ShowsLevels` so a reader can tell a silence from a score; the rank follows that pattern exactly, or the opt-out has a hole in it.                                                                                                                                                                                                                                                                           |
| `domain.md` — nothing ranks one member against another                                                                | See the row above. This is the one to argue explicitly rather than assume.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `csharp.md` — a pure function stays a static method on a static class                                                 | Yes. `Progression/Rank.cs`, specced under `Progression/for_Rank/when_*/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

## The alternative, and the one that needs a ruling

**Badges and collections** are the other derived long-arc mechanic — cumulative, never revocable,
never comparative. They are a better _fit_ for the constitution and a bigger build: an event or a
projection per badge kind, a screen, and a set of conditions somebody has to author. A rank is one
table. **Start with the rank; the badges are the follow-up if the rank turns out to be too thin.**

**Seasons are the third option and they are a question for the owner**, which is why
[`BACKLOG.md`](../BACKLOG.md) already lists them as blocked on a ruling. Worth stating precisely
_why_ they are blocked, because the record does not currently say it:

> **A season reset is the only mechanic anyone has proposed for this product that makes a displayed
> number go down.** [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) —
> _"Nothing in the system may decrease"_ — is written without qualification, and `domain.md` repeats
> it as the product's constitution. The research's framing (_"a season ends in a trophy, not a
> wipe"_, with money, badges and lifetime rank all surviving) is a good answer to the emotional
> objection and **not** an answer to the written invariant.

So: seasons need D3 either amended or explicitly scoped to say what may reset. That is the owner's
call, it should not be made inside a feature, and nothing in this record depends on it. A lifetime
rank is, not coincidentally, the exact thing a season would need to reset _against_.

## Which module and which slices

**Progression.** Almost nothing.

| Where                                 | Type                     | What changes                                                                                                                       |
| ------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `Progression/Rank.cs` _(new)_         | pure domain, not a slice | `Rank.For(ExperiencePoints)`, `Rank.NextAt(ExperiencePoints)`; a named table with the reason for each threshold in the `<remarks>` |
| `Progression/Profile`                 | composed view            | `MemberProfile` gains the rank and the experience to the next one, zeroed when `ShowsLevels` is false                              |
| `Progression/Levelling.cs`            | pure domain              | **the stale pacing paragraph, corrected**                                                                                          |
| `Progression/Profile/ProfilePage.tsx` | React                    | the rank on the member's own profile                                                                                               |

No event. No command. No read model. No migration.

## What is owed

**Done when:** a member's profile shows a rank derived from lifetime experience; the rank never
decreases and is never sent to a member who has switched levels off; the rank thresholds are stated
with reasons in one place; and `Levelling`'s pacing documentation matches the curve that is actually
running.

**Verify by:**

- `Source/Varde/Progression/for_Rank/when_placing_a_total_on_the_ladder/` — the boundary of every
  threshold, plus zero, plus the total at `MaxLevel`.
- `…/when_experience_only_ever_grows/` — a property-style spec over an ascending sequence asserting
  the rank never goes backwards. It is the invariant, so it should be the assertion.
- `Source/Varde/Progression/Profile/for_profileState/when_levels_are_switched_off/and_a_rank_would_have_been_earned.cs`
  — nothing is sent. This is the D11 hole and it is invisible in any other assertion.
- `Source/Varde/Progression/for_Levelling/when_pricing_a_level/` — extend with the twelve-week figures
  in the table above, so the documentation is pinned by a spec rather than by a comment. That is what
  stops the next stale pacing paragraph.

**Size by:** no slice. One new pure static class with its spec folder, one changed composed view, one
changed React page, one documentation correction.

## What would make this a bad idea

- **A word is not a mechanic.** «Lærling» instead of «Hjelper» may be worth exactly nothing to a
  seven-year-old, and this record's central claim — that a slow-moving name is more durable than a
  fast-moving number — is a design intuition with no evidence behind it. Nothing in the surveyed
  research measures rank titles specifically.
- **It papers over the real answer.** If levelling stops mattering at level 15, the honest fixes are
  a longer ladder or a shorter curve, and both are one constant. Lowering `MaxLevel` from 50 to 20
  would make the top reachable and meaningful, and it is a smaller change than everything proposed
  here. **That option deserves to be considered before this one**, and the reason it is not the
  recommendation is only that a cap is a wall and a rank is not.
- **It adds a second progression vocabulary.** Level, experience, streak, kroner, and now rank — on a
  profile screen read by a child. `NEURODIVERGENCE.md` §3.12's rule is that a setting is a decision
  cost and a discoverability problem; a _number_ is the same, and the profile is already dense.
- **The premise may be wrong about her.** The whole record assumes the second year needs something.
  It might not: the board's job by then may simply be to say what is on today, and the progression
  system may be allowed to fade into the background having done its job. That is the outcome the
  research calls the win condition — _"the success condition is that the app becomes unnecessary for
  any given chore"_ — and it is not obviously worse than a rank.
