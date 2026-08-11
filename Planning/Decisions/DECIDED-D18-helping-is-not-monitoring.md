# D18 — An adult may open a child's board to help, and may never open it to check

> **Status:** DECIDED 2026-08-11
> **Owner:** Owner   ·   **Enforced by:** to be written with the surface — see *How this is enforced*
> **Raised by:** [`../agent-reports/2026-08-11-the-day-somebody-is-ill.md`](../agent-reports/2026-08-11-the-day-somebody-is-ill.md) §5.1,
> [`../backlog/DEFECT-PLATFORM-the-second-caller-nobody-can-be.md`](../backlog/DEFECT-PLATFORM-the-second-caller-nobody-can-be.md),
> [`../agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md`](../agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md)

## Decision needed

Several commands admit **two** callers — `session.Is(memberId) || session.IsParent` — and only the
first has a screen. `Chores/Decline` is the sharp case: its validator accepts a parent acting on a
child's behalf, and its own `<remarks>` call that *"exactly the help a low-capacity day needs: it
removes the demand without the child having to pick up a tablet to do it."* `BoardPage.tsx:108,113`
only ever sends `useSignedInMember()`.

Building the second caller needs a surface where an adult sees a child's board. But
[D3](DECIDED-D3-no-punishments-scores-or-leaderboards.md) and
[`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) refuse *"any parent-facing view of how a
child is doing"*, and [`../NEXT-WAVE.md`](../NEXT-WAVE.md) §4 predicts it will be proposed *"in good
faith, as 'just so I can keep an eye on things.'"*

So: is a parent-facing view of a child's board the refused thing, or a different thing?

## Decision

**A different thing, and the distinction is *tense*, not audience.**

An adult may open a child's board **as it stands today**. An adult may never see what it looked like
before.

| Allowed | Refused |
|---|---|
| Today's cards, exactly as she sees them | Yesterday's, last week's, any history |
| The two controls that **reduce** demand — decline on her behalf, complete on her behalf | Any control that adds work to her board from this screen |
| Her name and avatar | A count, a rate, a total, a streak, a "3 of 6", a trend |
| Reached from the household view by tapping **her**, deliberately alongside the rest of the family | A "children" section, a dashboard, a landing screen, anything a parent could make a habit of |

**The reasoning.** What D3 refuses is a *baseline*, because a baseline creates a deviation and a
deviation gets used in an argument. Every refused shape is a **comparison across time or across
people** — a rate, a trend, a leaderboard. A board is neither: it is a list of what is on offer
today, and it is gone tomorrow whatever happens to it. There is nothing in it to trend, because it
holds no record.

And the asymmetry settles it. The failure mode of allowing this is a parent looking at a board and
seeing six cards — which tells them nothing they could not learn by asking. The failure mode of
refusing it is the one already in the tree: **the single path in the entire application that asks
nothing of the person who cannot act is the one path nobody can walk.** A seven-year-old with a fever
cannot pick up a tablet to say «Ikke i dag» six times, and that is precisely the day the app's whole
answer depends on somebody doing it for her.

⚠️ **The controls are the guard, not the copy.** This surface is defined by what it can *do* — remove
demand — rather than by what it says it is for. A screen that only subtracts cannot become a
monitoring tool however often it is opened, and that is why the control set is the enforced part.

## What this decides elsewhere

- **`Chores/Decline` and `Chores/Complete` get their second caller.** Both validators already admit
  it; both `<remarks>` already justify it. Only the screen was missing.
- ⚠️ **It does not open per-member *presentation* to a parent.** Sensory preferences stay reachable on
  the member's own screen, per [D11](DECIDED-D11-the-streak-defaults-off.md) — *"an opt-out somebody
  has to ask a parent for is not an escape hatch."* A parent may change a child's from that screen,
  in front of her; nothing moves to a console she never sees.
- **It does not create a parent home row.** There is no "needs attention" list of children, ever.

## What is still refused, unchanged

Everything in `domain.md` under *the deliberate absences*, and specifically the shape this decision is
most likely to be quoted to justify: **a parent-facing view of how a child is doing.** The one allowed
line in that neighbourhood remains the one already carved out — in the **chore catalogue**, about the
**chore**: «Denne har stått på tavla i fire uker uten å bli gjort.» Never on a member's board, never
with a name first, never a count.

⚠️ **If a future change adds a number to this surface, it has become the refused thing.** That is the
test to apply, and it is deliberately mechanical: *count the numbers on the screen.* Today's answer
is zero, excluding what a card already shows a child.

## How this is enforced

The surface ships with its guard, not after it:

1. A spec asserting the on-behalf path appends the event with the **target** member's id and the
   **acting** member as the actor — identity stays server-side authority, and the payload's member id
   is the target, never the authorization.
2. A spec asserting a **sibling** cannot reach another member's board — `session.Is(memberId) ||
   session.IsParent` refuses the third case, and that is the rule that actually matters.
3. The screen's own state module renders **no aggregate**, and a spec pins that its output contains
   no count.
