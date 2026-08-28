# Varde — UX design

The chore board for one household, on a home server, on the LAN.

This document is the design brief the frontend implements. It covers the daily
loop for each person who uses the app, the screens, the always-on kiosk, the
accessibility floor, and the celebration language. The visual tokens it refers to
live in `Source/Varde/DesignSystem/tokens.css`; the components live in
`Source/Varde/Components/`.

> **Scope, and what this document is not.** It covers the **chore-and-reward half** — the child's
> board, the parent's queue and the administrator's setup. The household surfaces — calendar,
> agenda, meals, lists, routines, inbox — are a second shell at `/house/*`, ruled by
> [D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md) and specified in the
> module briefs beside this one. §3's inventory is this half's inventory, not the app's.
>
> ⚠️ **The `home-` prefix on every token and utility class below is current, not stale.** The
> product was renamed to Varde ([D9](../Decisions/DECIDED-D9-the-product-is-called-varde.md)) and
> `--home-*` / `text-home-*` / `.home-focus-ring` were deliberately left alone — 303 custom
> properties and every component in the barrel. Do not "finish" that rename.

---

## 1. Who this is for

| | Emily, 7 | Parent | Administrator parent |
|---|---|---|---|
| Primary device | kitchen wall tablet, sometimes a phone | phone | desktop |
| Reads fluently | no | yes | yes |
| Signs in | avatar tap, no PIN — [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md) | avatar + PIN | avatar + PIN |
| Can do | do chores | + define chores, pay out | + add/remove members, set PINs |
| What the app is to them | a game she is winning | a household ledger with a queue | the same, plus setup |

**Emily is the reason the product exists.** Every trade-off in this document
resolves in her favour. The parent surfaces are allowed to be denser, wordier and
more efficient precisely so that hers do not have to be.

### The one design rule

> A seven-year-old must be able to do the whole loop — arrive, sign in, see her
> chores, complete one, see the reward — without reading a full sentence and
> without an adult standing next to her.

Everything below is downstream of that.

---

## 2. The daily loop

### 2.1 Emily (Child)

```
07:20  walks past the kitchen tablet
       → the ambient board is already showing today: her avatar, her level,
         her XP bar, and 3 chore cards. She has not touched anything.

07:21  taps her own face on the member picker
       → and she is in. Emily has no PIN, so the tap IS the sign-in; there is
         no keypad anywhere on her path. See D12, and the note under this
         block. A member who does have a code gets the keypad at 3.1.

07:22  her board. Three cards. Taps "Make your bed".
       → the card pops, a tick lands, "+18 xp" floats up and away, the XP bar
         fills, the card slides down under a "Done today" divider.
         Total elapsed: under a second. Nothing is blocked.

07:23  glances at the XP bar: two thirds full. Walks away.

16:40  after school. Same loop, two more cards.
       → the third completion of the day pushes her over a level boundary:
         the bar fills to 100 %, the level badge flips 5 → 6 and pops once.

16:41  taps her own avatar in the header
       → profile: level, XP to next level, coins earned but not yet handed
         over ("12 kr waiting"), and — only if she has switched it on — a
         streak flame. Per D11 the streak defaults OFF, so the flame is absent
         until she asks for it. The seven-day dot row is 3.4 and unbuilt.

16:42  walks off. The board returns to ambient after 90 seconds of no touches.
```

The loop she actually repeats is **two taps**: face, chore. Everything else on
her surfaces is read-only reward. It was three until
[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md) removed
the keypad from her path — a member with no PIN is signed in by the tap itself,
and the keypad below is what a member who *does* have one sees.

### 2.2 Parent

```
morning  phone, on the bus
         → own board: the two chores that are actually theirs, same card, same
           tap. Parents do chores; that is the point of a family board.

evening  kitchen, after dinner
         → payout queue badge on the board header shows "3". Taps it.
         → three rows: "Emily · 12 kr", "Oskar · 4 kr", "Emily · 6 kr" grouped
           per member into one "Emily · 18 kr" line.
         → hands Emily an 18 kr coin, taps "Paid".
         → row animates out. The queue is empty. That is the whole flow.

weekly   phone or desktop
         → adds a chore: what it is about, which kind, which level it unlocks
           at, what it pays, what it gives, which days, whose it is and how many
           of them there are. One screen, one Save. See 3.7.

as needed  completes a chore ON BEHALF of a young child who is not holding the
           tablet — same card, long-press → "Mark done for Emily".
```

The parent's loop must never require the desktop. Everything above works on a
phone.

### 2.3 Administrator parent

Everything the parent does, plus a setup loop that runs perhaps four times a
year:

```
setup    desktop
         → household members: add a member (name, picture, role, PIN),
           change a PIN, promote to parent, remove someone who has moved out.
         → chore catalogue: the full table, including retired chores, with the
           reason they stopped appearing.
```

This is the only surface in Varde that is allowed to look like admin software.

---

## 3. Screen inventory

Eleven screens. Seven matter.

| # | Screen | Who | Surface |
|---|---|---|---|
| 1 | Ambient board (nobody signed in) | everyone | kiosk |
| 2 | Member picker | everyone | kiosk, phone |
| 3 | PIN keypad | everyone | kiosk, phone |
| 4 | Child board | child | kiosk, phone |
| 5 | Child profile / progress | child | kiosk, phone |
| 6 | Parent board | parent | phone, kiosk |
| 7 | Payout queue | parent | phone, desktop |
| 8 | Chore definition form | parent | phone, desktop |
| 9 | Chore catalogue | parent | desktop |
| 10 | Household members | administrator | desktop |
| 11 | Settings (theme, surface mode, quiet hours) | administrator | desktop |

### 3.1 Member picker + PIN keypad

The member picker is the sign-in screen. It is anonymous by design — the
`AllMembers` query is `[AllowAnonymous]` precisely so this can paint before
anyone is authenticated.

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│                     Who is it?                     ← title-l │
│                                                              │
│    ╭────────╮   ╭────────╮   ╭────────╮   ╭────────╮         │
│    │ ┌────┐ │   │ ┌────┐ │   │ ┌────┐ │   │ ┌────┐ │         │
│    │ │ 🦊 │ │   │ │ 🐻 │ │   │ │ 🦉 │ │   │ │ 🐧 │ │         │
│    │ └────┘ │   │ └────┘ │   │ └────┘ │   │ └────┘ │         │
│    │ Emily  │   │ Oskar  │   │  Mum   │   │  Dad   │         │
│    ╰────────╯   ╰────────╯   ╰────────╯   ╰────────╯         │
│      grass         sky          plum        ocean            │
│     ring colour = that member's identity colour              │
│                                                              │
└──────────────────────────────────────────────────────────────┘
     144 px avatars · 6 px identity ring · name always present
```

- Avatars are **144 px** (`size='picker'`). A member is a tile, not a row: the
  whole tile is the target, and the name is inside it.
- The ring is the member's identity colour. It is redundant with the picture and
  the name — see §5.4.
- No roles, no badges, no "parent" label. The picker's only job is recognition.
- Order is stable. It never re-sorts by "most recent" — a child navigates it from
  memory and a list that reorders itself destroys that.

Tapping a tile of a member who has a PIN advances to the keypad **on the same
screen**, with the chosen member pinned at the top so she can see she picked
right. A member with no PIN never reaches this screen — the tile signs her in:

```
┌──────────────────────────────────────────────────────────────┐
│                       ┌────┐                                 │
│                       │ 🦊 │  Emily                          │
│                       └────┘                                 │
│                                                              │
│                    ●    ●    ○    ○          ← progress dots │
│                                                              │
│                   That PIN did not match.    ← alert, shakes │
│                                                              │
│              ┌──────┬──────┬──────┐                          │
│              │  1   │  2   │  3   │                          │
│              ├──────┼──────┼──────┤                          │
│              │  4   │  5   │  6   │                          │
│              ├──────┼──────┼──────┤                          │
│              │  7   │  8   │  9   │                          │
│              ├──────┼──────┼──────┤                          │
│              │  ‹   │  0   │  ⌫   │                          │
│              └──────┴──────┴──────┘                          │
│               110 px keys · 16 px gaps                       │
└──────────────────────────────────────────────────────────────┘
```

Decisions:

- **No submit button.** The PIN submits on the fourth digit. "Now press OK" is a
  concept to teach and a target to hit for no gain; a wrong PIN costs one tap to
  fix.
- **No `<input type="password">`.** The system soft keyboard covers two thirds of
  a wall tablet and hides the member you just picked. A fixed grid also never
  moves between visits, so entering the PIN becomes muscle memory rather than
  reading.
- **Dots, not digits.** A sibling standing behind should not read the PIN off the
  screen, and a child does not need to see the digits to know she pressed four.
- **`‹` is "pick someone else"**, occupying the dead cell in the bottom-left. It
  is the most-needed escape and the least-needed key.
- **Lockout** (5 failures → 5 minutes, enforced server-side) is shown as a
  friendly countdown, not an error state: *"Too many tries. Try again in 5
  minutes."* The keypad greys out; the member's face stays.
- Physical number keys work too, for a parent on a desktop and for switch access.

### 3.2 Child board — kiosk

The board she sees at the kitchen wall. It never scrolls.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  ┌────┐                                              🔥 6 days   ┌────┐ │
│  │ 🦊 │  Hei, Emily!            Thursday             12 kr       │ 6  │ │
│  └────┘  ═══════════════════════════════════════════════▓░░░░░   └────┘ │
│  128px   XP bar, gold, 40 px tall            180 xp to level 7   level  │
│          ⚠ Flame, bar and badge are drawn only for a member who has     │
│            switched them on. Per D11 the streak defaults OFF, so this   │
│            header is avatar + greeting + date + coins for a new member. │
│                                                                         │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Make your bed                                           │  │
│  │  │ ○  │   ▮▮░░░  Easy                                             │  │
│  │  ╰────╯   ✦ 18 xp        ◉ 6 kr                                   │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Empty the dishwasher                                    │  │
│  │  │ ○  │   ▮▮▮▮░  Hard                                             │  │
│  │  ╰────╯   ✦ 30 xp        ◉ 12 kr                                  │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│  ╭───────────────────────────────────────────────────────────────────╮  │
│  │  ╭────╮   Feed the cat                            done at 07:14   │  │
│  │  │ ✓  │   ▮░░░░  Easy peasy                                       │  │
│  │  ╰────╯   ✦ 12 xp        ◉ 3 kr        (struck through, green)    │  │
│  ╰───────────────────────────────────────────────────────────────────╯  │
│                                                                         │
│           Done for now                              [ I'm done ]        │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Header is the reward, body is the work.** Level, XP and money are above the
  fold and always visible; the cards are below.
- **Cards are 200 px tall** (`min-h-chore-card-kiosk`, `10rem`) and the **whole card** is
  the tap target, not the disc on it. A 110 px disc next to a card that also works
  is a trap for imprecise aim.
  ⚠️ **This said 160 px and 88 px, and every kiosk pixel figure in this document was
  1.25× low for the same reason** — corrected 2026-08-11 from the source, not from a
  measurement. The tokens are written in `rem`, and `tokens.css:748` sets
  `html[data-surface='kiosk'] { font-size: 20px }`; these figures were all computed at a
  16 px root. `10rem × 20px = 200`, not 160. An agent measured the rendered card at
  **220 px** including its padding. **The error is not cosmetic**: the 60 px the card is
  over is most of what makes a 1024×600 wall tablet unable to show a single whole chore.
  A document that states a `rem` token in pixels has to say *at which root*, and this one
  never did — so it was quietly correct for `desktop` and `phone` and wrong for the one
  surface the product actually runs on.
- **Done chores sink**, they do not disappear. Seeing what she has already done
  is most of the reward, and a vanishing card reads as "that did not count".
- **At most 6 cards.** More than that and the board scrolls, which on a wall
  tablet means the extra cards do not exist. Overflow becomes a single
  `+3 more` card that opens a sheet.
- **"I'm done"** signs out explicitly. It exists because the alternative — an
  idle timeout — must never be the *only* way out, or a child who finishes early
  cannot hand the tablet to her brother.

### 3.3 Child board — phone

Same information, one column, scrolls.

```
┌────────────────────────┐
│ ┌──┐ Emily      ┌────┐ │
│ │🦊│            │ 6  │ │   header collapses to a single row
│ └──┘            └────┘ │
│ ══════════▓░░░░░       │   XP bar, 20 px
│ 180 xp to level 7      │
│ 🔥 6 days     ◉ 12 kr  │
├────────────────────────┤
│ ╭────────────────────╮ │
│ │ ╭──╮ Make your bed │ │   112 px card
│ │ │○ │ ▮▮░░░ Easy    │ │
│ │ ╰──╯ ✦18xp   ◉6kr  │ │
│ ╰────────────────────╯ │
│ ╭────────────────────╮ │
│ │ ╭──╮ Empty the     │ │
│ │ │○ │ dishwasher    │ │
│ │ ╰──╯ ▮▮▮▮░ Hard    │ │
│ │      ✦30xp  ◉12kr  │ │
│ ╰────────────────────╯ │
│  ─── Done today ───    │
│ ╭────────────────────╮ │
│ │ ╭──╮ F̶e̶e̶d̶ ̶t̶h̶e̶ ̶c̶a̶t̶  │ │
│ │ │✓ │              │ │
│ ╰────────────────────╯ │
└────────────────────────┘
```

The only structural difference: on the phone, done chores go under an explicit
`─── Done today ───` divider, because a phone scrolls and the sink-to-bottom
behaviour is otherwise invisible.

### 3.4 Child profile / progress

Reached by tapping her own avatar. This is the "look how far I've come" screen,
and it is the one place in the app where numbers are allowed to be big.

```
┌──────────────────────────────────────────────────────┐
│  ‹ Back                                              │
│                                                      │
│                    ┌──────────┐                      │
│                    │    🦊    │   112 px             │
│                    └──────────┘                      │
│                       Emily                          │
│                                                      │
│               ╭──────────────────╮                   │
│               │      LEVEL       │                   │
│               │        6         │   96 px badge     │
│               ╰──────────────────╯                   │
│                                                      │
│   ═══════════════════════════▓░░░░░░░░░░░            │
│   180 xp to level 7                                  │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐                  │
│  │  🔥  6 days  │  │  ◉  12 kr    │  ← waiting       │
│  │  streak      │  │  waiting     │    for a parent  │
│  └──────────────┘  └──────────────┘                  │
│   ⚠ streak tile only if she switched it on (D11);    │
│     level badge and bar likewise. The coins tile is  │
│     unconditional — money is not part of the game.   │
│                                                      │
│  This week          ⚠ NOT BUILT — see the note below │
│   Mon  Tue  Wed  Thu  Fri  Sat  Sun                  │
│    ●    ●    ●    ●    ◐    ○    ○                   │
│   3/3  2/2  4/4  3/3  1/3   –    –                   │
│                                                      │
│  Lately                                              │
│   ✓ Empty the dishwasher        +30 xp   +12 kr      │
│   ✓ Make your bed               +18 xp    +6 kr      │
│   ✓ Feed the cat                +12 xp    +3 kr      │
└──────────────────────────────────────────────────────┘
```

- **"12 kr waiting"**, never "12 kr balance". Varde does not pretend money has
  moved. A reward is earned in the app and *handed over* by a parent, and the
  dashed-outline `CoinAmount` tone is the visual difference between "you have
  this" and "you are owed this".
- ⚠️ **The week strip is an open product question, and it is not built.**
  [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) rules the fractions out: `3/3  2/2  1/3` is
  a completion rate and a trend about a person, and Friday's `1/3` renders a shortfall on a
  child-facing surface. D3 removes it and supplies nothing in its place, so **somebody has to
  design the replacement** — dots with no denominators, a plain did-something-today binary, or no
  strip at all are all live and none is written down.
  <br>There is a second obstacle underneath the first: `MemberCompletionLog` has **no query
  method**, deliberately, so the frontend cannot see any completion older than today. Today's
  screen shows a *"Done today"* list instead, and that is why.
- **No comparison to siblings anywhere.** There is no leaderboard. A household is
  not a competition, and the one child who is always last would stop playing.

### 3.5 Parent board

Structurally the child board, with three additions:

```
┌───────────────────────────────────────────────────────────────┐
│ ┌──┐ Mum          Thursday                     ┌───────────┐  │
│ │🦉│                                           │ ◉ Pay out │  │
│ └──┘ ══════▓░░░░  Level 11                     │     3     │  │  ← queue badge
│                                                └───────────┘  │
├───────────────────────────────────────────────────────────────┤
│  Mine                                                         │
│  ╭─────────────────────────────────────────────────────────╮  │
│  │ ╭──╮ Take out the bins      ▮▮▮░░  Medium   ✦20  ◉8kr   │  │
│  ╰─────────────────────────────────────────────────────────╯  │
│                                                               │
│  Everyone else                     [ Emily ▾ ] [ Today ▾ ]    │
│  ╭─────────────────────────────────────────────────────────╮  │
│  │ ╭──╮ Make your bed     ▮▮░░░       ✦18  ◉6kr    ┌──┐    │  │
│  │ │○ │                                            │🦊│    │  │  ← whose
│  │ ╰──╯                                            └──┘    │  │
│  ╰─────────────────────────────────────────────────────────╯  │
│                                                               │
│                                        [ + New chore ]        │
└───────────────────────────────────────────────────────────────┘
```

- **"Mine" first.** A parent doing their own chores is the normal case, not an
  afterthought.
- **The assignee avatar** appears only when the board shows more than one person.
  On a single-member board it is pure noise.
- **Complete-on-behalf** is a long-press (or a `⋯` on desktop) on someone else's
  card → *"Mark done for Emily"*. Deliberately not a plain tap: an accidental tap
  awards someone else's XP, and undoing that means an event nobody wanted.

### 3.6 Payout queue

The screen the whole money mechanic exists for. It must be finishable in under
fifteen seconds while holding a wallet.

```
┌────────────────────────────────────────────────────────────────┐
│  ‹ Back            Pay out                                     │
│                                                                │
│  ╭──────────────────────────────────────────────────────────╮  │
│  │  ┌──┐  Emily                            ╭──────────────╮ │  │
│  │  │🦊│  4 chores since Monday            │    18 kr     │ │  │
│  │  └──┘                                   ╰──────────────╯ │  │
│  │                                                          │  │
│  │      ⌄ Empty the dishwasher   Tue        12 kr           │  │
│  │        Make your bed          Wed         6 kr           │  │
│  │                                                          │  │
│  │                                        [ Handed over ]   │  │
│  ╰──────────────────────────────────────────────────────────╯  │
│  ╭──────────────────────────────────────────────────────────╮  │
│  │  ┌──┐  Oskar                            ╭──────────────╮ │  │
│  │  │🐻│  1 chore since Wednesday          │     4 kr     │ │  │
│  │  └──┘                                   ╰──────────────╯ │  │
│  │                                        [ Handed over ]   │  │
│  ╰──────────────────────────────────────────────────────────╯  │
│                                                                │
│  Paid this month                              214 kr           │
└────────────────────────────────────────────────────────────────┘
```

- **Grouped per member, one button per member.** Never one row per completion
  with its own button — a parent hands over one coin, not four.
- **The total is a `CoinAmount` in `'pending'` tone** (dashed gold outline). It
  becomes solid only in the history.
- **"Handed over"**, not "Pay" or "Mark as paid". The app is recording a physical
  act that already happened, and the wording should say so.
- **Expandable breakdown**, collapsed by default. The parent needs the number;
  the child needs the itemisation when she disputes it.
- **Undo lives for 10 seconds** in the toast that replaces the row. After that it
  is an event in the log and correcting it is a deliberate act.

### 3.7 Chore definition form

> ⚠️ **Rewritten 2026-08-10, and what it used to say is the point of the warning.**
> This section specified a **1–10 "HOW HARD IS IT?" difficulty picker**, with helper text reading
> *"a chore stops paying full price once a member's level climbs past this number"* and a live
> preview line that *"makes diminishing returns concrete"*.
>
> [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) abolished that
> mechanic. Difficulty and `UnlocksAt` are opposites, not two names for one thing: difficulty meant
> *this chore pays less as you outgrow it*; `UnlocksAt` means *this chore appears when you reach
> this level*, and a chore always pays exactly what its definition says. The model was corrected at
> once and the screens followed. **This document was not**, and it sat here instructing the next
> reader to build the abolished thing — which is exactly why D1's own Scope names the ladder as the
> decision most likely to be "helpfully" undone.
>
> Recorded rather than deleted. A withdrawn claim that simply vanishes teaches nobody.

Seven questions. One screen. No wizard. Every label below is the live string from
`Locales/en/parent.ts`; the form is `Chores/Catalog/DefineChoreDialog.tsx`.

```
┌───────────────────────────────────────────────────────────┐
│  New chore                                            ✕   │
├───────────────────────────────────────────────────────────┤
│  WHAT IS IT ABOUT?                           *            │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ The dishwasher                                      │  │
│  └─────────────────────────────────────────────────────┘  │
│  A thing, not an instruction. "The dishwasher", not       │
│  "Empty the dishwasher". Keep it short — it has to fit    │
│  on a card.                                               │
│                                                           │
│  WHAT KIND IS IT?                            *            │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ Oppdrag                                         ▾   │  │
│  └─────────────────────────────────────────────────────┘  │
│  A Plikt earns experience and never money. An Oppdrag     │
│  earns both.   ‹ then the chosen kind's own gloss ›       │
│                                                           │
│  WHICH LEVEL DOES IT UNLOCK AT?              *            │
│  ┌───────────────┐                                        │
│  │ 1             │                                        │
│  └───────────────┘                                        │
│  It appears on a member's board once they reach this      │
│  level. Level 1 means everyone sees it from the start.    │
│                                                           │
│  WHAT DOES IT PAY?           WHAT DOES IT GIVE?           │
│  ┌───────────────┐           ┌───────────────┐            │
│  │ 12         kr │           │ 30         xp │            │
│  └───────────────┘           └───────────────┘            │
│  Up to 500 kr.               Experience. Every chore      │
│                              gives some, whichever kind.  │
│                                                           │
│  WHICH DAYS?                                 *            │
│  ┌──┬──┬──┬──┬──┬──┬──┐                                   │
│  │M │T │W │T │F │S │S │                                   │
│  └──┴──┴──┴──┴──┴──┴──┘                                   │
│                                                           │
│  WHOSE IS IT?              HOW MANY OF THESE ARE THERE?   │
│  ┌───────────────┐         ┌────────────────────────────┐ │
│  │ Anyone     ▾  │         │ One each               ▾   │ │
│  └───────────────┘         └────────────────────────────┘ │
├───────────────────────────────────────────────────────────┤
│                                    [ Cancel ] [  Save  ]  │  ← sticky
└───────────────────────────────────────────────────────────┘
```

- **The unlock consequence is stated inline**, in words, under the field — and it describes a
  *reveal*, never a penalty. *"Level 1 means everyone sees it from the start"* is the sentence that
  stops a parent reading the field as a difficulty rating, which is the misreading this form has to
  survive.
- **Choosing Plikt does not disable the pay field — it replaces it.** A locked panel reading
  `🔒 0 kr` with *"A Plikt pays nothing. That is what makes it a Plikt."* takes its place. The
  reasoning is written at the call site: an input a parent can focus and type into, which then
  throws the value away, is a worse lie than a panel saying plainly there is nothing to type. The
  label stays so the form does not change shape under the cursor.
- **"What is it about?", not "What is it called?"**, and the hint is load-bearing. Parents type
  imperatives — *Empty the dishwasher*, *Make your bed* — and the app cannot rewrite them, so it
  changes what it invites instead. A board of nouns reads as an inventory of the day's things; a
  board of imperatives reads as a list of orders from somebody who is not in the room.
- **"How many of these are there?" sits beside the assignee**, because that is where a parent is
  already deciding whose work this is, and because it is a genuinely different question. A chore
  left open to anyone may still be one bed each.
- **Sticky footer**, so Save is reachable with a thumb on a phone with the keyboard up.
- Validation failures come from the backend `DefineValidator` and land under the field, already
  localized, in words a person can act on. Never re-derived in the browser.

**Two things the old mock had and the form does not.** The weekday shortcut row
(*Every day · School days · Weekend*) is still a good idea and the concepts already exist as named
`Weekdays` combinations — worth building. The live preview line is not, because the thing it
previewed no longer happens.

### 3.8 Household members (administrator)

The only surface allowed to be a table.

```
┌─────────────────────────────────────────────────────────────────────┐
│  Household                                        [ + Add member ]  │
├─────────────────────────────────────────────────────────────────────┤
│  MEMBER            ROLE            COLOUR      SIGN-IN CODE         │
│  ┌──┐ Emily        Child           ● grass     None      [ Change ] │
│  ┌──┐ Oskar        Child           ● sky       Four digits [Change] │
│  ┌──┐ Mum          Administrator   ● plum      Four digits [Change] │
│  ┌──┐ Dad          Parent          ● ocean     Four digits [Change] │
│                                                                     │
│  Exactly one administrator is required. Mum cannot be removed        │
│  or demoted until someone else is promoted.                          │
└─────────────────────────────────────────────────────────────────────┘
```

⚠️ **A mask was specified here and cannot be drawn.**
[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md) rules that a member may
legitimately have **no** credential, so there is nothing to mask for Emily; and its scope forbids
anything derived from the verifier reaching a screen at all — `MemberCredential` must never gain a
query method, which makes `••••` unrenderable by construction rather than merely unwise. The column
shows a two-state word taken from the `RequiresPin` boolean, and *Change* opens a sheet that can
also **remove** a code, as its own action rather than by emptying a box.

Add-member is a sheet with four fields: name, picture (the avatar grid), role, and an **optional**
sign-in code — a plain four-digit text field, not a keypad, not confirmed twice. A parent adding a
seven-year-old never touches it. Making the field optional in the form was not enough on its own;
`Add.Pin` had to become nullable in the command before the screen could stop demanding one.

The uniqueness constraint on display names is enforced by the kernel, and the
message says why in the terms the picker cares about: *"Someone in the household
already has that name"* — because two Emilys makes the member picker ambiguous at
exactly the moment it must not be.

---

## 4. Kiosk mode

The wall tablet is a different product from the phone, running the same code.

### 4.1 What is on an always-on display

The ambient board — **nobody signed in** — is the app's resting state, and it has
to be worth looking at without being touched:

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

Rules for the ambient state:

1. **It is the member picker.** Tapping a face signs that member straight in, or
   goes to her keypad if she has a code. There is no separate "sign in" step to
   discover — the resting screen *is* the entry point.
2. **Progress, not tasks.** It shows each member's level, XP bar and a count of
   what is left. It does **not** list anyone's chores: a shared always-on display
   that itemises what a specific child has failed to do is a public shaming
   device, and siblings will use it as one.
3. **`all done ✓` is celebrated, `2 left` is neutral.** Never red, never a
   warning tone, never a count of overdue items — and **not on her own board
   either.** [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) forbids a
   missed-or-overdue flag on any child-facing surface, so relocating it behind
   sign-in does not satisfy the rule, it just moves the thing the rule bans. A
   chore nobody did is reported to a parent, in person. The chore board's own
   statuses are `locked | done | due`, with no fourth.
4. **No streak "at risk" warnings on the shared board** — same reason.

⚠️ **Two open questions about the progress row, both unanswered by any decision.**

**What does a levels-off member's tile show?** [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)
settles that her level must not be displayed; it does not say what goes there instead. `Profile.For`
zeroes the value, so a tile drawn naively prints *"L1"* for her — a choice rendered as a deficit,
beside her siblings, on a screen the whole household walks past. `FamilyView` solves the signed-in
version with an explicit *Turned off* label, but that label on a shared always-on kitchen display is
a new design decision rather than a transcription of D11.

**And may this screen have that data at all?** `Profile.Everyone` is
`[Roles(Child, Parent, Administrator)]`, not `[AllowAnonymous]`, so the signed-out ambient board
cannot legally fetch per-member progress today. Publishing it anonymously is a security-shaped
product call, not an implementation detail — it would put every member's level on an unauthenticated
route on the household LAN. **Nothing in section 4.1's progress row exists yet**; the real resting
state is the member picker, which draws avatars and names only.
5. **One rotating panel**, bottom-right, cycling every 45 seconds between the
   date, the household's paid-this-month total, and nothing at all. It is the
   only moving element, and it exists as much for burn-in as for information.
6. **Sign-out is automatic**: 90 seconds of no touches returns to ambient. A
   child who walks away never leaves her account open for a sibling.

### 4.2 Burn-in avoidance

A wall tablet showing the same layout for four years will keep it. Four
independent measures, none of which is visible in normal use:

| Measure | Implementation |
|---|---|
| **Pixel drift** | `.home-kiosk-drift` — the whole board creeps around a 16 px box on a 15-minute cycle. Imperceptible while you look at it, decisive over years. |
| **Ambient dimming** | `data-ambient="dim"` after 3 minutes idle, `"asleep"` after 12. A fixed non-interactive black scrim on `html::after` at 42 % / 68 %, gated on `data-surface="kiosk"`. Idle-driven, not clock-driven — a kitchen at 07:15 in January is dark and at 21:00 in June is bright, so wall-clock rules are wrong half the year. It is a scrim rather than a CSS `filter` because a filter on an ancestor makes it the containing block for every `position: fixed` descendant and silently breaks sheets and toasts. |
| **No permanent high-contrast block** | The header is not a solid full-brightness bar. Avatars, XP bars and the level badge sit directly on the canvas, so no rectangle is ever lit at full luminance for hours. |
| **Rotating panel** | The bottom-right panel changes content every 45 seconds, which repaints the region that would otherwise be the most static. |

The screen is **never blanked**. The board's whole value is being readable from
across the room at a glance; going black would make it a switched-off appliance.
`asleep` dims — it does not sleep.

### 4.3 Kiosk sizing

Kiosk mode is `html[data-surface="kiosk"]`, which moves the root font size from
16 px to 20 px. Because the entire type scale is in `rem`, that rescales every
token at once — there is no parallel "kiosk" component tree, and no component has
to know which surface it is on beyond passing `variant='kiosk'` where the layout
genuinely differs.

A stored surface mode is **never overridden by viewport width**. A 10" wall tablet
and a 10" tablet held in a lap report the same viewport and need very different
type sizes; no media query can tell them apart. The household says which one this
device is, once, in settings, and nothing may second-guess it afterwards.

⚠️ **This section used to read "persisted, not derived from viewport width", full
stop, and the missing half was expensive.** Nothing was persisted until somebody
opened device settings, so the *first* answer on every device was `'phone'` —
which meant a laptop, and any tablet nobody had configured, drew the 38 rem phone
column with the rest of the window empty beside it. The app looked like a phone
app opened on the wrong machine, and the way out was a panel you had to know was
there. The sentence was written to protect the override and was read as forbidding
a default.

`surfaceModeFor(stored, viewportWidth)` in `Source/Varde/DesignSystem/surfaceMode.ts`
now settles both halves, and it is a pure function in a module of its own precisely
so it can be specified without a DOM — `useTheme.ts` boots the palette at import
time, so anything living there needs a browser standing by to test.

| Stored | Width | Draws |
|---|---|---|
| anything valid | any | **the stored value** — this row is the rule |
| nothing | ≥ 1100 px | `desktop` |
| nothing | < 1100 px | `phone` |

**`'kiosk'` is never guessed.** It carries a 20 px root and a board that must not
scroll, and "this screen is furniture" is exactly the claim a measurement cannot
make. It stays something the household turns on deliberately — which is also why
1280 px, the wall tablet's own width, must keep resolving to `desktop` for an
unconfigured device and to `kiosk` for a configured one.

The boundary errs small on purpose: below it the phone layout is merely roomy,
above it the desktop layout is the only one that uses the window.

---

## 5. Accessibility and child readability

These are floors, not guidelines. A change that breaks one of them is a
regression.

### 5.1 Type

| Rule | Value |
|---|---|
| Smallest text on a **child** surface | `text-home-body-s` — **16 px** |
| Default body | `text-home-body` — **18 px** |
| Chore title (phone / kiosk) | `text-home-title-s` (24 px) / `text-home-title-m` (30 px) |
| `text-home-caption` (14 px) | **parent/admin chrome only** — never on a child surface |
| Line height | never below 1.4 for body copy |
| Line length | capped at ~34 rem for prose |

No text is centred over more than two lines. No text is uppercase except
uppercase field labels on parent surfaces, which a child never reads.

### 5.2 Touch targets

| Token | Size | Used for |
|---|---|---|
| `tap` | **44 px** | WCAG 2.2 AA floor. Adult chrome, admin tables. Nothing in Varde is smaller. |
| `tap-child` | **64 px** | A seven-year-old's index fingertip plus aiming error. Every control on a child surface. |
| `tap-kiosk` | **110 px** | Arm's length, standing, possibly with wet hands. Keypad keys, kiosk buttons. |

⚠️ **The first two are `rem` at a 16 px root and are correct as written; `tap-kiosk` is the same
`5.5rem` at the kiosk's 20 px root, so it renders 110 px and this table said 88.** Same error as the
card figure above, same cause. **When a token is `rem`, state the root** — `tap` and `tap-child` only
happen to be right because `desktop` and `phone` both set 16 px.

⚠️ **The gap figures in this section are *not* corrected, and the reason is worth recording.** The
keypad's spacing is a Tailwind `gap-*` utility rather than a `--spacing-tap*` token, so the
rem-at-the-wrong-root arithmetic that settles the key size **does not transfer to it**. The
coordinator making this correction changed "16 px gaps" to "20 px" by scaling it alongside the keys,
then reverted it on finding no evidence — the two numbers sit in the same sentence and come from
different mechanisms. **A correction that generalises from one verified figure to its neighbour is
the same unverified claim it was sent to fix.** The gaps remain **unmeasured**, which is the honest
label; they are not thereby confirmed.

Spacing between adjacent targets is at least 8 px, 16 px on the keypad. The
`Button` primitive has no size below 44 px — density is bought with layout, never
with target size.

### 5.3 Reading level and labelling

- **Icon first, word second.** Every child-surface control has a glyph and a
  word, in that visual order.
- **Vocabulary ceiling: ~6-year-old.** "Boss level", not "advanced". "Waiting",
  not "pending". "Handed over", not "reconciled".
- **No sentence longer than eight words** on a child surface.
- **Numbers over words wherever possible**: `+18 xp` beats "you earned eighteen
  experience points".
- **No idioms, no metaphors, no jokes that depend on reading.** Celebration is
  carried by motion and colour, which need no vocabulary.

### 5.4 Colour

- **Colour is never the only signal.** Every status tone ships with a distinct
  icon shape *and* a distinct card fill:

  | Status | Icon | Fill | Extra |
  |---|---|---|---|
  | due | hollow circle | surface | — |
  | done | tick | green tint | title struck through |
  | overdue | bell | orange tint | — |
  | locked | padlock | grey tint | dimmed reward |

  Remove all colour and the board still parses. That is the test.

- **Member identity colours** are adapted from the **Okabe–Ito** palette, which is
  built to stay mutually distinguishable under protanopia, deuteranopia and
  tritanopia. Adjacent hues also differ in lightness, so a greyscale rendering
  separates them. And a member is *always* drawn as avatar + name + colour, so
  the colour is the third signal, never the first.

- **Contrast**: all body text meets WCAG AA (4.5:1) against its surface in both
  themes; `--home-text-tertiary` is the floor and is checked at 4.6:1. Large text
  and non-text UI meet 3:1.

### 5.5 Keyboard, screen reader, and switch access

- One focus treatment app-wide: `.home-focus-ring`, a 4 px high-contrast ring. It
  is never removed, never replaced, and is deliberately larger than a typical B2B
  ring because keyboard and switch access is the accessibility fallback for the
  child.
- A skip link (`.home-skip-link`) jumps past the household header to the board.
- The PIN keypad accepts the physical number row, Backspace and Escape.
- Every icon-only control carries a real label (`IconButton` makes `label`
  required — it is not optional).
- The XP bar is a real `role="progressbar"` with a spoken label
  (*"62 % of the way to level 7"*), not a decorative div.
- Chore cards announce the consequence, not just the name: *"Mark Make your bed
  as done. 18 experience and 6 kroner."*
- PIN entry announces digit count politely (`aria-live="polite"`); PIN failure
  announces assertively (`role="alert"`).

### 5.6 Motion sensitivity

`prefers-reduced-motion: reduce` collapses every animation to ~1 ms globally and
disables the kiosk drift. **Nothing is lost**: every celebration carries its
information in the resulting *state* (the card is green and struck through, the
bar is longer, the level number is higher), and the motion only draws attention
to a change that is already legible.

---

## 6. Motion and celebration

The design brief is: **the reward must be felt, and it must never be in the way.**

The failure mode to avoid is the one every gamified child's app falls into — a
full-screen confetti modal with a "Continue" button, which turns three chores into
three interruptions and trains a child to tap through the reward to get back to
work.

### 6.1 Principles

1. **Nothing blocks.** No celebration takes a modal, an overlay, or the pointer.
   The next chore card is tappable during every animation in this section.
2. **Everything animates transform and opacity only.** No layout animation, so a
   celebration cannot reflow the board under a finger that is already moving.
3. **Under half a second for the common case.** A completion is a punctuation
   mark, not an event.
4. **Escalation is earned.** A chore completion is small. A level-up is bigger. A
   perfect day is bigger still. If everything celebrates equally, nothing does.
5. **The app makes no sound at all**, and that is now a decision rather than a gap —
   [D19](../Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md). ⚠️ This line
   read *"sound is opt-in and off by default"*, which described a setting that has
   never existed: there is no audio anywhere in the tree and no `Sound` dimension on
   `MemberPreferences`. The instinct underneath it was right and is why D19 goes
   further — a kitchen tablet that chimes when anyone does anything gets muted
   permanently within a week, taking any useful sound with it. **Reading the board
   aloud on request is a separate machine** and is not governed by this rule.

### 6.2 Chore completed — the 480 ms sequence

```
 0 ms   tap lands
        └─ card scales to 0.97 (--home-duration-instant, 90 ms)
           This is the ONLY feedback that has to be instant. It happens before
           the command is sent, on press, not on response.

 0 ms   optimistic paint: the status disc turns green, the tick draws itself
        (animate-home-check, 320 ms, stroke-dashoffset)

 60 ms  disc pops (animate-home-pop, 420 ms, spring easing, overshoot to 1.04)

 80 ms  "+18 xp" floats up from the card centre and fades
        (animate-home-rise, 900 ms) — decorative only; the number is already
        recorded in the card and in the header

120 ms  XP bar animates its width to the new value
        (--home-duration-celebrate, 420 ms, ease-home-out)
        The bar is what she watches. It is the last thing to move, so the eye
        travels card → header.

480 ms  card title strikes through, card fill turns to done-soft, card
        re-orders to the bottom of the list under "Done today"
        (position transition, 320 ms — the ONLY layout motion, and it happens
        after every interactive beat has finished)
```

If the command fails, the card reverts with `animate-home-shake` and a toast
explains why. It never silently vanishes — a chore that disappears and reappears
is worse than one that never moved.

### 6.3 Level up — the second beat

A level-up is deliberately staged **after** the completion, so the child sees the
cause before the effect:

```
  0 ms  the normal completion sequence runs in full, unmodified

420 ms  XP bar reaches 100 % and holds for 200 ms
        (the pause is the whole trick — it is what makes the fill read as
         "arriving" rather than "clipping")

620 ms  level badge flips: number changes, badge pops
        (animate-home-pop, 420 ms) and its gold ring gains shadow-home-pop

620 ms  XP bar empties to 0 % in 160 ms and refills to the new fraction over
        420 ms

800 ms  a single line under the header: "Level 7!" — 24 px, gold, fades in and
        out over 1.4 s (--home-duration-linger)

2.2 s   everything is back to resting state
```

No modal. No confetti canvas. No "Continue" button. The child can tap the next
chore at any point in that timeline and the celebration simply keeps running
behind the new interaction.

### 6.4 The other three moments

| Moment | Treatment |
|---|---|
| **Last chore of the day done** | The board's empty state changes to the `'celebrate'` tone: a large green sparkle, "All done!", and the day's totals. This is not a "no items" state — an empty board at 17:00 is the best outcome the app has, and rendering it grey would throw it away. |
| **Streak continues** | The flame gets its slow 1.8 s idle animation (`animate-home-flame`) and the number ticks up. That is all — and only for a member who switched the streak on, since D11 defaults it off. ⚠️ The "drawn with restraint" rationale below is D11's *rejected* answer, kept only as history: restraint cannot fix it, because the problem is structural rather than presentational. The switch is the fix; the restraint is what it looks like once you have chosen to play. |
| **Streak broken** | **Nothing.** No announcement, no mourning, no animation. The flame is simply cold the next morning. The app never tells a seven-year-old she failed. |

### 6.5 Anti-patterns, explicitly

- ✗ Full-screen confetti / a celebration modal with a dismiss button
- ✗ Sound on by default
- ✗ Any animation that moves a tap target the user is aiming at
- ✗ Celebrating on the shared kiosk board when nobody is signed in
- ✗ Comparative celebration ("you beat Oskar!")
- ✗ Loss framing of any kind — "you lost your streak", "3 chores overdue!"

---

## 7. Implementation notes

### Where things live

```
Source/Varde/
  DesignSystem/
    tokens.css                 the whole visual language, light + dark
    homePtPreset.ts            PrimeReact unstyled pass-through preset
    HomeComponentsProvider.tsx unstyled + pt + ripple
    useTheme.ts                data-theme / data-surface / data-ambient + the
                               --p-* / --cratis-* variable bridge
  Components/
    index.ts                   the single barrel
    cn.ts, homeTwMergeTokens.ts, memberColors.ts, styles.ts
    Avatar, AvatarPicker, Button, Card, Chip, ChoreCard, CoinAmount, Difficulty,
    EmptyState, Field, Icon, LanguageToggle, LevelBadge, NumberInput, PageHeader,
    PageShell, PinKeypad, PlainList, ProgressDots, Select, Sheet, StreakFlame,
    TextArea, TextInput, TickRow, Toggle, Toolbar, WeekdayToggle, XpBar
    CommandForm/               asCommandFormField wrappers
  AppShell.tsx  appShellState.ts       the parent shell, /parent/*
  HouseShell.tsx  houseShellState.ts   the household shell, /house/* — D13
  Locales/                     en/ and no/, one file per module
  .frontend/
    index.html                 ⚠ the inline @layer statement is load-bearing
    index.css, index.tsx, App.tsx, vite.config.ts, tsconfig.json
```

The `home` in `homePtPreset.ts`, `HomeComponentsProvider.tsx` and `homeTwMergeTokens.ts` is the
token prefix, not the old product name — see the note at the top of this file.

Feature screens are **not** here. They live beside the backend slice they belong
to — `Chores/Board/BoardPage.tsx`, `Household/Members/…` — and are written by the
slice that owns them. Every module now has one; the routing table for both shells is in
`appShellState.ts` and `houseShellState.ts`, each with its own `for_*ShellState/` specs.

### The typeface

**Lexend** (SIL OFL 1.1), self-hosted as a single variable woff2. Chosen because
it is designed specifically to raise reading proficiency in developing readers:
open apertures, unambiguous `l` / `I` / `1`, generous default tracking. Varde's
playfulness comes from colour, radius, scale and motion — spending a
seven-year-old's reading speed on a decorative typeface would be the wrong trade.

The binary is **still not committed** — checked 2026-08-10, `Source/Varde/.frontend/fonts/` does not
exist, so the stack is running on `system-ui` today. To add it:

1. Download the variable font from <https://github.com/googlefonts/lexend>
   (`fonts/variable/Lexend[wght].ttf`) or from Google Fonts.
2. Convert to woff2 (`woff2_compress`, or `fonttools ttLib.woff2 compress`).
3. Save it as `Source/Varde/.frontend/fonts/Lexend-Variable.woff2`.
4. Copy the OFL licence alongside it as `fonts/LICENSE.txt`.

Self-hosted rather than CDN-loaded so the app renders correctly with no internet
at all — the normal condition for a household server — and so no family member's
IP leaks to a third party every time the kitchen tablet wakes up. Until the binary
is present the stack falls through to `system-ui`; nothing else in the design
depends on the typeface.

### Things that are load-bearing and look like they are not

- The inline `<style>@layer …;</style>` in `index.html`. Move it into `index.css`
  and the Tailwind Vite plugin re-orders `primereact` to the lowest priority,
  after which preflight wipes every widget in the app.
- `min-h-0` on the dialog's scrolling `content` slot. Without it a flex child's
  default `min-height: auto` refuses to shrink below its content, the clamp is
  defeated, and a tall dialog's confirm button becomes unreachable — while the
  source reads perfectly correct.
- The `ripple` slot being hidden. Under `unstyled` the ink span loses
  `position: absolute` and inflates its host to roughly three times its height.
- `homeTwMergeTokens.ts`. Without it `text-home-body` is classified as a text
  *colour*, and merging it after `text-home-primary-on` drops the colour — a
  primary button with an invisible label.
- The literal `./*.ts` entries in the host `tsconfig.json` `include`. A wildcard
  segment never matches a dot-directory, so without them `App.tsx` and
  `index.tsx` are in no `tsc` program at all and type errors in them compile
  clean.
