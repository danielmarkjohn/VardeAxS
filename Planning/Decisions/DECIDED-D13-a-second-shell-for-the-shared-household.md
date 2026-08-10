# D13 — Household-shared surfaces get a second shell at `/house/*`

> **Status:** DECIDED 2026-08-07
> **Owner:** Owner   ·   **Enforced by:**
> `Source/Varde/for_appShellState/when_deciding_who_may_open_a_parent_screen.ts` holds one half — it
> asserts `resolveAccess(child)` is `'not-allowed'` and `navItemsFor(child)` is `[]`, so widening
> `resolveAccess` to admit an ordinary member goes red. The other half is **not verified**: neither
> `houseShellState.ts` nor `for_houseShellState/` exists yet, and nothing can assert a shell that has
> not been written. The mutation that settles it once it lands — give `resolveHouseAccess` a
> `'parent'` default and confirm a child is refused the agenda.
> **Raised by:**
> [`agent-reports/research-frontend-briefs.md`](../agent-reports/research-frontend-briefs.md) §3 —
> the information architecture five module frontends are blocked on

## Decision needed

Five modules have backends, generated proxies and specs, and no React surface at all: Calendar,
Kitchen, Planning, Routines, Notifications. Twelve screens have to mount somewhere.

Today's routing, read from `Source/Varde/.frontend/App.tsx`, is four routes — the child's board,
progress and prizes, plus `<Route path='/parent/*' element={<AppShell />} />`. The child side has no
navigation chrome whatsoever; `Source/Varde/Chores/Board/BoardView.tsx` draws buttons that call
`onOpenProfile`, `onOpenRewards` and `onOpenParentScreens`.

So: fold the twelve into `/parent/*`, hang them off the board, or give the shared ones a shell of
their own?

## Why it's needed

**`/parent/*` is not a neutral container.** It is the chore-and-reward economy in an adult register —
a payout queue, a chore catalogue, a reward catalogue, the family list, household setup — and
`UX.md` §2.3 explicitly allows it to look like admin software. Putting this week's dinners, the
shopping list, the family calendar and the morning routine behind that door says those things are
*administration, performed by parents, upon a household*.

[D7](README.md) says the opposite, and it is the ruling this one is downstream of: the whole
household, not a kids' chore app. `CALENDAR.md` §2 draws the picture concretely — *"A ten-year-old
writing down her own football training is the shared calendar working"* — and she cannot do that from
a screen that refuses children by definition. The same holds for the question `KITCHEN.md` §2 says
the module exists to answer: *"'what's for dinner' is the most-asked question in the house and it
must be answerable by whoever is standing at the tablet."* A route table is a statement about who the
app belongs to, and it is the statement a seven-year-old actually experiences.

The other two options fail mechanically rather than philosophically. Six more buttons on `BoardView`
wrecks the board's density cap and makes the single worst collision point in the repo worse. And
extending `appShellState.resolveAccess` is the cheap-looking option that is the expensive one — that
function currently means *"must be a parent"*, it is the gate in front of money and household setup,
and every screen behind it was written against that meaning.

## Decision

**Three things, and the third is the one most likely to be undone by accident.**

**1. A second shell.** `Source/Varde/HouseShell.tsx` and `Source/Varde/houseShellState.ts`, mirroring
`AppShell.tsx` / `appShellState.ts` exactly — a nav pill row, a `<Routes>` table, and a pure state
module with its own `for_houseShellState/` specs. It mounts with one line in `.frontend/App.tsx`:

```tsx
<Route path='/house/*' element={<HouseShell />} />
```

and is reached by one new `onOpenHouse` button on `BoardView`.

| Path under `/house` | Page | Module | Requires |
|---|---|---|---|
| *(index)* → `today` | `AgendaPage` | Calendar | member |
| `today` | `AgendaPage` | Calendar | member |
| `calendar` | `CalendarWeekPage` | Calendar | member |
| `calendar/:eventId` | `EventDetailPage` | Calendar | member |
| `meals` | `MealWeekPage` | Kitchen | member |
| `lists` | `ListsPage` | Planning | member |
| `lists/:listId` | `ListDetailPage` | Planning | member |
| `routines` | `RoutineTodayPage` | Routines | member |
| `inbox` | `InboxPage` | Notifications | member |

Six nav pills — Today, Calendar, Meals, Lists, Routines, Inbox — the same density as the parent
shell. `/house/today` is the landing, because the agenda is the one screen that answers all three of
the household's standing questions at once.

**2. Parent-only *authoring* stays on `/parent/*`.** Four new segments in `parentPaths`, drawn after
the existing five, with Pay out still first:

| Segment | Page | Module | `requires` |
|---|---|---|---|
| `tasks` | `TaskBoardPage` | Planning | `parent` |
| `kitchen` | `MealPlannerPage` | Kitchen | `parent` |
| `routineplans` | `RoutineCatalogPage` | Routines | `parent` |
| `settings` | `NotificationSettingsPage` | Notifications | `parent` |

**Calendar deliberately gets no parent screen.** Scheduling is open to `Child`, `Parent` and
`Administrator` on purpose, so the schedule, reschedule and cancel controls live in a sheet on
`/house/calendar` and the server refuses what it should. Render the refusal; never re-implement the
rule in the client.

**3. `appShellState.resolveAccess` is not extended.** An independent `resolveHouseAccess`, with a
`'member' | 'parent'` requirement, lives in `houseShellState.ts`. The shared file is untouched.

## Reason

**On the shell, rather than the fold.** The register is the whole argument. `/parent/*` may look like
admin software precisely because everything behind it *is* administration — settling money, pricing
work, deciding who lives here. Household logistics is not that. It is the part of the app the family
uses together, and the seven-year-old is a first-class reader of every screen in the table above. A
URL she is not allowed to type is a product statement, and this one would say the family's week
belongs to the adults.

**Why the shared file must stay untouched, in two independent registers.** *Semantically:*
`resolveAccess` answers one question — may this person into the parent surfaces — and its three
distinct refusals (`signed-out`, `not-allowed`, `administrator-only`) exist because they read
differently to the person holding the device. Adding a `'member'` requirement makes the *default
answer* of a refusing function permissive for one caller, and the next person to read it has to know
which caller they are. The screens behind it are the payout queue and household setup; that is not
the function to make subtle. *Mechanically:* the frontend build is five agents working in parallel,
and `appShellState.ts` is the file all five would otherwise touch. A separate module makes the diffs
disjoint by construction rather than by discipline.

**Why not one shell with a role-aware nav.** It is the version that ends up shipped by accident, so
it is worth naming: one `<Routes>` table filtering its pills by role means the child's agenda and the
parent's payout queue live in the same component, and every future screen has to be classified inside
a conditional rather than by which file it is registered in. The two shells differ in the thing that
matters — what they *are for* — and that difference should be visible in the import graph.

**Tradeoff, stated honestly.** Two shells is real duplication: two nav components, two path tables,
two access functions, two spec folders, and a bug fixed in one is not fixed in the other. That cost
is accepted, and it is not small. It buys a gate whose meaning does not depend on who is calling it,
in front of the only screens in this app that move money.

The second cost is on the board. The child's densest screen gains a fourth button, and the household
now has two front doors to learn. `/house/today` being the landing is the mitigation — one tap
reaches the screen that answers "what is happening today", and the pills carry the rest. If that
proves to be one button too many, the answer is to reconsider what `BoardView` draws, not to fold the
shells back together.

## Scope

| Where | What |
|---|---|
| `Source/Varde/HouseShell.tsx` | **new** — the shell: nav pill row, `<Routes>`, the access gate |
| `Source/Varde/houseShellState.ts` | **new** — `housePaths`, `houseNavItems`, `resolveHouseAccess`, `landingHouseScreenFor` |
| `Source/Varde/for_houseShellState/` | **new** — its specs, mirroring `for_appShellState/` |
| `Source/Varde/.frontend/App.tsx` | one line and one import |
| `Source/Varde/Chores/Board/BoardView.tsx`, `BoardPage.tsx` | one `onOpenHouse` prop, one `Button`, one `navigate('/house')` |
| `Source/Varde/appShellState.ts` | four new `parentPaths` keys and four `parentNavItems` entries — **and nothing else** |
| `Source/Varde/AppShell.tsx` | four new routes wrapped in the existing parent gate |
| Twelve page files | each inside its own module's slice folder, per [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) |

Those shared files are touched **once, by one integrator, before the module agents start** —
`research-frontend-briefs.md` §9.1 is the collision plan and it exists because after that pre-flight
the five agents' diffs do not overlap at all.

**These must never exist:** a third shell; a `requires: 'administrator'` entry in `houseShellState`
(household setup stays on `/parent/*`, where its refusal already reads correctly); a `/house` screen
that hides a control a child is allowed to attempt, rather than rendering the server's refusal; and
above all a later "deduplication" that merges `resolveHouseAccess` back into `resolveAccess`. The
duplication is the decision, not an oversight — say so in both files' JSDoc, because the two
functions will look like an obvious merge to anyone who meets them without this file.

Neither shell is a security boundary. Every query and command behind both carries its own `[Roles]`
on the server, and a member who types a URL gets an unauthorized result rather than someone else's
data — see the note already carried in `appShellState.resolveAccess`.
