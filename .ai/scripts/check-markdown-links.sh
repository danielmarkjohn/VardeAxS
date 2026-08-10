#!/usr/bin/env bash
#
# Every relative link in the corpus resolves to a file that exists.
#
# This is a small check and it earned its place immediately: `UX.md` linked twice to
# `DECIDED-D3-nothing-may-decrease.md`, which has never existed — the file is
# `DECIDED-D3-no-punishments-scores-or-leaderboards.md`. One of the two broken links was in the very
# paragraph asking a reader to go and read D3 before answering an open design question. A decision
# document that cannot be reached is a decision that will be re-litigated, and this corpus is written
# on the premise that the reasoning survives between sessions.
#
# The failure is invisible to every other gate. Markdown does not compile, so a wrong path is not an
# error anywhere — it is a link that quietly does nothing when clicked.
#
# python3 rather than ripgrep: this needs to resolve paths relative to each file, which is awkward in
# shell and trivial here. macOS ships python3, and unlike `check-ai-corpus.sh` there is no silent
# false-pass risk — if the interpreter is missing the script cannot run at all and says so.
set -euo pipefail

cd "$(dirname "$0")/../.."

if ! command -v python3 >/dev/null 2>&1; then
    printf 'check-markdown-links: python3 is required and was not found.\n' >&2
    exit 2
fi

python3 - "$@" <<'PY'
import pathlib, re, sys

ROOTS = [pathlib.Path("Planning"), pathlib.Path(".ai"), pathlib.Path("Source/Varde")]

# Frozen records, deliberately excluded.
#
# `Planning/agent-reports/<hash>.md` are transcripts of agents that ran against a DIFFERENT
# repository, preserved verbatim as history. Their links point into that repository's tree and are
# broken here by construction. Rewriting them to resolve would falsify the record, which the corpus
# forbids more strongly than it dislikes a broken link — so they are skipped by name shape, and only
# that shape. A hand-titled report is checked like anything else.
FROZEN = re.compile(r"^Planning/agent-reports/[0-9a-f]{16,}\.md$")

LINK = re.compile(r"\[([^\]]*)\]\(([^)]+)\)")

checked = skipped = 0
broken: list[tuple[str, str, str]] = []

for root in ROOTS:
    if not root.exists():
        continue
    for md in sorted(root.rglob("*.md")):
        if FROZEN.match(md.as_posix()):
            skipped += 1
            continue
        for match in LINK.finditer(md.read_text(errors="replace")):
            target = match.group(2).split("#", 1)[0].strip()
            # An empty target is a pure in-page anchor; a scheme is somebody else's problem.
            if not target or target.startswith(("http://", "https://", "mailto:", "tel:")):
                continue
            checked += 1
            # `.resolve()` follows the .ai fan-out symlinks, which is what we want: the question is
            # whether a reader clicking the link lands on a file, not how they got there.
            if not (md.parent / target).resolve().exists():
                broken.append((md.as_posix(), match.group(1)[:48], target))

if broken:
    print(f"check-markdown-links: {len(broken)} broken link(s) of {checked} checked\n")
    for path, label, target in broken:
        print(f"  {path}")
        print(f"      [{label}] -> {target}")
    print(f"\n{skipped} frozen agent transcript(s) skipped by design; see this script's header.")
    sys.exit(1)

print(f"check-markdown-links: {checked} relative links resolve; {skipped} frozen transcript(s) skipped.")
PY
