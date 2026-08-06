---
applyTo: "**/*.cs,**/*.ts,**/*.tsx,**/*.md"
paths:
  - "**/*.cs"
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.md"
name: Documentation
description: What a doc comment is for in this codebase — the reasoning, not the restatement.
---

# Documentation

This codebase documents *why*, and it does it thoroughly. That is deliberate: it is a solo project
worked on in bursts, mostly by agents, and the reasoning behind a decision is the thing that
evaporates between sessions. `GenerateDocumentationFile` is on and the XML docs also flow through
the proxy generator into the TypeScript, so a good `<summary>` reaches the frontend for free.

## C#

Every public type and member gets a `<summary>`, and every parameter a `<param>`. That much is
mechanical. The part that matters:

- **`<summary>` says what it is, in the household's language.** "Marks a chore done for today", not
  "Handles the Complete command".
- **`<remarks>` carries the decision.** The alternative that was considered, why it lost, and what
  breaks if someone undoes it. `UnlockLadder` explains why levels do not discount pay;
  `MemberCompletionLog` explains why it cannot be merged back into `MemberStanding`; `ChoreKind`
  explains why the terms stay Norwegian. Those paragraphs are the most valuable text in the repo.
- **Write the reasoning where the reader will hit the trap**, not in a design document nobody opens.
  A validator using the awkward `RuleFor(command => command)` form carries the null-concept
  explanation inline, because the readable-looking alternative is what an editor will "tidy" it into.
- **`<see cref="…"/>` for a type reference in prose; `<c>…</c>` for anything the proxy generator
  will read.** The generator strips `<see>` elements and fuses the surrounding prose around the hole,
  producing a sentence that reads as if a word were missing.
- Use `<para>`, `<list>` and `<i>`/`<b>` — several existing remarks run to multiple paragraphs and
  are all the better for it.

Line comments explain a non-obvious *choice*, never restate the code. The useful shapes:
the trap (`// GetInstances rather than an injected IMongoCollection: …`), the constant
(`// 120 experience puts Emily at level 3, which is what the completion has to stamp on itself.`),
and the boundary (`// Locked chores ignore the weekday schedule on purpose: …`).

**No AI-attribution, no provenance, no licence header** — see [`general.md`](general.md).
No commented-out code, no `TODO` without an owner and a reason.

## TypeScript

JSDoc, same standard. Every exported symbol, every prop in a props interface:

```ts
/** Visual weight. Defaults to `'secondary'`. */
variant?: ButtonVariant;
```

Module-level block comments carry the design decisions — `vite.config.ts` explains the dot
directory, `cn.ts` explains the token families, `Strings.ts` explains the type-level parity gate.
Use `{@link Other}` for cross-references.

## Markdown

- Sentence case headings, one `#` per file.
- Relative links between files in the corpus; check they resolve.
- Tables carry branching logic; prose carries reasoning. A table of "condition → action" is easier
  to follow than four paragraphs saying the same thing.
- Never restate a rule that another file owns — link to it. See the editing discipline in
  [`../README.md`](../README.md).
