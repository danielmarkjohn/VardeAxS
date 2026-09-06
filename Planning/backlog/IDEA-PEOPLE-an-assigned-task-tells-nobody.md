# A household task handed to somebody now reaches their pull-only inbox

✅ **Fixed 2026-09-06 without changing Planning events or adding push delivery.**

A private `TaskAssignmentLog` follows each task stream and records only named assignments with the
global event position, recipient and task title. `MemberInbox` composes those logs beside member
notices, routes `TaskAssigned` to the subject only, applies the member's preference and read receipts,
and preserves total ordering. Unassignment, completion, reopening, dropping and due dates create no
notice. The kind is enabled by default for every role and has localized inbox/settings wording.
Notifications backend specs pass 185/185; frontend compile, lint, 1449 specs and bundle pass.

## Original proposal

## What it is

Fold `Planning`'s task assignment into `Notifications`: a member who is given a task, or handed one,
finds out. [`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §6 lists this as deliberately deferred
and names why; this record is the shape it would take.

## Why it earns its place

Tuesday. One adult writes «ring rørleggeren» on the task board and assigns it to the other. It
arrives nowhere. The other adult finds out by opening the app, which is precisely the behaviour that
was already failing before the app existed.

[`HOUSEHOLD.md`](../design/HOUSEHOLD.md) is emphatic, and right, that _"the mental load this module
lifts is the remembering, not the scoring"_ — and the one person it does not tell is the one who has
just been made responsible for remembering. The same is true, more sharply, of `Tasks/Reassign`,
which is the module's **only gated non-destructive command** precisely because _"putting work on
another named person is an act of authority"_. It is an act of authority the recipient is not
informed of.

This is also the half of the app D7 exists to protect. `Notifications` currently knows about chores,
rewards and joining — the child's loop — and knows nothing about the adults' surface, which
[`HOUSEHOLD.md`](../design/HOUSEHOLD.md) argues is _"the half of the app that is still running in
March"_.

## Why it is not an afternoon

`TaskAdded(Title, Note, Due, Owner)` and `TaskReassigned(Owner)` land on the **task's** stream. Every
reducer in `Notifications/Inbox` is keyed on the member a fact is _about_, taken from
`EventContext.EventSourceId`. A reducer over `TaskAdded` keyed on the event source would file the
notice under a `HouseholdTaskId`, and `Notified.Reaches` would then be asked whether a task id is a
parent. §6 is right that _"a fact delivered by push but missing from the inbox would be worse than
one that is in neither."_

**Recommendation: a second log, `MemberAssignedWork`, keyed on the owner** — reduced from `TaskAdded`
and `TaskReassigned` by reading the owner off the **payload** rather than the context.
`MemberInbox` composes both logs. Three reasons this beats a cross-stream key on the existing log:

1. The composition is already a fold of four heterogeneous event types into one uniform shape — that
   is the third of the three reasons the module has reducers at all. A fifth and sixth source is the
   pattern working, not a new one.
2. Notice ids are the household log position plus one, so ordering across two logs is free and
   total, with no clock and no tie-breaking.
3. It leaves `MemberNotificationLog`'s invariant intact — _everything on it is about the member it is
   keyed on_ — which is the property `Notified.Reaches` depends on. Breaking that invariant to save a
   read model is how the audience rules start being wrong in ways nothing catches.

## ⚠️ The tone constraint, and it is the sharpest one in the repository

[`HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4: `TaskCompleted` carries **nothing at all** — not who,
not when, not how long — because _"a measurement of housework between cohabiting adults gets used in
an argument. Not maybe, not eventually — it is what such numbers are for."_ A notification stream is
the easiest place in a codebase to re-invent that measurement. So:

| Rule                                                                                 | Because                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Notify on `TaskAdded` **with an owner** and on `TaskReassigned`, and on nothing else | "Mamma completed 3 tasks" is the tally the module refuses to keep, delivered by another route                                                                                                                                                    |
| Audience is **`Subject`** — the new owner, and only them                             | Anything wider turns the inbox into the who-did-what feed that `ItemTicked` carrying nothing exists to prevent                                                                                                                                   |
| Nothing when a task is unassigned (`MemberId.NotSet`)                                | Handing something to nobody in particular is a destination, and nobody is not a recipient                                                                                                                                                        |
| Nothing when a due date arrives                                                      | §5.6 says there is deliberately no half-measure in the model waiting to be switched on, and "due today" is a notification about something that has **not** happened — the one thing `NotificationKind` has no member for, on purpose             |
| **One** new kind, not two                                                            | The recipient's question is identical in both cases — _this is mine now_ — and somebody who silences one would expect the other silenced. Append it; the enum's `<remarks>` explains why the numbers are wire values that may never be reordered |

**One thing this record accepts rather than solves:** a parent who assigns a task to _themselves_
will get a notice about it, because the notice is keyed on the owner and the events carry no actor —
by design, since the whole module records no actors. Fixing it means putting an actor id on a
`Planning` event, which is a much larger harm than one line in an inbox that can be marked read.
State it in the `<remarks>` and leave it.

Default preference: **on for everybody.** It is the one fact in `Planning` with an audience of
exactly one person.

## What it touches

- **[`HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4** — the anti-gamification argument. Consistent, and
  the table above is what keeps it so.
- **[`domain.md`](../../.ai/rules/domain.md)** — no scores, no comparison between members. Untouched.
- **D7** — the whole household, not a kids' chore app. This is the adults' half reaching the
  notification module for the first time.
- ⚠️ **Conditional on the §6.6 ruling**, exactly as its two siblings are — see
  [`DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md).

**No change anywhere in `Planning/`.** That is the test that this has been done right: if `Planning`
has to grow a field, the design is wrong.

## Where it lands

`Notifications/Inbox/` — one new reducer and read model (`MemberAssignedWork`), one changed
composition (`MemberInbox`), one appended `NotificationKind` member, `Notified.Audience` and
`Notified.ByDefault` extended, and `NotificationReactor` gains two `[OnceOnly]` handlers that read
the owner off the payload rather than the context.

**Done when:** assigning a task to a member puts one notice in that member's inbox and reaches them
over every enabled channel; reassigning notifies the new owner and nobody else; unassigning notifies
nobody; completing, reopening and dropping notify nobody; and no query anywhere returns a count of
tasks per member.

**Verify by:**
`Source/Varde/Notifications/Inbox/for_MemberAssignedWork/when_a_task_is_written_down/and_it_is_given_to_a_parent.cs`;
`.../and_nobody_is_named.cs` asserting no notice at all;
`.../when_a_task_changes_hands.cs` asserting the new owner is told and the previous one is not;
`Source/Varde/Notifications/Inbox/for_MemberInbox/when_a_member_has_notices_from_both_logs/`
asserting one list in log order.
Mutation: key the new log on `EventContext.EventSourceId` instead of the payload's owner, and every
spec in the folder goes red with an empty inbox — which is the failure the whole design is arranged
to avoid.

**Size by:** one new read model and reducer, one changed composition, one changed enum, one changed
reactor, two locale entries. No new stream, no change to `Planning/`.

## What would make this a bad idea

- **If completion is ever notified.** That is the tally [`HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4
  refuses, arriving by push instead of by projection.
- **If the audience widens to the household.** «Pappa fikk oppgaven» on everybody's phone is a
  who-does-what feed, and a household that can see who was assigned what can count it.
- **If a due date starts firing.** §5.6 and §6.6 both close that, and a task with no date is never
  overdue anyway.
- **If it lands before the owner has ruled on whether this household wants notifications at all.**
