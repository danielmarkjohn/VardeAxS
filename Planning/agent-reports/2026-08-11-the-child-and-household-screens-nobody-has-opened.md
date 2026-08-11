# The child's and the household's screens, opened in a real browser

> **Date:** 2026-08-11 · **Agent:** B · **Commit:** `70df063`
> **Method:** headless Chrome over CDP against a running stack (`varde-b`, app on `:5250`,
> `CDP_PORT=9402`), signed in as **Emily** (`7c3f2f12…`, role `Child`), **`LOCALE=no` throughout**.
> Every reading below was taken with `document.documentElement.lang === 'nb-NO'` unless the line
> says otherwise — the language is stated because the harness defaults to `en-US` and every browser
> run before today was English.

The worktree was cut from `253a910`, 185 commits behind. `git merge --ff-only main` fixed it before
anything else was read. The version check at the top of the brief is what caught it.

---

## 1. The child's board shows no whole chore and no reachable control on the wall tablet

**The finding.** At **1024×600**, kiosk surface, Norwegian, light — the size `BoardView.tsx` itself
calls *"an ordinary cheap tablet"* — Emily's board draws her name, her money, her level and her XP
bar, and then **not one complete chore card and not one tappable control**.

Measured (`getBoundingClientRect` + `scrollHeight`, clip-aware against the viewport):

| | 1024×600 | 1280×800 | 390×844 (phone) |
|---|---|---|---|
| Chrome above the work region | 475 px — **79 % of the screen** | 475 px — 59 % | 80 px |
| Work region (the chore list) | **110 px** | 165 px | 2210 px |
| Content inside it | 2465 px | 2465 px | 2210 px |
| Screens of content | **22.4** | 14.9 | 1.0 |
| Chore cards fully visible | **0** | **0** | 2 |
| First card visible | 31 % | 47 % | 100 % |

A chore card with its decline row is **350 px**. The work region is 110 px at 1024×600 and 165 px at
1280×800, so **no card fits at either kiosk size**. `Premier` and `Jeg er ferdig` — the two footer
actions — sit at y 605–715, entirely below the 600 px fold.

**Why 110 px exactly.** It is `min-h-tap-kiosk` (`--spacing-tap-kiosk: 5.5rem` against the kiosk's
20 px root). The board is the only screen in the app with **two nested scrollers**: `PageShell`
variant `kiosk` is already `overflow-y-auto`, and `BoardView.tsx:437` adds
`min-h-tap-kiosk flex-1 overflow-y-auto` inside it. `flex-1` inside an already-overflowing parent
gets nothing, so the region collapses to its floor.

**This is documented, and the documentation is right about the mechanism and wrong about the
outcome.** `BoardView.tsx:413–428` explains the floor precisely, and closes: *"It is deliberately
inert where it matters: at 1280x800 there are 165 px to give, so the floor never binds and the board
is unchanged."* The floor genuinely does not bind at 1280×800 — and the board still shows 47 % of one
card in a region holding 14.9 screens. **The comment reasons about whether the floor binds; a child
experiences how much of a chore she can see.** Those are different questions and only the first was
answered.

- **Viewport / language:** 1024×600, 1280×800, 390×844; kiosk and phone; Norwegian and English; light
  and dark. Same at every combination except the phone, which is fine.
- **Positive control:** at 1024×**1400** the same probe reports `screensOfContent: 1` and cards
  `fullyVisible: true`. The instrument can report the healthy state, so the zero is real.
- **Unique to the board.** All nine `/house/*` screens use one full-viewport scroll region
  (2.4–5.1 screens of content, no nested squeeze).
- **What would have to be true for me to be wrong:** that 1024×600 is not a surface this product runs
  on. `BoardView.tsx` names it as one, and `browser-check.mjs` ships 1280×800 as its kiosk default —
  which is the taller of the two and still shows no whole card.
- **Not checked:** whether the region scrolls acceptably by touch on real hardware, and whether the
  `boardCap: 6` preference (or a shorter board) changes the arithmetic. I did not vary `boardCap`.

**Not fixed** — `BoardView.tsx` is held by agent C.

---

## 2. `Toggle`'s label is unconditionally truncated, and three of them clip on `/progress`

`Source/Varde/Components/Toggle.tsx:65` renders its label in a `<span className='truncate …'>` with
no way for a caller to turn it off. On the child's own `/progress`, in the *"Hva jeg vil se"* card,
three labels clip at 1024×600:

| Label (Norwegian) | Box | Text | Reads as |
|---|---|---|---|
| `Nivåer og erfaring` | 126 px | 184 px | «Nivåer og …» |
| `Kommer snart` | 126 px | 145 px | «Kommer s…» |
| `Penger som venter` | 126 px | 193 px | «Penger so…» |

**Not a translation-length problem** — English clips harder in the same box
(`Levels and experience`, 126 / **229** px). Both languages, same viewport.

The repository already solved this one component over. `TickRow.tsx:120–124` takes a `wrap` prop and
carries the reasoning: *"`truncate` is three utilities in one, and `overflow-hidden` is the member of
that trio that still clips after `whitespace-normal` has undone the `nowrap`. Both have to come off
together, **which is why a caller cannot fix this from the outside by passing a class down.**"*
`Toggle` has no `wrap` prop, and its `className` is merged onto the `<button>` (line 54), not onto the
label span — so it is out of reach in exactly the way `TickRow` warns about.

- **Viewport / language:** 1024×600 kiosk, Norwegian and English, light.
- **Instrument:** `scrollWidth > clientWidth` with `textOverflow: ellipsis`, read off the live DOM.
- **Not checked:** whether these three clip at 1280×800 or on the phone. I measured 1024×600 only.
- **What would have to be true for me to be wrong:** that the card is never rendered this narrow in
  practice. It is the standing two-column layout of `/progress` at the wall-tablet width.

---

## 3. The reward kind label runs out of its box and under the price pill

`Source/Varde/Rewards/Showcase/ShowcasePage.tsx:257` gives the kind label
`min-w-0 flex-1` beside a `CoinAmount` badge that keeps its intrinsic width. There is no `truncate`,
so `overflow` stays `visible` and the tail is **painted outside the box** rather than clipped —
straight under the pill, which is opaque.

| Label | Box | Text | Lost |
|---|---|---|---|
| `Sparemål` (the savings-goal card) | 68 px | 88 px | 20 px |
| `Opplevelse` × 3 | 87 px | 104 px | 17 px |

On the wall tablet in **light** theme a child reads **«Sparemå»**. In **dark** the pill's fill is
darker and the tail stays legible — so the same defect is visible in one theme and not the other,
which is why a light-only or dark-only pass would miss it.

This is the shape `DoneList.tsx:86–99` already diagnosed and fixed: `min-w-0 flex-1` *"hands the text
every pixel of shrink while the two badges beside it keep their intrinsic width — so the numbers
survive at full size and the name of the work does not."* Its closing observation applies here
verbatim — *"the rows that clipped were exactly the ones that had earned money"* — because the
worst-hit label on this screen is the one on the savings goal, the card carrying the largest number.

**A method note worth more than the finding.** My first two probes returned **zero** on this screen.
A clipping probe (filtering on `overflow: hidden`) missed it because overflow is `visible`; a
bounding-box overlap probe missed it because the boxes do not intersect — only the *painted text*
does. Only measuring `scrollWidth > clientWidth` **regardless of the overflow setting** found it. Two
clean zeroes on a screen where the defect is plainly visible in a screenshot, which is this
repository's own rule about unproven greps arriving in a new costume.

- **Viewport / language:** 1024×600 kiosk, Norwegian, light and dark, plus the soft palette.
- **Not checked:** 1280×800 and the phone, and whether a longer reward title changes it.

---

## 4. `/progress` has no outage handling at all — it waits for ever, silently

Of the child's three screens, `BoardPage` and `ShowcasePage` both use `useQueryReach`.
**`ProfilePage` uses neither `useQueryReach` nor anything else.** Its only branch is
`if (!hasLoaded(profile.data))` → a loading `EmptyState`.

Staged outage — **`*/api/progression/*` blocked before navigation** (the correct transport: all four
queries behind the child's screens return `Task<…>`, not `ISubject`, so they are one-shot HTTP and a
route block is what clears them):

```
/progress  →  "Hopp til innholdet / Hele huset / 3 / Et øyeblikk …"
```

Verified still exactly that at **30 seconds**. No retry, no notice, no way for a seven-year-old to
tell a broken house from a slow one.

**The two screens beside it are correct**, which is what makes the gap visible:

| Screen | Under its own outage |
|---|---|
| `/` board | «Tavla får ikke kontakt med huset.» + `Prøv igjen`, in a `role="status"` region |
| `/rewards` | «Får ikke kontakt med huset. Prøv igjen, eller spør en voksen.» + `Prøv igjen` |
| `/progress` | **«Et øyeblikk …», for ever** |

- **Positive control:** the same block demonstrably changes the screen — unblocked, `/progress` draws
  the full profile; blocked, the clock. And the block appears in `Network.loadingFailed` naming the
  exact URL.
- **Not checked:** whether the query ever retries on its own beyond 30 s.

**Not fixed** — outside the files I hold.

---

## 5. Things I expected to be broken and found working

Recording these because the brief asked for the shapes, and finding them absent is a result.

- **Retry tapped *during* a live outage** — the trap that was broken on eight surfaces. On the board
  I tapped `Prøv igjen` **while the block was still in force** and sampled at 0/60/150/300/600/1200/
  2500/5000/9000 ms: the notice clears at 60 ms, stays cleared through 5 s, and redraws at 9 s when
  the deadline expires again. The `waitKey`/attempt-counter fix in `useHubReach` genuinely works.
- **`ShowcasePage`'s «Du har 0 kr»** — the regression `react.md` records. Under a full outage the
  screen shows the whole-page notice and **no money figure at all**. Fixed.
- **D11, the streak defaults off** — `showStreak: false` in Emily's live preferences, and the
  *"Rekke"* toggle draws off on `/progress`.
- **Notification settings reachable by a child** — the recorded defect was that they were routed
  parent-only. Emily reaches `/house/inbox`, sees three items, and the *"Hva du hører om"* control is
  present. Fixed.
- **Dark theme and the low-stimulus palette** — both render correctly on all three child screens. I
  set `palette: 2` through the API, photographed, and **restored it to `1`** and verified the restore.
- **«Åpner nær toppen»** on locked chores — I went looking for a discouraging countdown and found it
  argued: `UnlockMeter.tsx:14–22` saturates the *meter* at level 10 while deliberately leaving the
  *number* unclamped, and the board does show «4 nivåer igjen» against «9 nivåer igjen». Not a defect.
- **D3 generally** — nothing on any of the three child screens ranks her against anybody, deducts
  anything, greys anything out as failure, or presents lost capability as declining effort.

---

## 6. Corrections to the brief

- **Nine `/house/*` screens, not six.** The brief named `today, routines, meals, calendar, lists,
  inbox`. `houseShellState.ts:42–51` declares nine: those plus **`tasks`, `upcoming`, `usually`**.
  All nine exist, route, and render.
- **`App.tsx` draws the child's three screens — the brief is right.** `App.tsx:226–249` mounts `/`,
  `/progress` and `/rewards` directly; `/parent/*` is a descendant route into `AppShell`. Verified,
  not assumed.
- **"Only one `/house/*` screen holds an observable query" — the brief is right, and I was wrong.**
  I first inferred **five** by grepping for `AllEvents`/`AllPlans`/`AllTasks` in the page files. Then
  I settled it by observation instead: loaded all twelve screens and recorded which opened
  `/.cratis/queries/sse`. **Only `/house/meals` does.** The other eleven — including all three of the
  child's — are snapshot-only. My grep found the strings; the running app found the truth. Positive
  control: the sweep *did* report SSE on meals, so it can detect the state it was looking for.

  The consequence is the one the brief was reaching for: `HouseConnection`, described in `App.tsx` as
  *"the only thing in the application that can see the live connection die"*, watches a transport that
  **eleven of twelve screens never open**. That is not a defect — `useHubReach.ts:71–73` says so
  outright (*"it reports nothing at all on a screen built from one-shot queries: `'idle'` is a real
  answer"*) — but it does mean the child's screens are protected by their own `useQueryReach` and by
  nothing else, which is exactly why finding 4 matters.

---

## What I did not check

- **`/parent/*`** — deliberately, it is agent A's.
- **Any command.** I never completed a chore, declined one, claimed a reward, or ticked a routine
  step. Every screen above was **read**, not driven. The one write I made was the palette preference
  in §5, which I restored and verified.
- **`/house/calendar`, `/house/lists`, `/house/tasks` layout numbers.** My layout sweep returned no
  measurement for those three (the probe looks for a scroller with >1000 px of content and found
  none). They render correctly — I read their text and screenshots — but I have no clip-aware numbers
  for them, and I did not go back and re-probe with a different selector.
- **Outages on the household screens.** I staged outages on the three child screens only. I did not
  block `/house/meals`'s SSE hub, which is the one screen where blocking the *route* would prove
  nothing — the test that most needs doing and the one I ran out of budget for.
- **A real server-stop outage.** Every outage above was a CDP route block, correct for snapshot
  queries and stated as such. I never stopped the server mid-session, so I have not seen what a
  *warm* outage (page already loaded, then the house goes away) does to any of these screens. All my
  outages were **cold** — blocked before navigation. That is a systematic exclusion of exactly the
  kind the brief warns about: every outage I staged shares the assumption that the screen never had
  an answer to begin with.
- **Truncation at 1280×800 and on the phone** for findings 2 and 3 — measured at 1024×600 only.
- **Keyboard and screen-reader behaviour.** I recorded `role="status"` regions where they exist and
  noticed the `/rewards` outage notice is *not* in one while the board's is, but I did not drive a
  screen reader or tab through anything, so I cannot say whether that matters in practice.
- **Motion, celebration, and the idle sign-out.** Not exercised.
- **Whether any of this reproduces on real tablet hardware** rather than an emulated viewport.
