# D15 makes a second delivery-only quiet window obsolete

🔵 **Closed by decision D15 — do not build another schedule around diagnostic delivery.**

The inbox and badge are pull-only and ignore quiet hours. The remaining dispatcher/channel seam is a
local diagnostic, not a product transport, so a dinner window would add durable settings and UI with
no household-visible effect. The original push-delivery proposal remains below as rejected context.

## What it is

`HouseholdQuietHours` holds one `From`/`Until` pair, wraps midnight, and defaults 21:00–07:00. This
is a second window, so «ikke under middagen» can be said.

## Why it earns its place

17:20 on a Tuesday. Four people at the table, both parents' phones beside the plates. Emily came in
at 16:10, did her after-school routine on the hallway tablet, and three of its steps were wired to
chores. Three `ChoreCompleted` events. Three deliveries to each parent, right now, because 17:00 is
not inside 21:00–07:00.

The module's own reasoning already explains why this matters more than the count suggests: a parent
who is interrupted by the app during the one part of the day the household is together turns
notifications off, and _"a parent with notifications off is back to the hole this module was built to
fill."_ Quiet hours exist because a default of "on" has to be survivable. A window that only covers
the night covers the hours nobody is being interrupted in anyway.

And the interruption itself is the harm, not its timing:
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §1.3 — interruption does not pause a monotropic
attention state, it destroys it, and re-entry costs as much as entry. A dinner table is exactly where
the household is most likely to be in one.

## What makes it cheap, and what does not

`HouseholdQuietHours.Covers(hourOfDay)` is a pure function over two `int`s. A second pair is a second
`Covers` call and one `Any`. That half is trivial.

The durable half is not. `QuietHoursSet(From, Until)` is a stored event, so a second window is either
a second event type, a repeated event distinguished by something, or a **changed event carrying a
collection** — and changing an event property's shape makes every event already stored unreadable,
which surfaces as an opaque query exception and reads exactly like a projection bug. See
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md).

The right answer is the collection, replacing every window at once rather than sending a delta — the
same shape `Kitchen/Tag` and `Household/Members/Preferences/Set` already use, for the same reason: a
settings screen is submitted as a set, and a delta event makes the current value a fold rather than a
read.

⚠️ **And it is free today.** No household has ever appended a `QuietHoursSet`; the read model falls
back to `HouseholdQuietHours.Default` until somebody does. That is the same window of cheapness the
flags-enum conversions are living in, and it closes at the first real deployment.

## The constraints that must survive

- **Whole hours, not `TimeOnly`.** The reasoning on `QuietHour` is good and holds for dinner too:
  nobody has ever wanted the tablet to go quiet at 17:23, and an `int` keeps a durable event free of
  every date-and-time serialization question. 17:00–19:00 is honest at hour precision.
- **A window that starts and ends at the same hour is still rejected**, rather than silently meaning
  "always" or "never".
- **Windows may overlap**, and that is fine — `Covers` becomes an `Any` over the set.
- **Still a household setting, not per member.** The thing being protected is the table and the wall
  tablet, and those are shared objects; a per-member window would still let a child's tablet chirp
  because a parent's preference did not cover it. **But** name the counter-case
  [`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §6 already names: a teenager's phone that should
  be reachable at 23:00 when the tablet is not. That is a real requirement and it is a _second
  setting_, not a variation on this one — and it is the same household-grows case that
  [`DEFECT-PEOPLE-a-member-cannot-change-role.md`](DEFECT-PEOPLE-a-member-cannot-change-role.md) is
  about.
- **Delivery only.** The inbox still fills, the badge still counts, the digest still groups, and
  there is still no catch-up burst at 19:00.
- **How many windows?** Two is what this household needs and any cap is a judgement. A validator cap
  of four keeps a settings screen from becoming a scheduler — and it should say it is judgement, not
  evidence, the way `AddStepValidator.MaximumSteps` does.

## What it touches

No ADR. [`domain.md`](../../.ai/rules/domain.md) untouched.
[`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §4's reasoning is preserved in full and extended by
one dimension.

⚠️ **This record is conditional on the same ruling as
[`DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md):**
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.6 recommends closing notifications as
decided-no, and the module is built the other way. If the owner closes them, this should not be
built. If the owner keeps them, this is one of the two things that make keeping them survivable.

## Where it lands

`Notifications/Preferences/QuietHours/` — one changed command, one changed event, one changed reducer
and read model, one changed check in `NotificationDispatcher.Reach`. No new stream: the household
settings key (`HouseholdQuietHours.Stream`) is already the well-known constant one.

**Done when:** a household can hold «21–07» and «17–19» at the same time; a `ChoreCompleted` at 17:30
is not delivered and is in the inbox; one at 20:00 is delivered; clearing the second window restores
the original behaviour in one command; and a window with equal endpoints is still refused.

**Verify by:**
`Source/Varde/Notifications/Preferences/QuietHours/for_HouseholdQuietHours/when_the_house_has_a_dinner_window/and_it_is_half_past_five.cs`
and `.../and_it_is_eight_in_the_evening.cs`;
`.../when_setting_quiet_hours/and_two_windows_are_given.cs` asserting **one** event carrying both;
`Source/Varde/Notifications/Delivery/when_telling_the_household/and_it_is_dinner_time.cs`.
Mutation: make `Covers` return on the first window only. The eight-in-the-evening spec stays green
and the half-past-five one goes red — which is the right pair, because a one-window bug is invisible
to any spec that only exercises the night.

**Size by:** one changed state-change slice, one changed reducer, one changed pure function, one
changed service. No new stream, no new read model.

## What would make this a bad idea

- **If windows become per-kind.** §6 lists that as an open item and it is a different feature; a
  household that has to decide which _kinds_ are quiet at dinner has been handed a scheduler.
- **If the count is unbounded.** An "add window" button with no cap is a cron table in a kitchen, and
  the person maintaining it is the person whose executive-function budget this module exists to
  protect.
- **If it is used to justify keeping notifications on when the owner would have closed them.** A
  better-timed interruption is still an interruption; the window changes when, not whether.
