---
applyTo: "**/*.cs,**/*.ts,**/*.tsx"
paths:
  - "**/*.cs"
  - "**/*.ts"
  - "**/*.tsx"
name: Domain Rules
description: The product invariants — plikt vs oppdrag, the unlock ladder, and the features that are deliberately absent.
---

# Domain rules

These are architectural constraints, not preferences. Each one exists because the obvious
alternative was considered and rejected, and each one is easy to "helpfully" undo. If a task seems
to require breaking one, the task needs a decision from the owner — say so rather than shipping it.

## Plikt and Oppdrag

`ChoreKind` has exactly two real values, and they are the most consequential distinction in the
model: **only an Oppdrag can carry money.**

| | Plikt | Oppdrag |
|---|---|---|
| What it is | part of belonging to the household | genuinely optional extra work |
| Earns experience | yes | yes |
| Earns money | **never** | yes |

The sorting test is whether the household could plausibly have paid an outsider to do it. Making
your own bed fails it; washing the car passes it. Keeping the two apart is what stops the app
teaching that being in a family is a series of paid transactions — the *"hva får jeg for det?"*
failure mode — while still letting real extra work be worth something.

**Enforced twice, on purpose.** `DefineValidator` rejects a Plikt that carries a reward, so a parent
is told why rather than having their input silently discarded. `UnlockLadder.RewardFor(kind, reward)`
zeroes it again at the moment of payment, so a chore defined before the rule existed — or one whose
kind was changed afterwards — still pays nothing today. The definition-time check is the courtesy;
the payment-time check is the invariant. Do not remove either.

`Plikt` and `Oppdrag` stay untranslated in both languages. There is no English word carrying *plikt*
without either softening it ("task") or hardening it ("duty"), and a UI saying "duty" in English and
"plikt" in Norwegian would describe two different rules. The locale files carry a `gloss` for each;
show it wherever the term is introduced.

## The unlock ladder

**A level gates availability. It never changes a price.** A chore always pays exactly what its
definition says; climbing a level makes new, better-paid chores *appear*.

The rejected alternative was RPG-style diminishing returns — paying less for a chore as the member
outgrows it. That analogy only holds because an RPG hands you dragons instead. A seven-year-old has
no dragon: she cannot level out of easy chores by taking on harder ones that do not exist, so decay
becomes a treadmill with no exit, and she experiences months of pay cuts for getting better at her
job. The reveal is the stronger beat anyway, and the household's weekly spend stays bounded by
construction, because it is the sum of jobs a parent actually published.

Consequences that follow, and must hold:

- `ChoreCompleted` copies the title, kind, reward and level as they stood that day. Re-pricing or
  renaming a chore later must never rewrite what a member was told she had earned.
- Locked chores are still shown — three of them, `BoardEntry.LockedTeasersShown` — and ignore the
  weekday schedule, because they are a preview of what levelling up makes possible, not a claim
  about what is due today. A lock nobody knows about motivates nobody.
- `Levelling` is a curve whose *marginal* cost is linear: each level costs 16 experience more than
  the one before. That is deliberate at the very first step — a pure power curve makes level 2 cost
  83% more than level 1, the steepest wall a child ever meets, hit on day two.

## Money

- **The app never moves money.** It records what is owed and what a parent says they settled — the
  coins change hands in the kitchen. `RewardSettled`, not `RewardPaid`. Keeping the transfer outside
  the software keeps a payment integration and a child's bank details off a household LAN box, and
  preserves the part that matters: a parent and a child having the conversation.
- **Whole kroner.** `RewardAmount` is an `int`. "3.75 kr" is not a thing anyone can hand a
  seven-year-old, and integers remove every rounding question.
- **One balance, not two.** `MemberStanding.Owed()` is `earned − paid out − claimed`. A treat
  claimed off the catalogue is earnings consumed, not a parallel spending balance — two balances
  over one pot of money eventually disagree, and the disagreement surfaces as a child being told she
  can afford something she cannot.
- The reward catalogue prices three things in one currency: cash, an experience (filmkveld,
  skjermtid), and a savings goal. That is the point — choosing between them is a real trade, made by
  the child. A cash claim is priced at nothing; it asks for the balance rather than spending it.

## Roles

`Child` → `Parent` → `Administrator`. **Authority, not age** — a teenager can be promoted to Parent
without the model ever learning about adolescence. Parents do chores too; that is what makes it a
family board.

There is no `HouseholdId`. One deployment serves one household; a second household would be a
Chronicle namespace, which is the right isolation seam, not an id threaded through every event.

The PIN is a four-digit convenience credential for a wall tablet, not a security boundary against a
motivated attacker — the boundary is the LAN. It exists so a sibling cannot claim someone else's
chores, which is the threat that actually occurs in a family. It is hashed before it reaches the
event store, because an event store keeps every value forever.

## The deliberate absences

**Nothing in this app can decrease, and nothing ranks one member against another.** These are not
missing features. Adding any of them is a product change, not an improvement:

- **No quality scoring.** A chore is done or not done. There is no rating, no star, no "how well",
  no parental approval step gating the reward. A parent grading a seven-year-old's bed-making
  through an app is worse than an unmade bed.
- **No point deduction, no penalties, no negative events.** Experience and earnings only ever go up.
  There is no event that removes experience and none that fines a member.
- **No leaderboards, no rankings, no comparisons between members.** `Profile.Everyone` sorts by role
  then name, deliberately — not by level, not by earnings.
- **No streak punishment.** `StreakOn` counts back from a given day and is computed, never stored,
  so it cannot drift and there is nothing to "lose". It only includes today once something has been
  done today, which is the honest reading.
- **No plan-adherence score in Kitchen.** `DishMade` carries no link back to the plan it fulfilled;
  the only thing that link supports is a number grading the household against its own intentions.
- **No verdicts in Kitchen's balance engine.** `ObservationKind` has `PlentyOfLately` and
  `NotForAWhile`, never `TooMuch` or `Missing`; a suggestion is only made where there is still time
  to act on it, because a suggestion about a week that is over is a report card.

If a request arrives for "a rating field", "streak penalties", "a family leaderboard" or "a weekly
score", the answer is that the model has no place for it — say which invariant it violates and why,
and ask before building it anyway.
