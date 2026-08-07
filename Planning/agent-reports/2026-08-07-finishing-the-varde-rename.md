# Agent report — taking the Varde rename to green

> 2026-08-07. Extracted at wrap-up. The rename itself is commits `23bdeb5` and `1503553`; what is
> here is the reasoning, the measurements and the list of things deliberately left alone.

## Where it started

`scripts/rename-to-varde.sh` had run and left the tree half-working: **frontend gates already green**,
backend at **16 errors in Release and 143 in Debug**, every one of them
`CS0246: The type or namespace name 'Home' could not be found`.

## The cause, and why the asymmetry was the clue

The script's rules were **line-anchored** — `s/^using Home\./…/`, `s/^namespace Home\./…/`. The form
the specs actually use is the **import alias** that `.ai/rules/specs.md` mandates on nearly every
command spec:

```csharp
using DefineChore = Home.Chores.Define.Define;
```

There `Home.` sits mid-line, after the `=`. Those aliases compile **only under `#if DEBUG`**, which is
exactly why Debug had an order of magnitude more errors than Release — the same single bug wearing two
faces. Un-anchoring also picks up fully-qualified calls written mid-expression
(`Home.Identity.Pin.NotSet`, `Home.Calendar.Horizon.Days`), doc comments, `<see cref="…"/>` and string
literals, none of which start a line either.

**Un-anchoring was verified safe rather than assumed.** All **1380** `Home.` occurrences in the
pre-rename tree were enumerated with `git grep … HEAD` first: none is prose (no sentence ends on the
word "Home") and none is identifier-suffixed (`[A-Za-z0-9_]Home\.` matches nothing), so the dot is a
namespace separator every single time. The script now records that, and records the fallback if it
ever stops being true — tighten to `Home\.[A-Za-z]`, never re-anchor.

## The surprise: 19 files needed a using reorder

Once CS0246 cleared, **SA1210 appeared** — 12 in Release and 7 more inside `#if DEBUG`. `Varde` sorts
after `Microsoft` and `MongoDB` where `Home` sorted before them. Zero warnings is a hard gate, so this
had to be fixed. Each was verified to be a *pure* reorder by comparing sorted line multisets: nothing
added, lost or altered.

This is why the script now ends with **two sequenced `dotnet format` passes** rather than one, and why
that step is allowed to fail. Everything above it is pure text that cannot half-apply; this step
shells out to MSBuild and under `set -e` would abort *after* the whole tree had renamed.

## The one-pass claim was tested, not asserted

The fixed script was run against a **fresh clone of the pre-rename commit**. The first attempt exposed
a real bug: a *single* `dotnet format` invocation listing `SA1210 SA1208 SA1515` converges on **one
warning, not zero**, because the using-sort *creates* an SA1515 (it eats a blank line in
`GlobalUsings.cs`) after that fixer has already had its turn. Fixed by sequencing two invocations and
re-run from a fresh clone: **0 errors, 0 warnings both configurations, 986 tests passing** — exactly
the pre-rename count, no drift.

## Deliberately not done

- **`Home`-prefixed identifiers**, correctly per the script's own stated rule: `HomeRequestLocalization`,
  `HomeJsonSerialization`, `HomeAvatarPickerField`, and the folder `Serialization/for_HomeJsonSerialization/`.
  These are words containing "Home", not the namespace.
- **One cosmetic divergence** between the tree and a fresh script run: in
  `Notifications/MarkAllRead/…/and_the_member_taps_it_themselves.cs` the author's blank line before the
  alias `using` was preserved by hand, where `dotnet format` pulls the alias up. Both build 0/0.
- `Varde.sln.DotSettings.user` is untracked and still named for the old project.

## A judgement call worth flagging

`Source/Varde/Dockerfile:41` carried a comment saying *"AssemblyName is `Home` … The app is being
renamed to Varde; when that happens…"*. That statement had become false. It was rewritten minimally to
state the still-true coupling. Not mechanical, but a comment the rename had falsified is worse than no
comment.

## Not verified

**Nothing runtime.** The agent never booted the app, Chronicle or Mongo, so the renamed event store,
the database name and the ICS UID domain were untested against a running system at the time of this
report. `deploy/deploy.sh`, `smoke.sh` and the Docker build were not executed. The `dotnet format`
step is proven on a **warm NuGet cache only**; on a cold or offline machine it will fail — non-fatally,
by design.

*(The ops half — the Mongo database name, the ICS UID domain, the container image, the deploy paths and
the product-name strings — was finished separately in `1503553`.)*
