#!/usr/bin/env bash
#
# Renames the project from HomeApp/Home to Varde.
#
# ⚠️ RUN THIS ONLY ON A QUIET TREE. It rewrites nearly every file, so a concurrently-running agent
# will collide with it and the collision will look like a mysterious compile error rather than a
# merge conflict. Check `git status` is clean and no background work is live before starting.
#
# ⚠️ RUN IT BEFORE THE FIRST REAL DEPLOY. The Chronicle event store name and the MongoDB database
# name are PERSISTED DATA. Renaming them after anything has been written orphans every stream — the
# app boots against an empty store and every read model comes back empty, which reads as data loss
# rather than as a config change. Nothing has ever run, so right now this is free.
#
# What it deliberately does NOT touch:
#   - Planning/            the historical record, including this rename's own backlog entry
#   - Source/Home/**/*.ts  generated proxies; the Release build regenerates them from the new
#                          namespaces, and hand-editing them would be overwritten anyway
#   - node_modules, bin, obj, .git
#
# Afterwards, in order:
#   dotnet build Varde.slnx -c Release -t:Rebuild -m:1 /nr:false   # regenerates every proxy
#   dotnet build Varde.slnx -c Debug   -t:Rebuild -m:1 /nr:false
#   dotnet test  Varde.slnx -c Debug
#   yarn install && yarn compile
# Expect a large generated-proxy diff. The Stop hook commits those separately, which is what it is
# for.

set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

if [ -n "$(git status --porcelain)" ]; then
    echo "refusing to run: the working tree is dirty." >&2
    echo "This rewrites nearly every file; start from a clean tree so the diff IS the rename." >&2
    exit 1
fi

# A previous aborted run leaves Source/Varde behind holding the untracked bin/ and obj/ that moved
# with it, and `git reset --hard` does not remove it — reset restores tracked files and leaves
# directories that still hold ignored ones. `git mv` onto an existing directory then moves the source
# *inside* it, producing Source/Varde/Home and a "bad source" failure three steps later, by which
# point the tree is half-renamed again. Fail here instead, where the fix is one rm.
if [ -e Source/Varde ]; then
    echo "refusing to run: Source/Varde already exists." >&2
    echo "Left over from an aborted run — it holds only ignored build output. Remove it first:" >&2
    echo "    rm -rf Source/Varde" >&2
    exit 1
fi

echo "==> moving the source root"
git mv Source/Home Source/Varde

echo "==> moving the solution"
git mv HomeApp.slnx Varde.slnx

echo "==> rewriting identifiers"
# Order matters: the longest, most specific token first, so a later narrower rule cannot chew a
# prefix out of a name an earlier rule already rewrote.
#
#   HOMEAPP_VERSION       -> VARDE_VERSION            deploy env var
#   .homeapp-member       -> .varde-member            auth cookie
#   homeapp:member-id     -> varde:member-id          claim type
#   HomeApp               -> Varde                    solution, docs, image name
#   Home.Resources        -> Varde.Resources          generated accessors' namespace
#   namespace Home        -> namespace Varde          every file
#   using Home.           -> using Varde.
#   Home.dll / Home.csproj-> Varde.dll / Varde.csproj
#
# `Home` alone is NOT rewritten globally — it appears in `HomeController`-ish words, in `Household`,
# in `HouseholdClock`, and in ordinary English prose throughout the doc comments. Only the bounded
# forms above are safe.
#
# ⚠️ No `\b` in any of these. macOS ships BSD sed, which does not implement `\b` and does not error
# on it either — the rule simply never matches, silently. That is how the first run left
# `Varde.slnx` still pointing at `Source/Home/Home.csproj` while everything around it renamed
# correctly, so the build failed with MSB3202 on a file the rename appeared to have handled. Each
# pattern below is instead anchored by punctuation that makes it unambiguous on its own. Same family
# of trap as `mapfile`, already recorded in .ai/rules — BSD userland is the recurring one here.
# A while-read loop rather than `mapfile`: macOS ships bash 3.2, which has neither mapfile nor
# readarray. This is the same trap already recorded in .ai/rules — worth not walking into twice.
git ls-files \
    ':!Planning/**' \
    ':!*.ts' \
    ':!yarn.lock' \
    ':!scripts/rename-to-varde.sh' |
while IFS= read -r f; do
    # Skip symlinks, and check that BEFORE -f, which follows the link and so says "yes, a regular
    # file" for every one of them. The repository surfaces .ai/ to each assistant through twelve
    # symlinks (.claude/CLAUDE.md, .claude/rules/*.md, AGENTS.md, and the two folder links) and
    # rewriting through one would edit the canonical file a second time — exactly the accident
    # CLAUDE.md warns about. The targets under .ai/ are ordinary tracked files and are rewritten on
    # their own turn, so nothing is missed by skipping the links.
    #
    # Left unguarded this aborted the run half-finished: macOS sed refuses in-place editing on a
    # non-regular file, and `set -e` stopped the script after 822 files had already moved, which is a
    # far worse state to be handed than either a clean failure or a clean success.
    [ -L "$f" ] && continue
    [ -f "$f" ] || continue
    LC_ALL=C sed -i '' \
        -e 's/HOMEAPP_VERSION/VARDE_VERSION/g' \
        -e 's/\.homeapp-member/.varde-member/g' \
        -e 's/homeapp:member-id/varde:member-id/g' \
        -e 's/HomeApp/Varde/g' \
        -e 's|Home\.Resources|Varde.Resources|g' \
        -e 's/^namespace Home;/namespace Varde;/' \
        -e 's/^namespace Home\./namespace Varde./' \
        -e 's/^global using Home\./global using Varde./' \
        -e 's/^using Home\./using Varde./' \
        -e 's|Home\.csproj|Varde.csproj|g' \
        -e 's|Home\.dll|Varde.dll|g' \
        -e 's|Source/Home|Source/Varde|g' \
        "$f"
done

echo "==> renaming the project file"
git mv Source/Varde/Home.csproj Source/Varde/Varde.csproj

echo "==> rewriting the assembly, root namespace and event store name"
LC_ALL=C sed -i '' \
    -e 's|<AssemblyName>Home</AssemblyName>|<AssemblyName>Varde</AssemblyName>|' \
    -e 's|<RootNamespace>Home</RootNamespace>|<RootNamespace>Varde</RootNamespace>|' \
    -e 's|<StronglyTypedNamespace>Home.Resources</StronglyTypedNamespace>|<StronglyTypedNamespace>Varde.Resources</StronglyTypedNamespace>|' \
    Source/Varde/Varde.csproj

# The event store name is what Chronicle keys every stream under. See the header warning.
LC_ALL=C sed -i '' -e 's|eventStore: "Home"|eventStore: "Varde"|; s|options.EventStore = "Home"|options.EventStore = "Varde"|' \
    Source/Varde/Program.cs

echo "==> pointing the workspace at the new path"
LC_ALL=C sed -i '' -e 's|"Source/Home"|"Source/Varde"|' package.json
LC_ALL=C sed -i '' -e 's|"name": "home"|"name": "varde"|' Source/Varde/package.json
LC_ALL=C sed -i '' -e 's|yarn workspace home|yarn workspace varde|g' package.json

echo
echo "Rename applied. Nothing has been committed."
echo
echo "Now run, in order:"
echo "  dotnet build Varde.slnx -c Release -t:Rebuild -m:1 /nr:false   # regenerates every proxy"
echo "  dotnet build Varde.slnx -c Debug   -t:Rebuild -m:1 /nr:false"
echo "  dotnet test  Varde.slnx -c Debug"
echo "  yarn install && yarn compile"
echo
echo "Then check nothing was missed:"
echo "  rg -i 'homeapp|namespace Home\\b|Source/Home' --glob '!Planning/**' --glob '!*.ts'"
