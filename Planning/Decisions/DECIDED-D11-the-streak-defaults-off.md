# D11 — The streak defaults off, and the game itself is opt-out per member

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:**
> `Source/Varde/Household/Members/Preferences/for_MemberPreferences/when_a_member_has_never_changed_anything/`
> (`and_they_are_a_child.should_not_have_taken_the_streak_on`) and
> `Source/Varde/Progression/for_UnlockLadder/when_levels_are_not_in_play/`
> **Raised by:** `Planning/design/NEURODIVERGENCE.md` §2.4 mechanism 5, §2.5, §3.12, §4.11

## Decision needed
`UX.md` already draws the streak with restraint: the flame just goes cold, nothing is announced, no
"at risk" warnings on the shared board. Every available mitigation has been applied. Keep it on for
everybody, delete it, or something else?

And underneath it: can a person be a member of this household without being in the levelling game at
all?

## Why it's needed
**The streak is the only mechanic in the app that gets harder every day you succeed.** On day 40 the
cost of one bad day is 40 days. Varde's constitution is that nothing can decrease (D3); a streak is a
quantity that can only be destroyed, and it is destroyed by a single miss. It is the one mechanic in
the product that violates the principle the product is named after.

It also penalises exactly the days when capacity is lowest. Illness, a shutdown, a bad sensory week,
a burnout period — the days on which a person is least able are the days it costs the most. Where
autism and ADHD co-occur, day-to-day capacity is not predictable from yesterday at all, so a streak
is a standing bet against a distribution the member does not control. And a 40-day streak is a
40-day obligation sitting on the board: an obligation you created for yourself is still an
obligation, and this is the mechanic most likely to produce a distressed seven-year-old doing a chore
at 21:45 to protect a number.

"Nothing is announced when it breaks" does not fix it. She will look. The silence spares the app from
having to say it; it does not spare her from knowing.

The second half is the same argument one level up. Participation in the chore board was
participation in the progression system, with no exit that was not "stop using the app". That makes
the points the **terms of participation** rather than a **record of what happened** — and a household
member who finds them stressful had no way out that was not leaving the household's system entirely.

## Decision
**`ShowStreak` defaults off, per member, and the mechanic stays in the model.** Not deleted: some
people genuinely love a streak, it is a real motivator for some autistic people specifically, and the
computation is already honest — `StreakOn` counts back from a given day and is never stored, so
there is nothing to drift and nothing to lose. It is a thing you choose to take on, not the thing the
app hands you on day one.

**`ShowLevels` is a per-member switch, and off means everything unlocks.** Not "hide the levels" —
`UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)` opens every chore and every reward to a
member who has switched levels off, and the rule lives in the domain rather than the UI. Experience
still accumulates, the level is still computed, and switching it back on restores exactly the level
the member would have had.

**And if the streak stays on for somebody: never add a streak freeze or a repair.** That would
reframe it as a possession you can lose and buy back, which is response cost with extra steps and the
most ABA-flavoured mechanic there is. If a mechanic needs a freeze to be humane, the mechanic is
wrong.

## Reason
**On the default.** Where a setting exists, the default is a design position rather than a neutral
one. The rule applied: **default on what is a record, default off what is a demand.** Experience and
levels are a record — monotonic, unbounded, unlosable — so they are on. Money owed is a record of a
debt somebody owes you, so it is on. A streak is a standing daily demand that grows, so it is off.

**On the opt-out.** It is mechanism 5 of the five that decide whether a reward system supports
autonomy or trains compliance, and it is the one that makes the whole thing honest. If the points
cannot be declined they are not a record, they are the price of being in the family's system. With
the switch, the points are a thing offered to people who like points — which is what they should
always have been. The answer to the token-economy problem is not to remove the game on ideological
grounds; many autistic people genuinely enjoy collections, ordered sets, a number that only goes up
and a visible system with legible rules, and refusing to offer them would be its own condescension.
The answer is to make the game **declinable**.

**Why off must mean unlocked.** A member who turned levels off and found their board shrunk to
whatever the ladder had already opened would have been punished for opting out. The unlock ladder
already has a cost the switch happens to fix: after a long absence it leaves a board smaller than the
person's actual capability. This is the escape hatch, and it has to be reachable without a
conversation about it.

**Tradeoff, stated honestly.** This is the most contestable recommendation in the research it comes
from. If the seven-year-old, having used it, says the streak is her favourite part — then it is her
streak and she should keep it, which is exactly what `ShowStreak` is for. **The ruling is about the
default, not about her.**

## Scope
`Source/Varde/Household/Members/Preferences/` — `MemberPreferences.Default` is the single place the
defaults are stated, and its `<remarks>` carries this reasoning at the point somebody would be
tempted to "tidy" `ShowStreak` to true.

`Progression/UnlockLadder.cs` gains the three-argument `IsUnlocked` and `LevelsUntilUnlocked`.
`Chores/Board/Board.cs`, `Rewards/Showcase/Showcase.cs` and `Rewards/Claim/Claim.cs` all pass the
member's preference — the claim validator especially, because a member with an unlocked board and a
gated catalogue would have been given half an exit, which is worse than none.
`Progression/Profile/Profile.cs` zeroes the streak and the level rather than sending them, and
carries `ShowsLevels` / `ShowsStreak` so a reader can tell a silence from a score.

These must never exist: a streak freeze, a streak repair, a "protect your streak" purchase, a streak
length history, a household default that turns the streak on for everybody, or an "autism mode"
toggle that bundles these settings together. Settings are named for what they do, never for who is
assumed to need them — a parent with a headache should reach for the same switch and not feel they
are borrowing something.
