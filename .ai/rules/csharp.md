---
applyTo: "**/*.cs"
paths:
  - "**/*.cs"
name: C# Style
description: C# style, naming and the analyzer settings that make the zero-warning gate meaningful.
---

# C# style

Settled in `.editorconfig` and `.globalconfig`; this file records the parts an agent gets wrong from
habit, and the reasons.

## The gate

`.editorconfig` sets `dotnet_analyzer_diagnostic.severity = warning` and the root
`Directory.Build.props` sets `AnalysisMode=AllEnabledByDefault` across StyleCop, .NET analyzers,
Roslynator, Meziantou and the two Cratis analyzer packages. **Every analyzer finding is a warning,
and the build gate is zero warnings** — so a warning is a failure, not advice.

**Four** suppressions exist, all project-wide in `Source/Varde/Varde.csproj` with the reason written
beside them — read the comment block above `<NoWarn>` rather than this list, which is a pointer and
decays:

- `ARC0006` — this project deliberately injects non-nullable must-exist read models into validators.
- `MA0036` — fires on the `Program` class the compiler synthesizes for top-level statements.
- `SA1204` — source-generated `[LoggerMessage]` partials are static by requirement.
- `IDE0032` — its advice would reintroduce the crash `MemberStanding`'s explicit backing fields exist
  to prevent.

⚠️ This paragraph said *"two suppressions"* and named the first two; `SA1204` and `IDE0032` had been
added underneath it. **Add the next one only by editing that `NoWarn` and writing the reason there.**
There is no `#pragma warning disable` anywhere in `Source/Varde` — still true, and checked with the
pattern proven against a planted control first — and adding one hides the finding from the file that
is supposed to record the decision.

## Style

- File-scoped namespaces. `using` directives **outside** the namespace, `System.*` first.
- `var` everywhere — for built-in types too. This is an error, not a preference.
- **Never write an accessibility modifier that is already the default.** `readonly Foo _bar;`, not
  `private readonly Foo _bar;`. `dotnet_style_require_accessibility_modifiers = never:error`.
- `record` for commands, events, read models and concepts. `class` for validators, constraints and
  services.
- Primary constructors for injected dependencies:
  `public class HouseholdClock(IConfiguration configuration, TimeProvider timeProvider)`.
- `is null` / `is not null`, never `== null`.
- Fields `_camelCase`, consts `PascalCase`, public statics `PascalCase`.
- Braces when the body spans lines; a single-line `if` may go without.
- Collection expressions: `[]`, `[.. available, .. locked]`, `[new Claim(...)]`.
- 4-space indent, LF, UTF-8.
- No regions. No `this.`.

## Naming

- **No technical-role suffixes.** Never `Handler`, `Manager`, `Service`, `Factory`, `Helper`,
  `Base`, `Impl`. `IHouseholdClock`, `IPinHasher`, `IMemberSession` name what a thing *is*.
- Name in the household's language, not the implementation's. `MemberStanding`, `BoardEntry`,
  `CompletionEntry`, `UnlockLadder` — a parent could read the type list and recognise the app.
- `MaximumReward`, `LockedTeasersShown`, `MaxAttempts` — a magic number gets a named `const` with a
  doc comment saying why that number and not another.
- Types are named for the folder they sit in; see [`slice.md`](slice.md) for the slice-naming rules.

## Shape

- **Constructor injection, always.** No service locator, no static access to a container.
- **A pure function stays a static method on a static class.** `Levelling`, `UnlockLadder`,
  `Balance`. Anything that is a function of its inputs alone belongs there rather than on a read
  model or in a handler, because that is the only backend code that can be specced without the event
  store.
- **A derived number is computed, never stored.** `MemberStanding` stores the four totals and
  computes `CurrentLevel()` and `Owed()` from them. Storing a derived value creates a second thing
  that can disagree with the first, and the disagreement stays invisible until someone is paid the
  wrong amount.
- **Fail soft where a household is watching.** `HouseholdClock` falls back to UTC on a misconfigured
  time zone: the board being an hour off is recoverable, a boot loop on the home server is not.
  Fail *closed* where money or credentials are involved.
- **`DateOnly` for a business date, never `DateTime`.** Today comes from `IHouseholdClock`, not
  `DateTime.Today` — the board rolls over at local midnight, and a spec must be able to pin the date
  rather than depend on when it runs.
- All formatting is `CultureInfo.InvariantCulture`. The backend speaks invariant end to end; only
  the *UI culture* follows the request. See [`localization.md`](localization.md).
