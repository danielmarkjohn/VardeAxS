---
name: add-slice
description: End-to-end recipe for adding a vertical slice to Varde — picking the slice type, writing the command, validator, events and read model in one file, specifying it, and wiring the React surface. Use whenever adding or reshaping a backend behaviour under Source/Varde.
---

# Add a slice

This skill is the **sequence**. The patterns it sequences are owned by the rules —
`.ai/rules/slice.md` (anatomy and invariants), `csharp.md` (style), `specs.md` (specifications),
`domain.md` (product constraints). Where this skill and a rule disagree, follow the stricter rule and
fix the stale text here.

## Step 0 — Decide what it is

```
Does the behaviour record something that happened?
├─ yes → does it open a new thing, or add to an existing one?
│        ├─ new thing  → State Change returning (TIdConcept, TEvent)   → Chores/Define
│        └─ existing   → State Change returning TEvent                 → Chores/Retire, Rewards/PayOut
│           └─ needs data it does not carry? inject or Provide()       → Chores/Complete
└─ no → it is a read.
         Is the answer a durable projection of events?
         ├─ yes → State View: [ReadModel] + projection attrs + query   → Chores/Catalog
         └─ no  → is it a per-member / per-day / per-request view?
                  └─ yes → Composed View: shape-only [ReadModel],      → Chores/Board
                           composed inside the query method              Progression/Profile

Is it a function of its inputs alone (arithmetic, a curve, a rule)?
└─ yes → not a slice. A static class at the module root, specced under for_<Type>/.
         → Progression/Levelling.cs, Progression/UnlockLadder.cs
```

Then settle, before writing anything:

| Question | Where the answer lives |
|---|---|
| Module / Feature / Slice name | the existing tree; the slice folder is the **action only** |
| Whose stream does the fact land on? | the thing the fact is *about* — a completion is about a person, not a chore |
| Which events already exist? | grep. Most of what you need is in a sibling module |
| Which read models must change? | every consumer, including composed views two modules away |
| Does this add something the product refuses to have? | `.ai/rules/domain.md` — check before, not after |

## Step 1 — Backend

Create `Source/Varde/<Module>/<Feature>/<Slice>/<Slice>.cs`. Namespace mirrors the path exactly.
Declaration order: concepts → command + its validator → constraints → events → read models + queries.

- `[Command]` + explicit `[Roles(nameof(MemberRole.X), …)]`. Every command, no exceptions.
- Two or more id-shaped properties → implement `ICanProvideEventSourceId` and explain the choice in
  `<remarks>`.
- A read model is injected **by the command's event source id and no other key**. When that is the
  model's key, take it straight as a `Handle()` parameter and write no `Provide` at all. A different
  key, several sources, or a read that can fail goes in `Provide()` — returning
  `Result<T, ValidationResult>` for the failing case. `Handle()` decides and reaches for no reader
  itself. Injecting a model keyed on something else 400s every request; see slice.md.
- Validator directly below the command. **`RuleFor(command => command)` + a null-check inside `Must`
  for anything concept-shaped** — see slice.md invariant 15, this is analyzer ARC0013 and it throws
  out of the validator rather than rejecting. Every rule carries a lazy localized `.WithMessage`.
- Events: non-nullable properties, no `DateTime`, no self-id, named for the business fact. Copy onto
  the event whatever the fact was *worth at the time*.
- Uniqueness → an `IConstraint` with a `const string Name`, never a validator read.
- New message keys go in `Source/Varde/Resources/<Module>Messages.resx` **and**
  `<Module>Messages.nb-NO.resx`.

**Gate:** `dotnet build -c Debug` and `dotnet build -c Release`. Zero errors *and* zero warnings on
both. Release also regenerates `<Slice>.ts` beside the `.cs`.

## Step 2 — Specs

Mandatory. `<Slice>/when_<behaviour>/`, `#if DEBUG`, one class per file. Follow
`.ai/rules/specs.md`, or run the `write-specs` skill.

Minimum for a State Change slice:

- [ ] happy path — `.Execute()`, exhaustive event assertion, `ShouldHaveTailSequenceNumber` pinned
- [ ] one rejection per validator rule — `.Validate()`, `ShouldNotBeSuccessful` **plus the rule named**
      (`ShouldHaveValidationErrorFor(<Module>Messages.<Key>)`). ⚠️ Never the blanket
      `ShouldHaveValidationErrors()`; it stays green when a different rule fires and when the
      validator throws — see [`.ai/rules/specs.md`](../../rules/specs.md)
- [ ] the ownership rule, if the command names a member in its payload
- [ ] a constraint violation spec via `EventScenario`, if there is a constraint
- [ ] **every spec sets the caller's role** with `.AsRole` / `.AsMember`, rejections included

**Gate:** `dotnet test` — zero failures.

## Step 3 — Frontend

Only now. The `.tsx` imports the generated proxy, which exists only after Step 1's Release build.

Put the screen in the slice folder, build it from `Components`, localize every word, and follow
`.ai/rules/react.md`. Run the `write-react-surface` skill for the detail.

**Gate:** `yarn compile`, `yarn lint`, `yarn test`, `yarn build` from the repository root.

## Step 4 — Check the seams

- [ ] Does an existing read model need a new property, and does that projection have a spec?
- [ ] Does a composed view (`Chores/Board`, `Progression/Profile`, `Rewards/Queue`) need to include
      this?
- [ ] Is the slice named for the action only, with no repeated noun?
- [ ] Are all four artifacts consistent — `.cs`, `when_*/`, `.ts`, `.tsx`?
- [ ] Did the Release build regenerate the proxy, and is it uncommitted noise or a real change?

## Anti-patterns

| ❌ | Why it fails |
|---|---|
| Writing the `.tsx` first | it imports a proxy that does not exist; the "fix" is a hand-written proxy the next build deletes |
| A read model with a query method "for later" | a query method *is* the HTTP route and the generated client — see `Household/Members/Credentials` |
| Adding `[ChildrenFrom<T>]` next to an `[AddFrom<T>]` of the same event | the children silently stay empty; split the read model |
| `RuleFor(c => c.Amount.Value)` | throws out of the validator on an omitted field instead of rejecting |
| Skipping `.AsRole` in a rejection spec | false green: denied before the rule runs, and the assertions still half-pass |
| A bare `ShouldHaveValidationErrors()` | false green: also passes when another rule fires and when the validator throws |
| Splitting one behaviour across two files "for tidiness" | a slice is one file; the folder is the unit |
