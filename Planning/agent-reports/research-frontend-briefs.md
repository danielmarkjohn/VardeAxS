# Frontend implementation briefs — Kitchen, Planning, Calendar, Routines, Notifications

Five modules have a complete backend, green specs and generated TypeScript proxies, and **no React
surface at all**. This document turns the design corpus into build instructions for them.

It is written to be built from. Every hook name, property name, route and role in it was read out of
the generated `.ts` proxy in the slice folder on 2026-08-07, not remembered. Where something could
not be verified it says so in the text rather than guessing — see
[§10 What is not verified](#10-what-is-not-verified).

**Read before building:** [`.ai/rules/general.md`](../../.ai/rules/general.md) ·
[`react.md`](../../.ai/rules/react.md) · [`frontend.md`](../../.ai/rules/frontend.md) ·
[`localization.md`](../../.ai/rules/localization.md) · [`domain.md`](../../.ai/rules/domain.md) ·
[`.ai/skills/write-react-surface/SKILL.md`](../../.ai/skills/write-react-surface/SKILL.md).

---

## 1. Ground truth, read from the tree

### 1.1 Paths

The project was renamed from `Home`/`HomeApp` to **Varde**. The source root is `Source/Varde/`.
The design docs under `Planning/design/` and several rule files still say `Source/Home/` — **the docs
are stale, the tree is right.** Namespaces are `Varde.*`; some generated-proxy headers still name
`Home.*` types because they were generated before the rename finished. Do not "fix" a generated file.

| What | Where |
|---|---|
| Vite host | `Source/Varde/.frontend/` — `App.tsx`, `vite.config.ts`, `index.css`, `tsconfig.json` |
| Design system | `Source/Varde/Components/` (one barrel `index.ts`), `Source/Varde/DesignSystem/` |
| Locales | `Source/Varde/Locales/{en,no}/<module>.ts`, aggregated in each `index.ts` |
| Parent shell | `Source/Varde/AppShell.tsx` + pure `Source/Varde/appShellState.ts` |
| Slice surface | `Source/Varde/<Module>/…/<Slice>/` beside the `.cs` and the generated `.ts` |
| Refusal helper | `Source/Varde/commandProblems.ts` — `commandProblems`, `commandProblemsOrFallback` |

### 1.2 Gates

From the repository root: `yarn compile` · `yarn lint` · `yarn test` · `yarn build`. Zero errors.
Vitest collects `../**/for_*/when_*/**/*.ts` and `../**/for_*/**/when_*.ts`, and **excludes
`**/given/**`** — shared builders go in `given/` and are imported, never collected.

### 1.3 The proxy hook shapes, verbatim

Three shapes, and the difference between them decides how a screen refreshes.

**Snapshot query** (`extends QueryFor<T>` — the C# returns `Task<T>`):

```ts
static use(args?: ForMemberParameters, sorting?: Sorting):
    [QueryResultWithState<RoutineToday[]>, PerformQuery<ForMemberParameters>, SetSorting]
```

Three-tuple. **It does not refresh itself.** After a command mutates the data behind it you must call
the `PerformQuery` yourself — that is exactly what `Rewards/Queue/PayoutQueuePage.tsx` does with
`const [result, refresh] = Outstanding.use();` … `await refresh();`. `PerformQuery` is a **fresh
closure every render**, so hold it in a ref rather than a dependency array (this is the note from
report `ae8b20f7fc2346d34`).

A query with no parameters drops the `args` slot: `static use(sorting?: Sorting): [..., PerformQuery, SetSorting]`.

**Observable query** (`extends ObservableQueryFor<T>` — the C# returns `ISubject<T>` via
`collection.Observe()`):

```ts
static use(sorting?: Sorting): [QueryResultWithState<Dish[]>, SetSorting]
static useChangeStream(getKey?: (item: Dish) => unknown, sorting?: Sorting): ChangeSet<Dish>
```

**Two-tuple — there is no refresh function, because there is nothing to refresh.** It pushes over
SSE. `Household/Members/Listing/MemberPicker.tsx` uses this form: `const [members] = AllMembers.use();`

**Command:**

```ts
static use(initialValues?: ICompleteStep): [CompleteStep, SetCommandValues<ICompleteStep>, ClearCommandValues]
```

Three-tuple, **not four**. Set properties on the instance, `await command.execute()`, branch on
`commandResult.isSuccess`, and put `commandResult.validationResults.map(v => v.message)` +
`commandResult.exceptionMessages` through `commandProblemsOrFallback`.

Every query class also carries `useSuspense`, `useWithPaging`, `useSuspenseWithPaging` and
`static when(condition: boolean)` for a conditional query. `when(...)` is how you defer a query until
you have its parameter: `RoutineById.when(!!routineId).use({ routineId })`.

### 1.4 `@cratis/fundamentals`, read from the installed `.d.ts`

```ts
class Guid     { static readonly empty: Guid; static create(); static parse(s: string);
                 static isGuid(s: string); equals(o: object): boolean; toString(); toJSON() }
class DateOnly { year: number; month: number /* 1-based */; day: number;
                 static from(y, m, d); static parse(s); static fromDate(d: Date);
                 toDate(): Date; toString(); equals(o) }
class TimeOnly { hour; minute; second; millisecond;
                 static from(h, m, s?, ms?); static parse(s); toString(); equals(o) }
```

- **Compare with `.equals()`, never `===`.** Two `Guid`s for the same value are different objects.
- **Unset sentinels.** The backend never uses `null`. An unset `Guid` is `Guid.empty`; an unset
  `DateOnly` is C# `DateOnly.MinValue`, i.e. **year 1**; an unset `TimeOnly` is `00:00`. Every screen
  in this document has to render at least one of them as "nothing" rather than as a real value.
  `Rewards/Queue/payoutQueueState.ts` already has the tolerant helpers `toDateParts`, `formatDay`
  and `intlLocale(locale)` with a `minimumYear = 2` guard — **copy that shape, do not re-invent it**
  (it also tolerates a raw `'YYYY-MM-DD'` string, because the wire shape is not something this
  document verified).
- ⚠️ **An all-day calendar entry is `startsAt === 00:00`, indistinguishable from midnight** — see
  `CALENDAR.md` §1. Use `CalendarOccurrence.isAllDay` / `UpcomingEvent.isAllDay`, never a time check.
- ⚠️ **`resolve.dedupe` pins `@cratis/fundamentals` for a reason.** Two copies give two `Guid` class
  identities and every Guid-carrying POST fails serialization. Do not touch it.

### 1.5 Two generator quirks that will mislead a builder

**(a) Private C# helpers are emitted as query proxies with `roles: []`.** The generator reflects over
the compiled assembly and has picked up `static` methods that are private or are pure factory
functions. They have routes and `use()` hooks and are **not screen data sources**. Verified against
the C#:

| Leaked proxy | Real C# |
|---|---|
| `Kitchen/Calendar` → `Compose` | `static async Task<KitchenWeek> Compose(DateOnly monday, IReadModels)` — private |
| `Kitchen/Balancing` → `DinnersFrom` | `static async Task<List<EatenDinner>> DinnersFrom(IReadModels)` — private |
| `Kitchen/Usually` → `Remember` | `static RememberedDish Remember(Dish, …)` — private |
| `Calendar/Agenda` → `Compose`, `Fold` | private / a public pure fold |
| `Calendar/Week` → `Compose`, `Calendar/Day` → `Compose`, `Calendar/Upcoming` → `Compose`, `From` | private |
| `Planning/Tasks/Board` → `From`, `Ordered` | private |
| `Notifications/Inbox` → `NothingReadYet` | `public static MemberReadReceipts NothingReadYet(MemberId)` — a reducer seed |
| `Notifications/Preferences` → `Unspoken` | `public static MemberNotificationPreferences Unspoken(MemberId)` — a reducer seed |

**`roles: []` on its own does not mean "leaked".** `Household/Members/Listing/AllMembers` also has
`roles: []` and is the real, deliberately anonymous query the member picker runs while signed out.
The test is the C# declaration, not the array.

**(b) `Kitchen/Usually/ForOccasion` lost its parameter.** The C# is
`ForOccasion(Occasion occasion, IReadModels, IHouseholdClock)` with `[Roles(Child, Parent, Administrator)]`,
but the generated proxy has **no `ForOccasionParameters` interface, an empty `parameterDescriptors`
array, and `static use(sorting?)` that passes `undefined` as args**. The enum parameter was dropped.
This is the module's headline feature ("what do we usually have at Christmas") and **it cannot be
called with an occasion from the browser today**. It is a backend/generator bug, not a frontend one —
see [§10](#10-what-is-not-verified). The other three `Usually` queries take no parameters in C# and
are fine.

### 1.6 The client-side validator trap — read this before writing any form

Eight commands and one query in these five modules ship a **generated client-side validator** that
runs *before* the HTTP call and short-circuits it:

```ts
export class AddItemValidator extends CommandValidator<IAddItem> {
    constructor() {
        super();
        this.ruleFor(c => c.note).maxLength(500);
        this.ruleFor(c => c.quantity).maxLength(20);
        this.ruleFor(c => c.title).notEmpty();
        this.ruleFor(c => c.title).maxLength(80);
    }
}
```

`Command.execute()` in `@cratis/arc` runs `this.validation?.validate(this)` first and returns
`CommandResult.validationFailed(...)` without touching the network. The messages are **hard-coded
English inside the library** — `NotEmptyRule`'s constructor passes
`"'{PropertyName}' must not be empty."`, and `{PropertyName}` is replaced with the camelCase property
name. A Norwegian household submitting an empty list-item title therefore sees
`'title' must not be empty.` and the localized server message never fires.

Every generated validator in the five modules, read verbatim. **The `maxLength` numbers are also the
`maxLength` attributes your inputs should carry**, so this doubles as the field-length reference:

| Validator | File | Rules |
|---|---|---|
| `RegisterValidator` | `Kitchen/Register/Register.ts` | `name` **notEmpty**, `name` ≤ 60, `ingredients` ≤ 2000 |
| `ForValidator` *(query)* | `Kitchen/Suggestions/Suggestions.ts` | `name` **notEmpty**, `name` ≤ 60, `ingredients` ≤ 2000 |
| `AddItemValidator` | `Planning/Lists/AddItem/AddItem.ts` | `title` **notEmpty**, `title` ≤ 80, `quantity` ≤ 20, `note` ≤ 500 |
| `StartValidator` | `Planning/Lists/Start/Start.ts` | `title` **notEmpty**, `title` ≤ 60 |
| `AddValidator` | `Planning/Tasks/Add/Add.ts` | `title` **notEmpty**, `title` ≤ 120, `note` ≤ 500 |
| `AddStepValidator` | `Routines/AddStep/AddStep.ts` | `when` ≤ 80, `then` ≤ 80 — **no `notEmpty`** |
| `DefineValidator` | `Routines/Define/Define.ts` | `title` **notEmpty**, `title` ≤ 40 |
| `ScheduleValidator` | `Calendar/Events/Schedule/Schedule.ts` | `title` **notEmpty**, `title` ≤ 80, `notes` ≤ 1000, `location` ≤ 200 |
| `QuietHoursValidator` | `Notifications/Preferences/QuietHours/QuietHours.ts` | `from` 0–23, `until` 0–23 |

⚠️ **`ForValidator` is a `QueryValidator` on the tag-suggestion query.** It has `name` **notEmpty**,
so calling `Suggestions.For.use({ name: '', ingredients })` on an empty form will fail client-side.
Use `For.when(name.trim().length > 0).use({ … })`.

**The mitigation is an input affordance, not a duplicated rule.** Disable the submit control while a
`notEmpty` field is blank, and set the input's `maxLength` attribute to the number in the table above.
Then the client rule cannot fire and every refusal a person actually sees comes from the server,
localized. Do *not* write a message for it in `strings` — that would be re-implementing a server rule,
which `react.md` forbids. Report the English leak upward instead; it is pre-existing
(`Chores/Define/DefineValidator` has the same shape).

Note what is **not** in the table: every *domain* rule — a Plikt cannot pay, a plan cannot land in
the past, quiet hours cannot start and end at the same hour, a routine cannot exceed
`AddStepValidator.MaximumSteps = 7`, a step needs a *når* — lives on the server only, and its message
arrives already localized. Those are the ones to render through `commandProblemsOrFallback`.

### 1.7 The three-file split, and where specs go

```
Source/Varde/<Module>/<Feature>/<Slice>/
├── <Slice>.cs                  backend
├── <Slice>.ts                  generated — never edited
├── <name>State.ts              pure decisions: grouping, ordering, what a card is. No React, no clock
├── <Name>View.tsx              markup, props only
├── <Name>Page.tsx              the query, the command, the timers, the local signals
├── for_<name>State/
│   ├── given/…                 builders (excluded from vitest collection)
│   └── when_<behaviour>/and_<the case>.ts
└── index.ts
```

⚠️ **Never name a page `<Slice>.tsx` beside the generated `<Slice>.ts`.** TypeScript `include`
globbing keeps only the higher-priority extension and silently drops the component from the `tsc`
program.

**Write the state module first.** Declare its inputs *structurally* (`interface EntryLike { … }`)
rather than importing the generated classes, exactly as `payoutQueueState.ts` does — the read models
satisfy the shape, so the page passes them straight through, and a spec can build a plain object
without instantiating a `Guid` or booting Arc.

---

## 2. Rules that bind every screen in this document

### 2.1 Localization — the single most common way work here fails its gate

`react/jsx-no-literals` is an **error**, configured as
`{ noStrings: true, ignoreProps: true, allowedStrings: ['—', '+', '*', '0'] }`.

Two consequences a builder must internalise:

1. A bare word between tags is a build failure. Every word comes from `strings`.
2. ⚠️ **`ignoreProps: true` means eslint will NOT catch a raw string passed as a prop.**
   `<PageHeader title='Meals' />` and `<IconButton label='Close' />` lint clean and are still
   violations of [`localization.md`](../../.ai/rules/localization.md). Green lint is not proof.

Adding a module means `Locales/en/<module>.ts` **and** `Locales/no/<module>.ts`, plus the import and
entry in **both** `index.ts` aggregators. `en` is the shape — `Strings` is `typeof en` — so a key
added to `en/` is a `tsc` error until `no/` has it. The reverse (a stale key in `no/`) is caught by
`Locales/for_localeKeyParity/when_comparing_en_and_no_locales.ts`, which reads both trees from disk.

Placeholders are named and filled with `format(template, values)` from `Strings`.
`useLocale()` gives `{ locale, setLocale }` for `Intl` formatting.

⚠️ **`strings.app.name` is still `'Home'`.** It is stale after the rename. Not any one module's job,
but worth flagging in whichever PR lands first.

### 2.2 The deliberate absences — none of these may be built

From [`domain.md`](../../.ai/rules/domain.md) and each module's own design doc. Every one of these is
a product decision, not a gap:

- **No quality scoring, no ratings, no approval step.**
- **No point deduction, no penalties, no negative events.** Nothing decreases, ever.
- **No leaderboards, no rankings, no comparison between members.**
- **No streak punishment.**
- **Kitchen: no plan-adherence score.** `DishMade` carries no link to the plan it fulfilled. The week
  view must not draw a "planned but not made" cross, a followed-through tick, or any weekly figure.
- **Kitchen: no verdicts in the balance engine.** `ObservationKind` is `PlentyOfLately` /
  `NoneYetThisWeek` / `NotForAWhile` — never `TooMuch`, never `Missing`. `ObservationTone` stops at
  `Suggestion` — there is no `Warning`, no `Violation`, no severity number, and **the UI must not add
  a red or amber treatment that reintroduces one.**
- **Planning: nothing is gamified and nothing is attributed.** `ItemTicked` carries only the line id;
  `TaskCompleted` carries nothing at all. No "ticked by", no avatar on a ticked line, no per-member
  count. `HOUSEHOLD.md` §4: *"A measurement of housework between cohabiting adults gets used in an
  argument. Not maybe, not eventually — it is what such numbers are for."*
- **Routines: nothing counts what was not done.** No missed count, no adherence rate, no streak, no
  broken-chain flag. `ROUTINES.md` §5: *"This app reports. It does not nag."*
- **Calendar: no uncancel, no per-occurrence exception, no monthly or yearly recurrence, no
  reminders and no notifications.** `EventCancelled` carries nothing — not who, not when, not why —
  so there can be no "cancelled by" chip and no reason field.
- **Notifications: no kind for something that did not happen.** No "chore overdue", no "nothing done
  today", no "you still owe Emily 40 kr". `NOTIFICATIONS.md` §2: *"A notification in this app reports
  a fact. It never chides, never says 'you forgot', and never counts what somebody failed to do."*
- **No web push.** `WebPushNotificationChannel` sends nothing, there is no VAPID key, no subscription
  store and **no subscribe command in any proxy**, so a subscribe button has nothing to call.
  `NEURODIVERGENCE.md` §6.6 asks for push to be closed as decided-no outright. Build the pull
  surfaces; do not build enrolment. See [§8.5](#85-what-notifications-must-not-become).

### 2.3 Wall tablet and seven-year-old, as numbers

From `UX.md` §5 and the tokens in `DesignSystem/tokens.css`. These are functional requirements.

| Token | Value | Used for |
|---|---|---|
| `--spacing-tap` | **2.75rem / 44 px** | WCAG floor. Adult chrome only. Nothing in Varde is smaller. |
| `--spacing-tap-child` | **4rem / 64 px** | A seven-year-old's fingertip plus aiming error. Every control on a child surface. |
| `--spacing-tap-kiosk` | **5.5rem / 88 px** | Arm's length, standing, possibly with wet hands. |

- `Button` sizes are `sm | md | lg | child | kiosk`. **Any control a child uses is at least `child`.**
  `child` = `min-h-tap-child`, `kiosk` = `min-h-tap-kiosk`. There is no size under 44 px.
- Everything tappable carries `pressable` from `Components/styles.ts`. The 0.97 scale is the only
  acknowledgement a tap gets on a tablet with no haptic motor, and it fires **on press, before the
  command is sent**.
- Smallest text on a child surface is `text-home-body-s` (16 px). `text-home-caption` (14 px) is
  **parent/admin chrome only**. Line height never below 1.4. Prose capped at ~34 rem.
- Kiosk mode is `html[data-surface="kiosk"]`, which moves the root font size 16 px → 20 px. Everything
  is in `rem`, so **there is no parallel kiosk component tree** — pass `variant='kiosk'` to
  `PageShell` where the layout genuinely differs and otherwise write one screen.
- `PageShell variant='kiosk'` **does not scroll, by design**. An admin table on a wall tablet gets
  `variant='phone'` instead — `AppShell.tsx` already does exactly that:
  `const variant = surface === 'desktop' ? 'desktop' : 'phone';`
- **Colour is never the only signal.** Every status ships an icon shape *and* a fill. `UX.md` §5.4:
  *"Remove all colour and the board still parses. That is the test."*
- Icon-only controls: `IconButton` requires `label`. Headings stay ordered. `.home-focus-ring` is
  never removed. Light and dark both work; never read or hard-code a colour.
- ⚠️ **Never build a class name by interpolation.** Tailwind scans source with a regex at build time,
  so an interpolated class is never emitted — while the inspector shows it applied. Use `cn()` or a
  lookup map.

### 2.4 What must not require typing

- The child loop is **two taps**: face, chore. `UX.md` §1: *"A seven-year-old must be able to do the
  whole loop … without reading a full sentence and without an adult standing next to her."*
- Concretely for these five modules: **ticking a list item, completing a routine step, undoing a
  step, reading the week, reading the agenda and reading the inbox must all be tap-only.** Every
  text-entry surface (register a dish, define a routine, schedule an event, add a list, add a task)
  is a parent surface or a sheet a parent opens, and is allowed a keyboard.
  - The one deliberate exception: `AddItem` on a list is `Child, Parent, Administrator` by design
    (`HOUSEHOLD.md` §2 — *"the person who drank the last of the milk is the household's only witness
    to the fact"*). Give it a large `child`-sized field and a title-only form; quantity and note stay
    optional and out of the way.
- **No system soft keyboard on a fixed-grid control**, and no layout that moves under a finger.

### 2.5 Voice — the four phrasing rules

From `NEURODIVERGENCE.md` §3.1. They apply in order, first match wins, and they are the reason the
existing locale files read the way they do.

1. **Describe the world, not the person.** No second person. `du` / `you` near-absent from child
   surfaces.
2. **Indicative, not imperative.** No command-form verb as a card title, button label or empty state.
3. **Record, not verdict.** State what happened, never how well.
4. **Never ask a question whose only acceptable answer is yes.** "Klar?" is an imperative wearing a
   question mark.

Plus the ceiling: ~6-year-old vocabulary, no sentence over eight words on a child surface, numbers
over words, no idioms. Icon **and** word — `NEURODIVERGENCE.md` §6.10 is explicit that stripping the
word is the mistake, not adding the icon.

Empty states carry information, not absence. `EmptyState tone='celebrate'` exists because *"an empty
chore board at 17:00 means the child has finished everything, which is the single best outcome the
app has."* An emptied inbox and a finished routine are the same shape.

### 2.6 Motion and interruption

- Transform and opacity only. Nothing blocks. Under half a second for the common case.
- Nothing over **3 Hz**, ever. No autoplay of anything.
- `prefers-reduced-motion: reduce` collapses everything to ~1 ms globally; nothing may be lost when
  it does.
- **No countdown with a failure state.** `NEURODIVERGENCE.md` §3.3.3: *"Timers: count up, never down;
  started by a person, never by the app … running out must produce nothing at all."* This binds the
  Routines runner directly.
- **Nothing may interrupt.** No toast for a Kitchen observation, no banner, no badge that escalates,
  never red, never a count of days.

---

## 3. The information architecture — a decision the docs left open, and a proposal

`CALENDAR.md` §5.6 and `HOUSEHOLD.md` §5.1 both name navigation as **the** blocker, and `UX.md` §3's
eleven-screen inventory predates all five modules — it has no Kitchen row, no Lists row, no Calendar
row and no Routines row. So the IA below is a **proposal that needs the owner's ratification**, not
extracted intent. Everything downstream of it (file paths, the collision plan, the parallel split) is
built on it, so settle it first.

Today's routing, read from `Source/Varde/.frontend/App.tsx`:

```tsx
<Route path='/' element={<BoardPage />} />
<Route path='/progress' element={<ProfilePage />} />
<Route path='/rewards' element={<ShowcasePage />} />
<Route path='/parent/*' element={<AppShell />} />
<Route path='*' element={<Navigate to='/' replace />} />
```

The child side has **no nav chrome at all** — `BoardView` draws buttons that call `onOpenProfile`,
`onOpenRewards` and `onOpenParentScreens`. Adding six more buttons there would wreck the board's
density cap and make `BoardView.tsx` the worst collision point in the repo.

### The proposal: a second shell at `/house/*`

`/parent/*` is the **chore-and-reward economy** in an adult register. The five new modules are
**household logistics**, read by everyone including a seven-year-old. They want their own shell.

**`Source/Varde/HouseShell.tsx` + `Source/Varde/houseShellState.ts`**, mirroring `AppShell.tsx` /
`appShellState.ts` exactly (nav pill row, `<Routes>`, a pure state module with its own specs), mounted
with one line in `.frontend/App.tsx`:

```tsx
<Route path='/house/*' element={<HouseShell />} />
```

and reached by one new `onOpenHouse` button on `BoardView`.

Do **not** extend `appShellState.resolveAccess` — it hardcodes "must be a parent". Write an
independent `resolveHouseAccess` in `houseShellState.ts` with a `'member' | 'parent'` requirement, so
the shared file is untouched and the new rules get their own `for_houseShellState/` specs.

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

Six nav pills — Today, Calendar, Meals, Lists, Routines, Inbox — which is the same density as the
parent shell. `/house/today` is the landing, because the agenda is `CALENDAR.md`'s stated payoff and
is the one screen that answers all three questions at once.

Parent-only *authoring* screens go on the existing `/parent/*` shell, which `UX.md` §2.3 explicitly
allows to look like admin software. Four new segments in `parentPaths`:

| Segment | Page | Module | `requires` | Icon |
|---|---|---|---|---|
| `tasks` | `TaskBoardPage` | Planning | `parent` | `list` |
| `kitchen` | `MealPlannerPage` (planner + registry) | Kitchen | `parent` | `utensils` *(new)* |
| `routineplans` | `RoutineCatalogPage` | Routines | `parent` | `repeat` *(new)* |
| `settings` | `NotificationSettingsPage` | Notifications | `parent` | `settings` |

Drawn order after the existing five: `payouts, chores, rewards, family, household, tasks, kitchen,
routineplans, settings`. Pay out stays first — it is the only screen with a deadline attached.

**Calendar gets no parent screen.** Scheduling is `Child, Parent, Administrator` on purpose
(`CALENDAR.md` §2: *"A ten-year-old writing down her own football training is the shared calendar
working"*), so the schedule/reschedule/cancel controls live in a `Sheet` on `/house/calendar` and the
server refuses what it should. Render the refusal; do not re-implement the rule.

---

## 4. Kitchen

Backend: `Source/Varde/Kitchen/`. Design: [`KITCHEN.md`](../design/KITCHEN.md).
Role split, from `KITCHEN.md` §2: **every command is parents-only; every query is open to everyone**,
because *"'what's for dinner' is the most-asked question in the house and it must be answerable by
whoever is standing at the tablet."*

### 4.1 Screens

#### K1 — `MealWeekPage` — the week, for everyone
`/house/meals` · kiosk + phone · every member reads it · **build first**

Seven columns (kiosk) / seven stacked days (phone), Monday-anchored, **all seven days always drawn
including the empty ones** — `Calendar.cs`: *"A week view that omits the days nothing is planned for
is a list, and a list cannot show a household the gap on Thursday, which is the single most useful
thing a meal planner renders."*

Each day carries **two separate lists, never merged**: `planned` and `made`. `Calendar.cs` again:
*"Before dinner the question is 'what are we having'; after it, 'what did we have'. A merged list
makes the frontend re-derive that split on every render."*

Each entry shows its name plus its tag chips — `mainIngredients`, `diet`, `effort`, `attention` — so
*"'three meat, no fish' is visible from the calendar itself."*

Below the grid: the **observations strip** from `Balancing.Today`. Three states, and the read model
tells you which:

| `describedDinners` | `observations` | What the strip says |
|---|---|---|
| `< 10` | empty | "not started yet" — the engine has fewer than ten tagged dinners on record |
| `>= 10` | empty | nothing to notice. **Silence is the normal week.** |
| `>= 10` | 1–3 lines | one line per observation |

`Balancing.cs` says `describedDinners` exists precisely *"to tell an empty list apart from a silent
one … and the frontend can say so instead of implying the week was unremarkable."*

Parent-only controls appear inline, gated by `useIdentity()` as a **rendering hint only**: on a
`planned` entry (`entry.plan` is not `Guid.empty`) a move and a clear; on a past day, a "write up what
we had"; on a future or today's day, "plan something".

Hooks:

```ts
import { ThisWeek, ForWeekOf, type KitchenWeek, type KitchenDay, type CalendarEntry } from './Calendar';
import { Today as BalanceToday, type MealBalance } from '../Balancing/Balancing';

const [week, refreshWeek] = ThisWeek.use();
// paging: ForWeekOf takes ANY day, not just a Monday — "today plus seven"
const [week, refreshWeek] = ForWeekOf.use({ date });   // ForWeekOfParameters { date: DateOnly }
const [balance] = BalanceToday.use();
```

| Symbol | File | Kind | Route | Roles |
|---|---|---|---|---|
| `ThisWeek` | `Kitchen/Calendar/Calendar.ts` | `QueryFor<KitchenWeek>` | `/api/kitchen/calendar/this-week` | Child, Parent, Administrator |
| `ForWeekOf` | `Kitchen/Calendar/Calendar.ts` | `QueryFor<KitchenWeek, ForWeekOfParameters>` | `/api/kitchen/calendar/for-week-of` | Child, Parent, Administrator |
| `Today` | `Kitchen/Balancing/Balancing.ts` | `QueryFor<MealBalance>` | `/api/kitchen/balancing/today` | Child, Parent, Administrator |
| `Plan` | `Kitchen/Plan/Plan.ts` | `Command<IPlan, Guid>` — `{ dish?: Guid; on?: DateOnly }` | `/api/kitchen/plan` | Parent, Administrator |
| `Move` | `Kitchen/Move/Move.ts` | `Command<IMove, PlanMoved>` — `{ on?: DateOnly; plan?: Guid }` | `/api/kitchen/move` | Parent, Administrator |
| `Clear` | `Kitchen/Clear/Clear.ts` | `Command<IClear, PlanCleared>` — `{ plan?: Guid }` | `/api/kitchen/clear` | Parent, Administrator |
| `Make` | `Kitchen/Make/Make.ts` | `Command<IMake, Guid>` — `{ dish?: Guid; on?: DateOnly }` | `/api/kitchen/make` | Parent, Administrator |
| `AllDishes` | `Kitchen/Registry/Registry.ts` | `ObservableQueryFor<Dish[]>` | `/api/kitchen/registry/all-dishes` | Child, Parent, Administrator |

⚠️ `ThisWeek` and `Today` are **snapshot** queries — after `Plan`/`Move`/`Clear`/`Make` succeeds you
must call the returned `PerformQuery`. `AllDishes` is observable and refreshes itself.

Read-model shapes:

```ts
class KitchenWeek  { from: DateOnly; to: DateOnly; days: KitchenDay[] }
class KitchenDay   { date: DateOnly; planned: CalendarEntry[]; made: CalendarEntry[] }
class CalendarEntry{ dish: Guid; name: string; kind: DishKind; mainIngredients: MainIngredient;
                     diet: DietStyle; effort: Effort; attention: Attention; plan: Guid }
class MealBalance  { on: DateOnly; describedDinners: number; observations: BalanceObservation[] }
class BalanceObservation { kind: ObservationKind; tone: ObservationTone; subject: BalanceSubject;
                           count: number; weeks: number }
```

Command rules that shape the affordances (server-enforced; the UI should not offer what will be
refused): `Plan` is rejected for a day already past; `Move` is rejected once cleared or into the past;
`Make` is rejected for a future day. A dish may legitimately be planned twice on one day —
*"an intention, not a dish."*

⚠️ **The move gesture is unspecified.** `Calendar.cs` says only *"the calendar can offer to move or
clear it."* Given 88 px kiosk targets and the `UX.md` §6.5 anti-pattern *"any animation that moves a
tap target the user is aiming at"*, **tap-the-entry-then-tap-the-day** is the safer reading. Flag it
as a choice, do not present drag-and-drop as design intent.

#### K2 — `MealPlannerPage` — the parent's planner and registry
`/parent/kitchen` · phone + desktop · parents · **build second**

The same week, denser, with the authoring controls first-class rather than inline, plus the dish
registry beside it. A dish detail sheet shows name / kind / ingredients as **immutable text** — per
`KITCHEN.md` §5 none of them is editable, and there is no delete and no retire — and the only button
is "re-tag".

⚠️ **`Tag` replaces all five dimensions at once, never a delta.** The re-tag form must load the
current tags into the command and post the complete set.
⚠️ **`DietStyle` and `MainIngredient` are mutually exclusive** at both `Register` and `Tag`. The UI
must make "vegan *and* beef" unpickable, not merely rejected.

#### K3 — `RegisterDishSheet` — the registration form
Opened from K2 · parents · **build third**

Name, kind, ingredient note, five tag dimensions. As the parent types name + ingredients (debounced),
call `Suggestions.For` and **pre-tick** the checkboxes it proposes. `Suggestions.cs`:
*"The registration form calls it, ticks the boxes it proposes, and a parent submits `Register` or
`Tag` with whatever they left ticked."* The proposal is **never applied automatically** — there is no
`SuggestionAccepted` event and no path by which the app writes its own tag. Every proposed tick must
be visibly untickable.

```ts
import { For as SuggestTags, type ForParameters, type TagProposal } from '../Suggestions/Suggestions';
import { Register, type IRegister } from './Register';
import { Tag, type ITag } from '../Tag/Tag';

const [proposal, suggest] = SuggestTags.use({ name, ingredients });   // Parent, Administrator only
const [register] = Register.use();
```

`IRegister { attention?: Attention; diet?: DietStyle; effort?: Effort; ingredients?: string;
kind?: DishKind; mainIngredients?: MainIngredient; name?: string; occasions?: Occasion }` → returns a
`Guid`.
`ITag { attention?; diet?; dish?: Guid; effort?; mainIngredients?; occasions? }`.

Tag control shapes, from `KITCHEN.md` §4: `MainIngredient` and `Occasion` are `[Flags]` → multi-select;
`DietStyle`, `DishKind`, `Attention` are plain enums → single-select; **`Effort` is ordered** —
*"a scale rather than a bag"* — so render it as a scale, and `Components/Difficulty.tsx`'s
`DifficultyPicker` is the nearest existing pattern to follow.

#### K4 — `UsuallyPage` — institutional memory
`/house/meals` as a second panel, or its own tab · everyone · **build fourth, and read §1.5(b) first**

Four lists, **ten items each, no scroll and no "show more"** — `Usually.cs`:
*"A list like this is read to be reminded, not browsed. Ten fits on a screen and gets read; the
eleventh never does, and a list long enough to scroll turns remembering into searching."*

```ts
import { AtThisTimeOfYear, NotForALongTime, MostOften, ForOccasion,
         type RememberedDish } from './Usually';

const [seasonal]   = AtThisTimeOfYear.use();   // [result, PerformQuery, SetSorting]
const [forgotten]  = NotForALongTime.use();
const [staples]    = MostOften.use();
```

⚠️ **`ForOccasion` is unusable from the browser today** — the generator dropped its `Occasion`
parameter (§1.5b). Build the three that work and leave a documented hole; do not hand-write a fetch.

⚠️ `RememberedDish.timesMade === 0` means `lastMadeOn` is `DateOnly.MinValue` and
`weeksSinceLastMade` is meaningless. The C# param doc says *"Read this first — at zero, the two
fields below carry sentinels rather than facts."* Never print them at zero.

### 4.2 Components

**Reuse:** `PageShell`, `PageHeader`, `Card`, `Button`, `IconButton`, `EmptyState`, `Sheet`, `Toolbar`,
`Select`, `TextInput`, `Field`, `Icon`, `cn`, `pressable`, `cardSurface`, and the `CommandForm` fields
`HomeTextField`, `HomeSelectField`.

**Needs adding to `Components/`:**
- `Chip` — a small labelled pill for a tag, a kind, a list kind, an event kind. Nothing in the barrel
  does this today (`LevelBadge` and `CoinAmount` are both specific), and **four of the five modules
  need it**. Strongest candidate for a genuinely new shared primitive.
- `WeekStrip` / `DayColumn` — a Monday-anchored seven-day shell. `CALENDAR.md` is explicit that the
  Kitchen and Calendar weeks *"are meant to render side by side on the tablet"* and that *"one pager
  can drive both"*, so the column geometry really is shared. If it turns out to be two different
  layouts, keep them in their slices rather than forcing a bad primitive.
- New `Icon` names: `utensils`, `basket`.

### 4.3 `Locales/en/kitchen.ts` — proposed shape

The observation strings are the only Kitchen copy already approved. `NEURODIVERGENCE.md` §3.1 gives
them verbatim in both languages, and §4.10 gives the rule behind them: *"Drop the second person.
«Dere har ikke spist hvit fisk denne uka» is a comment about the family; «Hvit fisk: sist for fire uker
siden» is a fact about the record. Same information, no addressee, no implied should."*
The shape is `<Subject>: <fact>.`

```ts
const kitchen = {
    nav: { meals: 'Meals', planner: 'Meal plan' },

    week: {
        title: 'This week',
        planned: 'Planned',
        made: 'We had',
        previous: 'Week before',
        next: 'Week after',
        thisWeek: 'This week',
        /** An empty day. A gap is the point of the view, so it is named, not blank. */
        nothingPlanned: 'Nothing planned',
        nothingMade: 'Nothing written up',
    },

    /**
     * ⚠ Composed as `{subject}: {fact}` — never a sentence with a person in it.
     * `NEURODIVERGENCE.md` §4.10. There is no `warning` tone and none may be added:
     * `ObservationTone` stops at `suggestion` and that is a hard constraint on the module.
     */
    balance: {
        heading: 'The record',
        /** Below `TaggedDinnersBeforeNoticing`. Says the engine has not started, not that all is well. */
        notStartedYet: 'Ten described dinners are needed before anything is noticed. So far: {count}.',
        /** Ten or more on record and nothing stood out. */
        nothingToNotice: 'Nothing stands out this week.',
        line: '{subject}: {fact}',
        subject: {
            whiteFish: 'White fish',
            oilyFish: 'Oily fish',
            meat: 'Meat',
            /** ⚠ "Meat-free", not "Vegetarian" — the approved copy in NEURODIVERGENCE.md §3.1. */
            vegetarian: 'Meat-free',
        },
        fact: {
            plentyOfLately: '{count} of the last seven dinners.',
            noneYetThisWeek: 'not yet this week.',
            notForAWhile: 'last time {weeks} weeks ago.',
        },
    },

    dish: {
        name: 'What we call it',
        ingredients: 'What goes in it',
        kind: { dinner: 'Dinner', baking: 'Baking', drink: 'Drink', procedure: 'Steps, not a plate' },
        effort: { quickFix: 'Quick', ordinary: 'Ordinary', aheadOfTime: 'Start early', project: 'A project' },
        attention: { handsOn: 'Needs watching', makesItself: 'Makes itself' },
        diet: { vegetarian: 'Vegetarian', vegan: 'Vegan' },
        occasion: { everyday: 'Everyday', weekend: 'Weekend', guests: 'Guests', christmas: 'Christmas',
                    easter: 'Easter', seventeenthOfMay: '17. mai', holidays: 'Holidays', birthday: 'Birthday' },
        mainIngredient: { whiteFish: 'White fish', oilyFish: 'Oily fish', fish: 'Fish', shellfish: 'Shellfish',
                          seafood: 'Seafood', chicken: 'Chicken', beef: 'Beef', pork: 'Pork', lamb: 'Lamb',
                          game: 'Game', meat: 'Meat' },
    },

    register: {
        title: 'Add to the kitchen book',
        retag: 'Change the tags',
        /** The suggestion chrome. It must read as a proposal, never as a decision. */
        suggested: 'Suggested — untick anything that is wrong',
        save: 'Add it',
    },

    plan:  { add: 'Plan something', move: 'Move it', clear: 'Take it off', chooseDay: 'Which day' },
    make:  { writeUp: 'Write up what we had', chooseDish: 'What did we have' },

    usually: {
        atThisTimeOfYear: 'Around now, other years',
        notForALongTime: 'Not for a long time',
        mostOften: 'What we have most',
        /** ⚠ timesMade === 0 → never print lastMadeOn; it is a sentinel. */
        neverMade: 'Never written up',
        lastMade: 'Last time {weeks} weeks ago',
        timesMade: '{count} times',
    },
} as const;

export default kitchen;
```

### 4.4 Build order and independence

1. **K1 `MealWeekPage`** — reads only. Independent of everything.
2. **K2 `MealPlannerPage`** — needs `AllDishes` and the three plan commands. Depends on K1's state
   module for the week shape; otherwise independent.
3. **K3 `RegisterDishSheet`** — opened from K2. Fully independent once K2 has a slot for it.
4. **K4 `UsuallyPage`** — completely independent of K1–K3; could be built first or by a second pair
   of hands.

---

## 5. Planning — shared lists and household tasks

Backend: `Source/Varde/Planning/`. Design: [`HOUSEHOLD.md`](../design/HOUSEHOLD.md).

`HOUSEHOLD.md` opens with the reason this module matters most:

> This is not a nice-to-have, it is the survival plan. … **gamified chore apps burn out in 2–12
> weeks.** … What families are still opening years later is the **shared list** and the **thing that
> carries the mental load** — the parts that were never a game. So this module is not a sidebar next
> to the board. It is the half of the app that is still running in March.

`NEURODIVERGENCE.md` §4.17 is the strongest verdict in that document: *"Keep entirely — the best part
of the app … **Change nothing.**"* The frontend's job is to expose `Drop`/`Reopen` and `Untick` as
**visible, first-class affordances**, not to bury them in an overflow menu.

The role rule, `HOUSEHOLD.md` §2: **everyone can use a shared surface; only a parent can take one away.**

### 5.1 Screens

#### P1 — `ListsPage` — every active list
`/house/lists` · kiosk + phone · everyone · **build first**

`ActiveLists` returns non-archived lists, **ones with something outstanding first**. Each row is a
big card: the kind's icon, the title, and a count derived from the items already in hand (there is
deliberately no projected count — `Outstanding()` and `Ticked()` are methods over the children).
Tapping opens P2. A `+` starts a new list.

`ListKind` is **an icon and nothing else** — `HOUSEHOLD.md` §1: *"Nothing in the model branches on it
and nothing ever will. It picks an icon so 'Rema' and 'Byggern' do not read as the same errand at
arm's length in a car park."*

```ts
import { ActiveLists, ListById, type HouseholdList, type ListItem } from './Detail';
import { Start, type IStart } from '../Start/Start';

const [lists, refreshLists] = ActiveLists.use();   // [result, PerformQuery, SetSorting]
const [start] = Start.use();
```

#### P2 — `ListDetailPage` — one list, in the shop
`/house/lists/:listId` · phone first, kiosk too · everyone · **build second**

One line per item: a **`tap-child` (64 px) tick target minimum**, the title, the free-text quantity,
and the note if there is one. Ticked lines sink under a divider — they are not removed.
`NEURODIVERGENCE.md` §4.14: *"an item that disappears when you act on it makes the surface unstable,
and a stable surface is worth more here than screen space."*

Ticking is reversible and that is not a courtesy — `HOUSEHOLD.md` §2: *"A fat finger on a phone in a
shop is the most common thing that happens to a shopping list; an app that cannot take it back sends
somebody home without the milk."* So `TickItem` and `UntickItem` are the same target, toggling.

**Quantity is free text, never a stepper.** *"A household writes '2 l', '3 stk', 'ei pakke', 'nok til
helga'. A decimal-and-enum model rejects three of those four."*

Parent-only, and visibly so: `Clear` (ticked lines only, and **rejected when nothing is ticked** — so
the control needs an absent/disabled state) and `Archive`.

| Symbol | File | Kind | Roles |
|---|---|---|---|
| `ListById` | `Planning/Lists/Detail/Detail.ts` | `QueryFor<HouseholdList, ListByIdParameters>` — `{ listId: Guid }` | Child, Parent, Administrator |
| `ActiveLists` | `Planning/Lists/Detail/Detail.ts` | `QueryFor<HouseholdList[]>` | Child, Parent, Administrator |
| `Start` | `Planning/Lists/Start/Start.ts` | `Command<IStart, Guid>` — `{ kind?: ListKind; title?: string }` | Child, Parent, Administrator |
| `AddItem` | `Planning/Lists/AddItem/AddItem.ts` | `Command<IAddItem, ItemAddedToList>` — `{ listId?; note?; quantity?; title? }` | Child, Parent, Administrator |
| `TickItem` | `Planning/Lists/TickItem/TickItem.ts` | `Command<ITickItem, ItemTicked>` — `{ itemId?; listId? }` | Child, Parent, Administrator |
| `UntickItem` | `Planning/Lists/UntickItem/UntickItem.ts` | `Command<IUntickItem, ItemUnticked>` | Child, Parent, Administrator |
| `RemoveItem` | `Planning/Lists/RemoveItem/RemoveItem.ts` | `Command<IRemoveItem, ItemRemovedFromList>` | Child, Parent, Administrator |
| `Clear` | `Planning/Lists/Clear/Clear.ts` | `Command<IClear, Record<string, unknown>>` — `{ listId? }` | **Parent, Administrator** |
| `Archive` | `Planning/Lists/Archive/Archive.ts` | `Command<IArchive, ListArchived>` — `{ listId? }` | **Parent, Administrator** |

```ts
class HouseholdList { id: Guid; title: string; kind: ListKind; items: ListItem[]; isArchived: boolean }
class ListItem      { itemId: Guid; title: string; quantity: string; note: string; isTicked: boolean }
enum ListKind { none, groceries, shopping, hardware, packing, toFix, other }
```

⚠️ `ListById` and `ActiveLists` are **snapshot** queries. Every tick has to re-perform, or hold the
ticked state optimistically and reconcile — but see the note under `AllTasks` for the live
alternative the design doc actually asks for.

#### P3 — `TaskBoardPage` — the household's mental load
`/parent/tasks` · phone + desktop · everyone reads, parents reassign and drop · **build third**

Four bands: overdue, due today, mine, unassigned. `TaskBoardEntry` already carries the booleans;
`taskBoardState.ts` does the banding and nothing else decides it.

- **Unassigned tasks appear on everyone's board rather than nobody's** — *"The mental-load failure is
  never the job somebody owns. It is the one everybody assumed somebody else had."*
- **Overdue is a colour on a screen and nothing else**, computed at read time. A task with **no** date
  is never overdue. And `NEURODIVERGENCE.md` §3.11.9: the board *"must never say '3 overdue' in red at
  a person who is already aware"* — so: a shape as well as a tone (§2.3), no count in red, no badge.
- **`Drop` beside `Complete`, and `Reopen` reversing both.** `HOUSEHOLD.md` §2: *"Without a way to say
  'this no longer needs doing', the only exits are lying that it was done or leaving it to rot."*
  `Reopen` clears **both** the done and the dropped flag.

| Symbol | File | Kind | Roles |
|---|---|---|---|
| `ForMember` | `Planning/Tasks/Board/Board.ts` | `QueryFor<TaskBoardEntry[], ForMemberParameters>` — `{ memberId: Guid }` | Child, Parent, Administrator |
| `ForHousehold` | `Planning/Tasks/Board/Board.ts` | `QueryFor<TaskBoardEntry[], ForHouseholdParameters>` — `{ memberId: Guid }` | Child, Parent, Administrator |
| `AllTasks` | `Planning/Tasks/Register/Register.ts` | **`ObservableQueryFor<HouseholdTask[]>`** | Child, Parent, Administrator |
| `Add` | `Planning/Tasks/Add/Add.ts` | `Command<IAdd, Guid>` — `{ due?: DateOnly; note?: string; owner?: Guid; title?: string }` | Child, Parent, Administrator |
| `Complete` | `Planning/Tasks/Complete/Complete.ts` | `Command<IComplete, TaskCompleted>` — `{ taskId? }` | Child, Parent, Administrator |
| `Reopen` | `Planning/Tasks/Reopen/Reopen.ts` | `Command<IReopen, TaskReopened>` — `{ taskId? }` | Child, Parent, Administrator |
| `Drop` | `Planning/Tasks/Drop/Drop.ts` | `Command<IDrop, TaskDropped>` — `{ taskId? }` | **Parent, Administrator** |
| `Reassign` | `Planning/Tasks/Reassign/Reassign.ts` | `Command<IReassign, TaskReassigned>` — `{ owner?: Guid; taskId? }` | **Parent, Administrator** |

⚠️ `ForHousehold` takes a `memberId` and *"the id only makes `IsMine` mean something"* — it is not a
filter. Pass the signed-in member's id from `useIdentity()`.

⚠️ **`AllTasks` is the observable one**, and `HOUSEHOLD.md` §3 says why it exists: *"live via
`IMongoCollection.Observe()`, because two adults negotiating who rings the plumber are usually looking
at once."* Prefer it where you need live behaviour; use `ForMember`/`ForHousehold` when you want the
board's derived flags and re-perform after a command.

```ts
class TaskBoardEntry { taskId: Guid; title: string; note: string; due: DateOnly; owner: Guid;
                       isOverdue: boolean; isDueToday: boolean; isMine: boolean; isUnassigned: boolean }
class HouseholdTask  { id: Guid; title: string; note: string; due: DateOnly; owner: Guid;
                       isDone: boolean; isDropped: boolean }
```

#### P4 — `AddTaskSheet`
Opened from P3 · everyone · **build fourth**

**One required field: the title.** Owner and due date are optional and must not block save.
`HOUSEHOLD.md` §2: *"An app that demands a name and a date before it will write something down is an
app that stops getting told things — which is precisely the failure this module exists to prevent."*
"Unassign" is `Reassign` with `owner = Guid.empty`; handing something to nobody in particular is a
destination, not a different move.

Max lengths are a **reading-distance** signal, not arbitrary: 60 for a list name, 80 for a shop line,
120 for a task.

### 5.2 Components

**Reuse:** `PageShell`, `PageHeader`, `Card`, `Button`, `IconButton`, `EmptyState`, `Sheet`, `Toolbar`,
`TextInput`, `Field`, `Select`, `Avatar` (for an owner), `Icon`, `cn`, `pressable`.

**Needs adding to `Components/`:**
- `TickRow` — a full-width row whose whole surface is a ≥64 px tick target, with a struck-through
  ticked state and a shape as well as a tone. `ChoreCard` is too specific to reuse, and both P2 and
  the Routines runner want this. Second-strongest candidate after `Chip`.
- `Chip` (shared with Kitchen).
- New `Icon` names: `basket` (shared with Kitchen), `undo`.

⚠️ **`Source/Varde/Planning` has no `PlanningMessages.resx`**, and `HOUSEHOLD.md` §5.2 counts 24
`.WithMessage` English literals in `Planning/**/*.cs`. There are untracked `Resources/PlanningMessages.resx`
and `PlanningMessages.nb-NO.resx` in the working tree, so somebody is mid-fix. **Until that lands,
every list and task validation failure renders in English** in a Norwegian household. Do not paper
over it in the frontend — render what the server says and report the gap.

### 5.3 `Locales/en/planning.ts` — proposed shape

```ts
const planning = {
    nav: { lists: 'Lists', tasks: 'To do' },

    lists: {
        title: 'Lists',
        /** ⚠ Indicative, not imperative — NEURODIVERGENCE.md §3.1 rule 2. */
        empty: 'No lists right now.',
        newList: 'A new list',
        listTitle: 'What is it for',
        outstanding: '{count} left',
        allTicked: 'Everything is ticked',
        kind: {
            groceries: 'Groceries', shopping: 'Shopping', hardware: 'Hardware',
            packing: 'Packing', toFix: 'To fix', other: 'Other',
        },
    },

    list: {
        addItem: 'Another line',
        itemTitle: 'What to get',
        /** ⚠ Free text. Never a number and a unit — HOUSEHOLD.md §1. */
        quantity: 'How much',
        note: 'Anything else',
        /** The divider ticked lines sink under. They are never removed. */
        ticked: 'In the trolley',
        remove: 'Take the line off',
        /** Parent-only. Only ever clears the ticked lines. */
        clearTicked: 'Clear what is ticked',
        archive: 'Put the list away',
        empty: 'Nothing on this list yet.',
    },

    tasks: {
        title: 'To do',
        overdue: 'Was wanted by',
        dueToday: 'Today',
        mine: 'Mine',
        unassigned: 'Nobody has taken these',
        /** ⚠ Celebrate-tone empty state, not a grey "no items". */
        empty: 'Nothing is waiting.',
        newTask: 'Write something down',
        taskTitle: 'What needs doing',
        note: 'Anything worth knowing',
        owner: 'Who',
        nobody: 'Nobody yet',
        due: 'Wanted by',
        noDate: 'No date',
        done: 'Done',
        /** ⚠ Not "give up" and not "cancel". A blessed way to say it stopped mattering. */
        drop: 'No longer needed',
        reopen: 'Put it back',
        reassign: 'Hand it to someone',
    },
} as const;

export default planning;
```

### 5.4 Build order and independence

1. **P1 `ListsPage`** — independent.
2. **P2 `ListDetailPage`** — needs P1 only for the route in. Could be built in parallel by the same
   agent.
3. **P3 `TaskBoardPage`** — entirely independent of P1/P2; different read models, different route.
4. **P4 `AddTaskSheet`** — inside P3.

Lists and tasks share nothing but a locale file. If two agents are available, they split cleanly at
P1+P2 / P3+P4.

---

## 6. Calendar

Backend: `Source/Varde/Calendar/`. Design: [`CALENDAR.md`](../design/CALENDAR.md).

**Every query in the module is open to everyone, without exception** — `CALENDAR.md` §2: *"a shared
calendar the children cannot read is a calendar that only tells the adults anything, and the kitchen
wall tablet has no idea who is standing in front of it."*

Unlike Routines, **the calendar has real clock times**. `TimeOfDay` is a first-class concept and the
doc's worked example is "tannlege tirsdag 14:30". Do not import the Routines anchor rule here.

### 6.1 Screens

#### C1 — `AgendaPage` — the payoff
`/house/today` (the landing) · kiosk + phone · everyone · **build first**

`CALENDAR.md` §3:

> A family does not experience Tuesday as three lists in three screens. A dentist appointment, a fish
> gratin and a bin to put out are **one Tuesday**, and the mental load this app exists to lift is
> precisely the load of holding those three in one head. `HouseholdAgenda` answers it in one call.

Four rendering rules, all from the same section and all binding:

1. **Three labelled groups per day, never one merged timeline with a kind flag.** They answer *"where
   do I have to be"*, *"what are we eating"*, *"what have I said I would do"*, and merging them
   *"forces a lowest-common-denominator shape on three genuinely different things, at which point the
   agenda carries less than the three surfaces it replaced."*
2. **Overdue tasks are pulled forward onto today** (by the backend, when today is in the span) —
   *"Nobody re-reads Tuesday on Wednesday."*
3. **Undated tasks never appear.**
4. **Meals are never filtered by member**, even on a personal agenda.

```ts
import { Today, ThisWeek, ForDays, ForMember,
         type HouseholdAgenda, type AgendaDay, type AgendaMeal, type AgendaTask } from './Agenda';

const [agenda, refresh] = Today.use();                       // no parameters
const [agenda, refresh] = ThisWeek.use();
const [agenda, refresh] = ForDays.use({ days, from });       // ForDaysParameters { days: number; from: DateOnly }
const [agenda, refresh] = ForMember.use({ days, memberId }); // ForMemberParameters { days: number; memberId: Guid }
```

```ts
class HouseholdAgenda { from: DateOnly; to: DateOnly; days: AgendaDay[] }
class AgendaDay  { date: DateOnly; isToday: boolean; events: CalendarOccurrence[];
                   meals: AgendaMeal[]; tasks: AgendaTask[] }
class AgendaMeal { on: DateOnly; dish: Guid; name: string; kind: DishKind; plan: Guid }
class AgendaTask { due: DateOnly; taskId: Guid; title: string; note: string; owner: Guid; isOverdue: boolean }
```

⚠️ `Compose` and `Fold` in the same file are **leaked private helpers** (§1.5a). Use the four above.

#### C2 — `CalendarWeekPage` — the week
`/house/calendar` · kiosk + phone · everyone · **build second**

Monday-anchored, seven days, **empty days always drawn** — the same contract as the Kitchen week and
deliberately shaped as its sibling so the two line up column for column. `ForWeekOf` takes **any**
day, so paging is "today plus seven" rather than a calculation the browser has to get right.

`CalendarWeekDay.isToday` is computed server-side against the household clock — **never derive
"today" in the browser**. `CALENDAR.md` §1: *"'Today', 'this week', 'upcoming', 'overdue' and 'is it
on right now' are computed at query time from `IHouseholdClock.Today()`, every time, everywhere."*

An entry renders as an icon for its `EventKind`, its title, its time (or "all day" when
`isAllDay`), its `location` if present, and its owner's `Avatar` when `owner` is not `Guid.empty`.
A household entry — `owner === Guid.empty` — is drawn as the household's, not as nobody's.

```ts
import { ThisWeek, ForWeekOf, ForMember, type CalendarWeek, type CalendarWeekDay } from './Week';
import { Today, ForDay, TodayForMember, ForMemberOn, type CalendarDay } from '../Day/Day';
import { type CalendarOccurrence, EventKind } from '..';
```

| Symbol | File | Parameters | Roles |
|---|---|---|---|
| `ThisWeek` | `Calendar/Week/Week.ts` | — | Child, Parent, Administrator |
| `ForWeekOf` | `Calendar/Week/Week.ts` | `{ date: DateOnly }` | Child, Parent, Administrator |
| `ForMember` | `Calendar/Week/Week.ts` | `{ date: DateOnly; memberId: Guid }` | Child, Parent, Administrator |
| `Today` | `Calendar/Day/Day.ts` | — | Child, Parent, Administrator |
| `ForDay` | `Calendar/Day/Day.ts` | `{ date: DateOnly }` | Child, Parent, Administrator |
| `TodayForMember` | `Calendar/Day/Day.ts` | `{ memberId: Guid }` | Child, Parent, Administrator |
| `ForMemberOn` | `Calendar/Day/Day.ts` | `{ date: DateOnly; memberId: Guid }` | Child, Parent, Administrator |

```ts
class CalendarWeek    { from: DateOnly; to: DateOnly; days: CalendarWeekDay[] }
class CalendarWeekDay { date: DateOnly; isToday: boolean; events: CalendarOccurrence[] }
class CalendarDay     { date: DateOnly; isToday: boolean; events: CalendarOccurrence[] }
class CalendarOccurrence { eventId: Guid; title: string; kind: EventKind; on: DateOnly;
                           startsAt: TimeOnly; endsAt: TimeOnly; location: string; notes: string;
                           owner: Guid; isAllDay: boolean; isRepeat: boolean }
enum EventKind { none, appointment, school, activity, birthday, holiday, trip, reminder }
```

#### C3 — `ScheduleEventSheet` — putting something on the calendar
A `Sheet` on C2 · everyone (a child may schedule her own) · **build third**

**One command, one screen, recurrence included.** `CALENDAR.md`'s headline UX claim: *"Making
'svømming hver tirsdag' two round trips through two screens is exactly the tax the research names as
the reason family calendars get abandoned."*

`ISchedule { endsAt?: TimeOnly; kind?: EventKind; location?: string; notes?: string; on?: DateOnly;
owner?: Guid; repeatsEvery?: number; repeatsOn?: number; repeatsUntil?: DateOnly;
startsAt?: TimeOnly; title?: string }` → returns a `Guid`. Roles: Child, Parent, Administrator.

- `EventKind` is a **plain enum, single-select** — *"Not `[Flags]`: a thing is one kind of thing."*
- `repeatsOn` is a `Weekdays` bit mask (`Source/Varde/Chores/Weekdays.ts`:
  `monday=1 … sunday=64, schoolDays=31, weekend=96, everyDay=127`). **`Components/WeekdayToggle` and
  `HomeWeekdaysField` already bind exactly this** — reuse them, they are the "recurrence is three
  taps" affordance the doc is asking for.
- `repeatsEvery` is a week interval, 1–52, with `EveryWeek` / `EveryOtherWeek` as the two labels a
  household actually says. `repeatsUntil` unset (`DateOnly.MaxValue` = 9999-12-31) means forever.
- Title max 80, notes max 1000, location max 200 — set the `maxLength` attributes to match §1.6.
- Times are optional. An unset `startsAt` is `TimeOnly` 00:00 and must render as "all day".

#### C4 — `EventDetailPage` — one entry, and what moved
`/house/calendar/:eventId` · everyone · **build fourth**

Current state from `EventById`, history from `ChangesTo`.

**A moved entry must show where it came from.** `CALENDAR.md` §2: *"A moved entry is a change a
family notices. Somebody has already arranged a lift around Thursday. So `EventRescheduled` carries
`From` as well as `To`, and the old day is a fact a read surface can show."*

⚠️ **`EventCancelled` carries nothing at all — not who, not when, not why.** No "cancelled by" chip,
no reason field, no timestamp. *"This app does not keep a record of who changed whose plans."*
⚠️ **There is no uncancel and no delete.** A cancelled entry drops off every surface and stays in the
log; if the dentist is back on, the household schedules it again.

| Symbol | File | Kind |
|---|---|---|
| `EventById` | `Calendar/Events/Detail/Detail.ts` | `QueryFor<CalendarEventDetail, EventByIdParameters>` — `{ calendarEvent: Guid }` |
| `AllEvents` | `Calendar/Events/Detail/Detail.ts` | **`ObservableQueryFor<CalendarEventDetail[]>`** |
| `ChangesTo` | `Calendar/Events/Detail/ChangeLog.ts` | `QueryFor<CalendarEventChangeLog, ChangesToParameters>` — `{ calendarEvent: Guid }` |
| `RecentlyChanged` | `Calendar/Events/Detail/ChangeLog.ts` | `QueryFor<CalendarEventChangeLog[]>` — no parameters |
| `Reschedule` | `Calendar/Events/Reschedule/Reschedule.ts` | `Command<IReschedule, EventRescheduled>` — `{ calendarEvent?; endsAt?; on?; startsAt? }` |
| `Recur` | `Calendar/Events/Recur/Recur.ts` | `Command<IRecur, EventRecurrenceSet>` — `{ calendarEvent?; repeatsEvery?; repeatsOn?; repeatsUntil? }` |
| `Cancel` | `Calendar/Events/Cancel/Cancel.ts` | `Command<ICancel, EventCancelled>` — `{ calendarEvent? }` |

All three commands are `Child, Parent, Administrator`; the server decides whether *this* member may
touch *that* entry. Render its refusal.

⚠️ **`Recur` replaces the whole rule at once, never a delta.** Load the current
`repeatsOn`/`repeatsEvery`/`repeatsUntil` off `CalendarEventDetail` and post the complete set.
Passing `Weekdays.none` with an interval of 1 turns the repeat off.

```ts
class CalendarEventDetail { id: Guid; title: string; notes: string; on: DateOnly;
                            startsAt: TimeOnly; endsAt: TimeOnly; kind: EventKind; location: string;
                            owner: Guid; repeatsOn: number; repeatsEvery: number;
                            repeatsUntil: DateOnly; isCancelled: boolean }
class CalendarEventChangeLog { id: Guid; title: string; on: DateOnly; moves: ScheduleChange[] }
class ScheduleChange { rescheduleId: Guid; from: DateOnly; to: DateOnly;
                       startsAt: TimeOnly; endsAt: TimeOnly }
```

#### C5 — `UpcomingPanel` — "next N days", for a phone
Inside C1 on a phone, or a strip on the board · everyone · **build fifth, it is optional**

`CALENDAR.md` §3 assigns this shape to a device outright: *"A flat 'next N days' list, **which is what
a phone home screen wants**."* Flat, not day-bucketed — that is the agenda's job.

```ts
import { ForMember, ForHousehold, type UpcomingEvent } from './Upcoming';
const [mine]      = ForMember.use({ days, memberId });   // { days: number; memberId: Guid }
const [household] = ForHousehold.use({ days });          // { days: number }
```

`UpcomingEvent` carries `daysAway`, `isToday`, `isTomorrow`, `isAllDay`, `isRepeat` — **all computed
server-side.** Use them; do not recompute. `Horizon.MaximumDays` is 90.

⚠️ `From` and `Compose` in the same file are leaked private helpers (§1.5a).

### 6.2 Neurodivergence carry-through for Calendar

- `NEURODIVERGENCE.md` §3.4 calls the event-cue-over-clock-cue decision *"the strongest single
  empirical endorsement of an existing Varde decision in this document"* — but that is about
  **Routines**, whose anchors are the mechanism. The calendar keeps clock times.
- **The "today is different" banner**, §3.5.2, is a three-part spec and *"the third is the one
  everyone omits and the one that does the work"*: what changed · why · **what is unchanged**.
  A schedule change on the household's calendar is exactly where this belongs. There is no read model
  behind it today, so treat it as a design target for whoever wires `RecentlyChanged` into a
  Monday-morning panel — the raw material (`ScheduleChange.from` → `.to`) is there.
- A newly-appeared entry gets *"a quiet «ny» marker … [that] reads as information and not as alarm"*.
  Nothing stored; derived at the query edge if it is ever built.
- §3.4: **analogue duration, not digital**, and *"display very few"*. Do not draw a countdown against
  an appointment.
- §1.9: *"change is fine, being surprised is not."*

### 6.3 Components

**Reuse:** `PageShell`, `PageHeader`, `Card`, `Button`, `IconButton`, `EmptyState`, `Sheet`, `Toolbar`,
`Avatar`, `Select`, `TextInput`, `Field`, `WeekdayToggle`, `HomeWeekdaysField`, `HomeTextField`,
`HomeSelectField`, `Icon`, `cn`, `pressable`.

**Needs adding:** `Chip` (shared), `WeekStrip` (shared with Kitchen), and `Icon` names `repeat`,
`map-pin`.

`Components/Icon.tsx` already has `calendar`, `clock`, `bell`, `chevron-left`, `chevron-right`.
⚠️ **`bell` already means `overdue`** in the status vocabulary (`UX.md` §5.4). Do not reuse it for a
notification bell — see §8.

### 6.4 The ICS feed

`Source/Varde/Calendar/Ics/IcsEndpoints.cs` maps `/api/calendar/feed/household.ics` and
`/api/calendar/feed/{guid}.ics`, both `.AllowAnonymous()`, behind a configured shared secret.

⚠️ **`app.MapCalendarFeedEndpoints()` is not called in `Program.cs`** — verified: only
`app.MapIdentityEndpoints();` is there. The feed is dead code today.
⚠️ **No UI for it is described anywhere in the corpus.** A "subscribe on your phone" affordance is an
obvious gap, but it is a gap, not extracted intent. Do not build a settings panel for it on the
strength of this document.

### 6.5 `Locales/en/calendar.ts` — proposed shape

```ts
const calendar = {
    nav: { today: 'Today', week: 'The week' },

    agenda: {
        title: 'Today',
        /** ⚠ Three labelled groups per day. Never merged — CALENDAR.md §3. */
        events: 'Where we have to be',
        meals: 'What we are eating',
        tasks: 'What we said we would do',
        today: 'Today',
        tomorrow: 'Tomorrow',
        nothing: 'Nothing on this day.',
        empty: 'Nothing on for the next few days.',
    },

    week: {
        title: 'The week',
        previous: 'Week before',
        next: 'Week after',
        thisWeek: 'This week',
        /** An empty day is drawn, not collapsed. The free Thursday is the point. */
        nothingOn: 'Nothing on',
    },

    event: {
        allDay: 'All day',
        /** `{start}` and `{end}` are already formatted by the state module. */
        timeRange: '{start}–{end}',
        from: 'From {time}',
        where: 'Where',
        notes: 'Anything else',
        whose: 'Whose',
        household: "The whole house",
        repeats: 'Comes back',
        /** ⚠ A fact about the entry, never about who moved it. */
        movedFrom: 'Moved from {day}',
        cancelled: 'Not happening',
        kind: {
            appointment: 'Appointment', school: 'School', activity: 'Activity', birthday: 'Birthday',
            holiday: 'Holiday', trip: 'Trip', reminder: 'Reminder',
        },
    },

    schedule: {
        title: 'Put it on the calendar',
        eventTitle: 'What is it',
        day: 'Which day',
        startsAt: 'Starts',
        endsAt: 'Ends',
        /** Leaving both times empty makes it an all-day entry. */
        noTime: 'No time — all day',
        repeat: 'Does it come back',
        never: 'Just once',
        everyWeek: 'Every week',
        everyOtherWeek: 'Every other week',
        everyNWeeks: 'Every {weeks} weeks',
        until: 'Until',
        forever: 'No end',
        save: 'Put it on',
        reschedule: 'Move it',
        cancel: 'It is not happening',
    },

    changes: {
        title: 'What moved',
        empty: 'Nothing has moved lately.',
    },
} as const;

export default calendar;
```

### 6.6 Build order and independence

1. **C1 `AgendaPage`** — one query, three groups. Fully independent, and it is the landing screen.
2. **C2 `CalendarWeekPage`** — independent of C1.
3. **C3 `ScheduleEventSheet`** — opens from C2.
4. **C4 `EventDetailPage`** — reached from C1 and C2.
5. **C5 `UpcomingPanel`** — optional; independent of everything.

C1 is genuinely standalone and could be one agent while C2–C4 are another. The shared piece is the
`CalendarOccurrence` renderer, which should be one component in `Calendar/` (not in `Components/` —
it is feature UI).

---

## 7. Routines

Backend: `Source/Varde/Routines/`. Design: [`ROUTINES.md`](../design/ROUTINES.md).

`ROUTINES.md` §6.1 is unusually direct: *"**No frontend.** … Blocked on: nothing in the model — this
is the next piece of work, and §5 exists to make it a rendering job rather than a design one."*
Of the five modules, this is the one whose screen is most fully specified in advance.

⚠️ **Read this tension before building.** `NEURODIVERGENCE.md` argues hard against sequencing —
§3.7: *"the board must never enforce an order. It sorts, it does not sequence. There is no 'next
chore', no wizard, no gating of card 2 behind card 1."* That is written about **chore cards on the
board**, and it is right about them. Routines are a different construct: an if-then implementation
intention, whose evidence base is exactly about forming and rehearsing a *sequence*. `ROUTINES.md` §5
answers the same working-memory concern with revelation rather than a wall of twelve items. The two
documents are compatible, and the constraints that **do** transfer are: never gate, never count what
was not done, never cheer each tap, never run a countdown, make undo prominent, and never vary the
ritual. All of them are carried below.

### 7.1 Screens

#### R1 — `RoutineTodayPage` — the runner, the surface a child actually meets
`/house/routines` · kiosk + phone · every member · **build first, it is the module**

`RoutineToday.ForMember` returns a member's live routines for today, **sorted in the order the day
happens** (the `Anchor` enum's numbering is the sort order, and that is load-bearing).

One card per routine. The card puts **one step in front of her**:

```ts
class RoutineToday {
    routineId: Guid; title: string; anchor: Anchor; belongsTo: Guid;
    hasBeenRehearsed: boolean;
    steps: RoutineStepToday[];
    stepCount: number; stepsDone: number; stepsRemaining: number;
    isFinished: boolean;
    nextStepId: Guid; nextWhen: string; nextThen: string;
    /** The whole if-then sentence, ready to render, or empty. */
    nextPlan: string;
}
class RoutineStepToday {
    stepId: Guid; when: string; then: string;
    /** The whole if-then sentence, ready to render. */
    plan: string;
    completesChore: Guid; isDone: boolean; isNext: boolean; position: number;
}
```

⚠️ **Render `nextPlan` / `plan` as they arrive.** `ROUTINES.md` §2 and §4: the two halves are stored
separately and *"joined for rendering in exactly one place — `StepRevelation.PlanFor`. One place, so
no surface can drift into showing half of it."* Never re-join `when` and `then` in TSX.

The rules the state module owns:

- **The next step is the first one not ticked, in the plan's own order.** Out-of-order ticking is
  allowed and changes nothing. *"The plan is a guide, not a gate. An app that refused out-of-order
  taps would be correcting a child for doing the right things in the wrong order."*
- **An empty routine is not finished.** `isFinished` is `stepCount > 0 && stepsDone === stepCount`;
  the server already computes it. *"Telling a child she completed a plan with nothing in it is the
  app lying to her."*
- **Celebrate once, at the end.** `stepCount`/`stepsDone`/`stepsRemaining`/`isFinished` exist *"so a
  UI can celebrate finishing the routine **once** rather than congratulating every tap. A screen that
  cheers each tap teaches that the tap is the achievement."*
- **`stepsRemaining` is phrased as what is left, never as what is behind.**
- The whole chain is available for *"a progress dots row or a review screen — but it is a second
  thing you reach for, not the default."* Dots, not numbers; `NEURODIVERGENCE.md` §4.18 is explicit
  that a fraction is a score.
- **Undo is a first-class, visible control, not a long-press.** §3: *"An app that cannot take a tap
  back teaches that taps are dangerous, and a child who is careful about tapping stops using the
  plan."* `UndoStep` *"leaves no trace: no 'was undone' mark, no correction row, nothing."* Render
  nothing afterwards.
- **A step wired to a chore always ticks**, whatever the chore's state — completed already, retired,
  deleted. *"Breaking a child's morning over household bookkeeping she cannot see is not an option."*
  So there is **no disabled step and no error state** driven by `completesChore`.
- **Ticking a routine step earns no experience of its own** (§6.5) — only the chore it stands in for
  does. **Do not draw an xp or kroner reward on a step.**
- **No timer of any kind.** §6.6: *"a push at 08:00 is a clock time wearing a costume."*

```ts
import { ForMember, type RoutineToday, type RoutineStepToday } from './Today';
import { CompleteStep, type ICompleteStep } from '../CompleteStep/CompleteStep';
import { UndoStep, type IUndoStep } from '../UndoStep/UndoStep';
import { Rehearse, type IRehearse } from '../Rehearsal/Rehearsal';

const [today, refreshToday] = ForMember.use({ memberId });   // ForMemberParameters { memberId: Guid }
const [completeStep] = CompleteStep.use();
const [undoStep]     = UndoStep.use();
```

| Symbol | File | Kind | Route | Roles |
|---|---|---|---|---|
| `ForMember` | `Routines/Today/Today.ts` | `QueryFor<RoutineToday[], ForMemberParameters>` | `/api/routines/today/for-member` | Child, Parent, Administrator |
| `CompleteStep` | `Routines/CompleteStep/CompleteStep.ts` | `Command<ICompleteStep, Record<string, unknown>>` — `{ memberId?; routineId?; stepId? }` | `/api/routines/complete-step` | Child, Parent, Administrator |
| `UndoStep` | `Routines/UndoStep/UndoStep.ts` | `Command<IUndoStep, RoutineStepUndone>` — `{ memberId?; routineId?; stepId? }` | `/api/routines/undo-step` | Child, Parent, Administrator |
| `Rehearse` | `Routines/Rehearsal/Rehearsal.ts` | `Command<IRehearse, RoutineRehearsed>` — `{ routineId? }` | `/api/routines/rehearsal` | Child, Parent, Administrator |

⚠️ `ForMember` is a **snapshot** query. Re-perform after every `CompleteStep` / `UndoStep`.

#### R2 — `RoutineCatalogPage` — the parent's list of plans
`/parent/routineplans` · phone + desktop · parents · **build second**

`AllRoutines` is observable and **includes retired routines** — *"live observable, retired included,
for the editing screen."* `RoutinesFor` gives one member's live routines **ignoring the weekday mask,
so Saturday's plan can be edited on a Tuesday**.

Group by member, then by anchor, in anchor order.

Where `hasBeenRehearsed` is false, offer to rehearse — §2: *"an unrehearsed routine is not flagged as
broken; it is a plan that has not yet had the one thing done to it that makes plans work, and the
setup screen can offer to do it."* ⚠️ **A threshold, not a counter.** No progress bar, no "rehearsed
3 times", and §6.3 says it is never asked for again once true.

| Symbol | File | Kind | Roles |
|---|---|---|---|
| `AllRoutines` | `Routines/Catalog/Catalog.ts` | **`ObservableQueryFor<Routine[]>`** | Child, Parent, Administrator |
| `RoutinesFor` | `Routines/Catalog/Catalog.ts` | `QueryFor<Routine[], RoutinesForParameters>` — `{ memberId: Guid }` | Child, Parent, Administrator |
| `RoutineById` | `Routines/Catalog/Catalog.ts` | `QueryFor<Routine, RoutineByIdParameters>` — `{ routineId: Guid }` | Child, Parent, Administrator |
| `Retire` | `Routines/Retire/Retire.ts` | `Command<IRetire, RoutineRetired>` — `{ routineId? }` | **Parent, Administrator** |

```ts
class Routine     { id: Guid; title: string; anchor: Anchor; belongsTo: Guid; days: Weekdays;
                    steps: RoutineStep[]; hasBeenRehearsed: boolean; isRetired: boolean }
class RoutineStep { stepId: Guid; when: string; then: string; completesChore: Guid; position: number }
```

#### R3 — `RoutineEditor` — define, add steps, reorder, remove
A `Sheet` or a sub-route of R2 · parents · **build third**

Two stages, because `Define` **carries no steps**: name the routine, then author the steps.

| Symbol | Payload | Roles |
|---|---|---|
| `Define` | `IDefine { anchor?: Anchor; belongsTo?: Guid; days?: Weekdays; title?: string }` → `Guid` | **Parent, Administrator** |
| `AddStep` | `IAddStep { completesChore?: Guid; routineId?: Guid; then?: string; when?: string }` → `StepAddedToRoutine` | **Parent, Administrator** |
| `RemoveStep` | `IRemoveStep { routineId?; stepId? }` | **Parent, Administrator** |
| `ReorderSteps` | `IReorderSteps { order?: Guid[]; routineId? }` | **Parent, Administrator** |

- **Both halves of a step are required, and the rule is server-side only.** The generated
  `AddStepValidator` carries `maxLength(80)` on `when` and `then` and **no `notEmpty`** (§1.6), so a
  blank *når* reaches the server and comes back refused in the household's language — render it.
  *"`AddStep` refuses a step with no *når*, which is the single cheapest thing this module does to
  stay on the evidence."* Disable save on a blank field anyway, as an affordance.
- **Max 7 steps** — verified as `public const int MaximumSteps = 7;` in
  `Routines/AddStep/AddStep.cs`, enforced by a `.Must(...)` rule, so the refusal is localized.
  *"It is the longest morning a household plausibly runs end to end."*
- ⚠️ **`ReorderSteps` is refused unless the new order lists every step exactly once.** The UI submits
  a **complete permutation**, never a single-move delta.
- The *når* is **free text in the child's words** — not generated, not templated. §2: it *"stays
  editable at the table, where the plan is supposed to be written."* Design the editor as a
  two-people-one-screen surface, not an admin form.
- §6.2 hands the frontend an explicit job: *"In practice a step's *når* is the previous step's *så*,
  and the editor can suggest that."* Suggest it; never auto-fill it.

**`Anchor` — the enum, and a naming caveat:**

```ts
enum Anchor { none = 0, nårJegVåkner = 1, etterFrokost = 2, etterSkolen = 3,
              førMiddag = 4, etterMiddag = 5, førLeggetid = 6 }
```

The member names are **Norwegian**, camelCased from the C# `NårJegVåkner` etc. `ROUTINES.md` §2
defends the C# names: *"Norwegian, like `Plikt` and `Oppdrag`. These strings are what the family says
to each other; an English vocabulary in the code would sit between the model and the conversation it
models."* Whether that survives the "English only" rule in
[`general.md`](../../.ai/rules/general.md) is a question for the owner, but **you must reference them
as written** — `Anchor.nårJegVåkner` — because the proxy is generated and cannot be edited.

⚠️ **Never add a clock time.** §2: *"Do not add a clock-time member and do not add a time-of-day
field. The moment a routine can say 08:00 it will, because that is how adults think about mornings,
and the app stops working for the person it is for."* No time picker in this module, including in the
parent editor.

### 7.2 Components

**Reuse:** `PageShell`, `PageHeader`, `Card`, `Button` (`size='child'` / `'kiosk'`), `IconButton`,
`EmptyState` (`tone='celebrate'` for a finished routine), `Sheet`, `Avatar`, `WeekdayToggle`,
`HomeTextField`, `HomeWeekdaysField`, `HomeSelectField`, `Icon`, `cn`, `pressable`.

**Needs adding:** `TickRow` (shared with Planning), `Chip` (shared), and `Icon` names `repeat`
(shared with Calendar), `undo` (shared with Planning), `grip` (a reorder handle).

A **progress dots row** is genuinely new and genuinely shared-shaped — full / half / empty dots,
shape-coded and colour-independent, no fraction underneath. `NEURODIVERGENCE.md` §4.18 praises exactly
that treatment. Put it in the slice unless a second module wants it.

### 7.3 `Locales/en/routines.ts` — proposed shape

```ts
const routines = {
    nav: { today: 'Routines', plans: 'Routines' },

    today: {
        title: 'What happens next',
        /** ⚠ Never "Nothing to do!" — indicative, no exclamation, no verdict. */
        empty: 'No routines today.',
        /** The one line in front of her. The sentence itself comes from `nextPlan`, already joined. */
        nextStep: 'Next',
        /** ⚠ What is left, never what is behind — ROUTINES.md §5. */
        remaining: '{count} left',
        oneRemaining: 'One left',
        /** Once, at the end of the whole chain. Not on every tap. */
        finished: 'The whole plan is done.',
        done: 'Done',
        /** ⚠ Prominent, not hidden. It leaves no trace afterwards. */
        undo: 'Put it back',
        /** Shown when the whole plan is drawn out rather than one step at a time. */
        showWholePlan: 'The whole plan',
        showOneStep: 'One at a time',
    },

    /**
     * ⚠ The anchor names stay Norwegian in BOTH trees, like `Plikt` and `Oppdrag`.
     * ROUTINES.md §2: "These strings are what the family says to each other."
     * The gloss is what crosses the language.
     */
    anchor: {
        nårJegVåkner:  { name: 'Når jeg våkner',  gloss: 'the first thing, before anything else has happened' },
        etterFrokost:  { name: 'Etter frokost',   gloss: 'the plate leaving the table' },
        etterSkolen:   { name: 'Etter skolen',    gloss: 'coming through the door — bag, shoes, jacket' },
        førMiddag:     { name: 'Før middag',      gloss: 'laying the table, washing hands' },
        etterMiddag:   { name: 'Etter middag',    gloss: 'clearing, the dishwasher' },
        førLeggetid:   { name: 'Før leggetid',    gloss: 'teeth, pyjamas, tomorrow’s bag by the door' },
    },

    plan: {
        title: 'Routines',
        newRoutine: 'A new routine',
        routineTitle: 'What is it called',
        whose: 'Whose routine',
        when: 'When in the day',
        days: 'Which days',
        retire: 'Take it out of the day',
        retired: 'Not in the day any more',
        empty: 'No routines yet.',
    },

    step: {
        /** ⚠ `når` and `så` are the household's own words for the two halves. */
        when: 'Når',
        whenHint: 'The thing that has just happened',
        then: 'Så',
        thenHint: 'The one thing that gets done',
        completesChore: 'This also ticks a chore',
        noChore: 'Nothing on the board',
        add: 'Another step',
        remove: 'Take the step out',
        reorder: 'Change the order',
        /** At MaximumSteps. A fact about the plan, not a telling-off. */
        full: 'Seven steps is as long as a routine goes.',
    },

    rehearsal: {
        /** ⚠ A threshold, never a counter. Never asked for again once done. */
        offer: 'Walk through it out loud together',
        done: 'Walked through',
        why: 'A plan works once it has been said out loud.',
    },
} as const;

export default routines;
```

### 7.4 Build order and independence

1. **R1 `RoutineTodayPage`** — the module. One query, two commands. Independent.
2. **R2 `RoutineCatalogPage`** — independent of R1; different route, different query.
3. **R3 `RoutineEditor`** — inside R2.

R1 is the highest-value single screen in this whole document and has no dependency on anything else
in the five modules. Build it first, everywhere.

---

## 8. Notifications

Backend: `Source/Varde/Notifications/`. Design: [`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md).

`NOTIFICATIONS.md` §6 states the gap precisely: *"**Nothing renders any of this.** … The read models,
routes and generated proxies exist … the inbox page, the nav badge and the settings screen do not."*
Those three are exactly the scope.

### 8.1 The one rule that decides the whole design

> ⚠️ **Ten completions on a Saturday morning must not be ten notifications.** `NotificationDigest`
> groups a member's unread notices by **member, kind and day** — "Emily fullførte 4 oppgaver" rather
> than four rows — and keeps the individual lines on the group for when somebody expands it.

And: *"The digest is the shape meant to be rendered — a UI that renders `MemberInbox.Unread` row by
row throws away the batching, which is the whole anti-burnout mechanism."*

**So: build the inbox on `Digest.ForMember`, not on `Inbox.ForMember`.** Use `Inbox.CountForMember`
for the badge, because it exists precisely *"so the badge that is on screen all the time does not drag
a whole inbox across the wire."*

### 8.2 Screens

#### N1 — `InboxPage` — the digest
`/house/inbox` · phone + kiosk · every member · **build first**

One card per `DigestGroup`, newest group first (the server sorts by `newest`, *"so a group that just
gained a line moves to the top rather than sitting below one that has not moved since breakfast"*).
Each group carries `aboutName` and `aboutAvatar` — draw the `Avatar` — plus `count` and `total`.

⚠️ **The sentence is the frontend's job.** *"`Count`, `Kind` and `AboutName` are the facts; turning
them into Norwegian — with the plural agreement that needs — belongs in `Source/Varde/Locales/`."*
So: a key per kind, singular and plural, filled with `format`.

Expanding a group reveals its `entries` (`InboxEntry[]`). Tapping a group marks its lines read;
"clear everything" is `MarkAllRead`.

⚠️ **There is no un-read command.** *"Undoing a dismissal is a feature nobody in a household has ever
wanted."* Do not draw one.

An emptied inbox is `EmptyState tone='celebrate'` — same reasoning as the empty board.

```ts
import { ForMember as DigestForMember, type NotificationDigest, type DigestGroup } from './Digest';
import { CountForMember, ForMember as InboxForMember,
         type MemberInbox, type UnreadNotifications, type InboxEntry } from '../Inbox/Inbox';
import { MarkRead, type IMarkRead } from '../MarkRead/MarkRead';
import { MarkAllRead, type IMarkAllRead } from '../MarkAllRead/MarkAllRead';

const [digest, refreshDigest] = DigestForMember.use({ memberId });
const [unread, refreshUnread] = CountForMember.use({ memberId });
const [markRead]    = MarkRead.use();
const [markAllRead] = MarkAllRead.use();
```

| Symbol | File | Kind | Route | Roles |
|---|---|---|---|---|
| `ForMember` | `Notifications/Digest/Digest.ts` | `QueryFor<NotificationDigest, ForMemberParameters>` — `{ memberId: Guid }` | `/api/notifications/digest/for-member` | Child, Parent, Administrator |
| `ForMember` | `Notifications/Inbox/Inbox.ts` | `QueryFor<MemberInbox, ForMemberParameters>` — `{ memberId: Guid }` | `/api/notifications/inbox/for-member` | Child, Parent, Administrator |
| `CountForMember` | `Notifications/Inbox/Inbox.ts` | `QueryFor<UnreadNotifications, CountForMemberParameters>` — `{ memberId: Guid }` | `/api/notifications/inbox/count-for-member` | Child, Parent, Administrator |
| `MarkRead` | `Notifications/MarkRead/MarkRead.ts` | `Command<IMarkRead, NotificationRead>` — `{ memberId?: Guid; notificationId?: number }` | `/api/notifications/mark-read` | Child, Parent, Administrator |
| `MarkAllRead` | `Notifications/MarkAllRead/MarkAllRead.ts` | `Command<IMarkAllRead, AllNotificationsRead>` — `{ memberId?: Guid }` | `/api/notifications/mark-all-read` | Child, Parent, Administrator |

```ts
class NotificationDigest { memberId: Guid; unreadCount: number; groups: DigestGroup[] }
class DigestGroup  { kind: NotificationKind; on: DateOnly; about: Guid; aboutName: string;
                     aboutAvatar: string; count: number; total: number; newest: number;
                     entries: InboxEntry[] }
class InboxEntry   { id: number; kind: NotificationKind; about: Guid; aboutName: string;
                     aboutAvatar: string; title: string; amount: number; on: DateOnly }
class UnreadNotifications { memberId: Guid; count: number }
enum NotificationKind { none, choreCompleted, rewardClaimed, rewardSettled, memberJoined }
```

⚠️ **`InboxEntry.id` and `MarkRead.notificationId` are `number`, not `Guid`.**
⚠️ `NothingReadYet` in `Inbox/ReadReceipts.ts` is a leaked reducer seed (§1.5a). Not a screen query.

⚠️ **All four snapshot queries.** Re-perform the digest and the count after every mark-read.

**Children have a real inbox.** `NOTIFICATIONS.md` §2's audience table: a settlement is addressed
**to** the member who was paid, and `MemberJoined` goes to everybody except the new member. Two rules
constrain the child-facing version: *"Nobody is ever told about their own action"*, and
*"**One child is never told about another child's chores.** That is the sibling comparison the whole
app is built to avoid."* Both are enforced server-side by the audience rule — do not re-derive them.

#### N2 — the shell badge
On `HouseShell`'s Inbox nav pill · every member · **build second**

`CountForMember` on its own route, exactly as designed. The badge shows `count`.

⚠️ **Never a badge that escalates, never red, never a count of days.** `NEURODIVERGENCE.md` §4.7.
A number on a neutral pill; nothing more.
⚠️ **`bell` already means `overdue`** in `UX.md` §5.4's status vocabulary. Use a new `inbox` icon
rather than colliding two meanings on screens a child reads.

#### N3 — `NotificationSettingsPage` — preferences and quiet hours
`/parent/settings` · phone + desktop · **build third**

Two panels.

**Per-member preferences** — four toggles, one per `NotificationKind`. `MemberNotificationPreferences.choices`
holds **only what has actually been chosen**; *"A kind nobody has spoken about is absent rather than
written out with its default."* So the screen has to render the default when a kind is missing:

| Kind | Child default | Parent / Administrator default |
|---|---|---|
| `choreCompleted` | off | **on** |
| `rewardClaimed` | off | **on** |
| `rewardSettled` | **on** | **on** |
| `memberJoined` | **on** | **on** |

⚠️ That defaulting table lives in `NOTIFICATIONS.md` §4 and belongs in the **state module**, specced
under `for_notificationSettingsState/`, not in the view.
⚠️ *"**A preference silences delivery and nothing else.** The notice stays in the inbox, because
turning off a ping must not be able to erase the fact behind it."* Word the toggle accordingly.

**Household quiet hours** — two **whole-hour** pickers. *"Nobody has ever wanted the tablet to go
quiet at 21:47."* Default 21:00–07:00, quiet out of the box. The window wraps midnight, is inclusive
of its start and exclusive of its end, and **equal start and end is refused by the validator** —
render that refusal, do not pre-empt it. Household-wide, not per member; there is deliberately no
per-kind and no per-member override.

| Symbol | File | Kind | Route | Roles |
|---|---|---|---|---|
| `ForMember` | `Notifications/Preferences/Preferences.ts` | `QueryFor<MemberNotificationPreferences, ForMemberParameters>` — `{ memberId: Guid }` | `/api/notifications/preferences/for-member` | Child, Parent, Administrator |
| `Set` | `Notifications/Preferences/Set/Set.ts` | `Command<ISet, NotificationPreferenceSet>` — `{ enabled?: boolean; kind?: NotificationKind; memberId?: Guid }` | `/api/notifications/preferences/set` | Child, Parent, Administrator |
| `Current` | `Notifications/Preferences/QuietHours/QuietHours.ts` | `QueryFor<HouseholdQuietHours>` — no parameters | `/api/notifications/preferences/quiet-hours/current` | Child, Parent, Administrator |
| `QuietHours` | `Notifications/Preferences/QuietHours/QuietHours.ts` | `Command<IQuietHours, QuietHoursSet>` — `{ from?: number; until?: number }` | `/api/notifications/preferences/quiet-hours` | **Parent, Administrator** |

⚠️ **`Set` is the exported class name and it shadows the JavaScript built-in `Set`.** Alias it at the
import: `import { Set as SetPreference } from './Set/Set';`

```ts
class MemberNotificationPreferences { id: Guid; choices: NotificationPreference[] }
class NotificationPreference        { kind: NotificationKind; enabled: boolean }
class HouseholdQuietHours           { id: string; from: number; until: number }
```

⚠️ `Unspoken` in `Preferences.ts` is a leaked reducer seed (§1.5a).

### 8.3 Components

**Reuse:** `PageShell`, `PageHeader`, `Card`, `Button`, `IconButton`, `EmptyState`, `Avatar`,
`CoinAmount` (`InboxEntry.amount` is whole kroner), `Select`, `Toolbar`, `Icon`, `cn`, `pressable`.

**Needs adding:** a `Toggle` / `Switch` primitive — there is none in the barrel today, and four
per-member preference rows need one. `Chip` (shared). `Icon` names `inbox`, `bell-off`.

### 8.4 `Locales/en/notifications.ts` — proposed shape

```ts
const notifications = {
    nav: { inbox: 'What happened' },

    inbox: {
        title: 'What happened',
        /** ⚠ A celebrate-tone empty state, not a grey "no items". */
        empty: 'Nothing waiting.',
        markAllRead: 'Clear all of it',
        expand: 'Show each one',
        collapse: 'Show fewer',
        unread: '{count} waiting',
    },

    /**
     * ⚠ The sentence is composed here, not in the read model — NOTIFICATIONS.md §4.
     * Every one of these reports a FACT. None of them chides, and there is deliberately no
     * key for something that did not happen.
     */
    group: {
        choreCompleted: { one: '{name} finished a chore', many: '{name} finished {count} chores' },
        rewardClaimed:  { one: '{name} claimed a prize',  many: '{name} claimed {count} prizes' },
        rewardSettled:  { one: '{name} was paid {total} kr', many: '{name} was paid {total} kr' },
        memberJoined:   { one: '{name} joined the house', many: '{name} joined the house' },
    },

    entry: { on: '{day}' },

    settings: {
        title: 'What the house tells you',
        preferences: 'What each person hears about',
        /** ⚠ Says exactly what a toggle does: it silences delivery, it does not erase the fact. */
        preferencesHint: 'Turning one off stops the ping. It stays in the inbox.',
        kind: {
            choreCompleted: 'A chore was finished',
            rewardClaimed: 'A prize was claimed',
            rewardSettled: 'Someone was paid',
            memberJoined: 'Someone joined the house',
        },
        quietHours: 'When the house is left alone',
        quietFrom: 'Quiet from',
        quietUntil: 'Quiet until',
        /** The window wraps midnight; this is the read-back line. */
        quietWindow: 'Quiet from {from}:00 until {until}:00',
        save: 'Save',
    },
} as const;

export default notifications;
```

### 8.5 What Notifications must not become

`NEURODIVERGENCE.md` §6.6 asks for the whole module to be closed as decided-no:

> **Notifications, reminders, and push of any kind.** … to a monotropic person an interruption is not
> a nudge, it is the destruction of a state that costs as much to rebuild as it cost to enter … a
> household app that pings about the washing-up gets muted inside a week and takes everything useful
> with it.

`NOTIFICATIONS.md` describes a module that is built and needs a UI. **These are compatible if and
only if the UI is pull, never push.** §3.11.6 of the same document licenses precisely one shape:
*"A single 'what is on today, for everyone' view. The parent's own prospective memory support, in the
surface they already open. **Not a notification.**"*

So, concretely:
- **Build:** the inbox (pull), the digest grouping, the neutral count badge, the preferences screen,
  the quiet-hours panel.
- **Do not build:** push enrolment, a service worker, a permission prompt, a toast, a banner, an
  escalating badge, a red anything, or a "you have unread items" interstitial.
- §8 of `NEURODIVERGENCE.md` rates "no notifications, ever" as **High** confidence and adds: *"If the
  household explicitly asks for them, they are the household's app. But make it a decision with this
  section in front of it, not a default that crept in."* Put that sentence in the PR description.

### 8.6 Build order and independence

1. **N1 `InboxPage`** — one query, two commands. Independent.
2. **N2 badge** — one query, wired into `HouseShell`. Needs the shell to exist.
3. **N3 `NotificationSettingsPage`** — independent of N1/N2.

---

## 9. The parallel split

### 9.1 Pre-flight: one integrator, one commit, before anybody else starts

This is the whole collision plan. Every shared file is touched **once, by one agent, before the five
start**, and after it lands `yarn compile && yarn lint && yarn test && yarn build` is green with
placeholder screens.

| # | File | What the pre-flight does |
|---|---|---|
| 1 | `Source/Varde/HouseShell.tsx` *(new)* | The shell, nav, all nine `<Route>`s, pointing at the stubs from row 4 |
| 2 | `Source/Varde/houseShellState.ts` *(new)* | `housePaths`, `houseNavItems`, `resolveHouseAccess`, `landingHouseScreenFor` |
| 3 | `Source/Varde/for_houseShellState/when_deciding_who_may_open_a_house_screen.ts` *(new)* | Its specs |
| 4 | 12 stub page files, **each inside its owning module folder** | `AgendaPage`, `CalendarWeekPage`, `EventDetailPage` (D) · `MealWeekPage`, `MealPlannerPage` (B) · `ListsPage`, `ListDetailPage`, `TaskBoardPage` (C) · `RoutineTodayPage`, `RoutineCatalogPage` (A) · `InboxPage`, `NotificationSettingsPage` (E). Each is a two-line component rendering an `EmptyState`. Each agent then **replaces its own stubs and touches nothing shared** |
| 5 | `Source/Varde/.frontend/App.tsx` | **one line**: `<Route path='/house/*' element={<HouseShell />} />` + its import |
| 6 | `Source/Varde/Chores/Board/BoardView.tsx` + `BoardPage.tsx` | one `onOpenHouse` prop, one `Button`, one `navigate('/house')` |
| 7 | `Source/Varde/appShellState.ts` | 4 new `parentPaths` keys + 4 `parentNavItems` entries |
| 8 | `Source/Varde/AppShell.tsx` | 4 new `<Route>`s wrapped in `<Screen requires='parent'>` + their imports |
| 9 | `Source/Varde/Components/Icon.tsx` | all new names at once: `utensils`, `basket`, `repeat`, `map-pin`, `undo`, `inbox`, `bell-off`, `grip` |
| 10 | `Source/Varde/Components/{Chip,TickRow,Toggle}.tsx` + `index.ts` | the three genuinely-shared new primitives, with JSDoc'd props |
| 11 | `Source/Varde/Locales/{en,no}/{kitchen,planning,calendar,routines,notifications}.ts` | ten stub files, each with just its `nav` group |
| 12 | `Source/Varde/Locales/en/index.ts` and `no/index.ts` | all five imports and all five entries, in one edit each |
| 13 | `Source/Varde/Locales/{en,no}/common.ts` | shared date/time vocabulary: month names, `today`, `tomorrow`, `allDay`, hour labels — used by Calendar, Kitchen and Planning |
| 14 | `Source/Varde/Locales/{en,no}/parent.ts` | `nav.tasks`, `nav.kitchen`, `nav.routineplans`, `nav.settings` |

After pre-flight, **the five agents' diffs do not overlap at all.**

### 9.2 Five agents, and exactly what each owns

| Agent | Module | Owns, exclusively |
|---|---|---|
| **A** | Routines | `Source/Varde/Routines/**` (all non-generated `.ts`/`.tsx`, all `for_*/`) · `Locales/en/routines.ts` · `Locales/no/routines.ts` |
| **B** | Kitchen | `Source/Varde/Kitchen/**` · `Locales/en/kitchen.ts` · `Locales/no/kitchen.ts` |
| **C** | Planning | `Source/Varde/Planning/**` · `Locales/en/planning.ts` · `Locales/no/planning.ts` |
| **D** | Calendar | `Source/Varde/Calendar/**` (except `Ics/`) · `Locales/en/calendar.ts` · `Locales/no/calendar.ts` |
| **E** | Notifications | `Source/Varde/Notifications/**` (except `Delivery/`) · `Locales/en/notifications.ts` · `Locales/no/notifications.ts` |

**None of the five may edit any file outside its two columns.** If an agent finds it needs a new
shared component, a new icon or a new `common` key, it reports the need and works around it locally
rather than editing the shared file — a second integrator pass batches them.

### 9.3 Cross-agent data dependencies — there are none in code

- The **agenda** (D) folds Kitchen meals and Planning tasks, but it does so in **one backend query**.
  D imports nothing from B or C.
- All five need member names and avatars. They all read the same existing, untouched sources:
  `Household/Members/Listing/AllMembers` (observable, `roles: []`, works signed out) and
  `Identity/IdentityContext`'s `useIdentity()`.
- All five read `Source/Varde/commandProblems.ts` and `Locales/Strings.ts`. Read-only.

### 9.4 If fewer than five agents are available

Two natural pairings, because the members of each pair share a shape:

- **B + D** (Kitchen + Calendar) — both are Monday-anchored seven-day weeks with the same
  `From`/`To`/`Days` contract, deliberately built as siblings so *"one pager can drive both"*. One
  agent gets the `WeekStrip` right once.
- **A + E** (Routines + Notifications) — both are small, self-contained, and both need `TickRow`-ish
  and `Chip`-ish primitives.

**C (Planning) should be its own agent whichever way it splits.** It has two independent halves
(lists, tasks), it is the module `HOUSEHOLD.md` calls *"the half of the app that is still running in
March"*, and `NEURODIVERGENCE.md` calls it the best part of the app.

### 9.5 Highest value first

If only one screen gets built: **R1 `RoutineTodayPage`**. It is the most fully specified screen in the
corpus, its design doc says the work is *"a rendering job rather than a design one"*, it has zero
dependencies, and it is aimed squarely at the seven-year-old the product exists for.

Second: **P1 + P2** (the lists). Third: **C1** (the agenda).

---

## 10. What is not verified

Honest gaps. Each one is a thing a builder will hit, and none of them was settled by observation.

1. **Nothing in this document was compiled or run.** `yarn install` state was not checked and no gate
   was executed. Every hook name, property name, route and role **was** read out of the generated
   `.ts` file on disk; the *screens* built on them are proposals.
2. **The information architecture in §3 is a proposal, not extracted intent.** `CALENDAR.md` §5.6 and
   `HOUSEHOLD.md` §5.1 both name navigation as the open blocker, and `UX.md` §3's screen inventory has
   no row for any of these five modules. Ratify §3 before building on it.
3. **`Kitchen/Usually/ForOccasion` cannot be called from the browser.** Verified from both sides: the
   C# takes `Occasion occasion`, the generated proxy has an empty `parameterDescriptors` and passes
   `undefined` as args. **This is a backend/generator defect and needs a `.cs` or generator fix, not a
   frontend workaround.** I did not investigate why enum parameters are dropped, and I did not check
   whether the same happens elsewhere in the repo outside these five modules.
4. **The wire shape of `DateOnly` and `TimeOnly` is unknown.** I read the class declarations from
   `node_modules/@cratis/fundamentals`, not a live response. Whether a read model's `DateOnly` field
   arrives as a `DateOnly` instance or as a `'YYYY-MM-DD'` string was not observed —
   `payoutQueueState.ts` defends against both, and so should every new state module.
5. **Whether a `DateOnly` needs conversion before going out as a query parameter or a command
   property is not established.** A `Guid` demonstrably does not. Report `a31a216f7c488b615` shows
   another codebase coercing a date in `onBeforeExecute` before `execute()`; whether Varde needs the
   same was not tested. **Test this first when building the Kitchen planner or the Calendar schedule
   sheet** — it is the most likely thing to fail silently.
6. **`QueryResultWithState` first-render behaviour is not established.** Whether `isPerforming` is
   true on the first render, what `isSuccess` is before the first response, and what `data` holds
   before the first response were not observed. The generated proxies declare
   `readonly defaultValue: T[] = []` for collections, and every existing page reads `result.data`
   directly, so an array read looks safe. **A scalar read model — `KitchenWeek`, `MealBalance`,
   `HouseholdAgenda`, `MemberInbox` — may or may not arrive as `undefined` first.** Guard it.
   Also: `hasData` is a **getter**; do not spread a result object and expect it to survive.
7. **`Anchor`'s Norwegian enum members conflict with the "English only" invariant.**
   `ROUTINES.md` §2 defends them explicitly; `general.md` invariant 1 lists only `Plikt` and `Oppdrag`
   as exceptions. This needs an owner's ruling. The proxy is generated, so a builder must use
   `Anchor.nårJegVåkner` as written either way.
8. **`Planning` has no `PlanningMessages.resx` in the committed tree** — there are untracked ones in
   the working tree. Until they land, list and task validation failures render in English.
9. **The ICS feed is not mapped** (`Program.cs` has only `MapIdentityEndpoints()`), and no UI for it
   is described anywhere. Do not build one on the strength of this document.
10. **No web push subscribe command exists in any proxy.** `NOTIFICATIONS.md` §5 says the command
    would be new. A subscribe button has nothing to call.
11. **I did not verify by mutation** that `react/jsx-no-literals` fires on the shapes these screens
    use, or that the locale-parity spec catches a missing key. Both are documented as enforced; I read
    the eslint config and the spec's existence, which is a grep, not a proof.
12. **`NEURODIVERGENCE.md` is a proposal, status line 3: "research + design proposal. Nothing in here
    is built."** Where it conflicts with a shipped decision — the streak, the locked teasers, the
    padlock, the difficulty label, the ambient board's per-person counts — those conflicts are
    unresolved and are **out of scope for these five modules**. I have carried through only the rules
    that bind new surfaces, and flagged the one real tension (Routines sequencing, §7) rather than
    picking a side.
13. **The `Chip` / `TickRow` / `Toggle` / `WeekStrip` proposals are judgements, not findings.** Each is
    absent from `Components/index.ts` today and wanted by two or more of the five modules. Whether
    `WeekStrip` is one component or two similar-looking layouts will only be knowable after the second
    week view is built.
</content>
</invoke>
