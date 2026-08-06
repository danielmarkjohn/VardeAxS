# CLAUDE.md

**The AI rules for this repository live in [`.ai/`](.ai/README.md), and nowhere else.**

Start with [`.ai/rules/general.md`](.ai/rules/general.md) — what the app is, the universal
invariants, the build/spec/frontend gates, and where to look for everything else.

## Why you are not reading the rules here

`.ai/` is written once and surfaced to every assistant through symlinks and path-reference files, so
Claude Code, Copilot and Codex all read the same text:

| Path | What it is | Points at |
|---|---|---|
| `AGENTS.md` | symlink | `.ai/rules/general.md` |
| `.claude/CLAUDE.md` | symlink | `.ai/rules/general.md` |
| `.claude/rules/<name>.md` | symlink, one per rule | `.ai/rules/<name>.md` |
| `.claude/skills`, `.claude/agents` | folder symlinks | `.ai/skills`, `.ai/agents` |
| `.github/copilot-instructions.md` | file containing a path | `.ai/rules/general.md` |
| `.github/instructions/<name>.instructions.md` | file containing a path, one per rule | `.ai/rules/<name>.md` |

**Never edit any of those.** A symlink edit changes the canonical file by accident; a path-reference
edit is simply lost. Change `.ai/rules/<name>.md` and the change reaches every harness at once.

Adding or renaming a rule means creating its two adapters as well —
[`.ai/README.md`](.ai/README.md) has the three steps, and
[`.ai/scripts/check-ai-corpus.sh`](.ai/scripts/check-ai-corpus.sh) fails until all three exist.

`.claude/settings.json` is a real file and the only executable wiring: a `Stop` and `SessionEnd`
hook running `scripts/commit-generated-proxies.sh`, which commits Cratis-generated TypeScript
proxies and nothing else.
