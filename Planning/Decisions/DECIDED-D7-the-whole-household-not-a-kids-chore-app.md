# D7 — The whole household, not a kids' chore app

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** **n/a — scope ruling.** No spec can go red because a module
> was not built. The nearest mechanical signal is
> `Source/Varde/for_houseShellState/when_deciding_who_may_open_a_house_screen.ts`, which asserts
> `resolveHouseAccess(child)` is `'allowed'` and carries the reason inline — *"the whole reason this
> shell exists, and the assertion that goes red if somebody 'deduplicates' it back into
> `resolveAccess`"* — but that guards [D13](DECIDED-D13-a-second-shell-for-the-shared-household.md)'s
> routing, which is one consequence of this ruling rather than the ruling itself.
> **Raised by:** the product research in
> [`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §1 and §4, against
> a brief whose only surface was a child's chore board

> ⚠️ **This file was written on 2026-08-10, four days after the ruling. No contemporaneous statement
> of the reasoning exists as such** — but unlike the other reconstructed decisions in this library,
> almost every sentence of it can be sourced, because three documents written *around* the ruling
> restate it while arguing from it. The Decision below is the [index](README.md) row. The Reason is
> assembled from the research report named above, from
> [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md)'s opening (which quotes the owner's own brief),
> from [`../design/CALENDAR.md`](../design/CALENDAR.md)'s opening, and from
> [`../design/NAMING.md`](../design/NAMING.md)'s first naming test. Quoted words are those documents'.
> **What is genuinely reconstructed is the framing** — that these were one decision rather than four
> modules that happened to agree.

## Decision needed

The original brief was a gamified chore board for a seven-year-old: chores, levels, rewards,
punishments, a payout list. Everything in it pointed at one member of the household.

Is that the product, with household features as later nice-to-haves — or is the chore board one
surface of a household app?

## Why it's needed

**Because the answer decides whether the app is still open in a year, and the evidence on that is
unusually one-directional.** The research report's second failure mode is that novelty burns out in
two to twelve weeks *"regardless of mechanic depth"* — Joon has a two-currency RPG with pets and
world unlocks and its own target user reports *"kids abandoned after 1 month… I was back in nag
mode"*; Chorsee refuses to gamify on the grounds that *"it's only fun for like a day and then it just
gets boring."* The report's conclusion is blunt: *"Mechanic depth is not the differentiator."*

What *does* survive is named just as precisely: *"What survives for years in every wall-tablet report
is the calendar / mental-load function, not the stars."* Skylight's own users, quoted: *"Initially it
had the cool new tech factor, then chores and stars which worked for a while. Now… it's mostly just a
digital picture frame."*

So the report states the consequence as a strategic point rather than a preference: **"If you build
only the chore game, you're building the part that dies."**

There is a second reason, and it is the one a seven-year-old actually experiences. An app in which
the adults have nothing that is theirs is an app whose message is that chores are a thing done *by
children, for adults*. [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) opens on exactly that gap:
the app *"is currently a chore board for a seven-year-old. That is one household member"*, and *"the
adults have so far had nothing in it that is theirs."*

## Decision

**Varde is a household app. The chore board is one surface of it, not the product.**

- **The adults' half is not a later phase.** [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md)
  states the standard the ruling sets: *"this module is not a sidebar next to the board. It is the
  half of the app that is still running in March."*
- **Household surfaces belong to everybody, including the child.** Not "readable by children" —
  usable by them, on the same footing.
- **The household half is not gamified**, and that is structural rather than stylistic. See
  [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4.

## Reason

**The retention argument is the primary one and it is quantitative.** It comes from the report's
survey of roughly forty-five products, and every retention failure it found is a *reactivation*
failure rather than an engagement one. A chore game is the part of the product with the shortest
half-life; a shopping list is *"useful on week one and identically useful in year three, because
'what do we need from the shop' does not get boring"*
([`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4). Building only the first ties the app's
lifetime to the depreciating half.

**The mental-load argument is the one the adults would give.** The load this app exists to lift is
the *remembering*, and the household modules lift it for the people actually carrying it.
[`../design/CALENDAR.md`](../design/CALENDAR.md) calls the calendar *"the retention spine — the part
of the app that has to still be worth opening in March 2028, long after the last person stopped
caring about experience points."*

**The register argument is the one the child experiences, and it is the reason this ruling keeps
producing consequences.** A household surface a child cannot reach says the family's week belongs to
the adults. [D13](DECIDED-D13-a-second-shell-for-the-shared-household.md) is the clearest case: it
gave the shared surfaces their own shell at `/house/*` rather than folding them behind `/parent/*`
precisely because *"a route table is a statement about who the app belongs to, and it is the
statement a seven-year-old actually experiences."* The concrete test it uses is
[`../design/CALENDAR.md`](../design/CALENDAR.md) §2's: *"A ten-year-old writing down her own football
training is the shared calendar working"* — and she cannot do that from a screen that refuses
children by definition.

**The name was chosen against this ruling too.** [`../design/NAMING.md`](../design/NAMING.md)'s first
of seven tests, which a candidate had to pass rather than merely score well on: *"Belongs to the
whole household — parents do chores too. A name that reads 'children's reward app' is wrong about the
product."* Test 6 bans `chore`, `task` and `kid` from the name outright.

**Why "not gamified" is part of the same decision rather than a separate one.** The obvious way to
make the adults' half feel like one app with the child's half is to extend the points economy into
it. [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4 argues that this is the reading that
destroys the ruling while appearing to honour it: *"the mechanism that works on a seven-year-old is
actively wrong on an adult … applied to an adult ringing a plumber, it is an insult and a
distortion."* And the retention logic runs the same way — bolting a reward loop onto the list *"would
tie the durable half of the app to the depreciating half."* One product, two registers.

**Tradeoff, stated honestly.** This ruling multiplies the surface area of a solo project by a large
factor, and it does it *before* the chore loop has been used by anybody for a single day. Every
household module is scope taken from making the child's half good. The report's own first risk is
that *"you will build a beautiful system Emily uses for six weeks"* — this decision is the bet that
the fix for that is breadth rather than depth, and it is a bet, not a finding. The research supports
the direction; nothing supports the amount.

## Scope

Every module. Concretely, the modules that exist because of this ruling rather than because the
original brief asked for them: `Planning` (lists and household tasks), `Calendar`, `Kitchen`,
`Notifications`, and `Routines`. Each has its own design contract under
[`../design/`](../design/), and each opens by restating some part of this decision — which is what a
scope ruling looks like when it is working.

The two structural consequences that a later change is most likely to undo by accident:

- **`Planning/` touches nothing in `Progression/` or `Rewards/`, in either direction.** No event in
  `Varde.Planning` is read by any projection in either.
  [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4 lists the five specific temptations and what
  was done instead.
- **The household surfaces live behind `resolveHouseAccess`, not `resolveAccess`.**
  [D13](DECIDED-D13-a-second-shell-for-the-shared-household.md) names the merge of those two
  functions as the thing that must never happen, and its spec file says so at the assertion.

**These must never exist:** a household surface gated on `Parent` merely because an adult usually
uses it; experience, kroner or a level attached to anything in `Planning`, `Kitchen` or `Calendar`; a
reading of "the whole household" that means *the adults too* rather than *everyone equally*; or a
roadmap that treats the household modules as the phase after the game is finished. The game is the
part that finishes.
