# The ambient board is specified to publish each person's day, and it is not built yet

🟠 **`UX.md` §4.1 puts every member's level, XP bar and outstanding count on a permanently lit
display in the room the household lives in. ⚠️ Cheapest now: nothing has been built, so this costs a
design decision and no code.**

## What was found

The kiosk *chrome* exists. `DesignSystem/tokens.css` carries `data-surface="kiosk"` (root font 16 →
20 px), `data-ambient` dimming at 3 and 12 minutes, and `.home-kiosk-drift`.

The ambient *board* does not. `grep -n "ambient"` over `AppShell.tsx`, `appShellState.ts` and
`Household/Members/Listing/MemberPicker.tsx` returns nothing, and `MemberPicker.tsx` renders avatars
and names with no `XpBar`, no `LevelBadge`, no `StreakFlame` and no count. **The specified board is a
spec, not code**, and the decision is still free.

## The conflict, as both documents state it

`UX.md` §4.1 rule 2 refuses to list anyone's chores on a shared display, on the explicit grounds that
*"a shared always-on display that itemises what a specific child has failed to do is a public shaming
device, and siblings will use it as one."* That reasoning is correct. It stops one step short.

[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §4.5 — which calls this the largest change it
recommends — is that **«2 left» beside «all done ✓» is the same device with the details removed**: a
permanent, unavoidable, publicly visible statement of each member's outstanding obligations, in the
room the household lives in, visible to every guest who walks through the kitchen. The absence of a
leaderboard component does not stop it being a leaderboard; four rows of counts side by side *is* the
comparison. And a member who is having a hard afternoon is publishing that fact continuously to
everybody in the house.

There is a demand dimension on top, and this is the part to be careful with. §1.4's case is that for
a demand-avoidant profile an unavoidable standing reminder of an unmet obligation is the
highest-friction form of demand there is — it cannot be dismissed, cannot be closed, and re-asserts
itself every time you walk past.

⚠️ **Do not lean on that half.** PDA is the weakest-evidenced idea in the whole brief: it is not in
DSM-5-TR or ICD-11, and Kildahl et al. (2021), a systematic review in *Autism* covering **13
peer-reviewed studies**, concluded that *"evidence that PDA is either a separate disorder or
constitutes a stable subtype or trait in autistic individuals is currently lacking"*, noting that
almost all of it rests on parent report —
<https://doi.org/10.1177/13623613211034382>. (§7 records this as one of three sources read in full
and confirmed.) The design position does not depend on it:
[`domain.md`](../../.ai/rules/domain.md) already says **nothing ranks one member against another**,
and `Profile.Everyone` sorts by role then name *deliberately* for that reason. Four counts side by
side is the comparison that sort order exists to refuse, reintroduced at the presentation layer. That
is the argument that carries this.

## The split

| Keep on ambient | Move behind sign-in |
|---|---|
| The date and the clock | Per-member XP bar |
| Avatars and names — it **is** the picker, and that is its best property | Per-member level |
| Today's household-wide plan (the evening meal, from whichever of `Kitchen/` and `Calendar/` owns it) — genuinely useful and genuinely about nobody | **«2 left» / «all done ✓»** |
| Anything the household as a whole is doing today | Streak flames |
| The rotating panel, slowed | Anything with a number attached to a person |

Everything `UX.md` §4.1 actually argues for survives. Rule 1 (the resting screen *is* the entry
point — tap a face, go to the keypad) is untouched. Rule 6 (90-second auto sign-out) is untouched.
What goes is the per-person progress telemetry, which was there because it looks good from across a
room rather than because anybody needed it there.

## Two more sensory items that belong in the same decision

Both are from [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.6, and both are against a
specified behaviour rather than a hypothetical one.

**The rotating panel changes every 45 seconds** (`UX.md` §4.1 rule 5). That is peripheral motion, on
a permanently lit display, 96 times an hour, in the room the household spends most of its waking time
in. **WCAG 2.2 SC 2.2.2 (Pause, Stop, Hide)** applies to moving content that starts automatically,
lasts more than five seconds, and is presented in parallel with other content —
<https://www.w3.org/TR/WCAG22/#pause-stop-hide>. An always-on kiosk with a 45-second rotating panel is
squarely in scope. Recommend every five minutes, cross-fade only, and a still mode. `.home-kiosk-drift`
already handles burn-in for that region, which was the panel's other stated job.

**The screen is never blanked** (`UX.md` §4.2). Right as a *default*, wrong as an absolute: a lit
rectangle in a shared room that no member of the household can turn off is a continuous sensory cost
with no exit. Add a long-press to blank and any touch to restore. It does not damage the ambient case
at all — §4.2's argument is that a blanked screen "would make it a switched-off appliance", and one
deliberate long-press is not the same thing as going dark by itself.

## What it touches

- **[`domain.md`](../../.ai/rules/domain.md)** — "no leaderboards, no rankings, no comparisons
  between members". This is the invariant, and the ambient board as specified breaks it at the
  presentation layer.
- **D3.** Same.
- **[D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)** — a further argument nobody has
  made: `MemberPreferences` is per member and the kiosk is one screen with four users. A shared
  display **cannot honour four palettes, four celebration tiers and four streak settings at once**,
  so the only coherent thing to show on it is what is true of the household. The streak is already
  off by default; a streak flame on a shared board would show it to people who turned it off.
- **`UX.md` §4.1 and §4.2 both need editing.** This record does not edit them — that is the work.

## Where it lands

**No backend change.** `Household/Members/Listing/MemberPicker.tsx` is the ambient surface and should
stay close to what it already is; `DesignSystem/tokens.css` carries the panel interval and the blank
state.

**Done when:** the ambient state shows the date, the clock, the faces and names, and today's
household-wide plan, and shows **no number attached to a person**; a long press blanks the screen and
any touch restores it; the rotating panel changes no more often than every five minutes and can be
stopped; and `UX.md` §4.1 and §4.2 say so.

**Verify by:** a spec beside `MemberPicker.tsx` in the shape of `Chores/Board/for_boardState/` —
`when_nobody_is_signed_in/should_show_no_number_about_any_member.ts`. It asserts an **absence**, which
is unusual and is the point: this rule will be broken by addition, so the guard has to be a spec that
fails when a number appears rather than one that passes when it does not. Mutation: render a
`LevelBadge` on an ambient tile and it goes red.

**Size by:** no slices. One React surface, one CSS change, and two edits to `UX.md`.

## What would make this a bad idea

- **If the counts simply move to a "family" screen behind sign-in and nothing else changes.** §4.5 is
  about the *always-on shared* surface. The same four rows on a screen somebody chose to open is a
  different object, and `Progression/Profile` is already that screen.
- **If the faces go too.** Rule 1 is what makes the resting screen the entry point, and the picker is
  the best-argued interaction in the app. This removes numbers, not people.
- **If the blank becomes a timeout.** `data-ambient="asleep"` dims and deliberately does not sleep;
  the blank has to be something a person did, or it is a fifth automatic behaviour on a screen that
  already has four.
- **If the household finds the board useless without the progress.** That is the honest counter-case
  and §8 records the author's confidence as *high on the principle, medium on the exact split*. The
  test is whether anybody misses it, and the reversible order is: ship it without, add back only what
  is asked for.
