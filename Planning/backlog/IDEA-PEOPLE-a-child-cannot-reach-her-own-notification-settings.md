# A child could not reach her own notification settings

✅ **Closed 2026-08-11, and the ruling this record asked for was "mount it in the household shell".**
`HouseShell.tsx:450` routes `inboxSettingsRoute` — `/house/inbox/settings` — behind
`requires='member'`, so any signed-in member reaches it; the parent shell keeps its own route to the
same screen, because quiet hours is a household policy and a parent looks for it in the parent shell.
Verified by signing in as Emily and looking, not by reading: her four switches, with the quiet-hours
pickers correctly absent.

⚠️ **The diagnosis in this record was right and its sizing was wrong in the useful direction.** It
framed the choice as three options — a `/house/*` mount, a member picker on the parent screen, or
narrowing the command. The page needed **no change at all**: `NotificationSettingsPage` already
passed `mayChooseQuietHours(member.role)` into its view, which draws the pickers for a parent and a
read-only line for everybody else. The Kitchen pattern was already implemented on the screen; the
route was the only thing wrong. That is the tell to look for next time — **when a command's roles and
a route's roles disagree, read the page before assuming the page is the work.**

Found 2026-08-10 while building the Notifications surface; the filing follows unchanged.

## The filing, 2026-08-10

🟠 **The server lets her; the routing does not.** Needs a ruling, not a patch.

## What it is

`NotificationSettingsPage` is mounted at **`/parent/settings`** only, and `appShellState.resolveAccess`
gates every `/parent/*` route on being a parent — its unconditional parent check fires before the
`requires` argument is even consulted.

Meanwhile the command behind the screen, `Notifications/Preferences/Set`, is
`[Roles(Child, Parent, Administrator)]`. **The backend deliberately permits a child to set her own
notification preferences, and there is no route by which she can.**

This is not a small inconsistency. Children have real, non-empty defaults — `Preferences.ForMember`
enumerates every notification kind and resolves each through `WantsToHearAbout`, so a child has
opinions applied to her whether or not she has ever expressed them. And a preference genuinely
filters her inbox: the `Where` that builds `MemberInbox.Unread` consults it (`Inbox/Inbox.cs:115`).
So the thing she cannot reach is the control over what her own inbox shows her.

## Why it is a ruling rather than a fix

Three shapes are available and they say different things about the household:

| Shape | What it says |
|---|---|
| Mount it under `/house/*` | Her settings are hers, reachable by her, alongside the rest of the shared house |
| Add a member picker to the parent screen | A parent tunes a child's notifications on her behalf. `SetValidator` permits it and `NOTIFICATIONS.md` calls it legitimate |
| Both | The child owns hers; a parent can help |

[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) is the precedent and it points hard at the
first: it ruled that the game must be **declinable per member**, on the reasoning that a setting a
person cannot reach is not a preference but a term of participation. The same argument applies
verbatim here — and D11's own scope named `Household/Members/Preferences`, not notifications, so this
is adjacent rather than already decided.

⚠️ Against that: [D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md) forbids a
third shell and says `/house/*` is for **household-shared** surfaces. A personal settings screen is
not shared. So the first option needs D13 read carefully rather than assumed.

**Done when:** a child signed in on the tablet can open her own notification settings and turn a kind
off, and the next notice of that kind does not appear in her inbox.

**Verify by:** sign in as Emily in a browser, reach the settings screen, turn one kind off, cause a
notice of that kind, and confirm her inbox does not show it. The inbox filter is server-side, so this
is verifiable end to end rather than by reading the toggle.

**Size by:** one route and one access rule if it goes to `/house/*`; one member picker plus a
listing query if it goes to the parent screen. No backend change either way — `Set` already allows it.

## What would make it a bad idea

If the owner's answer is that a seven-year-old should not be tuning her own notification filters at
all, then the right fix is the opposite one: **narrow `Set` to Parent and Administrator**, so the
model stops claiming a capability the product refuses. Leaving the command open and the route closed
is the one state that is definitely wrong, because it reads as an oversight to every future agent.
