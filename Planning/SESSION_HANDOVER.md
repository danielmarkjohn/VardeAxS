# Session handover

Last updated: **2026-08-10**, end of the third working session. **Varde has been seen.** A browser
rendered the member picker, a child's board, and the household shell, against a real Chronicle and a
real MongoDB — and the front door turned out to be broken, was root-caused, and is fixed.

> Read `Planning/README.md` for how this folder works, then `BACKLOG.md`, then §8 below.

---

## 1. The product

**Varde** — a cairn, the stack of stones marking a mountain route; every walker who passes adds one.
A self-hosted family life operating system, LAN only, one household. Chores, rewards, routines,
meals, lists, calendar. Gamified carefully: experience, levels, and an **unlock ladder** where
levelling reveals better-paid work rather than discounting work you have outgrown. For the parents as
much as the children. The app **never moves money** — a completed paid job becomes a debt in a parent
payout queue, settled in person.

---

## 2. Where it is — measured at the end of this session, not inherited

| | Start of session | Now |
|---|---|---|
| Backend specs | 986 | **1225, all passing** |
| Frontend specs | 141 in 18 files | **574 in 90 files** |
| Build | 0 warnings Debug + Release | **unchanged, 0 and 0** |
| Live smoke | 12 checks | **19 checks, 19 passed** |
| Modules with a React surface | 3 | **8 — all of them** |
| Blanket rejection assertions | 60 | **0** |

**Verified in a real browser**: the member picker, a signed-in child's board, and all four
`/house/*` screens. Screenshots were taken at tablet and phone widths.

There is now a second live gate beside `smoke.sh`: **`scripts/browser-check.mjs`** drives headless
Chrome over the DevTools protocol, reports whether React mounted, what text rendered, every non-2xx
request and every uncaught exception, and captures screenshots. It exits non-zero when a route mounts
nothing. No new dependency — Node's global WebSocket plus the protocol. It found the picker defect
below on its first run, while `smoke.sh` was passing 12 of 12.
**Not verified by any human**: nothing on this list has been touched by a person on the actual
tablet, and none of the Norwegian written today has had a native speaker read it.

---

## 3. What landed

- **D14 — the savings bar** no longer runs backwards. Reproduced first: 40 kr earned towards a 100 kr
  set showed 0.40 and fell to 0.15 when a parent handed over cash.
- **The shared chore is paid once.** Reproduced first, and worse than recorded — the second member's
  completion was accepted with **no error at all** and credited 15 kr. Now refused live.
- **D16 — a production household has a front door.** Config-driven first administrator, hosted
  service, no new HTTP surface. **Gate-verified only; never run in a container.**
- **Rewards is specified** — +118 specs where there had been none, no production code changed.
- **All 60 blanket rejection assertions are precise.** None of them failed when converted; the suite
  was in better shape than the audit implied.
- **Flags enums are off every event.** Routines turned out not to declare one — it used
  `Chores.Weekdays` directly, which a `[Flags]` grep misses entirely.
- **Five React surfaces** — Calendar, Planning, Notifications, Routines, Kitchen — built in parallel
  by five agents whose diffs did not overlap once.
- **D13's `/house/*` shell** exists and renders.
- **D15 is executed**, not just decided: the Web Push stub, its registration and the design section
  specifying it are gone.

---

## 4. The one that mattered most: nine observable queries returned nothing

**The member picker rendered "Nobody lives here yet" with three members in the store.** Every
`collection.Observe()` query returned an empty set, so the only anonymous surface in the application
was empty.

**Cause:** the `cratis/chronicle:*-development` image initiates its bundled Mongo as a single-member
replica set whose member host is literally `localhost:27017` — the address *inside* the container.
Without `directConnection` the driver treats `Cratis:MongoDB:Server` as a **seed**, asks `hello`,
learns the topology, and re-targets there, **discarding the configured host and port**. Overriding
the server does not help; discovery throws the override away. Mongo answers a database that does not
exist with **zero rows, not an error**.

Only the observables broke because the app has **two independent data paths**: `IReadModels` rides
the Chronicle gRPC connection, and only an injected `IMongoCollection` opens its own MongoDB
connection. Fixed by `Cratis:MongoDB:DirectConnection` in `appsettings.Development.json`. Proven with
an A/B of the same binary on two ports.

⚠️ **`.ai/rules/slice.md` invariant 11 was wrong about the mechanism in both halves** and is
corrected, with the wrong claim left visible.
⚠️ **This record was first filed 🔴 "nobody can sign in".** That was an over-claim from correct
observations — it is a development misconfiguration, not a production blocker. Corrected in place.

---

## 5. Decisions

D1–D12 as before. **Four new ADRs written and in force:**

| # | Ruling |
|---|---|
| **D13** | Household-shared surfaces get a second shell at `/house/*`, not folded into `/parent/*` |
| **D14** | A savings-goal bar measures total ever earned and never goes backwards |
| **D15** | Notifications are pull only, never push — closes the quiet-hours drop by construction |
| **D16** | The first administrator is created from configuration at boot (ruled by the owner this session) |

Three of the four carry `not verified` with a named mutation rather than an invented spec path.

---

## 6. What needs the owner

1. **A design document contradicts a settled ADR.** `UX.md` §4.1 specifies per-member XP bars and
   outstanding counts on the shared kitchen kiosk. That ranks household members on a wall, which
   **D3** forbids outright.
2. **A child cannot reach her own notification settings** — the command permits her, the routing does
   not, and a preference genuinely filters her inbox. Three shapes available; leaving it as-is is the
   one state that is definitely wrong.
   → [`backlog/IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md`](backlog/IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md)
3. **`Routines/Anchor` has Norwegian enum members** in generated code, against the English-only
   invariant. Used as generated and glossed in both locale trees for now.
4. **D15's Scope may be narrower than intended** — the dispatcher and log channel were demoted to a
   diagnostic rather than deleted, and quiet hours is left needing its own decision.
5. **`no/chores.ts` glosses *plikt* as «skal gjøre»**, which `NEURODIVERGENCE.md` §4.8 calls the
   highest value-per-character edit in that document.

---

## 7. Traps this session paid for — all now in `.ai/rules/general.md`

- **A nested agent worktree cancels the zero-warning gate.** Two identical `.globalconfig` files make
  Roslyn unset every key present in both. Measured: **13,010 warnings against 0**, same commit, same
  command. Dangerous in both directions — a clean run under it proves nothing either.
- **Only a build that recompiles measures anything.** Without `-t:Rebuild` an up-to-date project
  skips compilation and reports zero warnings for a tree it never looked at. This nearly buried the
  trap above.
- **`git commit` commits the whole index**, not the path you named — and `git mv` stages. That swept
  nine backlog renames into a `.gitignore` commit. Use `git commit -- <paths>`. ⚠️ Which **silently
  ignores untracked files**, so `git add` new files first.
- **BSD userland**: `sed` ignores `\b`, no `mapfile`, **no `timeout`**, `[ -f ]` follows symlinks.
- **`rtk` mangles output** — anything you intend to *count* runs as `rtk proxy <cmd>`.
- **A value import from the `Components` barrel silently drops specs from the run** — 370 tests in 52
  files became 350 in 48, and the missing twenty appear nowhere as failures. In `react.md`.
- **`yarn compile` does type-check `for_*` specs.** An agent concluded otherwise from the tsconfig
  exclusion; settled by mutation. In `specs.md`.
- **A validator cannot read `IReadModels.GetInstances`** — it throws, Arc catches it, and the command
  is refused with a generic message, so blanket assertions stay green against a rule that never ran.

---

## 8. Kickoff for the next session

1. **Run `smoke.sh` on a Saturday.** One check could not run today and says so rather than passing:
   the control proving the shared-chore fix did not *over-reach* — "everyone still gets paid for
   their own socks" — uses a weekend chore. "One job is paid once" is verified; the converse is not.
2. **The second integrator pass.** Date helpers duplicated four times, four missing design-system
   primitives, icons that do not exist, two screens built and mounted nowhere, and one badge drawn in
   the escalation token. → [`backlog/IDEA-HOME-the-second-integrator-pass.md`](backlog/IDEA-HOME-the-second-integrator-pass.md)
3. **A field left blank answers the household in English** — and the translated Norwegian written for
   exactly those cases is unreachable. → [`backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md`](backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md)
4. **`Kitchen/Usually/ForOccasion` loses its enum parameter** in the generated proxy, so the module's
   headline feature cannot be called from the browser. A backend generator defect, and worth more
   than any further frontend work in Kitchen.
5. **Draw the avatars.** The picker says *"Tap your own face"* above three initials, and D4 makes
   tapping a face the sign-in mechanism.
6. **Run D16 in a container.** The two `.env` values have never been shown to arrive through compose
   interpolation. Gate-verified is not live-verified.
7. Then: the dependency upgrade (Chronicle is now **three** minors back, 16.17 → 16.20), the ICS
   endpoints, and flipping the CI frontend job off `continue-on-error`.

**On running agents.** The five-way parallel split worked and is repeatable: one integrator commit
touching every shared file exactly once, then agents owning `Source/Varde/<Module>/**` plus their two
locale files and *nothing else*, reporting what they had to work around instead of reaching for it.
Pre-load every brief with §7 above. ⚠️ **Several worktrees this session were created from a
pre-rename commit 48 behind `main`** — tell every agent to check `git log --oneline -1` first.

---

## 9. Environment state at wrap-up

- **Docker is down**, the isolated stack's volume removed. Nothing of Varde's is running.
- ⚠️ **A different repository's stack is running and must be left alone** — compose project `ada`,
  from `hive/Ada`, holding 27017, 11111, 30000, 35000, 18888, 4317, and an app on **:5000**. Varde's
  own `docker-compose.yml` cannot bind alongside it. This session used a port-shifted stack under its
  own project name; that override file was scratch and is gone, but the approach is the one to repeat.
- **No worktrees, no agents running. The tree is clean.**
- `.claude/worktrees/` is now gitignored — it was untracked, so a broad `git add` would have committed
  three copies of the source tree.
