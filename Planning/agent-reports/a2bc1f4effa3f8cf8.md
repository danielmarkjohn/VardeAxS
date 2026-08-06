# Agent report `a2bc1f4effa3f8cf8`

> Extracted from the subagent transcript at wrap-up.
> **Task opened with:** Fix the **25 failing specs in the Calendar module** at /Volumes/sourcecode/repos/woksin/HomeApp.

## Current state
`dotnet test HomeApp.slnx -c Debug` → **Failed: 25, Passed: 865, Total: 890.** All 25…

---

All clean. Here is my report.

## Headline: the premise had already moved

**I did not find 25 failing Calendar specs, and I changed no files in the repo.** By the time I started, the tree had advanced well past the state your brief describes (`253a910 Update versions` → through `ed3de18 Land the Calendar…`, `16f14e8`, `5ca62b1`, to `f168632`), and the suite was green. Other agents were actively running the whole time — I watched the total climb 897 → 917 during my session, and Calendar production files were rewritten at 16:20, two minutes before my first command.

So I converted the task into the thing that was still worth doing: **proving the green is real** rather than accepting it. That matters here, because your brief's own list of traps is dominated by failure modes that present as passing.

## The production defect (found and fixed by a sibling agent — verified genuine)

The Calendar module's recurrence mask was `Chores.Weekdays`, a `[Flags]` enum. Chronicle serializes enums via `Cratis.Json.EnumConverter`, which reads a value back **only if it is a declared member**. `Tuesday | Thursday` is `10` — undeclared — so it writes to the log fine and then throws `"Unable to convert 10 to Enum … Value is not defined"` on the way out, taking the projection with it. That is survivable in Chores, where `SchoolDays`/`Weekend`/`EveryDay` are declared and cover most schedules; it is fatal in Calendar, where an arbitrary pair of weekdays *is* the feature ("svømming tirsdag og torsdag"). The fix — a `RepeatDays : ConceptAs<int>` carrying the bits, with `Mask` giving the enum back at point of use — landed in `Source/Home/Calendar/Recurrence.cs` while I was reading. I verified the reasoning; it is correct and load-bearing, and it is the most plausible root cause of the 25 failures you saw.

## Audit of all 158 Calendar specs — clean against every trap you listed

- **Un-awaited event assertions**: zero. Every `EventSequence` assertion is `[Fact] async Task … => await …`; no `[Fact] void` touches one, and no `async Task` fact lacks an `await` (checked with a multi-line-aware parse, not a line grep).
- **Missing `.AsRole`/`.AsMember`**: none. The five Schedule specs that look bare inherit `.AsMember(Mum, Parent).WithToday(Today)` from `given/a_parent_scheduling_an_event.cs`; every other command spec sets it inline. All clocks are pinned.
- **`[ChildrenFrom]` + root `[AddFrom]`/`SetFrom`**: correctly split — `CalendarEventDetail` holds the root-level `SetFrom<EventRescheduled>` mappings, `CalendarEventChangeLog` holds the `[ChildrenFrom<EventRescheduled>]`. Proven below.
- **Zero-based tails**: all five pins are `ShouldHaveTailSequenceNumber(0)` for one-event streams.
- **`[Fact]` on a `given/` base**: none.
- **Seeding paths**: correct — `ReadModel(...)` only for backdrop the spec isn't about; projection specs drive from `Events(...)`.

## Mutation proofs

Run in a **throwaway git worktree**, not the live tree — with several agents mid-build, a planted defect in the shared tree could have poisoned their runs. Each defect was reverted by editing the code back; final diff showed no residue and 158/158 green.

**1. `Recurrence.OccursOn` — deleted the unconditional anchor check (the §4 "the day you typed never vanishes" rule).** 8 red across four folders:

```
  Failed …for_Recurrence.when_working_out_whether_it_lands_on_a_day.and_the_mask_leaves_out_its_own_weekday.should_keep_the_day_it_was_typed_on
   Assert.True() Failure
Expected: True
Actual:   False
  Failed …for_Occurrences.when_expanding_a_window.and_several_things_share_a_day.should_read_all_day_first_then_by_the_clock
   Assert.Equal() Failure: Collections differ
Expected: ["Planleggingsdag", "Vinterferie", "Tannlege Emily", "Fotballtrening"]
Actual:   []
Failed!  - Failed: 8, Passed: 150, Total: 158
```

**2. `ScheduleValidator` — replaced the ownership rule with `.Must(command => true)`.** This is the decisive one for your false-green concern:

```
  Failed …and_a_child_puts_something_in_for_somebody_else.should_have_validation_errors
   CommandResultAssertionException : Expected command to have validation errors, but it had none.
  Failed …and_a_child_puts_something_in_for_somebody_else.should_not_succeed
   CommandResultAssertionException : Expected command to not be successful, but it was.
Failed!  - Failed: 2, Passed: 156, Total: 158
```

`should_not_succeed` flipping to *"but it was"* is the proof that matters: had the spec been the missing-`AsRole` false green, the caller would have been denied by authorization and removing the validator rule would have changed nothing. It reaches the rule.

**3. Reintroduced the forbidden combination** — added a root-level `[property: SetFrom<EventRescheduled>(nameof(EventRescheduled.To))]` beside the `[ChildrenFrom<EventRescheduled>]` on `CalendarEventChangeLog`:

```
  Failed …for_CalendarEventChangeLog.when_an_event_is_moved_twice.and_every_move_is_kept.should_keep_both_moves
   Assert.Equal() Failure: Values differ
Expected: 2
Actual:   0
Failed!  - Failed: 6, Passed: 1, Total: 7
```

The collection empties silently, with no error — the trap is real in this Chronicle version, the two-read-model split is genuinely load-bearing, and the spec catches its removal.

## Final numbers (main tree, untouched by me)

- `dotnet build -c Debug -t:Rebuild` → **0 warnings, 0 errors**
- `dotnet build -c Release -t:Rebuild` → **0 warnings, 0 errors**
- `dotnet test -c Debug` → **Failed: 0, Passed: 917, Total: 917**
- Calendar only → **Failed: 0, Passed: 158, Total: 158**

## Two things you should know

**A transient 2-failure blip was not Calendar and not mine.** One run showed `Progression.for_UnlockLadder.when_levels_are_not_in_play.and_the_chore_is_far_above_the_members_level.should_open_the_chore_anyway` red; `UnlockLadder.cs` had been edited at 16:30, between my runs. The next run was clean. That is a live race with another agent, not a regression — but it means **any single test number from this tree right now is a snapshot, mine included.**

**One coverage gap I deliberately did not close.** Two happy-path command specs append an event without pinning the tail: `and_a_child_puts_in_her_own_football_training` and `and_it_belongs_to_the_whole_household` (both under `Events/Schedule/when_scheduling_an_event/`). Their siblings do pin, so nothing is unguarded, but neither would catch a stray extra append. Adding two `ShouldHaveTailSequenceNumber(0)` facts would strengthen them — I left it because another agent was committing into that exact folder during my session and a speculative edit risked a collision for no urgent gain. It is a clean follow-up once the tree settles.
