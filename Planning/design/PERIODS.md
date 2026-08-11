# Household periods

*"We are away."* *"It is påske."* A stretch of days during which the household is living a different
life from the one its board describes.

## Why this exists

`Chores/Board` decides what is due from a weekday mask and nothing else, and `Routines/Anchor` has
`EtterSkolen` — *after school* — as one of its seven cues. Neither has any notion that school might
not be on.

Norway's school year has a nine-week sommerferie, plus høstferie, vinterferie, jul and påske.
**Roughly a quarter of the year is spent with the most-used surface in the app quietly describing a
different life**, and a child who looks at *etter skolen* in July learns something worse than a wrong
label: she learns the board is not really about her.

## The model

| | |
|---|---|
| **Module** | `Household` |
| **Feature** | `Periods` |
| **Slices** | `Household/Periods/Declare` (State Change) · `Household/Periods/Withdraw` (State Change) · `Household/Periods/Register` (Reduction) · `Household/Periods/Today` (Composed View) |
| **Pure arithmetic** | `Household/Periods/Periods.cs` — a static class at the feature root, specced under `for_Periods/when_*/` |

⚠️ **This table named three slices and the feature has four.** `Household/Periods/Today` —
`PeriodToday`, a Composed View, with `PeriodBanner.tsx` and `periodBannerState.ts` — landed with the
rest and is the one carrying the decision most likely to be undone by accident: **it exposes
`EmptiesTheDay` and `SuppressesAfterSchool` and deliberately **not** `Kind`.** Its `<remarks>` say
why, and the reasoning belongs in this document as much as in the file: sending the kind invites a
banner to branch on it, which is the same rule decided twice, in the language least able to specify
it — and that is how a board comes to clear itself during a påske the household spent at home.

### The fact, and whose stream it lands on

```
HouseholdPeriodDeclared(PeriodId Id, PeriodName Name, PeriodKind Kind, DateOnly From, DateOnly Until)
HouseholdPeriodWithdrawn(PeriodId Id)
```

Both land on the **well-known `"household"` stream**, the shape `HouseholdQuietHours` already uses:
`HouseholdPeriods.Stream` is the literal `"household"`, and the commands implement
`ICanProvideEventSourceId` to return it. There is no `HouseholdId` in this model and there must not
be one — a second household would be a Chronicle namespace.

⚠️ **Withdrawal is a correction, not a punishment.** The trip was cancelled; the dates were typed
wrong. It is the household editing its own announcement, it belongs to nobody, and it appears in no
member's history. That is what keeps it clear of [D10](../Decisions/DECIDED-D10-a-decline-is-free.md).

`Register` is a **Reduction** rather than a projection, because the fold is a list with removal —
declare appends, withdraw takes one out — which projection attributes cannot express.
`Notifications/Inbox/NotificationLog` is the worked example.

### `Kind` is behaviour. `Name` is language.

This is the decision the whole feature turns on, and the tempting design is wrong. The tempting
design is an enum of the five Norwegian school holidays — `Sommerferie`, `Høstferie`, `Vinterferie`,
`Jul`, `Påske`. **Refuse it.** It is a taxonomy that has to be maintained, it cannot express
*"besteforeldrene i to uker"*, and worst of all every value in it would change exactly the same
behaviour — which makes it a label wearing an enum's clothes.

Two kinds, because there are two genuinely different things:

| `PeriodKind` | What it means | Chores board | Routines |
|---|---|---|---|
| `Ferie` | **The household is home; the week is not a school week.** | Unchanged. The house is still here and so is the washing-up | Steps anchored `EtterSkolen` are suppressed. The other six cues still happen — a holiday morning still has a *NårJegVåkner* |
| `Borte` | **The household is not at home.** | Empty, with the reason on it | Empty, with the reason on it |

`PeriodName` is a free-text concept carrying **the household's own word** — «Påske», «Hytta»,
«Besteforeldrene». It is what the banner says. Norwegian stays Norwegian here for the same reason
`Plikt` does: it is what is actually written on the board.

⚠️ Where two periods overlap — away *during* påske — **the more suppressive wins**, so `Borte` beats
`Ferie`. Resolve it in the pure function, never at a rendering site, or two screens will eventually
disagree about what day it is.

### Which read models change

**None of them.** `Chores/Board` and the routines view are both Composed Views assembled at the query
edge, so each consults the period register at the moment it composes and no projection changes at
all. That is the cheapest possible shape and it is not a coincidence — it falls out of periods being
a fact about *days* rather than about chores or members.

## Suppression, never deferral

⚠️ **The single thing to get right.** `Chores/Board`'s own remarks name the pressure:

> The chore was on today's board, today ended, and tomorrow's board is computed fresh. The pressure
> to add a catch-up list will be constant and it is the single most reliable way to turn a chore
> board into a debt ledger.

A period that ends and produces a catch-up list is that debt ledger with a holiday as its excuse.

The protection is **structural, not remembered**: there is no event recording that a chore was
suppressed, so there is nothing to enumerate afterwards. The board was already computed fresh each
day from a weekday mask; a period is one more input to that computation and leaves no trace when it
passes. Nothing accumulates because there is nowhere for it to accumulate.

This is also what clears [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md):
nothing decreases *and* nothing accumulates.

## Visible, never silent

A board that is empty because it is påske **must say so**. An empty board with no explanation reads
as a broken board, and the child standing in front of it has no way to tell the difference.

The banner carries the household's own `PeriodName`, not the kind — «Påske», not *Ferie*. A member
reads the word the family uses.

## Reachability

| | |
|---|---|
| **Screen** | `/parent/household` — the household screen, beside the members table |
| **Control** | *Declare a period* — name, kind, from, until. Each active or upcoming period is a row, with a way to withdraw it |
| **Who** | A parent or an administrator. A period is a household announcement, and announcing one is an adult act |

The child never declares one and never dismisses one. She sees the banner.

## Deliberately not modelled

Each of these will be proposed in good faith. Each is refused here.

- **No catch-up list, and no event that could feed one.** See above; it is the whole design.
- **No per-member periods.** A period belongs to the household. *"Emily is at her grandparents"* is a
  different thing, and modelling it produces a per-member absence record — which is an excuse note,
  and an excuse note is a compliance surface with a kind face.
- **No automatic import of the school calendar.** It is a network dependency, a yearly maintenance
  burden and a source of wrong answers for a household whose child is not in that municipality's
  schools. A parent types five dates a year.
- **No `HouseholdPeriodEnded` event.** A period ends because `Until` has passed. That is a date, not
  a fact anybody appends — and an "ended" event would be a second source of truth for something the
  clock already answers.
- **No count of periods and no total days away.** Both are trivially derivable and both are numbers
  about the household's choices, which is the shape `domain.md` keeps out.
- **No effect on the calendar, the kitchen or the payout queue.** A dentist appointment during
  høstferie is still a dentist appointment; the household still eats. Only the two surfaces that
  assert *what should be happening today* are affected.
