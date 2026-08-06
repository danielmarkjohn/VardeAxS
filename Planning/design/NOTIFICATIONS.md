# Notifications — design brief

> **Status:** design contract — §1–§4 are BUILT (`Source/Home/Notifications/`,
> 98 specs green); §5 is the shape only, with nothing behind it; §6 lists what
> this module deliberately does not close. 2026-08-06.

The owner's brief for the reward loop was one sentence: *"completing a task that
hands out a reward rather gives the parents notifications about it and then a
list that the parents have to follow up on."* The follow-up list already exists —
`Rewards/Queue` — and it has always had a hole in it. **Nothing told a parent to
go and look.**

That hole is not cosmetic. A reward claimed is a promise made to a child, and the
app cannot keep it: the film evening happens because a parent makes it happen.
A claim nobody finds out about is a promise that breaks quietly, and product
research on this category is blunt that a broken promise is worse for trust than
never having promised. So this module is the last link in the reward loop, not a
feature next to it.

The second finding shaped everything else. **The single biggest killer of apps in
this category is the parent becoming the bottleneck and burning out.** A
notification system is the easiest possible way to cause exactly that — ten
completions on a Saturday morning arriving as ten pings produces a parent who
turns notifications off on Sunday, and a parent with notifications off is back to
the hole this module was built to fill. So the design constraint is: **a parent
should be able to act without opening the app, and total weekly parent effort
should be minutes.** Batching and quiet hours are not polish; they are the two
mechanisms that make a default of "on" survivable.

## 1. Why notifications are a projection, not a table

Everything worth telling somebody about **already happened, and is already an
event**. `ChoreCompleted` is on Emily's stream. `RewardClaimed` is on Emily's
stream. `RewardSettled` is on Emily's stream. `MemberJoinedHousehold` opened it.
A notification is not a new fact about the household — it is one of those facts,
seen from somebody else's point of view.

The conventional answer is fan-out: at the moment something happens, write a copy
of it into every recipient's notification table. It is rejected here, and the
reasons are the ones that matter later rather than on day one:

- A member promoted from Child to Parent would have **no history**. Everything
  that happened before the promotion was fanned out to the people who were
  parents at the time, and there is no way to produce the rows retroactively
  without a migration.
- A preference changed today would leave **yesterday's rows behind**, so the
  stored state and the stated rule permanently disagree.
- A bug in the fan-out would be **unfixable**. The rows are the only record of
  what people were told, and rewriting them means rewriting history.

Composing at the query edge has none of that, and at household scale — a handful
of members, a few hundred notices — it is a handful of document reads.

So the module stores exactly **one** thing that is not already in the log:
whether a person has read something. That is the only genuinely new fact here.

| Read model | Keyed on | What it is | How |
|---|---|---|---|
| `MemberNotificationLog` | the member a fact is **about** | the notices one member's stream produced | reducer |
| `MemberReadReceipts` | the member doing the **reading** | what that person has already dealt with | reducer |
| `MemberNotificationPreferences` | the member | what they have chosen to hear about | reducer |
| `HouseholdQuietHours` | a constant household key | when the house is left alone | reducer |
| `MemberInbox` / `UnreadNotifications` | — | composed per reader at read time | query |
| `NotificationDigest` | — | the inbox, batched | query |

The notice log is keyed on the member a fact is **about**, not on whoever hears
it, and that asymmetry is unavoidable: `ChoreCompleted` lands on the child's
stream while the audience is the parents. `Notified.Reaches(kind, about,
recipient, role)` resolves the audience at read time, which is what makes the
whole thing composable.

### Reducers, and why this module has the first ones in the tree

`.ai/rules/slice.md` says there is no `IReducerFor<T>` anywhere in `Source/`, and
that adding one is a decision to raise rather than a pattern to invent silently.
**This is that decision, raised.** Three independent reasons, each sufficient:

1. **Two of the four events carry no id of their own.** A member can claim the
   same reward twice and be settled twice. A `[ChildrenFrom<RewardClaimed>]`
   collection has nothing to tell two claims apart, so it would collapse them
   into one — silently, with nothing thrown — and a parent would be told about
   one filmkveld while owing two. `for_MemberNotificationLog/when_the_same_reward_is_claimed_twice`
   is the spec that pins this.
2. **Ordering needs the event's place in the log**, which lives on the
   `EventContext` rather than on any event payload. Model-bound projections map
   event properties; a fold gets the context.
3. **Four heterogeneous event types have to become one uniform shape.** That is a
   fold, not a field map.

The `[ChildrenFrom]`/`[AddFrom]` trap documented on `MemberCompletionLog` does not
apply, for the plain reason that there are no projection attributes here to get
wrong. Each reducer method is a pure function of `(event, current, context)`, so
it replays to the same answer every time.

### Notice identity

A notice's id is **its position in the household's event log, plus one**
(`NotificationId.For`). Not a minted `Guid`. Two properties fall out and both are
load-bearing:

- **Deterministic.** Rebuilding every read model in the module produces the same
  ids, so a read receipt recorded last month still points at the notice a parent
  actually dismissed. A minted id would re-mint on replay and quietly resurrect a
  cleared inbox.
- **Ordered.** A higher id is a later fact **across every member's stream at
  once**, so "newest first" needs no clock and no tie-breaking. A timestamp on a
  per-stream projection could not promise that.

The `+ 1` exists so ids start at 1: `NotificationId.NotSet` is 0 and doubles as
the "nothing read yet" watermark, and a notice with id 0 would read as already
read to every member on their first day.

The cost, stated plainly: redacting an event would leave a receipt pointing at a
notice that no longer exists. That reads as an already-dismissed notice, which is
the harmless direction to fail in.

### What a notice carries

Display fields are **copied onto the notice**, the way `ChoreCompleted` copies
the chore's title and `RewardClaimed` copies the reward's price. Renaming "Tøm
oppvaskmaskin" next month must not rewrite what a parent was told on a Tuesday. A
notification is a record of a message that was sent, and messages do not get
edited after the fact.

⚠️ **A notice carries no money and no credential.** The amounts on it are the
same numbers already on the board and in the payout queue; nothing in this module
can move a krone. `MemberJoinedHousehold` carries a PIN verifier, which the
reducer reads and deliberately never copies — this read model is composed into a
query result and therefore into a TypeScript proxy the browser receives.

## 2. What is notified, to whom, and why

| Kind | Audience | Why |
|---|---|---|
| `ChoreCompleted` | parents, except whoever did it | a completion carrying a reward is the start of a promise only a parent can keep |
| `RewardClaimed` | parents, except whoever claimed | claiming filmkveld does not produce a film evening; a parent does |
| `RewardSettled` | the member who was paid | closes the loop: the ledger they see and the coins in their hand agree |
| `MemberJoined` | everybody except the new member | the member picker changing under a seven-year-old with no explanation is worse than a line saying who arrived |

**Nobody is ever told about their own action**, with the single exception of a
settlement, which is addressed *to* its subject. Parents do chores too — that is
what makes it a family board — and an app that pings you about what you just
tapped teaches you to ignore it within a week.

**One child is never told about another child's chores.** That is the sibling
comparison the whole app is built to avoid, and it is enforced by the audience
rule rather than by a UI decision.

### Tone — a hard product constraint

Every kind in `NotificationKind` names something that **happened**. There is
deliberately **no kind for something that did not happen**: no "chore overdue",
no "nothing done today", no "you still owe Emily 40 kr after three weeks", no
streak-about-to-break warning.

A notification in this app **reports a fact**. It never chides, never says "you
forgot", and never counts what somebody failed to do. This is the same rule as
the deliberate absences in [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md)
— no scores, no penalties, no leaderboards — applied to the one surface where it
is easiest to break. A nudge feels helpful to whoever writes it and reads as
nagging to whoever receives it. `NotificationReactor` is the class where such a
handler would be added, so its `<remarks>` is where the refusal is written down.

If a request arrives for "remind parents about unpaid rewards" or "tell Emily her
streak is about to break", the answer is that the model has no place for it — say
which invariant it violates and ask before building it.

### The commands

- `MarkRead(MemberId, NotificationId)` → `NotificationRead` on the **reader's**
  stream. `ICanProvideEventSourceId` states the choice: the notice lives on
  somebody else's stream, and keying the receipt there would mean one parent
  dismissing a message hid it from the other.
- `MarkAllRead(MemberId)` → `AllNotificationsRead(ReadThrough)`, a **watermark**
  rather than one receipt per notice. `Provide` reads the composed inbox and
  takes the newest unread notice, so the watermark is exactly what the member had
  in front of them and anything arriving a second later stays unread. The reducer
  only ever moves it forward — two devices clearing seconds apart append in
  whichever order the log settles on, and the older one must not un-read
  anything.
- There is **no un-read command**. Undoing a dismissal is a feature nobody in a
  household has ever wanted, and leaving it out keeps the read model a monotone
  set that cannot disagree with itself.

`MemberInbox` composes: everything that concerns me, minus what I have marked
read, newest first, plus an unread count. `UnreadNotifications` is the same count
on its own route so the badge that is on screen all the time does not drag a whole
inbox across the wire — counted by composing the inbox rather than by a cheaper
count of its own, because a badge saying four beside a list holding three is how a
parent learns to trust neither.

## 3. Delivery channels and the fail-soft contract

`INotificationChannel` is the seam, built deliberately before any vendor is
chosen. Everything above it — audience, preferences, quiet hours, batching — is
household logic that has to be right whether the message arrives by push, by log
line, or not at all. Everything below it is a transport.

The contract is **domain-shaped**: a channel is handed the fact
(`NotificationDelivery`), not a rendered title and body. That keeps the wording of
a Norwegian household app out of a transport adapter, and it keeps push
subscriptions and device tokens out of a record every channel can see.

| Channel | State | What it does |
|---|---|---|
| `LogNotificationChannel` | **built, default** | writes a structured line to `ILogger`. Works with no configuration |
| `WebPushNotificationChannel` | **stub, sends nothing** | implements the seam and records what it *would* have sent |

The log channel being the unconditional default matters more than it looks: a
module whose delivery needs VAPID keys before it does anything is a module that is
untested on the day it ships. This one makes audience, preference and quiet-hour
resolution observable on a fresh install with nothing set up, and it is the
honest fallback when a push subscription has expired.

### Fail-soft, in two layers

⚠️ **A channel that throws must never break the command that triggered it.** A
parent's phone being unreachable cannot stop a child completing a chore.

- The **interface contract** says an implementation must not throw — swallow, log,
  return.
- The **dispatcher catches anyway**, per channel (so one unreachable transport
  does not silence the others) and around the whole dispatch (so a read model
  that has not caught up, or a container with no network, cannot escape).

A contract nobody enforces is a wish; the two together are what make the rule
hold. The completion is the household's fact, it is already in the log, and the
inbox shows it whether or not a single notification ever arrived. Every log line
this module emits is a warning or quieter, because nothing was lost.

There is deliberately **no retry, no queue and no delivery receipt**. The durable
side of this module is the inbox and it never loses anything, so a push that does
not arrive costs a nudge rather than a notice — and a retry queue in a household
app is a thing that wakes people at 03:00 because the router rebooted.

### The reactor

Delivery is wired with a Cratis `[Reactor]`, because reaching somebody is a side
effect on the world outside the process: it cannot be replayed and cannot be
undone. The inbox is the projection; this is the nudge.

⚠️ **Every handler is `[OnceOnly]`.** A read model can be rebuilt any number of
times because rebuilding produces the same answer. Delivering produces a phone
buzzing, and a replay after a schema change would re-announce every chore the
household has ever done, at whatever hour the replay ran. Marked per handler
rather than on the class, so the reactor stays replayable in principle and each
handler states its own reason.

⚠️ **The reactor never spawns a command.** It runs principal-less — no HTTP
request, no signed-in member — so a `[Roles]`-gated command would be denied,
silently, and the side effect would simply be lost. Arc offers
`[ExecuteCommandsAsSystem]` for reactors that genuinely need to, and it is
deliberately not used: nothing about telling somebody something needs to append a
new fact, and a notification module that can write to the log is one that can
invent history. `when_telling_the_household/and_a_parent_is_told_about_a_completion`
asserts the reactor produces no side-effect events at all.

## 4. Batching and quiet hours — the anti-burnout design

### Preferences

Per member, per kind, an on/off — `NotificationPreferenceSet` on the member's own
stream, folded into `MemberNotificationPreferences`. Only what was actually
**chosen** is stored. A kind nobody has spoken about is absent rather than
written out with its default, so changing a default takes effect for everybody
who never expressed an opinion — which is what a default means. Materializing
defaults at join time would freeze them and leave no way to tell a deliberate
"no" from a stale one.

Defaults follow who can act:

| Kind | Child | Parent / Administrator |
|---|---|---|
| `ChoreCompleted` | off | **on** |
| `RewardClaimed` | off | **on** |
| `RewardSettled` | **on** | **on** |
| `MemberJoined` | **on** | **on** |

⚠️ **A preference silences delivery and nothing else.** The notice stays in the
inbox, because turning off a ping must not be able to erase the fact behind it.

### Quiet hours

A **household** setting, not a per-member one: the thing being protected is the
kitchen wall tablet and the phone on the bedside table, and those are shared
objects. It lives on a constant event-source key (`HouseholdQuietHours.Stream`),
because there is deliberately no `HouseholdId` in this app — a household-wide
setting still needs *a* stream, so it gets a well-known one.

**Default 21:00–07:00, quiet out of the box.** A setting that starts switched off
means the first household to install this gets a tablet chirping at 23:00, and
that household turns notifications off the next morning — costing them the entire
reward loop to save them one settings screen.

Hours are whole hours as `int`, not `TimeOnly`. Nobody has ever wanted the tablet
to go quiet at 21:47, and it keeps a durable event free of any date-and-time
serialization question. The window wraps midnight, is inclusive of its start and
exclusive of its end, and a window that starts and ends at the same hour is
rejected by the validator rather than silently meaning "always" or "never".

Quiet hours suppress **delivery only**. The inbox fills, the badge counts, the
digest groups. And there is **no catch-up burst** when quiet hours end: a phone
that buzzes eleven times at 07:00 has moved the interruption rather than removed
it, and everything it would have said is already waiting.

### The digest

⚠️ **Ten completions on a Saturday morning must not be ten notifications.**
`NotificationDigest` groups a member's unread notices by **member, kind and day**
— "Emily fullførte 4 oppgaver" rather than four rows — and keeps the individual
lines on the group for when somebody expands it.

Grouped by day and by nothing coarser: "Emily fullførte 23 oppgaver" over a week
stops being a thing anybody acts on. Not grouped across members, because the
action a parent has to take is per child. Groups sort by their newest member, so a
group that just gained a line moves to the top rather than sitting below one that
has not moved since breakfast.

The sentence itself is not in the read model. `Count`, `Kind` and `AboutName` are
the facts; turning them into Norwegian — with the plural agreement that needs —
belongs in `Source/Home/Locales/` with everything else the family reads.

The digest is composed from **exactly what `MemberInbox` returns**, never from a
second query of its own. Two screens disagreeing about what is waiting is how a
parent learns to trust neither.

## 5. What Web Push still needs

`WebPushNotificationChannel` implements the interface and **sends nothing**. It
records what it would have sent (bounded at 50, so a diagnostic on a home server
is not a memory leak with good intentions) and logs at Debug. The shape is real,
specified and registered; the transport is not there.

Web Push is the right eventual answer rather than e-mail or SMS: the frontend is
an installable PWA on a household LAN with no outbound mail server, no phone
number and no vendor account, and Web Push is the only transport that reaches a
locked phone from a server the family owns, for free, with no third party holding
what a seven-year-old did on a Tuesday.

Three things are missing, and none of them is code in that class:

1. **A VAPID key pair.** Identifies this server to the browser push services.
   Generated once, kept out of the repository, mounted as a secret and read from
   configuration. Losing it invalidates every existing subscription.
2. **A subscription store.** The browser hands back an endpoint URL plus two keys
   (`p256dh`, `auth`) **per device per member**, and they expire. The
   event-sourced answer is a `PushSubscriptionRegistered` event on the member's
   stream and a per-member read model — and the credential-shaped part of it must
   never reach a read model a query returns, exactly as the PIN verifier does not
   (see `Household/Members/Credentials/`). Expiry needs a
   `PushSubscriptionExpired` event when a push service answers 404/410, so a dead
   endpoint stops being retried.
3. **A service worker** in the frontend that asks for notification permission at
   a moment that makes sense — never on first load; after the first reward is
   claimed is the honest moment — subscribes, posts the subscription to a new
   command, and renders the payload. Permission denied must be a first-class
   state the settings screen can explain, not a silent failure.

**A NuGet package will be needed and was deliberately not added.** Sending
requires payload encryption (RFC 8291) and signed VAPID JWTs (RFC 8292), which is
not code worth hand-rolling. Adding a dependency for a path that cannot run yet is
how a household app acquires an unused transitive tree — so the decision, and the
package choice, belong to whoever wires the keys.

## 6. Open — what this does NOT close

- **Nothing renders any of this.** There is no `.tsx` and no locale entry. The
  read models, routes and generated proxies exist (`MemberInbox`,
  `UnreadNotifications`, `NotificationDigest`, `MemberNotificationPreferences`,
  `HouseholdQuietHours`); the inbox page, the nav badge and the settings screen
  do not. The digest is the shape meant to be rendered — a UI that renders
  `MemberInbox.Unread` row by row throws away the batching, which is the whole
  anti-burnout mechanism.
- **`Planning/`, `Kitchen/` and `Calendar/` are not folded in.** A task assigned
  to a member (`TaskAdded` carries an `Owner`) is genuinely notification-worthy,
  but those events land on the **task's** stream, not the owner's, so a reducer
  keyed on the event source cannot produce a per-member notice. Doing it properly
  needs either a cross-stream key on the notice log or a second log keyed on the
  owner — a design decision, not an afternoon. Deferred deliberately rather than
  half-built: a fact delivered by push but missing from the inbox would be worse
  than one that is in neither.
- **The notice day for events that do not state one uses the process time zone.**
  `ChoreCompleted` carries `CompletedOn`, which is the household's own reckoning
  and is authoritative. The other three kinds take
  `EventContext.Occurred.LocalDateTime`. `IHouseholdClock` answers "what is
  today", which is a different question from "which day was this instant", and a
  reducer must not read configuration — replaying the same history under a
  changed setting would produce a different past. Worst case is a notice near
  midnight grouping under the adjacent day in the digest. No money and no chore
  schedule is decided there. Adding a "which day was this instant" method to
  `IHouseholdClock` would close it and means touching `Identity/`.
- **No read-model-backed audit of what was actually delivered.** The log channel
  writes lines; nothing projects them. Answering "was Mamma's phone reached on
  Tuesday" needs a `NotificationDelivered` event, which is a real design question
  — it makes delivery a durable fact and invites retry logic, which §3 argues
  against.
- **No per-kind quiet hours and no per-member override.** One window for the
  house. If a teenager's phone should be reachable at 23:00 when the tablet is
  not, that is a real requirement and a second setting.
- **No test of the reducers against the kernel.** Every projection spec here runs
  under the in-process `ReadModelScenario` harness. The composition and audience
  rules are pure and fully covered, but sink behaviour — particularly whether an
  empty child collection materializes as `null`, which the readers already guard
  against — is only covered as far as that harness is faithful.
- **`MarkRead` does not check the notice exists or was ever addressed to the
  caller.** Deliberate: a receipt for a notice you cannot see hides nothing, and a
  rule that read the whole composed inbox to validate a tap would put a
  household-wide read on the most frequent command in the module.
