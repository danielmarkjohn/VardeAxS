# The child-surface reading floors are prose, and nothing checks them

🟡 **`UX.md` §5 calls its rules "floors, not guidelines — a change that breaks one of them is a
regression". Exactly one of them is enforced, and it is enforced by a TypeScript prop type.**

## What is specified, and what checks it

| Floor | `UX.md` | Checked by |
|---|---|---|
| Smallest text on a child surface is 16 px | §5.1 | nothing |
| `text-home-caption` (14 px) never on a child surface | §5.1 | nothing |
| **No sentence longer than eight words** on a child surface | §5.3 | nothing |
| Vocabulary ceiling ≈ 6 years | §5.3 | nothing |
| Every child-surface control has a glyph **and** a word | §5.3, §6.10 | nothing |
| Touch targets 44 / 64 / 88 px | §5.2 | `Button` has no size below 44 px; the other two are conventions |
| Colour is never the only signal | §5.4 | nothing |
| Every icon-only control carries a real label | §5.5 | **`IconButton` makes `label` required — enforced by the type** |

That last row is the whole model. The floor is expressed as something that cannot compile if it is
broken. Everything above it is a sentence in a document that nobody loads at the moment they edit a
string.

## Why it earns its place

This repository has already learned this specific lesson twice, and both times the lesson was that a
green suite proves nothing about text.

- `Locales/for_localeKeyParity/when_comparing_en_and_no_locales.ts` exists because a key left behind
  in `no/` after `en/` dropped it is invisible to TypeScript. It reads both trees **from disk**
  rather than through the `index.ts` aggregators, *"because an aggregator only lists what someone
  remembered to wire up and would pass cleanly on exactly the module that was forgotten."*
- `Resources/for_messageParity/` exists because 24 `Planning` validator messages answered a Norwegian
  household in English while every validator spec stayed green — *"a validator spec asserts that a
  command was rejected, never what it said."*
- And [`localization.md`](../../.ai/rules/localization.md) says it outright: *"Do not settle this one
  by reading the files: an eye and a grep both skim over a bare word between tags, which is how
  `LevelBadge` shipped the caption `Level` to a household that reads Norwegian."*

The eight-word rule is exactly that shape. It will be broken by a well-meaning edit to a string, in
the language nobody on this project reads natively, and no build, no spec and no lint run will
notice. The primary user is seven.

## What a gate can do, and what it cannot

**Can:**

- **Sentence length, per string, per language.** Read both locale trees from disk the way the parity
  spec already does, take the keys reachable from child surfaces, split on whitespace, fail over
  eight. Norwegian compounding makes this *easier* than English, not harder — «oppvaskmaskinen» is
  one word.
- **The caption token on a child surface**, as a lint rule or a spec over the child-surface component
  tree.
- **Touch targets and the glyph-plus-word rule**, as specs over the rendered tree rather than by eye.

**Cannot, and this is worth writing down so nobody builds it:**

- **The vocabulary ceiling.** There is no defensible automated reading-level measure for Norwegian at
  this scale, and the English ones (Flesch–Kincaid and relatives) are syllable-count heuristics
  validated on running prose, not on four-word UI labels. The honest substitute is the one
  [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §8 already names: every Norwegian string
  *"should be read out loud by an adult in the household before it ships — the difference between
  «Tavla er tom for i dag» landing as calm and landing as cold is entirely in the delivery."*
- **Whether a word is the right word.** «Utbetalt» versus «Betal» is a judgement, and it is the
  judgement §3.1's before/after table exists to make.

## ⚠️ The non-reader, and what the answer is *not*

The obvious move is to strip text and use pictograms.
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.10 names the harm: it is wrong about a
population in which early and fluent reading is common — hyperlexia is over-represented in autism —
and pictograms carry their own ambiguity, which has to be learned anyway. `UX.md` §5.3 already has
the right rule: **icon first, word second, both always. The mistake is made by removing the word, not
by adding the icon.** So the gate above must check that a child-surface control has *both*, and must
never reward having fewer words.

What actually serves a non-reader here is already the design, and it is worth naming so it is not
traded away:

- **Recognition over recall** on the picker — you pick a face, you do not remember a username.
- **A keypad grid that never moves between visits**, so entry becomes motor memory rather than
  reading.
- **A member drawn as avatar *and* name *and* colour**, so the colour is the third signal and never
  the first.
- **Status carried by a distinct icon shape *and* a distinct fill**, so removing all colour still
  parses. That is `UX.md` §5.4's own stated test, and it is also the one nothing runs.

The one addition worth *considering* — and it is an idea, not a recommendation — is read-aloud on the
routine's if-then sentence, which is the longest text a child meets and is free text a parent typed.
It would have to be a control she taps, never automatic: sound is off by default because an
unexpected sound in this household is a startle rather than an annoyance, and §3.6's rule on autoplay
is *never*. It is also two more strings to maintain in two languages and nobody has asked for it.

## What it touches

- **D5** (localization required from day one) — this is what makes §5's floors checkable rather than
  aspirational.
- **[`domain.md`](../../.ai/rules/domain.md).** Untouched.
- **`UX.md` §5** is what this turns into a signal. No document needs editing.

## Where it lands

No backend. `Source/Varde/Locales/for_childSurfaceStrings/`, one spec file in the shape of
`for_localeKeyParity/`.

⚠️ **One decision has to be made first and it is not free: which keys are child-surface keys.**
`Locales/` splits by module (`app`, `chores`, `common`, `household`, `identity`, `parent`,
`progression`, `rewards`), and `parent.ts` existing is most of the answer — but `common.ts` and
`chores.ts` are read from both sides. Recommendation: the marker lives **in the locale tree**, not in
the spec, so that adding a string to a child surface makes the author say so rather than making a
spec author guess later.

**Done when:** adding a nine-word Norwegian string under a child-surface locale key fails
`yarn test`; a 14 px caption on a child surface fails; and every child-surface control carrying a
glyph also carries a word.

**Verify by:** `Source/Varde/Locales/for_childSurfaceStrings/when_a_string_is_too_long_for_a_child.ts`.
**Mutation, and it is the entire point:** lengthen one string in `no/chores.ts` to nine words, watch
the spec go red, put it back. Until that has been done this is **not verified** — a spec asserting a
property of text is exactly the kind that passes because it is reading the wrong files.

**Size by:** no slices. One spec file, one convention for marking child-surface keys, and however
many existing strings the first run turns up — expect it to turn some up, because nothing has ever
looked.

## What would make this a bad idea

- **If eight words becomes a target rather than a ceiling.** «Ferdig ser sånn ut: ingen tallerkener
  på benken» is eight words and every one of them is doing work. Shortening a clear sentence to score
  better is worse than the sentence.
- **If it runs over the parent surfaces.** `UX.md` is explicit that `text-home-caption` and uppercase
  labels are parent chrome, and a payout queue is allowed a sentence.
- **If a reading-level score is added anyway.** An unvalidated number about a child's reading,
  computed by the app the child uses, is one field away from being a thing *about the child* — which
  is the category [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.4 closes.
- **If it is treated as covering tone.** It measures length, not register. The declarative pass in
  §3.1 — «Senga» rather than «Re opp senga», «Tavla er tom for i dag» rather than «Alt er gjort!
  Flink jente!» — is a separate piece of work that no gate can do, and a passing length check will
  make it feel done.
