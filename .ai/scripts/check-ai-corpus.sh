#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."

# Several checks below are `rg` invocations, and a missing `rg` is NOT a neutral failure — it is a
# silently inverted one. `rg` exits 127 when absent, which `if ! rg -q <required>` reads as "the
# required text is missing" (a loud false positive) but `if rg -n <forbidden>` reads as "the
# forbidden text is absent" (a SILENT false pass). Every forbidden-content check here is that second
# shape — the stale-adapter-path ban, the retired Home/Features path, the MVVM ban, the banner ban —
# so on a machine without ripgrep this script would enforce none of them and print nothing at all.
#
# GitHub-hosted runners ship no ripgrep, so a CI job that runs this without installing it first gets
# exactly that: a corpus reported as missing mandatory content it actually carries, while every ban
# passes unchecked. Refuse to run rather than issue a verdict no part of which is trustworthy.
# Exit 2 marks "could not run" as distinct from exit 1's "the corpus has defects".
if ! command -v rg >/dev/null 2>&1; then
    printf 'ai-corpus: ripgrep (rg) is required and is not on PATH — refusing to report a verdict.\n' >&2
    printf '           Install it (brew install ripgrep / apt-get install -y ripgrep), or on macOS\n' >&2
    printf '           invoke as: PATH="/opt/homebrew/bin:$PATH" .ai/scripts/check-ai-corpus.sh\n' >&2
    exit 2
fi

failed=0

fail() {
    printf 'ai-corpus: %s\n' "$1" >&2
    failed=1
}

# --- Entrypoints -------------------------------------------------------------------------------
# These four are how a rule reaches a harness at all. A broken one is invisible: the assistant simply
# starts with no project rules and behaves like a stranger, which reads as a bad model, not a bad link.

if [[ ! -f .ai/rules/general.md ]]; then
    fail ".ai/rules/general.md: missing the always-loaded rule file"
fi

for link in AGENTS.md .claude/CLAUDE.md; do
    if [[ ! -L "$link" ]]; then
        fail "$link: must be a symlink to the canonical general.md"
    elif [[ ! -e "$link" ]]; then
        fail "$link: symlink does not resolve (target '$(readlink "$link")')"
    fi
done

if [[ ! -f .github/copilot-instructions.md ]]; then
    fail ".github/copilot-instructions.md: missing Copilot path-reference"
elif [[ "$(cat .github/copilot-instructions.md)" != ".ai/rules/general.md" ]]; then
    fail ".github/copilot-instructions.md: expected path-reference '.ai/rules/general.md'"
fi

if [[ ! -f CLAUDE.md || -L CLAUDE.md ]]; then
    fail "CLAUDE.md: must be a real file pointing readers at .ai/ (not a symlink, not absent)"
fi

# --- Folder-level adapter symlinks -------------------------------------------------------------
# skills/ and agents/ are folder symlinks so adding or renaming one is instantly visible to every
# harness and cannot drift into a copy. rules/ is deliberately a directory of per-file symlinks,
# because Copilot needs the .instructions.md suffix; it is checked per file below.
for adapter_dir in agents skills; do
    link=".claude/$adapter_dir"
    if [[ ! -L "$link" ]]; then
        fail "$link: must be a folder symlink to ../.ai/$adapter_dir (a plain copy silently diverges)"
    elif [[ "$(readlink "$link")" != "../.ai/$adapter_dir" ]]; then
        fail "$link: expected symlink target '../.ai/$adapter_dir', got '$(readlink "$link")'"
    elif [[ ! -d "$link/" ]]; then
        fail "$link: symlink does not resolve to a directory"
    fi
done

# --- general.md carries no frontmatter ---------------------------------------------------------
# It is injected wholesale rather than matched against a path, and a stray `---` first line is parsed
# as frontmatter by some harnesses and rendered as content by others.
if [[ -f .ai/rules/general.md ]] && [[ "$(sed -n '1p' .ai/rules/general.md)" == "---" ]]; then
    fail ".ai/rules/general.md: must NOT carry YAML frontmatter (it is the always-loaded file)"
fi

# --- Scoped rules: dual frontmatter + both adapters ---------------------------------------------
for rule in .ai/rules/*.md; do
    name="$(basename "$rule" .md)"
    [[ "$name" == "general" ]] && continue

    if [[ "$(sed -n '1p' "$rule")" != "---" ]]; then
        fail "$rule: missing YAML frontmatter delimited by ---"
        continue
    fi

    # applyTo is Copilot's matcher, paths is Claude Code's. A rule carrying only one attaches in only
    # one harness — and the harness it is missing from is the one that silently ignores it.
    if ! awk '
        NR == 1 { next }
        /^---$/ { exit !(applyTo && paths && rulename && description) }
        /^applyTo:[[:space:]]*/ { applyTo = 1 }
        /^paths:[[:space:]]*$/ { paths = 1 }
        /^name:[[:space:]]*/ { rulename = 1 }
        /^description:[[:space:]]*/ { description = 1 }
        END { if (NR == 1) exit 1 }
    ' "$rule"; then
        fail "$rule: frontmatter must include applyTo, paths, name and description"
    fi

    expected="../../.ai/rules/$name.md"
    claude_adapter=".claude/rules/$name.md"
    github_adapter=".github/instructions/$name.instructions.md"

    if [[ ! -L "$claude_adapter" ]]; then
        fail "$claude_adapter: missing Claude rule symlink for $rule"
    elif [[ "$(readlink "$claude_adapter")" != "$expected" ]]; then
        fail "$claude_adapter: expected symlink target '$expected', got '$(readlink "$claude_adapter")'"
    elif [[ ! -e "$claude_adapter" ]]; then
        fail "$claude_adapter: symlink does not resolve"
    fi

    if [[ ! -f "$github_adapter" ]]; then
        fail "$github_adapter: missing Copilot instruction path-reference for $rule"
    elif [[ "$(cat "$github_adapter")" != "$expected" ]]; then
        fail "$github_adapter: expected path-reference '$expected'"
    fi
done

# --- No orphaned adapters ----------------------------------------------------------------------
# A rule that is renamed or deleted leaves its adapters behind, and a dangling symlink is a rule the
# harness reports as unreadable rather than as gone.
for adapter in .claude/rules/*.md; do
    [[ -e "$adapter" || -L "$adapter" ]] || continue
    name="$(basename "$adapter" .md)"
    if [[ ! -f ".ai/rules/$name.md" ]]; then
        fail "$adapter: adapter for a rule that no longer exists"
    fi
done

for adapter in .github/instructions/*.instructions.md; do
    [[ -e "$adapter" ]] || continue
    name="$(basename "$adapter" .instructions.md)"
    if [[ ! -f ".ai/rules/$name.md" ]]; then
        fail "$adapter: adapter for a rule that no longer exists"
    fi
done

# --- Skills and agents -------------------------------------------------------------------------
for skill in .ai/skills/*/SKILL.md; do
    [[ -e "$skill" ]] || continue

    if [[ "$(sed -n '1p' "$skill")" != "---" ]]; then
        fail "$skill: missing YAML frontmatter delimited by ---"
        continue
    fi

    if ! awk '
        NR == 1 { next }
        /^---$/ { exit !(name && description) }
        /^name:[[:space:]]*/ { name = 1 }
        /^description:[[:space:]]*/ { description = 1 }
        END { if (NR == 1) exit 1 }
    ' "$skill"; then
        fail "$skill: frontmatter must include name and description"
    fi

    dir="$(basename "$(dirname "$skill")")"
    if ! rg -q "^name:[[:space:]]*${dir}[[:space:]]*$" "$skill"; then
        fail "$skill: frontmatter name must equal the directory name ($dir)"
    fi
done

# review-code is loaded BY the reviewer agent and must never be picked up autonomously — a checklist
# that fires on its own turns every session into a review of itself.
if [[ -f .ai/skills/review-code/SKILL.md ]] \
    && ! rg -q '^disable-model-invocation:[[:space:]]*true[[:space:]]*$' .ai/skills/review-code/SKILL.md; then
    fail ".ai/skills/review-code/SKILL.md: must carry disable-model-invocation: true"
fi

if [[ ! -f .ai/agents/code-reviewer.agent.md ]]; then
    fail ".ai/agents/code-reviewer.agent.md: missing the reviewer agent"
else
    # Checked separately rather than as an elif chain: an elif reports only the first failure and
    # hides the second, which is precisely the shape of drift this file is meant to catch.
    if ! rg -qi 'review that ran no gate is an opinion' .ai/agents/code-reviewer.agent.md; then
        fail ".ai/agents/code-reviewer.agent.md: lost the gate mandate"
    fi
    if ! rg -qi 'fresh context' .ai/agents/code-reviewer.agent.md; then
        fail ".ai/agents/code-reviewer.agent.md: lost the independence clause"
    fi
fi

# Model pins go stale silently: an agent pinned to an id that no longer exists may fail to launch or
# fall back to something else without saying so.
if rg -n 'model:[[:space:]]*claude-(opus-4|sonnet-4|haiku-3|3)' .ai/agents; then
    fail "stale model pin in an agent definition; use a current model id"
fi

# --- Load-bearing content that must not quietly disappear ---------------------------------------
# Each of these is a control whose absence is invisible: the corpus still reads fine, and the next
# session simply does the wrong thing with confidence.
declare -a required=(
    ".ai/rules/general.md|Backend before frontend|the ordering rule that keeps the frontend from importing a proxy that does not exist"
    ".ai/rules/general.md|commit, push, or open a PR|the standing prohibition on committing unasked"
    ".ai/rules/general.md|settle it by mutation|the verification rule that a grep cannot answer 'is this enforced'"
    ".ai/rules/slice.md|ChildrenFrom|the silent-empty-collection defect that forced MemberStanding and MemberCompletionLog apart"
    ".ai/rules/slice.md|ARC0013|the validator concept-dereference trap"
    ".ai/rules/slice.md|ICanProvideEventSourceId|the multi-id command requirement"
    ".ai/rules/specs.md|false green|the missing-role false green that makes a rejection spec pass for the wrong reason"
    ".ai/rules/specs.md|hand-seeds|the hand-seeded-read-model gap that let a real defect survive"
    ".ai/rules/domain.md|Plikt|the plikt/oppdrag money boundary"
    ".ai/rules/domain.md|leaderboard|the deliberate-absences list"
)

for entry in "${required[@]}"; do
    file="${entry%%|*}"
    rest="${entry#*|}"
    pattern="${rest%%|*}"
    reason="${rest#*|}"

    if [[ ! -f "$file" ]]; then
        continue  # already reported above
    fi

    if ! rg -qF -- "$pattern" "$file"; then
        fail "$file: lost '$pattern' — $reason"
    fi
done

# --- Forbidden content --------------------------------------------------------------------------
# Adapter paths must not leak into the canonical docs: a rule that names .github/instructions/ or
# .claude/rules/ teaches the next agent to edit the copy, which is the one edit that gets lost.
# README.md is exempt because documenting the mechanism is its job.
if rg -n '(\.instructions\.md|\.github/instructions|\.claude/rules)' \
    .ai/rules .ai/skills .ai/agents; then
    fail "harness adapter paths leaked into canonical corpus docs — edit .ai/, never the adapters"
fi

# The tree was restructured out of Home/Features/<Feature>/ into Source/Varde/<Module>/<Feature>/.
# A rule still naming the retired path sends an agent to create a folder nothing compiles.
#
# Matched as a PRESCRIPTIVE form only — the path offered as a destination — never as prose saying it
# is the retired one. `general.md`'s stale-worktree warning names the old layout deliberately: it is
# the *symptom* an agent sees inside a worktree cut 185 commits back, and it is the only place that
# says so, so flagging it would have deleted the description in order to satisfy the ban on the
# instruction. Same failure and same fix as the MVVM check below, which learned it first.
#
# ⚠️ Left unfixed, this had already made the whole script fail on a clean `main`, which is worse than
# not existing: **a gate that is always red is a gate nobody runs**, and the six other bans in here
# were going unread behind it. A false positive does not merely cost a correction — it retires the
# checker.
if rg -n 'Home/Features/' .ai/rules .ai/skills .ai/agents .ai/README.md \
    | rg -v '(?i)\b(old|older|retired|former|formerly|used to|no longer|stale|instead)\b'; then
    fail "retired Home/Features/ path found; slices live at Source/Varde/<Module>/<Feature>/<Slice>/"
fi

# @cratis/arc.react.mvvm is not a dependency of this project. Guidance that assumes an MVVM layer
# sends an agent to import a package that is not installed and to invent a view-model tier.
#
# Matched as a PRESCRIPTIVE form only — an import line or a `useViewModel` call — never as prose. An
# earlier shape of this check flagged react.md's own sentence saying the layer does not exist, which
# is documentation, not instruction, and deleting it would have removed the only place that says so.
if rg -n "^[[:space:]]*import .*arc\.react\.mvvm|useViewModel\(" .ai/rules .ai/skills .ai/agents; then
    fail "MVVM guidance found; Varde has no view-model layer (state is hooks and props)"
fi

# The corpus bans licence/copyright banners in project-authored files (general.md → Universal
# invariants). Scanned across the corpus prose only — not .ai/scripts/, which is this file, whose
# own patterns would match themselves — and not the wider tree, which legitimately holds a root
# LICENSE. This is the corpus keeping its own house.
if rg -n -i 'copyright[[:space:]]*\(c\)|copyright[[:space:]]*©|©[[:space:]]*[0-9]{4}|SPDX-License-Identifier|all rights reserved' \
    .ai/rules .ai/skills .ai/agents .ai/README.md; then
    fail "licence/copyright banner inside the corpus (general.md → Universal invariants)"
fi

exit "$failed"
