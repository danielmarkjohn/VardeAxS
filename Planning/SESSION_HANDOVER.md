# Session handover

⚠️ **This file describes session four and stopped there.** Session five ran on 2026-08-11 — the
`/house/*` door, the sensory preferences, `Chores/Amend`, the minutes calculator, the weekly ceiling,
household periods, the parent home, draft persistence, `Kitchen/Tonight`, the reachability audit and
four research passes — and none of it is written up below. [`NEXT-WAVE.md`](NEXT-WAVE.md)'s in-flight
table is the record of that wave until this file is rewritten. Corrections made against session five
are marked inline; **everything unmarked is the state on 2026-08-10.**

Written: **2026-08-10**, during the fourth working session. The third session's theme was
*Varde has been seen, and it did not work*; this one's is **the instruments were lying**. Three
separate checks this session reported a clean result they were structurally incapable of failing:
a grep whose pattern matched nothing anywhere, a `curl` against a query that answers over a stream
`curl` cannot read, and an app connected to a different project's event store while reporting itself
healthy. Each is now a rule in [`../.ai/rules/general.md`](../.ai/rules/general.md).

⚠️ **This paragraph and the table in §2d both said *websocket*, and the transport is Server-Sent
Events.** `@cratis/arc.react`'s `Arc` defaults `queryTransportMethod` to
`QueryTransportMethod.ServerSentEvents` and `.frontend/App.tsx` passes no transport prop, so the
default ships. Corrected in place rather than deleted, because the *lesson* survives the premise
exactly: `curl` still cannot read an observable query. What changes is anything reasoning about
proxying, buffering, timeouts or reconnection — an `EventSource` reconnects on rules a websocket does
not. See [`../.ai/rules/general.md`](../.ai/rules/general.md), which carries the measurement.

> Read `Planning/README.md` for how this folder works, then `BACKLOG.md`, then
> [`NEXT-WAVE.md`](NEXT-WAVE.md) for what to do.

---

## 1. The product

**Varde** — a cairn, the stack of stones marking a mountain route; every walker who passes adds one.
A self-hosted family life operating system, LAN only, one household. Chores, rewards, routines, meals,
lists, calendar. Gamified carefully: experience, levels, and an **unlock ladder** where levelling
reveals better-paid work rather than discounting work you have outgrown. For the parents as much as
the children. The app **never moves money** — a completed paid job becomes a debt in a parent payout
queue, settled in person.

---

## 2. Where it is — measured at wrap-up

| | Start of session | Now |
|---|---|---|
| Backend specs | 986 | **1435** |
| Frontend specs | 141 in 18 files | **1004 in 166 files** |
| Build, Debug + Release | 0 warnings | **unchanged, 0 and 0** |
| Query routes open to anyone on the LAN | 17, unnoticed | **1 — the deliberately anonymous avatar picker** |
| Live smoke checks | 12 | **25, all passing** |
| Production reachability | *no such gate* | **12, all passing** |
| Modules with a React surface | 3 | **8 — all of them** |
| Blanket rejection assertions | 60 | **0** |
| Dependencies on latest | most | **all but the six Cratis packages** |
| GitHub repository | `woksin/HomeApp` | **`woksin/Varde`** — the image name now matches `deploy/` |

**Three gates now run the application**, and they exist because the four phase gates cannot fail for
the reasons that actually bite here — all three are listed in
[`../.ai/rules/general.md`](../.ai/rules/general.md):

- `scripts/production-reachability.sh` — needs nothing, not even Docker.
- `scripts/smoke.sh` — a running stack and a signed-in member.
- `node scripts/browser-check.mjs` — a running stack and Chrome; reports whether React mounted.

---

## 2b. Session four — what landed

**A private static helper on a read model is published as an HTTP query.** Arc routes a static method
by its return shape, and `private` only hides it from C# callers. `CalendarDay.Compose`,
`CalendarWeek.Compose` and `HouseholdAgenda.Compose` were each on the wire with an **empty roles
array**, readable by anyone on the household LAN. Fixed by the separate-class move (`Gathering`,
`Folding`) that `Tally` and `Arrears` already use — a local function does *not* work, because the
compiler lowers it back onto the same type. Four routes closed and proven by regeneration; **twelve
across nine files remain**, tracked in
[`backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md`](backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md).

**The board advertised the game a member had switched off.** `StreakFlame`, `LevelBadge` and `XpBar`
were drawn from the numbers, not the preferences. The server zeroes both for a member who opted out,
so her wall tablet showed a permanently cold flame and a badge reading *Level 1* — the two mechanics
she declined, above the fold, on the screen she cannot avoid. `ProfilePage` and `FamilyView` had
always consulted the flags; the board, the surface she actually uses, was the one that did not. The
rule is now `boardChrome` in `boardState`, with five specs and a mutation proof.

**Six views padded the wall tablet twice and clipped it.** Each rendered a second `PageShell` inside
the one its shell already provides. Measured before and after in a browser at kiosk: content moved
from `x=100` to `x=50`, returning 100px of width on each side, and a button previously sliced by the
bottom of the viewport became legible.

**`UX.md` stopped specifying three abolished mechanics.** §3.7 had a full 1–10 difficulty picker with
helper text promising diminishing returns — the mechanic D1 deleted, still written as current design,
one import away from the chore form. Rewritten against the form that ships, with the old text quoted
above it as a recorded withdrawal. §2.1, §3.2, §3.4, §3.8, §4.1 and §6.4 corrected against D3, D11
and D12. **Three genuine product questions** are left explicitly open in the document rather than
answered: what replaces the profile week strip now D3 rules out completion fractions, what a
levels-off member's tile shows on the shared display, and whether that screen may serve per-member
progress anonymously at all — the last is a security decision wearing a layout costume.

**The completion tick draws itself.** `animate-home-check` and its keyframes had been in `tokens.css`
from the start and no component ever referenced them, so Tailwind never emitted the utility at all.
The first beat of the sequence UX.md §6.2 specifies simply did not happen.

⚠️ **A design-system-wide audit for other dead tokens found nothing, and the first run of it was
wrong.** It reported fifteen unused `--home-*` tokens; every one is bridged inside `tokens.css`
itself (`--shadow-home-md: var(--home-shadow-md)`), which the search had excluded. Recorded because
the retraction is the useful part.

---

## 2c. The design and access pass

Four research passes ran read-only — the design system, the wall tablet as an ambient object, the
feature landscape, and whether everyone can actually use it. Their reports are in `agent-reports/`
and their findings drove most of what follows.

**The wall tablet stopped being a login screen left running.** It is a clock, the date and the
household's faces. The research computed the glanceability budget nobody had: at the kiosk root
`--text-home-hero` is 90 px ≈ **19 arcminutes at two metres**, the only size in the scale legible in
peripheral vision — and `tokens.css` had minted that token for *"kiosk clock"*, a clock nobody ever
built. Asking what the screen was *for* also turned up a one-word bug: `drift`, the burn-in defence,
was passed on the board and not on the picker, so it ran on the screen shown for ninety seconds and
not the one shown for sixteen hours.

**Type and colour were settled by measurement.** `--home-text-tertiary` failed AA on **fifteen of
sixteen** light surfaces while its own annotation, *"4.6:1 on `--home-surface`"*, was true of the one
it named. The XP bar's fill is 1.24:1 on its own track and ⚠️ **darkening the track makes it worse** —
the gold is darker than the track, so they converge; it has a boundary now. And Lexend ships,
self-hosted: the negative tracking on every display token was a correction to *that face*, and
dropping it had nowhere to land, since `system-ui` is Roboto on the tablet and SF Pro on the phones.

**Features:** household periods, `Chores/Describe` with a rationale field, `Kitchen/Tonight`,
settlement kinds, the parent home, draft persistence, and rescheduling and recurrence given a way in.

⚠️ **The largest finding is not fixed.** Nine of the twelve member preferences had no control and no
consumer — `Motion: Reduced`, `Celebration: Quiet`, `Palette: LowStimulus`, `BoardCap` — the app's
entire answer to a bad day. `Steps` gained a reader; eight remain. See
[`backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`](backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md).

## 2d. ⚠️ Six false claims in one session, and they share a shape

Every one was plausible, specific, and **inferred from a document that was correct about a different
case**. Three shipped as corrections before anyone noticed; three were caught by an agent that
measured instead of reasoning.

| The claim | Why it was believable | What was true |
|---|---|---|
| `grep -c "roles: \[\]" → 0` proves a route is locked | It is the shorthand every agent report uses | The substring occurs **nowhere** in the repository; it returns 0 for a broken fix too |
| A private static on a read model is a live HTTP route | Arc really does emit it into the proxy | `private` keeps it out of the endpoint table — those nine answered **404** |
| `curl` shows an empty household | The status was 200 and the body was empty | An observable query answers **202** and delivers over a separate stream — **Server-Sent Events**, not the websocket this row said until 2026-08-11 |
| Two screens clip below the fold on kiosk | `PageShell`'s own docs say so, and it is true inside a shell | `#root` is `min-height: 100dvh`; the document scrolls. 1096 of 1096 px |
| `IconButton` may render 26 × 44 | `px-0 aspect-square` with no width is genuinely ambiguous | Square at every size: 44, 64, 88 |
| `eslint-plugin-no-null` is enabled | The import is right there | The rule is never switched on |

**The instrument, not the argument, settled all six.** The rule that came out of it is in
[`../.ai/rules/general.md`](../.ai/rules/general.md): run a pattern against a known-positive case
before believing an empty result. The skip-link fix is the model — it was verified by reverting to
the old target and confirming focus fell to `BODY`.

---

## 3. The two defects that mattered, both invisible to every gate

### A production Varde served a blank page to every device

`GET /` answered **401 with an empty body** outside Development. So did every deep route, the
manifest, the favicon and both bundle assets — while health returned 204 and the containers reported
`Up`. The member picker is the only way anyone signs in, so there was no way out of it.

The fallback authorization policy is right and stays; the static files and the SPA fallback sat under
it. **It survived every gate because that policy is installed only outside Development, and every
live run this project had ever done was Development.** Both halves of the fix were mutated separately.
→ [`backlog/DEFECT-PLATFORM-production-served-a-blank-page.md`](backlog/DEFECT-PLATFORM-production-served-a-blank-page.md)

### Nine observable queries returned nothing, so nobody could sign in

The dev image's bundled Mongo advertises its replica-set member as `localhost:27017` — the address
*inside* the container — so the driver treated the configured server as a **seed**, asked `hello`, and
re-targeted there, **discarding host and port**. Overriding the server does not help; discovery throws
the override away. Only observables broke, because `IReadModels` rides the Chronicle gRPC connection
and only an injected `IMongoCollection` opens its own. Fixed by `Cratis:MongoDB:DirectConnection`.
→ [`backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md`](backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md)

⚠️ **Both were first filed with the wrong scope by the orchestrator**, from correct observations.
Corrected in place, because the retraction is worth more than the claim was.

---

## 4. What else landed

**Money and correctness.** The savings bar no longer runs backwards (D14) — reproduced first: 40 kr
earned showed 0.40 and fell to 0.15 when a parent paid out. The shared chore is paid once, and *worse
than recorded*: the second member's completion had been accepted with **no error at all**. Both are
now live-verified in both directions.

**Coverage.** Rewards specified (+118, no production code changed). All 60 blanket rejection
assertions made precise — **none of them failed when converted**, which is worth recording as plainly
as a defect. Flags enums off the last two events; Routines turned out not to declare one, it used
`Chores.Weekdays` directly, which a `[Flags]` grep misses entirely.

**Surface.** All five remaining React modules, built by five agents whose diffs did not overlap once,
plus D13's `/house/*` shell and a second integrator pass. Twelve avatars, so *"Tap your own face"* is
finally literally true.

**Platform.** D16's first-boot bootstrap. The generator defect that made Kitchen's headline feature
uncallable — root-caused (`IsQueryParameter` has no enum arm; the tell is that `Occasion?` works and
`Occasion` does not) and fixed. Every dependency except Cratis on latest. `global.json` `rollForward`,
so the first CI run does not fail at the door. `deploy.sh` now notices a deploy that came up dead.

**D13–D16 are written up as ADRs**, three of them carrying an honest `not verified` with the mutation
that would settle it rather than an invented spec path.

**Product work, chosen for what the app is for.** **Payday** — the mechanism the research names as
what prevents the parent burnout that kills apps in this category — is now one confirm for the whole
household instead of four conversations, ordered by role and name rather than by amount, because
arranging four children by what they are owed is a ranking. **«Ikke i dag»** is on every card: the
design brief calls it *"the single highest-leverage missing feature in the app"*, the slice and its
specs had existed since before this session, and **no `.tsx` had ever called it**. The Kitchen module
can finally answer the question it opens with. And a parent can add a member without inventing a PIN,
which D12 had permitted on the server and the form had refused.

---

## 5. Traps this session paid for — all in `.ai/rules/`

- **A nested agent worktree cancels the zero-warning gate.** Two identical `.globalconfig` files make
  Roslyn unset every key in both: **13,010 warnings against 0**, same commit, same command. Dangerous
  in both directions — a clean run under it proves nothing either.
- **Only a build that recompiles measures anything.** Without `-t:Rebuild`, zero warnings for a tree
  that was never compiled.
- **`-getItem:EditorConfigFiles` cannot confirm that fix** — evaluation-only. Probe by planting
  `static readonly int _probe = 1;`. ⚠️ And do **not** reason about which rule should fire from the
  config: `.editorconfig` sets `IDE0051` to `none` and it fires anyway.
- **`git commit` commits the whole index**, and `git mv` stages. Use `git commit -- <paths>` — ⚠️ which
  silently ignores untracked files, so `git add` new ones first.
- **A value import from the `Components` barrel silently drops specs from the run** — 370 tests in 52
  files became 350 in 48, with the missing twenty appearing nowhere as failures.
- **`yarn compile` does type-check `for_*` specs.** An agent concluded otherwise from the tsconfig.
- **A validator cannot read `IReadModels.GetInstances`** — it throws, Arc catches it, and blanket
  assertions stay green against a rule that never ran.
- **BSD userland**: `sed` ignores `\b`, no `mapfile`, no `timeout`, `[ -f ]` follows symlinks.
- **`rtk` mangles output** — anything you intend to *count* runs as `rtk proxy <cmd>`.

---

## 6. What needs you

Items none of which is an agent's call — the live list is
[`NEXT-WAVE.md`](NEXT-WAVE.md) §2, and §4 holds the ones already refused. The one that matters most:

1. **`UX.md` §4.1 contradicts D3** — per-member XP bars on the shared kitchen kiosk ranks household
   members against each other, on a wall. ⚠️ Still open: §4.1 has since been corrected to leave two
   *other* questions explicit (what a levels-off tile shows, and whether the signed-out board may
   serve per-member progress at all), but its rule 2 still specifies the progress row, and the D3
   ranking objection is not written into the document either way.

⚠️ **Two items were discharged and this section was not told.** Both are corrected here rather than
cut, because a *"what needs you"* list that holds finished work is worse than one that is short: the
owner reads it as the outstanding set.

- ~~**A child cannot reach her own notification settings.**~~ **Closed.** `HouseShell.tsx:453` mounts
  `NotificationSettingsPage` at `inboxSettingsRoute` behind `requires='member'`, and the comment
  above it records why the *route* was the mistake rather than the page — `mayChooseQuietHours`
  already hid the one parent-only control. The parent shell keeps its own route to the same screen.
- ~~**Rename the GitHub repository to `woksin/Varde`.**~~ **Done**, and §2's own table already said so
  two hundred lines above this one — the file contradicted itself. `gh repo view` answers
  `woksin/Varde`, and `woksin/HomeApp` resolves to it. The working *directory* stays `HomeApp` on
  purpose; see [`backlog/RENAME-TO-VARDE.md`](backlog/RENAME-TO-VARDE.md).

---

## 7. What is still not true

- **No human has touched this.** Everything visual is a headless browser and a screenshot; nobody has
  tapped a card on the actual tablet.
- **None of the Norwegian written today has had a native speaker read it.**
- **D16 has never run in a container**, and the two `.env` values have never been shown to arrive
  through compose interpolation.
- **The Cratis upgrade cannot be validated without a live stack** — 34 specs fail in the money slices
  while both builds stay green.
- **Nothing has been restored from a backup**, which is the marker `NEXT-WAVE.md` puts before "a
  household can use this for real".

---

## 8. Environment state at wrap-up

⚠️ **This section describes the machine at the end of session four (2026-08-10) and nothing since.**
It is the one part of this file with a shelf life measured in hours rather than days, and the last
line has been false all through 2026-08-11 — waves of agents have run in worktrees off this checkout
and one of them has had the app up. **Read it as a record of a moment, never as the current state**;
`./scripts/dev.sh ports` and `git worktree list` are the live answers.

- **Docker is down**, the isolated stack's volume removed. Nothing of Varde's is running.
- ⚠️ **A different repository's stack must be left alone** — compose project `ada`, from `hive/Ada`,
  holding 27017, 11111, 30000, 35000, 18888, 4317 and an app on **:5000**. Varde's own
  `docker-compose.yml` cannot bind alongside it; this session used a port-shifted stack under its own
  project name, which is the approach to repeat.
- **No worktrees, no agents running, one `.globalconfig`. The tree is clean.**
