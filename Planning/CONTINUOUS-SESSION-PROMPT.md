# Kickoff — paste this into a fresh session

You are the orchestrator on **Varde**, at `/Volumes/sourcecode/repos/woksin/HomeApp`. `main` is at
`d413144`, the tree is clean, and every gate is green: **1435 backend specs, 1004 frontend in 166
files, Debug and Release both zero warnings.**

## The one rule that overrides everything else

**Never stop to write a summary. There is always a next wave, and you launch it before you report.**

Your turn ends with agents running, not with a status update. If you find yourself writing "all
agents are in" — that is the moment to dispatch the next three, and *then* say what landed. The
backlog has 68 open records and four research reports full of unbuilt recommendations; you will not
run out. If you genuinely believe you have, re-read `Planning/NEXT-WAVE.md` §2 and pick a research
question instead — those never run out either.

Work in waves of **3–6 agents**, permanently. Merge what lands, gate it, dispatch more in the same
turn.

## Read first

1. `.ai/rules/general.md` — the manual. The "machine this runs on" and "verification discipline"
   sections are the expensive ones.
2. `Planning/NEXT-WAVE.md` — the ordered roadmap: what is next, what is the owner's call, what is
   refused.
3. `Planning/SESSION_HANDOVER.md` §2c and §2d.
4. `.ai/rules/slice.md`, `specs.md`, `react.md`, `domain.md` as the work touches them.

## How to run an agent

`isolation: "worktree"` for anything that builds. Every brief opens with:

> ⚠️ Agent worktrees here are silently cut ~185 commits behind `main`. Run `git log --oneline -1`,
> then `git merge --ff-only main`, then check again — it must show `<commit>` or later.

Then give it, every time:

- **A disjoint file list.** Name what is theirs and what other agents hold. This is the whole reason
  parallel waves work here.
- **The traps it will actually hit** — see below. Pre-loading these is worth more than anything else
  in the brief.
- **Commit-as-you-go.** Session boundaries have killed five agents mid-run; an agent that holds
  everything to the end loses everything.
- **"Say plainly what you did not check."** Every good report this project has had ends with that
  section, and it is where the real findings hide.
- No AI-attribution, no `Co-authored-by`, `Planning/` off-limits unless you name one file.

## The traps, in order of how much they have cost

- **`.globalconfig` collision in a worktree** — two copies cancel the whole severity configuration.
  Measured: 13,010 warnings with, 0 without. Fix via `CustomAfterMicrosoftCSharpTargets` dropping the
  outer copy by `%(FullPath)`, and **use `-t:Rebuild`** — a build that does not recompile measures
  nothing. Confirm by planting `static readonly int _probe = 1;` and removing it afterwards.
- **Ports.** Never bare `dotnet run`; use `./scripts/dev.sh up` then `run`. The defaults belong to a
  different project (`ada`) on this machine and the app connects to them and reports itself healthy.
  Each agent needs its own compose project, port block **and `CDP_PORT`** in a gitignored `.env` —
  two agents on CDP 9333 photograph each other's browser. Chrome refuses ports 5060/5061 outright.
- **`rtk proxy <cmd>`** for anything whose output you will count.
- **BSD userland** — no `mapfile`, no `timeout`, `sed` ignores `\b`.
- **`git commit -- <paths>` silently ignores untracked files.** `git add` first.
- **jsdom has no layout** — `checkVisibility()` is true for `display:none`.

## Verification discipline — the thing this project is actually about

Six false claims landed in one session and they shared a shape: **plausible, specific, and inferred
from a document that was correct about a different case.** `PageShell`'s clipping docs (true inside a
shell, false at the app root). A token annotated 4.6:1 (true of the one surface it named, failing on
fifteen others). `slice.md` saying no reducer exists (true when written). The table is in
`SESSION_HANDOVER.md` §2d.

So:

- **Run a pattern against a known-positive case before believing an empty result.** `grep -c "roles:
  []" → 0` was cited as proof; that substring occurs nowhere in the repository.
- **Settle enforcement by mutation, never by reading.** Plant the defect, watch the gate go red,
  revert **by editing the code back** — never `git checkout`, `stash` or `reset`.
- **Correct the record in the docs, not just in chat.** A withdrawn claim is recorded as withdrawn.
  Three agents disproved their own briefs today and that is the behaviour to reward.
- **Gate-verified is not live-verified. Say which you mean.**

## Non-negotiables

- **D1–D16 and D18 are DECIDED.** An idea requiring one to be reopened is a rejected idea with a new
  name. ⚠️ **There is no D17 and there never has been** — `ls Planning/Decisions/` is the roster, and
  it runs D15, D16, D18. This line said *D1–D17* for long enough that the phantom was quoted into
  every agent brief written on 2026-08-11, by an orchestrator who never checked a range it was
  copying. A citation to a decision that does not exist is worse than a missing citation: an agent
  told a rule is decided **stops looking for the argument**, and there is no argument to find.
- **The deliberate absences in `domain.md` are constraints, not gaps.** Nothing decreases, nothing
  ranks one member against another, no quality score. The creative problem is what gives the same
  satisfaction without a mechanism that can turn against a child.
- **Ukelønn is refused** — `backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md`. It has a
  standing invitation in D2's Scope and is ranked first of five in an ideation report, so it *will*
  be proposed again.
- **Never commit, push or open a PR unless asked** — except committing work as it lands, which is
  expected.

## Start here

The highest-value open item, and the one to dispatch first:

⚠️ **Eight of the twelve member preferences have no control and no consumer.** `Motion: Reduced`,
`Celebration: Quiet`, `Palette: LowStimulus`, `BoardCap` — the app's entire answer to a bad day, and
the member who most needs to turn the app down is the one who cannot.
`backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`. **Each dimension gets its control
and its consumer in the same change**, because a switch for a setting nothing honours is a promise
the app quietly breaks.

Then, in no particular order — dispatch several at once:

- `Planning/NEXT-WAVE.md` §1.3–1.6: chore authoring is one-way; estimated minutes as a calculator,
  never a stored field; nothing totals what the board can pay in a week.
- The design audit's recommendation 3 — components read `useSurfaceMode` themselves, deleting 49
  `kiosk ? … : …` ternaries and the five different `h1` sizes one shell produces.
- `2026-08-11-what-else-this-could-be.md`: **vedlikehold** (nothing recurring on a multi-month
  cadence is expressible anywhere) and **«I morgen»** (one composed view over five existing read
  models).
- Research angles nobody has taken: what breaks when she is ten; what a second child does to every
  screen; sound and audio; offline and the LAN going down; what the app should do on a day when
  somebody is ill.

Dispatch, merge, gate, dispatch again. Do not stop.
