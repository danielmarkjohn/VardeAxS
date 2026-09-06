# Browser forms now send explicit empty-domain values instead of Arc's English omission fallback

✅ **The three household-reachable defects are fixed; the backend fallback remains for other clients.**

`AddTaskSheet` sends `DueDate.NotSet` on every submit and clears its shared command; `Add.Pin` is
nullable, so adding a PIN-less child reaches the localized server rule; and `DefineChoreDialog`
includes `Weekdays.none` in its real command defaults. The original analysis below remains useful for
non-browser clients that omit required concepts entirely.

> ## ⚠️ Corrected 2026-08-10, after decompiling the packages and executing the client path
>
> **The household never sees `"The value is required."`, because the Varde frontend cannot put an
> omitted key on the wire for any command.** All 45 generated proxies declare
> `requestParameters: []`, all 134 `PropertyDescriptor`s are built with `isOptional: false`, and
> `Command.execute()` runs `validateRequiredProperties()` **before** any fetch. Executed, not read: a
> command mirroring `Planning/Tasks/Add` with `due` unset returns
> `isSuccess: false, messages: ['due is required']` and **makes no request**.
>
> So the backend literal is reachable only from curl or another client. **The string a real person
> reads is `"due is required"`** — the raw camelCase property name, hardcoded English in
> `@cratis/arc`, not even passed through the placeholder the library's other rules use.
>
> **The blast radius stated below is right for C# and wrong for people: 54 properties across 27
> commands are caught by the filter, and _zero_ are reachable from the browser.** What is reachable
> is three specific form defects, listed at the bottom, and they were invisible while this record
> pointed at the backend.
>
> The original framing is kept because the measurement that killed it is worth more than the claim
> was, and because the backend half is still true for a non-browser caller.

Found 2026-08-10 while converting the rejection specs to precise assertions. Measured through the
spec harness, **not** over HTTP — see _what is not verified_ below.

## What happens

Omit a field from a command payload and the caller is answered:

> `The value is required.`

That literal is **not this project's**. It ships inside `Cratis.Arc.Chronicle` — confirmed by a
UTF-16 search of the package, and `git grep` finds it nowhere in `Source/Varde`. So it ignores
`Accept-Language`, and `Resources/for_messageParity` cannot see it, because that gate only inspects
literals this repository authors.

**Arc rejects a missing concept _before_ the command validator runs.** Proven by mutation rather than
inferred: `PayOutValidator`'s rule was rewritten to `command.Amount.Value > 0` — an unconditional
dereference, exactly what a well-meaning tidy-up produces — and both
`ShouldHaveValidationErrorBecauseOf(Rule)` and `ShouldNotHaveExceptions()` **stayed green**. The
validator is never reached at all.

Known affected: `PayOut.Amount`, `MarkRead.NotificationId`, `TickItem.ItemId`, `QuietHours.From`,
`QuietHours.Until`, `AddStep.When`, `AddStep.Then`, `Members/Add.Pin`, `SetPin.Pin`.

⚠️ **The carefully written Norwegian for exactly these cases is unreachable.**
`PayOut_AmountMustBeEntered`, `WhenClause_MustBeSet` and their siblings exist, are translated, and
fire only on the _sentinel_ path — a field present but empty. The omitted-field path never reaches
them.

**A null event-source-id concept behaves differently and does reach the validator**, which is why
`Kitchen/Plan` and `Kitchen/Tag` can assert their own messages while the other seven cannot.

## A second, smaller wrong answer

`Chores/Define` tells a parent that an **omitted** reward is _too high_.
`command.Reward?.Value <= MaximumReward` is `false` when `Reward` is null, so
`Define_RewardTooHigh` fires about a field that was left blank.
`and_no_reward_is_sent_at_all` deliberately pins only the _reason_ rather than freezing a sentence
that is arguably wrong.

## What this refutes

The null-payload specs were written on the premise that they would hold the awkward
`RuleFor(command => command)` form in place against a later tidy-up. **They do not**, and the
mutation above is why: the readable-looking rewrite is never reached, so no spec goes red. Each of
those spec files now says so rather than implying protection it does not give.
[`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) invariant 15 still stands on its own merits —
ARC0013 is a real analyzer error — but "a spec guards it" was never true.

**Done when:** a Norwegian household that leaves a field blank reads a Norwegian sentence.

**Verify by:** over HTTP with `Accept-Language: nb-NO`, `POST` a command with a required field
omitted and read the message. Do that **first** — the whole finding is currently spec-harness-level.

**Size by:** unknown until the mechanism is known. Possibly an Arc option, possibly a localization
hook, possibly a required-field check this project performs earlier so its own message wins.

## What is not verified

- **The HTTP path.** Everything above is `CommandScenario`, which constructs commands in memory.
  Whether JSON model binding produces the same literal for an omitted field is inferred.
- **Whether Arc's required-value check is configurable or localizable at all.** The literal's package
  was confirmed; the emitting member was not found and no override was looked for.
- Whether the same applies to a malformed value rather than an absent one.

---

# The three defects a household can actually reach

Established by reading plus one executed probe of the client path. **None has been seen in a
browser.**

## 1. ✅ The task sheet sends the unset date and clears the shared command

`Planning/Tasks/Add/AddTaskSheet.tsx:69` — `if (due) add.due = DateOnly.parse(due);`. Leave the date
box empty and the sheet renders **`"due is required"`** through `commandProblems`.

Worse, and this is the part that touches data rather than wording: `TaskBoardPage.tsx:212` mounts the
sheet permanently, `useCommand` builds the instance in `useMemo(…, [])`, and `add.clear()` is never
called. So after one successful dated save, **the next undated save silently carries the previous
task's due date.** A task quietly acquires a deadline nobody typed.

The fix is one line and is not a workaround — the slice's own XML doc says `DueDate.NotSet` is
`DateOnly.MinValue` and is the intended wire value: `add.due = DateOnly.parse(due ?? '0001-01-01')`.
That reaches the validator, answers in Norwegian, and kills the sticky date. Clearing the command
after a successful save is the separate half.

## 2. ✅ A parent can add a PIN-less child under D12

`Household/Members/AddMemberDialog.tsx:98-104` deliberately does not mark the PIN required, with a
long justification citing [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md).
But `Add.ts:62` says `isOptional: false`, so **Save stays disabled until the parent types into the
PIN box.** Typing a digit and deleting it sends `''` and unlocks it.

⚠️ The `required` prop is **cosmetic** — `asCommandFormField` uses it only for the asterisk and the
aria attribute, never for the gate. The backend is already correct and waiting: `Pin.WasGiven(Pin?)`
at `Source/Varde/Identity/Pin.cs:53` takes a nullable, and `AddValidator` has the localized
`Add_ParentMustHaveAPin`.

So D12 — _a member may have no credential at all_ — is enforced on the server and contradicted by the
form. The clean fix is to declare `Add.Pin` nullable in C#, which makes the generator emit
`isOptional: true`, stops the client blocking, drops the key, skips the required-concept filter, and
lets the localized validator answer. ⚠️ **No Varde command has a nullable property today**, so this
is untested ground here — do it deliberately, with specs.

## 3. ✅ The chore dialog seeds `Weekdays.none` as a real command value

`Chores/Catalog/DefineChoreDialog.tsx:106-116` omits `schedule` from `initialValues`, with a comment
saying it is _"Left at `Weekdays.none` deliberately — `DefineValidator` rejects it"_. It is not
`Weekdays.none`; it is `undefined`, because `asCommandFormField`'s `defaultValue` is display-only and
never written back (`asCommandFormField.tsx:148`). So Save is disabled with no message until a
weekday is tapped, and the localized `Define_ScheduleMustHaveADay` only ever fires on the
tap-on-then-off path. Milder than the other two, because the field carries a required marker — but
the documented mechanism does not exist.

## And one claim in this record that is probably wrong

The _"`Chores/Define` says an omitted reward is too high"_ finding below is **likely unreachable**.
From the UI, `reward` is assigned three times over and `HomeNumberField` coerces an emptied box to
`0`. Over HTTP, `Define.Reward` is itself caught by `RequiredConceptFilter`, which runs **before**
the FluentValidation filter — so an omitted reward is answered `"The value is required."` and
`Define_RewardTooHigh` never fires about a blank field. The spec `and_no_reward_is_sent_at_all`
asserts only `ValidationResultReason.Rule`, and the required-concept filter also produces `Rule`, so
it is green either way and **cannot tell you which fired.** Treat the original claim as an inference
from validator source rather than an observation.

**Done when:** a parent can add a PIN-less member; an undated task saves with no English message and
does not inherit the previous task's date; the chore dialog either explains itself or its comment
matches what it does.

**Verify by:** in a browser, on a running stack — none of the above has been.
