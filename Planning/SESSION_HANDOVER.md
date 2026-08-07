# Session handover

Last updated: **2026-08-07**, end of the second working session. The project is now called **Varde**
in the code as well as on paper, the money-affecting defect that dominated the last handover is
closed, and the repository has a gate that runs the application rather than the test suite.

> Read `Planning/README.md` for how this folder works, then `BACKLOG.md`, then §9 below.

---

## 1. The product

**Varde** — a cairn, the stack of stones marking a mountain route; every walker who passes adds one.
A self-hosted family life operating system, LAN only, one household. Chores, rewards, routines,
meals, lists, calendar. Gamified carefully: experience, levels, and an **unlock ladder** where
levelling reveals better-paid work rather than discounting work you have outgrown. For the parents
as much as the children. The app **never moves money** — a completed paid job becomes a debt in a
parent payout queue, settled in person.

**The rename has been executed.** `Source/Varde/`, `Varde.slnx`, `Varde.*` namespaces, the assembly,
the auth cookie, the claim type, the Chronicle event store, the Mongo database, the container image
and the browser tab all say Varde.

---

## 2. Where it actually is — re-measured, not inherited

| | |
|---|---|
| Backend specs | **986, all passing** (last handover said 980) |
| Frontend specs | **141, all passing** |
| Build | **0 warnings, 0 errors, Debug *and* Release** |
| Lint | `yarn lint` and `yarn lint:ci` **exit 0** — they did not at the start of this session |
| Live | Boots, seeds, serves real projections, and **passes a 12-check live smoke script** |

⚠️ **Still not done live: no browser has ever rendered a page.** That is the single biggest remaining
unknown and it needs a human at `http://localhost:5000`. Browser tooling was declined this session.

Everything HTTP *can* reach was checked, so the gap is narrower than it was:

- The app serves the built frontend at `/` — `index.html` plus its `/assets/*.js` (864 KB) and
  `/assets/*.css` (56 KB), all 200.
- **All 16 API routes the bundle actually calls resolve** — extracted from the built bundle and
  probed with a signed-in cookie. Zero 404s, zero 500s. The one `403` is correct: Emily is a Child
  hitting the parent-only payout queue. The `202`s are the observable queries awaiting a websocket.
- **The sign-in websocket works.** `ws://…/api/household/members/listing/all-members` delivers an
  empty frame and then the three members, so the avatar picker will populate. This mattered because
  `AllMembers` is an **observable** query and the *only* anonymous way to list members — over plain
  HTTP it answers `isReady: false` with null data, so if that transport were broken nobody could sign
  in at all.

What remains genuinely unverified is whether React mounts and renders, and whether the flow works by
touch.

---

## 3. The duplicate-completion defect is closed — and the record was wrong three ways

🟢 **Not reproducible on current code.** Verified live with a signed-in member: three posts of the
same chore, the second and third refused, the balance moved by the reward exactly once.

Full record, corrected in place:
[`backlog/DUPLICATE-COMPLETION-LIVE.md`](backlog/DUPLICATE-COMPLETION-LIVE.md).

Three claims the last session left behind were **wrong**, and each sent a reader somewhere useless:

1. **"The store no longer exists."** It did. `docker compose down` removes the container, not the
   volume — the whole household was still there, same member ids, and was read before being dropped.
2. **"On an Oppdrag that pays out three times."** The chore completed four times was a **Plikt paying
   0 kr**. **No money was ever double-counted.** The hypothetical had been written down as an
   observation.
3. **"A spec cannot guard this."** Four specs go red when the validator reads an emptied log. What no
   spec covers is the *command-side resolution path*, not the rule.

**The `Release` hypothesis is refuted.** The reproduction ran with a cookie, so `GetSubject()` was
non-null and `Release` did run — and the injected log still arrived populated.

**What the duplicates actually cost:** Emily's experience went 510 → 550 and she gained a level. D3
makes that unrecoverable. The harm was to progression, not to money.

**The real cause** was reading a store written by a build whose event shape had since changed, which
now has its own record —
[`backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md)
— and its own paragraph in `.ai/rules/slice.md`. It bears directly on the open flags item: finishing
that fix for Kitchen and Routines invalidates every stored `DishRegistered` and `RoutineDefined` the
same way. Free now, a migration once a household has real history.

---

## 4. `scripts/smoke.sh` — the first gate that runs the application

12 checks over HTTP against a running stack with a signed-in member: the first completion accepted,
the immediate repeat refused, the repeat after the projection settles refused, the refusal arriving
in Norwegian, the balance moving exactly once, and both directions of the payout rule.

**It was proven able to fail before it was trusted.** With the completion rule reading a log emptied
by hand, the two repeat checks go red reporting
`isSuccess=true isAuthorized=true isValid=true hasExceptions=false` — the same signature the original
live report captured — while the payout checks stay green. Reverted by editing the line back.

The payout half checks both directions deliberately: refusing more than is owed proves nothing on its
own, because a defaulted standing would make `Owed()` zero and refuse *every* payout while looking
correct. Only the accepted payout separates those.

---

## 5. Decisions

D1–D12 are settled as before. **Three more were ruled on this session and are NOT YET WRITTEN UP** —
writing them is the first task in §9:

| # | Ruling |
|---|---|
| **D13** | Household-shared surfaces get a second shell at `/house/*`, not folded into `/parent/*` — that would frame shared life as parent administration, against D7 |
| **D14** | A savings-goal bar measures **total ever earned** and never goes backwards. `Showcase.cs:182` currently computes `spendable / price`, so a child's LEGO bar **shrinks when a parent hands her cash** — a visible decrease, against D3. `StillNeeded` keeps answering affordability |
| **D15** | Notifications are **pull only, never push**. Kills the Web Push / VAPID / service-worker / subscription-store work entirely, and closes the quiet-hours drop defect **by construction** |

---

## 6. Traps this session paid for — all now in `.ai/rules/` or a backlog record

- **BSD `sed` silently ignores `\b`.** No error, the rule just never matches. Four of the rename
  script's nine rewrites were no-ops, leaving `Varde.slnx` pointing at a path the rename appeared to
  have handled. Same family as the `mapfile` trap: **BSD userland is the recurring one here.**
- **`^using Home\.` is the leakiest rule that looks like the safest.** The form specs actually use is
  the import alias — `using DefineChore = Home.Chores.Define.Define;` — where the token sits mid-line.
  Those compile only under `#if DEBUG`, so it left Release with 16 errors and Debug with 143 and read
  as two unrelated bugs.
- **`[ -f ]` follows a symlink**, so it answers "regular file" for all twelve of the `.ai/` fan-out
  links. Test `-L` first, or `sed` aborts the run half-finished.
- **`git reset --hard` leaves a directory holding ignored build output.** The retry then `git mv`s the
  source *inside* it.
- **A dev store does not survive a change to an event's shape.** Reseed, do not debug. The symptom is
  an opaque `Status(StatusCode="Unknown")` that reads exactly like a projection bug.
- **The app process is named for the assembly** (`Varde`, not `dotnet Home.dll`), and running the
  binary directly needs `ASPNETCORE_CONTENTROOT`.
- **A seeder race**: `AddItem` was sent before the `HouseholdList` projection caught up, aborting the
  whole seed on a busy machine and passing on an idle one.

---

## 7. What the research fleet produced

**Four reports** in [`agent-reports/`](agent-reports/) — `research-feature-opportunities.md`,
`research-frontend-briefs.md` (1864 lines, every hook name read off the generated proxy),
`research-spec-false-greens.md`, `research-deployment-readiness.md`.

**50 new backlog records** under `backlog/`, prefixed `IDEA-CHORES-` (13), `IDEA-HOME-` (11),
`IDEA-PEOPLE-` (14), `IDEA-PLATFORM-` (12).

⚠️ **None of this is curated yet**, and the curation agent was stopped before it started. They are
uncatalogued in `BACKLOG.md`, undeduplicated, and several are **defects rather than ideas**. Also,
because an ideation agent was still writing when the rename was committed, all 50 records and the 4
reports were swept into commit `23bdeb5` rather than getting their own. Nothing is lost; the
provenance is just wrong.

**Everything in those 50 records and 4 reports is code reading. Nothing was executed, nothing
reproduced, no mutation testing, no browser.** Treat every defect claim as a suspicion with a named
mutation attached, not as a finding.

### The ones that matter most

- 🔴 **`IDEA-PLATFORM-first-boot-has-no-way-in`** — `Members/Add` is Administrator-only and a fresh
  store has no members, so **a production Varde cannot be bootstrapped at all.** Every route in
  either disables authorization or writes a fake family into the real ledger. Nothing downstream of
  "deploy this" works until this has an answer, and it needs a design decision rather than a patch.
- 🟠 **An open chore is done once and paid twice.** `Board.cs` puts every `AssignedTo == NotSet` chore
  on everyone's board, and `CompleteValidator` sees only the caller's log — so it structurally cannot
  know Pappa already did it. Five of the nine seeded chores are unassigned, including the 10 kr daily
  Oppdrag. **`smoke.sh` would not catch this.**
- 🟠 **Rewards is the money module and it is almost entirely unspecced** — `Claim` (6 rules), `Offer`
  (5 rules + constraint) and `Queue`'s arithmetic have zero specs, and `MemberStanding` never sees a
  `RewardClaimed` in any spec.
- 🟠 **All 60 rejection specs use blanket `ShouldHaveValidationErrors()`**, which also passes when a
  different rule fires and when the validator *throws* — the ARC0013 trap `slice.md` spends fourteen
  lines on. The precise assertions ship with the harness and nothing uses them. Mechanical to fix and
  the highest-leverage item on the list.
- 🟠 **`Household:TimeZone` appears nowhere in `deploy/`**, so the silent UTC fallback puts the app a
  **day** behind for the last two hours of every evening.
- The corpus itself was caught out three times: `slice.md` says there are no reducers in `Source/`
  (there are five), `MemberRole.Administrator`'s doc claims a constraint enforces one administrator
  (the only constraint is on display names), and `Levelling.cs`'s remarks predict a curve that
  assumed the decay D1 deleted.

---

## 8. Environment state at wrap-up

- **Docker is down**, volumes removed (`docker compose down -v`). Nothing on :5000.
- **No worktrees, no agents running.** Three agent worktrees were created and removed; all three were
  still in their reading phase and had produced nothing.
- **The tree is clean and committed.** Everything green as of `1503553`.
- ⚠️ Two `Update generated Cratis proxies` commits landed mid-session from the repo's own `Stop`
  hook, one of them straddling the rename. Harmless, but that is why the history around `23bdeb5`
  looks odd.

---

## 9. Kickoff for the next session

Read this file → [`BACKLOG.md`](BACKLOG.md) → [`WAVE-2-BRIEFS.md`](WAVE-2-BRIEFS.md) →
[`../.ai/rules/general.md`](../.ai/rules/general.md).

**[`WAVE-2-BRIEFS.md`](WAVE-2-BRIEFS.md) is where items 3, 4 and 5 below are already scoped in
detail** — four tasks were briefed on 2026-08-07 and stopped before any code was written. The
scoping is the expensive part and it survived; start from it rather than re-deriving it.

1. **Write D13, D14 and D15 up as ADRs** and curate the 50 records — dedupe (the agents flagged
   quiet-day and read-aloud overlaps themselves), split defects from ideas, and put rows in
   `BACKLOG.md`. Until this happens the backlog is 50 files nobody can navigate.
2. **Rule on first-boot bootstrapping.** It blocks every deployment path and it is a design decision.
3. **Fix the two money/D3 defects** — the open chore paid twice, and the savings bar that runs
   backwards (D14). Both were briefed and neither was started. **Prove each with a spec that goes red
   before the fix**, and extend `smoke.sh` to cover the two-member case.
4. **Spec the Rewards module**, and convert the 60 blanket rejection assertions to the precise form.
5. **Build the five frontends.** `research-frontend-briefs.md` §9.1 prescribes a pre-flight commit by
   one integrator touching every shared file once, after which five agents' diffs do not overlap at
   all. That pre-flight was started and abandoned; redo it from scratch.
6. **Get a browser onto the app.** Nobody has ever seen it render.
7. Then: dependency upgrade (Cratis half first, analyzer majors as their own pass), the flags enums
   for Kitchen and Routines, mapping the ICS endpoints, seed data for the D4 avatar-tap path, and
   flipping the CI frontend job off `continue-on-error`.

**On running agents:** pre-load every brief with the traps in §6 and the invariants in
`.ai/rules/slice.md`. Give each a disjoint file list. **Use `isolation: "worktree"` for anything that
builds** — concurrent `dotnet build` in one tree corrupts shared `obj/`+`bin/`, and worktrees remove
the constraint entirely. Read-only research agents can share the main tree safely.
