# A bedtime claim now waits in the pull-only inbox and visible parent badge

✅ **Closed by D15's pull-only decision and the landed inbox surfaces.**

A reward claim is always projected into `MemberInbox` and counted by `UnreadNotifications`; the
parent shell and parent home expose that count where a parent already looks. Quiet hours can suppress
only diagnostic delivery, not the durable pull-side notice. The summary-delivery proposal below is
retained as the mechanism D15 explicitly refused.

## What was traced

`NotificationDispatcher.Reach`, read in full:

```
var quietHours = await HouseholdQuietHours.Current(readModels);
if (quietHours.Covers(timeProvider.GetLocalNow().Hour))
{
    HeldForQuietHours(logger, kind);
    return;
}
```

It returns. There is no queue, no retry and nothing that fires later. Default quiet hours are
**21:00–07:00**. So a `RewardClaimed` appended at 21:30 is delivered to nobody, on any channel, at
any point afterwards. The notice is in `MemberInbox` and the badge counts it, and that is the whole
recovery path.

The log line says it plainly: _"Quiet hours; {Kind} was not delivered and waits in the inbox."_

## Why it earns its place

[`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) opens with the reason the module exists:

> A reward claimed is a promise made to a child, and the app cannot keep it: the film evening happens
> because a parent makes it happen. **A claim nobody finds out about is a promise that breaks
> quietly**, and product research on this category is blunt that a broken promise is worse for trust
> than never having promised.

Emily has 40 kr of earnings, and at half past nine on a Friday — after teeth, in bed, on the phone
she was allowed to borrow — she claims _filmkveld_. That is the single most emotionally loaded action
in the app, it is the one thing only a parent can deliver, and it is delivered into silence. Saturday
she asks about the film evening. Nobody knows.

**Bedtime is when a child claims a reward.** It is the end of the day, the balance is at its highest,
and it is the moment she is thinking about the weekend. The one window the module protects is the one
window the claims arrive in.

§4 already anticipates half of this and answers it correctly:

> There is deliberately **no catch-up burst** when quiet hours end: a phone that buzzes eleven times
> at 07:00 has moved the interruption rather than removed it, and everything it would have said is
> already waiting.

That reasoning is right about a _burst_. What it assumes is that somebody will look — and the whole
premise of the module is that _"nothing told a parent to go and look"_ is the hole it was built to
fill. Quiet hours reopened it for ten hours a day.

## The fix, and why it is not the thing §4 refused

**One delivery when quiet hours end, carrying the digest, never the individual notices.**

That is not a burst. It is one buzz, and its payload is `NotificationDigest` — _"Emily fullførte 4
oppgaver"_, _"Emily ba om filmkveld"_ — which is exactly the shape the digest was built to be and has
never once been used for. Everything §4 argues against (eleven buzzes at 07:00) is still refused;
what changes is that the ten hours of silence end with a fact rather than with a hope.

Three properties that keep it honest:

| Property                                                                                | Because                                                                                                                             |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| It fires **only if there is something unread**, and only for members who have something | A daily "nothing happened" is a notification about the absence of facts, and `NotificationKind` deliberately has no member for that |
| It is **one delivery per recipient**, carrying counts                                   | Ten lines is the burst. One line grouped by member, kind and day is the digest                                                      |
| It **changes nothing durable**                                                          | The inbox already holds all of it. This is the nudge, and nudges are not facts                                                      |

⚠️ **Where the state lives is the same question the sibling record answers**, and they should be
built together: the dispatcher needs to know it has not yet delivered today's opening summary, and
that cannot be an event — §3's rule is that the reactor never spawns a command, and §6 argues against
a `NotificationDelivered` event because it makes delivery durable and invites retry logic. So it is
process-local state on the dispatcher, and losing it on restart costs **one extra summary**, which is
the harmless direction. See
[`DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md),
whose per-recipient interval is the same mechanism from the other side.

⚠️ **And it needs a trigger, which the module currently has none of.** Everything here is driven by
an event arriving. Nothing in `Notifications/` runs on a clock, deliberately — there is no timer, no
sweep and no handler for something that failed to happen, and `NotificationReactor`'s `<remarks>` is
where that refusal is written down. A quiet-hours-end delivery **is** a clock trigger, and that is a
genuine departure to make on purpose rather than in passing. The cheapest honest version avoids it
entirely: **deliver the summary on the first event after quiet hours end** — the household is awake,
something happened, and the summary rides along with it. It is slightly late, needs no scheduler, and
is the reversible choice. Recommend that, and name the timer as the alternative if the household
finds the delay real.

## What it touches

- **[`domain.md`](../../.ai/rules/domain.md)** — untouched. No kind is added, nothing counts what did
  not happen, and the summary reports only facts that are already in the log.
- **[`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §3** (no retry, no queue, no delivery receipt) —
  compatible: nothing is held and nothing is re-attempted. A summary composed at send time from the
  inbox is a read, not a queue.
- **§4** (no catch-up burst) — compatible, and this record is the reason to write down _why_ one
  delivery is not a burst, so the next reader does not undo it in either direction.
- ⚠️ **Conditional on the same §6.6 ruling** as its two siblings. If the owner closes notifications
  as decided-no, the correct fix for this hole is a different one entirely — the inbox badge becomes
  the only mechanism, and it has to be visible on the surface a parent already opens.

## Where it lands

`Notifications/Delivery/NotificationDispatcher` and `Notifications/Digest`. **No new slice, no new
event, no new read model, no new `NotificationKind`.**

**Done when:** a `RewardClaimed` appended at 21:30 with default quiet hours reaches each parent
exactly once, as part of one summary delivery, at or after 07:00 — and a night in which nothing
happened produces no delivery at all.

**Verify by:**
`Source/Varde/Notifications/Delivery/when_the_house_wakes_up/and_a_reward_was_claimed_at_bedtime.cs`
asserting one delivery per parent carrying a count rather than a title, and
`.../and_nothing_happened_overnight.cs` asserting no delivery at all. `TimeProvider` is already
injected, which is how the existing quiet-hours specs pin the hour without waiting.
Mutation: return early from the summary path and the first spec goes red — the same shape as today's
defect, which is worth pinning precisely because today's behaviour looks deliberate in the log.

**Size by:** no slices. One changed service, one reuse of `NotificationDigest` on the delivery path,
one new spec folder. Shares its state with
[`DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md)
and should be built with it.

## What would make this a bad idea

- **If it becomes eleven buzzes at 07:00.** That is precisely what §4 refused, and this is only
  defensible while it is one delivery carrying counts.
- **If it fires on an empty night.** "Good morning, nothing happened" is a notification about the
  absence of facts, and it is the first step toward "nothing was done yesterday", which the module
  has no kind for on purpose.
- **If it grows into a daily summary.** A morning report of yesterday is a report card on a day
  nobody can still act on — the same argument `Kitchen/Balance` already makes about a suggestion
  offered on a Sunday about a week that is over.
- **If it acquires a scheduler before anyone has proved the delay hurts.** A cron on a home server is
  a thing that fires at 03:00 after a power cut, and this module has deliberately avoided owning one.
