# Decisions — one file per decision, its whole life in one place

## The contract

- **One decision, one file: `Decisions/<STATUS>-D<n>-<kebab-title>.md`.** The `<STATUS>` prefix is
  **`DECIDED-`** (in force) or **`OPEN-`** (awaiting a ruling), so `ls` separates settled from
  pending at a glance while `grep D7` still resolves.
- **The id is the stable handle and is never renumbered.** When a decision is made the file is
  renamed `OPEN-` → `DECIDED-`; **the id and slug stay**, so the handle survives the flip.
- **The file is the record; this README carries the index row.** Same rule as the rest of Planning.
- **A decided decision is a hard constraint — do not re-litigate it.** A superseded one is never
  deleted; its Status points forward to the id that replaced it, so an agent landing on the old id
  is redirected rather than misled.
- **Open decisions live here too.** An OPEN decision is a blocker an agent can see and route around.
  If it carries a recommended default, **that default is what ships unless someone rules otherwise**
  — which is what stops an open question from blocking the build.

## The template

```markdown
# D<n> — <one-line decision title>

> **Status:** OPEN | DECIDED <date> | SUPERSEDED by D<n> | DEFERRED
> **Owner:** Owner | Engineering   ·   **Enforced by:** <spec path> | not verified — <the mutation that would settle it> | n/a
> **Raised by:** <code, finding or research ref>

## Decision needed
## Why it's needed
## Decision
## Reason
## Scope          — what is in, what is out, and which slices it touches
```

**Enforced by** is the field that earns its place: it forces the question *"what test would go red if
someone violated this?"* — and writing **"not verified — <the mutation that would settle it>"** when
the answer is nothing is the cheapest quality mechanism available.

## Index

| ID | Status | Decision | Enforced |
|---|---|---|---|
| D1 | DECIDED 2026-08-06 | [Unlock ladder replaces diminishing returns](DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) | `Progression/for_UnlockLadder/` |
| D2 | DECIDED 2026-08-06 | [Plikt vs Oppdrag — only an Oppdrag carries money](DECIDED-D2-plikt-vs-oppdrag.md) | `Chores/Define/when_defining_a_chore/` |
| D3 | DECIDED 2026-08-06 | [No punishments, scores, deductions or leaderboards](DECIDED-D3-no-punishments-scores-or-leaderboards.md) | not verified — see the file |
| D4 | DECIDED 2026-08-06 | [Children sign in by avatar tap; parents use a PIN](DECIDED-D4-children-sign-in-by-avatar-tap.md) | `Identity/when_signing_in/` — implemented by D12 |
| D5 | DECIDED 2026-08-06 | [Localization required from day one (nb-NO + en)](DECIDED-D5-localization-from-day-one.md) | `Resources/when_localizing_messages/` |
| D6 | DECIDED 2026-08-06 | [Always on the latest dependencies, Cratis first](DECIDED-D6-always-on-the-latest-dependencies.md) | `backlog/DEPENDENCY-UPGRADE.md` |
| D7 | DECIDED 2026-08-06 | [The whole household, not a kids' chore app](DECIDED-D7-the-whole-household-not-a-kids-chore-app.md) | n/a — scope ruling |
| D8 | DECIDED 2026-08-06 | [The app never moves money](DECIDED-D8-the-app-never-moves-money.md) | `Rewards/PayOut/` |
| D9 | DECIDED 2026-08-06 | [The product is called Varde](DECIDED-D9-the-product-is-called-varde.md) | executed 2026-08-10, code and repository |
| D10 | DECIDED 2026-08-06 | [«Ikke i dag» is free, and records nothing countable](DECIDED-D10-a-decline-is-free.md) | `Chores/Decline/` |
| D11 | DECIDED 2026-08-06 | [The streak defaults off; the game is opt-out per member](DECIDED-D11-the-streak-defaults-off.md) | `Household/Members/Preferences/for_MemberPreferences/` |
| D12 | DECIDED 2026-08-06 | [A member may have no credential at all; PIN-less sign-in never counts](DECIDED-D12-a-member-may-have-no-credential-at-all.md) | `Identity/when_signing_in/` |
| D13 | DECIDED 2026-08-07 | [Household-shared surfaces get a second shell at `/house/*`](DECIDED-D13-a-second-shell-for-the-shared-household.md) | `for_appShellState/` — one half only; see the file |
| D14 | DECIDED 2026-08-07 | [A savings-goal bar measures total ever earned and never goes backwards](DECIDED-D14-a-savings-bar-measures-total-ever-earned.md) | not verified — see the file |
| D15 | DECIDED 2026-08-07 | [Notifications are pull only, and never push](DECIDED-D15-notifications-are-pull-only.md) | not verified — see the file |
| D16 | DECIDED 2026-08-10 | [The first administrator is created from configuration at boot](DECIDED-D16-the-first-administrator-comes-from-configuration.md) | not verified — see the file |
| D17 | — | ⚠️ **never existed.** Not a gap to fill and not a lost file: no `D17` was ever written. It is listed here so the next reader stops looking, because `CONTINUOUS-SESSION-PROMPT.md` asserted *"D1–D17 are DECIDED"* and that phantom was quoted into every agent brief of 2026-08-11 | n/a |
| D18 | DECIDED 2026-08-11 | [An adult may open a child's board to help, and may never open it to check](DECIDED-D18-helping-is-not-monitoring.md) | `Chores/Decline` and `Chores/Complete` on-behalf and sibling specs, all four proved failable |
| D19 | DECIDED 2026-08-11 | [The app never makes a sound; the board can be read aloud when somebody asks](DECIDED-D19-the-app-is-silent-the-board-is-not.md) | the absence itself — no audio primitive in `Source/`, pattern proved against a known positive |
