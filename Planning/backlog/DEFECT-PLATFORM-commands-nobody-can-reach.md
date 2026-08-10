# Commands that exist, work, are specced — and have no way in

🟠 **The shape of failure this project keeps producing.** Not a broken rule; a rule that works
perfectly and that nobody can trigger.

Enumerated 2026-08-10 by auditing all 34 hand-driven command instances across 18 `.tsx` files against
their generated `propertyDescriptors`. **Six commands have a generated proxy and no React caller.**
Two of those are deliberate and say so. The rest are not.

## The list, and what each absence costs

| Command | Reachable? | What it means |
|---|---|---|
| `Chores/Decline` | ❌ **gap** | [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) — «Ikke i dag». Being fixed now |
| `Household/Members/Preferences/Set` | ❌ **gap, and the worst one** | [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) — see below |
| `Household/Members/SetPin` | ❌ gap | *"Gives a member a sign-in code, or takes theirs away."* A PIN can be chosen when a member is created and never changed or removed after. A child who outgrows tapping her picture, or a parent who wants their code changed, has no way to do it |
| `Calendar/Events/Reschedule` | ❌ unfinished | The Calendar agent said so plainly: the detail screen offers cancel only |
| `Calendar/Events/Recur` | ❌ unfinished | Same |
| `Rewards/Claim` | ✅ **deliberate** | `ShowcasePage.tsx:34`: *"Read-only by design. Claiming a reward is a conversation with a parent that happens in the kitchen."* Consistent with [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md). **Not a defect** |

## Why the preferences one is the worst

[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) does not merely set two defaults. Its
ruling is that **the game itself is declinable per member** — `ShowStreak` off by default, and
`ShowLevels` a switch where *off means everything unlocks*, so a member who opts out is not punished
for it by a shrunken board.

The reasoning is the load-bearing part, and it is quoted here because the code currently contradicts
it:

> If the points cannot be declined they are not a record, they are **the price of being in the
> family's system**.

`grep` for `ShowLevels` or `ShowStreak` across every `.tsx` returns **nothing**. The read model
honours both, `UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)` honours both, `Board`,
`Profile` and `Showcase` all pass the member's preference — and **no screen can change it.** The
defaults apply and cannot be declined, which is precisely the state D11 exists to rule out.

⚠️ It is worse than an unreachable feature, because it looks finished from every angle an agent
normally checks: the slice is built, the specs pass, the read model is wired through three modules,
and the decision is marked DECIDED.

## Why no gate sees any of this

- The **specs** prove the command works — they drive it directly.
- The **build** proves it compiles, and an uncalled generated proxy compiles perfectly.
- **`scripts/smoke.sh`** proves the route answers over HTTP, which it does, because the route exists.
- **`scripts/browser-check.mjs`** proves React mounts, which it does.

None of them asserts that a person holding a tablet can get to it. The rule now in
[`../../.ai/rules/general.md`](../../.ai/rules/general.md) is the response: when a decision lands,
name the screen, the control, and the role of the human who taps it.

**Done when:** every command in the table above is either reachable from a screen, or carries a
comment at its call-site-that-isn't saying why it deliberately has none — the way `Rewards/Claim`
already does.

**Verify by:** re-running the audit. For each `[Command]`, grep the `.tsx` tree for its proxy import;
every miss must resolve to a documented refusal. ⚠️ Do this by import path and not by class name —
`Notifications/Preferences/Set` and `Household/Members/Preferences/Set` are different slices with the
same type name, and a name-based grep says the second one is reachable when it is not. That mistake
was made and caught while writing this record.

**Size by:** one control each for `Preferences/Set` and `SetPin`, both on existing parent screens.
The two Calendar commands are a screen's worth of work and belong with that module.

## What is not verified

Nobody has confirmed in a browser that the reachable commands really are reachable — the audit is a
static one, over imports. It establishes absence well and presence only weakly.
