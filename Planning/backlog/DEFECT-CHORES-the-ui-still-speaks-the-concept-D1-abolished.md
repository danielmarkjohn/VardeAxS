# The interface still speaks the concept D1 abolished

🟡 **Nothing on screen is wrong. Every word around it is** — and `UX.md` actively instructs the next
agent to rebuild the mistake.

Found 2026-08-10 while auditing the design corpus against the ADRs.

## What D1 ruled

[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) removed **difficulty** and
replaced it with **`UnlocksAt`**. They are not two names for one thing; they are opposites:

- *Difficulty* meant **this chore pays less as you outgrow it** — the diminishing-returns treadmill
  D1 deleted, on the reasoning that a seven-year-old has no dragon to level onto instead.
- *`UnlocksAt`* means **this chore appears when you reach this level.** Levelling reveals better-paid
  work; a chore always pays exactly what its definition says.

The model obeyed: there is no `Difficulty` type anywhere in the C# tree, and `ChoreDefined` carries
`Level UnlocksAt`.

## What the interface still says

| Where | What it says |
|---|---|
| `Components/Difficulty.tsx` | A component named for the abolished concept, exporting `DifficultyMeter` — *"read-only difficulty indicator"* — that clamps its input to 1–10 |
| `Components/ChoreCard.tsx:48` | A prop `difficulty: number`, documented *"Difficulty, 1–10"* |
| `Components/ChoreCard.tsx:76` | *"This member has levelled past the chore's difficulty, so the reward shown…"* — **that is diminishing returns, described in present tense, in a component doc** |
| `Components/CommandForm/HomeDifficultyField.tsx` | A form field for a value no command has |
| **`Chores/Board/BoardView.tsx:111`** | `difficulty={card.entry.unlocksAt}` — **the unlock level, fed through the difficulty meter** |
| `Locales/en/common.ts:50` | a `difficulty` string group |

⚠️ **And `UX.md` §3.7 specifies it as current design**: a 1–10 *"HOW HARD IS IT?"* picker, helper text
saying *"a chore stops paying full price once a member's level climbs past this number"*, and a live
preview that *"makes diminishing returns concrete"*.

## Why this is filed as 🟡 and not higher

**The rendered output is correct.** The meter's word label has been re-localized to unlock language —
a card reads *"Open from the start"*, not *"Easy"* — so a child sees the right thing. This is not a
user-visible defect today.

It is filed because of what it does to the *next* change. An agent asked to touch the chore form has
three artefacts telling it difficulty exists: a design document specifying the picker, a ready-made
`HomeDifficultyField` to drop in, and a `ChoreCard` prop named for it. **D1's own Scope warns that the
ladder is the thing most likely to be "helpfully" undone**, and this is the loaded gun.

There is also a live inconsistency in it: a meter that clamps to 1–10 is rendering a `Level`, and
nothing says the two scales agree. Today's ladder tops out low enough that it does not show.

**Done when:** no artefact in `Source/Varde` uses the word *difficulty* to mean an unlock level;
`UX.md` §3.7 describes the form that exists; and `HomeDifficultyField` is either deleted or renamed to
what it actually edits.

**Verify by:** `grep -rn "ifficult" Source/Varde --include='*.tsx' --include='*.ts'` returning only
deliberate history. ⚠️ **Do not start by deleting the components** — that was tried while writing this
record and `yarn compile` caught it immediately: `ChoreCard` imports `DifficultyMeter`, so it is
repurposed rather than dead. Rename the concept through the chain, then let the compiler find the rest.

**Size by:** no slices. One component rename, one prop, one form field, one locale group, one design
document section.

## What is not verified

- Whether the 1–10 clamp can actually be reached by a real `UnlocksAt` — it depends on how high the
  authored ladder goes, and no household has authored one.
- `UX.md` §3.7 was read, not re-derived; whether the owner still wants that screen shape at all is a
  separate question from the vocabulary.
