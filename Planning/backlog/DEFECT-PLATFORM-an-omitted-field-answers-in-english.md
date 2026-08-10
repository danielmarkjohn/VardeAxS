# A field left blank answers the household in English

🟠 **The primary user is seven and reads Norwegian, and this is the message she gets.**

Found 2026-08-10 while converting the rejection specs to precise assertions. Measured through the
spec harness, **not** over HTTP — see *what is not verified* below.

## What happens

Omit a field from a command payload and the caller is answered:

> `The value is required.`

That literal is **not this project's**. It ships inside `Cratis.Arc.Chronicle` — confirmed by a
UTF-16 search of the package, and `git grep` finds it nowhere in `Source/Varde`. So it ignores
`Accept-Language`, and `Resources/for_messageParity` cannot see it, because that gate only inspects
literals this repository authors.

**Arc rejects a missing concept *before* the command validator runs.** Proven by mutation rather than
inferred: `PayOutValidator`'s rule was rewritten to `command.Amount.Value > 0` — an unconditional
dereference, exactly what a well-meaning tidy-up produces — and both
`ShouldHaveValidationErrorBecauseOf(Rule)` and `ShouldNotHaveExceptions()` **stayed green**. The
validator is never reached at all.

Known affected: `PayOut.Amount`, `MarkRead.NotificationId`, `TickItem.ItemId`, `QuietHours.From`,
`QuietHours.Until`, `AddStep.When`, `AddStep.Then`, `Members/Add.Pin`, `SetPin.Pin`.

⚠️ **The carefully written Norwegian for exactly these cases is unreachable.**
`PayOut_AmountMustBeEntered`, `WhenClause_MustBeSet` and their siblings exist, are translated, and
fire only on the *sentinel* path — a field present but empty. The omitted-field path never reaches
them.

**A null event-source-id concept behaves differently and does reach the validator**, which is why
`Kitchen/Plan` and `Kitchen/Tag` can assert their own messages while the other seven cannot.

## A second, smaller wrong answer

`Chores/Define` tells a parent that an **omitted** reward is *too high*.
`command.Reward?.Value <= MaximumReward` is `false` when `Reward` is null, so
`Define_RewardTooHigh` fires about a field that was left blank.
`and_no_reward_is_sent_at_all` deliberately pins only the *reason* rather than freezing a sentence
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
