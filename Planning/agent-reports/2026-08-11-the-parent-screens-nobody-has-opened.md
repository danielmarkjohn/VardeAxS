# The parent screens nobody has opened

Six parent screens driven in a real browser against a running stack, in Norwegian, at three
viewports and in both themes, as two different roles. Everything below was found by *looking*; no
gate in this repository fails on any of it.

## How this was measured

| | |
|---|---|
| Commit | `70df063` (the worktree came out at `253a910`, 185 commits behind; `git merge --ff-only main` fixed it) |
| Stack | `varde-a` compose project, app on `:5150`, Chronicle `:35200`, Mongo `:27217`, `CDP_PORT=9401` |
| Locale | `LOCALE=no` on every run, and `document.documentElement.lang` read back as **`nb-NO`** every time |
| Roles | Mamma (Administrator) and Pappa (Parent, not Administrator) |
| Viewports | 1280×800, 1024×600 (wall tablet), 390×844 (phone) |
| Themes | light and dark, at every viewport |
| Surfaces | `kiosk`, `phone`, and `desktop` — the last one matters, it is the only one that draws the members **table** |

All six routes named in the brief exist and are correct: `parentPaths` in
[`../../Source/Varde/appShellState.ts`](../../Source/Varde/appShellState.ts) declares twelve screens
and the six are among them. `/parent/household` is the only one of the six requiring
**administrator** rather than parent.

Every screen mounted React and rendered real seeded data at every viewport and both themes —
75 kr outstanding, three members, nine chores, an inbox badge of 45. Nothing was blank, nothing threw.

---

## Finding 1 — a Chronicle blip signs the household out, permanently, and the screen says the house is empty

**Severity: the highest thing here.** This is both hunted shapes at once: a default that reads as a
real answer, and a state the app cannot recover from without a human reloading a wall tablet.

### What I saw

Driving `/parent/home` as Pappa, the browser recorded `500` on `GET /api/identity/me` and the screen
rendered the **member picker** — «Hvem er det?» over **«Ingen bor her ennå»**. That is the exact
sentence [`general.md`](../../.ai/rules/general.md) records as the symptom of the app talking to
another project's database. It was not that. The app log names the cause:

```
info: Cratis.Chronicle.Connections.ChronicleConnection — Disconnected from Chronicle
info: Cratis.Chronicle.Connections.ChronicleConnection — Connecting to Chronicle (chronicle://localhost:35200)
fail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]
      Grpc.Core.RpcException: Status(StatusCode="Cancelled", Detail="gRPC call disposed.")
         at Cratis.Chronicle.ReadModels.ReadModels.GetInstanceById of TReadModel
         at Varde.Identity.IdentityEndpoints.Me(...) Source/Varde/Identity/IdentityEndpoints.cs:line 194
Request finished HTTP/1.1 GET http://localhost:5150/api/identity/me - 500 - 1407.4367ms
```

In the whole session the log holds **exactly one** `Disconnected from Chronicle`, **exactly one**
`RpcException`, and **exactly one** `500` — the same event.

### Reproduced deliberately

`docker restart varde-a-chronicle-1` (my own project's container only), then polling `/api/identity/me`:

```
before restart:  200
t+0s   /api/identity/me -> 500      *** reproduced ***
t+2s … t+88s                -> 200
```

So it is a real, reproducible window, not a one-off.

### The frontend half, and why it is permanent

[`Source/Varde/Identity/identityApi.ts:176`](../../Source/Varde/Identity/identityApi.ts):

```ts
return response.ok ? toCurrentMember(await readBody(response)) : undefined;
```

Every non-2xx becomes `undefined`, and so does a thrown fetch on line 178. `undefined` is the value
that means *nobody is signed in*. **A 500 and a 401 are the same answer.** The function's own JSDoc
says "or `undefined` when nobody is", which is the claim and is untrue for a broken server.

[`IdentityContext.tsx:66-70`](../../Source/Varde/Identity/IdentityContext.tsx) then does
`setStatus(current ? 'signed-in' : 'anonymous')` inside a `useEffect(…, [])`. There is a
`'checking'` state and no *"asked, and the server broke"* state — and the effect **never runs again**.

I staged the transport failure rather than the 500 (both reach the same two lines) and measured
recovery, at 1280×800, Norwegian, light:

```
STEP 1 — /api/identity/me blocked, navigate to /parent/home
  Hvem er det?  /  Emily  Pappa  Mamma
STEP 2 — block LIFTED, page NOT reloaded, wait 20s
  Hvem er det?  /  Emily  Pappa  Mamma
/me requests the page made in total: (none reached the server)
```

Twenty seconds after the outage lifted the signed-in Administrator is still looking at the sign-in
picker, and the app never asked again. On a kitchen wall tablet that nobody reloads, that is the
screen the household finds in the morning.

The irony is written into the file: `IdentityContext`'s own comment explains at length that
rendering the picker at a signed-in child "would flash the sign-in screen at a child who is already
signed in… and she would tap it, because it is the screen she has learned to tap." A Chronicle blip
does exactly that, and does not flash — it stays.

**Two flavours, and the second is the alarming one.** With only `/me` failing, the picker still lists
Emily, Pappa and Mamma. With Chronicle mid-reconnect, the members observable is empty too, so the
picker reads **«Ingen bor her ennå»** — a confident, wrong, and very frightening answer.

**Would have to be true for me to be wrong:** that the 500 I photographed came from something other
than the reconnect (the log's 1:1:1 correlation and the deliberate `docker restart` both argue
against it), or that some remount I did not trigger re-runs the effect in practice.

**Files, not mine to edit:** `Source/Varde/Identity/identityApi.ts:176,178`;
`Source/Varde/Identity/IdentityContext.tsx:63-75`; `Source/Varde/Identity/IdentityEndpoints.cs:194`.

---

## Finding 2 — four of the six screens sit on a spinner for ever when a query dies

`/parent/home` and `/parent/tasks` use `useQueryReach`. `/parent/family`, `/parent/payouts`,
`/parent/periods` and the members list on `/parent/household` do not — and a grep is not why I am
saying so; each was staged and photographed.

**Transports were established from the C# return type before anything was blocked**, because a
route-shaped block on an observable proves nothing:

| Query | C# | Transport blocked |
|---|---|---|
| `Profile.Everyone` | `Task<IEnumerable<…>>` | its REST route |
| `Queue.Outstanding` | `Task<IEnumerable<…>>` | its REST route |
| `Register.Current` | `Task<HouseholdPeriods>` | its REST route |
| `Listing.AllMembers` | **`ISubject<IEnumerable<Member>>`** | the **SSE hub** |

Every run carried a positive control: the unblocked control run shows the request returning `200`,
the blocked run shows it absent. Measured at 1280×800, Norwegian, light, after a **15 s** settle.

| Screen | Blocked | What a parent is left with |
|---|---|---|
| `/parent/family` | `*/progression/profile/everyone*` | **«Laster …»**, for ever. No error, no retry. |
| `/parent/payouts` | `*/rewards/queue/outstanding*` | **«Laster …»**, for ever. No error, no retry. |
| `/parent/periods` | `*/household/periods/register/current*` | **«Henter periodene …»**, for ever. No error, no retry. |
| `/parent/household` | the **SSE hub** (both `…/sse` *and* `…/sse/*`) | **«Laster …»** where three members go — while the periods panel below it renders its resolved empty state, so the page looks essentially fine |
| `/parent/tasks` | `*/planning/tasks/board/*` | **«Får ikke kontakt med huset.»** + **«Prøv igjen»**, in a `role="status"` live region |
| `/parent/home` | `*/notifications/inbox/count-for-member*` | money row still draws 75 kr, **«Får ikke kontakt med hjemmeserveren.»** + **«Prøv igjen»** beside it |

The last two rows are the positive control that matters: they prove the app **can** report this state
and does elsewhere, so the other four are a gap rather than a platform limit. `/parent/home`'s
documented fix holds exactly as written — partial failure is sayable, the data that did arrive still
draws.

`PeriodsPanel.tsx:104-115` is the clearest instance — its only distinction is `isPerforming`, and
per this project's own notes Arc leaves a failed query reporting `isPerforming: true` for ever, so
the loading branch is the permanent one.

**A spinner is more honest than the four cases in `react.md`** — none of these four claims a wrong
number. But it is a dead end: nothing tells the parent anything is wrong and nothing offers a retry.

**Two things I independently re-confirmed while doing this,** both already in the corpus and both
true:
- Blocking `*/household/members/listing/*` on `/parent/household` changes **nothing** — all three
  members still render. The observable never fetches its declared route.
- `*/.cratis/queries/sse/*` really does miss the stream. The live URLs are
  `/.cratis/queries/sse` **and** `/.cratis/queries/sse/subscribe`; both patterns are needed.

**Files, not mine to edit:** `Source/Varde/Household/Periods/Register/PeriodsPanel.tsx:104-115`;
`Source/Varde/Progression/Profile/FamilyPage.tsx`; `Source/Varde/Rewards/Queue/PayoutQueuePage.tsx`;
`Source/Varde/Household/Members/HouseholdPage.tsx`.

---

## Finding 3 — `/parent/household` shows an English colour name on a Norwegian screen, and the lint gate structurally cannot see it

At `/parent/household`, every member card and every table row carries a `FARGE` field reading
**`Grass`**, **`Flame`**, **`Grass`** — English words, beside `ROLLE` reading a correctly translated
`Administrator` / `Forelder` / `Barn`. Seen at all three viewports, both themes, both the card and
the table layout, with `lang=nb-NO`.

The source is [`Source/Varde/Components/memberColors.ts:54`](../../Source/Varde/Components/memberColors.ts),
a hardcoded table that never touches the locale trees:

```ts
export const memberColorLabels: Record<MemberColor, string> = {
    sky: 'Sky', grass: 'Grass', sun: 'Sun', flame: 'Flame', …
};
```

Its only consumer is `HouseholdView.tsx:58`, so this appears on exactly one screen — the
administrator-only one.

### Settled by mutation, in both directions

`react/jsx-no-literals` exists to prevent precisely this, and it cannot see this shape.

1. Baseline: `yarn lint:ci` — clean, exit 0.
2. Planted `<span>Grass</span>` beside the existing expression:
   `59:19 error Strings not allowed in JSX files: "Grass" react/jsx-no-literals` — **red**.
3. Reverted. Clean again, working tree clean.

So the gate detects the identical word one line below, and is silent on the form that actually ships,
because the string lives in a `.ts` module and arrives through a lookup. **A clean `yarn lint` is not
evidence that a screen has no English on it.**

### The second half: it is a hash, presented as a setting

`HouseholdView.tsx:43` calls `resolveMemberColor(undefined, memberId)` — the first argument is
hardcoded `undefined`. That is **honest**, not a bug: the `Member` read model
(`Listing/Listing.ts:87`) carries `id`, `name`, `avatar`, `role`, `requiresPin` and **no colour
field**, so the hash of the member id is the only truth available.

But the consequence is that `FARGE` sits on the household **setup** screen between `ROLLE` and
`INNLOGGINGSKODE` — two genuinely settable things — as a value nobody can set. There is no colour
picker: `AddMemberDialog` offers name, avatar and role only. `memberColorLabels`' own JSDoc says
"for the admin picker", naming a picker that does not exist.

And the hash collides: **Mamma and Emily both read `Grass`**, with visually identical swatches, in a
household of three. The column exists because "colour is never the only signal" — here it is not a
signal at all for two of the three members.

**Would have to be true for me to be wrong:** that `FARGE` is meant to describe the avatar ring
rather than name a settable attribute, in which case it is doing its job and only the English word is
wrong. I did not photograph the English locale — but the table is locale-independent by
construction, so English mode reads correctly and Norwegian is the only broken one.

**Files, not mine to edit:** `Source/Varde/Components/memberColors.ts:54`;
`Source/Varde/Household/Members/HouseholdView.tsx:41-61`.

---

## Finding 4 — the periods panel is drawn twice for an administrator

Mamma sees «Ferier og dager borte» in full — heading, subtitle, «Meld fra om en periode» button and
empty state — on **both** `/parent/household` and `/parent/periods`. Pappa, a Parent, sees it only on
`/parent/periods`.

This is already known and named in `AppShell.tsx`: *"The administrator meets the panel twice until
`<PeriodsPanel />` comes out of `HouseholdView`, which is the follow-up."* Recording it only as
confirmation that the follow-up is still open and is visible to the person it affects.

---

## Two things I suspected and disproved

Recording both, because a brief that only lists confirmed suspicions is not a measurement.

**The nav labels are not swapped.** `/parent/chores` reads «Oppgaver» and `/parent/tasks` reads
«Gjøremål», which looked inverted. `Locales/no/parent.ts:22` says so on purpose:
*"⚠ `tasks` heter «Gjøremål» og ikke «Oppgaver»: det ordet er allerede `chores` rett over."*
Deliberate and documented.

**`/parent/tasks` using the child's outage wording is not a defect.** It renders
`strings.common.noAnswer.child.line` — «Får ikke kontakt med huset.» — whose locale comment says it
exists because «hjemmeserveren» is not a word a seven-year-old has. On a parent-only screen that
looked wrong. It is not: `TaskBoardPage` is mounted in **both** shells — `AppShell.tsx:424` at
`/parent/tasks` and `HouseShell.tsx:456` at `/house/tasks`, which admits a child. One component,
two audiences, and it picked the sentence that works for the younger one. I nearly reported this as a
finding on a type-name match before checking the import sites.

---

## Smaller observations

- **`dev.sh ports` false-positives on a Docker leftover.** It reported mongodb `27217` as "a non-docker
  process" while `lsof -nP -i :27217` showed only two **CLOSED** sockets belonging to Docker Desktop
  and nothing listening. `who_holds()` (`scripts/dev.sh:82`) uses `lsof -ti ":$port"`, which has no
  `-sTCP:LISTEN`, so a dead socket reads as a held port. The stack bound the port fine. The cost is an
  agent needlessly shifting ports. `scripts/**` is agent E's.
- **The phone at 390×844 is almost all navigation.** Twelve pills stack to roughly 530 px, so on
  `/parent/household` a parent scrolls past the whole viewport before reaching "Husstand". Correct at
  1024×600 and 1280×800, where they wrap to three and two rows.
- **The `MultipleGlobalAnalyzerKeys` collision is live in this worktree** and announced itself in the
  build log, exactly as documented. It did not affect anything I measured — I counted no warnings.

---

## What I did not check

- **Any of the other six parent screens.** `/parent/chores`, `/parent/rewards`, `/parent/kitchen`,
  `/parent/routineplans`, `/parent/upkeep`, `/parent/settings` and the `helping/:memberId` board were
  never opened. Findings 1 and 2 are structural and probably reach several of them; I did not look.
- **The English locale.** Every browser run was `LOCALE=no`. Finding 3 says English mode reads
  correctly, and that is read from the source, not photographed.
- **Any command.** I never tapped «Legg til medlem», «Endre», «Meld fra om en periode», «Registrer
  oppgjøret», or any task control. Nothing was submitted, so no validator, no refusal path and no
  `commandProblems` rendering was exercised. Every screen was read, none was used.
- **Whether the four spinner screens recover on their own** once the outage lifts. I proved
  non-recovery only for identity (Finding 1). For family, payouts, periods and household I observed
  the stuck state at 15 s and did not lift the block and watch.
- **The retry buttons on `/parent/home` and `/parent/tasks` were never tapped**, and this is the gap
  I would close first. `general.md` records a retry control that passed on eight surfaces and was
  broken on all eight because every test tapped it *after* the outage lifted. I did not tap either of
  these, during or after. "A notice with a retry button appeared" is what I measured; "the retry
  works" is not.
- **Keyboard and screen reader.** I read `role="status"` out of the DOM but never tabbed the screens,
  never activated the skip link, and ran no accessibility tree check.
- **Dark mode contrast** was eyeballed on screenshots, not measured. No contrast ratio was computed
  anywhere.
- **A second child / larger household.** Everything was the three-member dev seed. The `FARGE`
  collision in Finding 3 was two members out of three; I did not test how it behaves at five or six.
- **Pappa at any viewport but 1280×800**, and never in dark. His run was also disturbed by the
  Finding 1 outage: four of his six routes photographed the identity `'checking'` state rather than
  the screen, so **I have not actually seen `/parent/family`, `/parent/payouts`, `/parent/household`
  or `/parent/periods` as a non-administrator Parent.** What I did confirm is that his nav row
  correctly omits `Husstand` and his badge read 42 rather than Mamma's 45.
- **Whether the Chronicle disconnect in Finding 1 has a cause worth fixing at the source.** I showed
  the endpoint does not survive a reconnect; I did not investigate whether the reconnect itself is
  expected, how often it happens on a real home server over days, or whether other endpoints have the
  same unguarded `GetInstanceById` shape. That last one is the obvious next audit and I did not run it.

## Working tree

Clean. The one edit I made — the planted JSX literal in `HouseholdView.tsx` proving the lint gate
fires — was reverted, and `yarn lint:ci` is green again. `.env` is gitignored. Nothing else in the
repository was touched, and the `varde-a` stack has been brought down.
