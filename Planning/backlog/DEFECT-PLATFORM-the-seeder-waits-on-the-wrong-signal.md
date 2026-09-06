# The seeder now waits for artifact registration rather than an early connection flag

✅ **Fixed in code 2026-09-06; the exact timing race was not reproduced in a spec.**

`HouseholdSeeder` now awaits `IEventStore.Registration`, requires the `Member` artifact specifically,
and fails clearly when that projection is absent or failed. Unrelated artifact failures do not block
the development seed. The old `IsConnected` polling loop is gone, and the production bootstrap and
development seeder now use the same trustworthy boundary.

Found on 2026-08-10 while building the [D16](../Decisions/DECIDED-D16-the-first-administrator-comes-from-configuration.md)
bootstrap, by an agent that had to solve the same problem correctly next door.

## Original finding

`Source/Varde/Development/HouseholdSeeder.cs` waited for Chronicle by polling `IsConnected`.

**Chronicle sets `IsConnected` to `true` before its connected handlers have run, and `RegisterAll` is
one of those handlers.** So the poll returns while artifact registration is still in flight.
`RegistrationOutcome`'s own remarks say it in as many words: _"Do not reach for `IsConnected` instead
of this."_

## Why it is worse than a slow start

**An unregistered projection answers _empty_. It does not throw.**

That turns a race into a silent wrong answer. Code that asks "is the household empty?" inside that
window is told _yes_ on a household that is full. In the seeder the consequence is bounded — it
re-seeds a household that already has people, and the `UniqueMemberNameConstraint` catches the
collision. In the bootstrap path it would have added a **second administrator to a populated
household**, which no event can undo, because none of the 47 `[EventType]` records retires a member.

The D16 bootstrap therefore waits on `IEventStore.Registration` via `WaitForRegistration`, and then
asks specifically whether the **`Member`** artifact registered rather than whether registration
succeeded overall — so one unrelated broken read model cannot lock the household out of its own
house. `Source/Varde/Household/Bootstrap/` is the worked example; the seeder should adopt the same
shape.

There is a second, already-recorded symptom of the same race in this file's history: `AddItem` was
once sent before the `HouseholdList` projection caught up, aborting the whole seed on a busy machine
and passing on an idle one.

**Done when:** `HouseholdSeeder` waits on registration of the artifacts it is about to use, not on
`IsConnected`, and the reasoning is inline where the next person would be tempted to simplify it back.

**Verify by:** the mutation the bootstrap already uses — make the readiness wait return immediately
and confirm a spec goes red. Absent a spec that can express the race, say _not verified_ rather than
_fixed_: a race that only appears on a loaded machine is exactly the kind of claim this project has
been burned by.

**Size by:** one method in one Development-only file, plus whatever spec can honestly cover it.

## What would make it not worth doing

It is Development-only code, the failure is loud rather than silent there, and the constraint catches
the duplicate. If the seeder is ever deleted — it exists to make a laptop useful, not to ship — this
goes with it. It is filed because **the same wrong signal in production code is unrecoverable**, and
because a copied pattern is how that happens: the bootstrap author's first instinct was to reuse the
seeder's approach, and it was wrong.
