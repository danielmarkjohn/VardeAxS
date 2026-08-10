# What the past week should say

Design research, 2026-08-10, answering the question `UX.md` §3.4 leaves open: what replaces the
seven-day strip now that [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) has
ruled out the completion fractions and supplied nothing in their place.

⚠️ **Nothing here is verified by execution.** No build, no `dotnet test`, no `yarn` gate, no browser,
no mutation. Every claim about the code is *read*, and every line reference is a line I opened. Where
I am reasoning past what I read, the sentence says so. The one place this matters most is the claim
about projection ordering in [The backend consequence](#the-backend-consequence) — it is a
code-reading claim and I say so there again.

**Read in full:** `.ai/rules/domain.md`; D1, D3, D10, D11; `NEURODIVERGENCE.md` §0, §1.5, §1.7, §2,
§3.1, §3.8, §3.9, §3.12, §4.18, §6, §8; `UX.md` §3.4, §5, §6; `Progression/Standing/CompletionLog.cs`,
`Progression/Standing/Standing.cs`, `Progression/Profile/Profile.cs`,
`Progression/Profile/ProfilePage.tsx`, `Progression/Profile/profileState.ts`, `Progression/Levelling.cs`,
`Chores/Board/Board.cs` (the composition method), `Rewards/Queue/Queue.cs` (the composed head),
`Locales/{en,no}/progression.ts`, and two backlog records named where they bear.

---

## The recommendation

**Delete the seven-day strip from the design and do not replace it with anything shaped like a week.
Extend the list that is already on the screen instead: `"Done today"` becomes `"Done"`, and it stops
being bounded by the day and starts being bounded by a count.**

The whole user-visible change is two words removed from a heading. `ProfilePage.tsx:126-143` already
renders a section headed `strings.progression.profile.doneToday` — «Gjort i dag» — listing today's
completions with their experience and their coins. The proposal is that the same section keeps
listing completions when it runs off the end of today, stops at a fixed number of entries, and never
draws a day, a date, a column or a cell.

Ranked, with the losers first so the ranking is arguable:

| Option | Verdict | The sentence that kills it |
|---|---|---|
| The strip as drawn — dots **and** fractions | Rejected | D3:42-44 forbids "a 'missed' or 'overdue' flag on a child-facing surface"; `1/3` is one with arithmetic. Already settled; not re-argued here. |
| Dots only, three states (● ◐ ○) | **Rejected — and this is the one the corpus currently endorses** | The half-dot *is* the fraction, rounded. And it is not computable: see [The denominator does not exist](#the-denominator-does-not-exist). |
| Dots only, two states (did something / did not) | Rejected | Seven consecutive binary dots is a streak with the number filed off, rendered to members who declined the streak under D11. |
| Nothing at all — the screen stops at "Done today" | **Runner-up, and defensible** | Costs nothing and breaks nothing. It loses on one thing only: the empty state at `ProfilePage.tsx:131-132`. |
| A count-capped list of what she has done, no dates | **Recommended** | It is the only shape whose *frame* cannot shrink. |

---

## The bar: for her, or about her

The test the brief sets is the right one, and it has a mechanical form that survives being applied by
someone who disagrees with me.

**Information about a person is information whose value depends on a denominator.** A completion rate
needs to know what was possible. A trend needs a baseline. A streak needs a run length. Each of them
answers a question of the form *how much of what could have happened, happened* — and that question
has exactly one subject, which is her.

**Information for a person is information that is complete in itself.** «Senga er redd, +18 xp» needs
nothing else to mean what it means. Twelve of those in a row need nothing else either. The list is
not an aggregate of her days; it is twelve facts about twelve chores, which happen to have her name
on them because she is the one who did them.

That is the same distinction `Profile.cs:27-33` already draws, and it draws it better than I have:

> Note what is deliberately absent, and must stay absent: a completion rate, a percentage, an average
> per day, a history of streak lengths, and any trend at all about a person. A trend creates a
> baseline, a baseline creates a deviation, and a deviation gets used in an argument.

And `Standing.cs:76-81` applies it to a bar rather than a number:

> The only total here that can never fall, and the reward showcase draws its saving bars from it for
> exactly that reason. `Owed` answers what can be spent today and drops every time a parent settles
> up or a treat is claimed; a progress bar drawn from that would shrink in front of the child who
> filled it.

**The recommendation is that same move, applied to the past week.** The showcase bar was drawn from
the total that only rises rather than the one that falls. The recent-past section should be drawn
from the collection that only grows rather than the calendar that only ever has holes in it.

### Fixed frame with variable fill, versus growing content in a fixed frame

This is the whole design in one line, and it is what separates the recommendation from the runner-up
and from every version of the strip.

A seven-day strip is **a fixed frame with variable fill**. It has seven cells no matter what
happened, so a week in which little happened is rendered as emptiness — the emptiness is *drawn*,
because the container was reserved before the data arrived. The strip cannot help doing this; it is
what a grid is.

A count-capped list is **growing content in a fixed frame**. It always shows twelve rows if twelve
rows exist. A quiet week does not shorten it — it only means the twelfth row is a few days older than
it would otherwise have been, which is invisible because there are no dates on it. The screen looks
*identical* on her best week and her worst week. That is not tone; it is structure, and it is why
this survives the Friday below without needing a soft font.

There is a second reason a list is the right container, and it comes from the corpus rather than from
me. D11:69-71, restating `NEURODIVERGENCE.md` §2.4:532-537:

> many autistic people genuinely enjoy collections, ordered sets, a number that only goes up and a
> visible system with legible rules, and refusing to offer them would be its own condescension.

A collection grows. A calendar has holes. The product already decided which of those two it is —
`domain.md`:99 opens the deliberate absences with *"Nothing in this app can decrease"* — and a
seven-cell grid is the one widget in the proposed design that can look emptier than it did last week
without anything having been taken away.

---

## The denominator does not exist

This is a finding rather than an argument, and it disposes of the option the corpus currently
endorses.

`NEURODIVERGENCE.md` §4.18:1469 says *"Keep the dots. Drop the fractions from the child surface."*
The dots are specified at §4.18:1464 as **● ◐ ○** — full, half, empty. A half dot means *some of
today's chores, not all of them*. **That requires the denominator the same paragraph just deleted.**
The fraction is not removed by the dots; it is rounded to three buckets and rendered as a shape.

And the denominator is not merely forbidden — for any day that is not today, **it is not
reconstructible from anything the app stores.** `Board.ForMember` composes a member's day at
`Board.cs:109-144` out of six pieces of *current* state:

| Input | Line | Why it cannot answer for last Monday |
|---|---|---|
| `clock.Today()` | `Board.cs:109` | The composition is only ever run for today. |
| `ChoreDefinition` where `!IsRetired` | `Board.cs:122-126` | A chore retired on Wednesday vanishes from Monday's denominator while her completion of it survives in the log — giving `4/3`. |
| `chore.AssignedTo` | `Board.cs:125` | Reassigning a chore silently rewrites who it was "due from" on every past day. |
| `chore.Schedule.Includes(today)` | `Board.cs:136` | Editing a weekday mask rewrites which past days it was on the board. |
| `UnlockLadder.IsUnlocked(level, …)` with the member's **current** level | `Board.cs:110, 137` | She was a lower level on Monday, so Monday's real board was smaller than the one this would reconstruct. |
| `MemberSetAside`, shared-work state | `Board.cs:138-139` | Both are today-only by construction (D10:79-87). |

Nothing is pre-generated and no per-day board is stored — `NEURODIVERGENCE.md` §3.8:877-879 names
this as a virtue and it is one. The consequence is that **there is no honest ◐.** Any implementation
would either fabricate the denominator from today's catalogue, producing a picture of last week that
changes when a parent edits a chore, or it would need a new event recording what each member's board
looked like every day — which is a daily snapshot of everyone's obligations, i.e. the single most
surveillance-shaped read model anybody could add to this codebase.

**A future agent asked to "just do the dots, D3 only banned the numbers" will discover this three
hours in.** It is written here so they discover it in one read.

The two-state dot survives the computability objection — `MemberCompletionLog.StreakOn`
(`CompletionLog.cs:97-109`) already walks exactly the set of dates on which she completed at least
one thing, so a did-something/did-nothing row over seven days is a `HashSet<DateOnly>` lookup and
nothing more. It loses on a different ground: **seven binary dots in a row is a streak display.**
D11:41-46 defaults `ShowStreak` off, and `Profile.cs:237` does not merely hide the number — it does
not compute it, because `Profile.cs:198-203` argues that a streak nobody asked for should not exist
as a number in the payload at all. Shipping a seven-dot row to a member who switched the streak off
hands her the streak back as a picture, on the screen where she turned it off (the switches are at
`ProfilePage.tsx:151`). Two mechanics for the price of one preference.

---

## The Friday where she did one of three

This is the test that matters, so it is written as a walkthrough rather than as a principle.

It is 18:40. Three chores were on Emily's board. She did «Senga» in the morning, and then the day
went the way days go. She opens her own progress screen because that is what she does after tea.

**What the screen shows today, as built.** `ProfilePage.tsx:59-143` renders her avatar, level badge
and XP bar — 18 xp longer than this morning — then the coin tiles, then a section headed «Gjort i
dag» with one row in it: «Senga · +18 xp». That is already close to right. Nothing counts the two she
did not do; `Board.cs` has no overdue state and `domain.md`:99-116 has no concept for one.

**What the strip would add.** A Friday cell showing ◐, sitting to the right of four solid ● dots from
Monday to Thursday. She does not need to read a fraction to read that. The dot row does the
comparison for her, in the one visual language a seven-year-old parses instantly, and the thing it
compares her to is herself on Tuesday. `NEURODIVERGENCE.md` §6.4:1720-1728 names this precisely — *a
trend creates a baseline; a baseline creates a deviation* — and adds the part that makes it not
merely unkind but **wrong**: *"a drop in the chart during burnout is a loss of capability, and a chart
will present it as a decline in effort."* §1.5:250-252 is the sentence underneath that: *"In burnout,
a person stops being able to do things they could do last month. Not 'won't' — the capability is
gone, temporarily."*

**And there is a second charge, which is the one I had not expected to find.** Suppose the two chores
she did not do were *set aside*. D10 rules that this costs nothing: *"No experience, no money, no
total moves. No penalty, no reason is asked for, no count is kept, and it appears on nobody else's
surface"* (D10:31-33). D10:66-70 makes the storage shape load-bearing so the count is *unrepresentable*
rather than merely absent. **A three-state dot prices the decline anyway.** It does not count her
declines — it does not need to. It renders their consequence as a half-filled circle that sits on her
own profile screen for the rest of the week. The decline stops being free the moment its shadow is
visible six days later, and *"the value is entirely in it being free"* (D10:66).

D10 post-dates §4.18 in effect if not in date — the decline was raised *by* §3.8 and only became real
in `Chores/Decline/`. §4.18 was written about a product in which nothing could be set aside, so the
half dot meant only "she did not get to it". It now also means "she said no", and it says so on the
child's own screen. **That is not a disagreement with the research; it is the research's own
recommendation having been overtaken by a decision the research asked for.**

**What the recommendation shows on that Friday.** One section, headed «Gjort». Twelve rows. The top
one is «Senga · +18 xp» and she put it there this morning. Below it are eleven other things she has
done, most recently first, with no dates and no gaps. The screen is the same length it was on
Thursday and the same length it will be on Saturday. She looks at it and the honest reading available
to her is *these are the things I have done*, which is true, and is the thing she came to the screen
for.

**The bad-Friday improvement over what ships today is concrete, not rhetorical.** Today, on a day
where she has done *nothing*, `ProfilePage.tsx:131-132` renders `EmptyState icon='circle'` with
`nothingToday` — «Ingenting gjort i dag ennå». On the worst day of her month, the progress screen's
main section is a hollow grey circle saying nothing has been done. That string is carefully written
(«ennå» is doing real work) and it is still the wrong thing to be on that screen on that day. Under
the recommendation, a member who has ever completed anything never sees it: she sees her twelve
things. It only appears for a genuinely new member, where it is the truth.

---

## The backend consequence

The recommendation needs history, so it needs a query, and `MemberCompletionLog` deliberately has
none. Route around that and the recommendation is not worth building.

### What the absence actually protects, and what it does not

First, a correction the brief invites and the corpus needs. **The reason `MemberCompletionLog` has no
query method is not recorded in the code.** `CompletionLog.cs:30-66` carries a long and excellent
`<remarks>`, and every word of it is about why the log must not be merged back into `MemberStanding`
— the `[ChildrenFrom]`/`[AddFrom]` projection trap. It says nothing about queries. The claim that the
absence is deliberate appears in `UX.md:362-364` (*"`MemberCompletionLog` has **no query method**,
deliberately"*), and `ProfilePage.tsx:20-23` describes the same fact in a different register — *"That
is a real limit"* — which reads as an accident being lived with. `IDEA-PLATFORM-a-child-can-leave-with-her-own-history.md`
takes the third position: it treats the unreachability as a *gap to be closed*, noting that *"Every
one of the 42 completions the seeder writes for Emily is in the store and none of them is reachable
through any surface."*

So the corpus holds three readings of the same fact and only one of them is written where a coder
will see it. That is worth fixing in `CompletionLog.cs` whatever is decided about the strip.

Second, the absence is nonetheless **right**, for a reason stronger than any of the three. `slice.md`
invariant 10 states the mechanism — no query method means no HTTP route and no generated proxy — and
the standing example is `MemberCredential`. Applied here: a `CompletionEntry` carries `CompletedOn`
(`CompletionLog.cs:22`). Publish the log and every completion date the household has ever produced is
in the browser, where a completion rate, a per-day count, a weekday heat map, a streak history and a
personal best are each one `reduce` away, in a `.tsx` file, with no backend change and no review. That
is D10:66-70's argument — *"one `GROUP BY` away from 'declined 4 times this week' — a compliance
metric with a friendly name — and it would be written by somebody with entirely good intentions
inside a year"* — transplanted to the read model next door, and it is at least as true there, because
this log has a hundred times the rows.

**Therefore: do not add a query method to `MemberCompletionLog`.** Add a composed view whose payload
the forbidden things cannot be computed *from*.

### The shape

A new slice, `Source/Varde/Progression/Done/Done.cs`. Composed View — a shape-only `[ReadModel]` with
no projection wiring and a static query that assembles it, the third row of `slice.md`'s four slice
types, the same shape `Progression/Profile` and `Rewards/Queue` already are.

| Decision | Answer | Why it is load-bearing rather than taste |
|---|---|---|
| **The entry carries no date** | `(CompletionId, ChoreTitle, ExperiencePoints, RewardAmount)` and nothing else | This is the whole guarantee. With no date on the wire, "3 on Thursday, 1 on Friday" is not *forbidden* in the browser — it is **unrepresentable**, exactly as D10:68 makes the decline count unrepresentable. A future week strip cannot be built from this payload by any means. |
| **Bounded by a count, never by a window** | `const int HowManyToShow`, named in the idiom of `Kitchen/Usually`'s `HowManyToRemember = 10` (`Usually.cs:62`) and `Showcase.LockedTeasersShown = 3` (`Showcase.cs:92`) | A window-bounded query (`the last 7 days`) makes the *length of the screen* the score. A count-bounded one is invariant to how the week went. |
| **`HowManyToShow = 12`** | with the reason in its doc comment, per `csharp.md` | `Levelling.cs:17-19` states the design pace as *"roughly three chores a day"*, so twelve is about four days' work: long enough that one quiet day never leaves the list looking short, short enough that it cannot be mistaken for a week. |
| **No `memberId` parameter — the caller is the subject** | `Mine(IReadModels, IMemberSession)`, taking the member from the session as `PayOut.cs:28` does | `general.md:34` (invariant 3) makes `IMemberSession` the only source of who is calling. A query with no member parameter cannot be pointed at a sibling, so the cross-member comparison D3:42-44 forbids is closed structurally rather than by an ownership check. It is also sufficient: `ProfilePage.tsx:41-46` only ever renders `useSignedInMember()`. |
| **The composition lives on a static class off the read model** | `Recency`, beside `Tally` (`Profile.cs:141-157`) and `Arrears` (`Queue.cs:131`) | Arc publishes *any* static method on a `[ReadModel]` as an HTTP query keyed off its return shape, and `private` does not opt out. `Profile.cs:143-149` records the measured consequence: two routes with **empty roles arrays** standing next to every member's balance. A local function does not help — the compiler lowers it back onto the type. |
| **Ordering is newest-first over `Completions`, reversed** | `Completions.Reverse().Take(HowManyToShow)` | ⚠️ **Read, not verified.** `[ChildrenFrom<ChoreCompleted>]` (`CompletionLog.cs:74`) appends in projection order, which follows the member's stream, so the collection should already be oldest-first. I did not run anything that proves it. A spec under `for_MemberDone/when_several_chores_were_done/and_they_arrive_in_order` is what would settle it, and it should exist before the screen does. |
| **`Roles`** | `Child`, `Parent`, `Administrator` | Everyone reads their own. Matching `MemberProfile.ForMember` (`Profile.cs:119`). |

### What it costs and what it removes

`ProfilePage.tsx:24-25` currently imports `Chores/Board/Board` and `boardState` purely to derive
today's completions, because the board is the only surface that can see them. Under this change the
profile takes one query instead of two and stops depending on another module's screen state for its
own content. That is a simplification, not an addition.

`IDEA-PLATFORM-every-screen-reads-every-completion-ever.md` is the record to read before building
this, and it changes nothing about the design: `Mine` is a single `GetInstanceById<MemberCompletionLog>`
on one key, which is the cheap shape that record already tolerates on three call sites, not the
`GetInstances<T>()` bulk read it is actually about. Worth one line in that file when the slice lands.

**Two things the composed view must not become.** It must not gain a `From`/`Since` parameter, which
turns it back into a window. And it must not gain a second query returning *everything* "for the
export" — `IDEA-PLATFORM-a-child-can-leave-with-her-own-history.md` is a real and good idea and it is
a different surface with a different reader; an unbounded, dated dump belongs behind that decision,
not behind this screen's proxy.

---

## What I would refuse

Written in the register of `domain.md`'s deliberate absences, because that is where these belong if
the recommendation is taken. Each is something a future agent will propose in good faith, and several
are things the corpus currently appears to endorse.

- **No week strip, in any encoding.** Not fractions, not three-state dots, not two-state dots, not a
  bar per day, not a sparkline. The objection is not the numerals; it is the seven cells. A container
  reserved before the data arrives renders a quiet week as emptiness, and does it on the screen a
  child opens to feel good.
- **No calendar heat map.** The GitHub contribution grid is the week strip with fifty-two times as
  many cells and it will be proposed as "playful". It is a completion-rate chart with a colour ramp.
- **No date on any completion the child's own screen receives.** Not "for grouping", not "so she
  knows when", not as a relative label. The date is the `GROUP BY`. Ship it and the strip becomes a
  frontend-only change that no backend review will ever see.
- **No day headings inside the list**, for the same reason one level up: a heading per day
  reintroduces the cells, and a day with nothing in it becomes conspicuous by the heading that is not
  there.
- **No "personal best", "busiest day", "most in a week" or "you have done N things".** A best is a
  baseline, and every day after the day it was set is measured against it. A running total of
  completions is the one number on this screen that would be monotonic and *still* wrong, because it
  invites division by the days she has been a member.
- **No parent-facing version of any of the above.** This is the one where I am overruling the corpus
  rather than extending it — see below.
- **No query method on `MemberCompletionLog`.** Whatever else changes, that stays. Add the composed
  view; leave the log off the wire.
- **No "see everything" button on this screen.** Not refused on principle — an export is
  [a live and good idea](../backlog/IDEA-PLATFORM-a-child-can-leave-with-her-own-history.md) — but it
  is a different surface, with a different reader, and it should not arrive as a link at the bottom
  of a list whose whole design is that it has a fixed frame.
- **No marking of which entries were «ikke i dag».** D10:87 already forbids the surface; naming it
  here because "greyed out in the history so she can see her own choices" sounds like autonomy
  support and is a decline count with a nicer word.

---

## The neurodivergence research, specifically

The user asked directly whether `NEURODIVERGENCE.md` is being used. It is, and this question is one
where it is load-bearing in both directions — it supplies the decisive argument and it is also the
document I am partly overruling. Both halves are set out so a reader can check the borrowing.

**What it settles.** §6.4:1720-1728 — *"Any trend chart about a person"* — is the binding constraint,
and it is broader than D3. D3 forbids a score; §6.4 forbids the *shape*, including versions with no
numbers in them. It supplies the mechanism (baseline → deviation → argument) and the second reason
that is easy to skip past: the signal is **wrong**, because §1.5:250-252's *loss of skills* renders as
a decline in effort. §1.2 adds that under AuDHD day-to-day capacity is not predictable from yesterday
at all, which makes a seven-cell grid a picture of seven dice rolls presented as a pattern.

**What it supplies positively.** §2.4:532-537 and §2.5:544 together are why the answer is a list
rather than nothing. *"Default on what is a record. Default off what is a demand."* A count-capped
list of completed work is a record in the strict sense §2.4 uses — nothing about it can be taken away
and nothing about it is a standing daily obligation. A week strip is a demand: seven cells that will
be there tomorrow whether or not anything goes in them. §1.7:295-315 (Buckle et al., autistic inertia,
[CBPR]) supplies the phrase §3.8:861-862 makes the design out of — an un-actioned card is *"a standing
accusation"* — and an empty cell in a grid on her own profile is the same object, made permanent for
six days instead of one.

**What it says about phrasing, which decides the heading.** §3.1:563-575 gives four ordered rules;
rule 1 is *"Describe the world, not the person. No second person."* and rule 3 is *"Record, not
verdict."* «Gjort» — one word, no person, no verb in the command form, no count — satisfies both, and
it is the existing heading `progression.profile.doneToday` with «i dag» removed. English `"Done"`.
⚠️ §8:1894 rates the Norwegian strings in that document **low confidence** — *"A native ear. Every NO
string here should be read out loud by an adult in the household before it ships"* — so treat
«Gjort» as a proposal for that reading, not as a settled string.

**Where I am overruling it, and on what grounds.** §4.18:1469 and §3.8:887 both say to keep the dots
and to move the fractions to the parent's view. I reject both halves:

- *Keep the dots* fails on computability, not on values. §4.18 assumes a denominator that
  `Board.cs:109-144` cannot produce for any past day, and it was written before `Chores/Decline`
  existed, so the ◐ it endorses now also renders a set-aside that D10 guarantees is free. The
  research asked for the decline (D10's own header cites §2.4, §3.8, §5.3); the decline is what
  invalidates the dot. This is the corpus being overtaken by its own recommendation.
- *Put the numbers on the parent's view* **contradicts the same document twice.** §6.4:1720 bans
  completion rate over time with no surface qualifier at all, and §6.13:1789-1793 bans, by name, *"A
  compliance, cooperation or effort score for a parent's eyes… Named here because someone will
  propose it, in good faith, as 'just for me to keep an eye on things'."* A per-weekday completion
  fraction on a parent screen is that sentence's referent. §6.13 is the more specific and more
  emphatic statement and it should win. **`NEURODIVERGENCE.md` is internally inconsistent here** and
  the two half-sentences at §4.18:1469-1470 and §3.8:887 are the ones to correct.

**Where I decline to borrow its authority.** §8 is the confidence ledger and **the week strip is not
in it.** The document is confident about dropping the fractions and simply silent on whether the dots
survive. So on the half I am overturning, I have no confidence rating to lean on and I am not
claiming one: the computability finding is mine, from reading `Board.cs`, and it is unverified by
execution like everything else here. The parts I am leaning on hardest — §6.4 and §6.13 — are tagged
**[EXT]** by §0:50 (*"The design recommendations in §3–§6 are all [EXT] unless they say otherwise"*),
which means argument, not evidence. The *evidence* underneath them is §1.5's Raymaker et al. (2020)
[CBPR] on burnout and loss of skills, and §2.2's Deci, Koestner & Ryan (1999) [PR] on surveillance and
comparison as the controlling features of a reward. Those are strong; the step from them to "no dot
row" is reasoning, and it is mine to defend.

**One thing the research would want that this does not deliver.** §3.9:912-922 designs the capacity
signal — «rolig dag», two states, never prompted — and a member who had a quiet day would, under the
recommendation, see nothing on her profile marking it as different from a day she simply did not use
the app. That is correct as far as it goes (§3.9:921 makes the state *"queryable only for today"*),
but it is worth naming that the recommendation offers no place where a low week is *acknowledged*
rather than merely not-counted. I do not think a screen can do that job — §1.7:322-328 argues the
thing that helps is another person and the thing software is best at is pressure — but a reader who
disagrees with me will disagree here, and this is the sentence to disagree with.

---

## Corrections the corpus needs

Found while reading, all outside this report's remit to fix, none touched:

| File | What is wrong |
|---|---|
| `Planning/design/UX.md:357` and `:612` | Both link to `../Decisions/DECIDED-D3-nothing-may-decrease.md`. **That file does not exist** — D3 is `DECIDED-D3-no-punishments-scores-or-leaderboards.md`. Two dead links, one of them in the very paragraph that poses this question. |
| `Planning/design/NEURODIVERGENCE.md:1469-1470` and `:887` | "Keep the dots" is not computable (`Board.cs:109-144`) and now prices a D10 decline; "keep the numbers on the parent's view" contradicts §6.4 and §6.13 of the same document. |
| `Source/Varde/Progression/Standing/CompletionLog.cs:30-66` | The `<remarks>` explain the projection split at length and say nothing about why the model has no query method. `UX.md:362` calls that absence deliberate, `ProfilePage.tsx:22` calls it *"a real limit"*, and a backlog record treats it as a gap. The reason belongs in the file, per `documentation.md`'s *"Write the reasoning where the reader will hit the trap"*. |

---

## What I did not check

- **No gate was run.** No `dotnet build`, no `dotnet test`, no `yarn compile / lint / test / build`,
  no `scripts/smoke.sh`, no browser. Nothing in this report is verified by execution.
- **No mutation.** Every *"nothing does X"* here is reading, which `general.md` correctly rates below
  planting the defect and watching the gate go red.
- **Projection ordering is assumed, not proven.** Whether `[ChildrenFrom]` appends in stream order is
  the one load-bearing implementation claim I could not settle by reading alone, and the
  recommendation's "newest first" depends on it.
- **I did not read** `NEURODIVERGENCE.md` §1.1, §1.3, §1.4, §1.8-1.10, §3.2-3.7, §3.10, §3.11, §4.1-4.17,
  §5.1-5.7 or §7 in full; `UX.md` §1-3.3, §3.5-4.3 or §7; `HOUSEHOLD.md`, `ROUTINES.md`, `CALENDAR.md`,
  `KITCHEN.md`, `NOTIFICATIONS.md` or `NAMING.md` at all; D2, D4-D9 or D12-D16; and none of the
  hash-named agent reports.
- **I did not check whether another agent is currently changing** `Progression/Profile/` or `UX.md`.
  `SESSION_HANDOVER.md:79` lists this as one of three open product questions as of this morning; if
  §3.4 has moved since, the line numbers in this report have moved with it.
