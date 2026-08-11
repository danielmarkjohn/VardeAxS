# Can everyone in this household actually use it?

An accessibility and readability audit of Varde at commit `16c6a6d`, read against
[`Planning/design/UX.md`](../design/UX.md) §5, [`Planning/design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md),
[`.ai/rules/react.md`](../../.ai/rules/react.md) and [`.ai/rules/localization.md`](../../.ai/rules/localization.md).

## What this is, and what it is not

**Nothing in this report was verified by execution or observation.** No build was run, no test suite,
no linter, no browser, no screen reader, no real device, no colour-blindness simulator, and no
person. Every number here is *computed from source* — parsed out of `tokens.css`, `Button.tsx` and
the locale trees with a script — or *reasoned from source*, and the two are marked apart throughout:

- **Measured** — a ratio computed from the hex values, a size computed from the token and the root
  font size, a LIX score computed from the actual Norwegian string. These are arithmetic on text
  that is in the repository, and they are as good as the parse.
- **Inferred** — a claim about what a browser or an assistive technology will do with that source.
  Marked ⓘ. These are the ones to distrust.

Contrast ratios follow WCAG 2.x relative luminance (sRGB, the `0.2126R + 0.7152G + 0.0722B` form with
the 0.04045 piecewise transfer). Translucent tokens — every `soft` in the dark theme — are composited
over the surface a component actually paints them on before the ratio is taken.

---

## 0. The short answer

The design intent in this repository is unusually good. `UX.md` §5 and `NEURODIVERGENCE.md` are
better than most commercial accessibility specifications, and large parts of the implementation
genuinely honour them: `IconButton.label` is type-enforced and every icon-only control in the tree
has a name; «Ikke i dag» is built and reachable; the routine runner is one of the most careful
child-facing screens I have read; the Norwegian child strings are declarative and short; draft
persistence survives an interruption in six forms.

The failures are not failures of intent. They are three shapes, repeated:

1. **A floor asserted against one surface and used on five.** `--home-text-tertiary` really is
   4.63:1 — against `#FFFFFF`, and nowhere else it is used.
2. **A decision landed in the model with no way in.** Nine of the twelve member preferences
   `Preferences.cs` defines — including *every* sensory one — have a validated command, a generated
   proxy, a round-tripped read model, and no control and no consumer.
3. **A child surface built in adult chrome.** `/house/*` exists because D13 said a seven-year-old
   must be able to reach the family's week. It is drawn at 44 px targets and 14 px type.

And one thing is simply broken: **the typeface the whole design is predicated on does not load.**

---

## 1. Contrast, measured

All 270 pairings were computed for both themes. 57 fell below their threshold. The ones that follow
are the ones a component actually paints; the full matrix behind them is arithmetic and reproducible
from `tokens.css` alone.

### 1.1 The headline: `--home-text-tertiary` meets AA on exactly one surface

[`tokens.css:376`](../../Source/Varde/DesignSystem/tokens.css) carries the comment
`/* 4.6:1 on --home-surface — the floor */`, and [`UX.md` §5.4](../design/UX.md) states *"all body
text meets WCAG AA (4.5:1) against its surface in both themes; `--home-text-tertiary` is the floor
and is checked at 4.6:1."*

The comment is true. The §5.4 claim is not. `#6B7492` is 4.63:1 on `#FFFFFF` and below 4.5:1 on
**every other background it is used against in the light theme**:

| `text-home-text-tertiary` on | light | dark |
|---|---|---|
| `--home-surface` (`#FFFFFF`) | **4.63** ✓ | 6.00 ✓ |
| `--home-canvas` (`#F4F6FC`) — the page background | **4.28** ✗ | 6.79 ✓ |
| `--home-subtle` (`#EBEFF9`) | **4.02** ✗ | 5.26 ✓ |
| `--home-muted` (`#DCE2F1`) | **3.57** ✗ | **4.35** ✗ |
| `--home-done-soft` | **4.12** ✗ | 4.91 ✓ |
| `--home-locked-soft` | **4.06** ✗ | 4.99 ✓ |
| `--home-overdue-soft` | **4.03** ✗ | 5.04 ✓ |
| `--home-due-soft` | **4.01** ✗ | 4.98 ✓ |
| `--home-primary-50` | **4.08** ✗ | 5.28 ✓ |

The token is used **68 times**. Concretely, in the light theme, on a child surface:

- [`BoardView.tsx:358`](../../Source/Varde/Chores/Board/BoardView.tsx) — the `─── Gjort i dag ───`
  and `─── Kommer snart ───` divider labels, `text-home-body-s font-bold text-home-text-tertiary`,
  sitting directly on `--home-canvas`. **4.28:1.**
- [`TickRow.tsx:126`](../../Source/Varde/Components/TickRow.tsx) — a **ticked** routine step or
  shopping-list item: `text-home-text-tertiary line-through` on `bg-home-done-soft`. **4.12:1**, and
  struck through on top of that.
- [`TickRow.tsx:135`](../../Source/Varde/Components/TickRow.tsx) — the `detail` second line, same
  colour, on surface (4.63 ✓) or on done-soft (**4.12** ✗).
- [`ChoreCard.tsx:274`](../../Source/Varde/Components/ChoreCard.tsx) — `CoinAmount tone='muted'`
  resolves to `text-home-text-tertiary` ([`CoinAmount.tsx:56`](../../Source/Varde/Components/CoinAmount.tsx)),
  drawn on a done card (**4.12**) or a locked card (**4.06**).
- [`UnlockMeter.tsx:139`](../../Source/Varde/Components/UnlockMeter.tsx) — the `dimmed` label, same
  two backgrounds, same two numbers.
- [`styles.ts:37`](../../Source/Varde/Components/styles.ts) and `:40` — `fieldLabel` and `helperText`,
  every form in the app.

**The cheapest correct fix is to darken the token, not to move it.** Taking `--home-text-tertiary`
from `#6B7492` to roughly `#5F6884` clears 4.5:1 on canvas, subtle and all four soft tints at once
and costs nothing else; `--home-muted` at 3.57 needs either a darker ink again or for the token to
stop being used as a text background. The dark theme needs only the `muted` case fixed (4.35).

### 1.2 The XP bar carries no information for a low-vision reader in the light theme

[`XpBar.tsx:96`](../../Source/Varde/Components/XpBar.tsx) fills
`bg-linear-to-r from-home-xp-from to-home-xp-to` inside a track of `bg-home-xp-track`.

| light theme | ratio | needs |
|---|---|---|
| `--home-xp-from` `#FFC93D` vs `--home-xp-track` `#E2E7F5` | **1.24** | 3.0 (WCAG 1.4.11, graphical object) |
| `--home-xp-to` `#FF8A3D` vs the same track | **1.90** | 3.0 |

Dark is fine (9.65 / 6.56). This is the component `XpBar.tsx:52` calls *"the single most-looked-at
element in the app and the reason the whole thing works: a seven-year-old cannot read 'you have 340
of 500 experience', but she can see a bar that is two thirds full."* In the daytime palette, at
1.24:1, she can see a bar that is two thirds full only if her vision is good. The `role='progressbar'`
label covers assistive technology; it does not cover low vision, which is the population the bar was
designed *for*.

Same class of failure, same theme:

| graphical object | file | light | dark |
|---|---|---|---|
| Savings bar fill `coin-fill` on `muted` track | [`ShowcasePage.tsx:214-218`](../../Source/Varde/Rewards/Showcase/ShowcasePage.tsx) | **1.67** ✗ | 7.52 ✓ |
| `UnlockMeter` filled bar `primary-400` on `muted` | [`UnlockMeter.tsx:127-129`](../../Source/Varde/Components/UnlockMeter.tsx) | **2.91** ✗ | **2.21** ✗ |
| `UnlockMeter` dimmed bar `locked-fill` on `muted` | same | **2.91** ✗ | **2.71** ✗ |
| `TickRow` unticked circle `border-strong` on surface | [`TickRow.tsx:113`](../../Source/Varde/Components/TickRow.tsx) | **1.98** ✗ | **2.73** ✗ |
| `ProgressDots` unfilled ring `border-strong` on canvas | [`ProgressDots.tsx:53`](../../Source/Varde/Components/ProgressDots.tsx) | **1.83** ✗ | 3.09 ✓ |
| `PinKeypad` empty dot border on canvas | [`PinKeypad.tsx:129`](../../Source/Varde/Components/PinKeypad.tsx) | **1.83** ✗ | 3.09 ✓ |

The `TickRow` one is the sharpest of these: `text-home-border-strong` is the **"not done yet"**
glyph on the routine runner and the shopping list, at 1.98:1 in light. The ticked state at 3.20:1
scrapes over. So the unticked state — the one that means *there is still work here* — is the less
visible of the two.

### 1.3 Text on solid fills

| pairing | used by | light | dark |
|---|---|---|---|
| `text-inverse` on `done-fill` | `Button variant='success'` ([`Button.tsx:48`](../../Source/Varde/Components/Button.tsx)), used at [`TaskBoardView.tsx:169`](../../Source/Varde/Planning/Tasks/Board/TaskBoardView.tsx) | **3.60** ✗ | 7.71 ✓ |
| `text-inverse` on `overdue-fill` | `Button variant='danger'`, used at [`EventDetailView.tsx:187`](../../Source/Varde/Calendar/Events/Detail/EventDetailView.tsx) and [`PlannedEntrySheet.tsx:86`](../../Source/Varde/Kitchen/PlannedEntrySheet.tsx) | **4.30** ✗ | 6.31 ✓ |
| `text-inverse` on `locked-fill` | `bg-home-locked-fill` | **3.77** ✗ | **4.23** ✗ |
| `primary-on` on `primary-400` | `bg-home-primary-400` | **3.78** ✗ | **3.36** ✗ |
| `primary-500` as text on surface | [`AvatarPicker.tsx:143`](../../Source/Varde/Components/AvatarPicker.tsx) | 5.37 ✓ | **4.33** ✗ |
| `member-grass-on` on `member-grass-fill` | `memberColorClasses.grass` | **3.42** ✗ | 6.97 ✓ |
| `member-flame-on` on `member-flame-fill` | `memberColorClasses.flame` | **3.87** ✗ | 6.13 ✓ |

**The `danger` and `success` buttons are the ones that matter**, and how much depends on the size
prop: at `sm`/`md` the label is 16/18 px semibold, which is *not* WCAG large text (the threshold is
18.66 px bold or 24 px), so 4.5:1 applies and both fail in the light theme. At `lg` and above they
clear the 3:1 large-text bar. Both current call sites use the default `md`.

The `member-*-on` failures are latent: `Avatar` draws its fallback initial as `colors.ink` on
`colors.soft` ([`Avatar.tsx:116`](../../Source/Varde/Components/Avatar.tsx)), not `on` on `fill`, and
nothing else in the tree uses the `on`/`fill` combination for text. The token pair is wrong; nothing
paints it yet.

### 1.4 Member identity rings vanish in the light theme

`Avatar` draws its ring as `ring-home-member-<hue>-fill` with `ring-offset-home-canvas`
([`Avatar.tsx:99-105`](../../Source/Varde/Components/Avatar.tsx)). So the ring is a graphical object
against `--home-canvas`:

| hue | fill vs canvas (light) | fill vs canvas (dark) |
|---|---|---|
| honey `#E9C46A` | **1.55** ✗ | 12.44 ✓ |
| sun `#E69F00` | **2.08** ✗ | 9.77 ✓ |
| sky `#56B4E9` | **2.14** ✗ | 9.37 ✓ |
| berry `#CC79A7` | **2.83** ✗ | 7.91 ✓ |
| grass, flame, ocean, plum | 3.17 – 5.56 ✓ | ✓ |

The Okabe–Ito palette is genuinely colour-blind-safe on *hue separation*; it was not built for
contrast against a near-white ground, and four of the eight do not clear 3:1 there.
`memberColors.ts:14-23` argues correctly that colour is never the only signal — avatar picture and
name are always present — so no information is lost. But the honey ring at 1.55:1 against the daytime
canvas is, functionally, not drawn. A household whose fourth-through-eighth members get sun, berry
and honey will find their identity colour works at night and not at breakfast.

The `ink` role is fine everywhere: 4.87 – 9.15 in light, 5.72 – 14.04 in dark, all pass.

### 1.5 Disabled and dimmed states

WCAG 1.4.3 exempts *"inactive user interface components"*, so none of these is a conformance failure.
They are listed because "greyed out" is exactly what a person on a bad day cannot read, and because
two of them are not disabled states at all.

| state | file | light | dark |
|---|---|---|---|
| `Button` disabled, `primary` label on `primary-500` at `opacity-50` | [`Button.tsx:99`](../../Source/Varde/Components/Button.tsx) | 1.54 | 1.50 |
| `Button` disabled, `secondary` label on surface | same | 3.15 | 4.85 |
| `PinKeypad` key disabled at `opacity-40` | [`PinKeypad.tsx:103`](../../Source/Varde/Components/PinKeypad.tsx) | 2.40 | 3.58 |
| `TextInput` disabled placeholder at `opacity-70` | [`TextInput.tsx:60`](../../Source/Varde/Components/TextInput.tsx) | 2.50 | 3.55 |
| **`StreakFlame` `atRisk` at `opacity-70`** | [`StreakFlame.tsx:74`](../../Source/Varde/Components/StreakFlame.tsx) | **3.11** | 5.01 |
| **`LevelBadge` "NIVÅ" caption at `opacity-80`** | [`LevelBadge.tsx:81`](../../Source/Varde/Components/LevelBadge.tsx) | **3.00** | **2.86** |

The last two are not disabled controls. `LevelBadge`'s caption is a permanently-rendered 14 px
uppercase word at `tracking-[0.12em]` and `opacity-80`, sitting at 3.00:1 in light and 2.86:1 in
dark — it is the smallest, tightest-tracked, lowest-contrast text in the product, on the child's
medal. `StreakFlame atRisk` dims the whole pill to 3.11:1 at the exact moment it is trying to say
something.

`PinKeypad`'s keys go to `opacity-40` the moment the fourth digit lands — so the entire keypad drops
to 2.40:1 during the round trip. ⓘ Inferred: the `.home-shake` and the `role='alert'` do the real
work on failure, so this is cosmetic rather than a trap.

### 1.6 What the corpus gets wrong about its own numbers

- **[`UX.md` §5.4](../design/UX.md): "all body text meets WCAG AA (4.5:1) against its surface in both
  themes."** Measurably false in the light theme for every `text-tertiary` pairing except surface,
  and false in both themes for `text-tertiary` on `muted`. §1.1 above.
- **[`UX.md` §5.4](../design/UX.md): "Large text and non-text UI meet 3:1."** Measurably false for
  the XP bar fill (1.24), the savings bar (1.67), the unlock meter bars (2.91/2.21), the `TickRow`
  unticked mark (1.98), and four of eight member rings. §1.2, §1.4.
- **[`tokens.css:119`](../../Source/Varde/DesignSystem/tokens.css) and [`UX.md` §5.2](../design/UX.md):
  "`tap` 44px — WCAG 2.2 AA minimum."** Wrong criterion. WCAG 2.2 SC 2.5.8 *Target Size (Minimum)* is
  Level AA and asks for **24 × 24 CSS px**; 44 × 44 is SC 2.5.5 *Target Size (Enhanced)*, Level
  **AAA** ([W3C, via wcag22aa.org](https://wcag22aa.org/new-criteria/target-size/)). The project's
  floor is nearly twice what AA requires, which is right for this household — it just is not what
  the label says, and the mislabelling makes 44 px look like a hard floor somebody else set rather
  than a choice this project made.
- Card and container boundaries fail 3:1 across the board (`border-default` on surface 1.40/1.63;
  `done-border` on `done-soft` 1.32/1.72; a `done-soft` card against canvas 1.04/1.20). ⓘ Whether
  this is a 1.4.11 failure is an interpretation call: the criterion covers the visual information
  *required to identify* a control, and a `ChoreCard` is identifiable by its content. I would not
  raise it as a conformance defect, but a chore card whose entire separation from the page is a
  1.08:1 fill plus a shadow is worth knowing about.

---

## 2. Reading level, in Norwegian

### 2.1 The measurement

Norwegian readability is conventionally scored with **LIX** (Björnsson 1968):
`LIX = words/sentence + (words over 6 characters / words × 100)`. The bands in Scandinavian use are
`<25` very easy — children's books; `25–34` easy; `35–44` medium; `45+` hard. A Norwegian
second-year reader (7 years, 2. trinn) is at the bottom of the first band.

Computed over **72 child-facing strings** from `Locales/no/{chores,identity,progression,rewards,routines,common,app,household}.ts`,
with `{placeholders}` counted as one short word:

| | value |
|---|---|
| words | 347 |
| sentences | 31 |
| **words per sentence** | **11.2** |
| long words (>6 chars) | 30 = **8.6 %** |
| **corpus LIX** | **19.8** |

**19.8 is comfortably inside "very easy".** The 8.6 % long-word rate is the reason — Norwegian is a
compounding language and 8.6 % is genuinely low, achieved by consistently choosing the short word:
«tall» not «siffer» ([`identity.ts:5`](../../Source/Varde/Locales/no/identity.ts) says so
explicitly), «gjort» not «fullført», «rekke» not «sammenhengende dager».

Per-string LIX is a noisy statistic on a two-word label (a single long word in a one-word string
scores 101), so the useful cut is the second one:

### 2.2 The eight-word ceiling, and who breaks it

[`UX.md` §5.3](../design/UX.md): *"No sentence longer than eight words on a child surface."*
Eight of the 72 strings exceed it:

| words/sentence | key | string |
|---|---|---|
| **15** | `rewards.kind.cash.gloss` | «mynter i handa — verdt det du har tjent så langt, så den har ingen pris» |
| **13** | `chores.kind.oppdrag.gloss` | «ekstra arbeid du kan velge å ta — det gir både erfaring og lommepenger» |
| **12** | `app.house.gate.signedOut.description` | «Trykk på bildet ditt for å se hva som skjer i huset.» |
| **11** | `household.preferences.hint` | «Ingenting her endrer hva noen har tjent eller har til gode.» |
| **10** | `chores.kind.plikt.gloss` | «noe alle i huset gjør — den gir erfaring, aldri penger» |
| **10** | `rewards.kind.experience.gloss` | «noe dere gjør sammen, som filmkveld eller å velge middag» |
| **10** | `household.preferences.levels.description` | «Når dette er av, er alle oppgaver åpne for meg.» |
| **9** | `rewards.kind.savingsGoal.gloss` | «noe du sparer til, som regel over flere uker» |

**Five of the eight are glosses**, and that is not an accident — a gloss is by construction a
definition, and a definition is a subordinate clause. The brief is right that `Plikt` and `Oppdrag`
staying untranslated is decided; *how they are introduced* is what is in scope, and this is it.

Two of them are the worst offenders in the corpus:

- **`rewards.kind.cash.gloss`** — «mynter i handa — verdt det du har tjent så langt, så den har ingen
  pris». Fifteen words, two subordinate clauses joined by an em dash, and a conceptual inversion — a
  thing that *has no price* because it *is worth what you earned* is a genuinely hard idea, phrased
  in the abstract, for a seven-year-old. The LIX is low (15.0, no long words) which is exactly why
  LIX alone is not enough: every word is easy and the sentence is not.
- **`chores.kind.oppdrag.gloss`** — thirteen words, and it is the very first thing a child reads
  about the most consequential distinction in the model.

⚠ `NEURODIVERGENCE.md` §4.8 already rules on this — *"Plikt / oppdrag — **keep**, change one word …
the gloss is a demand"* — and §8 lists «Declarative phrasing throughout» at **high confidence on
direction, low on the specific Norwegian strings**, with the note that *"every NO string here should
be read out loud by an adult in the household before it ships."* I am measuring, not listening. Take
the word counts as fact and the tone judgements as a prompt for the native ear §8 asks for.

### 2.3 What is genuinely well done

Worth naming, because it is rarer than the defects:

- **The whole child board is under the ceiling.** «Tavla er tom for i dag.» (6), «Ingenting står på
  tavla i dag.» (6), «Det gikk ikke. Prøv en gang til.» (3.5 w/s), «Ikke i dag» (3).
- **The declarative rule is actually held.** [`chores.ts:31`](../../Source/Varde/Locales/no/chores.ts)
  documents why the chore card's spoken name is «{title}. Ikke gjort ennå.» rather than «Kryss av …
  som gjort» — the imperative was removed on purpose. Same at
  [`routines.ts:8-14`](../../Source/Varde/Locales/no/routines.ts), which restates the four §3.1 rules
  at the top of the file and then obeys them: the undo control is «Ikke gjort likevel», not «Sett den
  tilbake».
- **Singulars are written by hand** rather than pluralised by rule — `oneLevelToGo`, `oneRemaining`,
  `confirmOne` — so nothing ever reads «1 nivåer».
- **`unlockLabel`** ([`UnlockMeter.tsx:39-48`](../../Source/Varde/Components/UnlockMeter.tsx)) replaces
  "level 7" with «Åpner midtveis» on the child card, keeping the number only in the accessible name.
  This is the §3.1 and §4.12 recommendations implemented together, and it is good work.

### 2.4 One thing the reading level cannot fix

⚠ **The chore card's accessible name never says what the button does.** A blind child hears the
button role from her screen reader and then «Re sengen. Ikke gjort ennå. 18 erfaring.» — a
*description of state*. The button beside it announces «Re sengen. Ikke i dag.» Neither names its
action, and the two are distinguished only by the second one being idiomatic enough to read as a
refusal.

This is the declarative-phrasing rule (§3.1: no imperatives) colliding with the one channel where the
imperative *is* the information. [`chores.ts:29-31`](../../Source/Varde/Locales/no/chores.ts) shows
the decision was made deliberately and with the screen reader in mind. I think it is the wrong
trade in this one place, and I hold that weakly: the fix is not «Kryss av» but something that names
the outcome without commanding — «{title}. 18 erfaring. Gjøres nå.» is one shape. Voice control is
fine either way; both labels contain their visible text.

---

## 3. Touch targets, measured

### 3.1 What the tokens actually render

All targets are `rem`-expressed, so they scale with `html { font-size }`, which
[`tokens.css:656-668`](../../Source/Varde/DesignSystem/tokens.css) sets per `data-surface`. One CSS
px is 25.4/96 mm by definition.

| token | rem | phone/desktop (16 px root) | kiosk (20 px root) |
|---|---|---|---|
| `tap` | 2.75 | 44 px = **11.6 mm** | 55 px = **14.6 mm** |
| `tap-child` | 4.0 | 64 px = **16.9 mm** | 80 px = **21.2 mm** |
| `tap-kiosk` | 5.5 | 88 px = **23.3 mm** | 110 px = **29.1 mm** |
| `chore-card` | 7.0 | 112 px = 29.6 mm | 140 px = 37.0 mm |
| `chore-card-kiosk` | 10.0 | 160 px = 42.3 mm | 200 px = 52.9 mm |

ⓘ The mm figures assume the device honours the 96 CSS px/inch reference at `width=device-width`, which
tablets do to within a few percent. Not measured on the household's actual hardware.

### 3.2 Against the evidence, rather than against 44

The brief asks for the evidence rather than the assumption, and the assumption turns out to be
generous:

- **7 mm targets are missed by 7–10-year-olds roughly 30 % of the time**, and by 11–17-year-olds
  about 20 % of the time — Anthony et al. (2013), as cited in
  [Vatavu, Cramariuc & Schipor (2015), *Touch interaction for children aged 3 to 6 years*, IJHCS 74](https://mintviz.usv.ro/publications/ijhcs2015.pdf).
- **ANSI/HFES 100-2007** puts the general minimum button dimension at **9.5 mm**.
- A child's finger contact patch is 8–10 mm, and the researcher-reported finding is that children
  have *less* control than adults despite smaller fingers, so the contact patch is not smaller in
  practice ([UXmatters, *Common Misconceptions About Touch*](https://www.uxmatters.com/mt/archives/2013/03/common-misconceptions-about-touch.php)).
- **WCAG 2.2 SC 2.5.8** (AA) asks 24 × 24 CSS px = 6.4 mm; **SC 2.5.5** (AAA) asks 44 × 44 = 11.6 mm
  ([wcag22aa.org](https://wcag22aa.org/new-criteria/target-size/)).

So: `tap-child` at **16.9 mm** is well above everything in that list and is a good number.
`tap-kiosk` at 23.3–29.1 mm is generous and correct for arm's length. **`tap` at 11.6 mm is fine for
an adult and is roughly the AAA floor** — but it is the *adult chrome* floor by the project's own
rule, and it is being used on child surfaces.

### 3.3 Every child-surface control below `tap-child`

[`UX.md` §5.2](../design/UX.md): *"`tap-child` — 64 px — **Every control on a child surface**."*
[`react.md`](../../.ai/rules/react.md): *"**Any control a child uses is at least `child`.**"*

| control | file:line | size | rendered | on |
|---|---|---|---|---|
| `/house/*` navigation pills — all eight | [`HouseShell.tsx:37`](../../Source/Varde/HouseShell.tsx) `min-h-tap` | 44 px | 44 px phone / 55 px kiosk | every household screen |
| `Sheet` close button | [`Sheet.tsx:138`](../../Source/Varde/Components/Sheet.tsx) `size='md'` | 44 px | 44 px / 55 px | all 13 sheets, incl. the household ones |
| «Hele planen» disclosure, **phone only** | [`RoutineTodayView.tsx:330`](../../Source/Varde/Routines/Today/RoutineTodayView.tsx) `size={kiosk ? 'child' : 'md'}` | 44 px | 44 px | the routine runner |
| Shopping-list remove | [`ListDetailView.tsx:114-119`](../../Source/Varde/Planning/Lists/Detail/ListDetailView.tsx) `size='md'` | 44 px | 44 px / 55 px | `/house/lists` |
| Calendar week prev/next | [`CalendarWeekView.tsx:282, :288`](../../Source/Varde/Calendar/Week/CalendarWeekView.tsx) default `md` | 44 px | 44 px / 55 px | `/house/calendar` |
| `TickRow size='md'` (the default) | [`TickRow.tsx:53, :83`](../../Source/Varde/Components/TickRow.tsx) | 44 px | 44 px / 55 px | wherever a caller forgets `size='child'` |

Two of these are argued for in the source and I accept the argument:

- **`ListDetailView.tsx:106-113`** deliberately sizes the destructive remove at `md` beside a `child`
  row *"so the child-sized target is given to the reversible action and the irreversible one stays at
  the WCAG floor."* That is a considered trade, not an oversight.
- **`RoutineTodayView.tsx:330`** — the kiosk gets `child` and the phone gets `md`. I cannot find a
  reason for that direction; the phone is the harder aim of the two.

The rest are the `/house/*` problem. **`DeviceSettings.tsx:110-111` documents the contradiction in
so many words** — *"`child`-sized rather than the 44 px the nav pills beside it use"* — treating the
44 px pills as the normal state of a child surface. That comment and `UX.md` §5.2 cannot both be
right.

### 3.4 Adjacency

[`UX.md` §5.2](../design/UX.md): *"Spacing between adjacent targets is at least 8 px, 16 px on the
keypad."*

- **Keypad: correct.** `grid grid-cols-3 gap-4` = 16 px ([`PinKeypad.tsx:146`](../../Source/Varde/Components/PinKeypad.tsx)),
  keys at `size-tap-kiosk` = 88/110 px.
- **Chore card ↔ «Ikke i dag»: correct**, `gap-3` (12 px) phone / `gap-4` (16 px) kiosk
  ([`BoardView.tsx:150`](../../Source/Varde/Chores/Board/BoardView.tsx)), and the reasoning about
  weighting and the right-alignment at `:126-148` is careful and right.
- ✗ **The routine step editor puts three 44 px `IconButton`s 4 px apart.**
  [`RoutineEditor.tsx:594`](../../Source/Varde/Routines/Catalog/RoutineEditor.tsx) — `gap-1` — with
  *earlier*, *later* and *delete* in a row, i.e. two navigation controls immediately adjacent to a
  destructive one. This is a parent surface, so `tap` is the right size; the 4 px gap is not.
  WCAG 2.2 SC 2.5.8's offset exception needs 24 px, and the project's own rule needs 8.
- ⓘ **`IconButton`'s width is not established by the source.**
  [`Button.tsx:144`](../../Source/Varde/Components/Button.tsx) sets `px-0 aspect-square` with a
  `min-h-*` and no width. With both `width` and `height` auto, CSS resolves the inline size from
  content and *transfers* it to the block size, then clamps the block size by `min-height` — which,
  read strictly, leaves an `IconButton size='md'` around **26 px wide and 44 px tall**. Browsers may
  well round-trip the constraint and produce a square. **This is the one measurement in this report I
  could not settle from source, and it affects every icon-only control in the app.** Settle it by
  opening the app and reading the computed box, not by reasoning; if it is 26 px, adding
  `min-w-tap`/`size-tap` alongside the existing `min-h-tap` fixes it everywhere at once.

---

## 4. Dyslexia and low vision

### 4.1 The typeface does not load, and the built CSS proves it

This is the one thing in this report that is broken *today*, and it is verifiable without running
anything:

- [`.frontend/index.css:57-63`](../../Source/Varde/.frontend/index.css) declares
  `@font-face { font-family: 'Lexend'; src: url('./fonts/Lexend-Variable.woff2') format('woff2'); }`.
- There is **no `fonts/` directory** under `.frontend/`, and `find` over the whole repository returns
  **no `.woff`/`.woff2` file of any kind**.
- The comment at `:39-56` says so — *"TO ADD THE BINARY (not committed by the design pass — fetch it
  yourself)"* — so this is a known, documented gap rather than an accident.
- **The built stylesheet carries the unresolved URL.** `Source/Varde/wwwroot/assets/style-*.css`
  contains, literally, `src:url(./fonts/Lexend-Variable.woff2)format("woff2")` — un-fingerprinted,
  because Vite could not resolve the asset and left the string alone. That CSS is served from
  `/assets/`, so the browser requests **`/assets/fonts/Lexend-Variable.woff2`** and gets a 404 on
  every page load. That is the 404 the brief names, and it is a build artefact of the missing file,
  not a path bug.

**What is meant to load.** Lexend is a variable face designed by Bonnie Shaver-Troup and Thomas
Jockin around the "Individually Optimal Text Formation" hypothesis — open apertures, unambiguous
`l`/`I`/`1`, and notably wide default tracking
([googlefonts/lexend](https://github.com/googlefonts/lexend)). The proficiency claim rests on
Shaver-Troup's own studies (a 2019 trial across ~2,684 students, plus Vanderbilt work) showing
reading-fluency gains strongest among struggling readers. ⚠ **That evidence is thinner than the
marketing.** It is largely authored by the typeface's own designer, is not independently replicated
in the peer-reviewed literature, and has been contested by typographers
([TypeDrawers discussion](https://typedrawers.com/discussion/3288/a-variable-font-empirically-shown-to-significantly-improve-reading-proficiency)).
The *mechanism* is better supported than the font: increased letter spacing measurably improves
reading speed and accuracy in dyslexic children independently of typeface, and specialist
"dyslexia fonts" such as OpenDyslexic have repeatedly failed to beat ordinary sans-serifs. The
honest statement is that Lexend is a good, well-drawn, unusually loose sans — and that most of the
benefit it claims is available from spacing, which is a token, not a binary.

**What actually renders.** The fallback stack is
`system-ui, -apple-system, 'Segoe UI', 'Helvetica Neue', sans-serif`
([`tokens.css:43`](../../Source/Varde/DesignSystem/tokens.css)) — so Roboto on an Android tablet, SF
Pro on an iPad. Both are legible, neither is legibility-tuned, and `tokens.css:56` is right that
*"nothing else in the design depends on the typeface"* — **except that it does, in one specific
way:**

⚠ **The negative tracking was calibrated against a face that is not there.**
[`tokens.css:86`](../../Source/Varde/DesignSystem/tokens.css) states the reasoning outright:
*"Lexend's wide default spacing is why the face was chosen, and tightening it back up costs a
developing reader exactly what the typeface was bought for."* Every display token then applies
negative letter-spacing anyway — `-0.01em` at `title-s`, `-0.015em` at `title-m` and `display-l`,
`-0.02em` at `title-l`, `-0.025em` at `display`, `-0.03em` at `hero`. Those values are a *correction
for Lexend's looseness*. Applied to Roboto or SF Pro, which start at normal tracking, they tighten a
face that was already normal. The `body { letter-spacing: 0.005em }` at
[`index.css:75`](../../Source/Varde/.frontend/index.css) — added with the comment *"measurably
faster for developing readers"* — only touches body copy and does not reach the display sizes where
the tightening is largest.

So the current state is the worst of both: no Lexend, and Lexend's tracking compensation still
applied. Either commit the woff2, or neutralise the negative tracking while the fallback is in use.

### 4.2 Sizes, measure and leading

The type scale is genuinely good and holds its own rules:

- 16 px is the floor on a child surface, 18 px is body, and the scale is `rem`-based so a
  `data-surface='kiosk'` root of 20 px lifts every token by 25 % at once (§3.1 table above). This is
  the right architecture.
- Line heights are 1.5 – 1.55 for body, 1.2 – 1.3 for display. Never below 1.4 for body copy, as
  §5.1 requires.
- **Measure is capped where it matters and not where it does not.** `EmptyState` descriptions are
  `max-w-[34rem]` ([`EmptyState.tsx:81`](../../Source/Varde/Components/EmptyState.tsx)), matching the
  §5.1 rule. `PageShell` caps the phone column at `38rem`
  ([`PageShell.tsx:67`](../../Source/Varde/Components/PageShell.tsx)), which at 16 px is 608 px — a
  reasonable 34-ish characters at 18 px. **But `wall` and `kiosk` are `100%`**, with the comment at
  `:69-73` arguing that *"line length on the wall tablet is bounded by the room, not by this."* On a
  landscape wall tablet a full-width `text-home-body` paragraph at the kiosk root can run well past
  100 characters, which is roughly three times the §5.1 target. ⓘ Not measured — it depends on the
  actual viewport — but it is the one place the measure rule is deliberately switched off, on the
  surface a developing reader uses standing up.

### 4.3 The 14 px caption on child surfaces

[`UX.md` §5.1](../design/UX.md): *"`text-home-caption` (14 px) — **parent/admin chrome only** —
never on a child surface."* At the kiosk root it is 17.5 px, which is above the 16 px floor; on a
phone it is 14 px, which is not.

`/house/*` is a child surface by construction — [`houseShellState.ts:80-96`](../../Source/Varde/houseShellState.ts)
gives every household screen `requires: 'member'` and notes that *"a screen in this shell that
refuses a child contradicts what the shell is for."* Caption text on those screens:

| file:line | what |
|---|---|
| [`HouseShell.tsx:116`](../../Source/Varde/HouseShell.tsx) | the inbox unread badge |
| [`MealWeekView.tsx:165, :181, :204`](../../Source/Varde/Kitchen/Calendar/MealWeekView.tsx) | day labels and two `<h4>`s |
| [`UsuallyView.tsx:59, :71`](../../Source/Varde/Kitchen/Usually/UsuallyView.tsx) | «aldri laget» and the frequency line |
| [`InboxView.tsx:181`, `:263`](../../Source/Varde/Notifications/Inbox/InboxView.tsx) | timestamps and a section label |
| `Chip size='sm'` → [`Chip.tsx:41`](../../Source/Varde/Components/Chip.tsx) | reached on `/house/*` at [`EventRow.tsx:92, :94, :99, :116`](../../Source/Varde/Calendar/EventRow.tsx), [`AgendaView.tsx:241`](../../Source/Varde/Calendar/Agenda/AgendaView.tsx), [`UpcomingPanel.tsx:102`](../../Source/Varde/Calendar/Upcoming/UpcomingPanel.tsx), [`ListDetailView.tsx:102`](../../Source/Varde/Planning/Lists/Detail/ListDetailView.tsx), [`MealWeekView.tsx:172`](../../Source/Varde/Kitchen/Calendar/MealWeekView.tsx) |
| [`LevelBadge.tsx:36-37`](../../Source/Varde/Components/LevelBadge.tsx) | the `sm`/`md` "NIVÅ" caption — and see §1.5, it is also at `opacity-80` |

Most of these carry real information (a date, a quantity, an event kind), and several are
`text-home-text-tertiary` on top of being 14 px, which stacks §1.1 on top of this.

---

## 5. Screen reader, keyboard and switch access

The structural work here is largely done well. `IconButton`'s `label: string` is genuinely
non-optional ([`Button.tsx:134`](../../Source/Varde/Components/Button.tsx)), `children` is structurally
excluded by the `Omit`, and both `aria-label` and `title` are set — so an icon-only control in this
codebase *cannot* be nameless, and a whole-tree sweep confirms none is. All eight `role='toolbar'`s
are named, both `<nav>`s are named, `Sheet` sets `role='dialog'` + `aria-modal` + `aria-labelledby`,
and `XpBar` is a real `progressbar` with a spoken label, exactly as §5.5 promises.

### 5.1 The skip link does not skip anything

[`App.tsx:40-44`](../../Source/Varde/.frontend/App.tsx):

```tsx
<a className='home-skip-link' href='#main'>{strings.app.skipToBoard}</a>
<main id='main' …>
```

`<main>` wraps **everything** — the shell, the household header, the nav pills, the board. The
comment above it says the link exists so *"a keyboard or switch user has to be able to get past the
household header in a single activation"*, and [`UX.md` §5.5](../design/UX.md) says *"A skip link
jumps past the household header to the board."* Neither is true: `#main` is *above* the header, so
activating the link moves the sequential-focus starting point to a spot that was already before
everything the user wanted to skip. On the child board, that is the profile button, the h1, the level
badge, the streak flame and the XP bar — five stops, all still in front of the first chore card.

The fix is a second anchor: give the board's card column an `id` and point `skipToBoard` at it, or
have each shell render `<main>` inside itself below its chrome. ⓘ The `<main>` also has no
`tabIndex={-1}`; browsers handle a fragment target on a non-focusable element by moving the
sequential focus start point rather than focus itself, which is acceptable but leaves nothing
announced.

### 5.2 `Sheet` has no focus trap and no focus restore

[`Sheet.tsx:76-105`](../../Source/Varde/Components/Sheet.tsx) does three of the four things a modal
must: Escape closes, focus moves into the panel, body scroll is locked. It does not:

- **trap Tab.** The page behind is not `inert` and is not `aria-hidden`, so tabbing off the last
  control in the panel walks into the page underneath — which is still fully reachable to a screen
  reader in browse mode as well. `aria-modal='true'` asks assistive technology to treat the rest as
  inert, but it is advisory and does not affect the tab order at all.
- **restore focus on close.** Nothing captures the trigger, so on dismissal focus lands back at the
  document start. For a switch user driving a scanner, that is the whole page again.

All thirteen sheets inherit this, including the device-settings sheet a child opens to change the
language ([`DeviceSettings.tsx:130`](../../Source/Varde/Components/DeviceSettings.tsx)).

### 5.3 `PinKeypad`'s group has no accessible name

[`PinKeypad.tsx:110`](../../Source/Varde/Components/PinKeypad.tsx) puts
`aria-label={ariaLabel ?? pin.label}` on a bare `<div>`. A `<div>` with no `role` maps to
`role="generic"`, and ARIA prohibits naming a generic element — so «Skriv PIN-koden din» is
**dropped**, and the whole keypad presents as twelve unrelated buttons. `role='group'` on that div
fixes it. Same defect, lower stakes, at [`AgendaView.tsx:168`](../../Source/Varde/Calendar/Agenda/AgendaView.tsx)
and [`CalendarWeekView.tsx:297, :315`](../../Source/Varde/Calendar/Week/CalendarWeekView.tsx).

The rest of the keypad's ARIA is right: the dot row is `role='status' aria-live='polite'` with a
count, and the error line is `role='alert'` — precisely what §5.5 specifies.

### 5.4 Heading order

`PageHeader` always emits `<h1>` ([`PageHeader.tsx:80`](../../Source/Varde/Components/PageHeader.tsx)),
with no level prop; `Sheet` always emits `<h2>`; `EmptyState`, `Card` and `PageShell` emit no heading
at all. Every routed screen has **exactly one h1** — a good result — but:

| screen | problem |
|---|---|
| [`ChoresView.tsx:156`](../../Source/Varde/Chores/Catalog/ChoresView.tsx) | h1 → **h3** (kiosk card branch) |
| [`RewardsView.tsx:118`](../../Source/Varde/Rewards/Catalog/RewardsView.tsx) | h1 → **h3** (kiosk card branch) |
| [`UsuallyView.tsx:102, :138`](../../Source/Varde/Kitchen/Usually/UsuallyView.tsx) | h1 → **h3**, on a `/house/*` screen |
| [`InboxView.tsx:129`](../../Source/Varde/Notifications/Inbox/InboxView.tsx) | one h1 and **no subheadings at all** — each digest group's title is a `<p>`, so a long inbox cannot be navigated by heading |
| [`ListDetailPage.tsx:198-212`](../../Source/Varde/Planning/Lists/Detail/ListDetailPage.tsx) | the list-not-found state renders only an `EmptyState`, whose title is a `<p>` — a **persistent** page with no h1 |
| [`AppShell.tsx:203`](../../Source/Varde/AppShell.tsx), [`HouseShell.tsx:195`](../../Source/Varde/HouseShell.tsx) | both refusal states, same shape, no h1 |

`EmptyState`'s title being a `<p>` is the common cause of the last three. A `titleAs` prop, or an
`<h1>` in the refusal surfaces, closes all of them.

### 5.5 Announcements

**The `ChoreCard` omission is correct and well-reasoned.**
[`ChoreCard.tsx:328-334`](../../Source/Varde/Components/ChoreCard.tsx) branches on
`reward === undefined` and uses `completeActionWithoutReward` for a Plikt, with the reasoning at the
call site: *"The spoken name is the only channel a blind child has, so it must not describe a reward
the screen deliberately withholds."* That is exactly right — the alternative would have announced
«0 kroner», which `ChoreCardProps.reward` at `:59-63` explains is a different statement.

**Gaps:**

- [`RoutineTodayView.tsx:104`](../../Source/Varde/Routines/Today/RoutineTodayView.tsx) renders a
  refused command as `<p className={errorText}>` with **no `role='alert'` and no `aria-live`** —
  silent to assistive technology. Twenty-six other places in the tree get this right; this is the
  child-facing one that does not.
- ⓘ The three PrimeReact `CommandDialog`s ([`DefineChoreDialog.tsx:170`](../../Source/Varde/Chores/Catalog/DefineChoreDialog.tsx),
  [`AddMemberDialog.tsx:87`](../../Source/Varde/Household/Members/AddMemberDialog.tsx),
  [`OfferRewardDialog.tsx:67`](../../Source/Varde/Rewards/Catalog/OfferRewardDialog.tsx)) are the only
  modals not going through `Sheet`. Their title lands in a `<span>`/`<div>` slot
  ([`homePtPreset.ts:286`](../../Source/Varde/DesignSystem/homePtPreset.ts)) rather than a heading,
  and their close button gets no `aria-label` from us — falling back to PrimeReact's untranslated
  English default, on an app whose own rule forbids unlocalized aria-labels. Inferred from the
  preset; not observed.

### 5.6 Keyboard and switch

The focus treatment is single and never removed (`.home-focus-ring`,
[`tokens.css:717-721`](../../Source/Varde/DesignSystem/tokens.css)), at 4 px, and `border-focus`
measures **5.37:1 light / 6.49:1 dark** against surface — comfortably above the 3:1 non-text floor.
`PinKeypad` accepts the number row, Backspace and Escape ([`PinKeypad.tsx:82-95`](../../Source/Varde/Components/PinKeypad.tsx)).
The one place where the treatment is bypassed is `TextInput`, which uses `focus-within:shadow-[…]`
rather than `.home-focus-ring` ([`TextInput.tsx:48`](../../Source/Varde/Components/TextInput.tsx)) —
functionally identical, but it is the exception `frontend.md` says should not exist.

---

## 6. The bad-day case

This is the section a checklist misses, and it is where this repository is most interesting: the
*thinking* is largely done, written down at length, and in several places already built. What is
missing is the way in.

### 6.1 Nine of the twelve member preferences cannot be reached, and nothing reads them

This is the largest single finding in the report.

[`Preferences.cs`](../../Source/Varde/Household/Members/Preferences/Preferences.cs) implements
`NEURODIVERGENCE.md` §3.12's table essentially in full — twelve settings, each with a documented
enum:

`Celebration` (`Full`/`Quiet`/`Still`) · `Motion` (`Standard`/`Reduced`) · `Palette`
(`Standard`/`LowStimulus`) · `TimeDisplay` · `Steps` · `StepTicking` · `BoardOrder` · `BoardCap` ·
`ShowLevels` · `ShowStreak` · `ShowComingSoon` · `ShowLockedWork`

The command validates them, the read model round-trips them, and the generated proxy exposes them —
[`memberPreferencesState.ts`](../../Source/Varde/Household/Members/Preferences/memberPreferencesState.ts)
even carries a spec named `and_the_other_eleven_travel_back_untouched` to guarantee a save never
resets one.

**Three of them have a control.** [`MemberPreferencesView.tsx:44-52`](../../Source/Varde/Household/Members/Preferences/MemberPreferencesView.tsx)
switches exhaustively over a `GameSetting` union of `'levels' | 'streak' | 'comingSoon'`, and the
Norwegian locale ([`household.ts:70-89`](../../Source/Varde/Locales/no/household.ts)) carries wording
for exactly those three.

Three are honoured server-side — `ShowLevels`, `ShowComingSoon` and `ShowLockedWork` are all read in
[`Board.cs:124-176`](../../Source/Varde/Chores/Board/Board.cs), and `ShowLevels` reaches
`Rewards/Claim` too.

**The remaining nine have no control and no consumer.** A grep across every `.tsx` outside
`Preferences/` finds no read of `celebration`, `motion`, `palette`, `boardCap`, `timeDisplay`,
`steps`, `stepTicking` or `boardOrder`; a grep across every `.cs` outside `Preferences/` finds none
either. They are a validated, specified, proxy-generated no-op.

Which means, concretely:

- **`Motion: Reduced` does nothing.** §3.6 asks for it specifically because *"a wall tablet has one
  OS setting and four users"* — and that is exactly the household's situation. The only motion
  control that exists is `prefers-reduced-motion`, which is an OS setting on a shared device
  ([`tokens.css:752-761`](../../Source/Varde/DesignSystem/tokens.css)), so one member's sensitivity
  is everybody's setting or nobody's.
- **`Celebration: Quiet`/`Still` does nothing**, and §3.12 lists the quiet tier as the *baseline* for
  everybody. The full 480 ms sequence — including the floating «+18 xp», which §3.6 names as *"the
  most aversive motion class in the app"* and which `ChoreCard.tsx:294-302` renders unconditionally —
  is what every member gets.
- **`Palette: LowStimulus` does nothing.** No `data-palette` attribute exists;
  [`useTheme.ts`](../../Source/Varde/DesignSystem/useTheme.ts) manages `data-theme`, `data-surface`
  and `data-ambient` only.
- **`BoardCap` does nothing.** `Board.cs` does not read it, so the "cap my board at 3" answer to a
  low-capacity day is modelled and inert.

**This is the D10/D12 pattern** the always-loaded rules describe — *"a rule that works perfectly and
has no way in"* — at four times the scale of any instance in
`DEFECT-PLATFORM-commands-nobody-can-reach.md`, and it is the entirety of the app's sensory answer.
Also note that theme, surface size and language are **device**-scoped
([`useTheme.ts:44-53`](../../Source/Varde/DesignSystem/useTheme.ts), `DeviceSettings.tsx:3`), not
member-scoped, so on one wall tablet with four people there is currently no per-person presentation
control of any kind.

### 6.2 What the app already does well on a bad day

Worth stating precisely, because it is a lot:

- **«Ikke i dag» is built, reachable and unhidden.** [`BoardView.tsx:150-169`](../../Source/Varde/Chores/Board/BoardView.tsx),
  with the ghost button drawn on every declinable card — no menu, no long-press, no swipe. The
  reasoning at `:126-148` about weighting the decline low without shrinking its target is good work.
  `Decline.cs:86-112` refuses to add any rule that could turn a refusal into an error, and the event
  is named `ChoreSetAsideForToday` for the choice rather than the shortfall. §8 called this the
  cheapest large improvement in the document; it shipped.
- **The board makes no decision it can avoid making, and the model refuses to accumulate.**
  `boardState.ts:195` produces only `locked`/`done`/`due` — **`overdue` is never generated for a
  chore**, which is §4.13 honoured. Nothing carries over, nothing counts what was not done.
  (`ChoreStatus` still *has* an `overdue` member with its bell and orange tint at
  [`ChoreCard.tsx:108-113`](../../Source/Varde/Components/ChoreCard.tsx), so the door is open for a
  future caller. Worth a comment there rather than a change.)
- **Work survives interruption.** `useFormDraft` is wired into six forms — `AddTaskSheet`,
  `AddMemberDialog`, `ScheduleEventSheet`, `RegisterDishSheet`, `RoutineEditor`,
  `DefineChoreDialog` — with drafts keyed by member and expiring on their own
  ([`formDrafts.ts`](../../Source/Varde/Components/formDrafts.ts)), and `DraftNotice` says «Dette er
  så langt du kom. Ingenting er sendt.» This is §3.11.3, the item §8 names as the third of the three
  things worth building, and it is done.
- **Undo is a first-class visible control** on the routine runner, at the same target size as the
  tick, leaving no trace ([`RoutineTodayView.tsx:208-222`](../../Source/Varde/Routines/Today/RoutineTodayView.tsx)),
  and a ticked row is struck through rather than removed ([`TickRow.tsx:66`](../../Source/Varde/Components/TickRow.tsx)).
- **One step at a time, with the whole plan one labelled tap away and never gated.**
  `RoutineTodayView.tsx:48-67` states the design and the code matches it.
- **The empty board celebrates.** `EmptyState tone='celebrate'` exists precisely so an empty board at
  17:00 is not rendered grey ([`EmptyState.tsx:49-59`](../../Source/Varde/Components/EmptyState.tsx)).

### 6.3 Where it still demands something it could decide itself

- **The 90-second idle sign-out is unconditional.**
  [`IdentityContext.tsx:149-176`](../../Source/Varde/Identity/IdentityContext.tsx) restarts only on
  `pointerdown`, `keydown` and `touchstart`. So: a child standing at the wall tablet **reading** the
  routine sentence with a toothbrush in her hand, not touching the glass, is signed out after 90
  seconds. So is a parent who opens the chore form and thinks. §4.6 names exactly this — *"being
  signed out mid-task is not an inconvenience, it is the destruction of a state that costs as much
  to rebuild as it cost to enter"* — and recommends five minutes whenever a sheet or a step list is
  open, plus restoring the view on the next sign-in. Neither is implemented; there is no
  sheet-open exemption and no view restore. The form draft survives (§6.2), which is most of the
  cost; the *place* does not.
- **There is no capacity signal at all.** §3.9's «rolig dag» — two states, never prompted, one tap
  from the member's own header — has no model, no command and no control. A grep for it returns only
  the reasoning about why it matters. This is the one recommendation in §3 that is *entirely* absent
  rather than partly built, and §8 rates it medium confidence, so it is a decision to take rather
  than an omission to fix.
- **The board has no size limit a person can set.** `BoardCap` exists (§6.1) and is inert, so on a
  day when eight cards is eight demands, there is nothing to reach for short of declining each one.
- **Nothing lets a member turn the kiosk off.** §3.6 asks for a long-press-to-dark with any touch
  bringing it back. `tokens.css:686-706` gives `dim` at 0.42 and `asleep` at 0.68 opacity, both
  automatic and neither reachable — *"Dimmed, never blanked"* is the stated rule. For a
  sensory-sensitive member, a lit rectangle in the kitchen with no exit is a continuous cost, and
  the argument that a blank screen looks switched off does not apply to one that a deliberate
  long-press produced.

### 6.4 Where it is louder than it should be

- **The completion celebration cannot be turned down** (§6.1). The floating «+18 xp» is rendered
  unconditionally at `ChoreCard.tsx:294-302` and is documented in `UX.md` §6.2 as *"decorative only"*
  — so it carries no information and is the one motion class §3.6 singles out as aversive.
- **`prefers-reduced-motion` is honoured well and is the only lever.**
  [`tokens.css:752-761`](../../Source/Varde/DesignSystem/tokens.css) collapses all animation and
  transition to 1 ms globally and disables the kiosk drift separately — this is a correct, complete
  implementation of §5.6, and nothing is lost, because every celebration's information survives in
  the resulting state. The problem is not the implementation; it is that on a shared tablet it is one
  switch for four people, which is what `Motion: Reduced` was modelled to solve.
- **`home-flame` runs at 1.8 s on a permanent loop** and `home-sheen` at 1.6 s. Both are under WCAG
  2.2.2's flashing threshold and both stop under reduced motion. `StreakFlame.tsx:83` gates the
  flame on `lit && !atRisk`, which is right. Peripheral, but on an always-on kitchen display it is
  motion in the room the household lives in, and §3.6 flags that class specifically.

### 6.5 The two places the corpus contradicts itself

1. **`UX.md` §5.2 says every control on a child surface is 64 px; `DeviceSettings.tsx:110-111`
   describes the 44 px pills beside it as the normal case.** One of the two has to give. Given that
   D13's whole argument is that a ten-year-old must be able to write down her own football training,
   I think §5.2 is right and the pills are the defect.
2. **`UX.md` §5.4 asserts contrast conformance that `tokens.css` does not deliver, and
   `tokens.css:376` states the true, narrower fact.** The narrower fact is the accurate one; §5.4
   generalised it to "its surface" and the generalisation is false on five of six surfaces (§1.1).

---

## 7. What I did not check

Listed plainly, because an unverified claim presented as checked is worse than an omission:

- **No gate was run.** No `dotnet build`, no `dotnet test`, no `yarn compile|lint|test|build`, no
  `smoke.sh`, no `production-reachability.sh`, no `browser-check.mjs`.
- **Nothing was observed in a browser.** In particular: the Lexend 404 is inferred from the missing
  file plus the unresolved `url()` in the built CSS, not from a network log; and
  **`IconButton`'s rendered width is unresolved** (§3.4) and affects every icon-only control.
- **No assistive technology was used.** Every screen-reader claim is a reading of the markup, not of
  what VoiceOver, TalkBack or NVDA announces. The `role='generic'` naming problem (§5.3), the missing
  focus trap (§5.2) and the PrimeReact close-button label (§5.5) are all inferences of that kind.
- **No colour-blindness simulation.** The Okabe–Ito claim in `memberColors.ts` is taken on trust;
  only the luminance contrast was computed.
- **No physical measurement.** The millimetre figures assume the standard 96 CSS px/inch reference,
  not the household's actual tablet.
- **No native-speaker judgement.** LIX and word counts are arithmetic; whether «Tavla er tom for i
  dag» lands as calm or as cold is exactly what `NEURODIVERGENCE.md` §8 says only a native ear
  settles, and I am not one.
- **Line length on the kiosk was not measured** (§4.2) — it depends on a real viewport.
- **Not every screen was read in full.** I read all 33 components, the two shells, `App.tsx`, the
  eight Norwegian locale files, `BoardView`, `RoutineTodayView`, `MemberPreferencesView`,
  `ShowcasePage` and `Board.cs`/`Decline.cs`/`Preferences.cs` closely; the heading, landmark and
  icon-name sweep across the remaining views was delegated and its findings are reported as its
  findings.
- **`prefers-contrast`, `forced-colors` and browser zoom** were not considered at all. There is no
  `forced-colors` handling anywhere in `tokens.css`, which on a Windows high-contrast setup ⓘ
  probably matters less than it would elsewhere given the deployment, but it is unexamined.

---

## 8. If only five things get fixed

Ordered by how many people it reaches per unit of work.

1. **Darken `--home-text-tertiary` to about `#5F6884`** and re-measure. One token; clears AA on
   canvas, subtle, all four soft tints and `primary-50` at once; touches 68 call sites including the
   child's own board. Then correct the `UX.md` §5.4 sentence to say what was actually measured.
2. **Give the nine unreachable preferences a control, or delete them.** Either is defensible;
   the current state is not. If they are kept, `Motion` and `Celebration` are the two that change a
   bad day, and both are presentation-only, so they need a consumer in `useTheme` and `ChoreCard`
   respectively rather than a backend change.
3. **Commit `Lexend-Variable.woff2`** — or, if it is not going to be committed, remove the negative
   letter-spacing from the display tokens while the fallback is in use. Right now the design is
   paying Lexend's tracking correction without getting Lexend.
4. **Raise the `/house/*` chrome to child sizes** — `min-h-tap-child` on the nav pills, `size='child'`
   on the sheet close button, and `text-home-body-s` in place of `text-home-caption` on the eleven
   household-screen call sites. This is the surface D13 built for the seven-year-old.
5. **Point the skip link at the board rather than at `<main>`, and trap focus in `Sheet`.** Both are
   small, both are load-bearing for the switch-access fallback that §5.5 says is *the* accessibility
   route for the child.

---

## Sources

- [WCAG 2.2 SC 2.5.8 *Target Size (Minimum)*, and SC 2.5.5 *Target Size (Enhanced)* — wcag22aa.org](https://wcag22aa.org/new-criteria/target-size/)
- [Vatavu, Cramariuc & Schipor (2015), *Touch interaction for children aged 3 to 6 years: Experimental findings and relationship to motor skills*, IJHCS 74 (PDF)](https://mintviz.usv.ro/publications/ijhcs2015.pdf) — including the Anthony et al. (2013) figures for 7–10-year-olds on 7 mm targets
- [UXmatters, *Common Misconceptions About Touch* (2013)](https://www.uxmatters.com/mt/archives/2013/03/common-misconceptions-about-touch.php) — contact-patch size, and the finding that children have less control than adults despite smaller fingers
- [googlefonts/lexend — the typeface and its stated design intent](https://github.com/googlefonts/lexend)
- [TypeDrawers, *"…a variable font empirically shown to significantly improve reading-proficiency"*](https://typedrawers.com/discussion/3288/a-variable-font-empirically-shown-to-significantly-improve-reading-proficiency) — the typographic critique of that claim
