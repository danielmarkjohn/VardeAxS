---
applyTo: "**/*.cs,**/*.ts,**/*.tsx,**/*.resx"
paths:
  - "**/*.cs"
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.resx"
name: Localization
description: Two locales, two mechanisms — backend .resx messages and the frontend string trees — and why the lazy accessor form is load-bearing.
---

# Localization

Two languages, English and Norwegian Bokmål, everywhere a person reads something. **English is the
source language**; Norwegian is the one the household actually uses, and it is the default when a
request expresses no preference — the primary user is seven, and a request with a stripped
`Accept-Language` header should fail into the language she reads.

## Backend — `Source/Varde/Resources/`

One neutral `<Module>Messages.resx` (English) plus `<Module>Messages.nb-NO.resx` per module.
`Varde.csproj` generates a strongly-typed `Varde.Resources.<Module>Messages` class from the neutral
file, so a missing or misspelled key is a **compile error**, and `GlobalUsings.cs` imports
`Varde.Resources` globally — reaching a message must be the path of least resistance, or the next
hardcoded literal is one keystroke cheaper than the localized one.

```csharp
RuleFor(command => command.Kind)
    .NotEqual(ChoreKind.None)
    .WithMessage(_ => ChoresMessages.Define_KindMustBeChosen);
```

⚠️ **Always the lazy `_ => …` callback, never a captured string.** The generated accessor reads
`CultureInfo.CurrentUICulture` at the moment it is touched. A validator instance is constructed once
and reused across requests, so capturing the value freezes the message in whichever language happened
to be current when the object was built — one running process must answer the tablet in Norwegian
and the developer's browser in English.

- Key names are `<Slice>_<WhatIsWrong>`: `Define_PliktCannotPay`, `Complete_AlreadyDoneToday`,
  `PayOut_AmountIsMoreThanOwed`. A concept validator uses `<Concept>_<Rule>`.
- A message with a value in it goes through `LocalizedMessage.With(message, args)`. It resolves the
  *sentence* under the request's UI culture and formats the *values* invariantly — a count of minutes
  or a limit in kroner is data, not prose, and must not acquire a Norwegian decimal comma. Never
  cache a `CompositeFormat` here: it is built from one specific string, so caching one freezes the
  language, which is the exact defect the lazy accessors prevent.
- A key present in the neutral file and missing from `nb-NO` falls back to English rather than
  throwing — `[assembly: NeutralResourcesLanguage("en")]`. A half-translated build degrades to a
  readable sentence instead of an exception in front of a child. That is a safety net, not a licence
  to skip the translation.

`Resources/for_messageParity/` is what makes the two rules above hold, and it exists because they
did not. It fails on any `.WithMessage`/`ValidationResult.Error` written as a literal anywhere in
serving code, and on any key that is in one language and not the other. Both failures are silent
otherwise: a literal compiles and every validator spec still passes, because a validator spec asserts
that a command was *rejected*, never what it said. The whole `Planning` module answered a Norwegian
household in English that way, and ten `Rewards` rules sat beside translations that were already
written and shipping unread.

`HomeRequestLocalization` is the policy, and the two cultures it sets are deliberately different:
`CurrentCulture` (number and date formatting) stays **invariant on every request, always**, because a
decimal separator following the caller's browser is how `12.50` becomes `1250` and nobody notices
until pocket money is wrong. `CurrentUICulture` follows `Accept-Language`, which the frontend sends
on every call. Cookie and query-string culture providers are deliberately not registered — a stale
cookie on the kitchen tablet must not override what the app is showing.

## Frontend — `Source/Varde/Locales/`

`en/` and `no/`, **one file per module**, mirroring the backend layout so a string is looked for where
its feature lives. ⚠️ **`ls Source/Varde/Locales/en/` is the roster; do not trust a number written
here.** This sentence said *thirteen* and there are **fourteen** — `upkeep` landed the same day, so
the line expired within hours of the paragraph that exists to warn that counts expire.

And before that it enumerated seven of them (`app`, `common`, `household`, `identity`, `chores`,
`rewards`, `progression`) long after `calendar`, `kitchen`, `notifications`, `parent`, `planning` and
`routines` had joined them. **A parenthetical list of files is a claim that expires the next time a
module lands, and so is a count — the directory is the answer.**

```tsx
import strings from 'Strings';

<PageHeader title={strings.app.name} />
```

- **Never render a raw string in a component.** Not a label, not a placeholder, not an aria-label,
  not an empty state. `react/jsx-no-literals` in `eslint.config.mjs` enforces it, with an
  `allowedStrings` list holding punctuation and digits only — a separator, a required-field marker, a
  sign in front of a number whose unit is localized beside it. **If a word ever needs adding to that
  list, the fix is a locale key.** Do not settle this one by reading the files: an eye and a grep
  both skim over a bare word between tags, which is how `LevelBadge` shipped the caption `Level` to
  a household that reads Norwegian.
- Adding a module means `en/<module>.ts` **and** `no/<module>.ts`, plus the import and entry in both
  `index.ts` files. `Strings.ts` needs no change.
- `en` is the shape: `Strings` is derived from `typeof en`, so a key added to `en/` is a `tsc` error
  in `no/` until it is translated. The other direction — a key left behind in `no/` after `en/`
  dropped it — is invisible to TypeScript, which is what
  `Locales/for_localeKeyParity/when_comparing_en_and_no_locales.ts` exists to catch. It reads both
  trees **from disk**, not through the `index.ts` aggregators, because an aggregator only lists what
  someone remembered to wire up and would pass cleanly on exactly the module that was forgotten.
- Placeholders are named and filled with `format(template, values)`:
  `'Mark {title} as done. {experience} experience and {reward} kroner.'`
- `useLocale()` reads and switches the language. `App.tsx` passes `httpHeadersCallback` to `Arc` as a
  **callback, not a captured value**, so flipping the toggle changes what the very next command sends
  without a reload — otherwise each half of the app negotiates language on its own and a page renders
  Norwegian chrome around an English validation error, with both halves individually "correct".

## What stays in Norwegian

`Plikt` and `Oppdrag` are not translated, in either tree — the locale files carry a `name` and a
`gloss` for each, and the gloss is what crosses the language. See [`domain.md`](domain.md) for why.

Concrete household nouns used as examples in specs and seed data stay Norwegian too ("Vaske bilen",
"Re sengen") — they are what is written on the actual board.
