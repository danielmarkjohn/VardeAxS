# Sound, and the room it plays in

Varde is silent. A card turns green, a bar fills, a badge flips — every output the app has is a
photon. This asks whether that is a gap or a decision, and it comes back with a split answer: one
use of sound is already filed and should be built, the other should be refused outright and not as
"not yet".

> ⚠️ **Established by reading and grepping. Nothing here was verified by running anything.** No
> `dotnet build`, no `dotnet test`, no `yarn` gate, no browser, no container, no running stack —
> several agents were building in worktrees off this checkout while this ran and several were
> driving the app. Every claim is a citation to a file and a line, or reasoning labelled as
> reasoning. Every claim of the form *"nothing does X"* carries the pattern **and** the
> known-positive that proved the pattern can match, because
> [an unproven grep returning zero is this project's most expensive instrument](../../.ai/rules/general.md).
>
> Read at `c6bb2aa`. The tree moved twice under me — the brief was written at `53b2be3` and the
> checkout was at `7b6647e` when this started. `git diff --name-only 7b6647e..HEAD` is 46 files, all
> in `SetPin`, `Planning/Tasks`, `Calendar` and two locale trees; **none of the files cited below is
> among them**, checked rather than assumed. Line numbers are `c6bb2aa`'s.

This is the fifth of today's design reports. Where
[`2026-08-11-what-a-second-child-does-to-every-screen.md`](2026-08-11-what-a-second-child-does-to-every-screen.md),
[`2026-08-11-what-breaks-when-she-is-ten.md`](2026-08-11-what-breaks-when-she-is-ten.md),
[`2026-08-11-when-the-lan-goes-down.md`](2026-08-11-when-the-lan-goes-down.md) and
[`2026-08-11-the-day-somebody-is-ill.md`](2026-08-11-the-day-somebody-is-ill.md) have settled
something I defer rather than re-derive.

**And one thing the brief did not know: half of this question is already filed, in full.**
[`IDEA-CHORES-the-board-cannot-be-heard.md`](../backlog/IDEA-CHORES-the-board-cannot-be-heard.md) is
a complete, careful record proposing tap-to-hear on a chore card, with the constraints, the module,
the specs and the two ways it goes wrong. It was written before this report and is not superseded by
it. What is new here is the *celebration* half, which nobody has looked at; the model question; the
shared-speaker problem; and **two corrections to that record**, one of which is load-bearing.

---

## 0. The short version

| Question | Answer |
|---|---|
| Is the app silent? | To a person, yes — no audio API of any kind is called anywhere. To a screen reader, **no**: there are 45 live regions, 32 of them assertive. |
| Should completions make a sound? | **No.** Not "not yet". §4 argues it against D15's reasoning rather than its letter, and the reasoning reaches it. |
| Should the board read itself aloud on request? | **Yes**, and it is already filed. §3.1 corrects two things in that record. |
| Are those one setting or two? | **Two**, and they share nothing. §5.2. |
| Does a sound dimension belong beside `Celebration`? | **No** — `Celebration` is a motion axis all the way down, proven from `tokens.css`. §5.1. |
| Is there noise nobody chose? | Inside the app, no — checked, controls named. The one uninvited voice is the assertive live region, and §2.2 is the first time anything has looked at it as a channel. |

**The one-line version:** the app should stay silent, and it should learn to speak when asked. Those
are not in tension; they are two different machines that a single "Sound" switch would fuse into
one, which is the mistake this report exists to prevent.

---

## 1. Method, and the control behind every absence claim

Every row below is a claim that something is *absent*. Each was run with a pattern proven against a
known-positive first, in the same command shape, over the same file set.

| Claim | Pattern | Known-positive control | Result |
|---|---|---|---|
| No speech synthesis anywhere | `speechSynthesis\|SpeechSynthesisUtterance\|getVoices` over `*.ts`/`*.tsx`/`*.cs` under `Source/` | the same alternation with `localStorage` added → 10+ files including `MemberPresentationContext.tsx`, `useTheme.ts`, `useFormDraft.ts` | **0** |
| No audio playback | `new Audio(\|AudioContext\|\.play()` | `window\.` over the same file set → 48 hits | **0** |
| No modal noise | `window.alert\|window.confirm\|window.prompt` | as above | **0** |
| No service worker | `serviceWorker\|registerSW\|workbox`, plus `find` for `service-worker*` | the same `find` returns `manifest.webmanifest` twice, so the find works | **0** |
| Repo-wide, outside build output | `speechSynthesis\|SpeechSynthesisUtterance\|new Audio(\|AudioContext` over `*.ts`/`*.tsx`/`*.cs`/`*.css`/`*.html`, excluding `node_modules` and `wwwroot` | as above | **0** |
| The AI corpus says nothing about sound | `-i "sound\|audio\|speech\|chime"` over `.ai/` | the same pattern over `Source/` → 9 hits | **0** |
| Nothing declares `role='log'` | `role='log'` | `role='alert'` → 32, `role='status'` → 12 | **0** |

⚠️ **One of these nearly went wrong in the way the rule file describes, on the first try.**
`grep "role=\"status\"" → 0` and I almost wrote it down. The codebase writes JSX attributes in
**single** quotes — `aria-live='polite'` on `PinKeypad.tsx:122` is what gave it away — and the same
grep with single quotes returns **12**. A double-quoted pattern would have returned 0 for a tree with
forty-four live regions in it, and the conclusion ("the app announces nothing") would have been
confidently, specifically wrong. It is the `roles: []` shape exactly, one day later, in a different
language. **Prove the quoting style before believing a JSX grep.**

What I did **not** do is settle anything by mutation, because I could not run a gate. Everything
below that says *is* rests on reading; everything that says *would* is reasoning and is marked.

---

## 2. What is actually there today

### 2.1 No audio, and the one hit that looks like one

There is exactly one occurrence of the string `audio` in `Source/`, and it is a CSS selector:

- `Source/Varde/Components/focusTrap.ts:37` — `'audio[controls]'`, one line of the focusable-element
  selector list a focus trap walks.

It is a nice accident. The accessibility spine already accounts for an `<audio>` element the app has
never rendered, which means the day one appears the focus trap will not need touching. It is also the
only thing in the tree that has ever thought about audio at all.

### 2.2 The app is not silent to everyone, and nobody has audited the channel it already has

**45 live regions.** 32 `role='alert'`, 12 `role='status'`, and two `aria-live='polite'` — one of
them redundant on the `PinKeypad` element that already carries `role='status'`
(`PinKeypad.tsx:121`–`122`), one standalone on `PayoutQueueView.tsx:476`.

`role='alert'` is an **assertive** live region. On any device where VoiceOver or TalkBack is
running, an assertive region interrupts the current utterance to speak. That is, structurally, the
app initiating speech into a room — the exact category D15 refuses — and it exists at 32 sites that
were never examined as a sound decision, because they were made as markup decisions.

**Checked, and the news is good.** All 32 are gated on a refusal the reader's own action produced:
26 of them on `problems.length > 0` or `error &&` directly above the element
(`TaskBoardView.tsx:303`, `MemberPreferencesView.tsx:227`, `InboxView.tsx:314`, `Field.tsx:66`,
`ChoresView.tsx:468`, and twenty-one more), and the remaining six on `problems.slice(1).map(...)`
inside an already-gated block (`AddTaskSheet.tsx:234`, `StartListSheet.tsx:166`,
`SetPinSheet.tsx:201`, `ReassignTaskSheet.tsx:107`). Nothing announces on arrival, on a timer, or on
a server-pushed change.

I tested the one that looked most likely to be otherwise. **The unread-notification badge is a
`role='status'` live region in all three shells** — `HouseDoor.tsx:112`, `HouseShell.tsx:121`,
`AppShell.tsx:115` — which is D15's obligation ("the unread count has to appear on a surface a parent
already opens") wired to a speech channel. If the count streamed, the badge would announce a
notification's *arrival*, which is push in everything but the transport. It does not:
`UnreadNotifications.CountForMember` returns `Task<UnreadNotifications>`
(`Notifications/Inbox/Inbox.cs:209`), not `ISubject`, so it is a one-shot query that refreshes when
the reader navigates or acts. The badge speaks after her own tap. **This was a hypothesis that turned
out false, and it is recorded because the shape is right even where this instance is not.**

**And the app has made this exact call consciously, once, by name.** `NoAnswerNotice.tsx:46`–`48`:

> `role='status'` rather than `'alert'`: it interrupts nothing, matching the board's own failure
> line. A LAN that dropped is not an emergency and must not be announced as one on a wall tablet in
> a kitchen.

That is D15's reasoning applied to the speech channel, correctly, in one component. `BoardView.tsx:339`
makes the same choice for the child's board error. **Nowhere else was the choice examined**, and the
32 assertive sites are assertive because that is what a form error is conventionally marked as, not
because anyone weighed an interruption against a monotropic reader. The convention happens to be
right — a refusal *is* a response to your own action — but it is a convention, not a decision, and
§7.2 files the question.

### 2.3 The corpus records a sound setting three times, and it does not exist

This is the document-versus-code discrepancy the brief warned about, and it is the citable kind.

| Where | What it says |
|---|---|
| [`../design/UX.md:784`](../design/UX.md) | *"**Sound is opt-in and off by default.** A kitchen tablet that chimes every time anyone does anything gets muted permanently within a week, taking the useful sounds with it."* |
| `UX.md:859` | anti-pattern list: *"✗ Sound on by default"* |
| [`../design/NEURODIVERGENCE.md:554`](../design/NEURODIVERGENCE.md) | defaults table: `Sound` → **off** → *"Already correct."* |
| `NEURODIVERGENCE.md:806` | sensory-defaults table: current *"Off by default, opt-in"*, recommended **Keep** — *"Already correct, and for better reasons than stated: an unexpected sound is not an annoyance for this population, it is a startle."* |
| `NEURODIVERGENCE.md:1034` | not-configurable table: `Sound off` → *"Opt-in is already the rule."* |

**Half of that is true and half of it is vacuous.** "Off by default" is true in the strongest possible
sense: there is nothing to be on. "Opt-in" and "already the rule" name a *control*, and there is no
control — no field on `MemberPreferences`, no row on `MemberPreferencesView`, no key in
`Locales/*/household.ts`. Three tables in the two design documents describe a shipped setting by
listing it in the **Current** column of a table whose other rows are all real
(`prefers-reduced-motion`, the kiosk drift, the 45-second panel).

Why this matters beyond tidiness: **`NEURODIVERGENCE.md` §3.6 is the table an agent reads before
touching anything sensory**, and it tells that agent sound is a solved problem with a switch behind
it. The next person to add a chime will read "opt-in is already the rule", conclude the guard exists,
and ship the chime behind a switch they will then have to invent — which is how a default arrives
without anyone deciding it. Filed as §8.1.

### 2.4 Is anything already noisy that nobody chose?

Asked properly, and the answer is no, with one thing outside the app's control.

| Candidate | Verdict |
|---|---|
| `<audio>`, `<video>`, `autoplay` | none — see §1 |
| `window.alert` / `confirm` / `prompt` (which chime on some platforms) | none |
| A service worker or `Notification.requestPermission()` | none. `Source/Varde/public/manifest.webmanifest` exists with `display: standalone`, and nothing registers a worker — so D15's *"these must never exist"* list is intact as far as reading can establish |
| The PIN keypad | **cannot** make the OS keyboard click: it is four `<button>` elements (`PinKeypad.tsx:155`–`189`), not an `<input>`. That was done for tap-target reasons and has this as a side effect |
| Ordinary text fields (`HomeTextField` and friends) | **do** open the OS keyboard, which clicks if the tablet's own keyboard sound is on. That is an OS setting, not the app's, and it is worth knowing only because it is the one sound the kitchen tablet currently makes — and it makes it on the *parent's* authoring screens, not on the child's board |

Nothing to silence. The check was worth running; the answer is that the app's silence is complete
rather than approximate.

---

## 3. What sound could do — two uses that share almost nothing

### 3.1 Access: reading the board aloud

**Already filed, in full.** [`IDEA-CHORES-the-board-cannot-be-heard.md`](../backlog/IDEA-CHORES-the-board-cannot-be-heard.md)
proposes tap-to-hear on a chore card, names the Web Speech API, sets three hard constraints
(member-initiated only; this is not "sound"; it reads what is on the card and never praise), sizes
it at no backend slice, and names its own two failure modes. Read it rather than re-deriving it. The
work below is what I can add to it.

**The case is stronger than that record makes it, because the app has more unreadable text than it
counts.** A chore is not only a title. `Chores/Describe/Describe.cs:92` takes four fields, all free
Norwegian prose typed by a parent, all destined for a screen a seven-year-old reads:

```csharp
public record Describe(
    ChoreId ChoreId,
    FirstMove? FirstMove,
    IEnumerable<StepText>? Steps,
    DoneLooksLike? DoneLooksLike,
    WhyItMatters? WhyItMatters)
```

`FirstMove` is the one aimed squarely at the reader who cannot start — `ChoreCard.tsx:82`–`97` calls
it *"the one physical action that starts this chore"* and draws it on the card without a disclosure,
*"because a person stuck at the start of a job is not going to open a disclosure to find out where
to start."* It is also, today, one more line of Norwegian to decode. The routine surface
(`Routines/Today/RoutineTodayView.tsx`) has the same shape. **The accessibility case is the whole of
the describe-and-routine text, not the card title.**

#### Correction 1 to that record — the speaker button cannot go where it says

The record's implementation table puts *"an optional speaker control"* on `Components/ChoreCard.tsx`.
**The component says in as many words that it cannot hold one.** `ChoreCard.tsx:87`–`90`, about the
first move:

> …it is deliberately NOT interactive — the steps, what finished looks like and why the chore exists
> are a disclosure the board composes UNDER the card, because **the whole card is already the button
> and a nested one is invalid markup that swallows its own taps.**

`ChoreCard.tsx:373` confirms it: the card *is* a `<button>`. A speaker control inside it is a nested
button. The correct home is the row `BoardView.tsx` already composes beside the card — `CardWithAnswers`
(`BoardView.tsx:598`), which today carries the decline on one side and the steps disclosure on the
other, ordered by *"what a mis-tap costs"* (`BoardView.tsx:590`–`597`). A speaker is the cheapest
mis-tap of the three and that argument places it without needing a new one.

#### Correction 2 — the utterance already exists, and composing a second one is the trap

The record says the sentence should be composed in `Chores/Board/boardState.ts`, and sketches it as
«Vaske bilen. Oppdrag. Femten kroner.»

**The card already composes that sentence, and it is a better one.** `ChoreCard.tsx:377`–`392` builds
the button's `aria-label` from two locale keys plus the first-move cue:

- `en/chores.ts:123` — `'{title}. Not done yet. {experience} experience, {reward} kroner.'`
- `en/chores.ts:129` — `'{title}. Not done yet. {experience} experience.'` (the Plikt branch)
- `no/chores.ts:88`, `:90` — «{title}. Ikke gjort ennå. {experience} erfaring, {reward} kroner.»
- `en/chores.ts:143` / `no/chores.ts:99` — `'First: {move}'` / «Først: {move}», appended

That is, character for character, the sentence `NEURODIVERGENCE.md` §3.1 specified for the card's
accessible name: «Senga. Ikke gjort ennå. 18 erfaring, 6 kroner.» It is declarative, it has no
second person, and the Plikt branch omits money entirely rather than saying "0 kr" — with the reason
written at the call site: *"the spoken name is the only channel a blind child has, so it must not
describe a reward the screen deliberately withholds."* The decline has its own
(`notTodayAction: '{title}. Not today.'`, `en/chores.ts:249`), which closes the D10 gap that record
correctly worried about.

So the utterance is not work to be done — **it is work already done, delivered today to exactly one
audience.** Composing a second sentence in `boardState.ts` would create two spoken descriptions of
one card that must agree forever, which is the shape [`react.md`](../../.ai/rules/react.md) lists as
an anti-pattern ("two rules that must agree forever, and only one of them is localized" — here both
would be localized and they would still drift). The right move is to lift the existing composition
out of the component into the state module **once**, and have both the `aria-label` and the
utterance read it. That is a smaller change than the record sizes and a better one, and it is what
makes the spec folder the record proposes (`for_boardState/when_reading_a_card_aloud/`) actually
worth having.

### 3.2 Celebration: the completion moment

`CelebrationLevel` runs `Full` → `Quiet` → `Still` (`Preferences.cs:21`–`34`), default `Quiet`
(`Preferences.cs:451`). A sound tier would sit, apparently, beside it.

**What would a completion sound add?** Not information. The tick draws, the disc turns green, the
bar fills, the card sinks under the divider, and `Still` exists precisely to guarantee that *"a
member who cannot tolerate motion must not thereby lose the confirmation that the tap worked"*
(`Preferences.cs:11`–`13`). The confirmation is already unconditional. A chime is not a second
confirmation; it is the same confirmation in a medium that leaves the screen.

**What it would add is reach.** That is the whole of the difference, and it is also the whole of the
problem. Every other output this app has stops at the edge of the display. §4 is about that sentence.

---

## 4. What it must never do, argued against D15's reasoning rather than its letter

[D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) refuses Web Push. It says so
specifically, and [`../NEXT-WAVE.md`](../NEXT-WAVE.md) §4 already flags that as the refusal *"most
likely to be routed around"*, because none of its machinery applies to ntfy, a Telegram bot, or —
this report's case — a speaker on the app's own screen.

So the letter does not reach a chime. **The reasoning has to be tested on its own.**

### 4.1 The reasoning, restated as a test

D15's load-bearing sentence, quoted from `NEURODIVERGENCE.md` §6.6:

> to a monotropic person an interruption is not a nudge, it is the destruction of a state that costs
> as much to rebuild as it cost to enter

And the distinction the whole ruling rests on:

> A nudge found on a screen you opened is a fundamentally different object from one that arrives.

The operative word is **initiation**, not transport. So the test is: *who initiated the output, and
for whom.* Applied honestly, it splits three ways.

| Output | Initiated by | Reaches | Verdict |
|---|---|---|---|
| Tap-to-hear on a card | the reader, deliberately | the reader, and incidentally the room | **The reasoning does not reach it.** She asked. It is a control, not an ambience — which is the distinction the backlog record already draws |
| A chime on *her own* completion | her, one tap earlier | **everyone within earshot** | **The reasoning reaches it, through the second column.** She initiated; they did not |
| Any sound the app makes on a timer, on load, or on an arrival | the app | everyone | **Refused twice over** — by D15's reasoning and by `NEURODIVERGENCE.md` §3.6's *"Autoplay: never"* |

Row two is the finding. The completion sound is not an interruption **to the person who tapped it**,
and that is the reading that makes it look safe. It is an uninvited arrival for every other person in
the house, and there is no version of it that is not.

### 4.2 Sound is the first output this app has that no audience rule can govern

This is the part I did not expect and it is the strongest single argument here.

The app already has a rigorous, model-layer answer to *who is told what about whom*.
`Notifications/NotificationKind.cs:97`–`101`:

```csharp
NotificationKind.ChoreCompleted => NotificationAudience.Parents,
NotificationKind.RewardClaimed  => NotificationAudience.Parents,
NotificationKind.RewardSettled  => NotificationAudience.Subject,
NotificationKind.MemberJoined   => NotificationAudience.Household,
```

and `Reaches` at `:118`–`129` enforces *"nobody is ever told about their own action"*.
[`2026-08-11-what-a-second-child-does-to-every-screen.md`](2026-08-11-what-a-second-child-does-to-every-screen.md)
put it exactly: *"One child is structurally unable to hear about another's chores… This is the
surface where a sibling comparison would be easiest to leak and it is closed at the model layer,
which is the right layer."*

**A speaker in a kitchen has no audience.** A chime for Emily's completed chore is heard by Oskar in
the next room, and there is no `Reaches` that can stop it, no preference that can filter it, and no
layer at which the rule could be written. `ChoreCompleted` is `Parents`-only in the model and
household-wide in the air.

That is not a leak the app could close later with more care. It is a channel whose delivery semantics
are set by physics, and they are the opposite of the ones the model spent real design effort
establishing. **The deliberate absences never had to consider this**, because every previous output
was addressable.

And it is worse than a neutral broadcast, because of what a sibling can infer from a count. Four
chimes from the kitchen this afternoon and none of them mine is a comparison — assembled by a
seven-year-old, in her head, from an output nobody rendered. `NEURODIVERGENCE.md` §4.5 already argues
this about *"2 left"* on the ambient board: *"The absence of a leaderboard component does not prevent
it from being a leaderboard."* A chime is that argument with the display removed.

### 4.3 The practical argument is the same argument

D15's second reason is that a household app that pings gets muted within a week and takes everything
useful with it. `UX.md:784` reaches the identical conclusion about sound without knowing it was
making D15's argument: *"A kitchen tablet that chimes every time anyone does anything gets muted
permanently within a week, taking the useful sounds with it."*

The two documents converged on the same sentence four days apart. On a wall tablet the mute is a
hardware button, it is permanent, it is undiscoverable, and — the part that matters — **it silences
the read-aloud feature too.** The accessibility use is downstream of the celebration use's mistakes,
in the one direction nobody would design for.

### 4.4 The four rules, if anything is ever built

| Rule | Why |
|---|---|
| **Nothing is ever spoken or sounded without a tap that asked for it in the same gesture.** Not on load, not on navigation, not on completion, not on a timer, not on a query answering | §4.1. The backlog record already states this and it is the constraint everything else hangs from |
| **No app-issued praise, in any medium.** The utterance is the card, and nothing else | [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md), and `en/chores.ts:114`–`122`, where the accessible name already refuses the imperative |
| **Nothing announces a fact about member A within earshot of member B.** Which today means: no sound on a completion, a claim, a settlement, or a level-up | §4.2. It is the audience rule, restated for a channel that cannot enforce it |
| **The control is visible by default and silent by default** | The backlog record's own reading of [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md), and it is right: a speaker button is neither a record nor a demand, it is a control that does nothing until pressed |

---

## 5. The model

### 5.1 `Celebration` is a motion axis all the way down

The brief asked whether a sound tier is the same axis as `Celebration`. **It is not, and this is
settled by the implementation rather than by the names.**

`tokens.css:851`–`948` is the whole of what `CelebrationLevel` does. Four marker classes —
`.home-celebrate-pop`, `.home-celebrate-draw`, `.home-celebrate-float`, `.home-celebrate-fill` — and
the three tiers set exactly four CSS properties between them:

| Tier | What changes |
|---|---|
| `Quiet` | `.home-celebrate-float { display: none }`; `.home-celebrate-pop { animation: var(--animate-home-pop-quiet) }` |
| `Still` | the above, plus `animation: none` on pop and draw, `stroke-dashoffset: 0` on the tick, `transition: none` on the bar |

`display`, `animation`, `stroke-dashoffset`, `transition`. There is no non-motion dimension anywhere
in it, and the file's own comment at `:865` says why: the attributes carry *"how it is painted"*, and
**`TimeDisplay` is deliberately excluded because *"CSS cannot answer it, and it is read from React
instead."***

So a sound tier folded into `CelebrationLevel` would be the second dimension in the enum that the
enum's own delivery mechanism cannot express — and it would inherit three tier names that mean
nothing about sound. Concretely, the combinations a member cannot reach:

| Wants | Under a fused enum |
|---|---|
| a chime and no motion | `Still` means "no animation"; there is no name for "silent motion" versus "sounding stillness" |
| motion and no chime | `Full` would have to mean loud, so the member who likes the float loses the choice |
| the quiet tier, with sound, on a Tuesday | not expressible at all |

**And the deeper reason is not expressiveness.** `Celebration` is a per-member setting about a
per-member surface: her card, her bar, her screen. A sound is not a property of a surface. Putting
them on one axis asserts that they have the same audience, and §4.2 is the whole of why they do not.

### 5.2 Two dimensions, not one — and they belong in different places

The accessibility use and the celebration use share nothing: not the trigger, not the audience, not
the failure mode, not the default, and not the reason.

| | Read-aloud | Celebration sound |
|---|---|---|
| Trigger | the reader taps a speaker | the app, after a completion |
| Audience | the reader; the room incidentally | **the room, by design** |
| If it fails | a control that appears to do nothing — worst outcome for a child's trust (the backlog record's own first failure mode) | nothing; the tick already confirmed |
| Default | control **visible**, output **silent** | off, and §6 says never on |
| Governed by | availability of a voice for the language | nothing that exists |
| Belongs to | `Chores` / `Board`, per the filed record | nowhere — see §6 |

A single `Sound` switch on `MemberPreferences` would mean a member who turns sound **off** to stop
the chimes has also turned off the one control that makes the board readable to her. That is the
`ShowLevels` mistake in reverse — a switch whose obvious meaning takes away something nobody meant to
decline — and `Preferences.cs:186`–`192` already refuses exactly this shape for exactly this reason:

> **Every field here is named for what it does, never for who is assumed to need it.** There is
> deliberately no "autism mode" and no profile flag: one switch that changes everything … **bundles
> unrelated preferences** so somebody who wanted low motion also gets hidden levels…

**A `Sound` switch is that bundle.** It is the one-switch-changes-everything shape, arriving under a
name that sounds like a single thing because the *output medium* is a single thing. The medium is not
the dimension.

### 5.3 The shared speaker — why this is harder than the shared palette

`MemberPresentationProvider` reaches a pixel through `<html>` attributes and a per-member
`localStorage` cache (`MemberPresentationContext.tsx:25`–`49`). It is mounted inside `SignedIn`
(`.frontend/App.tsx:90`–`95`), which *"cannot mount without"* a member id. Three consequences, and
each one lands differently on sound.

**(a) On the picker and the ambient board there is no member, so there is no preference.** The
resting kiosk — faces, clock, date — renders outside the provider. For a palette that is invisible
and correct: there are no per-member colours to get wrong. For sound it means any sound the ambient
surface could make is governed by nobody, which is a strong argument that the ambient surface must be
structurally incapable of sound rather than merely defaulted off.

**(b) The palette repaints on sign-in; the speaker does not un-ring.** This is the asymmetry the
brief named and it is sharper than it looks. A member's palette is *continuously* correct: whoever is
signed in, the screen is painted for them, and a wrong paint lasts until the next frame. A sound is
an event with no duration and no owner — it is emitted at the instant of the tap and then it belongs
to the room. **There is no "the sound is now correct for the person standing there", because the
sound is already over and the person standing there is four people.**

**(c) The helping board makes the mismatch concrete, today.** `Chores/Board/HelpingBoardView.tsx`
exists so a parent can complete or decline on a child's behalf — `CompleteValidator` admits *"a
parent legitimately completes on behalf of a young child who is not holding the tablet"*, and the
experience and kroner land on **her** stream. The signed-in member is the parent, so
`MemberPresentationProvider` is holding the *parent's* preferences at the moment the *child's* chore
completes. For pixels that is right and unremarkable: it is the parent's screen, and the parent's
motion setting should govern it. For sound the question has no good answer:

| Whose preference governs the chime? | Consequence |
|---|---|
| the parent's (the signed-in member — what the provider actually holds) | a child who set sound off hears a celebration for her own chore because her father's phone is set to on |
| the child's (whose chore it is) | requires reading a second member's preferences on a surface that has never needed to, and still emits into a room containing a third person |
| nobody's | which is the honest answer, and it is §6 |

**Per-member is the wrong unit for an output that is not addressed.** If sound ever exists, the
setting that governs it is a property of the **device** — like theme, surface and language, which
`MemberPresentationContext.tsx:9`–`11` already identifies as device-scoped *"which is right for one
piece of kitchen furniture"* — or it is a property of the **household**, keyed on the well-known
`"household"` stream the way `HouseholdQuietHours` is ([`slice.md`](../../.ai/rules/slice.md)). It is
not a property of a member, and putting it on `MemberPreferences` would be a category error with a
plausible shape.

### 5.4 What adding a dimension actually costs, and one trap in it

If a dimension were ever added to `MemberPreferences`, for any reason:

| Touch | What |
|---|---|
| `Preferences/Set/Set.cs:35` | the `[Command]` record |
| `Preferences/Set/Set.cs:155` | `MemberPresentationSet` — **an event-shape change** |
| `Preferences/Preferences.cs:227` | the `[ReadModel]` |
| `Preferences/Preferences.cs:445` | `Presentation.Default`, with the reasoning in its `<remarks>` |
| every spec that constructs one | `Set/when_setting_preferences/`, and the `for_*State` trees beside it |
| a control **and** a consumer, in the same change | the rule [`DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`](../backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md) states: *"each dimension must be wired to its consumer in the same change — control and honouring together, or neither"* |

⚠️ **And the trap: a new enum on a stored event reads back as `None`, which is a value the model
declares invalid.** Every enum here documents `None = 0` as *"Unset — never a valid choice for a
member who has expressed one"*. An event appended before the field existed has no such property, so
it deserializes to `0`. `MemberPreferences.ForMember` returns `stored ?? Presentation.Default(...)`
(`Preferences.cs:296`) — `stored` is not null, so the **defaults never apply** and the member reads
back an invalid value the validator would have refused. `Set` replaces the whole record, so the first
save fixes it; until then the browser holds a value nothing in the tree expects.

This is cheap today — [`slice.md`](../../.ai/rules/slice.md) records that there is no production data
yet and [`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](../backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md)
carries the measurement — and it is a migration afterwards. ⚠️ **Not verified**: I did not run
anything, and the exact behaviour of a Cratis projection over an event missing a property is stated
here from `slice.md`'s rules and the `?? Default` line, not from an observation. If a dimension is
ever added, this is the thing to settle by mutation first.

---

## 6. The recommendation, including the case for silence

### 6.1 The verdict

| | Verdict |
|---|---|
| **Tap-to-hear on the board and the routine steps** | **Build it**, as [`IDEA-CHORES-the-board-cannot-be-heard.md`](../backlog/IDEA-CHORES-the-board-cannot-be-heard.md) already specifies, with §3.1's two corrections. Timing matters: the record's own last line is right that it is *"best spent now or not at all"* |
| **A completion, level-up, claim or settlement sound** | **Refuse it, on the record.** Not deferred |
| **A `Sound` dimension on `MemberPreferences`** | **Do not add one.** §5.2, §5.3 |
| **A sound tier inside `CelebrationLevel`** | **Do not.** §5.1 |
| **Anything the ambient board could sound** | **Structurally impossible, not defaulted off.** §5.3(a) |

### 6.2 The case for staying silent, made as strongly as I can

The deliberate absences are the load-bearing half of this domain, and *"the app does nothing"* has
been the right answer twice already today. Here is the version of that argument I could not
dismantle:

**One.** The completion is already confirmed, unconditionally, at every tier including `Still`. A
sound adds no information to a screen that has already said the thing. What it adds is *emphasis* —
and emphasis on a completion is the beginning of the reward being a price rather than a record, which
is `NEURODIVERGENCE.md` §2.4's whole distinction. A chime is not neutral: it is the app saying *this
mattered*, fifteen times a day, in a house where the person the app is for finds machine-issued
evaluation expensive.

**Two.** Every sound in a kitchen is either inaudible or an interruption. A dishwasher, a radio and
three people talking set a floor; a sound that clears it is loud enough to reach the person who did
not tap it. There is no volume at which the chime is audible to Emily and not to Oskar, because they
are in the same house. **The design space is empty, not under-explored.**

**Three.** The mute is the real risk, and it is one-way. The tablet's hardware button silences the
app permanently and undiscoverably, and it silences the read-aloud feature with it. Shipping the
decorative sound first is the reliable way to lose the accessible one.

**Four.** The audience rule cannot follow. §4.2. Everything else the app outputs can be filtered by
`Reaches`; a speaker cannot, and the model's most careful piece of sibling protection would have an
unaddressed channel running past it.

**Five.** The corpus already decided this, twice, on reasoning arrived at independently, and both
times the reasoning was better than the conclusion it was attached to. `UX.md:784` and
`NEURODIVERGENCE.md:806` both refuse the chime, from the muting argument and the startle argument
respectively. This report adds a third — the audience argument — which neither had. **Three
independent arguments converging is what a decision looks like**, and the only thing missing is
somebody writing it down as one.

**The case against silence**, stated fairly so it is not smuggled past: for a child who cannot read,
a sound is the only feedback channel that does not require looking at the right part of the screen at
the right moment. That is real. It is also entirely satisfied by the read-aloud control, on demand,
without any of the four costs above — which is why the split verdict is a split and not a compromise.

### 6.3 So: is the answer that silence is correct?

**Yes for the app's own voice, and no for the reader's.** The app should never make a sound.
The board should be able to say what is on it, when a person asks, in her language, once.

Those are the same sentence read from two ends, and the reason the corpus has recorded "sound: off,
already correct" three times without anyone noticing the missing control is that the *interesting*
half was never about sound at all. It was about literacy, and it has been sitting in the backlog
under a different name.

---

## 7. Requests for a decision — not proposals

Each of these needs the owner. None is designed here.

### 7.1 May the app emit any sound that is not the reader's own request?

§4 and §6.2 argue no, and the argument is strong enough that a ruling would close it rather than
open it. **What is being asked for is a decision record**, in the shape of D15 and for the same
reason: `UX.md` and `NEURODIVERGENCE.md` both currently record it as an existing default rather than
as a refusal, and *"already correct"* is precisely the status that gets routed around, because
nobody has to overturn it — they only have to build the switch it says already exists.

If the answer is no, the D15-shaped scope list writes itself: no `<audio>`, no `AudioContext`, no
`new Audio`, no sound file in `public/`, no sound field on any command, event or read model, and no
`Sound` dimension on `MemberPreferences`. Tap-to-hear is carved out by name, because a decision that
does not name it will be read as forbidding it.

### 7.2 Are the 32 assertive live regions an app-initiated interruption?

`role='alert'` interrupts a screen reader mid-sentence. All 32 fire on a refusal the reader's own
action produced (§2.2), so on the initiation test they pass — but `NoAnswerNotice.tsx:46` shows the
project taking the *opposite* view of a comparable case, in writing, and choosing `status` on the
grounds that *"a LAN that dropped is not an emergency and must not be announced as one on a wall
tablet in a kitchen."*

The question for the owner: **is a validation refusal an emergency?** A consistent answer either
downgrades some of the 32 to `role='status'` or states why a refusal earns the interruption that a
dropped LAN does not. Today the app has one considered answer and thirty-two conventional ones, and
they do not obviously agree.

### 7.3 On a shared tablet, what is the unit of a preference whose output is a room?

§5.3. Every existing per-member preference governs pixels, and pixels are addressed to whoever is
signed in. If any non-visual output is ever added — sound, and one day haptics — its setting belongs
to the device or to the household, not to the member, and that is a modelling decision with no
precedent in this tree. Worth taking **before** anything needs it, because the natural place to add
it is `MemberPreferences`, and the natural place is wrong.

---

## 8. Follow-ups, shaped like backlog records

### 8.1 `DEFECT-DOCS-the-corpus-records-a-sound-setting-that-does-not-exist`

🟠 Three tables in two design documents list `Sound` in a **Current** column and call it *"already
correct"* / *"opt-in is already the rule"* — `UX.md:784`, `NEURODIVERGENCE.md:554`, `:806`, `:1034`.
There is no such field, control or consumer (§1's controls). The half that is true — off by default —
is true only because nothing exists to be on.

**Module / Feature / Slice:** none — this is corpus, not code. The files are
[`../design/UX.md`](../design/UX.md) §6.1 and [`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md)
§2.5, §3.6, §3.12.

**Done when** each of the four rows says what is true: *"no sound of any kind exists; the default is
structural rather than a setting"*, plus a pointer to whichever decision §7.1 produces.

**What it deliberately does not model:** it adds no setting and recommends none. Correcting the
record must not become a licence to build the switch the record describes.

**Verify by:** grep for the four line numbers and read them; the correction is textual. ⚠️ Do not
"fix" it by adding the field.

### 8.2 Two corrections to `IDEA-CHORES-the-board-cannot-be-heard`

🟡 The record stands and should be built. Two things in it will not work as written (§3.1):

1. **The speaker cannot live inside `ChoreCard`** — the whole card is a `<button>`
   (`ChoreCard.tsx:373`) and the component records at `:87`–`90` that a nested one *"swallows its own
   taps"*. It belongs in `CardWithAnswers` (`BoardView.tsx:598`), beside the decline and the
   disclosure, placed by that block's own mis-tap-cost argument.
2. **The utterance already exists** as the card's `aria-label` (`ChoreCard.tsx:377`–`392`, from
   `en/chores.ts:123`/`:129`/`:143` and their `no/` twins) and is *better* than the sketch — it is the
   declarative sentence `NEURODIVERGENCE.md` §3.1 specified, with the Plikt money-omission rule
   already in it. Lift that composition out once and feed both the label and the utterance from it,
   rather than composing a second sentence.

   ⚠️ **This said `boardState.ts`, and that is the wrong direction — corrected 2026-08-11 by the agent
   that built it.** `Components/ChoreCard.tsx` cannot import a slice's state module, and
   [`../../.ai/rules/react.md`](../../.ai/rules/react.md) forbids a state module taking a value from
   the barrel; the only place *both* consumers can reach is `Components/`. It shipped as
   `Source/Varde/Components/choreUtterance.ts`. ⚠️ **The paragraph below already said so** — it names
   `Components/speech.ts` as the new file in the same breath — so this section contradicted itself
   across twelve lines, and the wrong half was the one written as an instruction. That makes this a
   **third** correction to the record, on top of the two it already carries. An instruction is read
   and acted on; a file list is skimmed, so when they disagree the instruction wins by default and
   the disagreement has to be found by building the thing.

**Module / Feature / Slice:** `Chores` / `Board` — `Source/Varde/Chores/Board/`, plus
`Source/Varde/Components/ChoreCard.tsx` and a new `Source/Varde/Components/speech.ts`. **No backend
slice**, which the record already establishes.

**Done when:** the record carries both corrections, and its *"Which module and which slices"* table
names `CardWithAnswers` rather than `ChoreCard` as the control's home.

**What it deliberately does not model:** no preference field (§5.2 — a `Sound` switch would take the
control away from the member who most needs it); nothing spoken without a tap; nothing spoken on the
routine surface until the board's version has been used on the real tablet.

**Verify by:** the record's own mutation — hardcode the Norwegian utterance in the component and
confirm a spec goes red. ⚠️ And a second one this report adds: change the `aria-label` template in
`en/chores.ts` and confirm the *spoken* sentence changes too. If it does not, there are two sentences
and the drift has already started.

### 8.3 `IDEA-PLATFORM-the-only-uninvited-voice-is-role-alert`

🟡 The app's one existing speech channel is 45 live regions (§2.2), and the assertive/polite split was
decided deliberately in exactly one component — `NoAnswerNotice.tsx:46`–`48` — and conventionally in
the other 44. All 32 assertive sites currently fire on the reader's own refused command, so nothing is
broken; what is missing is that anyone ever asked.

**Module / Feature / Slice:** cross-cutting — `Source/Varde/Components/` (`Field.tsx:67` is the one
that reaches every form) and the 20 views listed by `grep -rn "role='alert'" Source/ --include='*.tsx'`.

**Done when:** a stated rule exists for when a live region may be assertive, applied consistently, and
`NoAnswerNotice`'s reasoning is quoted as its source rather than living in one file.

**What it deliberately does not model:** it adds no new announcements. The output of this is a rule
and possibly some downgrades — never a new region.

**Verify by:** ⚠️ **not by grep alone**, and note the trap from §1: `role="alert"` in double quotes
matches nothing in this tree. Any audit of this must use the codebase's single-quote style, and must
prove it against `role='alert'` → 32 before believing any zero.

### 8.4 The decision record §7.1 asks for

If the owner rules, the file is `Planning/Decisions/DECIDED-D<n>-the-app-never-makes-a-sound.md`,
shaped like [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md): the refusal, the
never-built list, the reasoning (mute, startle, audience), and the carve-out for tap-to-hear named
explicitly. Filing it is cheap now and expensive after somebody has shipped a chime behind the switch
the corpus says already exists.

---

## 9. What I did not check

- **Nothing was run.** No build, no test, no lint, no browser, no container, no stack. Every claim is
  reading, grepping, or reasoning, and the reasoning is labelled.
- **No mutation.** I could not plant a defect and watch a gate go red, so nothing here is "enforced"
  in this project's sense. Where I say a rule holds — the audience routing, the celebration tiers —
  I mean *the code reads that way*, not *I proved it*.
- **The `None`-on-a-stored-event trap in §5.4 is reasoned, not observed.** It follows from the
  `?? Default` at `Preferences.cs:296` and `slice.md`'s rules about projections and absent
  properties. Settle it by mutation before acting on it.
- **I read 6 of the 32 `role='alert'` sites in full** and established the other 26 from their gating
  condition two to four lines above (`problems.length > 0`, `error &&`, `problems.slice(1).map`). I
  did not read every surrounding component, so "all 32 follow the reader's own action" is a claim
  about the gate, not about the whole render path.
- **Screen-reader behaviour is not verified on any device.** Whether VoiceOver on the household's
  actual tablet announces the badge, the card's `aria-label`, or the assertive regions at all is
  unknown here. `NEVER-RUN-LIVE.md` applies with full force to anything in §2.2.
- **Norwegian voice availability is entirely unknown**, and the filed record is right that this is the
  single load-bearing unknown for the read-aloud feature. Nothing in `vitest` can answer it —
  `speechSynthesis` is not in jsdom — so it is gate-unverifiable by construction.
- **I did not survey the `Routines` surface** beyond establishing that it has steps and three live
  regions. If read-aloud is built for the board, the routine steps are the obvious second surface and
  somebody should walk it properly.
- **The kitchen's actual acoustics are a claim about a room I have never been in.** §6.2's second
  point — that no volume separates Emily from Oskar — is an argument, and the household is the only
  thing that can confirm it.
- **I did not check the built bundle or `node_modules`** for a transitive dependency that touches an
  audio API. The repo-wide grep in §1 excludes both deliberately: `wwwroot` is build output, and a
  library that *could* make a sound is not the same as one the app calls.
