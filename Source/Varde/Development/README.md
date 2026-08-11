# Development seeding

A brand new Varde boots into a household with **no members**. Nobody can sign in, so nothing can
be exercised, so the first thing anyone has to do is hand-POST commands at an API to see a single
screen. This folder removes that step: on a Development boot against an empty event store it writes
a plausible Norwegian family, two and a half weeks of chore history, a reward catalogue, a part-paid
ledger, a kitchen book and two shared lists.

It runs **only in Development**, and **only when the household has no members**. Re-running is safe.

## Signing in

| Member | Avatar | Role | PIN |
|---|---|---|---|
| Mamma | `fox` | Administrator | `1234` |
| Pappa | `bear` | Parent | `1234` |
| Emily | `unicorn` | Child | `1234` |

⚠️ **`1234` is a development-only PIN.** One PIN for everybody, and the most guessable one there is —
deliberately, because a developer who has to remember three PINs to check that role gating works
stops checking. This data only ever exists in a Development container; a real household picks its own
on the way in. Nothing in this folder is registered outside Development, so the PIN cannot reach a
running installation.

## What gets seeded

### Members

Three, and exactly one administrator. **Mamma is added first** because the very first `Add` has no
administrator to run as yet — the seeder supplies a synthetic system actor for that one command and
acts as her for everything after it.

**Mamma seeds with nothing done at all**, on purpose. A member who has joined and completed nothing
has no totals in their `MemberStanding` document, which is the one path every reader has to survive
and the easiest one to never look at.

### Chores — the unlock ladder

Nine chores, four `Plikt` and five `Oppdrag`, spread either side of where Emily lands so the board
shows both available work and locked teasers.

| Chore | Kind | Unlocks at | Pays | XP | Days | Assigned |
|---|---|---|---|---|---|---|
| Pusse tenner | Plikt | 1 | – | 5 | every day | Emily |
| Rydde rommet | Plikt | 1 | – | 15 | every day | Emily |
| Dekke bordet | Plikt | 1 | – | 10 | every day | anyone |
| Legge klærne i skittentøyskurven | Plikt | 2 | – | 10 | school days | Emily |
| Tømme oppvaskmaskinen | Oppdrag | 1 | 10 kr | 25 | every day | anyone |
| Sortere sokker | Oppdrag | 2 | 5 kr | 20 | every day | anyone |
| Støvsuge stua | Oppdrag | 5 | 10 kr | 30 | weekend | anyone |
| **Vaske bilen** | Oppdrag | **10** | 15 kr | 35 | weekend | anyone |
| **Helgevask av badet** | Oppdrag | **15** | 25 kr | 45 | Saturday | anyone |

At level 6 Emily can see and take everything down to "Støvsuge stua"; the last two render as locked
teasers with four and nine levels still to climb. A board with nothing locked on it does not
demonstrate a ladder, which is why the seed deliberately does not unlock everything.

### Emily's history

Two and a half weeks of completions, replayed one day at a time. Where she lands:

| | |
|---|---|
| Experience | 510 → **level 6** (level 6 starts at 400, level 7 at 528) |
| Progress through the level | 110 of 128 xp, about **86 %** of the bar |
| Streak | **15 days** — "Pusse tenner" runs unbroken from fifteen days ago to today |
| Earned | 105 kr (7 × 10 + 3 × 5 + 2 × 10) |
| Settled by Pappa | 25 kr |
| Claimed — "Filmkveld med popcorn" | 25 kr |
| **Still owed** | **55 kr**, with a populated payout queue |

⚠️ The progress row read *"about 55 %"* until it was checked. 110 of 128 is 86 %, and 55 is the
number in the **Still owed** row two lines below — the likeliest origin, and the reason it read as
plausible for as long as it did. A row that states its own numerator and denominator can be settled
with one division, which makes a wrong percentage beside them the cheapest error in this file to
find and the easiest to keep believing.

Two details that are easy to undo by accident and worth keeping:

- **Today is left half done.** "Tømme oppvaskmaskinen" and "Dekke bordet" are still open, so the
  board a developer lands on has something to press rather than a row of ticks.
- **The streak has to include today.** `StreakOn` counts back from today, so a history that stops at
  yesterday shows a flame of zero however long the run was.

One day is missed sixteen days back. A seed where nothing is ever missed is a seed nobody believes.

Pappa does a little too — two oppdrag and a plikt, 60 xp, level 2, 20 kr outstanding. Parents do
chores, and it puts a second name in the payout queue.

### Reward catalogue

One of each kind the model prices in the same currency, because that is the part of the design that
matters.

| Reward | Kind | Price | Unlocks at | For |
|---|---|---|---|---|
| Penger i hånda | Cash | – (never priced) | 1 | anyone |
| Ekstra skjermtid | Experience | 15 kr | 1 | anyone |
| Filmkveld med popcorn | Experience | 25 kr | 2 | anyone |
| Velge middag på lørdag | Experience | 20 kr | 3 | anyone |
| LEGO-sett | SavingsGoal | 300 kr | 5 | Emily |

The LEGO-sett renders as a **35 %** bar — 300 kr against the 105 kr Emily has *earned* — and that is
the honest shape of it, because it is meant to cost roughly three months of oppdrag and the weeks of
saving are the only part of this model that teaches anything about money.

⚠️ This said *"about 18 % of Emily's balance"*, which was the pre-D14 reading. The saving bar is
drawn from `MemberStanding.TotalEarned`, not from `Owed()` — see `ShowcaseEntry.ProgressTowards`,
which exists precisely so that a parent settling up cannot make a child's savings bar shrink. Her
55 kr balance is still correct (105 earned − 25 settled − 25 claimed) and 55/300 really is 18 %, so
the arithmetic was sound and the *quantity* was the wrong one. That is what let it survive being
read: a stale number checks out against itself.

### Kitchen

Six dishes (Fiskegrateng, Taco, Tomatsuppe med makaroni, Kjøttkaker i brun saus, Kylling og ris,
Boller), eleven of them made over the last fortnight, and five planned from today forward. Makings
and plans are separate lists in the seed because they are separate facts in the domain — a plan is an
intention and never becomes a record of a meal.

### Planning

- **Handleliste** (Groceries), started by *Emily* — six lines, two already ticked. Started by the
  child on purpose: the person who notices the milk is gone is usually not the person who shops.
- **Ting å fikse** (ToFix), started by Pappa — three lines, one ticked.
- Four household tasks: one dated and owned, one dated and unowned, one with neither, one for Mamma.
  Adult work, pointedly not chores — nothing there unlocks, pays or touches a standing.

### Routines

Two for Emily — **Morgenrutine** (six steps, school days) and **Leggerutine** (five steps, every day)
— written as if-then plans where each step's *when* is the previous step's *then*. Three steps carry
a chore link, so the bridge to the board is visible on the first boot: ticking the step completes the
chore, and the board knows nothing about it.

Both are seeded **defined but never rehearsed**. A plan the household has not said out loud together
is the honest starting state, and it is what the rehearsal prompt exists to point at.

### Calendar

Seven entries over the next fortnight: two weekly activities (Fotballtrening, Svømming), a weekly
reminder, a dated appointment, a school evening, a birthday and a cabin trip. Between them they cover
every shape the agenda, the week view and the ICS feed render differently — a recurrence, an all-day
entry, and an entry owned by nobody in particular.

**Fotballtrening is scheduled by Emily**, for herself. A child may only schedule her own entries, and
that is the one case in the seed where a child does. A repeat lands on whatever weekday its anchor
date falls on, worked out when the seed runs — the dates are relative to boot time, so "every
Tuesday" is not something the seed content can know in advance.

The agenda reads meals and dated tasks out of Kitchen and Planning as well, so it has three modules'
worth of content on it without any of them knowing about each other.

### Not seeded

`Notifications/` was under active development when this was written, so nothing here drives its
commands directly — notifications raised as reactions to the seeded chores and rewards will still
appear. That is still true: `HouseholdSeeder.cs` names no notification command.

⚠️ This paragraph also said *"There is no `Routines/` module in the tree."* **There is**, with ten
slices, and this very file has described the two seeded routines under *Routines* above since before
the claim was last read — `HouseholdSeeder.SeedRoutines` drives `Routines/Define` and
`Routines/AddStep` directly. A document that contradicts itself two screens apart is the clearest
possible case for the rule that an absence is the claim most likely to expire: the section describing
the thing was added, and the sentence denying it was never revisited.

## How it works, and why it is shaped this way

Everything goes through **`ICommandPipeline`** — never `IEventLog`. Appending events directly would
be shorter and would be wrong: the validators, the uniqueness constraints and the plikt/oppdrag
invariant are what make the seeded state a state the domain could actually reach. A seed that skips
them can quietly produce a household no running app would ever have produced, and then every screen
built against it is built against a lie.

Two consequences the code has to live with:

**A principal.** Commands are `[Roles]`-gated and there is no HTTP request behind a hosted service,
so `HouseholdSeeder.ActAs` establishes both seams the app reads identity from:
`ISystemExecution` (what Arc evaluates `[Roles]` against — its server-side principal override, which
is ignored while a real request is in flight) and `IHttpContextAccessor` (what `IMemberSession`
reads, carrying the same member-id claim a real sign-in mints). Both are `AsyncLocal`-backed and
therefore invisible to every other flow in the process.

**Waiting.** A command reads read models the previous command's events feed, so the seeder polls for
each projection before the command that depends on it. Each completion waits for the member's
standing to catch up before the next one is sent; without that, forty completions would all read the
same stale standing and Emily's whole history would claim she was level 1 throughout.

Back-dating goes through `SeedingClock`, which is the household clock with an `AsyncLocal` day the
seeder can pin. The date on a `ChoreCompleted` is decided in `Chores/Complete/Complete.cs` from
`IHouseholdClock`; moving the clock and letting the domain do the rest is what makes the history real
rather than decorated — the "already done today" rule is applied against the same day it would have
been at the time.

## Dev-only, structurally

Three independent guards, any one of which is sufficient:

1. **`DevelopmentSeeding.AddDevelopmentSeeding` returns without registering anything** outside
   Development. The environment check lives inside the method, not at the call site, so a composition
   root cannot forget it. Outside Development there is no hosted service and no seeding clock in the
   container.
2. **`HouseholdSeeder` re-asserts the environment** before it does anything.
3. **It does nothing when the household already has a member**, so the only event store it can ever
   write to is an empty one.

## Resetting

The seed is not incremental — the idempotency check means a partially-built household is *not*
topped up on the next boot. To start over, drop the Chronicle volume:

```bash
docker compose down -v      # removes the chronicle-data volume with it
docker compose up -d
dotnet run --project Source/Varde
```

To drop only the data and keep the images:

```bash
docker compose down
docker volume rm homeapp_chronicle-data
docker compose up -d
```

If the seed logs `Could not seed the development household`, the message carries which command the
domain refused and why. Reset the volume rather than trying to top up what is there.
