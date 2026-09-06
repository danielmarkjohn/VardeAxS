# D15 removed the phone transport; the digest batches the pull-only inbox

🔵 **Closed by decision D15 — delivery coalescing is a refused mechanism, not missing code.**

There is no Web Push, service worker, subscription store or external delivery channel to batch. The
read-side digest remains and groups repeated facts into one line on the screen a member chose to
open. The analysis below is retained as the rejected push-delivery design.

## What was traced

Read, not guessed, in `Source/Varde/Notifications/Delivery/`:

- **`NotificationReactor`** has four `[OnceOnly]` handlers. Each calls `dispatcher.Tell(...)` exactly
  once, per event.
- **`NotificationDispatcher.Reach`** checks quiet hours once, resolves the member list, then
  `foreach (var recipient …) foreach (var channel …) await channel.Deliver(delivery)`. One delivery
  per recipient per channel **per event**. There is no window, no watermark and no coalescing
  anywhere on the path.
- **`NotificationDigest`** groups a member's unread notices by member, kind and day. It is a
  **query**, composed from `MemberInbox`. Nothing on the delivery path reads it.

So the module's own headline constraint —

> ⚠️ **Ten completions on a Saturday morning must not be ten notifications.**

— is true of the inbox and false of the transport.

**Today it costs nothing.** `LogNotificationChannel` is the only channel that does anything, and ten
log lines are ten log lines. It becomes real the day `WebPushNotificationChannel` is given VAPID keys
and a subscription store, and the failure it produces is precisely the one the module's own
introduction says kills apps in this category: a parent who turns notifications off on Sunday — and a
parent with notifications off is back to the hole the module was built to fill.

## Why the fix is not obvious

Batching delivery means holding something back and sending it later, and §3 is explicit that there is
deliberately **no retry, no queue and no delivery receipt** — _"a retry queue in a household app is a
thing that wakes people at 03:00 because the router rebooted."_ §4's "no catch-up burst when quiet
hours end" is the same argument again: _"a phone that buzzes eleven times at 07:00 has moved the
interruption rather than removed it."_ A batching window is a queue wearing a different hat.

| Option                                                                                                                                       | What it is                                                               | What it costs                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| **(a)** Coalescing window — hold a recipient's deliveries for _n_ minutes, then send one                                                     | A queue with a timer                                                     | Contradicts §3 outright. Needs a scheduler on the home server, and loses deliveries on restart          |
| **(b)** Delivery-time digest — at dispatch, ask what else is unread for this recipient today and send _that_ summary                         | No queue and no timer                                                    | Still one push per event. Reduces what is _read_, not how often the phone buzzes. Solves the wrong half |
| **(c)** Per-recipient minimum interval — deliver, then suppress that recipient's deliveries for _n_ minutes and let the inbox carry the rest | A last-delivered instant per recipient. No queue, no timer, no scheduler | One new piece of state, which §3 was written to avoid                                                   |

**(c) is the shape that fits the module's own constitution.** Nothing is held, nothing is retried,
nothing is lost, and the thing suppressed is a _nudge_ rather than a _notice_ — the inbox already
holds every one of the ten. It is also the only one of the three that actually reduces how often a
phone buzzes, which is the stated goal.

⚠️ **Where the watermark lives is the part to get right.** It cannot be an event: §3's rule is that
the reactor never spawns a command, and §6 already argues against a `NotificationDelivered` event
because it makes delivery a durable fact and invites retry logic. So it is process-local state on the
dispatcher, and losing it on restart costs **one extra push** — the harmless direction to fail in,
and worth saying out loud so nobody later "fixes" it into a projection.

Recommend **(c)** as the mechanism, with **(b)**'s summary as the payload it carries when it does
fire.

## ⚠️ The owner question underneath all of this, named rather than answered

`Decisions/` holds D1–D12 and **none of them is about whether this household wants to be
interrupted at all.** Three design documents point at that hole from three directions:
[`HOUSEHOLD.md`](../design/HOUSEHOLD.md) §5.6 leaves it open;
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.6 recommends closing it **and
`KITCHEN.md` §6.6 as decided-no**, on the grounds that to a monotropic person an interruption is not
a nudge but the destruction of a state that costs as much to rebuild as it cost to enter (§1.3), and
that a household app which pings about the washing-up gets muted inside a week. And the
`Notifications` module is fully built the other way, with delivery on by default for parents.

That contradiction should be resolved by the owner with §6.6 in front of them, not by whoever writes
the next slice. **This record and its two siblings are what to build if the answer is "keep them".**
§8 of the brief is honest that its own confidence here is high but conditional: _"if the household
explicitly asks for them, they are the household's app — but make it a decision with this section in
front of it, not a default that crept in."_

## What it touches

Nothing settled. [`domain.md`](../../.ai/rules/domain.md)'s tone rules are untouched: this changes
_when_ a nudge is sent and never _whether_ a fact exists. §3's fail-soft contract is untouched — a
suppressed delivery is not a failure and is not logged as one. `NotificationKind` gains nothing,
which matters: there is still no kind for something that did not happen.

## Where it lands

`Notifications/Delivery/NotificationDispatcher` only. **No new slice, no new event, no read model.**

**Done when:** with two channels registered and ten `ChoreCompleted` events appended inside one
minute, each parent receives at most one delivery, `MemberInbox` returns ten unread, and
`NotificationDigest` groups them into one line.

**Verify by:**
`Source/Varde/Notifications/Delivery/when_telling_the_household/and_ten_chores_are_completed_in_one_minute.cs`
asserting the fake channel recorded one delivery per parent and the inbox still holds ten.
`TimeProvider` is already injected — that is how quiet hours are specified rather than waited for —
so the interval is specifiable with no clock-watching. Mutation: remove the interval check and the
spec goes red with ten deliveries.

**Size by:** no slices. One changed service, one new spec folder. If the owner also wants (b), one
changed shape on `NotificationDelivery`.

## What would make this a bad idea

- **If the suppressed deliveries are queued and sent later.** That is the catch-up burst §4 already
  refused, relocated to a per-recipient timer.
- **If it delays the one delivery addressed to its subject.** `RewardSettled` closes a loop for the
  member who was paid, and a settlement should not wait behind four of somebody else's completions.
  Exempt `NotificationAudience.Subject` and say so in the `<remarks>`.
- **If it becomes "you have 4 unread".** There is deliberately no kind for something that did not
  happen, and "you have not read this yet" is that kind with a friendly name.
- **If it lands before the owner rules on §6.6.** Then it is an improvement to a mechanism the
  household may not want to own.
