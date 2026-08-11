# Relative navigation resolves against the route tree, not against what the author meant

✅ **Third bite found, confirmed in a browser and fixed 2026-08-11.** The class swept across both
shells and every screen; the rest of the tree is clean, and the evidence for that is below rather
than asserted.

🔴 while it stood: tapping *All the lists* on a list landed on `/house/today`. Putting a list away
did the same. Emily got a door into `/house/*` the same day, so this was live on the one path a
seven-year-old had just been given.

## Why this file exists rather than a line in a commit

This is a **defect class, not a defect**. React Router v6 resolves a relative target against the
route hierarchy or the current location — never against what the author had in mind — and this
project has now been bitten three times, each with a different symptom:

| Bite | Shape | Symptom | Found by |
|---|---|---|---|
| **One** | relative `to=` on the nav pills inside a descendant `<Routes>` | one tap walked the URL into **hundreds** of segments; page with navigation and nothing under it. **Both shells had it** | pointing a browser at the parent shell |
| **Two** | `HouseShell` index route used a relative `<Navigate to={landing}>` where the catch-all correctly used `housePathTo` | none — it **resolved right by accident**, because the index route matches at exactly `/house` | reading, after bite one |
| **Three** *(this file)* | `navigate('..')` on the list detail | back landed on the agenda: a real screen that renders perfectly, one level higher than asked for | pointing a browser at it |

**Bite three is the dangerous shape.** Bite one was unmissable once seen — a URL with two hundred
segments in it is not subtle. This one navigates to a working screen. Nothing looks broken; the
person simply does not end up where they asked to go, and on a wall tablet with no address bar and
no browser chrome there is no way to tell that is what happened.

## What was wrong

`Source/Varde/Planning/Lists/Detail/ListDetailPage.tsx`, at `:195` (after archiving) and `:233`
(the back control), both `navigate('..')`.

⚠️ **`'..'` climbs the ROUTE hierarchy, not the URL path, and inside a descendant `<Routes>` those
are not the same thing.** `HouseShell` is mounted as `<Route path='/house/*'>`, so the route *above*
`lists/:listId` is that splat route, whose path is `/house`. `/house/lists` is a **sibling** in the
same descendant table, not a parent of it. So:

```
/house/lists/<id>  --navigate('..')-->  /house  --index route-->  /house/today
```

The index route's redirect is correct and absolute; it is simply doing its job on a request that
should never have reached it.

### It was reported as suspected. It was confirmed by clicking.

The brief that produced this file said *"suspected, unverified"*, and that was the right call to
make — but a suspicion is not a finding. Measured in a real browser against a running stack, signed
in as **Emily** (the seeded `Child`) and again as **Pappa**, from three starting locations:

| Signed in as | Arrived at the list by | Clicked | Address bar after |
|---|---|---|---|
| Emily (Child) | the lists overview | *All the lists* | **`/house/today`** |
| Emily (Child) | a deep link straight to `/house/lists/<id>` | *All the lists* | **`/house/today`** |
| Pappa (Parent) | Today pill → Lists pill → the list | *All the lists* | **`/house/today`** |
| Pappa (Parent) | the list | *Put the list away* | **`/house/today`** |

The deep-link row is the one that settles it: with no history behind the page, the result is
identical, which proves this is hierarchy resolution and not anything to do with the history stack.

**Archiving is the worse half.** A parent puts a list away and is thrown to the agenda — so the one
screen that would show the list actually gone is the one screen they are not returned to. The
action's only confirmation is invisible.

## The fix

`houseReturnFrom(screen)` in `Source/Varde/houseShellState.ts`, beside `housePathTo` and for the
same reason: the decision about where *back* goes is a rule, so it belongs in the pure module where
it can be specified, not inline in a component where it can only be read.

```ts
export const houseReturnFrom = (screen: HouseInnerScreen): string =>
    screen === 'list-detail'
        ? housePathTo(housePaths.lists)
        : housePathTo(housePaths.calendar);
```

⚠️ **D13 is untouched, and deliberately so.** `AppShell` has no screen inside a screen — no route
under `/parent/*` has a child route — so there is nothing to duplicate and no second copy to be
tempted into sharing. If a parent detail screen ever appears, it gets its own function in
`appShellState.ts`; it does not import this one.

Three route-string pairs now derive from one string each, mirroring the `inboxSettingsRoute` /
`inboxSettingsPath` shape that was already there: `listDetailRoute` / `listDetailPathTo`, and
`eventDetailRoute` / `eventDetailPathTo`.

### Verified after the fix, by clicking again

| Signed in as | From | Clicked | Address bar after |
|---|---|---|---|
| Emily | the lists overview | *All the lists* | `/house/lists` ✅ |
| Emily | a deep link to the list | *All the lists* | `/house/lists` ✅ |
| Pappa | started a new list | *Put the list away* | `/house/lists` ✅ |
| Emily | the calendar week → an event | *Back* | `/house/calendar` ✅ |
| Emily | the agenda → an event | *Back* | `/house/calendar` ✅ |
| Emily | *Coming up* → an event | *Back* | `/house/calendar` ✅ |

Plus all nine pills walked in one pass as Emily: every hop landed on a two-segment URL with the
right heading. No segment growth anywhere.

## The rest of the class — what was swept and how

**The complete router surface is 15 files.** Established by `grep -rln "react-router"` over
`Source/Varde` including `.ts` and `.tsx`, which is the one pattern that cannot miss a navigation:
nothing can navigate without importing the router.

| File | Navigation | Verdict |
|---|---|---|
| `.frontend/App.tsx` | `<Navigate to='/' replace />`, the root route table | absolute ✅ *(held by another agent — reported, not edited)* |
| `AppShell.tsx` | `parentPathTo(…)` ×3 | absolute helper ✅ |
| `HouseShell.tsx` | `housePathTo(…)` ×3, `exit.to` = `/` | absolute ✅ |
| `HouseDoor.tsx` | `doorway.to` = `/house` | absolute ✅ |
| `ParentHomePage.tsx` | `parentPathTo(…)` ×2, `/house/inbox` | absolute ✅, and documents why |
| `Notifications/Inbox/InboxPage.tsx` | `inboxSettingsPath` | absolute ✅ |
| `Chores/Board/BoardPage.tsx` | `/progress`, `/rewards`, `/parent` | absolute ✅ *(held)* |
| `Progression/Profile/ProfilePage.tsx` | `navigate('/')` | absolute ✅ *(held)* |
| `Rewards/Showcase/ShowcasePage.tsx` | `navigate('/')` | absolute ✅ *(held)* |
| `Planning/Lists/Detail/ListDetailPage.tsx` | `navigate('..')` ×2 | 🔴 **fixed** |
| `Planning/Lists/Detail/ListsPage.tsx` | `navigate(summary.id)`, `navigate(listId)` | 🟡 **fixed — see below** |
| `Calendar/Agenda/AgendaPage.tsx` | `` `/house/calendar/${eventId}` `` | 🟡 absolute but hand-written — now one function |
| `Calendar/Week/CalendarWeekPage.tsx` | same | 🟡 same |
| `Calendar/Upcoming/UpcomingPage.tsx` | same | 🟡 same |
| `Calendar/Events/Detail/EventDetailPage.tsx` | `navigate('/house/calendar')` | 🟡 absolute but hand-written — now `houseReturnFrom` |

### `ListsPage` — right by accident, corrected anyway

`navigate(summary.id)` from `/house/lists` **did resolve correctly**, confirmed by clicking: it
produced `/house/lists/<guid>`. It works because that screen is mounted at exactly `/house/lists`
and nowhere else, so the current location and the route's own path are the same string.

That is the whole objection to it, and it is the same argument the `HouseShell` index route was
corrected under earlier the same day: **a relative target that is right by virtue of where it
happens to be mounted is one move away from bite one.** It is now `listDetailPathTo(id)`.

### `navigate(-1)` — none, and the pattern was proved before the zero was believed

Zero occurrences across all 15 files. ⚠️ The `navigate(` pattern that returned that zero was proved
positive first: it is the same pattern that found `navigate('..')` at
`ListDetailPage.tsx:195` and `:233` while the defect was still there. A pattern that can find the
defect is evidence when it finds nothing; one that cannot is decoration.

Had any existed, each would have needed judging on its own — `-1` is **history**, not hierarchy, so
it is correct where the user walked in and wrong where they arrived by a redirect or a deep link.

### Patterns used, and the known-positive each was proved against

| Pattern | Proved against | Result |
|---|---|---|
| `navigate(` | `ListDetailPage.tsx:195`/`:233`, defect still present | matched ✅ |
| `[^a-zA-Z]to=` | `git show 9e694b4^:Source/Varde/HouseShell.tsx` — the pre-fix file that carried bite one | matched all **three** sites: `to={item.path}` and two `<Navigate to={landing}>` ✅ |
| `<Navigate` | same historical file | matched both ✅ |
| `react-router` (file list) | cross-checked against `useNavigate` importers and `<Link`/`<NavLink` elements — every navigation in both lists appears in the 15 | complete ✅ |

The `to=` pattern was additionally checked for a blind spot: `grep -rn "^to="` returns nothing, so no
`to=` sits at the start of a line where `[^a-zA-Z]to=` would miss it. `useHref`, `redirect(`,
`useResolvedPath`, `window.location`, `location.href` and `history.push` occur nowhere.

One `to=` hit is **not** a router target and was checked rather than assumed:
`Kitchen/Calendar/MealWeekPage.tsx:241` `to={toDateParts(week?.to)}` is the end of a date range.

## Why no gate here can see any of this

`yarn compile`, `yarn lint`, `yarn test` and `yarn build` were **green throughout**, including while
back went to the wrong screen — 1132 tests in 186 files, zero failures, before and after. They were
green during bite one too, while a tap was walking the URL into hundreds of segments.

The paths are right. The routes are right. The defect lives entirely in what the router resolves at
runtime, and no test in this repository asks a router anything.

**The suite is not evidence for this class.** The only instrument that works is a browser, a click,
and reading the address bar — and reading it after clicking from **more than one starting location**,
because the entire nature of the bug is that a relative target is correct from the page the author
had in mind and wrong from another. Testing from one place is how all three bites shipped.

Nine of the new specs pin the *answers* rather than the resolution — `houseReturnFrom('list-detail')`
is `/house/lists` and starts with a slash — so a future edit reintroducing a bare segment has to
delete an assertion that says in words what the destination is. Proved able to fail: planting
`'..'` back turns 4 of the 9 red, and the four that go red are the destination assertions.

## What was not checked

- **Screens never opened**: `/parent/*` was reached only as far as confirming its route table is
  absolute by reading; no parent screen was clicked through. `/house/meals`, `/house/usually`,
  `/house/tasks` and `/house/routines` were opened via their pills and their headings read, but no
  control *inside* any of them was clicked — they contain no `useNavigate`, so there is nothing of
  this class in them, but that is an argument rather than an observation.
- **`/house/inbox/settings`** was not opened. It has no back control by design and `InboxPage`
  reaches it through the absolute `inboxSettingsPath`; neither fact was confirmed by clicking.
- **Phone width.** Every browser run was at 1280×800. Nothing here is layout-dependent, but the
  clicks were not repeated at 390×844.
- **A parent's own shell.** `AppShell` has no nested route, so it has no member of this class — read,
  not clicked.
- **Whether `Back` on an event should return to where you came from.** Entering an event from
  `/house/today` and clicking *Back* lands on `/house/calendar`, not on the agenda. That was already
  the behaviour before this change (the target was already absolute); it was routed through
  `houseReturnFrom` unchanged. It is a **product question, not a defect**, and is left for the owner:
  "back" meaning "the calendar" is defensible, and so is "where you were".
