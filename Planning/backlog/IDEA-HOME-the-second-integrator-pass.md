# The second integrator pass — what five parallel agents could not touch

🟡 **The collision-free split worked. This is its invoice.**

Five module agents built Calendar, Planning, Notifications, Routines and Kitchen on 2026-08-10, each
owning only `Source/Varde/<Module>/**` plus its two locale files. **Not one of their diffs
overlapped, and no merge conflicted on a hand-written file.** The rule that made that true was: if
you need a shared thing, work around it locally and report it.

This is the reported list, deduplicated. Every item was hit by at least two agents unless noted.

## Duplication that should be lifted

- **A shared date module.** `toDateParts`, `formatDay`, `intlLocale` and the `DateOnly.MinValue`
  sentinel guard (`minimumYear = 2`) are now copied into **four** places: the original in
  `Rewards/Queue/payoutQueueState.ts`, plus `Planning/Tasks/Board/taskBoardState.ts`,
  `Calendar/calendarState.ts` and `Kitchen/kitchenDates.ts`. Three agents independently named this as
  the thing they most wanted lifted. Every new module needs the sentinel guard, and a household app
  that prints `0001-01-01` once has printed it forever.
- **An unset-`Guid` constant.** `Chores/Catalog/choresPageState.ts` has a private `unsetMemberId`;
  Routines re-declared `unsetChoreId` locally rather than import across modules.
- **Server limits mirrored as client constants** — `maximumSteps = 7`, `halfSentenceLimit = 80`,
  `titleLimit = 40` in Routines, precedented by `DefineChoreDialog`'s `maximumReward`. Duplicated
  numbers that must agree with C# forever.

## Missing from the design system

- **`Components/TextArea`.** Nothing in the barrel does multiline; Kitchen hand-rolled a
  token-styled `<textarea>` for a 2000-character ingredient note.
- **`HomeDateField` / `HomeTimeField`** in `CommandForm`. Calendar and Planning both fell back to
  `TextInput type='date'|'time'`, which is unverified on a tablet.
- **`Components/ProgressDots`.** Routines built it inline from `check-circle`/`circle`.
- **A one-big-step-with-a-big-tick primitive**, composed locally in Routines.
- **`TickRow` truncates its label.** A når/så sentence gets clipped; Routines worked around it with
  `whitespace-normal` inside the label. The real fix is a `wrap` prop. ⚠️ That workaround is
  reasoned from the CSS and **has not been looked at**.
- **`Sheet` and `CommandDialog` do not compose** — the latter renders its own dialog — so Calendar's
  schedule form is hand-authored from `Field`.
- **Icons that do not exist:** `wrench`/`hammer` (hardware lists) and `box` (packing) for Planning's
  list kinds, and an anchor glyph for Routines. Planning currently maps `hardware → house`,
  `toFix → settings`, `packing → inbox`: all distinguishable, none right.
- **`common.save`** — the Routines editor reaches into `strings.parent.shared.save`, a Routines
  screen borrowing from the parent tree.

⚠️ **`Icon.tsx` is the highest-collision shared file in the repository.** Any new icon means editing
the same closed union *and* the same `Record<IconName, ReactNode>`. Two agents wanting a glyph in the
same pass collide head-on. Batch icons deliberately.

## Routing and mounting still owed

- **`UpcomingPanel` is built and mounted nowhere.** Calendar declined to put it inside the agenda
  because it would re-query data the agenda already holds.
- **`UsuallyPage` has no route.** Kitchen renders it as a panel below `/house/meals`; it wants
  `/house/usually`.
- **A `/house/*` mount for notification preferences** — see
  [`IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md`](IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md).

## One thing that is wrong rather than missing

🟠 **The Inbox nav pill's unread count is drawn in the escalation token.** `HouseShell.tsx` uses
`bg-home-overdue-fill`, the orange channel `Icon.tsx` documents as escalation, while
`NEURODIVERGENCE.md` §4.7 says never a badge that escalates and never red. **Confirmed by eye in a
browser**, not only by reading the class. Everything else on that screen is neutral in tone. A
neutral fill matches.

## A trap worth a convention rather than a per-slice fix

`role='list'` beside `list-none` — WebKit drops list semantics when the marker is removed, so every
styled list needs the role restored. Currently done ad hoc.

**Done when:** the duplicated date logic lives in one module, the four missing primitives exist, the
icons are batched in one edit, and the two unmounted screens have routes.

**Verify by:** `grep -rn "toDateParts" Source/Varde` returning one definition. For the badge, look at
it.

**Size by:** one integrator commit, deliberately touching every shared file once — the same shape as
the pre-flight that made the five-way split possible.
