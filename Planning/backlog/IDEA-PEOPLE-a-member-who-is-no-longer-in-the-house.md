# Nobody ever leaves, and the picker is the first thing a child sees

✅ **Fixed 2026-09-06: the reversible lifecycle, household announcement and strict concurrency
boundary are built.**

**Status 2026-09-06:** `StepBack`, `Rejoin`, `MemberSteppedBack`, `MemberRejoinedHousehold` and
`Member.IsHere` are implemented and specced. Stepped-back members leave the picker, family overview,
helping route and new-assignment choices; their history, resolvable name and unsettled rewards remain.
They receive neither inbox composition nor delivery while away, and administration can welcome them
back. Sign-in, `/me`, and cookie validation all reject an away member. Parent controls retain access
to an away member's history, ledger and unsettled rewards. Step-back and rejoin are pull-only
household inbox facts. The canonical Administration stream closes the cross-member floor:
ten simultaneous live demotion pairs each committed one transition, rejected the other with a
Chronicle concurrency violation, and never projected zero administrators. A live 5/5 retained-
history check settled Emily to zero with no promises, stepped her back, removed her from the active
projection, and opened her ledger from the parent family surface.

## What was found

The findings and proposal below record the original pre-implementation state; current implementation
status is above.

There is no `MemberLeftHousehold`, no archive flag and no `IsActive` on `Listing.Member`.
`Member.Everyone` returns everybody who ever joined; `Progression/Profile` sorts them by role then
name; `MemberPicker.tsx` renders that list. The only way a member stops appearing is if the event
store is destroyed.

## Why it earns its place

The picker is the app's front door, and its best-argued property is that **it never re-sorts**,
because _"a child navigates it from memory and a list that reorders itself destroys that"_
(`UX.md` §3.1 — [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §4.6 calls it some of the best
autistic-friendly interaction design in the app, arrived at entirely on child-usability grounds).

A list that only ever grows preserves that property and degrades it a different way: the grid a
seven-year-old navigates _by position_ gains a row when the household hosts an au pair for a summer,
and keeps it in December.

Three cases, all ordinary:

- **A babysitter, on a Friday.** She needs to tick the shopping list and see how the evening routine
  is meant to go. She does not need a level, a balance, or a tile on the picker three months later.
- **A grandparent for three weeks.** The same, for longer, and with a real stake in how the mornings
  run.
- **Somebody who genuinely leaves.** A child who moves out at nineteen. Nothing about her history
  should be deleted — her completions are the household's record, and `ChoreCompleted` copies its
  title, kind, reward and level _"so that re-pricing a chore cannot rewrite what a child was
  promised"_. But she should not be on the kitchen wall.

## The shape

`Household/Members/StepBack`, administrator only, emitting `MemberSteppedBack` on the member's
stream. The reverse is `Household/Members/Rejoin` emitting `MemberRejoinedHousehold`.
`Listing.Member` gains `IsHere`, driven by `[SetValue<…>]` on the two events and defaulting true —
the same shape `ChoreDefinition.IsRetired` uses, which [`slice.md`](../../.ai/rules/slice.md) names as
the one legitimate parameter default on a read model.

**Named for what a person did, not for a deletion.** The chore catalogue already made this call:
`ChoreRetired`, not `ChoreDeleted`, _"because the completions already recorded stay valid and the
kroner already earned stay owed"_. Every word of that is true of a member, and more so.

What must hold:

| Rule                                                              | Because                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nothing is deleted and nothing is deducted                        | An event store keeps every value forever, and this app's constitution is that nothing decreases. A member who steps back is still owed whatever `MemberStanding.Owed()` says, and the payout queue still shows it until a parent settles it          |
| The member stays resolvable by id                                 | `NotificationLog` copies names onto notices precisely so a rename cannot rewrite what somebody was told. A stepped-back member's name has to keep resolving on old notices, so `Member` stays queryable — this is a flag, not a filter at the source |
| The last administrator cannot step back                           | The same floor `SetRole` needs, now enforced through canonical Administration authority — see [`DEFECT-PEOPLE-a-member-cannot-change-role.md`](DEFECT-PEOPLE-a-member-cannot-change-role.md)                                                         |
| Off the picker, off the family view, not a notification recipient | Those are the three "who is here" surfaces                                                                                                                                                                                                           |
| The household is told, once                                       | `NotificationKind.MemberJoined` exists because the picker changing under a seven-year-old with no explanation is worse than a line saying who arrived. A tile leaving is the same event from the same seat                                           |

## ⚠️ The owner question underneath it: what a babysitter _is_

A babysitter is not a `Child` and is not a `Parent`. Given `Child` she is in the levelling game and
accruing kroner. Given `Parent` she can define chores, reassign the adults' work and settle rewards —
the same authority as the people who live there. Neither is what the household means, and
[`domain.md`](../../.ai/rules/domain.md) states the ladder as settled: `Child → Parent →
Administrator`, authority not age. **This record does not pick an answer.**

| Answer                                                                                                                                                 | What it costs                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Give her `Parent` and accept it. The boundary is the LAN; the threat model is a sibling claiming somebody's chores, not a babysitter settling a reward | Nothing to build. Hands out a real authority the household may not want to hand out |
| A fourth rung between `Child` and `Parent` — reads everything, ticks lists and household tasks, earns nothing and settles nothing                      | A product change. Touches every `[Roles]` in the tree and every rule in `Notified`  |
| **A credential-less `Child` named for what she is** («Barnevakt», «Mormor»), with `ShowLevels = off`, who steps back when she goes home                | Nothing new beyond this record's own slices                                         |

**The third is the recommended default if nobody rules**, on the ground that it is the only
reversible one — the same reasoning [`Decisions/README.md`](../Decisions/README.md) applies to an
open decision's recommended default. It composes two things that already shipped:
[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md) permits a member with no
credential at all, and [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)'s
`ShowLevels = off` is a _real_ opt-out rather than a hidden game — it unlocks everything, so she is
not locked out of work by a level she does not have. She can read the lists, tick the shopping, see
how the bedtime routine goes, and settle nothing.

## What it touches

- **[`domain.md`](../../.ai/rules/domain.md)** — nothing decreases (a stepped-back member keeps
  everything owed); the roles ladder (named as a question, not answered).
- **[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)** — what makes the
  guest answer work at all.
- **[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)** — what keeps a guest out of the game
  without keeping her out of the house.
- **D4.** Untouched.

**Done when:** an administrator can take a member off the household's surfaces and put them back; the
last administrator cannot; a stepped-back member's completions, balance and notices all still
resolve; the payout queue still shows what they are owed; and the picker's remaining faces keep the
positions they had.

**Verify by:**
`Source/Varde/Household/Members/StepBack/when_a_member_steps_back/and_they_are_the_last_administrator.cs`
(refused);
`.../and_they_are_still_owed_money.cs` asserting `PayoutQueueEntry` still lists them;
`Source/Varde/Household/Members/Listing/for_Member/when_a_member_has_stepped_back/` asserting `IsHere`
is false and every other field is untouched;
a spec beside `MemberPicker.tsx`, in the shape of `Chores/Board/for_boardState/`, asserting the
remaining tiles keep their index.
Mutation: filter stepped-back members out of `Member.Everyone` instead of flagging them, and the
still-owed-money spec goes red — which is the failure mode worth guarding, because filtering at the
source is the obvious implementation and it silently erases a debt.

**Size by:** two new state-change slices (`StepBack`, `Rejoin`), one changed state view (`Listing`),
one changed composed view (`Progression/Profile`), one changed React surface (`MemberPicker`), one
appended `NotificationKind` if the household should be told.

## What would make this a bad idea

- **If it deletes anything.** An event store keeps every value forever and that is the feature. A
  member who left is a member whose record is finished, not absent.
- **If it is used as a punishment.** "Taking somebody off the board for a week" is a penalty, and
  this app has none. The command is administrative, reversible in one tap, and should read that way
  everywhere it appears.
- **If the guest question is answered by adding a role in passing.** That is a product change and
  [`domain.md`](../../.ai/rules/domain.md) says so.
- **If a stepped-back member's name stops resolving.** Then every notice, completion and payout that
  points at them renders a blank, and the household's record of last year quietly becomes unreadable.
