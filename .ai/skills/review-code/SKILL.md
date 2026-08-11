---
name: review-code
disable-model-invocation: true
description: The review checklist for changed Varde code — slice invariants, specs, C# and frontend style, product constraints. Loaded by the code-reviewer agent; not invoked on its own.
---

# Review checklist

Loaded by `.ai/agents/code-reviewer.agent.md`. Walk it against the **diff**, not against the
author's account of it. Cite the owning rule file when flagging; do not restate the rule.

## Before anything else

Run the gates. A review that ran no gate is an opinion, not a review.

```bash
dotnet build -c Debug      # zero errors AND zero warnings
dotnet build -c Release    # zero errors AND zero warnings; regenerates proxies
dotnet test                # zero failures
yarn compile && yarn lint && yarn test && yarn build
```

Cite the numbers observed. A gate not run is reported as *not run*, never as passing.

## Slice invariants — `.ai/rules/slice.md`

- [ ] Namespace mirrors the folder path exactly; slice folder named for the action only.
- [ ] All backend artifacts in one `<Slice>.cs`, in order: concepts → command + validator →
      constraints → events → read models + queries.
- [ ] Every `[Command]` and every static query method carries `[Roles(nameof(...))]` or
      `[AllowAnonymous]`. No role checked with an `if` inside `Handle()`.
- [ ] **No `RuleFor(c => c.SomeConcept.Value)`** and no rule that dereferences a concept through its
      implicit conversion. Whole-command selector with a null-check inside `Must`. *(ARC0013 — this
      throws out of the validator instead of rejecting.)*
- [ ] Every validator rule has a lazy localized `.WithMessage(_ => <Module>Messages.<Key>)`.
- [ ] Command with >1 candidate id property implements `ICanProvideEventSourceId`. *(ARCCHR0002)*
- [ ] Events: no nullable property, no `DateTime`/`DateTimeOffset`, no self event-source-id, named
      for the business fact, carrying what the fact was worth at the time.
- [ ] Read model: no parameter defaults except a `bool` driven by `[SetValue<T>]`.
- [ ] **No `[ChildrenFrom<T>]` alongside a root-level `[AddFrom<T>]` of the same event.** Silent
      empty collection. Split the model.
- [ ] Nullable-and-normalise where a projection may never have written the property.
- [ ] `GetInstanceById<T>(id.Value.ToString())`, not the bare concept.
- [ ] `readModels.GetInstances<T>()` in composed queries; an injected `IMongoCollection<T>` only for
      `collection.Observe()`.
- [ ] A new query method on a read model — is publishing that model's contents intended? *(See
      `Household/Members/Credentials`.)*
- [ ] `Handle()` takes what it needs as parameters and reaches for no reader itself; no `IEventLog`
      injected anywhere. A read model injected into `Handle()` is fine — but only when the command's
      event source id is that model's key. Any other key must go through `IReadModels` in
      `Provide()`. *(See `Rewards/Claim`, and slice.md's handler-shapes section.)*
- [ ] Uniqueness is an `IConstraint`, not a validator read.

## Specs — `.ai/rules/specs.md`

- [ ] Every changed slice has specs. `#if DEBUG` on every file. One class per file, name == file name.
- [ ] `.AsRole` / `.AsMember` on **every** command spec, rejections included.
- [ ] Event assertions are `async Task` and awaited; predicates assert every meaningful property;
      tail sequence pinned; zero-based.
- [ ] Rejections assert `ShouldNotBeSuccessful` **and name the rule that fired** —
      `ShouldHaveValidationErrorFor(…)` / `ShouldHaveValidationErrorBecauseOf(…)`. ⚠️ **Flag a bare
      `ShouldHaveValidationErrors()` as blocking.** It also passes when a different rule fires and
      when the validator throws. This checklist prescribed the blanket form until 2026-08-11, so
      expect to find it in code written before then — nine call sites remain.
- [ ] Constraint specs use `EventScenario` and assert the constraint's `Name`.
- [ ] Projection specs assert every property and include the creating-event-alone case.
- [ ] **A rule about money or repeated action is driven from `Events(…)`, not a hand-seeded
      `ReadModel(…)`.** Flag every hand-seeded spec that is the only cover for such a rule.
- [ ] No `[Fact]` on a `given/` base.
- [ ] Spec names read as English about the household, not about the mechanism.

## Product — `.ai/rules/domain.md`

- [ ] A Plikt cannot carry money, and it is enforced at definition **and** at payment.
- [ ] A level gates availability; it never scales a price.
- [ ] Nothing added that scores, rates, ranks, deducts, penalises or compares members.
- [ ] Money is recorded as settled, never moved. Amounts are whole kroner.
- [ ] Derived values (level, progress, balance, streak) computed, not stored.

## C# — `.ai/rules/csharp.md`

- [ ] `var`, file-scoped namespace, usings outside it, `is null`, no redundant accessibility
      modifier, `_camelCase` fields.
- [ ] No new `#pragma warning disable`; no new `NoWarn` without a reason written beside it.
- [ ] No technical-role suffixes (`Handler`, `Manager`, `Service`, `Helper`).
- [ ] `DateOnly` for business dates; today from `IHouseholdClock`.
- [ ] XML docs on public members, with `<remarks>` carrying the reasoning where a decision was made.

## Frontend — `.ai/rules/react.md`, `frontend.md`, `localization.md`

- [ ] No generated `.ts` was edited.
- [ ] No hand-written route, fetch or wire type for anything Arc serves; data goes through the proxy.
      (`Identity/identityApi.ts` is the recorded carve-out — those endpoints are not Arc artifacts.)
- [ ] Decisions — grouping, ordering, what a card is, what a total is — live in the pure
      `<name>State.ts`, not inside a component, and are specced under `for_<name>State/`.
- [ ] A refused command renders through `commandProblems` / `commandProblemsOrFallback`, unrewritten
      and untranslated, and never silently.
- [ ] No validation rule reimplemented in the browser; no progression maths reimplemented.
- [ ] No raw user-facing string; new keys in **both** `en/` and `no/`.
- [ ] `cn()` for merged classes; no interpolated class names; no hard-coded colour or `@apply`.
- [ ] No PrimeReact theme import.
- [ ] Child-usable controls at `size='child'`; both surfaces and both themes handled.
- [ ] No `any`; barrel imports from `Components`.
- [ ] ⚠️ **A new command or query can be reached by the role it admits.** Name the screen, the
      control, and the role of the person who taps it. A command whose `[Roles]` include `Child` and
      whose only screen is mounted in `AppShell` is unreachable by a child — `resolveAccess` refuses
      her before the route's own `requires` is read. **No gate here can see this**, which is why it
      is a review item: the specs pass, the build passes, and `smoke.sh` proves the route answers.
      See `.ai/rules/general.md`, *a decision is not landed until a person can reach it*.

## Universal — `.ai/rules/general.md`

- [ ] English identifiers and comments throughout.
- [ ] No AI-attribution, provenance, licence header or copyright banner.
- [ ] Identity taken from `IMemberSession`, never trusted from a payload as authorization.
- [ ] Nothing committed, pushed or opened as a PR that was not explicitly asked for.

## Verify before reporting

Confirm the cited rule actually applies to the flagged line. Report only gate failures you ran and
observed. When the author's summary and the diff disagree, the diff wins — and the disagreement is
itself a finding.
