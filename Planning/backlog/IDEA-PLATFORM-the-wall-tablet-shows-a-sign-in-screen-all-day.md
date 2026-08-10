# The always-on kitchen display is a sign-in screen for twenty-three hours a day

🟠 **The kiosk is built as a transactional device and used as an ambient one. The content it is
missing now has screens of its own — and not one of them is ambient.**

> ⚠️ **Corrected 2026-08-10.** This record was filed on the premise that *"five modules that already
> have backends and no frontend are precisely the content it is missing"*. That premise is no longer
> true — Kitchen, Planning, Calendar, Routines and Notifications all have React surfaces now, behind
> `/house/*` ([D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md)). The
> original wording is kept below where it appears, marked, per rule 5 of
> [`../README.md`](../README.md). **The correction cuts both ways:** it removes this record's
> largest objection to itself (§"Building it before a browser has rendered anything"), and it
> narrows the ask from *"build five module frontends and an ambient view"* to *"the content is
> drawn; nothing draws it for a room nobody is standing in."* The blocker — whether ambient content
> is a second anonymous query or a standing kiosk session — is untouched.

## What it is

`Household/Members/Listing/MemberPicker.tsx` opens with an accurate description of itself:

> *The sign-in screen, and the resting state of the wall tablet.*

That is the current design and it is correct as far as it goes. `useIdleSignOut`
(`Identity/IdentityContext.tsx:149`) returns the kiosk to the picker after **ninety seconds** of no
touches, for a good reason — a child who walks off must not leave her account open for a sibling to
claim chores from. So the steady state of a tablet mounted on a kitchen wall is a row of three
avatars, all day and all night, interrupted for a minute or two at a time when somebody uses it.

Two consequences follow, and the second one is an internal contradiction rather than a gap.

### The ambient system dims something it was not designed for

`useAmbientState` (`DesignSystem/useTheme.ts:315`) drives `data-ambient` from user activity: `dim`
at three minutes, `asleep` at twelve. Its comment states the intent:

> *Note that `asleep` never blanks the screen. The board's job is to be readable from across the
> room at a glance; it just stops being a light source.*

**The board is never what is on screen when that fires.** The idle sign-out beats the first dim by
ninety seconds against three minutes, so what is being kept "readable from across the room" is
always the member picker. The reasoning behind the ambient states is sound and it is currently
applied to a screen with nothing on it worth reading.

### And the screen turns itself off anyway

`data-ambient` is a CSS attribute. It cannot hold a tablet's backlight on — that is the device's own
display timeout, and after it fires the wall tablet is a black rectangle until somebody touches it.

The web platform's answer is the Screen Wake Lock API, and it is now broadly available: per MDN's
browser-compatibility data it has shipped in Safari on iOS and iPadOS since 16.4 and in Firefox
since 126, alongside Chrome (<https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API>).
Two properties decide how it must be used here, and both are in the W3C specification
(<https://www.w3.org/TR/screen-wake-lock/>):

- **It is `[SecureContext]`.** Which makes it one more thing that works on the Caddy `tls internal`
  deployment and does not work over a plain `http://` LAN address — see
  [`IDEA-PLATFORM-the-lan-is-not-a-secure-context.md`](IDEA-PLATFORM-the-lan-is-not-a-secure-context.md).
- **The lock is released whenever the document becomes hidden**, so it has to be re-acquired on the
  Page Visibility event. MDN says it plainly: *"previously acquired locks are automatically released
  when document becomes inactive… make sure to re-acquire screen wake lock"*. A hook that requests
  it once and never listens will work on the bench and fail on the wall, the first time anybody
  switches tabs.

The non-code alternative is an operating-system setting on the device — "never sleep while charging"
— and it is probably what should be set *anyway*, belt and braces, because it survives the browser
being closed. That is a setup instruction and belongs written down beside the deployment.

## What is actually missing, and it is already built

> ⚠️ **This section's count is out of date and the correction changes what it argues.** As filed it
> read: *"Counting `.tsx` files by module: `Components` 29, `Rewards` 6, `Chores` 5, `Household` 4,
> `Progression` 3, `Identity` 1. **`Kitchen`, `Planning`, `Calendar`, `Routines` and
> `Notifications` have none at all** — backend only."* Re-counted 2026-08-10, excluding
> `.frontend/`: `Components` 37, `Kitchen` 13, `Calendar` 10, `Planning` 9, `Rewards` 6, `Chores` 5,
> `Routines` 5, `Household` 4, `Notifications` 4, `Progression` 3, `Identity` 1, `DesignSystem` 1,
> plus `AppShell.tsx` and `HouseShell.tsx` at the root — 100 in total. **Every module has a
> surface.** What none of them is, is *ambient*: each is a page somebody signed in and navigated to,
> and the tablet on the wall still shows the member picker until it is touched. That is the whole
> remaining gap, and it is smaller and sharper than the one this record was filed against.

Their queries exist, are specced, and are role-gated for all three roles:

| Query | Source | What an ambient screen would use it for |
|---|---|---|
| `Calendar/Agenda.Today`, `.ForDays` | `Calendar/Agenda/Agenda.cs:137,169` | what is on today, what is on tomorrow |
| `Kitchen/Calendar.ThisWeek` | `Kitchen/Calendar/Calendar.cs:86` | what is for dinner |
| `Kitchen/Planner.AllPlans` | `Kitchen/Planner/Planner.cs:46` | the same, live — it returns `ISubject` |
| `Routines/Today.ForMember` | `Routines/Today/Today.cs:106` | the morning routine, at 07:00 |
| `Planning/Tasks/Board`, `Lists/Detail` | `Planning/` | the shopping list, the things to fix |
| `Notifications/Digest.ForMember` | `Notifications/Digest/Digest.cs:72` | what happened while you were out |

The seeded household has seven calendar entries over a fortnight, five planned meals, two shopping
lists and two routines. That content exists and no screen shows it.

**07:00 and 19:00 are different screens.** At 07:00 on a school morning the useful thing is
`Morgenrutine` and today's agenda — Fotballtrening at 17:00, so remember the kit. At 19:00 it is
tomorrow's agenda, the dinner plan, and what is on the shopping list. `useAmbientState`'s own
comment argues against a wall-clock rule for *dimming* — *"a kitchen at 07:15 on a winter morning is
dark and a kitchen at 21:00 in June is bright"* — and that reasoning is about brightness, not about
content. What a household needs to see genuinely is a function of the hour.

## Why it earns its place on this deployment

Because a wall-mounted tablet in a kitchen is not a computer anybody sits down at. It is a piece of
furniture that is either useful at a glance or ignored, and a permanently-displayed sign-in screen
teaches the household to ignore it. Every screen the app has built so far is behind a tap and a PIN,
which means the app's entire value is currently gated behind a deliberate act by a person who
already decided to use it.

Because the failure mode of family-organisation software is documented in this project's own
research as abandonment, and the mechanism is that nobody remembers to open it. A display that is
already showing tonight's dinner does not have to be remembered.

Because this is the one deployment where an always-on unauthenticated display is even thinkable. The
security boundary is the household — `deploy/README.md` says so as an architectural choice — so
"anyone who can see this screen is in the kitchen" is a true statement here and false almost
everywhere else.

## The decision this needs before any code

Every query above requires a signed-in member. `Listing.AllMembers` is the **only** `[AllowAnonymous]`
query in the entire application (`Household/Members/Listing/Listing.cs:58`), and that is a
deliberate, narrow hole so the picker can paint. An ambient screen showing the calendar and the meal
plan means either a second anonymous surface or a standing "kiosk" session, and the two are not the
same choice:

- **A second anonymous query** publishes the household's agenda to everything on the LAN.
  `Calendar/Ics/IcsEndpoints.cs` faced the identical question and answered it with a shared secret
  in the URL, off by default — but that feed is consumed by clients *outside* the house, which is a
  different threat. Inside the LAN the answer may legitimately be different; it just has to be
  *decided*, not defaulted into.
- **A standing kiosk session** keeps the role gates intact and means the wall tablet is permanently
  authenticated as somebody, which is exactly what `useIdleSignOut` exists to prevent. It would need
  a role that can read the household's shared surfaces and command nothing.

This is an owner ruling, not an implementation detail, and it belongs in `Planning/Decisions/`.

## What it touches

`.frontend/App.tsx`, `DesignSystem/useTheme.ts`, a new ambient surface under `Source/Varde/`, at
minimum one query's `[Roles]` or a new session concept, `Planning/Decisions/`, and
`deploy/README.md` for the device setup.

**Done when:** the wall tablet, untouched for five minutes, shows the household's day rather than a
row of avatars; touching it goes to the member picker as it does now; and it is still on and legible
the next morning without anybody having woken it.

**Verify by:** on the actual kitchen tablet, mounted, overnight. Leave it on the ambient screen at
21:00 and look at it at 07:00 without touching it. Then walk up and complete a chore, confirming the
path from ambient → picker → board → back to ambient takes no more taps than it does today. No spec
can produce this signal.

**Size by:** one ruling in `Planning/Decisions/`, then one composed-view slice for whatever the
ambient screen shows (it reads several modules, so it is a Composed View at the query edge, the
`Chores/Board` shape), plus its React surface and a change to the shell's routing.

## What would make it a bad idea

**Letting it become a family leaderboard.** A wall display showing everyone's level and earnings
side by side is the single most natural thing to build here and it violates
[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) outright — no rankings, no
comparisons between members. `Profile.Everyone` sorts by role then name specifically so it cannot
become one. An ambient screen shows *the household's day*: what is on, what is for dinner, what
needs buying. Not who is winning.

**Turning it into a "not done yet" display.** `Chores/Board/Board.cs` argues at length that there is
deliberately no overdue state, no carry-over and no accumulation, and warns that *"the pressure to
add a catch-up list will be constant."* A permanent kitchen display listing what nobody has done is
that pressure with a screen attached — a debt ledger on the wall, visible to a seven-year-old all
evening.

**Building it before a browser has rendered anything.** ⚠️ *Half of this objection has expired —
the "five modules with no frontend" it rested on is no longer true; see the correction above. What
survives is the second half, and it survives intact.* No screen in this application has ever been
displayed
([`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md),
[`IDEA-PLATFORM-one-browser-path-the-gates-cannot-reach.md`](IDEA-PLATFORM-one-browser-path-the-gates-cannot-reach.md)).
Building an ambient dashboard on top of an unverified rendering pipeline means debugging both at
once.

**Burn-in.** A static layout on an OLED tablet left on for a year is a permanent ghost.
`useAmbientState` already exists as a burn-in measure; an ambient screen has to keep moving —
rotating content is a feature requirement here, not a nicety.
