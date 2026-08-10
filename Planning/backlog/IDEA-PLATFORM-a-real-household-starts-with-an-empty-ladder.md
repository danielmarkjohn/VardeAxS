# A household starting from nothing cannot see the design it just installed

🟡 **The seeder proves what a working Varde looks like and nothing carries that shape to a real
family. The first fifteen minutes of a parent's choices decide whether the product's central
mechanic exists at all, and the app says nothing during them.**

This is about *content*, not access. Whether anybody can get in at all is
[`DEFECT-PLATFORM-first-boot-has-no-way-in.md`](DEFECT-PLATFORM-first-boot-has-no-way-in.md); assume it
is solved and a parent is signed in, looking at an empty board.

## What it is

`Source/Varde/Development/README.md` is, among other things, a careful argument about what a
*legible* household looks like — and every line of it is Development-only:

> Nine chores, four `Plikt` and five `Oppdrag`, spread either side of where Emily lands so the board
> shows both available work and locked teasers… **A board with nothing locked on it does not
> demonstrate a ladder, which is why the seed deliberately does not unlock everything.**

> One of each kind the model prices in the same currency, because that is the part of the design
> that matters.

> The LEGO-sett sits at about 18 % of Emily's balance and that is the honest shape of it — it is
> meant to cost roughly three months of oppdrag, because the weeks of saving are the only part of
> this model that teaches anything about money.

A real household gets none of that. It gets an empty `Chores/Catalog`, an empty `Rewards/Catalog`,
no routines, no dishes, no lists. What a parent will plausibly do in the first sitting is define
three or four chores that everyone in the house already does, and the predictable results are:

- **The unlock ladder is invisible.** `Level` is 1 for everybody and every new chore defaults to
  unlocking early, so `BoardEntry.LockedTeasersShown = 3` shows nothing. `Board.cs` states the whole
  purpose of teasers — *"a lock nobody knows about motivates nobody"* — and on day one there are no
  locks to know about. [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md),
  the decision the entire progression model rests on, is not merely unexplained; it is
  unobservable.
- **Plikt and Oppdrag collapse.** [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) is the most
  consequential distinction in the model and its sorting test is a sentence a parent has to have
  read: *could the household plausibly have paid an outsider to do it.* A parent who has not read it
  will price by effort, everything becomes an Oppdrag, and the failure mode the whole design exists
  to prevent — *"hva får jeg for det?"* — arrives by default rather than by decision. Nothing
  refuses it, because nothing should: `DefineValidator` rejects a *Plikt that pays*, not an Oppdrag
  that should have been a Plikt. That call is a human's.
- **The money loop is inert.** With an empty reward catalogue, `Rewards/Showcase` is blank and the
  only thing kroner can become is kroner. The catalogue *"prices three things in one currency…
  choosing between them is a real trade, made by the child"* ([domain.md](../../.ai/rules/domain.md))
  — with one entry, or none, there is no trade.

## Why it earns its place on this deployment

Because there is no second attempt at first impressions and no support channel. There is one
household, one installation, and one evening on which somebody sets it up. If the ladder is flat and
everything pays, the app is a chore list with a coin on it, and the reason it was built has
evaporated before anyone has used it once.

Because this app is unusually opinionated and unusually quiet about it. `Planning/design/UX.md`,
`domain.md` and eight ADRs carry a large amount of deliberate, defensible design — none of which
reaches the person making the decisions. The corpus is written for agents; the parent gets a form.

Because nothing can be undone. Chores can be retired but completions stand, experience only
accumulates, and there is no member removal in 47 event types. A first fortnight of mispriced
Oppdrag is permanently in the ledger and permanently in the child's level.

## What it touches

`Chores/Define/DefineChoreDialog.tsx` and its state module, `Rewards/Catalog/Offer`, the locale
trees, and possibly one new screen. **Not** `Development/` — nothing in that folder may become
reachable in Production, and its three structural guards are the reason
[`DEFECT-PLATFORM-first-boot-has-no-way-in.md`](DEFECT-PLATFORM-first-boot-has-no-way-in.md) exists at
all.

## The shape worth building

**Start by checking what is already there.** `Chores/Board/Board.cs` says the chore form *"explains
that consequence to the parent where the decision is made"* about difficulty deciding `UnlocksAt`,
and [domain.md](../../.ai/rules/domain.md) says the locale files carry a `gloss` for Plikt and
Oppdrag and that it should be shown *"wherever the term is introduced."* Both of those may already
be right, and no browser has ever rendered the dialog to find out
([`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md)). Reading it is an hour and might discharge half this
record.

**Then, the one thing that earns its place: a suggested starter set the parent edits, not a seed the
app writes.** Not "create these nine chores" — a list of plausible Norwegian household chores, each
pre-sorted into Plikt or Oppdrag with the sorting test visible beside it, spread across unlock
levels so that accepting even a handful produces a board with something locked on it. The parent
picks, renames, re-prices and discards; every one becomes an ordinary `Define` command through the
ordinary validator. The household's own nouns end up in the store because the household typed them,
and the *shape* — the split, the spread, the ladder — is what the suggestion carries.

The same, smaller, for rewards: the catalogue needs at least a cash entry and one experience entry
for the trade to exist at all.

**Done when:** a parent setting up an empty household reaches a board that has at least one locked
chore on it and a catalogue with more than one kind of reward in it, without anybody having read
`Planning/`.

**Verify by:** live, with a person who has not read the design documents. Boot an empty Production
household, hand it to someone, and afterwards ask them what the difference between a Plikt and an
Oppdrag is and why a chore was locked. Their answer is the measurement. No spec can produce this
signal, and a spec that asserted "the starter list has nine entries" would be measuring the wrong
thing.

**Size by:** possibly zero slices — the suggestion list is frontend content driving the existing
`Define` and `Offer` commands, plus locale entries in both languages. If it needs a backend slice,
the design has drifted into seeding.

## What would make it a bad idea

**Writing seed data into a production store.** This is the failure that
[`DEFECT-PLATFORM-first-boot-has-no-way-in.md`](DEFECT-PLATFORM-first-boot-has-no-way-in.md) documents
from the other direction: events are permanent, chores can be retired but never deleted, and a
household that starts with nine chores it did not choose has nine chores it cannot remove and did
not want. A *suggestion* the parent accepts is a `Define` command they issued. A *seed* is the app
putting words in their house.

**An onboarding wizard.** Five screens, a progress bar, and a "you're all set!". It is the shape
this always takes and it is wrong here: the decisions are made in the chore form, over weeks, as the
household discovers what it actually wants to pay for. Front-loading them into a wizard extracts
answers before anyone has enough information to give them, and then the wizard is dead code forever
in a codebase with one deployment.

**Teaching the design in the UI.** Explaining the unlock ladder to a parent with a paragraph is how
a household app acquires a tone. `Plikt` and `Oppdrag` get a gloss because the terms are genuinely
untranslatable and a gloss is one line; everything else has to be legible from the thing itself. If
the ladder needs prose to be understood, the ladder is the problem.

**Localised starter content in English.** The suggestions are household nouns — *"Vaske bilen"*,
*"Re sengen"* — and [localization.md](../../.ai/rules/localization.md) is explicit that concrete
household nouns stay Norwegian in both trees because *"they are what is written on the actual
board."* An English starter list would be a translation of a thing that was never in English.
