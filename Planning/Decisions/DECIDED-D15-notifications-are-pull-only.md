# D15 — Notifications are pull only, and never push

> **Status:** DECIDED 2026-08-07
> **Owner:** Owner   ·   **Enforced by:** **not verified** — no spec can assert the absence of a
> transport, the same shape as [D3](DECIDED-D3-no-punishments-scores-or-leaderboards.md).
> The mutation that would settle it: add a
> `PushSubscriptionRegistered` event and a per-member subscription read model, and see whether
> anything rejects them. Nothing would. What *is* structural is the deletion — with
> `WebPushNotificationChannel.cs` gone there is no seam sitting there asking to be filled in, and
> `Source/Varde/Notifications/Delivery/when_telling_the_household/` keeps passing either way, because
> its three specs substitute `INotificationChannel` rather than naming a real one.
> **Raised by:** [`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.6, against a module
> built the other way — surfaced by
> [`../backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](../backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md),
> which names the unanswered owner question underneath three backlog records

## Decision needed

The Notifications module is built, green, and specced: audience routing, per-member preferences,
household quiet hours, a digest, an inbox, read receipts. `WebPushNotificationChannel` implements the
delivery seam and sends nothing, waiting on a VAPID key pair, a subscription store and a service
worker. Delivery is **on by default for parents**.

Wire the transport, or refuse it?

## Why it's needed

**It is being decided by inertia otherwise.** Three design documents point at the same hole from
three directions and none of them closes it: `HOUSEHOLD.md` §5.6 leaves notifications open pending
*"the household deciding it wants to be interrupted"*; `KITCHEN.md` §6.6 leaves pushing observations
open pending a delivery decision; and `NEURODIVERGENCE.md` §6.6 says **"Close both as decided-no."**
Meanwhile a fully-built module with delivery defaulted on sits between them, one NuGet package and
one key pair away from being a household that gets pinged.

**And the module's own delivery path already has a hole in it.** `NotificationDispatcher.Reach`
checks quiet hours and returns:

```csharp
var quietHours = await HouseholdQuietHours.Current(readModels);
if (quietHours.Covers(timeProvider.GetLocalNow().Hour))
{
    HeldForQuietHours(logger, kind);
    return;
}
```

There is no queue, no retry, nothing that fires later, and the default window is 21:00–07:00. So a
`RewardClaimed` appended at 21:30 — bedtime, phone borrowed, balance at its highest, which is exactly
when a child claims a filmkveld — is delivered to nobody, on any channel, ever. Two backlog records
propose fixes for that and for the unbatched transport beside it. Both are careful, both are correct,
and both are engineering effort spent perfecting a mechanism nobody has decided the household wants.

## Decision

**Nothing in this application ever arrives uninvited.** A notification is a fact waiting on a screen
you chose to open.

Never built, and this is the whole list:

- **No Web Push.** No VAPID key pair, no configuration to hold one, no secret to mount.
- **No subscription store.** No `PushSubscriptionRegistered`, no `PushSubscriptionExpired`, no
  per-member or per-device subscription read model.
- **No service worker**, and no notification-permission prompt.
- **No NuGet package for RFC 8291 payload encryption or RFC 8292 VAPID JWTs.**
- **No e-mail, no SMS, no third-party push vendor**, now or as a substitute later.
- **No scheduler, timer, cron or sweep in `Notifications/`** — no catch-up burst, no quiet-hours-end
  summary, no per-recipient delivery interval.

**The inbox stays, in full, and is the mechanism.** `MemberNotificationLog`, `MemberReadReceipts`,
`MemberInbox`, `UnreadNotifications`, `NotificationDigest`, `MarkRead`, `MarkAllRead` and
`MemberNotificationPreferences` are all unchanged. No event is added and no event is removed.

**This closes the quiet-hours drop by construction** — there is no delivery left to lose. It closes
it by removing the promise, not by keeping it, which is the honest description and is why the
paragraph below exists.

## Reason

### The harm is specific, and it is the harm this household is designed around

`NEURODIVERGENCE.md` §6.6, in its own words: *"to a monotropic person an interruption is not a nudge,
it is the destruction of a state that costs as much to rebuild as it cost to enter … To a
demand-avoidant person an uninvited demand is the highest-friction delivery mechanism that exists."*
Both descriptions apply to people in this house. A reminder is not a small thing that helps a bit; it
is the single most expensive way to deliver information to the specific readers of this app.

The document also states the distinction the entire ruling rests on: **"A nudge found on a screen you
opened is a fundamentally different object from one that arrives."** Same sentence, same information,
same read model — the difference is entirely in who initiated it, and that difference is the product.

### The practical argument is the same argument

*"A household app that pings about the washing-up gets muted inside a week and takes everything
useful with it."* A muted app is a dead app, and the mute is permanent and undiscoverable: nobody
turns notifications back on. So the downside of getting this wrong is not "some noise" — it is losing
the reward loop entirely, in the fortnight before anyone has decided whether they like it.

### What the transport would have cost, beyond the interruption

Refusing it also refuses a stack of second-order commitments, each of which is a real thing to own on
a home server with no operator:

- A **VAPID private key** is a long-lived secret that must be generated once, kept out of the
  repository, mounted into the container, and never lost — losing it invalidates every subscription
  silently.
- A **subscription store** holds per-device credentials that must never reach a read model a query
  returns, which is the discipline `Household/Members/Credentials/` maintains by having no query
  method at all. That is a rule easy to state and easy to break with one helpful addition.
- A **service worker** is a second, independently-cached copy of the application living on every
  phone in the house, and it requires a secure context — which the LAN is not, by default, and which
  [`../backlog/IDEA-PLATFORM-the-lan-is-not-a-secure-context.md`](../backlog/IDEA-PLATFORM-the-lan-is-not-a-secure-context.md)
  measures as a per-device certificate-trust step nobody has written down.
- A **NuGet dependency** for encryption and signed JWTs, in a repository whose stated policy is not
  to acquire transitive trees for code paths that cannot run.

None of these is decisive on its own. Together they are a substantial permanent surface, bought to
deliver an interruption the design corpus says to refuse.

### What was rejected, and why the rejections are of good work

Two backlog records propose real fixes and both are refused **as mechanisms**, not as reasoning:

- **A per-recipient minimum delivery interval** (`the-digest-batches-a-screen-not-a-phone`, option
  (c)). Correct analysis — a coalescing window is a queue wearing a different hat, and the interval
  is the only one of three options that reduces how often a phone actually buzzes. But it is
  process-local state added to make an unwanted mechanism bearable.
- **One summary delivery when quiet hours end** (`a-claim-made-at-bedtime-reaches-nobody-ever`).
  Also correct — one buzz carrying the digest is genuinely not the catch-up burst §4 refused. But it
  is still a thing that arrives, and its own record admits it needs either a clock trigger the module
  has deliberately never owned, or a ride-along on the next event.

**Rejecting the mechanism is cheaper than perfecting it**, and it is the reversible direction: the
transport can be built later by someone holding a household that has asked for it. Neither of those
records can be un-built once a family is used to being pinged.

### The tradeoff, stated honestly

**A claim made at bedtime still reaches nobody until somebody opens a screen.** Pull-only does not
make that hole disappear. It reassigns it: the badge and the inbox are now the *only* mechanism, so
they have to be good, and today they do not exist — `Source/Varde/Notifications/` contains not one
`.tsx`. This ruling therefore creates an obligation rather than removing work. Emily can still ask
about the film evening on Saturday and find that nobody knew.

That is accepted for a specific reason: the failure mode of pull-only is *a parent forgets to look*,
which a more visible badge fixes and which a household can escalate on its own terms. The failure
mode of push is *the family mutes the app*, which nothing fixes. And the first failure is visible to
the household while it is happening; the second is invisible until the app is already dead.

If the household later reports that the film evening was forgotten twice, **the answer is a more
visible badge on a surface a parent already opens** — not a phone.

## Scope

**Deleted:**

| What | Why it must actually go |
|---|---|
| `Source/Varde/Notifications/Delivery/WebPushNotificationChannel.cs` | A stub whose `<remarks>` explain exactly what three things to add is an invitation, not a placeholder. Deleting it removes both the seam and the instructions |
| Its registration in `Source/Varde/Program.cs` | One `AddSingleton<INotificationChannel, WebPushNotificationChannel>()`, and the half of the comment above it that promises the transport |
| [`../design/NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §5, "What Web Push still needs" | Replaced by a pointer to this file. A design document that still specifies the refused thing outlives the refusal |

**Stays, entirely unchanged:** everything on the read side — `NotificationKind` and `Notified`,
`NotificationId`, `Inbox/NotificationLog.cs`, `Inbox/ReadReceipts.cs`, `Inbox/Inbox.cs`, `MarkRead/`,
`MarkAllRead/`, `Preferences/`, `Digest/`, and every one of their specs. The digest keeps its job:
grouping ten Saturday-morning completions into one line is a **read-side** batching that pull-only
makes more important, not less, because the inbox screen is now the only place any of it is seen.

**Stays, demoted to a diagnostic:** `INotificationChannel`, `LogNotificationChannel`,
`NotificationDispatcher` and `NotificationReactor`. They are how a person on a running household
server can see that the audience and preference rules reached the right people, and the delivery
specs already depend on them. Their `<remarks>` must say that this is now the whole of their purpose,
and that the seam does not become a transport again without a decision superseding this one.

**Left open deliberately:** `Preferences/QuietHours/` and `HouseholdQuietHours`. With nothing
delivered they govern only a log line, so they no longer earn their place — but retiring
`QuietHoursSet` is an event-shape change of exactly the kind
[`../backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](../backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md)
records, and it is cheap now and not later. **Not ruled here** — it needs its own decision, taken
before there is a real store.

**The obligation this creates.** The inbox has to be reachable, or pull-only means nothing reaches
anybody. [D13](DECIDED-D13-a-second-shell-for-the-shared-household.md) gives it `/house/inbox` and
gives preferences `/parent/settings`; on top of that the unread count has to appear on a surface a
parent already opens, rather than only on the inbox itself. That is the load-bearing frontend work
this decision makes, and it should be built before anyone concludes the notification module works.

**Three backlog records turn on this ruling**, and the curation pass should re-point rather than
silently close them:

| Record | What D15 does to it |
|---|---|
| [`../backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](../backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md) | **Closes.** Batching a transport matters only if there is a transport. Its own "owner question underneath all of this" section is this decision, and this is the answer |
| [`../backlog/DEFECT-PEOPLE-a-claim-made-at-bedtime-reaches-nobody-ever.md`](../backlog/DEFECT-PEOPLE-a-claim-made-at-bedtime-reaches-nobody-ever.md) | **Its fix is refused; its problem survives.** The record already says what to do if this is how the ruling lands — *"the inbox badge becomes the only mechanism, and it has to be visible on the surface a parent already opens."* Rewrite it around that; do not delete it |
| [`../backlog/IDEA-PEOPLE-an-assigned-task-tells-nobody.md`](../backlog/IDEA-PEOPLE-an-assigned-task-tells-nobody.md) | **Needs re-reading, probably survives.** What it asks for is a *notice* about an assigned task, and only the delivery half of it is refused. Its real blocker is unchanged: `TaskAdded` lands on the task's stream, not the owner's |

**These must never exist:** a `PushSubscription*` event or read model; a `Vapid` configuration
section; a `service-worker.js` or a `navigator.serviceWorker.register` call; a
`Notification.requestPermission()` call; a delivery channel that reaches outside the house; or a
`NotificationKind` for something that did **not** happen — that last one was already refused by the
module's own tone rules and is only more tempting once the inbox is the sole surface.
