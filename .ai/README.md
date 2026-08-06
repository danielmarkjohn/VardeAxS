# AI corpus

`.ai/` is the single source of truth for every AI assistant working on HomeApp. Rules, skills and
agents are written **once** here and surfaced to each harness through symlinks and path-references.

## Authority model

1. `rules/general.md` — the always-loaded operating manual: what the app is, the universal
   invariants, the implementation workflow and its gates. No frontmatter, because it is injected
   wholesale rather than matched against a path.
2. `rules/*.md` — scoped invariants, attached by file glob. They own the facts.
3. `skills/*/SKILL.md` — task workflows. They own the sequencing, and *refine* rules rather than
   restating them.
4. `agents/*.agent.md` — entrypoints. They point at rules and skills; they never redefine them.

When a skill and a rule disagree, that is documentation drift: follow the stricter statement and fix
the stale one in the same change.

## Structure

```
.ai/
├── README.md                     this file
├── rules/                        invariants (general.md + 8 scoped)
├── skills/<name>/SKILL.md        task workflows
├── agents/<name>.agent.md        subagent definitions
└── scripts/check-ai-corpus.sh    drift checker
```

## Fan-out — never edit the copies

| Harness | Entrypoint | Mechanism |
|---|---|---|
| Claude Code | `.claude/CLAUDE.md`, `.claude/rules/`, `.claude/skills`, `.claude/agents` | symlinks |
| Codex / generic | root `AGENTS.md` | symlink |
| GitHub Copilot | `.github/copilot-instructions.md`, `.github/instructions/<name>.instructions.md` | **path-reference files** — ordinary files whose entire content is the relative path to the canonical rule. Copilot requires the `.instructions.md` suffix, which is why `rules/` cannot be a folder symlink the way `skills/` and `agents/` are. |

Root `CLAUDE.md` and `.claude/settings.json` are the only real files under `.claude/` and the repo
root that concern the corpus. Everything else there resolves back into `.ai/`. **An edit made to a
path under `.claude/`, `.github/` or `AGENTS.md` is either lost or silently diverges** — edit the
file in `.ai/` instead.

Durable rules live here, never in an assistant's private memory. Memory is invisible to the next
model and the next harness; a rule recorded there is a rule that has been thrown away.

## Keeping it in sync

```bash
.ai/scripts/check-ai-corpus.sh    # silent on success; exit 1 = defects, exit 2 = could not run
```

Run it after any change under `.ai/`, and after adding or renaming a rule. Adding a rule means three
edits, and the checker fails until all three exist:

1. `.ai/rules/<name>.md` with the dual `applyTo` + `paths` frontmatter.
2. `.claude/rules/<name>.md` → symlink to `../../.ai/rules/<name>.md`.
3. `.github/instructions/<name>.instructions.md` → a file containing exactly `../../.ai/rules/<name>.md`.

Adding a skill or an agent needs no adapter work — those are folder symlinks.

## Editing discipline

- **One owner per fact.** State it in the rule that owns it and link from everywhere else. A fact
  stated twice becomes two facts the moment one is edited.
- **Every prohibition carries its reason.** A rule whose "why" is missing gets reasoned around the
  first time it is inconvenient.
- **No version or changelog cruft.** "was renamed", "now works", "as of Cratis 21" — the corpus
  describes the tree as it is, and git holds the history.
- **Tighten by cutting, not by splitting.** A deep pattern belongs in an on-demand skill; the owning
  rule keeps the one-line invariant and a pointer. Never drop a hard-won gotcha to save space.
