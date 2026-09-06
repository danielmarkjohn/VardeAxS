# The household day now rolls over on the server and on screens left open

✅ **Fixed in code 2026-09-06; a live host-clock jump was not staged.**

`Household__TimeZone=Europe/Oslo` is explicit in deployment, an unknown zone logs at Error before the
fail-soft UTC fallback, and specs cross Oslo midnight plus the spring and autumn DST transitions.
The frontend schedules one timer to its next local midnight and checks again on `visibilitychange`;
a changed key remounts routed query screens beneath the still-mounted identity provider. The browser
decides only when to ask again. `IHouseholdClock` remains the sole authority on what date the answer
and any event use. Compile, lint, 1449 frontend specs and the production bundle pass.

## Original finding

Everything a member sees is scoped to a day. `BoardEntry.IsDone` means _today_.
`Complete_AlreadyDoneToday` is the rule guarding money. `StreakOn(today)` counts back from today.
`ChoreCompleted.CompletedOn` is a `DateOnly` chosen by the server. `Calendar/Agenda.Today`,
`Kitchen/Calendar.ThisWeek` and `Routines/Today.ForMember` all take `IHouseholdClock`.

`Identity/HouseholdClock.cs` is a good abstraction and its reasoning is right — a `DateOnly` in the
household's own zone, injected so specs can pin it, and 41 spec files do pin it through
`.WithToday(…)`. Two things around it are not right.

### 1. The time zone was not configured, and failure was silent

`HouseholdClock` reads `Household:TimeZone` and defaults to `Europe/Oslo`. That key appears
**nowhere** in `deploy/docker-compose.yml`, `deploy/Caddyfile`, `deploy/README.md` or the root
`docker-compose.yml` — grep finds it in exactly one place in the whole repository outside the class
itself, a line in `README.draft.md`. Neither is `TZ`. The production container therefore relies
entirely on the hard-coded default resolving inside `mcr.microsoft.com/dotnet/aspnet:10.0-noble`.

And when it does not resolve, the class swallows it:

```csharp
catch (TimeZoneNotFoundException)
{
    // A misconfigured zone must not take the household offline; the board being an hour
    // off is recoverable, a boot loop on the home server is not.
    return TimeZoneInfo.Utc;
}
```

The instinct is right and **the comment understates the consequence by a factor of a day.** Oslo is
UTC+1 in winter and UTC+2 in summer. Falling back to UTC does not put the board an hour off; it
makes `Today()` return **yesterday's date for the last one to two hours of every evening** — 22:00
to midnight in June, 23:00 to midnight in January. That is precisely the window the seeded
`Leggerutine` occupies. A child brushing her teeth at 22:30 in July would be told
_"Den er allerede gjort i dag"_, because as far as the server is concerned the day she is
completing is the one that already has a completion on it. Her streak would be counted from a day
that is not the day she is standing in.

Nothing logs. Nothing on `/health/ready` reports it — the probes cover the Chronicle lifecycle and a
Mongo ping and correctly say nothing else. There is no surface anywhere that answers "what does this
server think today is".

### 2. A page left open did not learn that midnight happened

There is **no `setInterval`, no `visibilitychange` listener and no `online`/`offline` listener
anywhere in the frontend** — grep across every `.ts` and `.tsx` under `Source/Varde` returns
nothing. A rendered board holds whatever the server said when the query ran, indefinitely.

The wall tablet is saved by accident: `useIdleSignOut` (`Identity/IdentityContext.tsx:149`) returns
the kiosk to the member picker after ninety seconds of no touches, so the next sign-in remounts
`BoardPage` and refetches. **A phone is not** — `useIdleSignOut` and `useAmbientState` are both
`enabled: surface === 'kiosk'`, so a parent's phone left on the payout queue, or a child's tablet in
`phone` mode left on the board overnight, shows yesterday's answers with yesterday's chores struck
through, and the first tap of the morning goes to a screen that already believes the day is done.

## Why it earns its place on this deployment

Because there is no ops layer between the wrong answer and the seven-year-old. On a business
application a day-boundary bug shows up in a report and someone reconciles it. Here it shows up as a
child being refused the chore she is standing there doing, and the explanation — that the container
could not find `Europe/Oslo` and quietly decided it was in London — is not one the household can
reach from anything the app displays.

Because the two mechanics most exposed are the two that carry meaning: the money rule
(`Complete_AlreadyDoneToday`) and the streak, which is the one number in the app that can be lost.
[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) limits the blast radius — the streak is
off unless a member turns it on — and that is a mitigation, not a defence.

Because a home server is exactly the machine whose clock nobody watches. The container inherits the
host's clock; nothing in `deploy/` asserts NTP, and nothing in the app would notice a drifting one.

And because `TimeProvider` is already the seam — `Program.cs` registers `TimeProvider.System` and
`Development/SeedingClock` already proves the clock can be swapped. There is a documented
`FakeTimeProvider` for exactly this
(<https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.time.testing.faketimeprovider>,
_"a synthetic time provider that can be used to enable deterministic behavior in tests"_), so a spec
that walks a household across midnight costs nothing structural.

## What it touches

`Source/Varde/Identity/HouseholdClock.cs`, `deploy/docker-compose.yml`, `deploy/README.md`,
`.frontend/App.tsx` or a small hook beside `useAmbientState`, and one new spec folder under
`Identity/for_HouseholdClock/`.

## The shape worth building

Three pieces, in falling order of value and rising order of cost:

1. **Make the zone explicit and the failure loud.** `Household__TimeZone=Europe/Oslo` in
   `deploy/docker-compose.yml` with a comment saying what a wrong value costs, and an `Error`-level
   log line from the `catch` naming the id that failed and the fact that the household is now on
   UTC. Keep the fallback — the reasoning for not boot-looping is sound — but stop it being silent.
2. **Refetch on the day changing.** A rollover signal in the shell: on the Page Visibility event
   firing visible, and on a timer scheduled to the next local midnight, invalidate the board and
   profile queries. Cheap, and it makes the phone behave like the kiosk already accidentally does.
   The client must not _decide_ the date — it decides only when to ask again.
3. **Spec the boundary.** Two specs that do not exist: a completion at 23:59 and the same chore at
   00:01 are two different days and both are accepted; and a household clock walked across a DST
   transition in `Europe/Oslo` returns each calendar day exactly once.

**Done when:** the deployed time zone is set explicitly, a zone that cannot be resolved produces an
error in the log rather than silence, a spec covers the midnight crossing and a DST transition, and
a board left open across midnight refreshes itself.

**Verify by:** mutation, per [general.md](../../.ai/rules/general.md) — set
`Household__TimeZone=Not/AZone` on a running stack, confirm the error is logged and the app still
serves; then set it to `Pacific/Auckland` and confirm `BoardEntry.IsDone` and
`MemberProfile.ChoresDoneToday` both move to that zone's day. For the frontend, load the board, move
the host clock past local midnight, and confirm the board refetches without a reload. For the
specs: plant a completion dated with `DateTime.Today` instead of `IHouseholdClock.Today()` and watch
the boundary specs go red.

**Size by:** no new slices. One class edit, one compose line, one small hook, two spec folders.

## What would make it a bad idea

**Sending the client's clock to the server.** It is the fix that suggests itself and it is
forbidden by [slice.md invariant 2](../../.ai/rules/slice.md): an event never carries a `DateTime`,
and a business date must not follow whichever device happened to send it. A tablet with a wrong
clock would then write a wrong `CompletedOn` into the permanent record. The client may decide _when
to re-ask_; it must never decide _what day it is_.

**Polling.** A `setInterval` refetching the board every minute would also solve the rollover, and it
would run all night on an always-on kitchen tablet to catch one transition. The visibility event
plus one scheduled timer is the same outcome for two orders of magnitude less work.

**Making the time zone a per-member setting.** One household, one kitchen, one calendar. A per-member
zone is a multi-tenancy feature wearing a personalisation costume, and it would put two members'
"today" in disagreement about the same chore.
