# Commands that exist, work, are specced — and have no way in

🟠 **The shape of failure this project keeps producing.** Not a broken rule; a rule that works
perfectly and that nobody can trigger.

Enumerated 2026-08-10 by auditing all 34 hand-driven command instances across 18 `.tsx` files against
their generated `propertyDescriptors`. **Six commands have a generated proxy and no React caller.**
Two of those are deliberate and say so. The rest are not.

## The list, and what each absence costs

| Command | Reachable? | What it means |
|---|---|---|
| `Chores/Decline` | ✅ **closed** | «Ikke i dag» is on every card. [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) |
| `Household/Members/Preferences/Set` | ✅ **closed** | Three switches on the member's **own** progress screen — see below |
| `Household/Members/SetPin` | ✅ **closed** | A sign-in-code column on the household table, with **removing** a code as its own button — it was unreachable twice over, because `SetPin.Pin` was non-nullable too |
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

## ✅ Three of the four closed, 2026-08-10 — and the fixes found more

**D11's switch lives on the member's own progress screen**, not a parent's. A parent settings screen
would have reproduced the defect one level up: D11 says the exit must be reachable *"without a
conversation about it"*, and one you ask a parent for is not that. `SetValidator` already permits
`session.Is(memberId) || session.IsParent`, so a parent can still change a child's — through the
child's screen, in front of her. Verified in a browser: *"Levels and experience — When this is off,
every chore is open to me."*

**Three switches, not twelve.** Only `ShowLevels`, `ShowStreak` and `ShowLockedWork` are read by
anything; the other nine dimensions have zero readers. A switch for a setting nothing honours is a
promise the app quietly breaks. `Set` replaces the whole record, so the nine are read back and
re-sent untouched.

Two things fell out of the work that were not on this list:

- **`SetPin` was unreachable twice over.** `SetPin.Pin` was non-nullable, so the form gated Save on
  typing a code and **removing** one was impossible — the same D12 defect `Add` had already fixed.
- ⚠️ **The family board rendered a choice as a deficit.** An opted-out member drew as *"Level 1"*
  beside a sibling at level 5, on the one screen `domain.md` designs never to rank anybody. It reads
  *Turned off* now.

## ✅ Closed 2026-08-10 — and my own description of it was too strong

**Twelve query routes across nine files were being emitted into the generated proxies with an empty
roles array. All twelve are gone; one route remains open and is meant to be** —
`Household/Members/Listing`, the avatar picker that by definition runs before anyone has signed in.

⚠️ **The framing in the commit above this one, and in an earlier version of this section, overstated
the exposure. It was settled by mutation and the truth is in two halves:**

- **Nine were `private` helpers, and they answered `404`.** `private` does not keep a method out of
  the *generated proxy* — Arc writes it in, keyed off its return shape — but it **does** keep it out
  of the server's endpoint table. So nothing was reachable. The defect was in the client artifact: a
  proxy advertising an unauthenticated route that does not exist, and a standing invitation for the
  next reader to "fix" the 404 by making the method public.
- **Three were `public` factories, and they answered `401`.** Genuinely registered, genuinely without
  a role check — an empty roles array is the *absence* of a check, not a deny — so any signed-in
  member reached them, and they were saved only by the Production fallback policy. **Outside
  Production there is no fallback policy at all.** All three return pure functions of their
  arguments, so no member data was reachable through them.

The mutation that settled it: `KitchenWeek.Compose` private → 404; flipped to `public` → 401; flipped
back → 404. I had written "a private helper is published as an HTTP query" as though the two halves
were one thing. They are not, and the weaker half is the more common one.

The fix throughout is the separate-class move (`Tally`, `Arrears`, and now `Sifting`, `Ordering`,
`Counting`, `Joining`, `Filling`, `Remembering`, `Receipts`, `Answers`, `Presentation`, `Gathering`,
`Folding`). ⚠️ A local function does **not** work — the compiler lowers it back onto the same type
and the generator finds it again.

⚠️ **`MemberPreferences.Default`'s remarks were wrong and are corrected.** They warned truthfully that
`[Roles]` on a factory breaks the DI container and takes ~280 specs with it, then concluded that
leaving it bare was therefore fine. That conclusion is what misled an earlier agent. The third
option — move the method off the type — was never mentioned.

**Two traps in the reachability gate itself**, both found while writing the cases:
`MapFallbackToFile("/index.html").AllowAnonymous()` serves the SPA shell with a **200** for any
unmatched `/api/...` path, so a status-only assertion reads a *deleted* route as wide open — the
cases assert on the presence of an Arc query envelope instead. And an observable query answers
**202**, not 200, so the "still reachable" guard for the member listing had to accept it.

Evidence: 13 open routes across 10 files before, 1 after; 827 lines gone from the generated proxies;
`scripts/production-reachability.sh` now 25 checks, all passing, **and proven able to fail** —
planting an anonymous public `Compose` and swapping the listing's `[AllowAnonymous]` for `[Roles]`
produced exactly two failures with the right messages.

⚠️ **Not verified:** no spec asserts that a method is off the wire, and none can — that is what the
reachability cases are for. And `NotificationSettingsPage.tsx` still carries a JSDoc comment warning
about an `Unspoken` class that no longer exists; a stale comment, not a compile error.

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
