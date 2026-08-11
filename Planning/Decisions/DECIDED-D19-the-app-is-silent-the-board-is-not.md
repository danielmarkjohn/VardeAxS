# D19 — The app never makes a sound. The board can be read aloud when somebody asks.

> **Status:** DECIDED 2026-08-11
> **Owner:** Owner   ·   **Enforced by:** the absence itself — no `Audio`, no `AudioContext`, no
> `speechSynthesis` in `Source/`, checked with a pattern proven against a known-positive control
> **Raised by:** [`../agent-reports/2026-08-11-sound-and-the-room-it-plays-in.md`](../agent-reports/2026-08-11-sound-and-the-room-it-plays-in.md),
> [`../backlog/IDEA-CHORES-the-board-cannot-be-heard.md`](../backlog/IDEA-CHORES-the-board-cannot-be-heard.md)

## Decision needed

Varde is silent. Every feedback channel it has is visual: a card turns green, a badge flips, a bar
fills. `Celebration`, `Motion` and `Palette` all shipped with a control and a consumer; **sound is
the sense nobody modelled.** Should it exist?

And underneath it: the corpus said the question was already settled. `UX.md` said *"sound is opt-in
and off by default"* and `NEURODIVERGENCE.md`'s table said *"already correct"* — **both describing a
setting that has never existed.** Off by default was true only because nothing could be on.

## Decision

**Two answers, because these are two machines and a single "Sound" switch would fuse them.**

| | Ruling |
|---|---|
| **The app's own voice** | ⛔ **Never.** No chime on completion, no fanfare on a level-up, no tick, no click. Not off-by-default — **absent**, and absent is enforced by there being no audio primitive in the tree to reach for |
| **The reader's voice** | ✅ **Allowed, on request only.** A member may tap to hear what a card says. It happens because she asked, once, for that card |

### Why the app never speaks first

**Sound is the first output this app has that no audience rule can govern.** `NotificationKind` keeps
one child structurally unable to hear about another's chores — the rule lives in the model, not in a
screen. **A speaker in a kitchen has no audience.** A sibling in the next room hears the celebration
for a chore she did not do, and that is a comparison the app has no other way of making, arriving
through the one channel [D3](DECIDED-D3-no-punishments-scores-or-leaderboards.md)'s absences never
had to consider.

[D15](DECIDED-D15-notifications-are-pull-only.md)'s *letter* does not reach a chime — it argues
against Web Push. Its **reasoning does**, through the column nobody had looked at: *a sound you caused
is not an interruption to you; it is an uninvited arrival for everyone else in the room.* The
household mutes it within a week, and the mute is invisible until the app is already dead.

⚠️ **And it cannot be made safe by a preference.** The sensory preferences are **per member**, and
`MemberPresentationProvider` mounts inside `SignedIn` — but **the tablet is shared and its speaker is
not.** A per-member palette repaints on sign-in; a speaker does not know who is standing in the
kitchen. `HelpingBoardView` already makes the mismatch concrete: one member's presentation, another
member's board.

### Why the reader's voice is a different question

For a child who does not read fluently, audio is **access, not decoration** — and this app's primary
user is seven. Reading a chore aloud is the same act as showing her the title, performed for someone
who cannot yet do the showing herself.

**The utterance already exists.** `ChoreCard`'s `aria-label` is character-for-character the
declarative sentence `NEURODIVERGENCE.md` §3.1 specified, including the rule that a Plikt does not
mention money. ⚠️ **Do not compose a second one** — two sentences that must agree forever is how they
come to disagree.

⚠️ **The control cannot live inside `ChoreCard`.** The whole card is a `<button>` and the component's
own docs say a nested one *"swallows its own taps"*. It belongs in `CardWithAnswers`.

## What this decides elsewhere

- **`Celebration` stays a motion axis and gains no sound tier.** It sets four CSS properties across
  three tiers, and the file's own comment already excludes `TimeDisplay` because *"CSS cannot answer
  it"*. A sound tier would be the second dimension the mechanism cannot express.
- **If speech ever ships, its setting is not `Celebration`** and is probably not per-member either —
  see the shared-speaker problem above. That is a modelling question to answer *then*, not now.
- **The 45 live regions stay.** The app is not silent to a screen reader and never was; that is the
  reader's own assistive technology speaking, which is exactly the distinction this decision draws.

## What is still refused

Everything in `domain.md` under *the deliberate absences*, and specifically: **no sound that the app
initiates.** ⚠️ The proposal most likely to arrive dressed as this decision is *"just a quiet tick,
opt-in, off by default"* — that is the app's own voice, it is refused, and the fact that it is quiet
and optional is the argument that was already tried.
