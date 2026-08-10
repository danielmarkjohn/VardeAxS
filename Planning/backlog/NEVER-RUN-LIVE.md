# The first browser run happened, and here is what it found

🟠 **Discharged in the main, and it produced exactly the class of defect it was written to find.**

This record used to say that nothing in this codebase had ever run. That is no longer true, and the
old text is corrected here rather than deleted, because the reasoning is what earns its place.

## What has now actually run

On 2026-08-10, against a real Chronicle kernel, a real MongoDB and a real Chrome:

- The stack boots and seeds — 3 members, 9 chores, 5 rewards, 42 completions.
- **A browser loads the page and React mounts.** `#root` has children; the bundle executes without an
  uncaught exception on any route tried.
- **A signed-in child's board renders correctly and completely**: her seven chores with Norwegian
  titles, "Done today" with the finished ones struck through, experience badges, `64 kr`, the level
  ring, the progress bar, and the locked teasers reading *"Opens near the top — 3 levels to go"*.
  The unlock ladder is visibly doing the thing [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)
  says it should.
- `scripts/smoke.sh` passes **12 of 12** against that stack.
- The cookie pipeline mints a real session; sign-in works with a PIN.

Screenshots were captured at tablet (1280×800) and phone (390×844) widths. Headless Chrome driven
over the DevTools protocol; no new dependency was added to the repository.

## The second run, after the day's fixes landed

The stack was reseeded — `ChoreDefined` gained a property, so every stored one was unreadable — and
the app restarted on the merged tree. Both of the day's live findings were then verified end to end:

- **The member picker works.** Emily, Pappa and Mamma, each on their own colour ring, under
  *"Tap your own face"*. The fix was `Cratis:MongoDB:DirectConnection`; see the record below.
- **`scripts/smoke.sh`: 19 passed, 0 failed**, including the two-member section that was written
  today and had never been run. *"the finished job is off Pappa's board"*, *"his attempt at the same
  job is refused: 'That one only needs doing once, and it is done'"*, and *"Pappa is owed no more
  than before"*.

That last one closes the double-pay defect **live, in both directions**: earlier the same day, on the
pre-fix binary, Pappa was observed being credited 10 kr for a job Emily had already completed.

✅ **The control has since run, and the fix is proven in both directions.** It used to need a
Saturday, because it named a weekend chore; it now discovers a suitable chore from both members'
live boards, and *Sortere sokker* was moved to every day so a first boot shows the distinction on
any day rather than two days in seven. **`smoke.sh` is now 25 of 25**, including:

```
Work that is everybody's own is still paid to each of them
        using "Sortere sokker" — 5 kr, and everybody has their own
  PASS  Emily does her own and it is accepted
  PASS  it is still on Pappa's board after Emily has done hers
  PASS  and she is owed 5 kr more for it (65 → 70)
  PASS  and Pappa does his own and is paid too
  PASS  and it reached his balance, in full (20 → 25)
```

So a shared job is paid once **and** unshared work still reaches every member. The second assertion
is the one no money check can see on its own — the card has to stay on the other member's board.

✅ **The avatars have since been drawn**, and the picker now shows Emily's unicorn, Pappa's bear and
Mamma's fox, each inside their own identity ring under *"Tap your own face"* — which is finally
literally true. [D4](../Decisions/README.md)'s sign-in mechanism works end to end. The only 404 left
on that page is the webfont, which is a documented manual step.

⚠️ **One thing to look at again, from the live render rather than the contact sheet:** the unicorn's
eyes are angular and dark and read slightly stern, where the bear and fox read friendly. It is the
avatar most likely to be chosen by the seven-year-old this app is for. The agent that drew them
flagged fox/dragon as its weak pair at small sizes and did not flag this; it only shows at picker
size, against the identity ring.

## The third run — the new shell, rendered

After the Calendar, Planning and Notifications surfaces merged, all four `/house/*` screens were
loaded signed-in as the child. **All four mount, none renders an error, and all four carry real
data.**

- **`/house/today`** — the agenda groups by day with the household's own words: *"What we are
  eating"* (Taco), *"Where we have to be"* (Fotballtrening 17:00–18:00 at Grusbanen ved skolen, with
  the owner's avatar), *"What we said we would do"* (Ring rørleggeren — *"Spør etter Kjell, ikke
  sentralbordet"*). Five days deep.
- **`/house/inbox`** — *"What happened"*, under *"Nothing here arrives on its own. It waits until you
  come and look."* That sentence only exists because of [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md).
  The digest groups correctly (*"Emily was paid 2 times · 26 kr"*, with *"Show each one"*), and the
  actions read *"Put this behind me"* and *"Put all of it behind me"* rather than "dismiss" or
  "clear".
- **`/house/calendar`** and **`/house/lists`** both render.

⚠️ **The one visual finding, confirmed by eye:** the Inbox nav pill's unread count is drawn in the
**orange escalation token** (`bg-home-overdue-fill`). `NEURODIVERGENCE.md` §4.7 says never a badge
that escalates and never red, and `Icon.tsx` records `overdue` as exactly that channel. Everything
else on both screens is neutral in tone; this one element is not. The agent that found it did not own
the file and flagged it rather than reaching in.

Also visible: the nav pills wrap to two rows at 1280×800, and the theme and language controls sit
above the page title rather than below the content.

## What the first run found

1. 🔴 **Every observable query returns an empty set**, so the member picker shows "Nobody lives here
   yet" and **nobody can sign in through the browser at all**. The rest of the app works; the front
   door does not. Full record →
   [`DEFECT-PLATFORM-observable-queries-return-nothing.md`](DEFECT-PLATFORM-observable-queries-return-nothing.md).
2. 🟠 **The avatar artwork has never been drawn**, so the picker draws letters. ⚠️ Written up first as
   a defect, which it is not: `Components/AvatarPicker.tsx:13-15` says the key list may grow ahead of
   the artwork, and `Avatar` deliberately falls back to a letter on the member's identity colour. The
   fallback is working exactly as designed. It still matters, because
   [D4](../Decisions/README.md) makes tapping a *face* the way a child signs in and the screen says
   *"Tap your own face"* above three initials — an unfinished asset task, not a fault.
3. 🟢 **The webfont is an unfinished setup step.** `/assets/fonts/Lexend-Variable.woff2` 404s, and
   `.frontend/index.css:39-45` carries the three-step instruction for placing it, with `--font-home`
   falling back through `system-ui`. ⚠️ Also written up first as a defect, on the strength of a 404
   without reading the comment beside it.
4. 🟡 **The greeting truncates at tablet width.** "Hi, Emily!" renders as "Hi, E…" at 1280×800 —
   the wall tablet, which is the primary surface. It is not a narrow-phone problem; it is worst on
   the screen the app is designed around.

## Why this record existed, restated because it was right

The spec harness substitutes exactly the layer where this application's interesting behaviour lives —
the sink, storage, lifecycle, observers, partitions, replay and the event context. A gate that cannot
reach the transport cannot vouch for the transport.

Finding 1 is the second defect to live precisely in that gap (see
[`DUPLICATE-COMPLETION-LIVE.md`](DUPLICATE-COMPLETION-LIVE.md)), and it survived 1039 passing backend
specs, 156 frontend specs, zero warnings in both configurations, and a 12-check live smoke script.
**A gate-green change that has never been looked at is still a hypothesis with good evidence.**

## What is still not verified

- **No human has touched it.** Everything above is a headless browser and a screenshot. Nobody has
  tapped a card on a real tablet, and the touch targets, scroll behaviour and rendering on the actual
  kitchen device are unmeasured.
- **`/house/*` has never rendered.** It landed after this run.
- **No production-mode run.** All of the above is `ASPNETCORE_ENVIRONMENT=Development` with the seed.
  The [D16](../Decisions/DECIDED-D16-the-first-administrator-comes-from-configuration.md) bootstrap
  path is gate-verified only.
- Nothing was checked at a browser zoom level, in light mode, or with a screen reader.

**Done when:** a person opens Varde on the kitchen tablet, taps their avatar, and completes a chore.

**Verify by:** doing exactly that, and writing down what happened rather than what should have.
