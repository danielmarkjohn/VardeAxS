# Spec false-green audit

An audit of the 986 backend `[Fact]` methods and 18 frontend spec files in `Source/Varde/`, hunting
for specs that pass and cannot fail, or that pass for a different reason than the one they claim.

**Everything below is a suspicion.** Nothing here was run: no `dotnet build`, no `dotnet test`, no
mutation. Every finding is "I read this and I believe it cannot catch defect X". The ranking is by
what the missed defect would cost — money and progression first — and each entry carries the exact
mutation that would settle it. A finding is only worth acting on once someone has planted the defect
and watched the gate stay green.

---

## What the harness actually does

Five facts, established by decompiling the pinned Cratis assemblies rather than by reading the docs.
They reshape the checklist in `.ai/rules/specs.md`, and several of them are good news, so they are
worth having before the findings.

1. **`Given.ForEventSource(id).Events(...)` on a `CommandScenario` returns `void`, not `Task`.**
   `CommandScenarioSourceGivenBuilder<T>.Events(params object[])` and `.ReadModel<T>(instance)` are
   both `void` — they stash into a dictionary and the read model is materialized lazily on the first
   `GetInstanceById`. Not awaiting them in a command spec is *correct*. On `ReadModelScenario` the
   equivalent does return `Task` and must be awaited, and all 60 call sites do.

2. **Seeding by `Events(...)` in a command spec really does run the projection.**
   `CommandScenarioReadModels.GetInstanceById` builds a `ReadModelScenario<T>` by reflection and
   replays the seeded events through it. A pinned `.ReadModel(...)` instance takes precedence over
   any seeded events for the same `(type, source)` pair.

3. **Shape 3 — the un-awaited event assertion — is already mechanically prevented.** Chronicle ships
   analyzer **CHR0039** ("an unawaited Task-returning Cratis Testing `Should*` assertion"), pinned to
   warning in `.editorconfig`, and the build gate is zero warnings. The comment recording that is at
   `/Volumes/sourcecode/repos/woksin/HomeApp/.editorconfig:143-144`. Zero instances across 190 call
   sites, and that is a guarantee rather than luck. **Do not spend time hunting this shape.** Note
   the gap: CHR0039 covers `Should*` only, so a discarded `Task` from any *other* helper is still
   invisible — `MA0134` ("observe result of async calls") is `none` in both `.globalconfig:150` and
   `.editorconfig:277`.

4. **`ShouldHaveValidationErrors()` already guards one wrong-reason case, and only one.** It throws
   if *every* validation result carries `ValidationResultReason.DependencyUnavailable` — the
   missing-read-model 400. It does **not** guard `ValidatorFailed` (a validator that threw),
   `MalformedRequest`, `ConstraintViolation`, or a *different rule* firing. See finding 2.

5. **`.ai/rules/slice.md:52-55` is out of date and will mislead the next reader.** It states there is
   "no reactor, no `IReducerFor<T>` … anywhere in `Source/`". There are now five:
   `Notifications/Inbox/NotificationLog.cs`, `Notifications/Inbox/ReadReceipts.cs`,
   `Notifications/Preferences/Preferences.cs`,
   `Notifications/Preferences/QuietHours/QuietHours.cs` and
   `Notifications/Delivery/NotificationReactor.cs`. That matters here because a reducer-fed read
   model has no projection attributes, so it does not look unspecced to a grep — and two of the four
   are (findings 7 and 9).

---

## Ranked findings

### 1. Every money rule in `Rewards` is either unspecced or specced against a hand-built balance

**Shape 1 (hand-seeded subject) plus a coverage hole. Highest cost in the app: this is the number a
parent hands over in kroner.**

`Rewards/PayOut` is the only slice in the whole `Rewards` module with a backend spec, and all three
of its specs pin `MemberStanding` by hand:

- `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/PayOut/when_paying_out/and_the_amount_is_within_what_is_owed.cs:21-28`
- `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/PayOut/when_paying_out/and_the_amount_is_more_than_is_owed.cs:21-28`
- `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/PayOut/when_paying_out/and_no_amount_is_entered.cs:21-28`

The rule under test is `command.Amount?.Value <= standing.Owed().Value`
(`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/PayOut/PayOut.cs:57-59`), and
`Owed()` is `TotalEarned − TotalPaidOut − TotalClaimed`
(`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Progression/Standing/Standing.cs:123-124`).
The arithmetic is exercised; the *projection that produces the three totals* is not. `specs.md`
line 148: "A money-affecting rule gets the event-driven form, always."

What makes this more than theoretical is 1b: one of those three totals has no projection spec at all.

**1b. `MemberStanding` never sees a `RewardClaimed` event in any spec.**
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Progression/Standing/Standing.cs:96` declares
`[AddFrom<RewardClaimed>(nameof(RewardClaimed.Price))]` on `TotalClaimed`. The three
`for_MemberStanding` specs drive `MemberJoinedHousehold`, `ChoreCompleted` and `RewardSettled`; all
three assert `TotalClaimed == 0`. Nothing anywhere feeds a `RewardClaimed`.

> **Mutation:** delete the `[AddFrom<RewardClaimed>(...)]` attribute at `Standing.cs:96`.
> **Expected:** nothing goes red. In production `Owed()` then over-reports by the whole value of
> every treat claimed off the catalogue — a child is told she can afford something she cannot, and a
> parent is asked to hand over money that was already spent. The `<remarks>` at `Standing.cs:113-117`
> names exactly this consequence.
> **Spec that should exist:** `for_MemberStanding/when_a_reward_is_claimed/and_it_comes_off_what_is_still_owed.cs`,
> driving `MemberJoinedHousehold` → `ChoreCompleted(50 kr)` → `RewardClaimed(20 kr)` and asserting
> all four totals plus `Owed() == 30`.

**1c. `Rewards/Claim` — 6 validator rules, 0 specs.**
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/Claim/Claim.cs` has no `when_*/`
folder at all. Unspecced: `Claim_MustBeOwnReward` (`:97-99`), `Claim_RewardMustBeOnCatalogue`
(`:101-103`), `Claim_RewardMustBeUnlocked` (`:115-130`), `Claim_MustHaveEnoughSaved` (`:132-138`),
`Claim_NothingToCashOut` (`:142-148`), and the `Claim_RewardMustExist` rejection in `Provide`
(`:40-43`). Also unspecced: the memoized `Offering(command)` closure at `:80-95`, and the
`command.RewardId is null` guard at `:89` that exists precisely because the readable alternative
throws out of the validator.

> **Mutation:** change `:136` from `reward.Price.Value <= standing.Owed().Value` to
> `reward.Price.Value <= standing.TotalEarned.Value`.
> **Expected:** nothing goes red. A child can claim the same 50 kr treat over and over, because
> lifetime earnings never decrease. Same class of defect as the duplicate-completion bug, in the
> sibling module, with no spec anywhere near it.

**1d. `RewardOffering` — a projected read model with zero specs.**
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/Catalog/Catalog.cs:20` projects
`RewardOffered` and `RewardWithdrawn`. It appears in **no spec file in the repository**, and it is
what supplies `Price` to the `RewardClaimed` event (`Claim.cs:56-57`). `Rewards/Catalog/Offer` —
5 validator rules plus `UniqueRewardTitleConstraint` at `Offer.cs:88-98` — likewise has no specs, so
the constraint's `const string Name` at `Offer.cs:91` has no `ShouldHaveConstraintViolationFor`
asserting it, unlike its two siblings in `Household/Members/Add` and `Kitchen/Register`.

**1e. `Rewards/Queue.Outstanding` — the payout arithmetic, unspecced.**
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/Queue/Queue.cs:94-124` walks a
member's completions oldest-first, subtracts what settlement and claims already covered, and splits
the completion that settlement lands mid-way through. That is the itemized list a parent reads when
deciding what to hand over. No backend spec — the `for_payoutQueueState/` specs beside it are Vitest
specs of a separate client-side module.

> **Mutation:** at `Queue.cs:103`, drop `+ standing.TotalClaimed.Value` from `remainingCovered`.
> **Expected:** nothing goes red. The queue prints line items adding up to more than the balance
> they explain — the exact failure the comment at `Queue.cs:100-102` says the term prevents.

---

### 2. No rejection spec anywhere asserts *which* rule rejected the command

**A false-green shape not in `specs.md`. 60 of 60 rejection specs.**

Every rejection spec in the repository ends with the same pair:

```csharp
[Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();
[Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();
```

`ShouldHaveValidationErrors()` passes for **any** rejection whatever produced it. The harness ships
two narrower assertions and the suite uses neither:

- `CommandResultShouldExtensions.ShouldHaveValidationErrorFor(string message)` — 0 uses.
- `CommandResultShouldExtensions.ShouldHaveValidationErrorBecauseOf(ValidationResultReason)` — 0 uses.

Its own XML doc says it: *"the named counterpart to `ShouldHaveValidationErrors`, which passes for
any rejection whatever produced it — a domain rule, a constraint, a race, a validator that threw, or
a dependency the pipeline could not resolve all satisfy it equally."*

The one case it guards is a missing read model (all results `DependencyUnavailable`), which is why
the seeding discipline holds up. What it does **not** guard:

- **`ValidatorFailed` — a validator that threw.** This is the shape `slice.md` invariant 15 spends
  fourteen lines warning about: `RuleFor(c => c.SomeConcept.Value)` dereferences a null concept and
  throws out of the validator instead of rejecting. A rejection spec goes green on it. At least six
  slices carry the awkward `RuleFor(command => command)` form specifically to avoid this —
  `Chores/Define/Define.cs:74-78`, `Rewards/PayOut/PayOut.cs:49-52`,
  `Rewards/Catalog/Offer/Offer.cs:58-61`, `Rewards/Claim/Claim.cs:86-88`,
  `Household/Members/Preferences/Set/Set.cs:122-124`, `Notifications/MarkRead/MarkRead.cs:66-71` —
  and **no spec covers the null-payload case for any of them.**
- **A different rule firing than the one the file name claims.**

> **Mutation:** in `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Rewards/PayOut/PayOut.cs:53-55`,
> "tidy" the first rule to `RuleFor(command => command.Amount).Must(amount => amount.Value > 0)`.
> **Expected:** `and_no_amount_is_entered.cs` stays green — it passes `RewardAmount.Nothing`, a
> non-null concept with `Value == 0`, so the selector never dereferences null. A real payload that
> omits `amount` now throws out of the validator and the parent gets a developer diagnostic instead
> of "beløp må fylles ut".
> **Second mutation, same shape, cheaper to write:**
> `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Household/Members/Preferences/Set/Set.cs:122-123`
> → `RuleFor(command => command.BoardCap.Value).GreaterThanOrEqualTo(0)`. The five-line comment
> above it explains why that form is wrong; nothing enforces it. A payload omitting `boardCap` is
> then a 500.
> **Spec shape that fixes it:** for each `RuleFor(command => command)` null-guard, a rejection spec
> passing `null!` for the concept and asserting
> `ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule)` — red on `ValidatorFailed`,
> green on a real rule rejection.

This is the single highest-leverage change available: it makes all 60 rejection specs able to
distinguish "my rule fired" from "something fired".

One spec is already suspected of passing on the wrong reason for want of it:
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Kitchen/Tag/when_tagging_a_dish/and_no_dish_is_named_at_all.cs:17`
passes `null!` as the command's only event-source-id-shaped property. Per `slice.md`, "a command
carrying no usable key at all is a 400 either way", so it may be green because Arc could not resolve
a key rather than because the `command.Dish is not null` guard at `Kitchen/Tag/Tag.cs:59` fired.

---

### 3. `Routines/CompleteStep` reproduces the duplicate-completion defect, hand-seeded

**Shape 1. Money and progression. This is the historical bug, in a new module, with the spec written
in the form that already failed to catch it once.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Routines/CompleteStep/when_completing_a_step/and_the_chore_it_stands_in_for_was_already_done_today.cs:33-45`
hand-seeds the read model that answers the rule the spec is entirely about:

```csharp
_scenario.Given.ForEventSource(_emily).ReadModel(
    new MemberCompletionLog(_emily, [ new CompletionEntry(...) ]));
```

The rule is `completionLog?.HasCompleted(chore.Id, clock.Today()) == true` at
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Routines/CompleteStep/CompleteStep.cs:174`.
`MemberCompletionLog` is the `[ChildrenFrom<ChoreCompleted>]` collection whose silent emptying is
documented at length in `Progression/Standing/CompletionLog.cs:30-58`. All five specs in
`when_completing_a_step/` seed by hand; none drives from `Events(...)`.

`Chores/Complete` keeps both forms side by side on purpose. `Routines/CompleteStep` — which reaches
the *same* money path through a different door — kept only the hand-seeded half.

> **Mutation:** in `Progression/Standing/CompletionLog.cs`, add a root-level
> `[property: Count<ChoreCompleted>] int TotalCompletions` beside the existing `[ChildrenFrom]` —
> the failure that file's own remarks describe.
> **Expected:** `Chores/.../and_the_same_chore_is_completed_twice_in_one_day` goes red;
> `Routines/.../and_the_chore_it_stands_in_for_was_already_done_today` stays green. The routine
> bridge then pays out an Oppdrag every time the step is tapped, all day.
> **Spec that should exist:** the same file driven from
> `Given.ForEventSource(_emily).Events(new MemberJoinedHousehold(...), new ChoreCompleted(...))`,
> kept beside the hand-seeded one exactly as `Chores/Complete` does.

---

### 4. `Routines/CompleteStep` credits a retired chore — the branch has no spec

**Shape 6 (coverage). Money.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Routines/CompleteStep/CompleteStep.cs:165` —
`if (chore is not { IsRetired: false })` — guards both "the chore is gone" and "the chore is
retired", and the `<remarks>` at `:166-169` argue for the behaviour explicitly. Both specs that reach
that line seed a live `ChoreDefinition`.

> **Mutation:** change `:165` to `if (chore is null)`.
> **Expected:** nothing goes red. A parent retires "Vaske bilen" (30 kr), forgets the routine still
> points at it, and the child is credited 30 kr every morning off a chore that is no longer on
> anyone's board.
> **Specs that should exist:** `and_the_chore_it_stood_in_for_has_been_retired` (seed
> `ChoreDefinition` with `IsRetired: true`, assert tail `0`) and `and_the_chore_it_stood_in_for_is_gone`
> (seed no `ChoreDefinition`, assert tail `0`).

Two more unspecced branches in the same method, both reachable on an ordinary tap:

- **`CompleteStep.cs:184`** — `standing is null ? Level.Start : Levelling.LevelFor(...)`, the
  brand-new-member fallback. Both specs reaching it seed a `MemberStanding`. Mutation: drop the
  ternary to `Levelling.LevelFor(standing!.TotalExperience)`. Nothing red; a child taps her first
  chore-linked routine step and gets a 500.
- **`CompleteStep.cs:99-108`** — `Routine_MustExist` and `Step_MustBeOnTheRoutine`, both in
  `Provide`. Mutation: delete `:99-102`; `routine.Step(StepId)` at `:104` then throws a
  `NullReferenceException` on a stale routine id. Nothing red. (These need `.Execute()`, not
  `.Validate()` — `Validate` does not run `Provide`.)

---

### 5. Identity's `given/` base stubs read-model lookups on `Arg.Any<ReadModelKey>()`

**Shape 1, in its most permissive form. Not money, but it is the credential boundary.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Identity/when_signing_in/given/a_household_at_the_picker.cs:54-60`:

```csharp
ReadModels.GetInstanceById<MemberCredential>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
    .Returns(new MemberCredential(Member, pinHash, requiresPin));
ReadModels.GetInstanceById<Member>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
    .Returns(new Member(Member, "Emily", "fox", role, requiresPin));
```

`SignIn` gets the same member back whatever key it asks for. The rule left unverified is that
`SignIn` looks up **the member who was tapped**.

> **Mutation:** at `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Identity/IdentityEndpoints.cs:124`,
> ask for a fixed key: `GetInstanceById<MemberCredential>(Guid.Empty.ToString())`.
> **Expected:** all five sign-in specs stay green, including `and_a_parent_types_the_right_code`. In
> production everybody is authenticated against one member's verifier.
> **Fix shape:** pin the key —
> `GetInstanceById<MemberCredential>(Member.Value.ToString(), Arg.Any<ReadModelSessionId>())` — and
> put a second, different member in the stub so a swap resolves to the wrong person.

**5b. The sign-in lockout is never observed.** `IdentityEndpoints.cs:135-144` and `:205-222`.
Five specs in `when_signing_in/`; four assert the failure *counter*, one asserts a credential-less
member is exempt. **No spec ever produces a 429.** `IsLockedOut`, `LockoutDuration`, the
`MaxAttempts` comparison, the retry-after arithmetic and the `LocalizedMessage.With(...)` at `:142`
are all unexercised — `and_she_taps_it_five_times_in_a_row.cs` uses a PIN-*less* member, so it exits
at `:132` before reaching the lockout check.

> **Mutation:** at `:208`, `attempts.Count < MaxAttempts` → `attempts.Count < int.MaxValue`.
> **Expected:** nothing red. A four-digit PIN is ten thousand guesses, and the file's own `<remarks>`
> at `:47-52` calls this rate limit "the only thing standing between a curious sibling and someone
> else's account".

`Me` (`:187-200`, including the "cookie outlives the member" null branch) and `SignOutMember`
(`:181-185`) are likewise unspecced. So is `PinValidator`'s `^(?:[0-9]{4})?$` rule
(`Identity/Pin.cs:69-72`) — every spec uses `"1234"` or `Pin.NotSet`; mutation `.Matches(".*")`
lets an administrator set a code the wall-tablet keypad cannot enter, locking that member out
permanently.

---

### 6. `MemberPreferences` — the projection is never driven, and `ShowLevels` decides what work is paid for

**Shape 7 plus shape 4b. Progression and money.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Household/Members/Preferences/Preferences.cs:223-238`
is a `[ReadModel]` `[FromEvent<MemberPresentationSet>]` with 13 auto-mapped properties. Its only two
specs — `for_MemberPreferences/when_a_member_has_never_changed_anything/and_they_are_a_child.cs` and
`…/and_they_are_a_parent.cs` — call the static `Default(...)` factory (`Preferences.cs:281-299`) and
never touch the projection. `MemberPreferences` appears in no other spec in the repository.

The mapping is by property-name convention with no `[SetFrom]` attributes, so a rename on either side
breaks it silently. And `ShowLevels` is not cosmetic: `Preferences.cs:200-208` records that it is
"the one with a domain consequence" — off means every chore *and every reward* is unlocked, via
`UnlockLadder.IsUnlocked` in `Chores/Board/Board.cs:124` and `Rewards/Claim/Claim.cs:125-128`.

`ForMember(...)` at `Preferences.cs:319-324` — "the single resolver every composition goes through",
the one that "decides what work a person is allowed to be paid for" — is also unspecced.

The command half has the matching hole:
`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Household/Members/Preferences/Set/when_setting_preferences/and_a_member_leaves_the_game.cs:35-43`
asserts 8 of the 12 properties on the `MemberPresentationSet` it appends. `TimeDisplay`, `BoardCap`,
`ShowLockedWork` and `TickSteps` go unasserted, and it is the only spec for that command. So neither
the command→event hop nor the event→read-model hop covers those four fields.

> **Mutation:** at `Household/Members/Preferences/Set/Set.cs:54-67`, replace the `TimeDisplay`
> argument with the constant `TimeDisplay.Clock`.
> **Expected:** nothing goes red. Every member who touches the preferences screen has their time
> display forced to bare clock time, undoing the anchor default that
> `for_MemberPreferences/…/and_they_are_a_child.cs:33-34` guards with an unusually well-argued
> `<remarks>` — that spec stays green because it calls `Default()`, not the slice.
> **Equally invisible variant:** swap the positional `ShowLockedWork` and `TickSteps` arguments
> (`Set.cs:65` and `:67`); both are unasserted and the spec passes `false` for both anyway.
> **Second mutation, projection side:** rename the `ShowLevels` parameter on the
> `MemberPresentationSet` event to `LevelsShown`, leaving the read model alone. Nothing red; a member
> who switched levels off stays locked out of the work and the rewards their board just opened up.
> **Specs that should exist:** extend the predicate at `and_a_member_leaves_the_game.cs:35` to all
> twelve, and add
> `for_MemberPreferences/when_a_member_states_how_they_want_their_app/and_it_holds_every_choice.cs`
> driving `ReadModelScenario<MemberPreferences>` from `MemberPresentationSet` alone, asserting `Id`
> plus all twelve.

Seven of the eight rules in `Household/Members/Preferences/Set/Set.cs:87-124` also have no rejection
spec — the six `!= None` enum rules at `:93-115` and the `BoardCap >= 0` rule at `:122-124` (which is
the null-guard trap from finding 2). Only the ownership rule is covered.

---

### 7. `HouseholdQuietHoursReducer` has no spec — the quiet window can be inverted silently

**Shape 7. A reducer-fed read model, which is why no attribute grep finds it.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Notifications/Preferences/QuietHours/QuietHours.cs:186-190`
reduces `QuietHoursSet` into `HouseholdQuietHours`. There is no `ReadModelScenario<HouseholdQuietHours>`
anywhere in the tree; the only `for_HouseholdQuietHours` spec constructs the record by hand and tests
the pure `Covers()` method. The three delivery specs that depend on quiet hours seed through
`Notifications/given/HouseholdReadModels.cs:90-95`, which stubs `GetInstanceById<HouseholdQuietHours>`
directly and never touches the reducer. The command spec stops at the append.

> **Mutation:** at `QuietHours.cs:190`, swap the arguments:
> `new(context.EventSourceId.Value, @event.Until, @event.From);`
> **Expected:** nothing goes red. A household that sets 22→07 now stores 07→22: `Covers(23)` is
> false and `Covers(11)` is true, so the tablet is silent all school day and pings at 23:00 — the
> exact failure the module's own `<remarks>` says it exists to prevent.
> **Spec that should exist:** `for_HouseholdQuietHours/when_the_household_chooses_its_night/`, driving
> `ReadModelScenario<HouseholdQuietHours>` from `new QuietHoursSet(22, 7)` alone, asserting `Id`,
> `From`, `Until`.

---

### 8. `Notifications/MarkAllRead` — the slice's entire behaviour is unasserted

**Shape 4b, compounded by a seeded world that cannot distinguish right from wrong.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Notifications/MarkAllRead/when_clearing_the_inbox/and_the_member_taps_it_themselves.cs:35`
is `await _scenario.EventSequence.ShouldHaveAppendedEvent<AllNotificationsRead>(_mum);` — no
predicate. `AllNotificationsRead` has exactly one property, `ReadThrough` (`MarkAllRead.cs:81`),
computed by `Provide` (`:37-41`) and carried by `Handle` (`:48`). That property is the whole slice.

Worse: `Establish()` at `:24-27` never calls `.WithNotices(...)`, so the member has no notification
log at all, `Provide` returns `NotificationId.NotSet`, and even *adding* a predicate as the file
stands would only assert `ReadThrough == 0`. The sibling spec
`and_the_watermark_covers_what_was_in_front_of_them.cs:37-38` calls `Provide(...)` directly and never
reaches `Handle`.

> **Mutation:** at `MarkAllRead.cs:48`, `Handle(NotificationId through) => new(NotificationId.NotSet);`
> **Expected:** nothing goes red. `MemberReadReceiptsReducer.Cleared` (`Inbox/ReadReceipts.cs:101`)
> sees `0 <= 0` and returns unchanged, so the inbox never clears: a parent taps the button and the
> badge stays at fourteen, forever.
> **Fix:** seed `.WithNotices(...)` with a non-empty log, then assert
> `@event.ReadThrough.Value == <newest unread id>`.

**8b.** `MarkAllReadValidator` (`MarkAllRead.cs:60-63`) carries the ownership rule and has no
rejection spec — both files in the folder are happy-path. Mutation: `.Must(memberId => true)` at
`:62`. Nothing red; a child on the shared tablet clears a parent's inbox in one tap, silencing the
completion and claim notices that are the only thing putting a payout on a parent's follow-up list.
The sibling slice `MarkRead` does have this spec.

---

### 9. `MemberNotificationPreferencesReducer` has no spec — a preference becomes one-way

**Shape 7. The second reducer-fed read model with no scenario spec.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Notifications/Preferences/Preferences.cs:103-119`
implements "last answer wins" by filtering out any earlier answer of the same kind (`:115`), plus the
`Unspoken(...)` open-the-document path (`:108-109`). No `ReadModelScenario<MemberNotificationPreferences>`
exists; the only spec constructs the record by hand.

> **Mutation:** at `:115`, drop the filter — `.. (preferences.Choices ?? []),`
> **Expected:** nothing red. A member who turns completions off and then back on holds two entries
> for `ChoreCompleted`; `WantsToHearAbout` (`:48`) takes `FirstOrDefault` and returns the *stale*
> `false`. The toggle moves, the event appends, the notifications never come back — a setting that is
> one-way and looks two-way.

**9b.** `NotificationDispatcher`'s preference check (`Delivery/NotificationDispatcher.cs:100-109`) is
covered nowhere: none of the three delivery specs calls `HouseholdReadModels.WithPreferences(...)`.
Audience is covered, quiet hours are covered, preference is not. Mutation: delete `:106-109`. A
parent who explicitly turned `ChoreCompleted` off still gets buzzed on every completion. The inbox
side of the same rule *is* covered, which is what makes the delivery-side gap easy to miss.

**9c.** `Notifications/Preferences/Set/Set.cs:43-45` — the ownership rule, no rejection spec (both
specs use `.AsMember(_mum, Parent)` with `MemberId == _mum`). Mutation: delete the `RuleFor`. One
child turns off a sibling's `RewardSettled` notice — the one kind that closes the reward loop for a
child.

**9d.** `NotificationReactor.cs:84-90` (`RewardWasSettled`) and `:103-109` (`MemberJoined`) are
unspecced; the three delivery specs drive only `ChoreCompleted` ×2 and `RewardClaimed` ×1. Mutation:
at `:88` pass `NotificationKind.ChoreCompleted`. The audience flips from `Subject` to `Parents`, so
the child who was actually paid is not told and both parents are.

---

### 10. `Chores/Board.ForMember` — the whole board composition, unspecced

**Shape 6. Money and progression: this decides what work appears and what each card says it pays.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Chores/Board/Board.cs:82-149` is ~70 lines of
composition — retirement filter, assignment filter, weekday schedule, unlock gate, set-aside removal,
ordering, the three locked teasers, and `UnlockLadder.RewardFor` deciding the money on the card
(`:191`). No `when_*/` or backend `for_*/` folder. The `for_boardState/` specs beside it are Vitest
specs of a separate client-side module.

> **Mutation:** at `Board.cs:191`, replace `UnlockLadder.RewardFor(chore.Kind, chore.Reward)` with
> `chore.Reward`.
> **Expected:** nothing goes red. Every Plikt on the board advertises the reward that reached its
> definition. `Progression/for_UnlockLadder/when_working_out_what_a_chore_pays/` stays green because
> it tests the function, not the caller — and `domain.md` calls the payment-time check "the
> invariant" as against the definition-time "courtesy".
> **Second mutation:** at `Board.cs:117`, drop `!chore.IsRetired &&`. Retired chores return to every
> board. Nothing red.
> **Third mutation:** `Board.cs:67`, `LockedTeasersShown = 3` → `30`. Nothing red.

The same hole exists at `Planning/Tasks/Board/Board.cs` (zero specs, backend or frontend — mutations:
drop `task.IsOpen() &&` at `:77`, or flip `OrderByDescending` at `:125`, or swap
`IsOverdueOn`→`IsDueOn` at `:138`), `Rewards/Showcase/Showcase.cs`, `Progression/Profile/Profile.cs`,
`Calendar/Day`, `Calendar/Week`, `Calendar/Upcoming` and `Routines/Today`.

---

### 11. `Routines` — five copies of one rule, no rejection spec for any of them

**Shape 6.** `Step_RoutineMustBeLive` is enforced in five validators and specced in none. No
`CommandScenario` spec in `Routines/` ever seeds a `Routine` with `IsRetired: true`.

| Validator | Line |
|---|---|
| `Source/Varde/Routines/AddStep/AddStep.cs` | 86-88 |
| `Source/Varde/Routines/Rehearsal/Rehearsal.cs` | 66-68 |
| `Source/Varde/Routines/RemoveStep/RemoveStep.cs` | 43-45 |
| `Source/Varde/Routines/ReorderSteps/ReorderSteps.cs` | 57-59 |
| `Source/Varde/Routines/Retire/Retire.cs` | 36-38 |

> **Mutation:** delete `Retire.cs:36-38`, leaving `RetireValidator` an empty class.
> **Expected:** nothing goes red. A routine can be retired twice, appending two `RoutineRetired`
> events; a parent can add steps to, reorder or rehearse a routine the household has taken out of
> the day.

Also unspecced in the module: `ThenAction_MustBeSet` (`AddStep.cs:103-105` — only the mirror rule
`WhenClause_MustBeSet` has a spec; without it a step stores an empty `Then` and
`StepRevelation.PlanFor` at `:87` shows the child "Når jeg har spist," and nothing else).

---

### 12. Ownership rules with no ownership spec

**Shape 6. `specs.md`: "the ownership rule (someone acting on another member) if the command names a
member."**

| Rule | Location | Mutation |
|---|---|---|
| `Routine_MustBeOwnRoutine` (UndoStep) | `Source/Varde/Routines/UndoStep/UndoStep.cs:92-93` | delete `:91-93` |
| `Routine_MustBeOwnRoutine` (Rehearsal) | `Source/Varde/Routines/Rehearsal/Rehearsal.cs:74-76` | delete |
| `Cancel_MustBeOwnEvent` | `Source/Varde/Calendar/Events/Cancel/Cancel.cs:58` | `.Must(_ => true)` |
| `Recur_MustBeOwnEvent` | `Source/Varde/Calendar/Events/Recur/Recur.cs:63` | `.Must(_ => true)` |
| `MarkAllRead_MustBeOwnInbox` | `Source/Varde/Notifications/MarkAllRead/MarkAllRead.cs:62` | `.Must(_ => true)` |
| `Preferences_MustBeOwnPreferences` | `Source/Varde/Notifications/Preferences/Set/Set.cs:43-45` | delete |
| all six `Claim` rules | `Source/Varde/Rewards/Claim/Claim.cs` | no specs at all |

`UndoStep` is the sharpest because its mirror image exists: `CompleteStep` has the identical rule at
`CompleteStep.cs:207` **and** the spec for it (`and_another_child_taps_it_for_her.cs`). Delete
`UndoStep.cs:91-93` and a sibling can un-tick another child's morning from the hallway tablet, step
by step — the one threat `domain.md` says the PIN exists to stop.

`Cancel` is the most consequential in `Calendar`: any child can call off her sister's dentist
appointment, named verbatim as the cost in `Cancel.cs:18-22`, while the sibling `Reschedule` does
have the spec (`and_a_child_moves_somebody_elses_appointment.cs`).

---

### 13. `CalendarEventChangeLog` — no creating-event-alone spec, and the absent path is a null dereference

**Shape 7.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Calendar/Events/Detail/for_CalendarEventChangeLog/`
contains exactly one file, and it feeds `EventScheduled` **plus two** `EventRescheduled`. The read
model's `Moves` collection (`ChangeLog.cs:59-62`) is fed only by `[ChildrenFrom<EventRescheduled>]`,
so an entry that has been scheduled and never moved — which is every entry until somebody moves one —
has no `moves` key in its document, and `slice.md` invariant 9 says that materializes as `null`.
`HasMoved()` at `ChangeLog.cs:77` and the `RecentlyChanged` query at `ChangeLog.cs:148` both
dereference it, and `RecentlyChanged` reads *every* change log, so one un-moved entry takes the whole
query down.

> **Mutation:** change `ChangeLog.cs:77` from `Moves.Any()` to `Moves.Count() > 1`.
> **Expected:** nothing goes red — the only existing spec seeds two moves.
> **Spec that should exist:** `for_CalendarEventChangeLog/when_an_event_is_scheduled/and_it_has_not_moved_anywhere_yet.cs`,
> `EventScheduled` alone, asserting `Assert.Empty(Instance!.Moves)`, `Assert.False(HasMoved())`, plus
> `Id`, `Title` and `On`. The pattern exists next door at
> `Planning/Lists/Detail/for_HouseholdList/when_a_list_is_started/and_it_holds_what_the_household_asked_for.cs:26`.

Same shape elsewhere, lower cost:

- **`Routines/Progress/for_MemberRoutineLog/`** — both specs feed `MemberJoinedHousehold` plus a
  `RoutineStepCompleted`. `CompleteStepValidator` (`CompleteStep.cs:211`) dereferences
  `routineLog.IsDone(...)` on every first-ever routine tick.
- **`Notifications/Inbox/for_MemberNotificationLog/`** — all four subscribed events are driven, but
  every spec feeds `MemberJoinedHousehold` plus something else, so the joining notice's own payload
  is asserted nowhere. Mutation: `NotificationLog.cs:131` → `new RewardAmount(500)`. Every "somebody
  joined" line shows 500 kr and the digest group totals it (`Digest.cs:106` sums `entry.Amount.Value`)
  — money that does not exist, on the screen a parent uses to decide what to pay out.
- **`Chores/Decline/for_MemberSetAside/`** — both projection specs include a `ChoreSetAsideForToday`.
  Mitigated by `and_the_member_has_never_set_anything_aside.cs:15`, which hand-constructs
  `new MemberSetAside(_emily, null!)` and pins the null tolerance — but that cannot see whether the
  projection produces a document at all.

---

### 14. `Calendar` — the module's most-reused predicate, and its date arithmetic, are unspecced

**Shape 6.**

`Calendar/Events/Detail/Detail.cs:102` —
`public bool Concerns(MemberId memberId) => Owner == memberId || Owner == MemberId.NotSet;` — is
called from `Day.cs:112`, `Week.cs:117`, `Upcoming.cs:110`, `Agenda.cs:312` and
`IcsEndpoints.cs:108`. The `<remarks>` above it state it as a deliberate product decision. No spec
asserts it.

> **Mutation:** drop `|| Owner == MemberId.NotSet`.
> **Expected:** nothing goes red. Household entries — the family trip, the planleggingsdag —
> disappear from every member-scoped day, week, upcoming list, agenda and iCalendar feed at once.

| File:line | Mutation | Defect |
|---|---|---|
| `Source/Varde/Calendar/Horizon.cs:45` | `<= 0 => fallback` → `< 0 => fallback` | `days=0` yields `to = today.AddDays(-1)` and an empty list — the exact case the `<remarks>` at `:36-41` says the clamp exists for |
| `Source/Varde/Calendar/Upcoming/Upcoming.cs:129` | swap the subtraction operands | every `DaysAway` on the phone home screen goes negative |
| `Source/Varde/Calendar/Day/Day.cs:114` | `date == clock.Today()` → `true` | every day renders as today on the wall tablet |
| `Source/Varde/Calendar/Recurrence.cs:93-94` | `InclusiveBetween(1, WeekInterval.Maximum)` → `GreaterThan(0)` | a 10,000-week interval is accepted and `OccursOn` (`:242`) never comes round again |

Also unspecced: `Recur_MustNotBeCancelled` (`Recur.cs:58-60` — a repeat can be set on a cancelled
entry, and `IcsWriter.cs:273-277` reaches past `LandsOn` and publishes the `RRULE` beside
`STATUS:CANCELLED`), `Schedule_EndNeedsAStart` (`Schedule.cs:117-119`), the same two time rules on
`RescheduleValidator` (`Reschedule.cs:80-86`), and `Recurrence_UntilMustNotBeBeforeTheDay` on
`ScheduleValidator` (`Schedule.cs:121-123` — the only spec for that message drives `RecurValidator`,
a different rule object on a different command).

---

### 15. `Planning` — eight list/task rules, one spec between them

**Shape 6.** `IsArchived: true` appears in exactly one `CommandScenario` spec in all of `Planning/`.

| Rule | Location | Spec |
|---|---|---|
| `List_MustNotBeArchived` | `Planning/Lists/AddItem/AddItem.cs:43-45` | yes |
| `List_MustNotBeArchived` | `Planning/Lists/Clear/Clear.cs:62-64` | — |
| `List_MustNotBeArchived` | `Planning/Lists/RemoveItem/RemoveItem.cs:38-40` | — |
| `List_MustNotBeArchived` | `Planning/Lists/TickItem/TickItem.cs:38-40` | — |
| `List_MustNotBeArchived` | `Planning/Lists/UntickItem/UntickItem.cs:46-48` | — |
| `Item_MustBeOnList` | `Planning/Lists/TickItem/TickItem.cs:46-48` | yes |
| `Item_MustBeOnList` | `Planning/Lists/RemoveItem/RemoveItem.cs:44-46` | — |
| `Item_MustBeOnList` | `Planning/Lists/UntickItem/UntickItem.cs:52-54` | — |

> **Mutation:** delete `UntickItem.cs:52-54`. `UntickItemValidator` still has a rule left, so it does
> not look empty.
> **Expected:** nothing red. `UntickItem` then appends `ItemUnticked(itemId)` for an item that is not
> on the list, and the projection's `[ChildrenFrom<ItemUnticked>]` (`Lists/Detail/Detail.cs:66-68`)
> creates a `ListItem` from a key-only event — the list grows a phantom line with a null title.

`Planning/Lists/Archive` is a complete State Change slice with **zero specs** (command
`Archive.cs:17-24`, validator `:29-41`, event `:55-56`). Its projection half *is* covered, which is
what makes the hole easy to miss. `Complete_MustNotBeDropped` (`Tasks/Complete/Complete.cs:46-48`)
and `Reassign_MustNotBeDropped` (`Tasks/Reassign/Reassign.cs:57-59`) likewise have no rejection spec.

---

### 16. `Planning/Tasks/Add` names a member and has no ownership rule at all

**Not a false green — a gap no spec could close. Raising rather than proposing a mutation.**

`/Volumes/sourcecode/repos/woksin/HomeApp/Source/Varde/Planning/Tasks/Add/Add.cs:29` takes
`MemberId Owner`, is open to `Child` (`:28`), and has **no validator**. `Reassign` is Parent-gated
with the reasoning at `Reassign.cs:13-16`: "Putting work on another named person is an act of
authority." A child cannot `Reassign` a task onto Dad but can `Add` one already owned by him,
reaching the same end state through the create path. `slice.md` invariant 17 requires both `[Roles]`
and a validator ownership rule on any command naming a member; `Add` has only the first.

---

### 17. Lower-severity items, listed for completeness

- **Missing tail pins** — six `.Execute()` specs of 43 do not pin a tail:
  `Notifications/Preferences/QuietHours/when_setting_quiet_hours/and_they_cover_the_night.cs`,
  `Calendar/Events/Schedule/when_scheduling_an_event/and_a_child_puts_in_her_own_football_training.cs`,
  `…/and_it_belongs_to_the_whole_household.cs`,
  `Routines/AddStep/when_adding_a_step/and_the_routine_already_holds_steps.cs`,
  `Routines/UndoStep/when_undoing_a_step/and_nothing_was_ticked_today.cs`,
  `Chores/Decline/when_declining_a_chore/and_a_parent_clears_it_on_a_childs_behalf.cs`.
  In every case a sibling on the same handler pins it, so a stray extra append is still caught
  somewhere. Genuinely low.
- **`MarkRead`'s second rule** (`Notifications/MarkRead/MarkRead.cs:69-71`,
  `command.NotificationId?.Value > 0`) has no rejection spec — both specs pass `new NotificationId(7)`.
  Delete it and a payload omitting `notificationId` reaches `Handle` (`:41`), which constructs
  `new NotificationRead(null)` — a non-nullable event property holding null, `slice.md` invariant 1,
  which takes the receipts projection down on read.
- **`Avatar` never survives into a notification and nothing notices.**
  `Notifications/Inbox/NotificationLog.cs:123` → `Inbox.cs:127` → `Digest.cs:104`. Zero avatar
  assertions anywhere under `Notifications/`. Mutation: `NotificationLog.cs:123` → `Avatar.NotSet`.
  Every inbox row and digest group loses its picture, in an app whose identity model is "a child
  signs in by recognising her own face".
- **`Chores/Retire`** — a complete command slice with no specs. The projection half is covered by
  `for_ChoreDefinition/when_a_chore_is_retired/`. Low, because the handler is a bare
  `new ChoreRetired()`.
- **`RoutineStepToday.CompletesChore`** (`Routines/StepRevelation.cs:108`) is never asserted — every
  step in `for_StepRevelation/…/given/a_members_day.cs:27` hard-codes `ChoreId.NotSet`. Presentation
  only; the crediting decision is made in `CompleteStep` from `Routine`.
- **`Resources/for_messageParity/when_comparing_the_two_languages.cs`** has no anti-vacuity
  assertion. If `NeutralMessageFiles()` ever returned empty, all three facts pass. Its frontend twin
  does guard this — `Locales/for_localeKeyParity/when_comparing_en_and_no_locales.ts:117-121`,
  `should_find_locale_modules_at_all`. Add the mirror. (`the_message_corpus.cs:51-69` already throws
  rather than reporting a clean scan of nothing, which is the right instinct — the gap is only the
  file-count assertion.)
- **Concept validators are unspecced repo-wide.** No `ConceptValidator<T>` anywhere in `Source/Varde`
  has a spec: `TaskTitleValidator`, `ItemTitleValidator`, `QuantityValidator`, `ListTitleValidator`,
  `NoteValidator`, `WhenClauseValidator`, `ThenActionValidator`, `RoutineTitleValidator`,
  `EventTitleValidator`, `EventNotesValidator`, `EventLocationValidator`, `WeekIntervalValidator`,
  `PinValidator`. `slice.md` says global invariants belong there, so it is a real hole with a single
  fix — and `Kitchen/Register/when_registering_a_dish/and_the_name_is_too_long_to_take_in_at_a_glance.cs`
  proves a concept validator is reachable through `CommandScenario.Validate`.

---

## Per-shape census

Denominators: **357 spec `.cs` files, 986 `[Fact]` methods, 20 frontend `.ts` files** (18 leaf +
2 `given/`). Of the 357: **83 command-spec leaves**, **54 read-model spec leaves**, **20 `given/`
base contexts**, the rest pure-function and structural specs.

| Shape (from `specs.md`) | Instances | Denominator | Notes |
|---|---|---|---|
| **1. Hand-seeded read model as the subject** | 62 command-spec leaves seed by hand; **1** drives from `Events(...)` | 83 command-spec leaves | Hand-seeding is legitimate backdrop. The subset where the seeded model *is* the subject **and** its own projection is unspecced or the rule touches money: **6** — findings 1, 3, 5, 6. The single `Events(...)` spec is the one `specs.md` names. |
| **2. Command spec with no caller role** | **0** | 60 rejection specs / 83 command specs | Every spec sets `.AsRole` / `.AsMember` directly or inherits it from a `given/` base. Resolved through the inheritance chain, not by grep. Zero `.AsRole`-only specs on any command whose validator reads `IMemberSession`. |
| **2b. Rejection spec that cannot name the rule** *(new shape, not in `specs.md`)* | **60** | 60 rejection specs | 0 uses of `ShouldHaveValidationErrorFor` or `ShouldHaveValidationErrorBecauseOf`. Finding 2. |
| **3. Un-awaited event-sequence assertion** | **0** | 190 assertion call sites | Prevented by analyzer CHR0039 at warning. Not luck. |
| **4. Predicate that asserts nothing** | **0** genuine | 4 `_ => true` call sites | All four are on parameterless event records (`TaskReopened`, `TaskCompleted`, `TaskDropped`, `PlanCleared`) — nothing to assert. Same for the no-predicate `<EventCancelled>` and `<RoutineRetired>`. |
| **4b. Partial predicate** | **3** genuine | 68 `ShouldHaveAppendedEvent` call sites; 45 assert every property | 12 call sites omit properties; 9 are covered by an exhaustive sibling on the same event. The 3 that are not: `AllNotificationsRead.ReadThrough` (0/1, finding 8), `MemberPresentationSet` (8/12, finding 6), `EventScheduled` in `and_a_child_puts_in_her_own_football_training.cs` (2/11, echoed-from-command, low). |
| **5. Missing tail pin** | **6** | 43 `.Execute()` specs (38 pin) | Every one has a sibling on the same handler that does pin. **Wrong** tail values: **0** — all 55 pins checked against their handler's event count, including the fan-outs (`Lists/Clear` = 2, `ReorderSteps` = 3, `CompleteStep` = 1 and 0). |
| **6. `[Fact]` on a `given/` base** | **0** | 20 `given/` files | |
| **7. Projection with no creating-event-alone spec** | **8** of 25 event-derived read models | see below | 4 have no scenario-driven spec of any kind; 4 more have one but never project the creating event alone. |

Event-derived read-model coverage — 25 models (21 with projection attributes, 4 fed by reducers):

| Read model | State | Finding |
|---|---|---|
| `MemberPreferences` | no scenario-driven spec at all | 6 |
| `RewardOffering` | no spec of any kind | 1d |
| `HouseholdQuietHours` | no scenario-driven spec at all | 7 |
| `MemberNotificationPreferences` | no scenario-driven spec at all | 9 |
| `CalendarEventChangeLog` | no creating-event-alone spec | 13 |
| `MemberRoutineLog` | no creating-event-alone spec | 13 |
| `MemberNotificationLog` | no creating-event-alone spec | 13 |
| `MemberSetAside` | no creating-event-alone spec (mitigated) | 13 |
| `MemberStanding` | 3 of 4 subscribed events driven | 1b |
| the other 16 | complete | — |

---

## Exemplary specs — the pattern, nameable

`Chores/Complete/when_completing_a_chore/and_the_same_chore_is_completed_twice_in_one_day` **is what
it is said to be.** I traced it through the harness: `Given.ForEventSource(_emily).Events(...)` on a
`CommandScenario` genuinely materializes `MemberCompletionLog` by replaying both events through a
real `ReadModelScenario<MemberCompletionLog>`, so the rule is only reachable if the projection
populates. Recombining the two read models makes it red. The `void Establish()` calling `.Events(...)`
without `await` is correct — that overload returns `void` — and it is the only spec in the suite
whose *seeding* proves anything.

Seven more worth copying:

- **`Progression/Standing/for_MemberStanding/when_a_reward_is_settled/and_it_counts_against_what_is_still_owed.cs`**
  — event-driven, asserts all four totals *and* `Owed()`, plus `Id` and `Name`. Seven facts, no gaps.
- **`Progression/Standing/for_MemberStanding/when_a_member_joins_the_household/and_they_have_earned_nothing_yet.cs`**
  — the creating-event-alone spec, asserting every normalising `?? None` accessor. This is the shape
  finding 13 asks for.
- **`Chores/Catalog/for_ChoreDefinition/when_a_chore_is_defined/and_it_is_expected_on_mondays_and_wednesdays.cs`**
  — a regression guard that explains, in the file, why `Weekend` and `SchoolDays` would prove nothing
  and why the unnamed `Monday | Wednesday` pair is the whole point. It names the mutation it defends
  against.
- **`Chores/Decline/for_MemberSetAside/when_a_chore_is_set_aside/and_the_same_chore_is_set_aside_on_many_days.cs`**
  — three declines, one entry, and a fact asserting the earlier days are *unanswerable*. It pins the
  absence of a capability, which is unusual and correct.
- **`Progression/for_UnlockLadder/when_working_out_what_a_chore_pays/`** — three files covering
  `Oppdrag`, `Plikt`-with-a-reward, and `None`. The payment-time half of the plikt invariant, nailed.
- **`Household/Members/Listing/for_Member` and `…/Credentials/for_MemberCredential`** — the two
  best-covered read models in the tree: creating-event-alone specs both ways, one spec per subscribed
  event, a structural property-list gate on the anonymous route
  (`and_nothing_about_a_credential_is_in_the_shape.cs:31-32`), and the verifier-blanking assertion.
- **`Locales/for_localeKeyParity/when_comparing_en_and_no_locales.ts:117-121`** — a structural gate
  that asserts its own inputs are non-empty before asserting anything about them. Every gate should
  do this; the backend twin does not.

`Chores/Complete/when_completing_a_chore/and_a_child_claims_a_chore_someone_else_did.cs` is the
ownership-spec template: it signs in as the *brother*, seeds the victim's read models so the second
rule cannot be what fires, and goes red if the ownership rule is removed.

---

## Coverage holes

Measured against `specs.md` §"Coverage worth having".

**Slices with zero specs** — 14 of 78 slice folders:

| Slice | Kind | Cost |
|---|---|---|
| `Rewards/Claim` | State Change, 6 rules | **money** |
| `Rewards/Catalog/Offer` | State Change, 5 rules + constraint | **money** |
| `Rewards/Catalog/Withdraw` | State Change | money |
| `Rewards/Catalog` | State View (`RewardOffering`) | **money** |
| `Rewards/Queue` | Composed View, payout arithmetic | **money** |
| `Rewards/Showcase` | Composed View | money |
| `Chores/Board` | Composed View | **money + progression** |
| `Progression/Profile` | Composed View | progression |
| `Planning/Lists/Archive` | State Change | low |
| `Planning/Tasks/Board` | Composed View | low |
| `Chores/Retire` | State Change | low |
| `Calendar/Day`, `Calendar/Week`, `Calendar/Upcoming` | Composed Views | low |
| `Routines/Today` | Composed View | low |

Four of those (`Chores/Board`, `Rewards/Queue`, `Progression/Profile`, `Planning/Tasks/Board`) have a
frontend `for_*State/` folder beside them, which reads like coverage and is not — those specs test a
separate client-side module, not the backend composition.

**Validator rules with no rejection spec** — 34 identified: `Step_RoutineMustBeLive` ×5,
`List_MustNotBeArchived` ×4, `Item_MustBeOnList` ×2, all 6 `Claim` rules, all 5 `Offer` rules, the 7
uncovered `Household/Members/Preferences/Set` rules, `Complete_MustNotBeDropped`,
`Reassign_MustNotBeDropped`, `Recur_MustNotBeCancelled`, `Schedule_EndNeedsAStart` ×2,
`Recurrence_UntilMustNotBeBeforeTheDay` (Schedule), `ThenAction_MustBeSet`,
`Archive_AlreadyArchived`, `MarkRead_NotificationMustBeGiven`.

**Commands naming a member with no ownership spec** — `Routines/UndoStep`, `Routines/Rehearsal`,
`Calendar/Events/Cancel`, `Calendar/Events/Recur`, `Notifications/MarkAllRead`,
`Notifications/Preferences/Set`, `Rewards/Claim`. Present and correct on `Chores/Complete`,
`Chores/Decline`, `Routines/CompleteStep`, `Calendar/Events/Reschedule`, `Calendar/Events/Schedule`,
`Notifications/MarkRead`, `Household/Members/Preferences/Set`.

**Constraints with no constraint spec** — `UniqueRewardTitleConstraint`
(`Rewards/Catalog/Offer/Offer.cs:88`). `UniqueMemberNameConstraint` and `UniqueDishNameConstraint`
both have one.

**Read models with no creating-event spec** — the eight in the census table above.

**Endpoints with no spec** — `IdentityEndpoints.Me`, `IdentityEndpoints.SignOutMember`, the sign-in
lockout path, `CalendarEventChangeLog.RecentlyChanged`, `NotificationDispatcher`'s preference check,
two of the four `NotificationReactor` handlers.

---

## Out of scope, found on the way

`slice.md` invariant 13 says Arc routes a static method by its return shape, so non-public is not a
way to keep it off the wire. The generated proxies show private helpers that have crossed it, each
with no `[Roles]`:

| Proxy | Source |
|---|---|
| `Calendar/Day/Day.ts:223` → `CalendarDay.Compose` | `Calendar/Day/Day.cs:100` |
| `Calendar/Week/Week.ts:171` → `CalendarWeek.Compose` | `Calendar/Week/Week.cs:102` |
| `Calendar/Upcoming/Upcoming.ts:299` → `UpcomingEvent.Compose` | `Calendar/Upcoming/Upcoming.cs:95` |
| `Calendar/Agenda/Agenda.ts:235`, `:286` → `HouseholdAgenda.Fold`, `.Compose` | `Calendar/Agenda/Agenda.cs:225`, `:296` |
| `Kitchen/Calendar/Calendar.ts:113` → `KitchenWeek.Compose` | `Kitchen/Calendar/Calendar.cs:103` |
| `Kitchen/Balancing/Balancing.ts:64` → `MealBalance.DinnersFrom` | `Kitchen/Balancing/Balancing.cs:59` |

Each takes caller-supplied `memberId` / `wholeHousehold` / `days` arguments. I verified the first by
reading both files; the rest come from the same grep pattern and are worth confirming individually.
No spec anywhere observes route registration, which is why nothing catches it.

Separately: `.ai/rules/slice.md:52-55` claims there is no reactor and no `IReducerFor<T>` in
`Source/`. Five files now carry one. Worth correcting, because a reducer-fed read model does not look
unspecced to a grep for projection attributes — which is how findings 7 and 9 stayed hidden.

---

## Suggested order of work

1. **Finding 2, suite-wide.** Replacing the blanket `ShouldHaveValidationErrors()` with
   `ShouldHaveValidationErrorFor(...)` in all 60 rejection specs is mechanical and makes every one of
   them able to fail for the right reason. Nothing else on this list has that leverage.
2. **Findings 1b, 1c, 3, 4** — the money paths. 1b and 3 are one spec each.
3. **Findings 5, 7, 8, 9** — one afternoon; closes a swappable authentication key, a silently
   invertible quiet window, and a "clear my inbox" button that can be made to do nothing.
4. **Findings 6, 10, 1d, 1e** — the largest pieces of missing coverage, each a new spec folder.
5. **Findings 11, 12, 15** — the same edit repeated: one rejection spec per uncovered rule.

---

## What was not checked

- Nothing was executed. No mutation was planted; no gate was observed going red or staying green.
  Every "expected" above is a code-reading prediction.
- Whether Arc's `ReadModelDoesNotExistForCommand` is always classified as `DependencyUnavailable`
  (finding 2 assumes it is, on the strength of the guard's own error text).
- Frontend specs were counted and scanned for empty assertions (none found) but were not audited
  against the modules they cover.
- The `Kitchen`/`Calendar`, `Planning`/`Routines` and `Household`/`Notifications`/`Identity` sweeps
  were done by three parallel readers. I re-verified against the files every line number quoted in
  findings 3, 4, 5, 7, 8, 9, 12, 13, 14 and 15; two reported numbers were off by one and are
  corrected here. The line numbers in findings 11 and 17, and the secondary tables in 14 and 15, were
  taken on report and are the ones most worth confirming before acting.
