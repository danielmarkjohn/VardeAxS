<!--
  ┌──────────────────────────────────────────────────────────────────────────┐
  │  DRAFT — the name is not final.                                          │
  │                                                                          │
  │  This draft uses **Varde** (see Planning/design/NAMING.md for the         │
  │  recommendation, the shortlist and the collision checks). If you pick a   │
  │  different name, these are the only tokens to swap:                       │
  │                                                                          │
  │      Varde        → the product name        (~40 occurrences)            │
  │      varde        → repo / host / package   (~12 occurrences)            │
  │      OWNER/REPO   → your GitHub path        (badges + links)             │
  │      the cairn metaphor — the "only ever grows" line in § Design         │
  │      principles leans on it. Tuntre swaps it for a tree; Tun for a       │
  │      farmyard. Everything else is name-independent.                       │
  │                                                                          │
  │  Rename README.draft.md → README.md once decided.                        │
  └──────────────────────────────────────────────────────────────────────────┘
-->

<div align="center">

<pre>
         ▗▄▖
        ▗███▖
       ▗█████▖
      ▗███████▖
     ▗█████████▖
    ▝▀▀▀▀▀▀▀▀▀▀▀▘
</pre>

# Varde

### A self-hosted operating system for family life.<br/>Nothing on it can ever go down.

Chores, responsibilities and pocket money for the **whole household** —
on a server in your own home, on your own LAN, owned by nobody else.

<br/>

<!-- The build workflow was removed during the Source/ restructure and needs restoring
     before this badge renders a status. Swap OWNER/REPO throughout. -->
[![Build](https://img.shields.io/github/actions/workflow/status/OWNER/REPO/build.yml?branch=main&label=build&style=flat-square)](https://github.com/OWNER/REPO/actions)
[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?style=flat-square&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com)
[![C# 14](https://img.shields.io/badge/C%23-14-239120?style=flat-square&logo=csharp&logoColor=white)](https://learn.microsoft.com/dotnet/csharp/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Event sourced](https://img.shields.io/badge/event%20sourced-Cratis%20Chronicle-1F6FEB?style=flat-square)](https://github.com/cratis/chronicle)
[![Self-hosted](https://img.shields.io/badge/self--hosted-LAN%20only-0A9396?style=flat-square)](#-getting-started)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-2EA043?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-FF6B9D?style=flat-square)](#-contributing)

<br/>

**[Why it exists](#-why-this-exists) · [What it does](#-what-it-does) ·
[What it refuses to do](#-the-negative-space) · [Accessibility](#-accessibility-and-neurodivergence) ·
[Architecture](#-architecture) · [Built with AI](#-built-with-ai) · [Getting started](#-getting-started)**

</div>

---

> **varde** *(no.)* — a cairn. A stack of stones raised on a mountain to mark the
> route. Every walker who passes adds one.
>
> **Nobody takes a stone off a cairn.** That is the entire design brief.

---

## 🔥 Why this exists

My daughter is seven. I want her to take on real responsibility in this house —
not because a chart on the fridge told her to, and not because I asked four
times.

Every family-chore app I looked at got at least one thing badly wrong. Most of
them are built for children and forget that *parents do chores too*. Several
deduct points when you fail, which turns a good week into a debt. A few grade
how well you did it. Almost all of them will happily move money to a child's
account, which means handing a household's finances to a company I have never
met so that a coin never changes hands in my kitchen — and the coin changing
hands in my kitchen is the entire point.

So I built the thing I actually wanted:

- A board **the whole household** opens in the morning, parents included, because
  a family board with only the children on it is not a family board — it is a
  monitoring tool.
- **Gamified carefully.** Experience points and levels, yes. But levelling up
  *reveals better work*, it never quietly cuts your rate for the work you already
  do. Getting better at your job should not come with a pay cut.
- **Two kinds of chore**, because the distinction is the one families actually
  argue about — and because "hva får jeg for det?" is a habit you can teach
  a child by accident.
- **The app never moves money.** It records a debt and puts it in front of a
  parent. The coins are handed over in person, with a conversation. That is not
  a missing feature; it is the feature.
- **Nothing can decrease.** No punishments. No deductions. No quality scores.
  No leaderboards. Not because they were hard to build — because the evidence
  says they cost you the thing you were trying to buy.

It runs on a box in my house. It never phones home. It does not have an account
system, a subscription, a cloud, or an opinion about my family that it shares
with anyone.

---

## 🖼️ What it looks like

<!-- ───────────────────────────────────────────────────────────────────────────
     SCREENSHOTS GO HERE. Drop them in docs/screenshots/ and reference them
     below. In priority order — these are the four shots that sell the product:

       1. kiosk-ambient.png   The wall tablet at rest: everyone's avatar, level
                              and XP bar, "Tap your face to start". Shoot it
                              actually mounted in the kitchen if you can — the
                              context is half the story.
       2. child-board.png     Emily's board mid-session, one card struck through
                              and sunk under "Done today". Catch the "+18 xp"
                              float if the timing cooperates.
       3. payout-queue.png    The parent's queue, grouped per member, one
                              "Handed over" button each. Ideally with a hand and
                              an actual coin in frame.
       4. define-chore.png    The six-field chore form with the live preview line
                              ("Emily gets 30 xp at level 6") visible.

     Use a 3:2 crop, dark theme for the kiosk shot and light for the phone shots,
     and put them in a two-column <table> so the page does not become a scroll.
     Until they exist, the box-drawing mock below carries this section.
     ─────────────────────────────────────────────────────────────────────────── -->

<div align="center"><i>Screenshots pending — the frontend surfaces are being built. Here is the design, rendered in the only medium that never goes stale:</i></div>

<br/>

**The kitchen wall tablet, at rest.** Nobody signed in. This is the app's
resting state, and it has to be worth looking at without being touched.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                                                                         │
│   Thursday 6 August                                            18:42    │
│                                                                         │
│   ┌──────┐          ┌──────┐          ┌──────┐          ┌──────┐        │
│   │  🦊  │          │  🐻  │          │  🦉  │          │  🐧  │        │
│   └──────┘          └──────┘          └──────┘          └──────┘        │
│   Emily             Oskar             Mum               Dad             │
│   ══════▓░░  L6     ═══▓░░░░  L3      ════▓░░  L11      ═══▓░░░  L9     │
│   2 left            all done ✓        1 left            all done ✓      │
│                                                                         │
│                        Tap your face to start                           │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

It shows **progress, never a to-do list.** A shared always-on display that
itemises what a specific child has failed to do is a public shaming device, and
siblings will use it as one. `all done ✓` is celebrated; `2 left` is neutral,
never red, never a warning.

<br/>

**Emily's board, after she taps her face and types four digits.** It never
scrolls.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ┌────┐                                              🔥 6 days   ┌────┐ │
│  │ 🦊 │  Hei, Emily!            Thursday             12 kr       │ 6  │ │
│  └────┘  ═══════════════════════════════════════════════▓░░░░░   └────┘ │
│  128px   XP bar, gold, 40 px tall            180 xp to level 7   level  │
│                                                                         │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Make your bed                              PLIKT        │  │
│  │  │ ○  │   ▮▮░░░  Easy                                             │  │
│  │  ╰────╯   ✦ 18 xp                                                 │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Empty the dishwasher                       OPPDRAG      │  │
│  │  │ ○  │   ▮▮▮▮░  Hard                                             │  │
│  │  ╰────╯   ✦ 30 xp        ◉ 12 kr                                  │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Feed the cat                            done at 07:14   │  │
│  │  │ ✓  │   ▮░░░░  Easy peasy         (struck through, green tint)  │  │
│  │  ╰────╯   ✦ 12 xp                                                 │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Wash the car                          🔒 4 more levels  │  │
│  │  │ 🔒 │   ▮▮▮▮▮  Boss level        ✦ 60 xp      ◉ 15 kr           │  │
│  │  ╰────╯                                    (dimmed — a teaser)    │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│                                                                         │
│           Done for now                              [ I'm done ]        │
└─────────────────────────────────────────────────────────────────────────┘
```

The loop she actually repeats is **three taps**: her face, her PIN, a chore.
Everything else on her surfaces is read-only reward. Done cards **sink, they do
not disappear** — seeing what she has already done is most of the reward, and a
vanishing card reads as *that did not count*.

The locked card at the bottom is the point of the whole progression system. She
can see it. She knows what it pays. She knows it is four levels away.

---

## ✨ What it does

Organised by who it serves, because that is how the product was designed.

> ⚠️ **Read this as the specification, not a changelog.** The domain, the rules
> and the maths below are implemented and running. The *screens* that present
> them are being built right now —
> [see what actually works today](#what-actually-works-today).

### 👧 For the child

| | |
|---|---|
| **Sign in by tapping your face** | The member picker is a row of 144 px avatars. No usernames, no email, no reading required. A four-digit PIN on an 88 px keypad that submits itself on the fourth digit — no OK button to learn. |
| **One board, at most six cards** | More than six and a wall tablet scrolls, which means the extra cards do not exist. Overflow becomes a single `+3 more`. |
| **Levels and an XP bar** | The curve is tuned so level 2 lands on the first evening — the first day's work has to visibly count — and each level costs exactly 16 XP more than the last, so the steepest relative wall a child ever meets is 33%, not the 83% a naïve power curve gives you on day two. |
| **A streak flame that never scolds** | If a streak breaks, **nothing happens.** No announcement, no mourning animation. The flame is simply cold the next morning. The app never tells a seven-year-old she failed. |
| **Celebration that never blocks** | A completion is a 480 ms sequence — card pops, tick draws, `+18 xp` floats away, XP bar fills. No modal. No confetti canvas. No "Continue" button. The next card is tappable the whole time. |
| **Locked chores you can see** | Three teasers beyond your level, with what they pay and how far away they are. A lock nobody knows about motivates nobody. |

### 👩‍🍳 For the parent

| | |
|---|---|
| **Your own board, first** | "Mine" sits above "Everyone else". A parent doing their own chores is the normal case, not an afterthought. |
| **A payout queue, not a payment processor** | Grouped per member, one button each — a parent hands over one coin, not four line items. Finishable in fifteen seconds while holding a wallet. |
| **Six fields to define a chore** | Title, difficulty, what it pays, what it gives, which days, who. One screen, one Save, no wizard — with a live preview line so consequences are concrete *before* the chore exists. |
| **Complete on behalf** | Long-press someone else's card → *"Mark done for Emily"*. Deliberately not a plain tap: an accidental tap awards someone else's XP, and undoing that means an event nobody wanted. |
| **Retire, never delete** | A retired chore stops appearing tomorrow. Every completion already recorded stays valid and every krone already earned stays owed. |
| **Everything works on a phone** | The parent's loop must never require the desktop. |

### 🏠 For the household

| | |
|---|---|
| **Plikt vs. Oppdrag** | The distinction, enforced in the type system. See below. |
| **The unlock ladder** | Levels gate *availability*, never *value*. See below. |
| **One deployment, one household** | There is deliberately no `HouseholdId`. If a second household ever matters, it becomes a Chronicle namespace — the right isolation seam, not an id threaded through every event. |
| **Roles, not ages** | `Child` / `Parent` / `Administrator`. The app enforces *authority*, and that is a role, not a number of years — a teenager can be promoted without the model learning about adolescence. |
| **A whole surface family, one codebase** | Phone-first web, an always-on kitchen kiosk, desktop for planning, installable PWA. Kiosk mode is one attribute (`html[data-surface="kiosk"]`) moving the root font size 16 px → 20 px; because the type scale is entirely in `rem`, that rescales every token at once. |
| **Local, always** | LAN only. No cloud, no accounts, no telemetry, no CDN. The typeface is self-hosted so no family member's IP leaks to a third party every time the kitchen tablet wakes up. |

<br/>

### Plikt and Oppdrag

The single most consequential distinction in the model — and the only thing that
decides whether money can attach to a chore at all.

| | **Plikt** — a duty | **Oppdrag** — a job |
|---|---|---|
| What it is | Part of belonging to this household | Genuinely optional work, above what is expected |
| Earns experience | ✅ | ✅ |
| Earns money | ❌ **never** | ✅ |
| Example | Making your own bed | Washing the car |

**The sorting test:** could the household plausibly have paid someone else to do
it? Making your own bed fails that test. Washing the car passes it.

Keeping the two apart is what stops the app teaching that belonging to a family
is a series of paid transactions — the *"hva får jeg for det?"* failure mode —
while still letting genuine extra work be worth something.

Norwegian terms deliberately. There is no English word that carries *plikt*
without either softening it ("task") or hardening it ("duty").

It is **enforced, not advised.** A `Plikt` with a reward is rejected at
definition time with a message that says why —
*"A plikt earns experience, not money — make it an oppdrag to pay for it"* — and
the reward is zeroed again at the point of payment, so the invariant holds even
if a definition somehow slipped through.

<sub>📄 `Source/Varde/Chores/ChoreKind.cs` · `Chores/Define/Define.cs` · `Progression/UnlockLadder.cs`</sub>

<br/>

### The unlock ladder — why chores never get cheaper

<details>
<summary><b>The obvious RPG design is wrong, and it took a while to see why.</b></summary>

<br/>

The obvious way to build RPG-style progression into chores is to pay less for a
chore as the member outgrows it. Low-level monsters give less gold. Everyone
knows this pattern.

But that analogy only holds because **an RPG gives you dragons to fight
instead.** A seven-year-old has no dragon. She cannot level out of easy chores by
taking on harder ones that do not exist, so decay becomes a treadmill with no
exit — and she experiences months of pay cuts for getting better at her job.
That is the inverse of how competence works everywhere else in her life.

So levels gate **availability** instead:

- A chore always pays exactly what it says. Forever.
- Climbing a level makes new, **better-paid** work appear.
- The progression beat is a **reveal**, not a deduction — which is the stronger
  moment anyway.
- The household's weekly spend is bounded by construction: it is the sum of the
  jobs a parent has actually published.

A suggested ladder (guidance for whoever writes the chores, not something the
code enforces):

| Level | Oppdrag | Pays |
|---|---|---|
| 1 | sortere sokker | ~5 kr |
| 5 | støvsuge stua | ~10 kr |
| 10 | vaske bilen | ~15 kr |
| 15 | helgevask av badet | ~25 kr |

<sub>📄 `Source/Varde/Progression/UnlockLadder.cs` — the reasoning lives in the doc comment, next to the code it justifies.</sub>

</details>

---

## 🚫 The negative space

**The most interesting thing about Varde is what it refuses to do.**

These are not missing features. Each one was considered, and each one is absent
for a reason that is written down next to the code that enforces its absence.

<table>
<tr><th align="left">What it does not do</th><th align="left">Why</th></tr>

<tr><td>

**No punishments.<br/>No point deductions.<br/>Nothing can decrease.**

</td><td>

Response-cost systems — where you lose points for failing — buy no measurable
efficacy over reward-only systems, and they cost you the adult-approval dynamic
that makes reward systems work at all. A child who can lose progress starts
optimising against the system instead of with it.

**This is enforced by the type system, not by discipline.** There is no `Deduct`
command anywhere in the codebase. `ExperiencePointsValidator` and
`RewardAmountValidator` both refuse negative values. `MemberStanding.Owed()`
clamps at zero. The ledger is append-only *and* monotonic.

</td></tr>

<tr><td>

**No quality scores.<br/>No star ratings.<br/>No "did you do it properly".**

</td><td>

Performance-contingent rewards are the single most reliably damaging mechanic in
the motivation literature — they are the ones that convert something a child did
because it was hers to do into something she did for a grade.

The app **reports that it happened.** A parent judges *how* in person, which is a
conversation and not a data field.

</td></tr>

<tr><td>

**No sibling leaderboards.<br/>No comparisons anywhere.**

</td><td>

A household is not a competition, and the one child who is always last would stop
playing.

This is structural, not cosmetic: the payout queue is `[Roles(Parent,
Administrator)]` **precisely** so a child cannot read the household's whole
reward ledger. The child profile screen has no comparative element at all.

</td></tr>

<tr><td>

**The app never moves money.**

</td><td>

Completing an oppdrag creates a debt that lands in a parent's payout queue. The
coins are handed over in the kitchen.

Two reasons, both deliberate. It keeps a payment integration — and a child's bank
details — out of a household LAN app. And it preserves the parent-and-child
conversation that is the actual point of the whole mechanic.

The event is called `RewardSettled`, not `RewardPaid`: **no payment happened in
the system.** A parent asserted that one happened outside it. If a payment
integration is ever added, that is a *different fact*, appended alongside this
one rather than replacing it.

</td></tr>

<tr><td>

**No pay cuts for competence.**

</td><td>

See [the unlock ladder](#the-unlock-ladder--why-chores-never-get-cheaper). A chore
pays what it says, permanently. Levelling up reveals better work.

The amounts are also **copied onto the completion event** rather than looked up
later: re-pricing a chore next month must not silently rewrite what Emily was
told she had earned last Tuesday, and a parent must not end up owing a different
amount than the one the app promised.

</td></tr>

<tr><td>

**No streak shaming.<br/>No "at risk" warnings.<br/>No overdue red.**

</td><td>

A streak is the one mechanic that can make a child feel bad, so it is drawn with
restraint. When it breaks: **nothing.** No announcement, no animation. The flame
is cold the next morning and that is all.

Overdue chores appear on a member's *own* board after sign-in, never on the
shared kitchen display.

</td></tr>

<tr><td>

**No celebration you have to dismiss.**

</td><td>

The failure mode every gamified child's app falls into is the full-screen
confetti modal with a "Continue" button, which turns three chores into three
interruptions and trains a child to tap through the reward to get back to work.

Nothing in Varde blocks. No celebration takes a modal, an overlay, or the
pointer. The next chore card is tappable during every animation.

</td></tr>

<tr><td>

**No cloud.<br/>No accounts.<br/>No telemetry.<br/>No CDN.**

</td><td>

One deployment, one household, one LAN. The app renders correctly with no
internet at all — the normal condition for a home server — and nothing about your
family leaves the building.

</td></tr>
</table>

> Every one of these is a place where the easy thing and the right thing point in
> different directions. The README is where they get argued; the doc comments are
> where they get remembered.

---

## ♿ Accessibility and neurodivergence

Varde is being designed to be **actively supportive of high-functioning autistic
household members** — children *and* adults. People who find motivation,
structuring and planning hard are not an edge case here; they are a design
target, and several of them live in this house.

These are **floors, not guidelines.** A change that breaks one of them is a
regression.

### The predictability contract

| Rule | Why it matters for an autistic user |
|---|---|
| **The member picker order never changes** | It never re-sorts by "most recent". A list that reorders itself destroys navigation-from-memory, which is exactly how it is used. |
| **The PIN keypad is a fixed grid, never a system keyboard** | The layout never moves between visits, so signing in becomes muscle memory rather than reading. |
| **Locked chores are visible with their unlock level** | What is coming is never a surprise. Uncertainty about what happens next is a cost, and showing the ladder pays it down. |
| **Surface mode is persisted, not derived from viewport width** | The household says once whether a device is a kiosk or a phone. The app never silently reconfigures itself because you rotated something. |
| **No layout animation during interaction** | Everything animates transform and opacity only, so a celebration can never reflow the board under a finger that is already moving. |
| **Explicit sign-out (`I'm done`) always exists** | An idle timeout must never be the *only* way out. |
| **No time pressure anywhere** | Nothing expires while you look at it. There are no countdowns, no daily deadlines that punish, and no "hurry" states. |

### The sensory and reading contract

| | |
|---|---|
| **Type floor** | 16 px minimum on any child surface, 18 px body, 24–30 px chore titles. 14 px exists but is **parent chrome only** and never appears on a child surface. Line height never below 1.4. |
| **Touch targets** | `44 px` (WCAG 2.2 AA floor — nothing is smaller), `64 px` on child surfaces (a seven-year-old's fingertip plus aiming error), `88 px` on the kiosk (arm's length, standing, possibly wet hands). Density is bought with layout, never with target size. |
| **Colour is never the only signal** | Every status ships a distinct icon *shape* and a distinct card fill: due = hollow circle, done = tick + green tint + strikethrough, overdue = bell + orange tint, locked = padlock + grey. **Remove all colour and the board still parses. That is the test.** |
| **Member identity colours** | Adapted from the **Okabe–Ito** palette, built to stay mutually distinguishable under protanopia, deuteranopia and tritanopia. Adjacent hues also differ in lightness, so greyscale separates them — and a member is *always* avatar + name + colour, so colour is the third signal, never the first. |
| **Contrast** | All body text meets WCAG AA (4.5:1) against its surface in **both** themes. Large text and non-text UI meet 3:1. |
| **Reduced motion** | `prefers-reduced-motion: reduce` collapses every animation to ~1 ms and disables the kiosk pixel-drift. **Nothing is lost** — every celebration carries its information in the resulting *state*, and the motion only draws attention to a change that is already legible. |
| **Sound** | Opt-in, off by default. A kitchen tablet that chimes every time anyone does anything gets muted permanently within a week, taking the useful sounds with it. |

### The language contract

- **Vocabulary ceiling: roughly a six-year-old.** "Boss level", not "advanced".
  "Waiting", not "pending". "Handed over", not "reconciled".
- **No sentence longer than eight words** on a child surface.
- **No idioms, no metaphors, no jokes that depend on reading.** Celebration is
  carried by motion and colour, which need no vocabulary.
- **Icon first, word second** on every child-surface control.
- Numbers over words wherever possible: `+18 xp` beats *"you earned eighteen
  experience points"*.

### Keyboard, screen reader, switch access

- One focus treatment app-wide — a 4 px high-contrast ring, never removed, never
  replaced. Deliberately larger than a typical B2B ring, because keyboard and
  switch access is the accessibility fallback for the child.
- The XP bar is a real `role="progressbar"` with a spoken label
  (*"62 % of the way to level 7"*), not a decorative div.
- Chore cards announce the **consequence**, not just the name:
  *"Mark Make your bed as done. 18 experience and 6 kroner."*
- Every icon-only control carries a real label — `IconButton` makes `label`
  **required**, not optional.
- PIN entry announces digit count politely; PIN failure announces assertively.
- Physical number keys work on the keypad, for a parent on a desktop and for
  switch access.

### The typeface

**Lexend** (SIL OFL 1.1), self-hosted as a single variable `woff2` — chosen
because it is designed specifically to raise reading proficiency in developing
readers: open apertures, unambiguous `l` / `I` / `1`, generous default tracking.

Varde's playfulness comes from colour, radius, scale and motion. Spending a
seven-year-old's reading speed on a decorative typeface would be the wrong trade.

<sub>📄 The full accessibility brief is `Planning/design/UX.md` §5. The token layer that implements it is `Source/Varde/DesignSystem/tokens.css`.</sub>

---

## 🏗️ Architecture

**Event-sourced, CQRS, vertical slices.** Facts are appended to a member's stream;
everything a screen reads is projected from them.

### The round trip

```mermaid
flowchart TD
    subgraph browser["🖥️ Browser — React 19 + TypeScript"]
        UI["ChoreCard<br/>(a React surface in the slice)"]
        PROXY["Complete.ts<br/>generated TypeScript proxy"]
    end

    subgraph server["⚙️ ASP.NET Core — .NET 10 / C# 14"]
        CMD["Complete — a Command with Roles<br/>POST /api/chores/complete"]
        VALID["CompleteValidator<br/>'You can only complete your own chores'<br/>'That one is already done today'"]
        PROVIDE["Provide()<br/>gathers chore + level + today"]
        HANDLE["Handle()<br/>prices the completion, once and for good"]
        QUERY["BoardEntry.ForMember()<br/>MemberProfile.ForMember()"]
    end

    subgraph chronicle["📜 Cratis Chronicle — the event store"]
        EVENT["ChoreCompleted"]
        STREAM[("Member event stream<br/>append-only, immutable")]
    end

    subgraph mongo["🍃 MongoDB — read models"]
        RM["MemberStanding<br/>ChoreDefinition<br/>Member"]
    end

    UI -->|"command.execute()"| PROXY
    PROXY -->|HTTP| CMD
    CMD --> VALID
    VALID --> PROVIDE
    PROVIDE --> HANDLE
    HANDLE --> EVENT
    EVENT -->|appended| STREAM
    STREAM -->|projected| RM
    RM --> QUERY
    QUERY -.->|"observable query, live over WebSocket"| UI

    CMD -.->|"generated at build time"| PROXY

    classDef b fill:#1F6FEB22,stroke:#1F6FEB,stroke-width:1px
    classDef s fill:#512BD422,stroke:#512BD4,stroke-width:1px
    classDef c fill:#F7931022,stroke:#F79310,stroke-width:1px
    classDef m fill:#13AA5222,stroke:#13AA52,stroke-width:1px
    class UI,PROXY b
    class CMD,VALID,PROVIDE,HANDLE,QUERY s
    class EVENT,STREAM c
    class RM m
```

<details>
<summary><b>Five decisions in that diagram worth calling out</b></summary>

<br/>

**1. Completions live on the *member's* stream, not the chore's.**
A completion is a fact about a person's day. Keying it on the chore would scatter
one member's progression across every chore they have ever done. The command
states this explicitly rather than letting it be inferred:

```csharp
public EventSourceId GetEventSourceId() => MemberId;
```

**2. The amounts are copied onto the event.**
What a member earned is a fact about a moment. Re-pricing a chore later must not
silently rewrite what Emily was told she had earned last Tuesday.

**3. Level and outstanding balance are never stored.**
They are exact functions of the totals beside them. Storing them would create a
second thing that can disagree with the first — and the disagreement would be
invisible until someone was paid the wrong amount.

**4. Today's board is not stored either.**
`BoardEntry` is a *shape-only* read model with no projection wiring, composed at
the query edge. Nothing in it is a durable fact: "due today" and "locked for you"
are both true only of a particular member on a particular day. The weekday
schedule is a seven-bit mask, so "is this chore due today" is a bit test —
no occurrence rows, no nightly job, nothing to backfill when a chore is edited.

**5. The PIN verifier has no route, structurally.**
`MemberCredential` deliberately declares **no query method**. Arc builds the HTTP
surface *and* the generated TypeScript proxy from query methods, so a read model
without one is reachable only in-process. Adding a query method there would
silently publish it — which is exactly why it lives in its own file rather than
behind a flag on `Member`. Which fields leave the server is a decision that
should be visible in the file layout.

</details>

### Vertical slices

Every feature is **one folder**, holding its command, its events, its read
models, its generated proxy, its React surface and its specs together. There is
no `Controllers/`, no `Services/`, no `Models/`. A slice is the unit of change.

Proxy generation writes each slice's TypeScript **beside its own `.cs` file** —
`CratisProxiesUseSourceFileAsOutputFile`, with the project directory as the
output path — so the C# command and the TypeScript client for it are literally
adjacent on disk.

```
Source/Varde/
│
├── Chores/
│   ├── ChoreId.cs                    ChoreId, ChoreTitle + validator
│   ├── ChoreKind.cs   ChoreKind.ts   Plikt | Oppdrag ────────────┐
│   ├── Weekdays.cs    Weekdays.ts    the seven-bit schedule      │  generated
│   ├── Define/                                                   │  proxies sit
│   │   ├── Define.cs                 command · validator · event  │  beside the
│   │   ├── Define.ts    ◀────────────────────────────────────────┘  C# source
│   │   └── index.ts
│   ├── Complete/        Complete.cs · CompleteValidator · ChoreCompleted
│   ├── Board/           BoardEntry — today's board, composed at the query edge
│   ├── Catalog/         ChoreDefinition — the projected chore, retired ones kept
│   └── Retire/          Retire.cs · ChoreRetired
│
├── Household/
│   ├── MemberId.cs, MemberRole.cs
│   └── Members/
│       ├── Add/         Add.cs · UniqueMemberNameConstraint · MemberJoinedHousehold
│       ├── Listing/     Member — [AllowAnonymous], paints the sign-in picker
│       └── Credentials/ MemberCredential — no query method, therefore no route
│
├── Progression/
│   ├── Experience.cs    ExperiencePoints · Level · RewardAmount (none may be negative)
│   ├── Levelling.cs     the XP curve: total(L) = 40(L−1) + 8(L−1)²
│   ├── UnlockLadder.cs  what a level changes — and what it must never change
│   ├── for_Levelling/         ┐
│   │   └── when_pricing_a_level/…
│   ├── for_UnlockLadder/      ├─ 18 inline specs, stripped from Release builds
│   │   └── when_working_out_what_a_chore_pays/
│   │       └── and_it_is_a_plikt_whose_definition_carries_a_reward.cs
│   ├── Standing/        MemberStanding — the one projection everything derives from
│   └── Profile/         MemberProfile — level, streak, owed, progress
│
├── Rewards/
│   ├── Queue/           PayoutQueueEntry — what a parent owes, and what it is made of
│   └── PayOut/          PayOut.cs · RewardSettled
│
├── Identity/            PIN sign-in, lockout, cookie, household clock
├── Common/              Avatar, DisplayName
├── Components/          the design system — 28 components, rendered unstyled
├── DesignSystem/        tokens.css (740 lines), PrimeReact pass-through preset
├── given/               spec fakes — FakeHouseholdClock, FakePinHasher, FakeMemberSession
└── .frontend/           the Vite host (a dot-directory, so no glob ever compiles it as app code)
```

<details>
<summary><b>Specs live beside the code they specify</b></summary>

<br/>

Spec folders are named `for_<Thing>/when_<circumstance>/and_<the case>.cs`, and
they sit inside the production project rather than in a parallel test tree. A
host project opts in with `<InlineSpecsProject>true</InlineSpecsProject>`, which
makes it a test project **in Debug** and strips every `when_*/`, `for_*/` and
`given/` folder **in Release**.

```csharp
public class and_it_is_a_plikt_whose_definition_carries_a_reward : Specification
{
    RewardAmount _paid = null!;

    void Because() => _paid = UnlockLadder.RewardFor(ChoreKind.Plikt, new RewardAmount(15));

    [Fact] void should_pay_nothing_at_all() => Assert.Equal(RewardAmount.Nothing, _paid);
}
```

The strip lives in `Directory.Build.targets`, not `.props`, because the SDK's
default `Compile` items do not exist yet when the props evaluate — which would
make the removes silent no-ops and quietly ship spec code into a Release
assembly.

</details>

### The stack

| Layer | Choice | Version |
|---|---|---|
| Runtime | .NET / C# | `10.0` / `14.0`, nullable enabled, `AnalysisMode=AllEnabledByDefault` |
| Event store | [Cratis Chronicle](https://github.com/cratis/chronicle) | `16.17.0` |
| CQRS + proxy generation | [Cratis Arc](https://github.com/cratis/arc) | `21.0.0` |
| Read models | MongoDB | driver `3.5.0` |
| UI | React + TypeScript | `19.1.1` / `5.9.2` |
| Build | Vite + Yarn | `7.1.5` / `4.9.3` |
| Styling | Tailwind CSS v4 + a custom token layer | `4.1.13` |
| Widgets | PrimeReact, rendered `unstyled` behind a pass-through preset | `10.9.7` |
| Analysis | StyleCop · Roslynator · Meziantou · NetAnalyzers | all errors-on |

---

## 🤖 Built with AI

**This repository was built almost entirely agentically**, and that is not a
footnote — it changed how the code is written.

### The code argues with itself, on purpose

The most visible artefact is that **every non-obvious decision is written down
next to the code that implements it**, in the XML doc comment, in prose, aimed at
whoever reads it next — human or agent. Not "gets or sets the reward amount".
Actual reasoning:

```csharp
/// <summary>
/// An amount of pocket money, in whole kroner.
/// </summary>
/// <remarks>
/// Whole kroner, not decimals. A reward is handed over as coins by a parent, and "3.75 kr" is not
/// a thing anyone can pay a seven-year-old. Keeping it integral also removes every rounding
/// question from the scaling maths.
/// </remarks>
public record RewardAmount(int Value) : ConceptAs<int>(Value)
```

This turns out to matter enormously for agentic work. An agent asked to "make
rewards support øre" reads that comment and pushes back instead of silently
deleting a deliberate constraint. **The decision record is not in a folder
somewhere — it is in the blast radius.**

There is also a running seam of *this looks wrong but is load-bearing* notes,
which is the class of knowledge that normally lives in one person's head and
gets destroyed by the next refactor:

> *The inline `<style>@layer …;</style>` in `index.html`. Move it into
> `index.css` and the Tailwind Vite plugin re-orders `primereact` to the lowest
> priority, after which preflight wipes every widget in the app.*

> *The literal `./*.ts` entries in the host `tsconfig.json` `include`. A wildcard
> segment never matches a dot-directory, so without them `App.tsx` and
> `index.tsx` are in no `tsc` program at all and type errors in them compile
> clean.*

### Design briefs as the agent's contract

`Planning/design/` holds the briefs agents implement against.
[`Planning/design/UX.md`](Planning/design/UX.md) is 842 lines: the daily loop for
every person who uses the app, eleven screens with box-drawn layouts,
millisecond-level motion choreography, the accessibility floors, kiosk burn-in
strategy, and an explicit anti-pattern list. It is specific enough that a
frontend agent can implement a screen from it without inventing anything, and
opinionated enough that it says *why* often enough to be argued with.

[`Planning/design/NAMING.md`](Planning/design/NAMING.md) is the same idea applied
to this README's own title.

### Guardrails that are structural, not advisory

Agentic development amplifies whatever your guardrails are, so they are compiler-
and kernel-level wherever possible:

- **Every analyser on, warnings as errors.** StyleCop, Roslynator, Meziantou and
  the .NET analysers, `AnalysisMode=AllEnabledByDefault`, with the handful of
  suppressions each carrying a written justification in the `.csproj`.
- **Secure by default outside Development** — a command or query that forgets its
  `[Roles]`/`[AllowAnonymous]` attribute is *denied*, not silently public.
- **Invariants in the type system**, not in review comments. Negative experience
  and negative rewards are unrepresentable. The plikt/oppdrag rule is enforced at
  definition time *and* again at payment time. Unique member names are a kernel
  constraint, so the rule holds even if two administrators add the same name at
  once — which no validator read can guarantee.
- **Exact version pins.** Cratis versions are never a floating range: the
  Chronicle container tag, the NuGet pin and the generated TypeScript proxies
  must move together, or the client silently disagrees with the kernel about wire
  shapes.

> **Honest status:** an extracted, standalone `.ai/` rule corpus — skills, per-
> language rules, a formal ADR register — is on the roadmap and **is not in this
> repository yet**. Today the corpus is the doc comments plus `Planning/design/`,
> which is less tidy and, so far, more useful. If you came here for the agentic-
> development pattern, read `Source/Varde/Progression/UnlockLadder.cs` and
> `Source/Varde/Chores/ChoreKind.cs` first — those two files are the technique.

---

## 🚀 Getting started

### What actually works today

Varde is **in active development**. The backend is real; the frontend is being
built right now. This table is the honest state of things — nothing below is
claimed to work that has not been checked in the repository.

| | Piece | Status |
|---|---|---|
| ✅ | Domain: chores, household, progression, rewards, identity | Implemented — ~2,800 lines of production C# across five slice families |
| ✅ | Event sourcing + projections (Chronicle → MongoDB) | Wired |
| ✅ | Generated TypeScript proxies | Emitted on build, beside each `.cs` file |
| ✅ | Inline specs for the progression maths | 18 specs across `for_Levelling` and `for_UnlockLadder` |
| ✅ | PIN sign-in, lockout, roles, household clock | Implemented |
| ✅ | Design system + token layer | 28 components, 740-line `tokens.css`, light + dark |
| 🚧 | Feature screens (board, picker, payout queue) | **In progress.** `.frontend/App.tsx` still renders a placeholder |
| 🚧 | Frontend dev server | **Mid-migration.** `.frontend/` targets `@cratis/arc.*` while `Source/Varde/package.json` still lists `@cratis/applications.*`, and the root `workspaces` still points at the pre-move `./Home`. Expect to fix package manifests before `yarn dev` runs |
| ⚠️ | `docker-compose.yml` Chronicle tag | Pinned at `14.0.8-development` while `Directory.Packages.props` pins `Cratis.Chronicle 16.17.0`. These are meant to move in lockstep — bump the tag |
| ⚠️ | `Source/Varde/Dockerfile` | Stale: targets .NET 9, `npm`, and the pre-restructure paths |
| ⚠️ | CI workflows | Removed during the `Source/` restructure; needs restoring (the build badge above is dark until then) |
| 📋 | Kiosk mode, PWA install, ambient dimming, burn-in drift | Designed in `UX.md`, not built |
| 📋 | Norwegian localisation | Planned. Codebase and UI copy are English-first |
| 📋 | mDNS so `varde.local` resolves | Not set up — you reach it by IP and port today |

### Prerequisites

| | |
|---|---|
| **.NET SDK** | `10.0.301` — pinned in [`global.json`](global.json) |
| **Node** | `>= 23` |
| **Yarn** | `4.9.3` (Corepack: `corepack enable`) |
| **Docker** | for Chronicle + MongoDB |

### Run it

**1. Start the event store.** Chronicle brings MongoDB with it, plus an Aspire
dashboard for traces.

```bash
docker compose up -d
```

| Service | Where |
|---|---|
| MongoDB | `localhost:27017` |
| Chronicle | `localhost:8080` |
| Aspire dashboard | http://localhost:18888 |

**2. Run the backend.**

```bash
dotnet run --project Source/Varde
```

Serves on **http://localhost:5000** — API, OpenAPI, and (once built) the static
frontend bundle from `wwwroot`.

**3. Run the frontend dev server.** 🚧 *See the status table — the package
manifests need reconciling first.*

```bash
yarn install
yarn workspace home dev
```

Vite serves on **http://localhost:9000** and proxies `/api`, `/.cratis`,
`/openapi` and `/swagger` through to `:5000`, including WebSockets for live
queries.

**4. Reach it from the house.** 📋 *Aspirational — not configured in this repo.*

The intended shape: the app is served on `:80` from a box on the LAN and reached
at `http://varde.local` via mDNS/Avahi, with the kitchen tablet running it as an
installed PWA in kiosk mode. Today you reach the backend at
`http://<server-ip>:5000`.

<details>
<summary><b>Running the specs</b></summary>

<br/>

Specs are compiled into the host project **in Debug only**:

```bash
dotnet test Source/Varde/Varde.csproj -c Debug
```

A `Release` build strips every `when_*/`, `for_*/` and `given/` folder, so spec
code can never leak into a shipped assembly.

</details>

<details>
<summary><b>Time zone</b></summary>

<br/>

The board rolls over at **local** midnight, not UTC midnight — otherwise an
evening chore completed at 23:30 in Oslo during winter lands on tomorrow's board
and looks undone.

Defaults to `Europe/Oslo`. Override with `Household:TimeZone` in configuration.
A misconfigured zone falls back to UTC rather than crashing: the board being an
hour off is recoverable, a boot loop on the home server is not.

</details>

---

## 🗺️ Roadmap

**Now** — finishing the first surface

- [ ] The daily loop end to end: ambient board → member picker → PIN → child board → complete
- [ ] Payout queue and the `Handed over` flow
- [ ] Chore definition form with the live consequence preview
- [ ] Reconcile the frontend package manifests and get `yarn dev` green
- [ ] Restore CI; bump the Chronicle container tag into lockstep

**Next** — making it live in a kitchen

- [ ] Kiosk mode: ambient dimming, pixel drift, the rotating panel, 90-second auto sign-out
- [ ] PWA install, offline shell, service worker
- [ ] Household members admin + PIN management
- [ ] Norwegian localisation (`nb-NO`), with English staying the source language
- [ ] A working production `Dockerfile` and a one-command home-server deploy

**Later** — the rest of family life

- [ ] Beyond chores: shared calendar, meal planning, packing lists, routines
- [ ] Visual routine sequences (morning / bedtime) as first-class objects — the
      single most-requested structure for autistic household members
- [ ] Household goals: a shared varde everyone contributes to
- [ ] Backup and restore of the event store, because the log *is* the family record
- [ ] Screenshots in this README 🙂

---

## 🤝 Contributing

This is a personal project for one household, built in the open because the
design arguments are worth more than the code.

**PRs are welcome**, especially for:

- 🐛 Accessibility regressions — anything that breaks a floor in
  [`Planning/design/UX.md`](Planning/design/UX.md) §5 is a bug, not a preference
- 🧠 Evidence that one of the [design constraints](#-the-negative-space) is wrong.
  Bring the reasoning; that is how these were decided in the first place
- 🌍 Localisation
- 📐 Slices that follow the existing shape

**House style, briefly:**

- One folder per feature. Command, events, read models, proxy, surface and specs
  together. No `Services/`, no `Models/`, no `Utils/`.
- **Write down why.** A doc comment that restates the signature is worse than
  none. If a decision could plausibly have gone the other way, say why it did not.
- Specs go in `for_<Thing>/when_<circumstance>/and_<case>.cs`.
- Every analyser stays on. Do not add a suppression without a written
  justification beside it.
- Nothing may decrease. If a change makes a number able to go down, it is the
  wrong change.

---

## 📄 Licence

[MIT](LICENSE) — do what you like with it.

<div align="center">
<br/>

**Built for one family, in the open, because the arguments are worth sharing.**

<sub>🇳🇴 Laget i Norge</sub>

</div>
