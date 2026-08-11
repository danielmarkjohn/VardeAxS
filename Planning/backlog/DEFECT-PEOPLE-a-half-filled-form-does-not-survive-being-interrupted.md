# A parent got called away for ninety seconds and lost the form

✅ **Closed.** `Components/formDrafts.ts` is the pure half — no React, no DOM, no storage, no clock —
with `useFormDraft.ts` as the thin adapter, `DraftNotice.tsx` and `CommandForm/CommandDraftNotice.tsx`
as the surfaces, and four `for_formDrafts/when_*` folders plus `for_useFormDraft/` specifying it.
Consumed by `AddMemberDialog.tsx:64` and `DefineChoreDialog.tsx`.

⚠️ **One line below is now the opposite of the truth and is the most useful thing in the record:**
*"There is no `sessionStorage` anywhere, and no draft store of any kind."* There is one, and the
decisions it encodes are exactly the ones this record could not have predicted — `formDrafts.ts`
refuses to write the PIN field at all, and its own comments argue that storage keeps things forever
and `localStorage` on a **shared** kitchen tablet is weaker than that, not stronger. A draft store
for a household device is not the same object as a draft store for a laptop, and that distinction was
made at implementation time rather than here.

The three mechanisms of loss below are unchanged and still correct — they are why the fix had to
survive an unmount, a navigation *and* a sign-out, rather than only the timer everyone reaches for
first.

Established 2026-08-10 by reading; the filing follows unchanged.

## The filing, 2026-08-10

🟠 **The design corpus predicted this, called it the highest-value item in its section, and listed it
third of "if only three things get built". Nobody had checked. It is real.**

## What happens

A parent stands at the wall tablet and starts defining a chore. Title, kind, weekdays, reward — the
form `D1` handed them, because the unlock ladder is authored by hand. Something happens in the
kitchen. They come back and **the tablet has signed itself out and the form is empty.**

Three separate mechanisms, any one of which is enough:

| | |
|---|---|
| **Idle sign-out, 90 seconds** | `useIdleSignOut({ enabled: surface === 'kiosk' && status === 'signed-in' })` in `.frontend/App.tsx:34`, defaulting to `afterMs = 90_000` (`Identity/IdentityContext.tsx:149`). ⚠️ **It is enabled on `kiosk` only** — which is the wall tablet, which is exactly where a parent authors. ⚠️ **The timer restarts on `pointerdown`, `keydown` and `touchstart`** (`IdentityContext.tsx:164–167`), so it never fires *while* someone types — it fires after ninety seconds of stillness. That makes it the mechanism for the *interruption* case specifically, and makes **navigation the more frequent cause of loss**, since that needs no pause at all |
| **Navigation** | `DefineChoreDialog` holds its whole draft in plain `useState` (`:74`, `:83`, …). Leaving the page unmounts it |
| **Closing the dialog** | Same `useState`, same result |

**Nothing is persisted.** The only `localStorage` in the app is theme, surface and locale
(`DesignSystem/useTheme.ts`, `Locales/Strings.ts`). There is no `sessionStorage` anywhere, and no
draft store of any kind.

## Why this is worse than it sounds

The idle sign-out is **correct** and should stay — `IdentityContext` explains it well: a shared tablet
must return to the member picker, and *"a child who wants to hand the tablet to her brother should
not have to wait for a timer she cannot see."* Ninety seconds is right for that job.

But it was designed against the **child's** use — tap a chore, done, walk away. It collides with the
one thing on the tablet that takes minutes rather than seconds: a parent authoring. The two uses share
a surface and a timer, and only one of them was considered.

`NEURODIVERGENCE.md` §3.11.3 names it as *"the highest-value item in this section and it is pure
engineering, no design debate"*, and §8's *"if only three things get built"* puts it third — with the
reasoning that it is *"the thing most likely to determine whether the app is still being maintained in
March."* The executive-function cost of re-entering an abandoned task is the mechanism; losing the
work is the trigger.

⚠️ And it interacts with something already fixed: `useCommand` memoises its instance, which is why an
undated task used to inherit the previous task's due date. **Draft persistence and command reuse are
the same surface** — a fix that restores a draft into a reused command instance would reintroduce that
defect. Read `Planning/backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md` before building.

## Which forms

Every authoring surface holds its draft the same way: `Chores/Catalog/DefineChoreDialog`,
`Kitchen/Planner/RegisterDishSheet`, `Planning/Tasks/Add/AddTaskSheet`,
`Calendar/Events/Schedule/ScheduleEventSheet`, `Household/Members/AddMemberDialog`,
`Routines/` editor. The chore and dish forms are the longest and so lose the most.

**Done when:** a parent can start a chore on the wall tablet, be signed out by the idle timer, sign
back in, and find what they typed still there — and a *different* member signing in must **not** see
it.

**Verify by:** in a browser on the kiosk surface, half-fill the chore form, wait out the ninety
seconds, sign back in. ⚠️ That last clause is the one a spec will miss: a draft restored to the wrong
member is a worse defect than a lost draft, and it is the obvious way to implement this wrongly.

**Size by:** no slices, no events. A draft store and a hook, plus its specs. `NEURODIVERGENCE.md`
§3.11.3 is right that there is no design debate — only the scoping question of *whose* draft it is.

## What is not verified

- **This was established by reading, not by running.** No browser sat idle for ninety seconds. The
  three mechanisms are read off the code; the composite claim — *"come back and it is gone"* — is
  reasoned from them.
- ✅ **The "nothing is persisted" half was re-checked independently on 2026-08-10 and holds.** A
  search of every `.ts` and `.tsx` outside `wwwroot` for `localStorage` or `sessionStorage` returns
  exactly four files: `Locales/Strings.ts`, `Locales/useLocale.ts`, `DesignSystem/useTheme.ts` and
  `Components/LanguageToggle.tsx`. No draft store, no form state, nothing per-member. The pattern was
  confirmed able to match before the result was believed — it found `useTheme`, which is known to
  use storage — because an empty result from an unmatchable pattern is this project's most-repeated
  false negative.
- Whether `useDialog` unmounts its child on close, or merely hides it. If it hides, the
  close-the-dialog path may survive while the other two still do not.
- Whether the idle sign-out is ever hit in practice on a phone. It is `kiosk`-only, so a parent
  authoring on a phone loses the draft to navigation but not to the timer.
