# Session handover

Last updated: **2026-08-06**, end of the first working session. The repo went from a half-broken
Cratis template that did not compile to a running event-sourced application with twelve modules,
1,121 specs, and a frontend that builds — **and it has been run.**

> Read `Planning/README.md` for how this folder works, then `BACKLOG.md`, then §9 below.

---

## 1. The product

**Varde** — a cairn, the stack of stones marking a mountain route; every walker who passes adds one.
A self-hosted family life operating system, LAN only, one household. Chores, rewards, routines,
meals, lists, calendar. Gamified carefully: experience, levels, and an **unlock ladder** where
levelling reveals better-paid work rather than discounting work you have outgrown. For the parents
as much as the children. The app **never moves money** — a completed paid job becomes a debt in a
parent payout queue, settled in person.

The name is chosen (`Planning/design/NAMING.md`). **The rename has NOT been executed** — everything
in code still says `Home`/`HomeApp`. `scripts/rename-to-varde.sh` is written and waiting for a quiet
tree.

---

## 2. Where it actually is

| | |
|---|---|
| Backend specs | **980, all passing** |
| Frontend specs | **141, all passing**; `tsc` clean; production build succeeds |
| Build | 0 warnings, 0 errors, Debug **and** Release |
| Modules | Household, Identity, Chores, Rewards, Progression, Kitchen, Planning, Calendar, Routines, Notifications, Development, Health |
| Localization | nb-NO + en, resx-backed backend, type-checked frontend parity gate |
| Infrastructure | `docker compose up -d` works; Chronicle + Aspire dashboard run |
| **Live** | **The app boots, seeds a household, signs a member in, and serves real projections** |

### What "live" means, precisely

`docker compose up -d`, then `dotnet run` from `Source/Home`, on 2026-08-06:

- The dev seeder built a household through the **real command pipeline** — 3 members, 9 chores,
  5 rewards, 42 completions
- `/health/live` → 204, `/health/ready` → 204 (Chronicle *and* Mongo reachable)
- Sign-in mints a cookie; `/api/identity/me` returns the member
- Emily's board and profile return real data: **level 6, 510 xp, 86% through the level, 105 kr
  earned, 25 paid, 55 owed** — every number the seeder predicted, computed by real projections
- A refused sign-in came back in Norwegian, so localization works end to end
- Read models materialize into MongoDB `Home` correctly — 15 collections, all populated

⚠️ **Not yet done live:** no browser has loaded a page (the frontend builds but has never been
served against the running API), and no command has been driven through the UI.

---

## 3. The one open defect, and it is the important one

🔴 **The same chore can be completed repeatedly in one day. Confirmed live.**
Full record: [`backlog/DUPLICATE-COMPLETION-LIVE.md`](backlog/DUPLICATE-COMPLETION-LIVE.md).

Posting `POST /api/chores/complete` three times with the same chore — twice back to back, once after
a five-second pause — **all three succeeded.** On an Oppdrag that pays out three times.

Full investigation: [`agent-reports/af8fdb93d5885ecc8.md`](agent-reports/af8fdb93d5885ecc8.md).
⚠️ **The store it was observed against is gone** — the stack was torn down during wrap-up, so that
report and the backlog record are the only surviving evidence. A reseed changes Emily's id.

Already ruled out, so nobody re-treads it:
- Not the `[ChildrenFrom]`+`[AddFrom]` defect — the real Mongo holds a 42-element completions array,
  so the children projection genuinely works in the kernel. That earlier fix was still right
- Not projection lag — the array had demonstrably grown before the third attempt
- Not `HasCompleted` itself — it is specced directly and correct

**Diagnosed, not fixed.** The DCB-injected `MemberCompletionLog` in `CompleteValidator` arrives with
an **empty `Completions`** — non-null, just empty. The date comparison is ruled out by a differential
observation: `Board` calls the identical predicate with the identical clock against the identical
stored date and correctly reports `isDone: true`, in the same second the validator lets the
completion through.

Leading hypothesis, unverified: `ResolveReadModel` calls Chronicle's compliance `Release<T>()` on the
command path only, and returns the released instance in place of the materialized one — and a
command-side instance is deserialized with `System.Text.Json` rather than through the MongoDB driver.
**It fits everything, including why the specs pass: they run without an authenticated subject, so
`GetSubject()` is null and `Release` never runs.**

⚠️ It is specifically the **child collection**. `MemberStanding` — all scalars — demonstrably works
live. `PayOut`, `Claim` and `SetPin` all inject scalar-only read models and are probably fine, but
that is static reading and wants re-checking live.

`ClaimValidator` already uses the fix pattern (read through `IReadModels` rather than by injection),
so the template is in the codebase and working.

⚠️ **A spec cannot guard this.** If `Release` is the mechanism, the trigger is an authenticated
subject that the spec harness never sets. It needs a **live smoke check** — complete a chore twice
against a running stack, assert the second is refused. That is the first thing this project needs
that the existing gates cannot express.

### Why this matters beyond the bug

**Every spec passes while the app is broken.** The `Complete` specs hand-seed their read models, so
they measure the rule against data the spec placed there — they structurally cannot see whether the
injection that supplies it in production works.

This behaviour was reported as fixed twice. It was not. One *cause* was fixed; the behaviour stayed
wrong, and only running the app revealed it. [`backlog/NEVER-RUN-LIVE.md`](backlog/NEVER-RUN-LIVE.md)
argued that a gate-green change is a hypothesis with good evidence — that turned out to be exactly
right, and it is the most useful lesson of the session.

---

## 4. Decisions that are settled — do not re-litigate

Recorded as ADRs in [`Decisions/`](Decisions/), each with its evidence.

| # | Ruling |
|---|---|
| D1 | Unlock ladder replaces diminishing returns — levels gate availability, never discount price |
| D2 | Plikt vs Oppdrag — only an Oppdrag carries money, enforced at definition **and** at payment |
| D3 | No punishments, quality scores, deductions or leaderboards. Nothing can decrease |
| D4 | Children sign in by avatar tap; parents use a PIN |
| D5 | Localization from day one, nb-NO + en |
| D6 | Always on the latest dependencies, Cratis first |
| D7 | The whole household, not a kids' chore app |
| D8 | The app never moves money |
| D9 | The product is called Varde |
| D10 | A decline («ikke i dag») is free |
| D11 | The streak defaults off |
| D12 | A member may have no credential at all |

Two claims were **deleted** from the product story after tracing them to primary sources: the
"chores at 3–4 predict adult success" study is a 2002 extension newsletter, N=84, no statistics —
and **there is no Harvard Grant Study on chores at all.**

---

## 5. Traps this session paid for — do not rediscover these

- **A bare `[Flags]` enum never reaches an event.** `Enum.IsDefined` is the wrong question about a
  flags enum. Writes fine, throws on read, takes the projection with it. Carry the mask as an int
  concept. Bit `Weekdays`, `MainIngredient`, `Occasion`. Full record in `.ai/rules/slice.md`
- **Two "helpful" fixes that break the entire host, both measured:** a `[ModuleInitializer]`
  installing a JSON converter (**290 specs**, `KeyNotFoundException: 'Chronicle.ReadModels'`), and
  adding `[Roles]` to a deliberately bare static query method (**280 specs**). Both look like
  obvious omissions
- **A spec that hand-seeds its read models cannot tell you the projection works.** Bitten twice
- **A static query method on a read model is an HTTP endpoint** regardless of accessibility — Arc
  routes by return shape
- **Two query methods with the same name in one namespace** collide in the generated proxy as a
  duplicate identifier. The backend builds happily; only the frontend fails
- **`RuleFor(c => c.SomeConcept.Value)`** throws *out of* the validator on a null concept (ARC0013)
- **`GetInstanceById<T>()` takes a `ReadModelKey`** — pass `id.Value.ToString()`
- **macOS ships bash 3.2** — no `mapfile`, no `readarray`. This was documented and then walked into
- **`rtk` mangles build output** — use `rtk proxy <cmd>` for real warning counts
- **Concurrent `dotnet build` collides** — always `-m:1 /nr:false`, retry on MSB3030/MSB4018
- **`yarn.lock` was gitignored**, the root `yarn` scripts required two uninstalled packages, and
  `eslint.config.mjs` used a plugin it never imported. All three fixed

---

## 6. What has NOT been done

1. **The rename to Varde.** `scripts/rename-to-varde.sh` is ready. ⚠️ Run it on a **quiet tree with
   no agents**, and **before the first real deploy** — the Chronicle event store name and the Mongo
   database name are persisted data, and renaming them later orphans every stream. Nothing
   production has ever written, so right now it is free
2. **Dependency upgrade** — [`backlog/DEPENDENCY-UPGRADE.md`](backlog/DEPENDENCY-UPGRADE.md).
   Cratis 21.0.0→21.0.1, Chronicle 16.17.0→**16.19.1**, plus four analyzer *majors* that will surface
   new warnings against a zero-warning gate. Do Cratis first; the analyzers are their own pass
3. **The frontend has never been served against the running API.** It builds; nobody has looked at it
4. **`SetPin` has no UI** — the command exists and is specced, but changing a PIN is API-only
5. **Kitchen, Planning, Calendar, Routines and Notifications have no frontend** — backend only
6. **Web Push** is a stub. Needs VAPID keys, a subscription store, a service worker, and a NuGet
   package that was deliberately not chosen
7. **ICS endpoints are written but not mapped** — one line in `Program.cs`
8. **Seed data predates D4** — every seeded member has PIN 1234, so the avatar-tap path is not
   exercised by the seed. Give Emily no PIN
9. **CI has never run.** Both workflows are written; `.github/workflows/build.yml` has the frontend
   job `continue-on-error` — flip it now that the frontend compiles

---

## 7. Research preserved

`Planning/agent-reports/` — **58 reports**, indexed in its README. Read the index before
re-researching anything. The most valuable: Reference's agentic system and Cratis slice reference, the
deployment study, the product research that produced the unlock ladder and the Norwegian ukelønn
numbers, and the 1,910-line neurodivergence design doc.

The reports that studied the private codebase this project's conventions came from carry no trace
of it: it appears only as **Reference**, and its hosts, people, vendors and business domain have
been removed, with the examples re-expressed in this project's own domain. Six reports whose entire
subject was that codebase were dropped rather than anonymised, because nothing useful survived the
anonymising.

Design briefs in `Planning/design/`: `UX.md`, `NEURODIVERGENCE.md`, `KITCHEN.md`, `HOUSEHOLD.md`,
`CALENDAR.md`, `ROUTINES.md`, `NOTIFICATIONS.md`, `NAMING.md`.

---

## 8. Environment state at wrap-up

- **Docker**: `homeapp-chronicle-1` and `homeapp-aspire-dashboard-1` may still be running.
  `docker compose down` stops them; the `chronicle-data` volume holds the seeded household
- **A worktree at `/tmp/varde-live`** was used for the live run so it would not collide with agents
  building in the main tree. Remove with `git worktree remove /tmp/varde-live --force`
- **A dev server may still be running on :5000** from that worktree
- The main tree is clean and committed

---

## 9. Kickoff for the next session

Read: this file → `BACKLOG.md` → `backlog/DUPLICATE-COMPLETION-LIVE.md` → `.ai/rules/general.md`.

Then, in order:

1. **Re-run the three gates and record real numbers.** Do not trust §2 — agents were writing while it
   was authored, and a test number from this tree is a snapshot
2. **Finish the duplicate-completion fix.** It is diagnosed — read the backlog record, then run the
   one cheap experiment it names: log `Completions.Count()` and `Id` inside `CompleteValidator` and
   compare against a `GetInstanceById` call in `Provide` on the same request. Matching ids with
   differing counts confirms it. **Re-check `PayOut` live too** — probably fine, but it is the rule
   guarding a payout
3. **Serve the frontend against the running API** and walk one path in a browser: pick Emily, see the
   board, complete a chore, watch the XP move, find it in the parent payout queue. That is the first
   thing nobody has ever seen
4. **Rename to Varde** — quiet tree, one commit, then a Release build to regenerate every proxy
5. **Dependency upgrade** — Cratis half first
6. Then: frontend for the other five modules, ICS wiring, seed data for the avatar-tap path, and
   flipping the CI frontend job to blocking
