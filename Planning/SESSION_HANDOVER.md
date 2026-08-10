# Session handover

Last updated: **2026-08-10**, end of the third working session. **Varde has been seen, and it did not
work.** A browser rendered it for the first time; the member picker was empty, and in Production the
whole app answered `401` with a blank page. Both are fixed, both are now guarded, and the guards were
proven able to fail.

> Read `Planning/README.md` for how this folder works, then `BACKLOG.md`, then
> [`NEXT-WAVE.md`](NEXT-WAVE.md) for what to do.

---

## 1. The product

**Varde** — a cairn, the stack of stones marking a mountain route; every walker who passes adds one.
A self-hosted family life operating system, LAN only, one household. Chores, rewards, routines, meals,
lists, calendar. Gamified carefully: experience, levels, and an **unlock ladder** where levelling
reveals better-paid work rather than discounting work you have outgrown. For the parents as much as
the children. The app **never moves money** — a completed paid job becomes a debt in a parent payout
queue, settled in person.

---

## 2. Where it is — measured at wrap-up

| | Start of session | Now |
|---|---|---|
| Backend specs | 986 | **1233** |
| Frontend specs | 141 in 18 files | **641 in 100 files** |
| Build, Debug + Release | 0 warnings | **unchanged, 0 and 0** |
| Live smoke checks | 12 | **25, all passing** |
| Production reachability | *no such gate* | **12, all passing** |
| Modules with a React surface | 3 | **8 — all of them** |
| Blanket rejection assertions | 60 | **0** |
| Dependencies on latest | most | **all but the six Cratis packages** |
| GitHub repository | `woksin/HomeApp` | **`woksin/Varde`** — the image name now matches `deploy/` |

**Three gates now run the application**, and they exist because the four phase gates cannot fail for
the reasons that actually bite here — all three are listed in
[`../.ai/rules/general.md`](../.ai/rules/general.md):

- `scripts/production-reachability.sh` — needs nothing, not even Docker.
- `scripts/smoke.sh` — a running stack and a signed-in member.
- `node scripts/browser-check.mjs` — a running stack and Chrome; reports whether React mounted.

---

## 3. The two defects that mattered, both invisible to every gate

### A production Varde served a blank page to every device

`GET /` answered **401 with an empty body** outside Development. So did every deep route, the
manifest, the favicon and both bundle assets — while health returned 204 and the containers reported
`Up`. The member picker is the only way anyone signs in, so there was no way out of it.

The fallback authorization policy is right and stays; the static files and the SPA fallback sat under
it. **It survived every gate because that policy is installed only outside Development, and every
live run this project had ever done was Development.** Both halves of the fix were mutated separately.
→ [`backlog/DEFECT-PLATFORM-production-served-a-blank-page.md`](backlog/DEFECT-PLATFORM-production-served-a-blank-page.md)

### Nine observable queries returned nothing, so nobody could sign in

The dev image's bundled Mongo advertises its replica-set member as `localhost:27017` — the address
*inside* the container — so the driver treated the configured server as a **seed**, asked `hello`, and
re-targeted there, **discarding host and port**. Overriding the server does not help; discovery throws
the override away. Only observables broke, because `IReadModels` rides the Chronicle gRPC connection
and only an injected `IMongoCollection` opens its own. Fixed by `Cratis:MongoDB:DirectConnection`.
→ [`backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md`](backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md)

⚠️ **Both were first filed with the wrong scope by the orchestrator**, from correct observations.
Corrected in place, because the retraction is worth more than the claim was.

---

## 4. What else landed

**Money and correctness.** The savings bar no longer runs backwards (D14) — reproduced first: 40 kr
earned showed 0.40 and fell to 0.15 when a parent paid out. The shared chore is paid once, and *worse
than recorded*: the second member's completion had been accepted with **no error at all**. Both are
now live-verified in both directions.

**Coverage.** Rewards specified (+118, no production code changed). All 60 blanket rejection
assertions made precise — **none of them failed when converted**, which is worth recording as plainly
as a defect. Flags enums off the last two events; Routines turned out not to declare one, it used
`Chores.Weekdays` directly, which a `[Flags]` grep misses entirely.

**Surface.** All five remaining React modules, built by five agents whose diffs did not overlap once,
plus D13's `/house/*` shell and a second integrator pass. Twelve avatars, so *"Tap your own face"* is
finally literally true.

**Platform.** D16's first-boot bootstrap. The generator defect that made Kitchen's headline feature
uncallable — root-caused (`IsQueryParameter` has no enum arm; the tell is that `Occasion?` works and
`Occasion` does not) and fixed. Every dependency except Cratis on latest. `global.json` `rollForward`,
so the first CI run does not fail at the door. `deploy.sh` now notices a deploy that came up dead.

**D13–D16 are written up as ADRs**, three of them carrying an honest `not verified` with the mutation
that would settle it rather than an invented spec path.

**Product work, chosen for what the app is for.** **Payday** — the mechanism the research names as
what prevents the parent burnout that kills apps in this category — is now one confirm for the whole
household instead of four conversations, ordered by role and name rather than by amount, because
arranging four children by what they are owed is a ranking. **«Ikke i dag»** is on every card: the
design brief calls it *"the single highest-leverage missing feature in the app"*, the slice and its
specs had existed since before this session, and **no `.tsx` had ever called it**. The Kitchen module
can finally answer the question it opens with. And a parent can add a member without inventing a PIN,
which D12 had permitted on the server and the form had refused.

---

## 5. Traps this session paid for — all in `.ai/rules/`

- **A nested agent worktree cancels the zero-warning gate.** Two identical `.globalconfig` files make
  Roslyn unset every key in both: **13,010 warnings against 0**, same commit, same command. Dangerous
  in both directions — a clean run under it proves nothing either.
- **Only a build that recompiles measures anything.** Without `-t:Rebuild`, zero warnings for a tree
  that was never compiled.
- **`-getItem:EditorConfigFiles` cannot confirm that fix** — evaluation-only. Probe by planting
  `static readonly int _probe = 1;`. ⚠️ And do **not** reason about which rule should fire from the
  config: `.editorconfig` sets `IDE0051` to `none` and it fires anyway.
- **`git commit` commits the whole index**, and `git mv` stages. Use `git commit -- <paths>` — ⚠️ which
  silently ignores untracked files, so `git add` new ones first.
- **A value import from the `Components` barrel silently drops specs from the run** — 370 tests in 52
  files became 350 in 48, with the missing twenty appearing nowhere as failures.
- **`yarn compile` does type-check `for_*` specs.** An agent concluded otherwise from the tsconfig.
- **A validator cannot read `IReadModels.GetInstances`** — it throws, Arc catches it, and blanket
  assertions stay green against a rule that never ran.
- **BSD userland**: `sed` ignores `\b`, no `mapfile`, no `timeout`, `[ -f ]` follows symlinks.
- **`rtk` mangles output** — anything you intend to *count* runs as `rtk proxy <cmd>`.

---

## 6. What needs you

Five items, none an agent's call — all listed with their reasoning in
[`NEXT-WAVE.md`](NEXT-WAVE.md) §4. The two that matter most:

1. **`UX.md` §4.1 contradicts D3** — per-member XP bars on the shared kitchen kiosk ranks household
   members against each other, on a wall.
2. **A child cannot reach her own notification settings**, though the command permits her.

Plus one action only you can take: **rename the GitHub repository to `woksin/Varde`**, or `publish.yml`
keeps pushing an image `deploy/docker-compose.yml` will not pull.

---

## 7. What is still not true

- **No human has touched this.** Everything visual is a headless browser and a screenshot; nobody has
  tapped a card on the actual tablet.
- **None of the Norwegian written today has had a native speaker read it.**
- **D16 has never run in a container**, and the two `.env` values have never been shown to arrive
  through compose interpolation.
- **The Cratis upgrade cannot be validated without a live stack** — 34 specs fail in the money slices
  while both builds stay green.
- **Nothing has been restored from a backup**, which is the marker `NEXT-WAVE.md` puts before "a
  household can use this for real".

---

## 8. Environment state at wrap-up

- **Docker is down**, the isolated stack's volume removed. Nothing of Varde's is running.
- ⚠️ **A different repository's stack must be left alone** — compose project `ada`, from `hive/Ada`,
  holding 27017, 11111, 30000, 35000, 18888, 4317 and an app on **:5000**. Varde's own
  `docker-compose.yml` cannot bind alongside it; this session used a port-shifted stack under its own
  project name, which is the approach to repeat.
- **No worktrees, no agents running, one `.globalconfig`. The tree is clean.**
