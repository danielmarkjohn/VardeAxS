# Localization

Varde ships in **Norwegian Bokmål and English**, from the first commit rather than as a retrofit.

Norwegian is the language the household actually uses — the primary user is seven and reading is
still effortful for her. English is the development language and the *source* language: it defines
the shape of the string tree, and every other locale is checked against it.

Both halves of the app are localized, and they are kept in agreement by a header rather than by
coincidence:

```
 frontend                                          backend
 ────────                                          ───────
 Locales/en/*.ts   ── strings.* ──▶ UI text
 Locales/no/*.ts
       │
       └─ getAcceptLanguage()  ──▶  Accept-Language: nb-NO  ──▶  UseRequestLocalization
                                                                        │
                                     validator messages  ◀── Resources/<Module>Messages[.nb-NO].resx
```

---

## The three rules

### 1. Never inline a UI string

Every string a person can read comes from the strings module. No exceptions in `.tsx`, and none in
`.ts` that feeds a `.tsx`.

```tsx
import strings from 'Strings';

<h1>{strings.chores.card.outgrown}</h1>   // ✅
<h1>you have outgrown this one</h1>       // ❌
```

Import through the `'Strings'` path alias, never a relative path. A relative import is how a second,
half-translated copy of the tree gets started.

This covers more than visible text. All of these are user-facing and all of them must be localized:

| Where | Example |
| --- | --- |
| JSX text | `<span>{strings.app.skipToBoard}</span>` |
| `aria-label`, `title`, `alt`, `label`, `placeholder` | `aria-label={pin.deleteLastDigit}` |
| Default prop values | `ariaLabel ?? strings.common.weekdays.groupLabel` |
| Empty-state and error copy | `title={strings.app.placeholder.title}` |
| Button and toggle labels | `{strings.common.language.no}` |

Not localized: `console.log`, `data-*`, `key=`, `aria-hidden` decoration, internal ids, CSS class
names, and file paths shown to a developer.

### 2. Add the key to `en/` **and** `no/` in the same edit

Before writing the JSX that reads it. Two gates enforce this and they catch different things:

- **`tsc`** — `Strings.ts` declares `translations: Record<Locale, Strings>` where `Strings` is
  derived from `typeof en`. A key in `en/` that is missing or misspelled in `no/` fails the compile,
  naming the exact path.
- **`for_localeKeyParity/when_comparing_en_and_no_locales.ts`** — a vitest spec that deep-walks both
  trees *read from disk* and fails on any key or module present in one and absent from the other.

The spec exists because the compiler is blind to two things. A key left behind in `no/` after `en/`
dropped it is legal (TypeScript allows excess properties when a *variable* is assigned to a type),
and an entire module file that exists in one folder and not the other is invisible to anything that
reads the `index.ts` aggregators — which only list what somebody remembered to wire up. The spec
globs the directories instead, so a module that exists is compared whether it is wired or not.

Values are never compared, only structure. A string that is genuinely identical in both languages
(`kr`, `xp`, `Plikt`) is correct, not a defect.

### 3. Norwegian is written, not translated

The Bokmål tree is not a mechanical rendering of the English one. It is written for a family, and
the child-facing copy is written for a seven-year-old: short sentences, ordinary words, no blame.

- `That one is already done today` → `Den er allerede gjort i dag` — a statement of fact, never
  "you already did that".
- `You have not unlocked that one yet` → `Du har ikke låst opp den ennå` — `ennå` keeps it a matter
  of time rather than of failing.
- `The PIN must be exactly four digits` → `PIN-koden må være fire tall` — *tall*, not *siffer*,
  because that is the word she knows.
- `No streak yet` is a cold flame with no number: zero is "not started", never "you failed".

Where English and Norwegian genuinely need different shapes, give them different shapes rather than
forcing a literal match. `{days} day streak` is `{days} på rad` in Bokmål — idiomatic, and correct at
one day as well as at seven without either tree needing plural rules.

---

## Adding a string

1. Pick the module. The tree mirrors the backend slice layout: `common`, `household`, `identity`,
   `chores`, `rewards`, `progression`, plus `app` for the shell. Shared UI primitives (close, back,
   difficulty words, weekdays) live in `common`.
2. Add the key to `en/<module>.ts` **and** `no/<module>.ts`.
3. Read it as `strings.<module>.<path>`.

Values go in the sentence, not around it:

```tsx
import strings, { format } from 'Strings';

format(strings.progression.xpBar.xpToNextLevel, { xp: 40, level: 5 });
```

`format` fills `{name}` placeholders. Never concatenate — `'{xp} xp to level {level}'` and its Bokmål
counterpart put the same two values in different places, and only a template survives that.

### Adding a module

Create `en/<module>.ts` and `no/<module>.ts`, then add the import and the entry to both `index.ts`
files. `Strings.ts` needs no change. The parity spec picks the new module up automatically because it
globs the folders rather than reading the aggregators.

---

## Backend messages

"User-facing backend message" means **validator messages** — `.WithMessage(...)` on a
`CommandValidator<T>` or `ConceptValidator<T>`, `ValidationResult.Error(...)` returned from a
`Provide()`, and the sign-in responses in `Identity/IdentityEndpoints.cs`. They reach the client in
`CommandResult.validationResults[].message` and render to the user.

They come from **strongly-typed accessors generated from `.resx`** — no magic-string keys, no
`IStringLocalizer` injection, nothing to register:

```csharp
RuleFor(command => command)
    .Must(command => !standing.HasCompleted(command.ChoreId, clock.Today()))
    .WithMessage(_ => ChoresMessages.Complete_AlreadyDoneToday);   // ← compile-checked
```

- Resources live in `Source/Varde/Resources/<Module>Messages.resx` (English, neutral) and
  `<Module>Messages.nb-NO.resx` (Bokmål), with **identical key sets**. Keys are valid C# identifiers:
  `Complete_AlreadyDoneToday`, `Define_PliktCannotPay`.
- The `<EmbeddedResource Update="Resources/*Messages.resx">` block in `Varde.csproj` generates one
  `Varde.Resources.<Module>Messages` class per neutral file, with a property per key — so a typo or a
  missing key is a **compile error** and the keys cannot drift from the `.resx`. The `.nb-NO`
  satellites are excluded from generation and embedded as satellite resources.
- `Varde.Resources` is in `GlobalUsings.cs`, so a validator needs no `using` and no constructor
  parameter for localization.

### ⚠ The lambda is load-bearing

```csharp
.WithMessage(_ => ChoresMessages.Complete_AlreadyDoneToday)   // ✅ resolved per request
.WithMessage(ChoresMessages.Complete_AlreadyDoneToday)        // ❌ frozen at construction
```

The generated property reads `CultureInfo.CurrentUICulture` **on every access**. The lazy form
touches it during validation, under the request's UI culture. The eager form evaluates it when the
validator instance is constructed — and a validator instance outlives the request that built it, so
the eager form pins the message to whatever language the app happened to start in, then serves that
language to everybody. It will look correct in every test that constructs a fresh validator.

For a message with a value in it, use `LocalizedMessage.With` — it resolves the sentence late and
formats the values invariantly:

```csharp
.WithMessage(_ => LocalizedMessage.With(ChoresMessages.Define_RewardTooHigh, MaximumReward));
```

### Adding a backend key

Add it to **both** `<Module>Messages.resx` and `<Module>Messages.nb-NO.resx` in the same edit. The
property appears on the next build. A rule that would otherwise fall back to a FluentValidation
default (`"'Name' must not be empty."`) gets an explicit localized message too — a framework default
never enters a `.resx` and no gate can see it.

> The neutral `.resx` are declared English via `[assembly: NeutralResourcesLanguage("en")]`, so a key
> missing from the Bokmål file degrades to the English sentence rather than throwing. That is a
> safety net, not a licence: it is exactly the failure mode that produces half a page in each
> language, which is worse than either language alone.

### Specs never assert message text

Assert that a command *was rejected*, not the wording. A spec that pins the sentence turns every
re-wording and every translation into a spec change, and it asserts the English value in a codebase
whose primary language is Norwegian.

---

## Two cultures, and why they differ

`Program.cs` pins `CultureInfo.InvariantCulture` at startup and
`Resources/HomeRequestLocalization.cs` keeps it pinned per request. Only the **UI** culture varies.

| | Follows the request? | Why |
| --- | --- | --- |
| `CurrentCulture` (formatting, parsing) | **No** — always invariant | Wire behaviour. A decimal separator that follows the caller's browser is how `12.50` becomes `1250` and nobody notices until pocket money is wrong. |
| `CurrentUICulture` (which `.resx`) | **Yes** — from `Accept-Language` | A preference. It is the whole point of the toggle. |

`SupportedCultures` holds exactly one entry, so there is no second value the formatting negotiation
could land on. The default UI culture is `nb-NO`, not the neutral English: a request that arrives
with no recognizable `Accept-Language` should fail into the language the family reads, not the one
the developer writes in. English is chosen — by the toggle, or by a browser configured for it — never
handed out by default.

The query-string and cookie culture providers ASP.NET registers by default are removed.
`Accept-Language` is the only selector, so a stale culture cookie on the kitchen tablet cannot
silently override what the app is showing.

### The date and money carve-out

**A krone amount is Norwegian data, not translated text.** `CoinAmount` formats with
`Intl.NumberFormat('nb-NO', …)` regardless of the UI language, and that is deliberate: the number has
to read against the coins in a parent's hand whichever menu language is on. The same rule will apply
to dates when a date is first rendered. This is bounded to the *value* — the labels and messages
around it still follow `strings.*`.

---

## Files

| Path | What it is |
| --- | --- |
| `Strings.ts` | The `strings` proxy, the `Locale` type, `format`, `getAcceptLanguage`, `<html lang>` |
| `useLocale.ts` | React hook over the locale — `useSyncExternalStore`, so a switch re-renders |
| `en/`, `no/` | The locale trees, one module per feature area |
| `for_localeKeyParity/` | The vitest spec that gates en/no parity |
| `../Components/LanguageToggle.tsx` | The language switch |
| `../Resources/*Messages.resx` | Backend validator messages |
| `../Resources/HomeRequestLocalization.cs` | The request-localization policy |
| `../Resources/LocalizedMessage.cs` | `string.Format` for a localized message |

### Why a `Proxy`

`strings` is imported once, at module scope, all over the app. If it were plainly
`translations[currentLocale]`, every import would be bound to whichever tree was active when that
module first evaluated, and switching language would need a full reload. The proxy resolves each
property against the *current* locale at the moment it is read, so a single
`strings.chores.card.outgrown` renders Norwegian or English purely because of when React last ran it.

The consequence for component authors: **read `strings.*` inside the render, never into a module
constant.** A module-level `const days = [{ label: strings.common.weekdays.monday.full }]` captures
the string once, at import time, and is stuck in that language forever. Build such lists inside the
component, or from a function — see `WeekdayToggle` and `avatarCatalogue()`.
