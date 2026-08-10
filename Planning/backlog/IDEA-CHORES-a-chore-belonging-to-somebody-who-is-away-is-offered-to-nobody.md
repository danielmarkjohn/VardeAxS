# A chore belonging to somebody who is away is offered to nobody, and the table still has to be set

🟡 **`AssignedTo` is permanent or absent, with nothing in between.** A chore is either one member's
forever or open to everyone forever. So a week at farmor's takes that member's chores off the
household's board entirely — the work does not move, it *disappears*.

## What is actually true

`Chores/Board/Board.cs` filters a member's board to
`chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet`. There is no third state and
no date on it. `Chores/Define` sets `AssignedTo` once; today nothing can change it at all (see
[`DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md`](DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md)),
and even with an edit command the only available move is *permanent reassignment* — which somebody
then has to remember to undo.

The right shape for "for this week only" does not exist.

## Why it earns its place

**The concrete situation — høstferie.** Emily is at farmor's from Monday to Friday. «Dekke bordet»
is hers, every school day, 6 experience, Plikt. For five days the household still eats at a table
that still needs setting, and:

- **Emily's board** offers five cards to an empty kitchen. Nothing punishes her for it —
  `BoardEntry` has no overdue state and tomorrow's board is computed fresh
  ([D10](../Decisions/DECIDED-D10-a-decline-is-free.md)) — which is exactly right and is not the
  problem.
- **Nobody else's board** mentions it. The chore is assigned, so it is not open, so it is on no other
  member's board. The household's own record of a piece of work it agreed to do has gone quiet for a
  week, and the only thing standing in for it is somebody remembering.
- **On Friday** a parent who wants the board to be true again has one tool: retire the chore, or edit
  it to open and then edit it back. Both are chores about chores.

The same shape recurs constantly and none of the instances are exotic: a child ill for three days, a
sleepover, a parent away for work, a weekend at the other parent's, a school trip. **The household's
list of what needs doing should survive one member being elsewhere**, and right now the correctness
of the board is coupled to everybody being home.

**Why this is not solved by the decline.** «Ikke i dag» removes a card from *the declining member's*
board and deliberately touches nothing else — D10 is explicit that it *"appears on nobody else's
surface"*, and that is load-bearing, because the alternative is a refusal that reports you. A decline
is the right tool for "I am not doing this"; it is the wrong tool for "I am not here", because the
second one is information the household actually needs.

## What it is

Two pieces, and the second is the one that matters.

**1. An absence is a span, held as two dates.** `Household/Members/Away` — `AwayFrom`, `AwayUntil`,
latest span only, `IsAwayOn(date)` as a pure function. **No history, no count, no collection**, in
exactly the shape `NEURODIVERGENCE.md` §5.3 specifies for the quiet day and for the same reason: the
trend must be unrepresentable without a new projection, because an attendance record of a child is
one `GROUP BY` from a document nobody should have.

**2. An assigned chore falls back to open while its member is away.** `Board.ForMember` already
takes `today`; the rule becomes: a chore assigned to a member who is away today behaves, today, as
though it were `MemberId.NotSet`. It appears on everybody's board, marked as work rather than as
somebody's failure. The away member's own board is empty, which is the honest rendering of a day
they are not having.

Nothing is transferred. Whoever completes it earns what it pays, on their own stream, at their own
level, exactly as an open chore already works. **There is no notion of "doing somebody's chore for
them"** and there must not be — that phrase is the seed of a favours ledger between siblings.

## What it touches

| Rule | Consistent? |
|---|---|
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing ranks one member against another | Yes, **provided the card never says whose it normally is.** «Dekke bordet» appearing on a sibling's board is household work; «Emilys plikt» appearing there is a comparison, and it is the one thing that would make this feature harmful. `BoardEntry.IsMine` already exists and must stay a boolean about the reader, never a name. |
| [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) — only an Oppdrag carries money | Yes, untouched. An Oppdrag covered by a sibling pays that sibling what the chore says, through `UnlockLadder.RewardFor` as usual. |
| [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) — a level gates availability | **Watch this.** A chore assigned to a nine-year-old at `UnlocksAt = 10` becoming open does not become *available* to a four-year-old — the ladder still gates it, correctly. So a covered chore may fall back to open and still be visible to nobody. That is the right answer and it will look like a bug; say so in the `<remarks>`. |
| [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) | Yes. Away and set-aside are different facts and must never be summed, displayed together, or derived from each other. |
| `domain.md` — nothing decreases | Yes. Being away costs nothing. No experience, no money, no total moves, and the streak — for the members who have one on — is the only thing that notices, which is [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)'s whole argument for why it is off by default. |
| `NEURODIVERGENCE.md` §6.8 — no predicting the user | Yes, **as long as absence is declared and never inferred.** "You have not completed anything for three days, are you away?" is §6.8, and it is the obvious next feature. |

## Which module and which slices

**Chores** for the visible half; **Household** for the fact.

| Slice | Type | Contents |
|---|---|---|
| `Household/Members/Away` *(new)* | state change + state view | `GoAway(MemberId, DateOnly From, DateOnly Until)` and `ComeBack(MemberId)`; `MemberWentAway(DateOnly, DateOnly)`, `MemberCameBack(DateOnly)`; `MemberAbsence(MemberId, DateOnly From, DateOnly Until)` with `IsAwayOn(DateOnly)` and **no history query** |
| `Chores/Board` | composed view | reads absences; an assigned chore whose member is away today is treated as open today; the away member's own board is empty |
| `Progression/Profile` | composed view | `MemberProfile` gains `IsAwayToday`, so the family view can render the fact rather than an unexplained empty board |

Both events carry `DateOnly`, never `DateTime` — `slice.md` invariant 2, and here it is the whole
point: an absence is a span of household days, not an instant in a time zone.

**Roles.** A parent may declare a child's absence, and a member may declare their own. This is the
opposite call from the quiet day, and the difference is what the fact is *about*: a quiet day is a
claim about a person's capacity, which only they can make; an absence is a claim about where the
household's people are, which a parent making travel arrangements plainly can. Write that
distinction into the validator's `<remarks>`, because "be consistent with `DeclareQuietDay`" is the
obvious review comment and it is wrong.

⚠️ **This is invisible without somewhere to see it.** `NEURODIVERGENCE.md` §3.11.6 asks for a single
*"what is on today, for everyone"* view and the app does not have one — `BoardEntry.ForMember` is
per member, and `Progression/Profile/FamilyView.tsx` shows standings rather than today's work. A
chore that falls back to open, in a household where nobody looks at anybody else's board, has fallen
back to nowhere. **Either that view is a prerequisite or this record is half a feature**, and the
honest ordering is that view first.

## What is owed

**Done when:** a parent can record that a member is away between two dates; the away member's board
is empty on those days; a chore assigned to them appears on the boards of the members whose level
allows it; the card names nobody; and the arrangement ends by itself on the return date with nothing
to cancel.

**Verify by:**
- `Source/Varde/Household/Members/Away/for_MemberAbsence/when_asking_whether_a_member_is_away/` —
  `and_today_is_the_first_day`, `and_today_is_the_last_day` (**inclusive**, and pinned, because
  fence-post errors here silently unmark a day), `and_they_came_back_early`, `and_nothing_was_declared`.
- `Source/Varde/Chores/Board/for_boardState/when_building_the_board/and_the_member_it_is_assigned_to_is_away.cs`
  — the chore is on a sibling's board.
- `…/and_the_sibling_has_not_levelled_far_enough.cs` — it is **not**, and the spec says so out loud,
  because this is the case a future reader will file as a defect.
- `…/and_the_away_member_looks_at_their_own_board.cs` — empty.
- `…/and_a_chore_open_to_anyone_is_unaffected.cs` — no change; this is the regression guard for the
  fallback leaking into the ordinary path.
- `Source/Varde/Household/Members/Away/when_deciding_what_leaves_the_server/` — two dates, and the
  property list is pinned.

**Size by:** one new slice carrying two commands, two events and a read model; two changed composed
views. Plus, realistically, the household today-view named above, which is a slice of its own.

## What would make this a bad idea

- **Families already solve this by talking**, and the app modelling it may be pure ceremony. Somebody
  has to remember to record the absence, which is the same act of remembering that setting the table
  needed. The feature only pays for itself if declaring an absence is genuinely one tap and genuinely
  gets used, and there is no evidence here either way — nobody has used any of this
  ([`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md)).
- **It is an attendance record of a child**, however carefully shaped. Two dates and no history is
  the same defence the quiet day uses, and it is a *convention plus a projection shape*, not a
  guarantee. Somebody who wants "days away this term" can have it with one new read model, and they
  will want it the first time a school asks.
- **The fallback might be the wrong default.** A household could reasonably prefer that Emily's
  chores simply pause — the table gets set by whoever sets it, without the app turning it into a card
  on a sibling's board that they can now be seen not to have done. That is a real position, it is
  arguably more consistent with D10's "nobody was promised it", and it would make this record's
  second half unnecessary. **It is a question for the owner**, not a technical choice: *when somebody
  is away, does their work become the household's, or does it pause?*
- **The word "away" is doing two jobs.** Ill at home and away at farmor's are the same to the board
  and completely different in the kitchen. Collapsing them is what keeps this to two dates; it also
  means the app will show «borte» about a child asleep upstairs with a fever, and somebody will want
  a second word within a month. Adding one is how this becomes a status field.
