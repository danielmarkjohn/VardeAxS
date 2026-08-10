# D5 — Localization is required from day one, in both languages

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** three gates, each catching a different failure —
> `Source/Varde/Resources/when_localizing_messages/` (the `nb-NO` satellites really are embedded and
> the accessors read `CurrentUICulture` per request rather than at type load),
> `Source/Varde/Resources/for_messageParity/` (`when_comparing_the_two_languages.cs` — every module
> has both files with the same keys; `when_scanning_for_hardcoded_messages.cs` — no validation
> message is a literal), and
> `Source/Varde/Locales/for_localeKeyParity/when_comparing_en_and_no_locales.ts` (the frontend
> string trees agree, read from disk rather than through the barrels).
> **Raised by:** not recorded

> ⚠️ **The original reasoning was not written down.** Nothing in `Planning/`, `.ai/` or
> `agent-reports/` records why this was ruled on 2026-08-06, who raised it, or what the alternative
> was; the [index](README.md) row is the entire contemporaneous record. The Decision below is that
> row. **Everything in *Why it's needed* and *Reason* is reconstructed**, from
> [`../../.ai/rules/localization.md`](../../.ai/rules/localization.md) (the codified rule, which
> carries reasoning at the point of each mechanism), from the reading-level findings in
> [`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §2 and §5, and
> from the three gates above, whose own `<remarks>` state what they were built after. Where a source
> is quoted the words are that source's.

## Decision needed

The codebase is English by rule; the household is Norwegian. Where does the Norwegian go, and when —
translate as you build, or ship English and add a language layer once the product is settled?

## Why it's needed

*Reconstructed.* Two things make "later" the expensive answer here rather than the cheap one.

**The person the app is for cannot read the source language.** The primary user is seven and reads
Norwegian at *2. trinn*. The research report is specific that decoding at that level *"is effortful
and emergent — and it consumes exactly the working memory the task needs"*, which is why the child
surfaces are icon-first at all. An English string on her board is not a rough edge to polish; it is a
card she cannot use.

**Retrofitting localization is not a refactor, it is an audit.** The mechanism that catches an
un-localized string is not the compiler and not a test of behaviour — a validator spec asserts that a
command was *rejected*, never what it *said*, so a hardcoded literal passes every one of them.
`for_messageParity/when_scanning_for_hardcoded_messages.cs` exists because that gap was demonstrated
rather than predicted: its `<remarks>` records that *"the whole `Planning` module came to answer a
Norwegian household in English and … ten `Rewards` rules came to sit next to translations that were
already written and shipping."* Both were built after this decision, by people who had read it. A
rule this easy to violate silently has to be enforced from the first slice or it is enforced never.

## Decision

**Two languages, English and Norwegian Bokmål, everywhere a person reads something — from the first
slice, not as a later pass.**

- **English is the source language.** `nb-NO` is a translation of it, and the type system runs that
  way round: `Strings` is derived from `typeof en`, so a key added to `en/` is a compile error in
  `no/` until it is translated.
- **Norwegian is the default when a request expresses no preference.** Not English.
- **Two mechanisms, one per side.** Backend messages live in `Source/Varde/Resources/` as
  `<Module>Messages.resx` plus `<Module>Messages.nb-NO.resx`; frontend strings live in
  `Source/Varde/Locales/en/` and `Locales/no/`, one file per module.

## Reason

*Reconstructed from [`../../.ai/rules/localization.md`](../../.ai/rules/localization.md), which is
where these arguments are actually written down and kept current.*

**Why Norwegian is the fallback rather than English.** A request with a stripped `Accept-Language`
header *"should fail into the language she reads"*. English-as-default is the convention because
English-speaking developers wrote the convention; in this household it is the setting under which a
seven-year-old meets a screen she cannot parse, at exactly the moment something has already gone
wrong enough to lose the header.

**Why English is nonetheless the source.** Every identifier, comment, doc and test name in this
repository is English by the universal invariant. A `.resx` whose neutral file is Norwegian would put
the one Norwegian identifier set in the tree in the place a missing key is a compile error — and the
compile error is the whole value of the generated accessors. Keeping the neutral file English is what
lets the two rules coexist without either bending.

**Why "from day one" is the load-bearing half.** The decision is not that the app is bilingual —
nobody was arguing otherwise — it is that no slice ships monolingual and gets translated later. The
three enforcement gates are all *parity* gates rather than *quality* gates, which is the shape that
follows from that: none of them can tell a good translation from a bad one, and all of them can tell
a slice that skipped the step. Adding a module means `en/<module>.ts` **and** `no/<module>.ts`, or
`for_localeKeyParity` goes red.

**The one deliberate exception, and why it is not a hole.** `Plikt` and `Oppdrag` are untranslated in
*both* trees. That is [D2](DECIDED-D2-plikt-vs-oppdrag.md) and
[`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), not a lapse in this one: *"There is no
English word carrying plikt without either softening it ('task') or hardening it ('duty'), and a UI
saying 'duty' in English and 'plikt' in Norwegian would describe two different rules."* The locale
files carry a `gloss` for each, so the term crosses the language even though the word does not.

**A tradeoff worth stating, because nothing else states it.** Every user-visible string costs two
edits and a key, and the seven-year-old will only ever see one of the two languages. The English tree
is paid for by the developer, the parity gates and the type system — not by the household. That is
accepted; it is the price of the compile error, and the compile error is what makes "from day one"
hold when nobody is watching.

## Scope

| Where | What |
|---|---|
| `Source/Varde/Resources/` | `<Module>Messages.resx` + `.nb-NO.resx` per module; `Varde.csproj` generates the strongly-typed accessor, so a misspelled key is a build error |
| `Source/Varde/Locales/en/`, `Locales/no/` | one file per module, mirroring the backend layout; `Strings.ts` derives the shape from `en` |
| `Source/Varde/Resources/HomeRequestLocalization.cs` | the policy — `CurrentUICulture` follows `Accept-Language`, `CurrentCulture` stays **invariant on every request** so a browser's decimal comma cannot turn `12.50` into `1250` |
| `eslint.config.mjs` | `react/jsx-no-literals`, whose `allowedStrings` list holds punctuation and digits only |

Two traps that are part of this decision and are documented at the point a reader will hit them, in
[`../../.ai/rules/localization.md`](../../.ai/rules/localization.md): **always the lazy `_ => …`
accessor**, never a captured string, because a validator is constructed once and reused across
requests in both languages; and **never cache a `CompositeFormat`**, for the same reason one level
down.

**These must never exist:** a third locale added without the parity gates being taught about it; a
word added to `allowedStrings` instead of a locale key; a cookie or query-string culture provider (a
stale cookie on the kitchen tablet must not override what the app is showing); or a "translate it
later" slice.
