# Agent reports

Final reports from the subagents used to build this repo, extracted from their transcripts at the
2026-08-06 checkpoint. They are kept because the *files* an agent wrote are only half its output —
the reasoning, the measurements, the rejected alternatives and the honest "what I could not verify"
sections live only here, and they are what makes the code's decisions re-derivable.

Nothing here is authoritative. **Code wins over a report; a report wins over memory.** Several were
written while other agents were still changing the tree, so any claim about repo state is a claim
about a moment.

## The ones that matter

| File | What it holds |
|---|---|
| `a7fd2add58f938277.md` | **Reference's agentic system** — the `.ai/` corpus, the four-layer authority model, the symlink fan-out, gates and evidence, the falsification ledger. The blueprint for what Varde still needs. |
| `a7584e8b06568a566.md` | **Reference's event modeling + Cratis Arc/Chronicle** — slice anatomy, the four slice types, every invariant, the full API surface in use, spec conventions. The single most useful reference for writing a new slice. |
| `a31a216f7c488b615.md` | **Reference's frontend** — Arc hooks with real signatures, `@cratis/components` unstyled + pass-through preset, proxy generation, the Tailwind v4 setup. |
| `ad027adb14dfdd634.md` | **Reference's Planning system** — index/record split, the ADR library, acceptance grammar, hygiene checkers, and an opinionated "what a solo developer should actually copy". |
| `aeccadd852d368127.md` | **Deployment** — Reference and Studio compared, and a concrete minimal recommendation for a home server (compose + Caddy + Tailscale, GHCR, two workflows). |
| `a9beb3ccd97fb6cdd.md` | **Product research** — prior art and why these apps die, the child-development evidence, the XP/reward maths that produced the unlock ladder, the Norwegian ukelønn and Vipps findings, the domain glossary. The source of most settled rulings. |
| `ad4678ec4a7559357.md` | **The audit of the original repo** — what was broken and why, kept so the rebuild's scope is re-derivable. |
| `a318f159eb74f0d45.md` | Design system + UX decisions. |
| `a2f9f8a47c497deac.md` | Naming analysis — why **Varde**, and the collision findings that disqualified the alternatives. |
| `aa606c35f1c20d5c0.md` | The spec suite, and the two production defects it found. |
| `a38f709c25805f6ce.md` | The reward catalogue module. |

The remaining files are nested research agents spawned by the above. They are noisier but carry the
primary-source digging — several load-bearing claims were *refuted* in them, which is why the product
story no longer cites the "chores predict success" study or the non-existent Harvard Grant Study.

## Known gap

The **ASD-supportive design research** (`a522c845fd61967d0`) had not produced a final report when this
was extracted, so it is absent. That work needs re-running. Its brief covered executive function,
monotropism, demand avoidance and declarative language, alexithymia, sensory-safe defaults, the
token-economy/ABA tension, and where the existing design actively conflicts with autistic needs.
