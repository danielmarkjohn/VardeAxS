# Agent reports

Final reports from the subagents used to build this repo, extracted from their transcripts at the
2026-08-06 checkpoint. They are kept because the *files* an agent wrote are only half its output —
the reasoning, the measurements, the rejected alternatives and the honest "what I could not verify"
sections live only here, and they are what makes the code's decisions re-derivable.

Nothing here is authoritative. **Code wins over a report; a report wins over memory.** Several were
written while other agents were still changing the tree, so any claim about repo state is a claim
about a moment.

## The ones that matter

### Investigations — read these before re-deriving anything

| File | What it holds |
|---|---|
| `af8fdb93d5885ecc8.md` | **The duplicate-completion diagnosis.** Why the "already done today" rule never fires live, how the date comparison was ruled out by differential observation, and the `Release`/JSON hypothesis with the decompiled call chain. ⚠️ The store it was observed against no longer exists — this is the only surviving record of the evidence |
| `ad4678ec4a7559357.md` | The audit of the original repo, kept so the rebuild's scope stays re-derivable |

### Reference — the systems this project was modelled on

This project's conventions were derived from an earlier, private codebase built on the same stack.
That codebase is referred to throughout these reports only as **Reference**; its name, hosts, people
and business domain are deliberately absent, and the examples have been re-expressed in this
project's own domain. What survives is the technique, which is what was worth keeping.

| File | What it holds |
|---|---|
| `a7fd2add58f938277.md` | **Reference's agentic system** — the `.ai/` corpus, the four-layer authority model, the symlink fan-out, gates and evidence, the falsification ledger |
| `a7584e8b06568a566.md` | **Cratis event modeling** — slice anatomy, the four slice types, every invariant, the API surface, spec conventions. The most useful single reference for writing a slice |
| `a31a216f7c488b615.md` | **Arc frontend** — hooks with real signatures, `@cratis/components` unstyled + pass-through preset, proxy generation, Tailwind v4 |
| `aeccadd852d368127.md` | **Deployment** — the topology comparison that ended in the recommendation this repo followed |

### Product and design

| File | What it holds |
|---|---|
| `a9beb3ccd97fb6cdd.md` | **Product research** — prior art and why these apps die, the child-development evidence, the maths that produced the unlock ladder, Norwegian ukelønn and Vipps findings, the domain glossary. The source of most settled rulings |
| `ac3111bf82323c524.md` | **Neurodivergence design** — the 1,910-line brief's summary, the token-economy answer, and the conflicts it found with what was already built |
| `a318f159eb74f0d45.md` | Design system and UX decisions |
| `a2f9f8a47c497deac.md` | Naming — why **Varde**, and the collisions that disqualified the alternatives |

### Build reports — one per module or workstream

`a672266ba4d5a0c93` AI corpus · `a8127c1a043a8cdb9` deployment and CI · `a07bb673ce5f53504` Calendar ·
`a2d220084e3571504` Routines · `a57dbf23bb56816b5` Notifications · `aa685b586205bf1a0` Kitchen specs ·
`a38f709c25805f6ce` reward catalogue · `aa606c35f1c20d5c0` the first spec suite ·
`a3df736675f3a81db` dev seeder and health probes · `a6cea2ebbfcac401e` neurodivergence implementation ·
`ab51c74a2e4965162` child sign-in · `a3ca8a611c825d8f3` flags-enum round trip ·
`ae8b20f7fc2346d34` child frontend · `a1c1fd7696f867ee1` parent frontend ·
`a2bc1f4effa3f8cf8` Calendar spec audit and mutation proofs

The remainder are nested research agents spawned by the above. They are noisier but carry the
primary-source digging — several load-bearing claims were **refuted** in them, which is why the
product story no longer cites the "chores predict success" study or the Harvard Grant Study that
turned out not to exist.

## Notes

The ASD-supportive design research was lost on its first run (a session limit killed it before it
reported) and **re-run successfully** — see `ac3111bf82323c524.md` and the full 1,910-line document at
`Planning/design/NEURODIVERGENCE.md`.

A few agents were terminated mid-work by session limits or by the wrap-up teardown. Where that
happened the report says so and describes exactly where it stopped.

## The 2026-08-07 research fleet

Four agents run in parallel against the tree as it stood after the rename. ⚠️ **All four are code
reading only** — nothing was executed, nothing reproduced, no mutation testing, no browser. Each
report says so in its own words; keep that caveat attached when quoting them.

| File | What it holds |
|---|---|
| `research-frontend-briefs.md` | **Implementation briefs for the five modules with no React surface.** Every hook name, property, route and role read off the generated proxy rather than remembered. Also the `/house/*` IA proposal that became D13, a collision-free split for five parallel agents, and two generator defects: `Kitchen/Usually/ForOccasion` loses its enum parameter, and private C# statics leak into the proxies as query routes |
| `research-spec-false-greens.md` | **Which of the 986 specs cannot go red.** Rewards is unspecced; all 60 rejection specs use an assertion that also passes when the validator throws. Decompiled the testing assemblies rather than inferring, which put three of the seven suspected shapes at zero — nobody needs to hunt those again |
| `research-feature-opportunities.md` | Eight opportunities filtered against what is built, what `design/` already specifies, and what `domain.md` deliberately refuses. Source of the savings-bar finding behind D14 |
| `research-deployment-readiness.md` | 14 ranked gaps and a first-deploy checklist, with an explicit *not worth doing* list — over-engineering a one-household LAN app is a real failure mode |

## Extracted agent reports, 2026-08-07

Preserved at wrap-up because the files an agent writes are only half its output.

| File | What it holds |
|---|---|
| `2026-08-07-finishing-the-varde-rename.md` | Why `^using Home\.` was the leakiest rule that looked safest, the 1380-occurrence enumeration that proved un-anchoring safe, the SA1210 reorder nobody predicted, and the fresh-clone re-run that proved the fixed script does it in one pass |
| `2026-08-07-eslint-generated-proxies.md` | The census that measured the exclusion — 192 hand-written files linted, 0 of 93 proxies, no omissions either way — plus a `**DO NOT EDIT**` false-positive risk left in place deliberately |
| `evidence-2026-08-06-stale-store/` | **Primary evidence, irreplaceable.** The 125 events, 48 schemas and read models of the store the duplicate-completion defect was observed against. That store has been destroyed; these dumps are the only copy |
