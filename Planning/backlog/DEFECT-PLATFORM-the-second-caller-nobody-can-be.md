# The second caller nobody can be

🟠 **Reachability is per role and per shape, not per command.** A validator that admits two callers
needs two screens. Fourteen validators in this tree admit more than one, seven of them have a screen
for exactly one — and the missing one is the *helping* caller every time.

> ✅ **The 🔴 row in this file was settled on 2026-08-11 — read
> [*Settled: the inbox query*](#settled-2026-08-11--the-inbox-query-and-three-more-with-it) at the
> bottom before acting on the query section.** The audit was right, the request was made, and four
> queries are now guarded. **The reading was also incomplete in the direction that matters**: the
> file called `Notifications/Inbox.ForMember` the single 🔴 and put
> `Household/Members/Preferences.ForMember` at 🟡 for saying the same thing. There was a **third**
> query with the identical defect — `Notifications/Preferences.ForMember`, one folder from the one
> that was flagged — and it was missed because it was never read: the tier table classifies the
> queries it looked at, and nothing recorded which of the 57 were looked at at all.

> ## ✅ Closed on 2026-08-11: the board half. Two of the seven rows.
>
> `Chores/Decline` and `Chores/Complete` now have a screen for their second caller —
> **`/parent/helping/:memberId`**, reached by tapping a member on `/parent/family`. The audit's two
> board rows are closed; the notifications three and the routines two are **not**, and the
> recommendation on them is at the end of this file rather than in the tables above, which are left
> exactly as the audit wrote them.
>
> **What was found that the audit could not see, because the audit ran nothing:**
>
> - **The backend was already finished.** Both validators, both messages, and **all four** guard
>   specs existed at `20588e4` — `and_a_parent_clears_it_on_a_childs_behalf`,
>   `and_a_sibling_tries_to_clear_someone_elses_board`,
>   `and_a_parent_completes_it_on_a_childs_behalf`, `and_a_child_claims_a_chore_someone_else_did`.
>   **No C# was written to close these rows.** The whole gap was one `.tsx` and a route.
> - **All four were proved failable by mutation**, which nothing had done before: dropping
>   `|| session.IsParent` from both validators turned exactly the two on-behalf specs red (5 facts);
>   widening both rules to a tautology turned exactly the two sibling specs red (4 facts). Both
>   restored by hand; `git diff` clean afterwards.
> - **The sibling refusal was then driven live**, which is stronger than the specs and was the one
>   thing the audit most wanted. Mamma added a Child called Sondre; signed in as Sondre,
>   `/parent/helping/<emily>` drew the shell's refusal, and `POST /api/chores/decline` and
>   `/api/chores/complete` naming Emily both answered **400 «Den oppgaven står på tavla til noen
>   andre»** — the localized `Decline_MustBeOwnBoard` / `Complete_MustBeOwnChore`. ⚠️ **With a
>   known-positive control**: the identical POST on Sondre's *own* board answered **200
>   `isSuccess: true`**, so the refusals are the ownership rule rather than a broken session.
> - ⚠️ **The first attempt at that test proved nothing and looked like it had.** It added the sibling
>   with `role: 2`, which is **Parent**, not Child; and it tried to read Emily's id from
>   `AllMembers`, which is `ISubject` — so `fetch` got the 202-with-an-empty-envelope this corpus
>   warns about, `memberId` came out `undefined`, and both commands answered **400 "The value is
>   required."** on `ChoreId`. Two refusals, both real, neither the rule under test. **Asserting on
>   the message is what caught it.** `Board.ForMember` is an ordinary query and *can* be read by
>   `fetch`; `AllMembers` cannot.
> - **`Board.ForMember` needed no session guard, and adding one would have been wrong.** Its remarks
>   say openly that anyone in the household may read anyone's board, and the run confirms it: Sondre
>   read Emily's seven rows with a 200. Reading is shared by decision; **subtracting** is what the two
>   validators gate. That is the correct seam, and it is why a sibling with a URL can look at a board
>   and change nothing on it.
>
> **What the new screen is, in the terms `general.md` asks for.** Screen: `/parent/helping/:memberId`,
> titled «Tavla til Emily i dag». Controls: «Ikke i dag» and «Gjort», one pair per card. Human: a
> **Parent or Administrator**, on a phone or the wall tablet, on a day when the person whose board it
> is cannot pick up a tablet. Walked in Norwegian, in Chrome: Pappa signed in → `/parent/family` →
> tapped «Hjelp Emily i dag» → declined «Dekke bordet» → the card left the helping board → Emily
> signed in on her own board and **the card was gone**.
>
> **D18's mechanical test, applied to the finished screen.** Numbers rendered: `44, 10, 25, 10, 20,
> 5`. The five card figures are xp and kroner, which is what `ChoreCard` already prints for the child
> herself — excluded by D18's own carve-out. `44` is `AppShell`'s unread-inbox badge on the Home
> pill, which is shell chrome on all twelve parent screens and says nothing about Emily. **Numbers
> contributed by the helping surface itself: zero.** `for_helpingBoardState/` pins it structurally,
> and both halves were proved failable: planting `count: standing.length` on the board turned two
> specs red, and a derived number on a card turned two more.
>
> **Two departures from "today's cards, exactly as she sees them", both deliberate, both arguable.**
> The screen draws only the **due** band — no finished cards and no locked teasers. Neither can be
> *reduced*, so neither control means anything on them, and a band that can only be read is the
> monitoring surface arriving through the one door D18's controls-are-the-guard rule does not cover.
> It also does not read her `BoardCap`: a cap is how much of her own day *she* wants to look at, a
> helper clearing a board needs all of it, and reading another member's `Preferences.ForMember` would
> exercise the very query this file grades 🟡 for stating a rule it does not enforce. **If the owner
> wants the done band, it is one line — the reverse is not**, which is why it went in this way round.
>
> ### 🟠 Found while driving it: `/parent/family` collapsed every member's name to two pixels
>
> Older than this work and unrelated to it, but it lands squarely on the path D18 describes as
> *"reached by tapping her"*. `FamilyView`'s grid was `sm:grid-cols-2 xl:grid-cols-3`, and `xl:` reads
> the **viewport** while the grid sits in a container `PageShell variant='phone'` caps at `38rem`.
> `phone` is the default surface, so an ordinary 1280 px laptop fired `xl:` and laid the cards out at
> **192 px** each. Measured, five members, at four widths:
>
> | Viewport | Columns | Name width |
> |---|---|---|
> | 1280 | `192px 192px 192px` | **2 px**, every member |
> | 1100 | `296px 296px` | 52–76 px |
> | 900 | `296px 296px` | 52–76 px |
> | 700 | `296px 296px` | 52–76 px |
>
> Two things follow, and both are now in the tree. The helping control carries the member's **name in
> its visible label** rather than only in an `aria-label`, so it says whose day it opens whatever the
> card above it manages to draw — and the visible and spoken names are then one string, which is what
> voice control wants. And the third column is gone: `sm:grid-cols-2`, measured back to 296 px at
> 1280.
>
> ⚠️ **That second half is the conservative fix, not the right one.** `desktop` (72rem) and `wall`
> (100%) both have room for three cards and now draw two. The right fix is a **container query** —
> Tailwind v4 supports them and **this repository uses them nowhere**, so introducing one is a
> design-system decision rather than a bug fix, and it belongs to whoever owns `Components/`. The
> same viewport-versus-container mismatch will be sitting in every other grid inside a `phone`
> column; nobody has looked.

Audited **2026-08-11** at commit **`5e9f8a3`**, against every `[Command]` and every static query
method in `Source/Varde`. This is the sweep proposed as §8.3 of
[`../agent-reports/2026-08-11-the-day-somebody-is-ill.md`](../agent-reports/2026-08-11-the-day-somebody-is-ill.md).

⚠️ **Established by reading and grepping. Nothing here was verified by running the app** — no build,
no `dotnet test`, no `yarn`, no browser, no stack. Six agents were building in worktrees off this
checkout while it ran, and several were running the application, so a build here would have measured
their trees rather than this one. Every claim below is *"the code says A"*, never *"the app does A"*.
Anything those agents land afterwards changes the answer without changing this file — check the
commit before trusting a ✅.

## What this axis is, and why the standing audit cannot see it

[`DEFECT-PLATFORM-commands-nobody-can-reach.md`](DEFECT-PLATFORM-commands-nobody-can-reach.md) asks
one question of each command: **does a `.tsx` import this proxy?** That is answered *yes* the moment
any caller exists. A command with two authorized callers and one wired screen is therefore recorded
as closed, and the audit is correct by its own method.

`Chores/Decline` is the worked example. Its validator (`Decline.cs:108-110`) accepts
`session.Is(memberId) || session.IsParent`, and its own `<remarks>` at `:95-99` call the second
branch the point of the feature:

> Own board, or a parent's on a child's behalf — the same rule `Chores/Complete` uses, and
> deliberately so. A parent clearing a child's board on a hard day is the app doing its job: it
> removes the demand without the child having to pick up a tablet to do it, which is exactly the
> help a low-capacity day needs.

`BoardPage.tsx:108` reads `useSignedInMember()`, `:113` assigns `const memberId = member.memberId`,
and `:245` and `:302` send that and nothing else. `Board.ForMember` has two callers in the tree —
`BoardPage.tsx:114` and `ProfilePage.tsx:59` — and both read the signed-in member. **So the one path
that asks nothing of the person who cannot act is the one path nobody can walk**, and
`DEFECT-PLATFORM-commands-nobody-can-reach.md:162` lists `Decline` as ✅ reachable by any member.

The general shape: **the second admitted caller is almost always the helping one.** A parent acting
for a child who cannot, an adult completing on behalf of a seven-year-old. So the shape that
reliably goes missing is the accessibility path, and it goes missing invisibly — the command is
built, specced, proxied, authorized, documented as important, and closed in the audit.

## How each instrument was proved before any absence was believed

A grep that has not been shown to match is decoration. Every claim of the form *"nothing does X"*
below rests on a pattern that found a known positive first.

| Instrument | Known positive it had to find | Result |
|---|---|---|
| `grep -rn 'IsParent\|session\.Is('` over `.cs`, specs excluded | `Decline.cs:109`, the case this audit exists for | found it, and 13 others — the complete disjunction list below |
| Import-path resolver (every relative import in every non-generated `.ts`/`.tsx` resolved to an absolute path and matched against the generated proxies) | `Chores/Decline` → `BoardPage.tsx:21` | found it, and callers for 47 of 49 commands |
| The same resolver, as an *absence* claim | `Rewards/Claim`, the one documented deliberate absence | returned empty for `Claim` and for nothing else it should have found |
| `grep -rn '\.memberId\s*=' --include='*.tsx'` | `PayoutQueuePage.tsx:69`, `payOut.memberId = Guid.parse(line.memberId)` — the one assignment in the tree that is genuinely somebody else's | found it, and nine others, all `useSignedInMember()` |
| *"this query does not read the session"* | `Profile.ForMember` (`Profile.cs:155-159`) takes `IMemberSession` | flagged exactly that one across all 56 query methods, and no other |
| *"this screen has no controls"* | `BoardView.tsx` — 19 hits for `onClick\|Button\|navigate` | 19 against `BoardView`, **0** against `FamilyView.tsx` on two independent patterns |

⚠️ **Callers were matched by import path, never by type name.** Two slices are called `Set`, two
`Complete`, two `Add`, two `Clear`, two `Retire`, two `Withdraw`, two `Register` and two `Define`.

## Every validator that admits more than one caller

Fourteen. The recurring form is `session.Is(memberId) || session.IsParent`; the Calendar four read
the owner off the entry instead, and `Routines/Rehearsal` off the routine.

| Command | Admitted caller 1 — screen · control · human | Admitted caller 2 — screen · control · human |
|---|---|---|
| `Chores/Complete` | ✅ `/` the board · *done* on a card (`BoardPage.tsx:245`) · **the member herself** | ❌ **none.** `Complete.cs:41-44` documents this case in as many words: *"a parent legitimately completes on behalf of a young child who is not holding the tablet"* |
| `Chores/Decline` | ✅ `/` the board · «Ikke i dag» (`BoardPage.tsx:302`) · **the member herself** | ❌ **none.** The costliest one — see the quote above |
| `Notifications/MarkRead` | ✅ `/house/inbox` · clear a group (`InboxPage.tsx:85`) · **the member herself** | ❌ none |
| `Notifications/MarkAllRead` | ✅ `/house/inbox` · clear everything (`InboxPage.tsx:119`) · **the member herself** | ❌ none |
| `Notifications/Preferences/Set` | ✅ `/house/inbox/settings` · a switch per kind (`NotificationSettingsPage.tsx:124`) · **the member herself** | ❌ none |
| `Routines/CompleteStep` | ✅ `/house/routines` · tick a step (`RoutineTodayPage.tsx:110`) · **the member herself** | ❌ none |
| `Routines/UndoStep` | ✅ `/house/routines` · untick (`RoutineTodayPage.tsx:142`) · **the member herself** | ❌ none |
| `Household/Members/Preferences/Set` | ✅ `/progress` · the switches (`MemberPreferencesCard.tsx:102`, mounted from `ProfilePage.tsx:256`) · **the member herself** | ❌ none — **and deliberately**, see *The deliberate absences* |
| `Rewards/Claim` | ❌ none — **deliberate**, D8 | ❌ none — the same deliberate decision covers both |
| `Routines/Rehearsal` | ✅ `/house/routines` · *Walk through it out loud* (`RoutineTodayPage.tsx:236`) · **the plan's owner** | ✅ `/parent/routineplans` · *rehearse* on a routine row (`RoutineCatalogPage.tsx:108`, any routine in the catalogue) · **a Parent** |
| `Calendar/Events/Reschedule` | ✅ `/house/calendar/:eventId` · *move* (`EventDetailView.tsx:226`) · **the entry's owner** | ✅ the same control, ungated in the view · **a Parent, on anybody's entry** |
| `Calendar/Events/Recur` | ✅ the same screen · *repeat* (`:234`) · **the entry's owner** | ✅ the same control · **a Parent** |
| `Calendar/Events/Cancel` | ✅ the same screen · confirm-then-cancel (`:196`) · **the entry's owner** | ✅ the same control · **a Parent** |
| `Calendar/Events/Schedule` | ✅ `/house/calendar` · *plus* on a day → *"mine"* (`ScheduleEventSheet.tsx:164`) · **any member, for herself** | ⚠️ **partial.** *"the whole house"* is offered and works for a Parent. **A parent scheduling for a named child has no control**: `ownerOptions` at `:199-202` is exactly two values, `household` and `mine` |

**Four of the fourteen have both shapes reachable, and they are worth reading as the pattern to
copy.** The three Calendar edit commands work because the control lives on the *entry's* screen and
is not gated in the browser at all — the server answers, and `EventDetailView` renders the refusal.
`Routines/Rehearsal` works because the parent's own screen (`/parent/routineplans`) lists **every**
routine and sends its id, so the second caller falls out of a screen that already exists. Neither
needed a new surface; both needed the parent's existing screen to name somebody else.

### The one case where a control can only ever fail, and it is deliberate

`Calendar/Events/Schedule` offers *"the whole house"* to a child, and
`ScheduleValidator` (`Schedule.cs:98-104`) refuses it — `session.IsParent ||
(command.Owner is not null && session.Is(command.Owner))` is false for a child sending
`Guid.empty`. That is written down on both sides. The validator:

> The ownership rule, and the only place a child is told no. A parent may schedule for anybody,
> including the household as a whole; a child may schedule only for herself.

and the sheet (`ScheduleEventSheet.tsx:54-58`):

> this form offers both choices and renders whatever the server says back. It does not decide who
> may do what, and must not learn to.

**Not a defect**, and the opposite of the *"two buttons that can only ever fail"* warning in the
standing audit: this refusal is authored copy, localized, and arrives in the household's language.
It is recorded here only because `DEFECT-PLATFORM-commands-nobody-can-reach.md:181` calls this
command *"✅ any member"*, which is two-thirds of the truth.

## Commands where the member named is a term rather than an actor

These name a `MemberId` and correctly carry **no** ownership rule, so they admit one caller shape
each and all of them are wired. `Chores/Amend` says why, at `Amend.cs:200-207`, and it is the
sharpest statement of the distinction in the tree:

> **There is no ownership rule here even though the command names a member**, and the absence is
> deliberate rather than an oversight of the rule that pairs `[Roles]` with a `session.Is(...)`
> check. That pairing is for a member acting *on* another member — a child completing a sibling's
> chore. `Amend.AssignedTo` is not an actor: it is one of the terms being authored.

| Command | Member property | Roles | Where somebody else's id is supplied |
|---|---|---|---|
| `Chores/Define` · `Chores/Amend` | `AssignedTo` | Parent, Admin | `/parent/chores` — `DefineChoreDialog`, `AmendChoreDialog` |
| `Rewards/PayOut` | `MemberId` (the settler is `Provide(IMemberSession)`, `PayOut.cs:61`) | Parent, Admin | `/parent/payouts` — `PayoutQueuePage.tsx:69` |
| `Rewards/Catalog/Offer` | `AvailableTo` | Parent, Admin | `/parent/rewards` — `OfferRewardDialog` |
| `Planning/Tasks/Add` | `Owner` | Child, Parent, Admin | `/house/tasks` — `AddTaskSheet.tsx:129`, a member picker open to everyone |
| `Planning/Tasks/Reassign` | `Owner` | Parent, Admin | `/parent/tasks` — `ReassignTaskSheet.tsx:57` |
| `Routines/Define` | `BelongsTo` | Parent, Admin | `/parent/routineplans` — `RoutineEditor` |
| `Household/Members/SetPin` | `MemberId` | Admin | `/parent/household` — `HouseholdView.tsx:167` → `SetPinSheet` |

**This is the taxonomy the next run needs**, and it is why the sweep cannot be done by grepping for
`MemberId` on a command: a member id in a payload is either an **actor** — two admitted shapes, and
an ownership rule to prove it — or a **term** — one shape, no rule, and no second screen owed.

## The deliberate absences, kept out of the defect list

Losing a considered decision into a defect list is how it gets "fixed".

**`Rewards/Claim` — no caller at all, on purpose.** `ShowcasePage.tsx:33-34`, re-read today:

> Read-only by design. Claiming a reward is a conversation with a parent that happens in the
> kitchen; this screen is the thing she brings to it.

Consistent with [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md). This covers **both**
admitted callers, not one: the decision is that no screen claims a reward, so a parent claiming on a
child's behalf is absent for the same reason the child's own control is. Unchanged from the standing
audit and still correct.

**`Household/Members/Preferences/Set` — the parent's path is the child's screen.**
`MemberPreferencesCard.tsx:47-59` argues the placement at length, and the last sentence is the one
that matters here:

> A parent can still change a child's, because the validator says so — but through the child's own
> screen, in front of her, rather than out of a console she never sees.

⚠️ **Read literally, that describes a session that is the child's** — so the `|| session.IsParent`
branch never fires on that path, and the branch really is unreachable from any screen. The *help* is
reachable and the *branch* is not. That is a considered answer rather than a gap, and the reason is
better than the mechanism: an opt-out somebody has to ask a parent for is not an opt-out. **Do not
build a parent-side preferences console to "close" this row.** If anything is owed here it is one
sentence in the validator's `<remarks>` saying the second branch exists for the API and not for a
screen.

## The queries: a different mechanism, and one rule that is documented and not implemented

56 static query methods. **Sixteen take a `MemberId` parameter**, so each admits "any signed-in
member, asking about any member". And queries have no validator — `[Roles]` is the whole gate.

**Exactly one query in the tree reads `IMemberSession`:** `Progression/Profile.ForMember`
(`Profile.cs:155-159`), and its `<remarks>` state the rule precisely —

> the parameter names whose profile is wanted, and only the session can say whose eyes are on it. A
> parent opening a child's profile through this query still sees what the household owes her.

— which is about *presentation*, not access. So for the other fifteen, **who is admitted is the
`[Roles]` array and nothing else**. Three tiers fall out, and only the third is a defect:

| Tier | Queries | Status |
|---|---|---|
| Says openly that anyone may read anyone | `Chores/Board.ForMember` (`Board.cs:113-117`, *"Anyone in the household can read anyone's board… a board carries no credential and no money balance"*), `Rewards/Showcase.ForMember` (`Showcase.cs:101`, *"as with the board"*, with the sibling-comparison argument spelled out) | ✅ deliberate, quoted, matches the code |
| States a narrower rule with no mechanism behind it | `Household/Members/Preferences.ForMember` (`Preferences.cs:268`, *"Own settings, or a parent reading a child's"*) — no session parameter | 🟡 prose describing an intention. Milder: preferences carry no balance and no credential |
| States a narrower rule **and claims it is enforced** | `Notifications/Inbox.ForMember` (`Inbox.cs:76-79`) | 🔴 see below |

### 🔴 `Notifications/Inbox.ForMember` documents a session rule that its signature cannot implement

`Inbox.cs:76-79`:

> Own inbox, or a parent reading a child's — **enforced by the same session rule the commands use**,
> rather than by the role gate alone, because one child must not read another's. The role gate here
> only keeps the route off the public internet; `Notified.Reaches` is what actually decides what any
> given reader can see.

The method at `:82` is `ForMember(MemberId memberId, IReadModels readModels)`. There is no
`IMemberSession`. `reader` at `:92` is looked up from the **parameter**, so
`Notified.Reaches(kind, log.Id, memberId, reader.Role)` at `:117` computes *that member's* inbox
correctly and hands it to whoever asked for it. `UnreadNotifications.CountForMember` (`:173`) and
`Notifications/Digest.ForMember` (`Digest.cs:83`) both compose from it and inherit the same reach.

This is invariant 3 in [`../../.ai/rules/general.md`](../../.ai/rules/general.md) — *a member id may
arrive in a payload as the target, never as the authorization* — and a query parameter is a payload.
The command half of the same slice is guarded and specced:
`Notifications/MarkRead/when_marking_a_notification_read/and_it_belongs_to_another_childs_inbox.cs`
exists and asserts the refusal. **There is no equivalent spec on the query**, and
`for_MemberInbox/when_composing_an_inbox/and_a_sibling_hears_nothing_about_it.cs` is not it — that
spec calls `MemberInbox.ForMember(_oskar, …)` directly and proves the *audience* rule, which is a
different question.

⚠️ **Not verified by running.** No request was made, nothing was mutated. What is established is
that the method takes no session, that no parameter binder or endpoint filter supplying one exists
anywhere in `Source/`, and that `Profile.ForMember` takes `IMemberSession` explicitly — which would
be redundant if the framework injected identity into `MemberId` parameters. **Settle it by mutation
before fixing it**: sign in as one child and request another member's inbox.

> ✅ **Settled exactly that way on 2026-08-11, and the audit was right.** The request was made, and
> the answer to it is at the bottom of this file. Recording the outcome beside the prediction rather
> than editing the prediction away: this is the paragraph that got the next agent to run the check
> instead of trusting the reading, and it worked.

## List one — absences fixable without a new decision

Each of these needs a control on a screen that already exists, and none of them renders anything new
about a child to an adult.

| # | What | Where it goes | What the absence costs |
|---|---|---|---|
| 1 | `Notifications/Inbox.ForMember` takes no session | `Inbox.cs:82` — add `IMemberSession`, refuse unless `session.Is(memberId) \|\| session.IsParent`, and spec it the way `MarkRead` is specced | A child can read a sibling's inbox and badge over HTTP. The doc already says this is refused, so nobody will look |
| 2 | `Household/Members/Preferences.ForMember` states a rule it does not enforce | `Preferences.cs:268` — either the same session rule, or reword the remark to match the code | A sentence that reads as a guarantee. Lower stakes than 1; the cost is that the *next* reader trusts it |
| 3 | `Calendar/Events/Schedule` cannot name a child as owner | `ScheduleEventSheet.tsx:199-202` — a third owner option, drawn only when `isParent(member.role)`, filled from `AllMembers` | A parent writing down Emily's football training has to sign in as Emily. `Household/Members/Listing/MemberPicker.tsx` already exists and eight screens already read `AllMembers` |
| 4 | `Routines/CompleteStep` · `UndoStep` have no on-behalf path | The same decision as row 3 of list two — a parent's routine screen already exists at `/parent/routineplans`, and `Rehearsal` already reaches the second caller from it | A parent walking a child through a morning cannot tick the steps on their own phone |
| 5 | `/parent/family` has no controls of any kind | `FamilyView.tsx` takes `profiles` and `isLoading` and nothing else — **0 hits** for `onClick`, `Button`, `navigate`, `<button`, `href`, against 19 in `BoardView.tsx` | Not a defect on its own. It is the structural reason every row in list two has nowhere to go: the one screen where a parent sees every member is a display |

Rows 3 and 4 are listed here rather than in list two because neither renders a child's *state* to an
adult — one writes a calendar entry, the other ticks a step in a plan the parent authored.

## List two — absences whose fix requires a decision from the owner

These are requests for a ruling, not designs. Each needs a surface on which an adult looks at
something belonging to a child, and that is the seam
[`../NEXT-WAVE.md`](../NEXT-WAVE.md) §2.2–2.3 and
[`../agent-reports/2026-08-11-the-day-somebody-is-ill.md`](../agent-reports/2026-08-11-the-day-somebody-is-ill.md)
§7.1 have deliberately left open.

**1. May a parent clear or complete a child's board?** — `Chores/Decline`, `Chores/Complete`.

The backend has already answered *yes* twice: the validators admit it, and `Board.ForMember`'s
`<remarks>` say *"Anyone in the household can read anyone's board"* — so **no authorization decision
is outstanding, only a rendering one**. What is outstanding is whether Varde should have a place
where an adult looks at a child's board at all. `NEXT-WAVE.md:235-236` refuses *"any parent-facing
view of how a child is doing"* and predicts it will be proposed *"the day the parent home exists, in
good faith, as 'just so I can keep an eye on things.'"* A screen showing six cards is one CSS change
from showing which are done, and `BoardEntry.IsDone` is already on the wire.

The two candidates are priced against each other in the illness report §7.1 and this audit does not
pick between them: a parent-side board page shaped as an *action surface* (decline controls, no
done/not-done colouring, no count, no history, one member on the page), or a single control on a
member's row in `FamilyView` — *«Tøm tavla i dag»* — that fans out one `Decline` per due chore
without ever rendering the board. The second is strictly less code and strictly less surface. It is
also blunter, and it cannot express *complete*, which is the other half of this row.

⚠️ **`Chores/Complete` is the harder half and should be decided separately.** A parent completing on
a child's behalf writes experience, kroner and a level onto the child's stream. `Complete.cs:41-44`
authorizes it in as many words, and nothing in the corpus rules on whether a completion a child did
not tap should look identical to one she did — `ChoreCompleted` carries no notion of who tapped, by
design, and adding one is a partial-credit surface arriving by the back door.

**2. Does per-member absence exist?** Two files reason well and have never met:
[`../design/PERIODS.md:125-127`](../design/PERIODS.md) refuses per-member periods —
*"modelling it produces a per-member absence record — which is an excuse note, and an excuse note is
a compliance surface with a kind face"* — while
[`IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md`](IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md)
proposes `Household/Members/Away`, two dates and no history. **They cannot both be built.** This
audit adds one input the two files do not have: if the answer is *"the household needs a way to
clear one person's demands for one day"* rather than *"a fact about where a person is"*, then row 1
above is the entire feature and `Household/Members/Away` should be marked deferred with that
reasoning attached, rather than left looking merely unbuilt.

**3. May a parent operate a child's routine and inbox from their own device?** —
`Routines/CompleteStep`, `UndoStep`, `Notifications/MarkRead`, `MarkAllRead`,
`Notifications/Preferences/Set`.

Weaker than row 1 and it needs the same ruling one level down, because each needs a screen showing a
named child's morning, or her unread notices, to an adult. The routine pair is the one worth taking
first — `Rehearsal` already reaches its second caller from `/parent/routineplans`, so the precedent
and the screen both exist. The notification three are the ones to take last: an inbox is the closest
thing in this app to a record of what somebody has been told, and a parent-side view of it is
adjacent to the refusal in `NEXT-WAVE.md:235-236` in a way the routine steps are not.

## The five rows left open, and what I think about each

Written on 2026-08-11 by the run that closed the board half. These are recommendations, not designs.

**`Routines/CompleteStep` · `UndoStep` — build it, and it is the smaller job.** This is list one row 4
and I agree with the audit's reading. A routine's steps were **authored by a parent** on
`/parent/routineplans`, `Routines/Rehearsal` already reaches its second caller from that same screen,
and ticking a step a parent wrote is not a claim about a child's day — it is bookkeeping on a plan the
adult made. It also carries no money and no experience, so unlike `Chores/Complete` there is nothing
consequential to mis-tap. The shape to copy is the one now in the tree: a per-member surface reached
by tapping the person, drawing only what can still be acted on.

**`Notifications/MarkRead` · `MarkAllRead` — do not build these.** ⚠️ **Marking somebody else's
notice read is not obviously help, and I think it is the one shape here that is actively harmful.**
Every other second caller *removes a demand*; this one removes a **record that a person was told
something**. A parent clearing Emily's inbox from their own phone is the app asserting that she has
seen a thing she has not seen, and nothing afterwards can distinguish that from her having read it —
`ReadReceipts` keeps one fact per notification and no notion of who marked it. The failure is silent
and permanent, and it points the wrong way: the person it protects is the one doing the clearing.

The counter-argument is real and I do not think it wins: an inbox of 44 unread notices is itself a
demand, and a child who cannot face it might genuinely want a parent to clear it. But that is an
argument for **the child having a "clear everything" control she can reach**, which she already has
at `/house/inbox`, not for an adult doing it out of sight. If the household wants the helping shape
anyway, the honest version is a control on **her** screen, tapped in front of her — the same answer
`MemberPreferencesCard` gives, for the same reason.

**`Notifications/Preferences/Set` — deliberately absent, and the audit is right.** Nothing to build.
D11 keeps the switches on the member's own screen; an opt-out somebody has to ask a parent for is not
an opt-out. Recorded here only so the next sweep does not "close" it.

**`Household/Members/Preferences/Set` — unchanged, and still deliberate.** Same reasoning.

## ⚠️ D18 is cited by this work and does not exist as a file

The brief that produced the screen above names
`Planning/Decisions/DECIDED-D18-helping-is-not-monitoring.md` as binding and quotes its ruling in
full. **There is no such file, and no `D17` either** — `Decisions/README.md`'s index stops at D16,
while `CONTINUOUS-SESSION-PROMPT.md:83` says *"D1–D17 are DECIDED"*. So one of the two is wrong and
the record for the decision this screen implements is not in the tree.

The work was done against the summary in the brief, which is detailed, internally consistent, and
consistent with D3, D10 and D11. **But a decision that exists only in a dispatch message is a
decision the next agent cannot read**, which is the failure mode this whole file is about, one level
up: the screen is now reachable and the reasoning that authorises it is not. Writing D18 — and
reconciling the index with the `D1–D17` claim — is owed, and it is deliberately not done here because
`Decisions/` was out of this run's scope.

## A note on method, since that is half the point

**The import-path audit and this one must both be run, and neither subsumes the other.**

| | `commands-nobody-can-reach.md` | This file |
|---|---|---|
| Asks | does a `.tsx` import this proxy, and can a person reach that screen | for each caller the validator admits, is there a screen |
| Unit | the command | the (command, admitted caller) pair |
| Finds | commands with no way in, and routes narrower than a `roles` array | commands whose helping caller has no way in |
| Blind to | a command with two admitted shapes and one wired screen — answers ✅ | a command with no caller at all — this file would call both shapes ❌ and never say the slice is unreachable |

Three method notes for the next run:

- **Run it by validator body, not by command name, and not by payload shape.** The disjunction is
  the signal. `grep -rn 'IsParent\|session\.Is('` over `.cs` with the spec folders excluded returns
  17 lines, of which 14 are validators, 2 are `MemberSession.cs` itself and 1 is the `<remarks>` in
  `Amend.cs` explaining why there is no rule.
- **Separate the actor from the term.** Eighteen commands name a member in their payload, and only
  ten of them name an *actor* — the other eight owe no second screen, and `Amend.cs:200-207` is the
  reference for telling them apart. Four more admit a second actor without naming a member at all:
  `Calendar/Events/Cancel`, `Recur`, `Reschedule` and `Routines/Rehearsal` read the owner off an
  injected read model, so a payload-shape search misses every one of them. 10 + 4 = the fourteen.
- **Ask the query half separately.** Commands carry ownership rules; queries do not, and only one
  query in 56 reads the session. So on the query side the question is not *"is the second caller
  reachable"* but *"is the second caller intended, and does the code say what the remarks say"* —
  which is what turned up the `Inbox.ForMember` row.

## What I did not check

- **Nothing was run.** No `dotnet build`, no `dotnet test`, no `yarn`, no `smoke.sh`, no
  `production-reachability.sh`, no browser, no container. Six agents were building in worktrees off
  this checkout and several were running the app; a build here would have measured their trees.
- **Nothing was proved by mutation.** The `Inbox.ForMember` finding in particular is a reading of a
  signature and a `<remarks>`, cross-checked against the one query that *does* take a session. It is
  *not verified*, not *proven*. One signed-in request settles it.
- **No browser confirmed a single ✅.** Every "reachable" row is a static claim about imports,
  renders and route tables. This method establishes *absence* well and *presence* only weakly — a
  control can be present, wired, routed and still invisible behind a fold or greyed by a form rule.
  [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md) was exactly that shape.
- **The Calendar three were not checked for the inverse.** `EventDetailView` draws *move*, *repeat*
  and *cancel* with no ownership gating, so a **child** looking at another member's entry sees three
  controls the server will refuse. `ScheduleEventSheet` argues that shape is correct on purpose
  (*"renders whatever the server says back"*); whether the same argument was made deliberately for
  the detail screen, or inherited by accident, I could not tell from the code.
- **The 40 queries that take no `MemberId`** were not read against their intent. They admit one
  caller shape by construction, so they are outside this axis — but several are `[Roles(Child,
  Parent, Administrator)]` on a parent-only screen, which is the *other* audit's open question.
- **Whether the seven ❌ rows are wanted at all.** This file establishes that the code admits a
  caller no screen supplies. It does not establish that the household wants that caller, and list
  two exists because for five of the seven I do not think that question is mine.
- **Whether other agents have landed callers since `5e9f8a3`.** Six were working while this ran.
  Re-running the enumeration costs minutes; re-running the reasoning does not.

---

## Settled 2026-08-11 — the inbox query, and three more with it

Worked at commit **`20588e4`**. Everything in this section **was run**: `dotnet build -c Debug` and
`-c Release` (0 warnings, 0 errors), `dotnet test` (1577 passed), `yarn compile`/`lint:ci`/`test`
(1178 passed)/`build`, three spec-level mutations, and **real signed-in HTTP requests against a
running stack on this project's own ports**. That is the difference between this section and the one
above it, and the section above it said so in advance.

### The prediction held, and the request is the evidence

Signed in as **Emily (Child, PIN 1234)** on the seeded development household and asked for
**Mamma's** inbox — `GET /api/notifications/inbox/for-member?memberId=<Mamma>`.

| Code | Answer to a Child asking for a Parent's inbox |
|---|---|
| Before (rule reinstated as a control, app rebuilt and restarted) | **HTTP 200**, `isSuccess: true`, `data.unreadCount: 45`, and Mamma's forty-five notices in full — chore titles, reward names, amounts, dates |
| After | **HTTP 500**, `isSuccess: false`, `hasExceptions: true`, **no `data` field at all**, message *"These notifications belong to another member of the household…"* |

The 45-notice response is the known-positive: it is what proves the request is an instrument rather
than a ritual. It was produced by reinstating the defect (`session.IsSignedIn` in place of the real
disjunction), rebuilding, restarting and issuing the identical request — not by reasoning about what
the old code would have done.

⚠️ **`curl` was the right client here and that is worth writing down**, because the standing warning
says it cannot read an observable query. These four are not observable: all four return
`Task<TReadModel>`, so they answer 200 with the whole envelope inline. The check is the **return
type**, not the module. `Household/Members/Listing.AllMembers` in the same tree returns
`ISubject<…>` and would have needed a browser.

### What was fixed

| Query | Was | Now |
|---|---|---|
| `Notifications/Inbox.MemberInbox.ForMember` | the 🔴 row above | takes `IMemberSession`, refuses unless `session.Is(memberId) \|\| session.IsParent` |
| `Notifications/Inbox.UnreadNotifications.CountForMember` | inherited the hole | guarded by composition — forwards the session, states no rule of its own |
| `Notifications/Digest.NotificationDigest.ForMember` | inherited the hole, **and is the query the inbox screen actually calls** | same |
| `Notifications/Preferences.MemberNotificationPreferences.ForMember` | **not in this file at all** | its own guard |

`MarkAllRead.Provide` composes the inbox too, so it carries the session as well. Its validator makes
the refusal unreachable on that path, which is the point rather than a redundancy: the read side now
asks the write side's question in the write side's words.

### The fourth one is the finding this file did not have

`Notifications/Preferences.MemberNotificationPreferences.ForMember` carried

> Own settings, or a parent reading a child's. A member's notification settings say nothing about
> anybody else and carry no balance, but they are still a personal choice rather than a household
> noticeboard.

with **no `IMemberSession` in the signature** — the same defect as the 🔴 row, in the same module,
one folder away. It is not in the tier table above, and the tier table is not wrong: it never
claimed to be a census. **A table that classifies what it examined, with no record of what it
examined, reads exactly like a table that classifies everything.** The next sweep should list all 57
query methods and mark each one, so an omission looks like an omission.

Two independent queries in one module asserting the same rule nobody had written is also the more
useful shape of the lesson: **a sentence about who may read something reads as a decision that was
made.** Whoever wrote the second had read the first and had no reason to doubt it.

### What a refused read returns, and why not an empty one

**A thrown `NotificationsBelongToAnotherMember`.** Weighed against the two quieter options and both
lose for the same reason:

- **An empty inbox** is a value these queries legitimately return — *"an empty inbox is the honest
  answer rather than a crash"* for an unknown member. Reusing it makes *"you may not see this"*
  indistinguishable from *"there is nothing to see"*, which is the class of defect this project was
  bitten by twice on 2026-08-11.
- **`null`** looks distinguishable in C# and is not on the wire. The generated proxy declares
  `readonly defaultValue: MemberInbox = {} as any`, so a null result reaches the browser as an object
  shaped like a real one with nothing in it. Verified by reading the generated `Profile.ts`, whose
  `ForMember` returns `MemberProfile?` and whose proxy is byte-identical in shape to a non-nullable
  one.

An exception cannot be mistaken for data by anything: Arc turns it into a query result with
`isSuccess: false` and **no `data` field**, which is what the transcript above shows.

⚠️ **The cost, stated plainly: the refusal answers HTTP 500.** Semantically it should be 403. Arc
maps any exception out of a query performer through `QueryResult.FromException`, and there is no
supported way for a query method to produce `QueryResult.Unauthorized` from inside. Not fixed here,
and the alternative is real but unproven:

> **`QueryValidator<T>` exists and is the mechanism Arc provides for this.** A validator declared
> against a type named `{ReadModel}{Query}Parameters` — e.g. `MemberInboxForMemberParameters` — is
> run by `Cratis.Arc.Queries.Filters.FluentValidationFilter` before the query, so a refusal would
> come back as `isValid: false` with a **localized** message, through exactly the channel
> `MarkReadValidator` already uses. There are **zero** `QueryValidator` in `Source/Varde` today, so
> this is an unproven pattern in this tree. It was not taken because it needs one validator per
> published query — four here — which reintroduces the copies the composition guard removes, and
> because a validator that silently fails to resolve its parameters type is precisely the defect
> being fixed. **If somebody takes it: keep the composition guard as the backstop, and prove each
> validator fires by mutation before believing it.**

### Every query method, classified — 57, not 56

The count above says 56. It is **57**, confirmed twice: an enumeration of every `[Roles]`/
`[AllowAnonymous]` attribute followed by a `public static` declaration, and independently by the
proxy generator's own `Found 52 commands and 57 queries` in the Release build log. The instrument was
proved on two controls before any absence was believed — it had to find `Profile.ForMember` **with**
a session (the known positive) and `Inbox.ForMember` **without** one (the known defect). It found
both, and exactly one query with a session across all 57.

| Class | Count | Queries |
|---|---|---|
| Guarded by the session | 5 | the four fixed above, plus `Progression/Profile.ForMember` — whose session decides *presentation* (`Tally.AsSeenBy`), not access |
| **Personal, unguarded, documents a rule it does not have** | **1** | `Household/Members/Preferences.ForMember` — **left alone deliberately, see below** |
| Personal-shaped, open, and the code says so in its own `<remarks>` | 10 | `Chores/Board.ForMember`, `Rewards/Showcase.ForMember`, `Routines/Today.ForMember`, `Planning/Tasks/Board.ForMember` and `.ForHousehold`, `Calendar/Week.ForMember`, `Calendar/Agenda.ForMember`, `Calendar/Day.TodayForMember` and `.ForMemberOn`, `Calendar/Upcoming.ForMember` |
| Takes a `MemberId`, open, but its `<remarks>` never says so | 1 | `Routines/Catalog.RoutinesFor` — consistent with `Routines/Today`'s stated position (*"nothing on it that belongs to one person alone"*), just not restated. The weakest of the open ones; a sentence would settle it |
| Parent/Admin only by `[Roles]` | 4 | `Rewards/Queue.Outstanding`, `Chores/Ceiling.AsPublished`, `Upkeep/Rounds.Everything`, `Kitchen/Suggestions.For` |
| Anonymous on purpose | 1 | `Household/Members/Listing.AllMembers` — paints the picker before anyone is signed in, and its `<remarks>` argue why `RequiresPin` may only ever be a boolean |
| Household-wide, no member parameter | 35 | catalogues, registers, the calendar week/day/agenda household forms, the kitchen queries, periods, lists |

**The three tiers in the section above hold, and the middle one is where the remaining work is.**
The distinction that matters is not *"does it take a `MemberId`"* — sixteen do and eleven of those
are deliberately open — but **does the code say what the remarks say.**

### The one still open, and why it was not touched here

> ✅ **Closed on 2026-08-11 — read [*Settled: the last
> one*](#settled-2026-08-11--the-last-one-and-a-better-refusal-than-the-other-four-got) at the bottom
> of this file.** The prediction below was right that it needed a different fix and right about why.
> It was **wrong about which callers an in-method guard would have broken** — see the correction
> there — and the `QueryValidator` route it called unproven has now been run.

🟡 **`Household/Members/Preferences.MemberPreferences.ForMember` (`Preferences.cs:273`)** — the 🟡
row above, still true, and now the only one of its kind. Two reasons it was left:

1. `Household/` was held by another agent in this session.
2. **It cannot take the same fix.** It has four in-C# callers — `Progression/Profile.ForMember`,
   `Rewards/Claim`, `Rewards/Showcase.ForMember` and `Chores/Ceiling.AsPublished` — established by
   grep with `Rewards/Showcase` as the known positive. `Ceiling` reads it in a loop over **every**
   member, and `Claim` reads the claimant's from inside a validator. An in-method guard of the shape
   used in `Notifications` would refuse all four. The Notifications queries had no C# callers at all
   except the ones inside their own module, which is the only reason the guard could live at the
   composition point there.

   **So this one needs the query-validator route, or a split**: an unguarded composition helper for
   the four C# callers and a guarded published query beside it. `Tally` and `Arrears` are the
   precedent for moving a method off a read model to change what reaches the wire.

### What this section did not check

- **The 500.** Not corrected, and the `QueryValidator` alternative above is **read from Arc's XML
  documentation, not run.** No `QueryValidator` was written, so nothing here establishes that the
  `{ReadModel}{Query}Parameters` convention resolves in this project.
- **`scripts/smoke.sh` and `scripts/production-reachability.sh`** were not run. The authorization
  fallback policy is installed only outside Development, and everything above was measured in
  Development.
- **No screen was driven through a refusal.** `node scripts/browser-check.mjs` was run and passed,
  which says React mounts; it does not say what `InboxView` renders when `isSuccess` is false. It
  cannot be reached from any screen today — every caller sends `useSignedInMember()` — so this is a
  gap in coverage rather than a live defect.
- **The 35 household-wide queries were classified by their parameter list and their `<remarks>`, not
  by reading every body.** A query with no `MemberId` cannot leak one member's data *to a parameter*,
  but one that composes something personal internally would not be caught by that reasoning.
- **Only one child exists in the seed.** The live refusal was proved with a Child asking for a
  **Parent's** inbox, which takes the identical code path (`session.Is` false, `session.IsParent`
  false). Sibling-against-sibling is covered at the spec level, where two children exist.

---

## Closed 2026-08-11 — the board half, and what driving it found

### What the 2026-08-11 closing run did not check

- **The kiosk.** Everything above was driven at phone and desktop widths in headless Chrome. The
  helping screen was never opened on the `wall` variant, and `/parent/family` at three cards on an
  always-on kitchen display is exactly where "a screen a parent opens to help" and "a screen the
  whole room can read over breakfast" stop being the same thing. **That is the open question this run
  did not answer**: `/parent/family` is behind the parent gate, but a wall tablet signed in as a
  parent is a shared surface in practice, and a per-member board on it is visible to the member
  standing in front of it. Nothing was measured about that.
- ~~The `Chores/Complete` half was built but never driven.~~ **Checked after this list was first
  written.** Pappa tapped «Gjort» on «Tømme oppvaskmaskinen» (25 xp, 10 kr) on Emily's behalf.
  Measured either side of the tap: **Emily 510 → 535 xp, 55 → 65 kr owed, level 6 → 7, 2 → 3 done
  today; Pappa unchanged at 60 xp and 0 done today.** The card left the helping board and appeared
  under «Gjort i dag» on Emily's own. That is the audit's costliest open question answered in the
  affirmative — a completion a child did not tap is indistinguishable from one she did, on the event
  and on every screen — and it is what `Complete.cs` and D18 both authorise. It remains the half
  worth watching: nothing in the model records who tapped, by design.
- **Nothing was checked in English.** The whole run was driven with `home-locale` pinned to `no`,
  deliberately, because earlier runs were all English and missed a truncation defect. The English
  strings compile and pass the locale-parity gate; nobody looked at them on screen.
- **The seeded household was mutated and not restored** — an `Oskar` (Parent, added in error while
  the first sibling test was wrong) and a `Sondre` (Child) now exist, and three chores were declined.
  All of it in a disposable per-agent compose project, torn down afterwards; none of it reached the
  repository. But a later run reading this should not expect the seed to be pristine if that volume
  survived.
- **Whether other grids have the same viewport-versus-container defect.** The `/parent/family`
  measurement above was taken because a screenshot looked wrong, not because anything searched for
  the pattern. `xl:`/`lg:` inside a `PageShell variant='phone'` is a one-line grep and it was not
  run.

---

## Settled 2026-08-11 — the last one, and a better refusal than the other four got

Worked at commit **`3a91846`**. Everything here **was run**: `dotnet build -c Debug` and `-c Release`
(0 warnings, 0 errors, `CoreCompile` confirmed present in both logs), `dotnet test` (1582 passed),
`yarn compile`/`lint`/`test` (1187 passed)/`build`, **four spec-level mutations**, and **real
signed-in HTTP requests against a running stack on this agent's own port block**.

### The hole was real, and the exploit is the evidence

Signed in as **Emily (Child, PIN 1234)** and asked for **Mamma's** settings —
`GET /api/household/members/preferences/for-member?memberId=<Mamma>`.

| Code | Answer to a Child asking for a Parent's settings |
|---|---|
| Before | **HTTP 200**, `isSuccess: true`, `isAuthorized: true`, and Mamma's whole preferences document |
| After | **HTTP 400**, `isSuccess: false`, `isValid: false`, **no `data` field**, message *«Disse innstillingene hører til noen andre»* |

### ⚠️ The reason it could not take the same fix was right, and the callers named were wrong

The section above says an in-method guard *"would refuse all four"* C# callers. **It would have
refused two, and `Chores/Ceiling` — the one singled out as the hard case — was never in danger.**

`Ceiling.AsPublished` is `[Roles(Parent, Administrator)]`, so every caller of that loop is already a
parent, and `session.IsParent` is true for `Administrator` as well. The disjunction would have
carried it through all four members untouched. The same goes for `Rewards/Claim`, whose validator
already requires `session.Is(command.MemberId) || session.IsParent` before it ever reads a
preference.

The two that would genuinely have broken are the two nobody flagged: **`Rewards/Showcase.ForMember`
and `Progression/Profile.ForMember`**, both of which this very file classifies as *deliberately*
readable by anyone in the household. A child reading a sibling's showcase would have been refused by
a rule about somebody's *settings*, on a screen that is supposed to be open.

**The correction is worth more than the arithmetic.** The prediction reached the right design for
the wrong reason, and the wrong reason was the more memorable one — a loop over every member is a
vivid image, and "a parent-only query cannot fail a parent check" is not. Had `Ceiling` been the only
caller, the in-method guard would have worked and the reasoning that rejected it would still have
read as sound. **Check which callers a guard would actually refuse by reading each caller's `[Roles]`
and its own ownership rule, not by counting them.**

### What was done

A **`QueryValidator<MemberPreferencesForMemberParameters>`** — the first in `Source/Varde`, so the
route the section above called unproven is now proven.

- `MemberPreferences.ForMember` keeps its exact signature. **No calling site changed**, which is the
  whole point: the guard is on the published route, and the published route is the only thing that
  was wrong.
- The rule is `session.Is(memberId) || session.IsParent` and it reuses
  `HouseholdMessages.Preferences_MustBeOwnPreferences` — the message `SetValidator` next door already
  uses for the identical rule on the write side.

### It refuses better than the `Notifications` four, and that difference should be closed

| | the four in `Notifications` | this one |
|---|---|---|
| Mechanism | `throw` from the query body | `QueryValidator`, run before the performer |
| Status | **500** | **400** |
| Message | an English `const` | **localized**, resolved per request |
| Shape | `hasExceptions: true` | `isValid: false`, `validationResults[]` — the channel commands already use |

Verified in both languages: with no `Accept-Language` the refusal arrives in Norwegian, and with
`Accept-Language: en` the same request answers *"These settings belong to somebody else"*.

⚠️ **So the app now refuses two different ways.** That is a real inconsistency and it is recorded
rather than hidden. `Notifications/` was held by another agent, so the four were not converted.
**Converting them is small**: one parameters record and one validator per query, delete the throw,
delete `NotificationsBelongToAnotherMember`. The composition guards should stay as the backstop.

### ⚠️ The guard can unwire itself silently, and that was measured too

Arc binds the validator **by name** — `{ReadModel}{Query}Parameters` first, then `{Query}Parameters`
— and only if the type has a public property matching every argument in name *and* type. When
nothing matches, `FluentValidationFilter` **falls back to validating each argument on its own**,
which runs the concept validators and not the ownership rule. No error, no warning.

This was not taken from the documentation. **The property was renamed from `MemberId` to `Member`,
the app rebuilt and restarted, and the same request answered HTTP 200 with Mamma's whole document
again** — with a clean build and every other spec green.

`Household/Members/Preferences/for_MemberPreferencesForMemberParameters/` exists to go red on exactly
that, and it did — one fact, the right one. It is the only thing in the tree that catches it.

### 🟠 A genuine 403 exists and nobody has tried it

Neither refusal is the 403 this deserves. `Cratis.Arc.Queries.IAuthorizationQueryFilter` is an Arc
interface whose own documentation says filters implementing it *"are evaluated before ordinary query
filters… This guarantees a forbidden caller is denied (403) before any validation runs — the filter
chain short-circuits on the authorization verdict"*. `EndpointRouteHelper.GetStatusCode` confirms the
mapping: `IsAuthorized == false` → **403**, `IsValid == false` → **400**, an exception → **500**.

An attribute on the query method plus one such filter would give all five queries a real 403 and
remove the naming fragility above. ⚠️ **Read from the decompiled assembly, not run** — no filter was
written. It is also a new cross-cutting pattern, which is a decision for the owner rather than
something to invent quietly.

### What this section did not check

- **`scripts/smoke.sh`, `scripts/production-reachability.sh` and `browser-check.mjs`** were not run.
  Everything above was measured in Development, which is the one configuration without the
  authorization fallback policy.
- **No screen was driven through the refusal.** Both frontend callers pass the signed-in member's own
  id — `App.tsx` mounts `MemberPresentationProvider` with it and `ProfilePage` hands the same id to
  `MemberPreferencesCard` — so no screen can reach the refusal today. What `MemberPresentationContext`
  renders on `isValid: false` is unknown, and it holds the app's motion and palette settings.
- **Only one child exists in the seed**, so the live sibling case was a Child asking for a *Parent's*
  settings. Child-against-child is covered at the spec level.
- **The `Notifications` four were not re-measured** after this change, and not converted.
- **Whether `[Roles]` still matters on the query.** It does for the anonymous case, but nothing here
  tested the interaction between the role gate and the new validator.

## Settled 2026-08-11 — the `Notifications` four converted, and the helping shape confirmed unreachable

The row above says *"the `Notifications` four were not re-measured after this change, and not
converted."* **They are now converted**, and the conversion turned up two things the audit had not
recorded, both worse than the 500 it was tracking.

| Route | Before | After |
|---|---|---|
| `notifications/inbox/for-member` | 500, English, **+ leaked `exceptionStackTrace`** | **400**, Norwegian, `isValid: false` |
| `notifications/inbox/count-for-member` | 500, English, + stack trace | **400**, Norwegian |
| `notifications/digest/for-member` | 500, English, + stack trace | **400**, Norwegian |
| `notifications/preferences/for-member` | 500, English, + stack trace | **400**, Norwegian |

Measured on a live stack as **Emily (Child) asking for Pappa (Parent)**, `Accept-Language: no`, with a
positive control returning 200 and three real notices — so the instrument was shown to report the
state being looked for, not merely to produce output. ⚠️ All four are **one-shot queries, not
observables**, so `curl` was the correct client here; that is the exception rather than the rule.

⚠️ **Two defects nobody had recorded, and both were invisible to every gate.** Every 500 leaked an
`exceptionStackTrace` naming the method. And all four sent **`Content-Language: nb-NO` while
answering in English** — the response *advertised* the household's language and delivered the other
one, which is the failure mode a `Content-Language` header exists to prevent.

### The helping shape is admitted and still unreachable — this file's own thesis, again

**All four validators admit a parent acting on a child's behalf. No screen sends anything but the
caller's own id.** Traced by import path: `InboxPage:47`, `NotificationSettingsPage:71`,
`AppShell:271`, `HouseShell:309`, `HouseDoor:104` — every one passes `useSignedInMember()`.

So converting the refusal fixed the *status code and the language* and changed **nothing** about
reachability. This is `Chores/Decline` exactly: the admitted second caller is the *helping* one, and
it is the one path nobody can walk. ⚠️ **Note what that means for the standing audit's method** — its
question is *does a `.tsx` import this proxy*, which is answered "yes" here five times over. **A
conversion is not a reachability fix, and a guarded route reads as a closed row.**

### What this section did not check

- **`scripts/smoke.sh` and `browser-check.mjs` were not run** — the machine allows one stack at a
  time and another agent held it. `production-reachability.sh` passed, 25/0.
- **The refusal was never seen by a browser.** `InboxPage` reads only `isPerforming` through
  `useQueryReach`, not `hasExceptions`/`isValid`, so the shape change should be invisible to it —
  **read from source, not observed.**
- **The message on a failed `Set` changed.** `Preferences_MustBeOwnPreferences` said *"change"*, which
  is wrong for a read; it was reworded. The write-side spec asserts the key rather than the text, so
  it stayed green — meaning **no gate can see a reworded refusal**, which is worth knowing separately.
