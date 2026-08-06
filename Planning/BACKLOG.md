# Backlog — the index

Row-plus-pointer. A heavy item lives as one file under `backlog/` carrying its full record; this doc
keeps **severity · one-line statement · what it is blocked on · the link.** See
[`README.md`](README.md) rule 1 — an index that starts explaining has become the record again.

`ls backlog/` is the roster. No count is kept here; a count goes stale.

## Do now — blocked on nothing

- 🔴 **The same chore can be completed repeatedly in one day.** Confirmed against a running stack —
  three posts, all accepted. On an Oppdrag that pays out three times. An agent was mid-investigation
  when the session ended.
  **Record → [`backlog/DUPLICATE-COMPLETION-LIVE.md`](backlog/DUPLICATE-COMPLETION-LIVE.md).**

- 🟡 **Nothing has ever run.** No stack booted, no browser, no command against a real Chronicle.
  ✅ **Partly resolved 2026-08-06** — the backend now boots, seeds and serves real projections; the
  frontend has still never been served against it. The record is kept because its argument was
  vindicated: the first live run immediately found a money-affecting defect every spec passed over.
  **Record → [`backlog/NEVER-RUN-LIVE.md`](backlog/NEVER-RUN-LIVE.md).**

- 🔴 **The rename to Varde has not been executed** — the solution, namespaces, assembly, event store
  name and cookie all still say `Home`/`HomeApp`. ⚠️ Cheapest now, because the event store name is
  persisted data and nothing has written to it yet.
  **Record → [`backlog/RENAME-TO-VARDE.md`](backlog/RENAME-TO-VARDE.md).**

- 🟠 **Kitchen and Routines still carry a `[Flags]` enum on an event**, so an undeclared combination —
  "surf and turf", "jul og bursdag" — writes fine and throws on read, taking the projection with it.
  Chores is fixed; the same shape is owed for the other two.
  **Record → [`backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md`](backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md).**

- 🟠 **Dependencies are behind, Cratis included** — Chronicle is two minors back, and four analyzer
  packages have majors waiting that will surface new warnings against a zero-warning gate.
  **Record → [`backlog/DEPENDENCY-UPGRADE.md`](backlog/DEPENDENCY-UPGRADE.md).**

- 🟡 **The `[ChildrenFrom]` + `[AddFrom]` conflict is unverified against a real kernel.** Reproduced
  in the spec harness and traced to `Cratis.Chronicle.Testing`; the kernel re-resolves per child and
  by code reading does not share it — but that reading has never been executed.
  **Record → [`backlog/CHILDRENFROM-KERNEL-UNVERIFIED.md`](backlog/CHILDRENFROM-KERNEL-UNVERIFIED.md).**

## Done — kept because the reasoning stays checkable (README rule 5)

- ✅ **Child sign-in required a PIN**, so [D4](Decisions/README.md) had landed on the frontend only.
  Shipped as [D12](Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md).
  **Record → [`backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md).**

- 🟡 **eslint lints the generated proxies and they do not pass** — 43 errors, all in machine-written
  files that regenerate every build. Needs a generated-file exclusion, not rule changes.
  **Record → [`backlog/ESLINT-LINTS-GENERATED-PROXIES.md`](backlog/ESLINT-LINTS-GENERATED-PROXIES.md).**

- 🟡 **Two modules still carry a bare `[Flags]` enum on an event** — Routines and Kitchen.
  **Record → [`backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md`](backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md).**

## Blocked on a ruling

- 🟡 **Unconditional ukelønn is not modelled.** [D2](Decisions/DECIDED-D2-plikt-vs-oppdrag.md) splits
  duties from paid jobs, but the fuller expression — a weekly allowance arriving regardless of
  chores, with Oppdrag on top — needs an amount and a cadence. Research suggests ~30 kr/week for
  ages 6–8. Blocked on the owner.

- 🟡 **Seasons are not built.** A ~12-week arc resetting the level but never money or badges. The
  research argues it fixes the deceleration treadmill, the week-4 novelty cliff and the return cost
  in one mechanic. Blocked on whether the owner wants it.

- 🟡 **A weekly payday batch does not exist.** Payouts are settled one member at a time. Batching is
  the specific mechanism that prevents parent burnout, which is the biggest killer of apps in this
  category. Blocked on nothing but unscoped.
