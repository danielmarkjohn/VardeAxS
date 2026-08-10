# There is no way to say that today is a quiet day

> **Superseded by
> [`IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md`](IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md)**
> — the same «Rolig dag» mechanic, filed twice by two agents who could not see each other. Kept, not
> deleted: two things survive only here and the survivor points back at them — the Raymaker (2020)
> autistic-burnout argument for why a bad day is a loss of *capability*, and the reasoning that
> `MemberPreferences.BoardCap` is the wrong instrument for the minimum set because a cap answers *how
> many* and a minimum set answers *which ones*.

🟡 **The board is a function of a weekday mask and nothing else, so a Thursday when she has nothing
left computes exactly the same six cards as every other Thursday.**

## What it is

«Rolig dag» — a two-state capacity signal the member reaches for, **never a question the app asks**.
One tap from her own header; the board collapses to a minimum set she chose in advance; it ends by
itself at midnight. Specified in [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.9 and §5.3,
and not built.

## Why it earns its place

This is the case most family software silently assumes away.

Thursday. School has used everything Emily had. She comes in and the hallway tablet has six cards on
it, because the mask says Thursday. D10 gave her a way to clear them — «Ikke i dag», one card at a
time. Six taps and six small decisions, on the day she has fewest of both to spend. And the parent,
who can see perfectly well how the afternoon is going, has no way to make the app agree.

**Two findings decide the shape, and both are in the brief already.**

*What a bad day is.* Raymaker et al. (2020), *"Having all of your internal resources exhausted beyond
measure and being left with no clean-up crew": Defining Autistic Burnout*, Autism in Adulthood 2(2) —
a community-based participatory study that derived its definition from autistic accounts —
<https://doi.org/10.1089/aut.2019.0079>. ([`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §1.5
records the design; it does not record a participant count and none should be quoted from here.) The
phrase that matters is **loss of skills**: in burnout a person stops being able to do things they
could do last month. Not "won't" — the capability is temporarily gone. Anything that models a
member's normal as a target therefore fails them at the worst possible moment and then tells them so.

*Why it is capacity and not mood.* Roughly half of autistic people meet criteria for alexithymia
against 5–10 % in the general population — Kinnaird, Stewart & Tchanturia (2019), *Investigating
alexithymia in autism: a systematic review and meta-analysis*, European Psychiatry 55,
<https://doi.org/10.1016/j.eurpsy.2018.09.004>. A five-faces "how are you feeling today?" is
unanswerable for about half the intended users, and what it collects instead is *the answer the user
believes is expected*, produced under time pressure — masking, implemented as a tap target. «Rolig
dag» is a claim about the day and the body that people can actually make; «trist / glad / sint» is a
claim about an interior state that many cannot.

## The design, and every line of it is a refusal of something obvious

| Decision | Answer | Because |
|---|---|---|
| Prompted? | **Never.** Reachable in one tap from her own header; never surfaced, never asked | Adding a demand to a low day is the exact failure — including the demand to *record* that it is a low day |
| How many states | **Two** | A five-point scale invites a precision alexithymia does not supply, and invites a chart. Two states cannot be trended into anything interesting, which is the point |
| Called what | «Rolig dag» / "Quiet day" | A claim about the day. "Low energy", "bad day", "struggling" are all claims about the person |
| What it does | Board collapses to a member-chosen **minimum set**; locked teasers hidden; streak hidden; celebration to the quiet tier | The minimum set is chosen in advance, on a good day, by the member — the only time anyone can choose it well |
| Who sees it | Her, and the parent as a neutral present-tense line: «Emily: rolig dag» | A parent needs to know today. Nobody needs to know it was the fourth this month |
| Who may declare it | **Only the member, about themselves** | A capacity signal somebody else can set about you is a label, not a signal. For a child too young to reach it, the parent already knows and does not need the app to record it |
| Ends how | Automatically at the day boundary, and by her at any time | A state you must cancel is a demand you created for yourself yesterday |

**The one thing §3.9 leaves open: the minimum set.** `MemberPreferences.BoardCap` already exists and
is the wrong instrument — a cap answers *how many* and a minimum set answers *which ones*, and the
difference is the whole value: the two cards Emily can always manage are not the first two the
household sort happens to produce. Recommendation: an ordered set of chore ids on
`MemberPresentationSet`, defaulting empty, which means an empty board. `MemberPresentationSet`
already replaces every dimension at once, so it takes a list without a new pattern.

## What it touches

- **[`domain.md`](../../.ai/rules/domain.md)** — nothing decreases (a quiet day costs nothing and
  removes nothing already earned); no trend charts about a person; no quality scoring. Consistent.
- **[D10](../Decisions/DECIDED-D10-a-decline-is-free.md)** — the same "free, and records nothing
  countable" contract, and the read-model shape is **copied from `MemberSetAside` rather than
  invented**. That shape is the safeguard in both places.
- **[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)** — the minimum set lands on
  `MemberPreferences`, and the streak this hides is already off by default.
- **D3.** No ruling needed. The parent-visible line is the one thing worth stating out loud as a
  decision, because it is the seam a history would grow through — and the recommendation is that it
  stays, and stays present-tense.

## Where it lands

Two state-change slices, because two commands in one namespace would be two commands claiming one
route — `Planning/Lists/TickItem` and `UntickItem` are already split for exactly this reason.

| Slice | Command | Event |
|---|---|---|
| `Household/Members/DeclareQuietDay` | `DeclareQuietDay(MemberId)`, the member only | `QuietDayDeclared(DateOnly)` on her stream |
| `Household/Members/EndQuietDay` | `EndQuietDay(MemberId)`, the member only | `QuietDayEnded(DateOnly)` |

`QuietDay` is a state view keyed on the member holding **`LastDeclared` and `LastEnded` — two dates
and nothing else.** `IsQuietOn(today)` is a pure function over those two dates, in the same shape and
for the same reason as `DueDate.IsOverdueOn`: the durable half is the date somebody declared, the
perishable half is derived every time somebody looks, and a stored `IsQuietToday` boolean goes
silently wrong at local midnight with nothing in the log that could ever correct it.

**There is deliberately no `History()` and no count.** The read model holds the latest declaration,
not a collection of them, so the trend is not merely absent — it is *unrepresentable without a new
projection*, which is a deliberate, visible act rather than a one-line addition.

`Chores/Board.ForMember` reads it; `Progression/Profile` composes the parent-facing line.

**Done when:** a member can declare and end a quiet day from her own header in one tap; nothing ever
asks; the board collapses to her chosen minimum set; the parent's family view shows «Emily: rolig
dag» in the present tense and nothing else; the state ends by itself at local midnight; and no query
anywhere returns more than one date per member.

**Verify by:**
`Source/Varde/Household/Members/DeclareQuietDay/when_declaring_a_quiet_day/and_a_parent_tries_it_for_a_child.cs`
(refused — only the member);
`.../for_QuietDay/when_it_has_been_declared_on_four_days.cs` asserting the read model still holds one
date;
`Source/Varde/Household/Members/for_QuietDay/when_asking_whether_a_day_is_quiet/and_it_is_the_day_after.cs`
— false, with no second event appended, because the pure function crosses midnight on its own exactly
as `DueDate.IsOverdueOn` does;
`Source/Varde/Chores/Board/when_building_a_board/and_the_member_declared_a_quiet_day.cs`.
Mutation: store an `IsQuietToday` boolean on the read model and the day-after spec goes red.

**Size by:** two new state-change slices, one new state view, one changed composed view
(`Chores/Board`), one changed composed view (`Progression/Profile`), and one changed event and read
model in `Household/Members/Preferences` for the minimum set.

## What would make this a bad idea

- **If it is ever prompted.** A morning "how are you today?" is the failure this whole design is
  arranged around, and adding it later would be one line.
- **If the parent gets the history.** A parent will want it and it is an entirely reasonable thing to
  want. The answer is still no: the value of the signal depends completely on it being costless to
  give, and the moment "quiet days per month" is a number the self-report stops being honest inside a
  fortnight. It is the same call [`HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4 already made about
  measuring adults' housework — *"a measurement of housework between cohabiting adults gets used in
  an argument. Not maybe, not eventually — it is what such numbers are for."*
- **If it becomes a scale.** Two states cannot be plotted. Five can.
- **If a parent can set it about a child.** Then it is a label, and a label somebody else applies to
  you is the opposite of a signal you chose to give.
- **If it silently changes what anyone is owed.** It hides cards; it settles nothing, forfeits
  nothing and expires nothing.
