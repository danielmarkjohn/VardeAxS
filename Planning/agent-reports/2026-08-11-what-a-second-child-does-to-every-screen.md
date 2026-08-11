# What a second child does to every screen

Design research on the one condition Varde has never been in: a household with two children in it.
Read-only pass; no file under `Source/` was changed and no gate was run.

> ⚠️ **Nothing in this document is verified by execution.** No `dotnet build`, no `dotnet test`, no
> `yarn` gate, no browser, no running app. Every claim is either a citation to a file and line, or
> reasoning that is labelled as reasoning. Where a claim rests on an absence — a caller that does not
> exist, a parameter that is not there — I say which pattern I ran and against which known-positive
> case, because [an unproven grep returning zero is this project's most expensive
> instrument](../../.ai/rules/general.md).

---

## 0. The short version

The model already carries a second child. Nine of the eleven surfaces that render more than one
member already sort them role-then-name, on purpose, with the reasoning written down. That work is
real and it holds.

What a second child breaks is not the comparison discipline. It is **four assumptions nobody wrote
down, because with one child they were all the same statement:**

| The assumption | Why one child hid it |
|---|---|
| *the signed-in member* is the member every screen is about | the one child has no PIN, so a parent reaches her board by tapping her face |
| *the household is away* means *this child is away* | with one child the two sentences are the same sentence |
| an open chore is *everybody's job* | there was nobody else for it to also be |
| the ladder a parent authors is *the ladder* | there was one child on it |

Three of those four are load-bearing for work that is **in flight right now** — household periods,
chore authoring, and the weekly-spend total. That is section 5, and it is the part of this report
worth reading first.

The single most consequential finding is section 3.1: **[D4](../Decisions/DECIDED-D4-children-sign-in-by-avatar-tap.md)'s
own escape hatch, applied, silently removes the parent's only route to a child's board, her
preferences and her routine.** The fix for the second child breaks the thing the second child needs.

---

## 1. What the tree already knows, and what it has never seen

**The model supports it.** `MemberRole` is `Child = 1`, `Parent = 2`, `Administrator = 3`
(`Source/Varde/Household/MemberRole.cs:14`–`31`) — authority, not age, so a second child needs no new
concept. There is no `HouseholdId` and there must not be. `Profile.Everyone`
(`Source/Varde/Progression/Profile/Profile.cs:79`–`110`) has always returned every member.

**The specs already know.** `Source/Varde/Chores/Board/for_BoardEntry/given/a_household_with_two_children.cs`
exists and is the base class for the board's sibling scenarios; so do
`Chores/Complete/when_completing_a_chore/and_a_sibling_already_did_this_shared_chore_today.cs` and
its `…_ordinary_chore_…` twin. The shared-work half of
[`DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md`](../backlog/DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md)
has landed: `ChoreDefinition.IsSharedWork` exists (`Chores/Catalog/Catalog.cs:40`), the parent is
asked in a control that is really on the form (`Chores/Catalog/DefineChoreDialog.tsx:356`–`368`), the
board filters on it (`Chores/Board/Board.cs:353`–`358`) and the validator refuses the second
completion (`Chores/Complete/Complete.cs:171`–`202`).

**The running tree has never seen it.** `Source/Varde/Development/SeedContent.cs:239`–`244` seeds
exactly three people — Mamma (Administrator), Pappa (Parent), Emily (Child). So every browser gate,
every screenshot, every `smoke.sh` run and every hour anyone has spent looking at this app has been a
household with one child in it. That is not a criticism of the seeder; it is the reason this report
has anything to say.

---

## 2. Screen by screen

Every screen the router mounts. **breaks** = something is wrong or missing that a person will notice.
**crowds** = it still works, it is just fuller. **harms** = it does something the product says it
will not do, or takes something from somebody.

### The signed-out surface

| Screen | With two children | Severity |
|---|---|---|
| Member picker / wall-tablet resting state (`.frontend/App.tsx:105`–`108`) | Four faces instead of three, same size step — `restingLayoutFor` only shrinks at five (`Household/Members/Listing/restingState.ts:175`–`191`). Faces and names only; **no level, no bar, no count**. The leaderboard in `UX.md` §4.1's mock-up does not exist. | — |

### The child's own three screens

| Screen | With two children | Severity |
|---|---|---|
| `/` Chore board (`Chores/Board/BoardPage.tsx`) | Hers alone; header draws only her own avatar, level and streak (`BoardView.tsx:179`–`240`). But a shared chore somebody else did **vanishes with no explanation** (§3.3), an open non-shared Oppdrag is a race for money (§3.3), and a younger sibling's board can be mostly padlocks (§3.5) | **harms** |
| `/progress` Profile + preferences (`Progression/Profile/ProfilePage.tsx`) | Hers alone, no sibling anywhere on it. The preferences card is the only per-member presentation control in the app, and it reaches nine settings that nothing honours (§3.2) | **harms** |
| `/rewards` Showcase (`Rewards/Showcase/ShowcasePage.tsx`) | Hers alone. `RewardShowcase.ForMember` is documented as readable by anyone and deliberately so — it is one member's wish list, not the household ledger (`Rewards/Showcase/Showcase.cs:100`–`106`) | — |

### The household shell, `/house/*` ([D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md))

| Screen | With two children | Severity |
|---|---|---|
| `today` Agenda | Household-wide by default (`Calendar/Agenda/Agenda.cs:137`–`158`). Events carry an owner avatar per row (`Calendar/EventRow.tsx:107`–`113`); **tasks carry no owner at all** (`Calendar/Agenda/AgendaView.tsx:66`–`70`, `:230`–`245`), so a second child's tasks appear anonymously | **crowds** |
| `calendar` Week | Same rows, seven columns. Sort key is `On → IsAllDay → StartsAt → Title` (`Calendar/Occurrence.cs:120`–`125`) — owner is not a sort term | **crowds** |
| `calendar/:id` Event detail | Unchanged. Ownership is a validator rule (`Calendar/Events/Reschedule/Reschedule.cs:74`) | — |
| `upcoming` | Same rows, one flat list | **crowds** |
| `meals`, `usually` | Nothing in Kitchen is per member — no likes, no allergies, no cook. Verified by sweep: zero `MemberId` anywhere under `Source/Varde/Kitchen/` | — |
| `lists`, `lists/:id` | `HouseholdList` and `ListItem` carry no member at all — not even who ticked (`Planning/Lists/Detail/Detail.cs:24`–`72`) | — |
| `routines` Today | Hers alone, `useSignedInMember()` (`Routines/Today/RoutineTodayPage.tsx:69`–`73`). Two children genuinely get two independent plans | — |
| `inbox` | Her own — from the screen. From a URL, **anyone's**: `MemberInbox.ForMember` takes no session (§3.4) | **harms** |

### The parent shell, `/parent/*`

| Screen | With two children | Severity |
|---|---|---|
| `home` Parent home (`ParentHomeView.tsx`) | The money row grows a line per child: avatar, name, oldest unsettled day, amount (`ParentHomeView.tsx:96`–`117`). Order is the server's; no amount sort. This is the closest the app comes to two children's money on one screen and it was thought about (§4) | **crowds** |
| `payouts` Payday (`Rewards/Queue/PayoutQueueView.tsx`) | Every child on one page under one confirm. Explicitly re-ordered *away* from longest-waiting to role-then-name for exactly this reason (`Rewards/Queue/Queue.cs:56`–`75`) | — |
| `chores` Catalogue | The assignee dropdown gains a second child. Grouping is by kind, then unlock level, then title (`Chores/Catalog/choresPageState.ts:66`–`88`) — never by assignee. The dropdown's own order is `AllMembers`' unsorted order (`Chores/Catalog/ChoresPage.tsx:116`–`119`) | **crowds** |
| `rewards` Catalogue | `RewardOffering.AvailableTo` reserves a reward for one member (`Rewards/Catalog/Catalog.cs:16`) | **crowds** |
| `family` Household overview (`Progression/Profile/FamilyView.tsx`) | **Two children's level badges, XP bars, streaks and today's completion counts in adjacent identical cards.** Rank-free by construction and it says so — but it is a comparison, and §4 of [`NEXT-WAVE.md`](../NEXT-WAVE.md) refuses parent-facing views of how a child is doing (§3.6) | **harms** |
| `household` Members + periods | A "Colour" column printing a colour name nobody can set, which two children can collide on (§3.7). Periods are household-wide, which is wrong the moment one child is away and one is not (§3.8) | **harms** |
| `tasks` Task board | `ForHousehold` bands other people's tasks into one `elsewhere` band rather than per-member columns (`Planning/Tasks/Board/taskBoardState.ts:113`–`119`). `Reassign` is the module's one parent-gated non-destructive command (`Planning/Tasks/Reassign/Reassign.cs:24`) | — |
| `kitchen` Planner | Nothing per member | — |
| `routineplans` Routine catalogue | One `<section>` per member (`Routines/Catalog/RoutineCatalogView.tsx:119`–`128`), **in whatever order Mongo hands back** (§3.9). A child with no routines gets a named empty section beside a sibling's list | **harms** |
| `settings` Notification preferences | Routed parent-only while the command admits a child — the standing defect in `general.md`'s D-list, unchanged | **breaks** |

---

## 3. The findings that are harmful

### 3.1 D4's escape hatch closes the parent's only door — and nothing in the tree notices

This is the finding worth the report.

**Every command that names a member is only ever sent with the signed-in member's id.** Pattern run:
`grep -rn "\.memberId = " Source/Varde --include "*.tsx"`. It returns ten assignments and every one
of them sources the id from the session or from a prop that came from the session:

| Assignment | Source |
|---|---|
| `Chores/Board/BoardPage.tsx:200` (`Complete`) | `useSignedInMember()` at `:95`, `:100` |
| `Chores/Board/BoardPage.tsx:257` (`Decline`) | same |
| `Routines/Today/RoutineTodayPage.tsx:107`, `:139` | `useSignedInMember()` at `:69` |
| `Household/Members/Preferences/MemberPreferencesCard.tsx:77` (`Set`) | `memberId` prop, passed from `ProfilePage.tsx:221`, which is `useSignedInMember()` at `:41` |
| `Notifications/Inbox/InboxPage.tsx:62`, `:96` | signed-in member |
| `Notifications/Preferences/NotificationSettingsPage.tsx:87` | signed-in member |
| `Rewards/Queue/PayoutQueuePage.tsx:69` (`PayOut`) | a queue row — the one genuine cross-member command with a caller |
| `Household/Members/SetPin/SetPinSheet.tsx:69` | a member row |

The known-positive case for that pattern is `PayoutQueuePage.tsx:69`, which assigns a member id that
is *not* the caller's. So the pattern can find the shape it is looking for; the zero hits elsewhere
are evidence rather than decoration.

**The backend was built for the other case, explicitly.** `Complete` names the member in the payload
because *"a parent legitimately completes on behalf of a young child who is not holding the tablet"*
(`Chores/Complete/Complete.cs:41`–`44`), and `CompleteValidator` is what makes it safe —
`session.Is(memberId) || session.IsParent` (`:138`–`140`). `MemberPreferences.ForMember` says *"Own
settings, or a parent reading a child's"* (`Household/Members/Preferences/Preferences.cs:254`–`256`).
Neither second half has a caller.

**With one child this costs nothing.** She has no PIN
([D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)), so a parent who needs to
tick something for her signs out and taps her face — two taps, no credential, done. The missing
caller is invisible because the workaround is free.

**A second child is the exact condition that closes it.** D4 states its own reopening condition:
*"a second child in the household who claims the first one's chores. That is the threat the report
names, and `Household/Members/SetPin` is the answer to it"*
([D4](../Decisions/DECIDED-D4-children-sign-in-by-avatar-tap.md):107–110). `SetPin` now has a caller
(`Household/Members/HouseholdView.tsx:160`–`170`), so the answer is reachable. Apply it — give both
children a code, which is what the decision says to do — and the parent's route to a child's board,
her `Ikke i dag`, her routine ticks and her sensory preferences is now *knowing her four-digit code*.
Which makes the code a shared secret between a parent and a child, which is not a credential.

**So the escape hatch and the parent-acts-for-child path are in direct tension, and neither document
mentions the other.** The good news is that the server is already correct: the validators take
`session.IsParent`, so nothing has to change in the model. What is missing is a way for a signed-in
parent to say *whose board this is*. That is a screen, not a slice — §6.1.

### 3.2 One wall tablet, two children, one set of presentation settings

Theme, surface and language are **device-scoped** (`Components/DeviceSettings.tsx:1`–`24`,
`DesignSystem/useTheme.ts`, `Locales/useLocale`). The sensory preferences are **per member**
(`Household/Members/Preferences/Preferences.cs:224`–`239`). Between those two layers there is
nothing.

Of the twelve per-member dimensions, `MemberPreferencesView` offers three — the ones about the *game*
— and `Board.cs` honours a fourth. `Celebration`, `Motion`, `Palette`, `TimeDisplay`, `BoardCap`,
`BoardOrder` and `TickSteps` reach no pixel. That is
[`DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`](../backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md),
found by [the accessibility pass](2026-08-11-can-everyone-actually-use-it.md), and I add nothing to
its facts.

**What the second child adds is that the workaround stops existing.** With one child, the device
settings *are* her settings — a parent who knows the kitchen tablet is mostly Emily's can set the
palette and the surface for Emily and be right nearly all the time. Two children with different
sensory needs cannot both be served by a device-scoped control, ever, by construction. The layer that
could serve them exists in the model, is validated, is specced, has a proxy, and reaches nothing.

The corollary that matters for whoever builds it: **the wiring must key on the signed-in member and
re-apply on every sign-in**, because the tablet changes member several times a day and the idle
sign-out fires after ninety seconds (`Identity/IdentityContext.tsx:149`). A preference applied at
module load, the way `useTheme` applies the device theme, is a preference that belongs to whoever
signed in first that morning.

### 3.3 The card that vanishes, and the race the validator says it cannot close

Both of these are documented and both are dormant with one child. Naming what the second child
actually experiences is the point.

**The card that vanishes.** `Sifting.DoneByAnybodyElseToday` (`Chores/Board/Board.cs:353`–`358`)
takes a shared chore off everybody's board once anybody has done it, *except* the person who did it.
The remarks are honest about the cost (`:328`–`346`): she walks up, the card was there this morning,
it is gone, and *"the app cannot explain why without naming her sister, which is the comparison the
product refuses, so it says nothing and the work is simply finished."*

That reasoning is right about what may not be said. It is not obviously right that **nothing** may be
said. The refused sentence is *"Ida did this"*. A sentence about the work — «Denne er gjort i dag» —
names nobody, and the same corpus already carves out exactly that shape for the chore catalogue
([`NEXT-WAVE.md`](../NEXT-WAVE.md) §4: *"a line in the chore catalogue, about the chore"*). Today the
card is simply absent, and to a seven-year-old an absent card reads as the app being broken, which is
the failure mode `Board.cs:331`–`334` names in the very next paragraph about a different case.

**The race.** `CompleteValidator`'s shared-work rule is a validator read standing in for a uniqueness
constraint, and it says so at length (`Chores/Complete/Complete.cs:155`–`170`) — *"two members
tapping the same card within the same few milliseconds can both pass it… the next reader is entitled
to know this rule is not race-proof."* The reasoning for accepting it is sound: a Chronicle
`IConstraint` on `ChoreCompleted` cannot express the *condition*, and an unconditional one would
refuse two children making their own beds, which is worse.

**What is genuinely unmodelled is everything before the tap.** There is no claim, no "in progress",
no "Ida is doing this". Two children can both start washing the car and only the second one finds
out, at the moment she taps, by being refused. The answer to the brief's question — *is any of that
modelled?* — is: the **outcome** is modelled and specced; the **race** is not, and it resolves by one
child tapping first and the other reading a refusal message about work she has already done. That is
worse than the vanishing card, because she has spent the effort.

I am not proposing a claim mechanism. A "reserved by" flag on a chore is a lock between siblings and
would need its own decision. I am proposing that the refusal message be checked against the case
where the work is already done — which is a copy question, not a slice — and recording the gap.

### 3.4 One query promises a sibling boundary in prose and implements none of it

`MemberInbox.ForMember` (`Notifications/Inbox/Inbox.cs:82`) has this in its remarks at `:76`–`79`:

> *Own inbox, or a parent reading a child's — **enforced by the same session rule the commands use**,
> rather than by the role gate alone, because one child must not read another's.*

**There is no session rule.** The signature is `ForMember(MemberId memberId, IReadModels readModels)`.
Pattern run: `grep -n "IMemberSession\|session" Source/Varde/Notifications/Inbox/Inbox.cs` → one hit,
line 76, inside the doc comment. Known-positive control: the same pattern across `Source/Varde/**.cs`
returns twenty-plus files including `Notifications/MarkRead/MarkRead.cs` and
`Notifications/MarkAllRead/MarkAllRead.cs` — the two commands the remark says this query matches. So
the grep finds the shape when the shape is there.

`Notified.Reaches` (`Notifications/NotificationKind.cs:118`–`129`) is real and does the audience
filtering the module depends on — but it filters for **the member named in the parameter**, treating
that member as the reader (`Inbox.cs:87`–`95` looks the reader up out of `members[memberId]`). So
calling it with a sibling's id returns the sibling's inbox as the sibling would see it. For a child
that is her `RewardSettled` notices: *"Ida fikk 40 kr."*

No screen does this — `InboxPage` uses the signed-in member. It is a hand-crafted request, on a LAN,
by a child who can read a URL. Two things still make it worth a record: the app's own stated threat
model is *"a sibling cannot claim someone else's chores"*
([`domain.md`](../../.ai/rules/domain.md), Roles), which is the same actor; and **the false remark is
in the file where a reviewer would look for the rule**, so the next person to check this will find a
sentence saying it is handled.

Two neighbouring queries — `MemberPreferences.ForMember` (`Household/Members/Preferences/Preferences.cs:259`)
and `MemberNotificationPreferences.ForMember` (`Notifications/Preferences/Preferences.cs:62`) — carry
the softer *"Own settings, or a parent reading a child's"* and also take no session. Those read to me
as descriptions of intent rather than claims of enforcement, so I flag them without calling them
false. `MemberProfile`, `BoardEntry` and `RewardShowcase` are the honest ones: all three state
plainly that anyone in the household may read anyone's, and give the reason
(`Chores/Board/Board.cs:113`–`117`, `Rewards/Showcase/Showcase.cs:100`–`106`).

### 3.5 The younger child's board is the older child's ladder, seen from below

`UnlocksAt` is a property of the **chore** (`Chores/Catalog/Catalog.cs`), so a household authors one
ladder. `UnlockLadder.IsUnlocked(level, chore.UnlocksAt, levelsInPlay)` gates what is available
(`Chores/Board/Board.cs:210`), and `BoardEntry.LockedTeasersShown = 3` puts three locked cards after
the available ones — deliberately ignoring the weekday schedule, because a teaser is a preview rather
than a claim about today (`Board.cs:226`–`247`). `ShowLockedWork` defaults **on** for children
(`Household/Members/Preferences/Preferences.cs:345`, `ShowLockedWork: !isAdult`).

With one child that arrangement is the whole point of [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md):
the reveal is the reward, and a parent authors the ladder around the child she has.

With a ten-year-old and a five-year-old it inverts. The parent authors the ladder around the work
that actually needs doing, most of which the ten-year-old can do. The five-year-old at level 1 then
sees whatever was authored at level 1 — plausibly one or two chores — followed by three padlocks with
`levelsUntilUnlocked` counting down toward a level she will reach in a year. The proportion of her
board that is *"not for you yet"* is a function of somebody else's age.

**The escape exists and it is expensive.** `AssignedTo` scopes a chore to one member
(`Board.cs:197`–`198`), so a parent can author every chore twice at two unlock levels. That doubles
the catalogue and doubles every future edit, against a codebase where authoring is already one-way —
no edit, no reprice, no rename ([`NEXT-WAVE.md`](../NEXT-WAVE.md) §1.3) — and where parent effort is
named as the category's biggest killer.

⚠️ **The right fix needs a decision the owner has already been asked for**, and it is stated
verbatim at the end of
[`DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md`](../backlog/DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md):
*"when there are two children of different ages, does a chore have one unlock level or one per
member?"* It is section 7 of this report, not a proposal.

### 3.6 `FamilyView` puts two children's counts side by side

`Progression/Profile/FamilyView.tsx` draws one card per member with four fixed rows: experience,
streak, **done today**, and waiting. `FamilyCard`'s own comment is the strongest statement of the
comparison discipline anywhere in the frontend (`:30`–`37`) — every card identical, *"a card that
grows, glows or gains a badge because of what is on it turns a set of standings into a ranking"* —
and `familyPageState.ts:1`–`18` names the screen as the codebase's most direct route to automated
parental differential treatment. `householdOrder` exists as a no-op function purely so the guarantee
has a spec.

All of that is right, and none of it addresses what two children make of `doneToday`. With one child,
*"3 chores"* is a fact about a day. With two, *"3 chores"* beside *"0 chores"*, in identical adjacent
cards designed to be read together, is a differential — and no ordering rule can make it not one,
because the cards are side by side rather than stacked.

The corpus has already noticed the tension and cannot resolve it:
[`NEXT-WAVE.md`](../NEXT-WAVE.md) §2.5 records that `NEURODIVERGENCE.md` §4.18/§3.8 want completion
numbers *"kept on the parent's view"* while §6.13 bans by name a compliance score *"proposed in good
faith as 'just for me to keep an eye on things'"*, and §4 of the same file refuses *"any parent-facing
view of how a child is doing"* outright. `FamilyView` shipped the first position. A second child is
what turns the contradiction from academic into visible.

**I am not proposing a change.** §2.5 is already an owner question; this report's contribution is
that the second child forces it, and that the specific field is `choresDoneToday` — a single row on a
single card, cheap to drop and cheap to keep.

### 3.7 A colour column nobody can set, that two children can collide on

`Household/Members/HouseholdView.tsx:107` renders a table column headed *Colour*, and `:136`–`152`
prints a swatch and the colour's name for every member. There is no control beside it.

There is nothing to control. `Member` carries no colour field (`Household/Members/Listing/Listing.cs:32`–`42`),
`Add` never accepts one (`Household/Members/Add/Add.cs:62`), and every colour in the app is derived:
`memberColorFor(seed)` hashes the member's Guid into eight buckets
(`Components/memberColors.ts:160`–`166`). `HouseholdView.tsx:116` calls
`resolveMemberColor(undefined, memberId)` — the first argument is literally `undefined`.

Pattern run: `grep -rn "[ ]color=" Source/Varde --include "*.tsx"`. **One hit in the whole tree** —
`Components/ChoreCard.tsx:320`, `color={assignee.color}` — and `grep -rn "assignee={"` returns
nothing, so `ChoreCard`'s entire `ChoreAssignee` path (`:32`–`42`, `:315`–`326`), the one component
built for a board that shows more than one person, has no caller. Known-positive control for both
patterns: they find `ChoreCard.tsx:320` and its prop declaration, which is exactly the shape being
searched for.

So: two children have a one-in-eight chance of sharing an identity colour, the administration screen
displays that collision as if it were a setting, and nothing anywhere can change it.

`memberColors.ts:13`–`15` states the mitigation and it holds — *"Colour is NEVER the only signal. A
member is always drawn as avatar + name + colour. Remove the colour and the UI still works; that is
the test."* By its own test a collision is survivable. What is not survivable is the column: a screen
that names a property, prints the same value twice, and offers no way to change it is a decision a
person can see and cannot reach.

The avatar itself is guarded, and well: `takenAvatars` (`Household/Members/householdPageState.ts:107`)
flows through `HouseholdPage.tsx:35` and `AddMemberDialog.tsx:135` into `AvatarPicker`'s `taken` prop,
which greys the animal with a padlock rather than hiding it (`Components/AvatarPicker.tsx:78`–`85`,
`:103`–`147`). ⚠️ It is a **form guard only** — the sole `IConstraint` on members is
`UniqueMemberNameConstraint` (`Household/Members/Add/Add.cs:140`–`155`); there is no unique-avatar
constraint, so two administrators adding a member at once could still collide. With one
administrator required at all times that race is theoretical, and I did not test it.

### 3.8 A period is a fact about the household, and one child going to besteforeldrene is not

`HouseholdPeriods` keys on the well-known stream `"household"`, and
`Periods.EmptiesTheDay(PeriodKind.Borte)` makes `BoardEntry.ForMember` return an empty list for
**every** member (`Chores/Board/Board.cs:136`–`143`). `Periods.cs:20`–`24` states the design
plainly and correctly: *"Nothing here is a fact about a chore or a member. A period is a fact about
days."*

With one child, *the household is away* and *the child is away* are the same sentence. With two they
come apart on the ordinary case, not the exotic one — a week at farmor's for one child while the
other is at school. Declare `Borte` and the child who is at home has an empty board in a house that
still needs the table set. Do not declare it and the child who is 300 km away has five cards on hers.

The right shape is already written down and is **not** in flight:
[`IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md`](../backlog/IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md)
specifies `Household/Members/Away` as a span with no history and no count — deliberately shaped so an
attendance record of a child is unrepresentable — plus an assigned chore falling back to open while
its member is away. That record is the answer; this report's contribution is that periods, which
*are* in flight, are the wrong layer for it, and that the two must not be conflated. See §5.1.

### 3.9 One multi-member grid has no ordering rule at all

Nine surfaces render more than one member. Eight of them sort deliberately:

| Surface | Key |
|---|---|
| `Profile.Everyone` | `Role` asc, then `Name` (`OrdinalIgnoreCase`) — `Progression/Profile/Profile.cs:101`–`102` |
| `PayoutQueueEntry.Outstanding` | same — `Rewards/Queue/Queue.cs:98`–`100`, with three paragraphs of reasoning at `:56`–`75` |
| `MemberPicker` | `role - role`, then `localeCompare(name, 'nb')` — `Household/Members/Listing/MemberPicker.tsx:120`–`129` |
| `HouseholdView` | role **descending** (administrator first — an admin table), then name — `householdPageState.ts:58`–`64` |
| Parent home money row | passes the server order through `paydayOrder` — `parentHomeState.ts` |
| `FamilyView` | passes the server order through `householdOrder` — `familyPageState.ts:38` |
| Task board | banded, other members collapse into one `elsewhere` band — `taskBoardState.ts:113`–`119` |
| Agenda / week / upcoming | time-keyed; owner is not a sort term — `Calendar/Occurrence.cs:120`–`125` |

The ninth is the routine catalogue. `buildCatalog` emits one group per member in **the order
`AllMembers` gave it** (`Routines/Catalog/routineCatalogState.ts:224`), and `AllMembers` is a bare
`collection.Observe()` with no `OrderBy` (`Household/Members/Listing/Listing.cs:59`–`60`). Every other
consumer of that query corrects the order client-side; `RoutineCatalogPage.tsx:56` does not.

⚠️ **Reasoning, not measurement.** I did not observe the order vary, and an unsorted Mongo `find`
usually comes back in insertion order. What I can state from the code is that **no guarantee is
made** — and `familyPageState.ts:6`–`18` is explicit that on this exact question the guarantee is the
feature, existing as a named function *"so that anyone adding a `.sort()` has to delete a test that
says why not."* Here there is no function and no test. Which of two children is listed first on the
routine screen is unspecified, and it is unspecified on the one screen where a household edits what
each child's morning is supposed to be.

Two smaller notes from the same sweep. `Everyone` collates with `StringComparer.OrdinalIgnoreCase`
while `MemberPicker` collates with `'nb'`; with Norwegian names those can disagree, though I did not
find a concrete pair that does. And `buildCatalog` emits a section for a member with zero routines
(`routineCatalogState.ts:224`–`232`), so a child with no routine gets a named empty heading beside a
sibling's list — a visible absence about a person, on a parent screen.

---

## 4. What is already right, and why

This section is as useful as the last one: it says which parts not to touch.

**The comparison discipline is real and it was applied before it was needed.** `Profile.Everyone`
sorts role-then-name and its remarks say why (`Profile.cs:101`–`102`). `familyPageState.ts` and
`payoutQueueState.ts:130`–`163` both carry a no-op ordering function whose entire purpose is to give
the guarantee a name and a spec. `PayoutQueueEntry.Outstanding` was **changed away from**
longest-waiting specifically because *"the person it ranks worst is the child who has been let down
most"* (`Queue.cs:62`–`64`). None of that had a second child to protect. All of it will hold when one
arrives.

**The shared display is not a leaderboard, because the progress row was never built.** The real
resting state is faces and names (`MemberPicker.tsx:277`–`312`); `restingLayoutFor`'s degradation
order is faces → clock → date, and faces shrink *all together* because *"four large faces and one
small one is a statement about a person"* (`restingState.ts:21`–`31`). A second child costs a size
step only at the fifth member (`:175`–`191`). `UX.md` §4.1's mock-up with a level badge under every
face is the thing the brief warns about, and it does not exist — it is two open owner questions
(§2.2, §2.3 of [`NEXT-WAVE.md`](../NEXT-WAVE.md)), and both should stay open.

**One child is structurally unable to hear about another's chores.** `Notified.Audience` sends
`ChoreCompleted` and `RewardClaimed` to parents only, `RewardSettled` to its subject, `MemberJoined`
to everyone but the joiner (`Notifications/NotificationKind.cs:96`–`102`), and `Reaches` enforces
*"nobody is ever told about their own action"* (`:118`–`129`). The inbox groups by member, kind and
day and sorts by newest — never by count (`Notifications/Inbox/inboxState.ts:22`–`27`). This is the
surface where a sibling comparison would be easiest to leak and it is closed at the model layer,
which is the right layer.

**The shared-work flag asks the household's question rather than inferring it.** `IsSharedWork` is
asked of the parent and must never be derived from `ChoreKind` or from `AssignedTo`
(`Chores/Board/Board.cs:190`–`194`, `Chores/Define/Define.cs:113`). The pair of specs that pin the
flag rather than the machinery around it —
`and_a_sibling_already_did_this_shared_chore_today.cs` and `…_ordinary_chore_…` — are byte-identical
apart from the flag, and the second exists precisely to catch a fix that leaks into the default and
*"quietly halves what a household of two children earns."* That is the best piece of two-child
engineering in the tree.

**Payday is one act, not four conversations.** The whole household on one page under a single confirm
(`Rewards/Queue/PayoutQueueView.tsx:85`–`91`), rows defaulting to coins so an untouched row costs no
taps, a member with a zero amount left out of the plan rather than sent and refused
(`payoutQueueState.ts:233`–`254`). This scales to a second child with no change.

**Routines are per member and cannot be shared.** `Define` rejects an unowned routine outright, and
two children with the same after-school routine are two independent plans
([`ROUTINES.md`](../design/ROUTINES.md) §open-question 4). A copy mechanism is deliberately absent.

**Lists and Kitchen carry no member at all.** No "who ticked it", no likes, no allergies, no cook.
Nothing about a second child touches either module, and the absence is what makes that true.

**`Chores/Board` reads presentation settings on the server, not in the browser.** `ShowLevels`,
`ShowLockedWork` and `StepVisibility.Never` are honoured before the payload is built, on the stated
grounds that *"a card filtered out client-side is a card that was still sent, still counted and still
there in the payload a future screen might read"* (`Chores/Board/Board.cs:158`–`180`). On a shared
tablet where the next member is ninety seconds away, that is the difference between a setting and a
decoration.

---

## 5. What a second child means for the work in flight

Four builds are running ([`NEXT-WAVE.md`](../NEXT-WAVE.md) *In flight right now*). Two of them are
being built in a shape a second child breaks, and both are cheap to correct today.

### 5.1 Household periods (E) — the absence being modelled is the wrong absence

`design/PERIODS.md` is being written now. The rule it turns on is already stated and is right: *"an
absence must be structural, not remembered."*

**The scope is what needs stating before the design lands.** A period is household-scoped by
construction — one well-known stream, `HouseholdPeriods.Stream` — and `EmptiesTheDay(Borte)` empties
every member's board (`Chores/Board/Board.cs:136`–`143`). §3.8 above is the consequence. The two
things to get into the design document while it is still a document:

1. **Say in writing that a period is household-scoped and that per-member absence is a different
   feature.** Not as a limitation — as a boundary, the same way `Periods.cs:20`–`24` already says a
   period is a fact about days rather than about members. Without that sentence the first request
   for *"Ida is at farmor's next week"* will be answered by adding a `MemberId` to
   `DeclaredPeriod`, which puts a per-child attendance span on a household register that already
   enumerates its history — one `GROUP BY` from the document nobody should have.
2. **Point at [`IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away…`](../backlog/IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md)
   as the other half.** It already specifies `Household/Members/Away` as a span with no history and
   no count, for exactly the reason above, and it already says the assigned chore should fall back to
   *open* while its member is away — which is the behaviour a second child needs and which a
   household-wide `Borte` cannot express.

The `Ferie`/`Borte` split is genuinely right and does not need touching. `EmptiesTheDay` is true for
`Borte` alone, and *"a holiday at home is emphatically not this: the house is still here and so is
the washing-up"* (`Periods.cs:83`–`87`). That reasoning survives a second child intact.

### 5.2 The weekly-spend total (§1.5) — the sum is wrong the day there are two children

This is the highest-value item in the report per line of work.

[`NEXT-WAVE.md`](../NEXT-WAVE.md) §1.5: *"Nothing totals what the published board can pay in a week…
the ladder is safe because the weekly spend is the sum of jobs a parent actually published, and
nobody can see that sum."*

**The obvious implementation of that sum is wrong, and it is wrong only when a second child exists.**
`Board.ForMember` puts a chore on a member's board when
`chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet` (`Board.cs:196`–`198`). So:

| Chore | `AssignedTo` | `IsSharedWork` | Weekly cost with 2 children |
|---|---|---|---|
| Assigned Oppdrag | a member | either | reward × scheduled days |
| Open Oppdrag, one job | `NotSet` | `true` | reward × scheduled days — the shared-work rule refuses the second completion (`Complete.cs:171`–`202`) |
| **Open Oppdrag, everybody's job** | `NotSet` | `false` | **reward × scheduled days × the number of members who can complete it** |

The third row is not a hypothetical: it is the default. `IsSharedWork` defaults to `false`, and the
spec `and_a_sibling_already_did_this_ordinary_chore_today.cs` exists specifically to assert that both
children are paid — *"a household of two children paid half what it earned"* is the regression it
guards against.

A total built as `Σ(reward × scheduled days)` over the published catalogue therefore understates the
household's real maximum weekly exposure by up to a factor of the number of members, on exactly the
chores a parent left open because they did not want to decide who does them. And it understates it
*silently*, in the one instrument whose entire purpose is to bound the spend.

**What to do, stated so it can be built:** the total is a function of the catalogue **and the member
list**, and the per-chore term is:

- `AssignedTo != NotSet` → `reward × days`
- `AssignedTo == NotSet && IsSharedWork` → `reward × days`
- `AssignedTo == NotSet && !IsSharedWork` → `reward × days × count(members who could complete it)`

⚠️ And *"members who could complete it"* is itself level-gated per member
(`UnlockLadder.IsUnlocked`, `Board.cs:210`), so the honest version of the third row needs the member
list and each member's level. Whether that precision is worth it is a design call — a maximum
computed over all members is an upper bound and is the safe direction to be wrong in. What is not
acceptable is the version that counts each open chore once, because it is exactly wrong in the unsafe
direction.

⚠️ **And the total must not be rendered per member.** A column of what each child could earn this
week is a comparison the app refuses, and it is the shape this instrument will naturally take if
nobody says otherwise. One household number, as `FamilyView`'s waiting total already is
(`familyPageState.ts:40`–`51`).

### 5.3 Chore authoring (§1.3, §1.4) — two fields become one field too many

Authoring is one-way today: `Define`, `Complete`, `Decline`, `Retire`, with no edit
([`NEXT-WAVE.md`](../NEXT-WAVE.md) §1.3). The form already asks kind, reward, experience, unlock
level, weekdays, assignee and `IsSharedWork` (`Chores/Catalog/DefineChoreDialog.tsx`).

With one child, `AssignedTo` and `IsSharedWork` are nearly redundant — there is one child, so *"hers"*
and *"open"* differ only by whether a parent might do it. With two they become two genuinely
independent questions a parent has to answer correctly *at define time and forever*, because there is
no edit. Getting `IsSharedWork` wrong on an open Oppdrag is a money defect that only shows up on the
day both children do it.

Two things worth landing in the authoring work while it is open:

1. **If an edit command lands, `IsSharedWork` must be editable.** It is the one field whose wrong
   value costs real kroner and whose correct value only becomes knowable after a second child exists.
   Today the only correction is retire-and-redefine, which mints a fresh `ChoreId` and severs the
   chore from its own completion history.
2. **The estimated-minutes calculator (§1.4) must not become a per-member field.** §1.4 is already
   emphatic that the estimate is not stored, because *"'easy' becomes an evaluation of the person the
   moment they find it hard"*. With two children of different ages the pressure to store *"ten
   minutes for Ida, twenty for Oskar"* is a per-child difficulty record wearing a calculator's
   costume. The existing refusal covers it; it is worth knowing that the second child is what will
   test it.

### 5.4 Member preferences — the sensory work, if it starts

Not listed as in flight, but it is the natural next pass after the accessibility report. §3.2 is the
requirement: **key on the signed-in member and re-apply on sign-in**, not at module load.

### 5.5 The parent home (A) — nothing to change

`parentHomeState.ts:1`–`38` already states the rule that makes this screen safe with any number of
children: *"nothing on this screen is about a child. Everything on it is a thing I have not done
yet."* The money row grows a line per child and carries the oldest unsettled date rather than an age,
which is exactly what `NEURODIVERGENCE.md` §4.7 asks for. The tasks row is built from `ForMember`
rather than `ForHousehold`, deliberately. Leave it alone.

---

## 6. Follow-ups

Shaped as backlog records rather than wishes. Each names the module, feature and slice, and says what
it deliberately does not model.

### 6.1 A parent has no way to act on a child's board

**Module / Feature / Slice:** none — this is frontend only. `Chores/Board`, `Routines/Today`,
`Household/Members/Preferences`.

The backend is already correct: `CompleteValidator` takes `session.Is(memberId) || session.IsParent`
(`Chores/Complete/Complete.cs:138`–`140`), and `Decline`, `CompleteStep`, `UndoStep` and
`Preferences/Set` carry the same pair. What is missing is a way for a signed-in parent to point a
screen at a different member. The smallest honest shape is a member selector on the parent shell that
sets the member id passed to `BoardPage`, `RoutineTodayPage` and `MemberPreferencesCard`, with the
selected member's name and face permanently visible so a parent can never forget whose day they are
writing on.

**Deliberately not modelled:** no impersonation, no session switch, no "acting as" cookie. The
session stays the parent's; only the payload's `memberId` changes, which is what the validators were
written for. No child may point any screen at another child — the selector is parent-gated on the
client and the validators are the boundary. And no *read* of another member's screen becomes a new
capability: `BoardEntry.ForMember` and `MemberProfile.ForMember` are already readable by anyone in
the household, on the record, with the reason stated.

**Done when:** a signed-in parent can complete a chore, set one aside, tick a routine step and change
a presentation setting for a named child without knowing that child's PIN, and the screen says whose
day it is at all times.

### 6.2 `MemberInbox.ForMember` claims a session rule it does not have

**Module / Feature / Slice:** `Notifications/Inbox`.

Either add the check — `IMemberSession` on the query, refusing a reader who is neither the subject
nor a parent, in the shape `MarkRead` already uses — or correct the remark at
`Notifications/Inbox/Inbox.cs:76`–`79` to say that any member may read any member's inbox and give
the reason, as `Board.cs:113`–`117` does. **A false claim of enforcement is worse than no claim**,
because it is written where the next reviewer will look.

**Deliberately not modelled:** no change to `Notified.Reaches`, which is correct. No new roles. The
same question should be asked once of `MemberPreferences.ForMember` and
`MemberNotificationPreferences.ForMember`, whose remarks are softer but equally unbacked.

**Verify by mutation, not grep:** the shape being asserted is *"a session parameter exists and is
consulted"*. Plant a spec calling `ForMember` with a sibling's id as a child and assert the refusal;
it should fail today.

### 6.3 The colour column is a setting that is not one

**Module / Feature / Slice:** `Household/Members/Add` (a colour on `MemberJoinedHousehold`) plus a
new `Household/Members/SetColour`, **or** — cheaper and probably right — delete the column.

Two children can hash to the same of eight colours (`Components/memberColors.ts:160`–`166`) and the
administration table prints it as data (`HouseholdView.tsx:136`–`152`). The honest minimum is to stop
displaying a property nobody can set. The fuller version stores the colour on the join event and
suggests the next unused one, which is what `memberColors.ts:37`–`41` already describes as the
behaviour and which nothing implements.

**Deliberately not modelled:** no colour on the completion event, no colour in any read model a child
sees as a distinguishing signal. Colour stays the third redundant channel after picture and name, per
`memberColors.ts:13`–`15`.

### 6.4 The routine catalogue has no member ordering

**Module / Feature / Slice:** `Routines/Catalog`, frontend only.

`buildCatalog` (`routineCatalogState.ts:213`–`240`) should order its groups the way every other
multi-member surface does — role, then name — and the ordering should be a named function with a
spec, matching `householdOrder` and `paydayOrder`. Consider also whether a member with no routines
should get a section at all.

**Deliberately not modelled:** no ordering by routine count, none by anchor, none by "who is
furthest through their morning". The order must be a property of the household, not of the routines.

### 6.5 A shared chore that vanishes says nothing

**Module / Feature / Slice:** `Chores/Board`, `boardState.ts` and copy only. No backend change.

When a shared chore leaves a member's board because somebody else did it
(`Chores/Board/Board.cs:353`–`358`), the card is simply absent. Consider one neutral line about the
*work* — never about the person — in the same shape [`NEXT-WAVE.md`](../NEXT-WAVE.md) §4 already
carves out for the chore catalogue. And check the refusal copy on `Complete_AlreadyDoneByAnother`
against the case where the child has already done the work and is being told at the tap.

**Deliberately not modelled:** no claim, no reservation, no "in progress", no name. A lock between
siblings is a different feature and needs its own decision.

---

## 7. Needs a decision the owner has not made

Neither of these is an agent's call, and neither may be smuggled in as a design.

### 7.1 One ladder or one per member? — already asked, still open

Stated verbatim at the end of
[`DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md`](../backlog/DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md):
*"when there are two children of different ages, does a chore have one unlock level or one per
member?"* §3.5 above is the screen-level consequence, which that record does not have: the younger
child's board becomes a majority-locked screen as a function of her sibling's age, with
`ShowLockedWork` on by default for children.

The record already names the alternative shape — per-member availability, difficulty on an assignment
rather than on the definition — and already notes it does not contradict
[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md), since levels would still
gate availability and never touch price. It is a new concept between chore and member and should be
made once, deliberately, when there are two real children with two real levels to look at. **Nothing
should be built for it until the question is answered.**

### 7.2 Does `FamilyView` keep `doneToday` when there are two children?

§3.6. This is [`NEXT-WAVE.md`](../NEXT-WAVE.md) §2.5's contradiction arriving at a specific field on
a specific card. The screen is right about ordering, right about uniformity, and says
`notARanking` in its own copy — and it still puts *"3 chores"* beside *"0 chores"*. One row on one
card. Keeping it means §4.18/§3.8 wins over §6.13; dropping it means the reverse. The corpus cannot
hold both and a second child is what makes somebody read them side by side.

### 7.3 Should a shared kitchen display ever show two children's progress?

Unchanged from [`NEXT-WAVE.md`](../NEXT-WAVE.md) §2.2 and §2.3 — I am not reopening it, only
recording that the second child sharpens both. §2.2 asks what a levels-off member's tile shows; with
two children the answer has to survive being read *beside a sibling's level*, which is a harder
question than the one D11 declined to answer. §2.3 asks whether the signed-out screen may serve
per-member progress at all; with two children, publishing it anonymously would put a sibling
comparison on an unauthenticated route.

**My reading, offered as input rather than as a recommendation:** the resting screen as it stands —
faces and names, no numbers — is the only version of that screen that is safe by construction, and
the second child is an argument for leaving it exactly as it is.

---

## 8. What I did not check

- **Anything by running it.** No build, no `dotnet test`, no `yarn compile`/`lint`/`test`/`build`, no
  `smoke.sh`, no `browser-check.mjs`, no app. Every claim above is read from source. Gate-verified is
  not live-verified and read-verified is neither.
- **I did not add a second child and look.** The obvious confirmation for most of this report is to
  seed a second child and open every screen. `SeedContent.cs:239`–`244` would need one line. I did
  not do it, because doing it means running the app, which the brief excludes and which would collide
  with concurrent work in this checkout.
- **§3.4's exploitability.** I established that `MemberInbox.ForMember` takes no session parameter and
  that its remark claims one. I did **not** confirm the generated route path, that a request from a
  child's session succeeds, or what a sibling's inbox actually contains at runtime. The code-level
  claim stands; the reachability claim is inference.
- **§3.9's nondeterminism.** I established that no ordering is applied. I did **not** observe the
  order vary between loads or between devices. An unsorted Mongo `find` is usually stable in
  practice; the finding is the missing guarantee, not an observed reshuffle.
- **The Norwegian collation disagreement** between `StringComparer.OrdinalIgnoreCase` (`Everyone`)
  and `localeCompare(name, 'nb')` (`MemberPicker`). I reasoned about it and did not find a concrete
  name pair that orders differently. It may be a non-issue.
- **`Progression/Standing`, `Rewards/Claim` and `Rewards/PayOut` internals.** I read their callers and
  their queries, not their arithmetic. Nothing in this report depends on it.
- **Whether `IConstraintBuilder` supports a composite unique key**, which
  [`DEFECT-CHORES-an-open-chore…`](../backlog/DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md)
  left open and `Complete.cs:155`–`170` answers *"yes, but the condition is not expressible"*. I took
  that answer as written rather than testing it.
- **The Kitchen and Calendar sweeps** at the depth I applied to Chores, Progression and Household.
  The four-module survey in §2 is thorough on roles, sort keys and multi-member renders; I did not
  read every view file in those modules end to end.
- **`Calendar/Ics`.** The per-member ICS endpoint exists and is `AllowAnonymous` behind a shared
  secret, and is reportedly not mapped in `Program.cs`. With two children it would publish two
  members' calendars behind one secret. I did not verify the mapping claim myself and it is out of
  this report's scope.
- **Anything about two *parents*.** The brief asked about a second child; the second adult is
  already present in the seed and in the model, and I did not audit it.

---

## 9. One correction owed to the corpus

`Source/Varde/Components/memberColors.ts:6` describes the identity colour as *"the through-line
between the sign-in picker, the board, the payout queue and **the leaderboard**."* There is no
leaderboard and there must not be one — the word is a survival from before
[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md). It is one word in a doc
comment, and it is the sort of word that reads as permission.
