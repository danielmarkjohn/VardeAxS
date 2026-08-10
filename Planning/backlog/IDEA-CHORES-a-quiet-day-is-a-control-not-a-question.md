# On a bad day the board is exactly as long as it was on a good one

🟡 **The app has one word for a hard day and it is «Ikke i dag», said six times.** A member has no
way to say "today is a small day" once. Give them **«Rolig dag»** — a control they reach for, never
a question the app asks.

Designed in full in `../design/NEURODIVERGENCE.md` §3.9 and §5.3, and never filed as work. This
record is that filing, plus the board-side consequences the design brief leaves open.

> **Supersedes
> [`IDEA-PEOPLE-a-quiet-day-is-a-fact-with-no-history.md`](IDEA-PEOPLE-a-quiet-day-is-a-fact-with-no-history.md)**,
> the same mechanic filed independently. Read that one too before building: it carries the Raymaker
> (2020) burnout argument, and the case that `MemberPreferences.BoardCap` cannot express the minimum
> set because a cap answers *how many* and a minimum set answers *which ones*.

## What it is

One control in the member's own header. Two states, `normal` and «rolig dag». Tapping it:

- collapses the board to the member's own **minimum set** — chosen in advance, on a good day, by
  the member, and defaulting to *nothing at all*;
- hides locked teasers;
- hides the streak, for the members who have one on;
- drops the celebration tier to `Quiet`;
- shows on the parent board as a neutral present-tense fact: «Emily: rolig dag». No count, no
  history, no "again".

It ends automatically at the day boundary, and by the member at any time. **A state you have to
remember to cancel is a demand you created for yourself yesterday** — the same argument
[D10](../Decisions/DECIDED-D10-a-decline-is-free.md) uses for why a set-aside chore expires on its
own.

**It is never prompted.** Not on load, not in the morning, not after a quiet stretch, not ever. §3.9
is unusually firm about this and the reason is specific: a daily "how are you today?" is a demand
arriving every morning, it is unanswerable for roughly half the intended users, and what it collects
from them is *the answer they believe is expected* — masking, implemented as a tap target. Alexithymia
runs at about 50% in autistic samples against 5–10% in the general population (Kinnaird, Stewart &
Tchanturia 2019, systematic review — <https://doi.org/10.1016/j.eurpsy.2018.09.004>), and camouflaging
is the strongest harm signal in the whole evidence base for this app (Cassidy et al. 2018, N = 164
autistic adults, cross-sectional — <https://doi.org/10.1186/s13229-018-0226-4>). **Never ask. Always
reachable.**

## Why it earns its place

**The concrete situation.** Thursday. Emily has a cold, or she had a bad day at school, or it is the
fourth day of a week that has been too much. The board says six things. Each of them is individually
reasonable and collectively they are the reason she does not pick up the tablet at all. Her options
today are: do them, ignore them, or tap «Ikke i dag» six times — which is six separate acts of
refusal, each of which she has to look at.

The decline is per-card by design and that design is right: it converts a card from a demand into an
offer. But **the unit is wrong for a bad day.** A bad day is not six independent decisions; it is
one fact about the day, and making somebody express it six times is making them say it six times.

The second reason is what the alternative looks like. Without this, the only thing that models a low
day is *nothing happening*, and nothing happening is indistinguishable from not caring. That is the
exact failure `Chores/Decline.cs` already names in its own `<remarks>`: *"A system that only
distinguishes 'did' from 'did not' silently encodes 'able' as 'willing', and every consequence
attached to non-completion then lands on the wrong thing."* The quiet day extends that from one
chore to one day.

**And a parent needs to know today.** Not to record it, not to count it — to know, at 17:00, that
the board being empty is a stated fact rather than a mystery, so the conversation in the kitchen
starts from the right place. Nobody needs to know it was the fourth this month.

## What it touches

| Rule | Consistent? |
|---|---|
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases | Yes. A quiet day costs nothing: no experience, no money, no total moves. It is `Decline` at the scale of a day, and D10's argument that *"the value is entirely in it being free"* applies unchanged. |
| [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) — a decline records nothing countable | **Yes, but this one does record something**, and that is the difference worth stating. A decline is client-side-shaped and stores one date per chore; a quiet day is a real event, because a parent has to be able to see it today and because the board has to be able to answer "is today quiet" after a page reload. The count is kept unrepresentable a different way — see below. |
| [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) — default on what is a record, off what is a demand | Yes, and this is the same family of thinking. A quiet day is a control that does nothing until pressed. |
| `domain.md` — no quality scoring, nothing that ranks | Yes. Two states, one member, today. |
| `NEURODIVERGENCE.md` §6.1 — no mood check-in | **Yes, and this is the invariant most at risk of being violated by a well-meaning improvement.** «Rolig dag» is a claim about the *day*; "how are you feeling?" is a claim about the *person*. Five faces is §6.1 and must never be built. If a third state is ever proposed, that is the moment this became a mood tracker. |
| `NEURODIVERGENCE.md` §6.9 — no adaptive difficulty | Yes, **because the member sets it**. The app must never enter a quiet day on somebody's behalf, and must never suggest one. An invisible rule that changes underfoot is the precise opposite of predictability, and it would be a hidden performance model of a child. |

**How the count stays unrepresentable.** `QuietDay` holds `MemberId`, `LastDeclared` and `LastEnded`
— **two dates, and nothing else.** Not a collection. `IsQuietOn(date)` is a pure function over those
two dates, in the same shape as `Levelling` and `UnlockLadder`, specified without the event store.
So "quiet days this month" is not merely a query nobody wrote; it needs a **new projection**, which
is a deliberate and visible act. That is the same technique `MemberSetAside` uses for declines and
`Kitchen`'s balance engine uses for intentions.

## Which module and which slices

The command lives in **Household**; the visible consequence is almost all in **Chores**.

| Slice | Type | Contents |
|---|---|---|
| `Household/Members/DeclareQuietDay` *(new)* | state change | `DeclareQuietDay(MemberId)`, `QuietDayDeclared(DateOnly)`; `Provide(IHouseholdClock)` supplies today, exactly as `Chores/Decline` does |
| `Household/Members/EndQuietDay` *(new)* | state change | `QuietDayEnded(DateOnly)` |
| `Household/Members/QuietDays` *(new)* | state view | `QuietDay(MemberId, DateOnly LastDeclared, DateOnly LastEnded)` + `IsQuietOn(DateOnly)`. **No history query. No count.** |
| `Household/Members/Preferences` | state view | `MinimumSet` — the chores the member keeps on a quiet day. Nullable-free: the default is the empty set |
| `Chores/Board` | composed view | reads `QuietDay` alongside `MemberSetAside` and `MemberPreferences`, and returns the minimum set; locked teasers already suppress themselves through `ShowLockedWork` |
| `Progression/Profile` | composed view | `MemberProfile` gains `IsQuietToday` so the parent board can show the neutral fact; the streak already zeroes through `ShowsStreak` |

**Roles: only the member may declare their own quiet day.** Not a parent, not on behalf of — which
is the opposite of `Complete` and `Decline`, and deliberately so. A capacity signal somebody else can
set about you is a label, not a signal. §5.3 states this and it should be in the validator's
`<remarks>`, because the "consistency" argument for adding a parent path is obvious and wrong.

⚠️ Note the asymmetry against `Decline`, which a parent *may* use on a child's behalf — that one
clears a demand *for* somebody, which is help; this one makes a claim *about* somebody, which is not.

## What is owed

**Done when:** a member can declare a quiet day from their own header in one tap; their board
collapses to their minimum set; the state ends by itself at midnight; a parent sees it as a
present-tense fact and cannot see how often it has happened; and no surface anywhere prompts for it.

**Verify by:**
- `Source/Varde/Household/Members/QuietDays/for_QuietDay/when_asking_whether_today_is_quiet/` —
  `and_it_was_declared_today`, `and_it_was_declared_yesterday_and_never_ended` (**false** — it ended
  at the day boundary), `and_it_was_ended_the_same_day`, `and_nothing_was_ever_declared`.
- `Source/Varde/Chores/Board/for_boardState/when_building_the_board/and_the_member_declared_a_quiet_day.cs`
  — only the minimum set, no locked teasers.
- `…/and_the_minimum_set_is_empty.cs` — an empty board, which is the default and must be a legitimate
  outcome rather than an error state.
- `Source/Varde/Household/Members/DeclareQuietDay/when_declaring_a_quiet_day/and_a_parent_declares_it_for_a_child.cs`
  — **refused**. Mutation-prove it: relax the rule to `session.Is(id) || session.IsParent` and confirm
  this spec goes red. Without that, the asymmetry against `Decline` is a comment.
- `Source/Varde/Household/Members/QuietDays/when_deciding_what_leaves_the_server/` — the read model's
  property list is pinned to exactly two dates.

**Size by:** two new state-change slices, one new state view, one changed preference field, two
changed composed views. Four to five slices — the largest record in this set, and most of it is the
board-side plumbing rather than the mechanic.

## What would make this a bad idea

- **A parent will want the history, and refusing is a values call, not an empirical one.** §8 of the
  design brief rates its own confidence here as *medium* and says so. "Quiet days per month" is a
  completely reasonable thing for a parent to want, and the argument against it is that the moment it
  is a number, the self-report acquires a consequence and stops being honest inside a fortnight. That
  is an argument, not a measurement, and the household is entitled to disagree with it.
- **It might be used every day**, at which point the board is empty every day and the app has
  helpfully removed itself. The honest answer, per D10's own tradeoff paragraph, is the same: *if
  nothing ever gets done, the answer is fewer chores, not a removed escape hatch.* But that answer is
  cheap to write and expensive to live with.
- **It is a lot of slices for a household of four.** Four or five slices, two new event types, a new
  preference field, and two composed views changed — against a mechanic that is one control. If the
  budget only stretches to part of it, the part worth having is the **board collapsing**, and the
  part that can wait is the parent-facing fact.
- **The minimum set is a decision a seven-year-old has to make about a hypothetical bad day.** §3.9's
  claim that a good day is the only time anybody can choose it well is persuasive and is also asking
  a child to plan for a state she is not in. Defaulting it to *nothing* is what makes this safe: the
  feature works with no configuration at all, and the minimum set is an optimisation for people who
  want one.
