# Agent report `a6cea2ebbfcac401e`

> Extracted from the subagent transcript at wrap-up.
> **Task opened with:** Implement the highest-value recommendations from the neurodivergence research at /Volumes/sourcecode/repos/woksin/HomeApp.

## Read this first — it is your brief
`Planning/design/NEURODIVERGENCE.md` (…

---

Done. Final state verified: backend build 0 errors / 0 warnings, my 33 specs green, frontend 141/141 including the locale parity gate.

## What I built

**1. `Source/Home/Household/Members/Preferences/`** — the per-member profile. `MemberPreferences` (read model, `[FromEvent<MemberPresentationSet>]`) plus a `Set/` slice that replaces all 12 dimensions at once. Concepts: `CelebrationLevel`, `MotionPreference`, `Palette`, `TimeDisplay`, `StepVisibility`, `BoardOrder`, `BoardCap`, and the five booleans. A member who has never changed anything has **no document**; `MemberPreferences.Default(memberId, role)` is the single place the defaults live — `ShowStreak: false`, `ShowLevels: true`, role-split on `TimeDisplay` and `ShowLockedWork`.

**2. `Source/Home/Chores/Decline/`** — «Ikke i dag». One event on the member's stream, nothing else. `Board.cs` drops a set-aside chore from today unless it was completed anyway (done cards still sink rather than vanish).

**3. Preferences honoured server-side** in `Board.cs`, `Profile.cs`, `Showcase.cs` — and in `Rewards/Claim/Claim.cs`, which I had to fix: it gated claims on `IsUnlocked` without the preference, so a member who left the game would have had an unlocked board and a gated catalogue. That is a half-exit — the work available and the reason for doing it withheld — which is worse than no exit.

**4. String pass** across 8 locale files and 6 `.resx`, including the plikt gloss («skal gjøre» → «gjør», with the reasoning written in beside it so it does not get reverted).

**5. ADRs** D10 and D11, plus the index row.

## The naming, and why

Slice `Decline`; event **`ChoreSetAsideForToday`**; read model `MemberSetAside`.

"Skipped", "declined", "missed", "postponed" all describe a *gap where something should have been*. "Set aside" is something a person *does*. An event name outlives every screen that reads it, so the word still in the database in ten years is the one that has to be right.

Two structural guarantees back it, and both have specs: the children are keyed on `ChoreId`, so three declines of one chore leave **one entry with the latest date** — a decline count is unrepresentable without a new projection, not merely absent. And the read model has **no query method**, so it has no route and no proxy; I verified `MemberSetAside` appears nowhere in the generated `Decline.ts`.

## Could not implement

- **Difficulty pips (item 5)** — removing them needs `Components/ChoreCard.tsx` and `Chores/Board/BoardView.tsx`, both `.tsx`. I landed the half that matters most without touching them: the *word* is the verdict, so `common.difficulty.*` now reads as availability ("Opens midway") rather than judgement ("Medium"). `BoardView` already feeds `unlocksAt` into that meter, so this is also more accurate than what was there. The pips themselves need a follow-up in those two files.
- **Board greeting → «Torsdag»** and **"3 levels to go" → "Åpner på nivå 9"** — both need `.tsx` changes (a date, and a different number passed to `{levels}`).
- **Parent-side form state surviving interruption** — brief's own #3, but pure frontend; outside the C# scope I was given.
- **Ambient kiosk strip** — `Profile` now withholds per-member level/streak when switched off, which is the server half; the kiosk composition itself is frontend.

## One finding worth passing on

I added `[Roles]` to `MemberPreferences.Default` because Arc generates a proxy for it and it looked like it was missing the attribute every query carries. **That broke the DI container for the entire host** — 280 specs failed with `Unable to resolve service for type 'Cratis.Chronicle.EventStoreName'`. `MemberNotificationPreferences.Unspoken` is the same shape and is deliberately bare. I reverted it and wrote the measurement into the doc comment, because it is exactly the "helpful" fix a future agent would try.

## Numbers

- Build: **0 errors, 0 warnings**
- Specs: **13 new files, 33 facts, all green.** Suite 968 passed / 10 failed — the 10 are flags-enum serialization specs in `Kitchen/Registry/for_Dish` and `Chores/Catalog/for_ChoreDefinition`, from the concurrent agent's new `Source/Home/Serialization/`; I touched neither.
- Frontend: 141/141, locale parity gate green. Remaining `tsc` errors are pre-existing (`vite.config.ts` plugin typing) or the concurrent `Notifications/Inbox` work.
- I proved three specs can fail by planting regressions and hand-reverting: the `ShowStreak` default, the unlock-everything rule, and the `[ChildrenFrom]` upsert.

Note: another agent committed most of this mid-run as `16f14e8` and regenerated the Cratis proxies; D11, the two projection specs, and the index row are still uncommitted.
