# Naming — replacing the "HomeApp" codename

> **Status:** ✅ **Settled and executed.** The recommendation below was accepted as
> [D9](../Decisions/DECIDED-D9-the-product-is-called-varde.md) on 2026-08-06 and the rename ran on
> 2026-08-07, completing 2026-08-10 — see
> [`../backlog/RENAME-TO-VARDE.md`](../backlog/RENAME-TO-VARDE.md). This document is kept for the
> analysis and for the **rejected list**, which exists so nobody re-proposes a landmine. The
> checklist at the end has been ticked off against the tree: one item was deliberately *not* done
> and one is genuinely outstanding.

`HomeApp` was a placeholder. This document proposes a replacement, records the
collision checks behind each candidate, and keeps the rejected names *with their
reasons*, so nobody re-proposes a landmine in six months.

---

## The brief, restated as tests

A candidate has to pass all of these, not most of them:

| # | Test | Why it matters |
|---|---|---|
| 1 | Belongs to the **whole household** | Parents do chores too. A name that reads "children's reward app" is wrong about the product. |
| 2 | Reads cleanly **in Norwegian and in English** | Norwegian family, English-first codebase. Both audiences say it out loud. |
| 3 | **Sayable in a kitchen** — "sjekk \<name\>" | Two syllables or fewer, no consonant clusters an English speaker will fumble. |
| 4 | Works as **repo name, `<name>.local`, PWA label** | All three are lowercase ASCII, short, and unambiguous. |
| 5 | Hints at **home / order / progress / together** | Without being twee. |
| 6 | **No `chore`, `task`, `kid`.** No enterprise-SaaS ring | These name the mechanism, not the thing. |
| 7 | **Clean software namespace** | The killer test. Several beautiful words fail only here. |

---

## Recommendation — **Varde**

> **varde** *(no.)* — a cairn. A stack of stones raised on a mountain to mark the
> route. Every walker who passes adds one. From Old Norse *varði*, the same root
> as *ward* and *warden*: the thing that watches over the way.

### Why it fits

**It is the product's hardest principle, as a physical object.**
Varde's defining constraint is that **nothing can ever decrease** — no
punishments, no point deductions, no response cost, no losing what you earned.
And nobody takes a stone off a cairn. The metaphor and the invariant are the
same statement, which means the name does argumentative work the README would
otherwise have to do:

> *A varde only ever grows. That is the whole design brief.*

**It is built by many hands, one stone each.** Which is precisely the household
model: a parent's stone and a seven-year-old's stone are the same size. It says
"together" without saying "family", and "contribution" without saying "chore".

**It shows the way.** A varde marks where you are on the route *and* where the
next one is. That is the unlock ladder — you can see the locked chore three
levels ahead, which is most of the motivation it provides
(`Source/Varde/Chores/Board/Board.cs`, `LockedTeasersShown`).

**It is a landmark, not software.** No `-ly`, no `-io`, no portmanteau, nothing
that sounds like a Series-A deck.

### How it reads

| | |
|---|---|
| **Norwegian** | `VAR-de`. Universally known — every Norwegian has walked past one. Warm, outdoorsy, slightly ceremonial. "Sjekk Varde" / "Det står på Varde" / "Har du gjort pliktene dine på Varde?" all sound natural. |
| **English** | `VAR-day`. Two syllables, no ambiguous letters, no unfortunate homophone. English speakers will not know the meaning — which is fine, and arguably good: the name becomes yours the moment you explain it once. |
| **Etymological bonus** | Cognate with English *ward / warden*. An English speaker's ear lands somewhere near "watches over", which is not wrong. |

### Namespace and identity

| Surface | Result |
|---|---|
| Repo name | `varde` — free |
| Hostname | `varde.local` — clean, collides with no networking or systems term |
| PWA label | `Varde` — 5 characters, fits under an icon at any size |
| GitHub repos | **No meaningful collision.** Top hits are `vardefunc` (a VapourSynth helper), `VARDEN` (a Navier-Stokes solver), `varde` (an R variance-decomposition package). Nothing in this space, nothing above ~40 stars |
| GitHub org/user | `varde` exists as a user account with **0 public repos** — irrelevant for `woksin/varde` |
| npm | `varde` — **404, free** |
| PyPI | `varde` — **404, free** |
| crates.io | no result |
| Logo | A stacked-stone cairn. Trivial to draw, reads at favicon size, works in one colour |

### Risks, honestly

| Risk | Severity | Assessment |
|---|---|---|
| **Värde Partners** — global credit investment firm (New York, Minneapolis, London, Luxembourg, Singapore, Mumbai; $100bn+ invested since inception). Owns `varde.com`. | Low | Spelled with an umlaut (*värde*, Swedish for "value"), and a financial-services mark. Different Nice class, different goods, no commercial overlap with an MIT-licensed household app that is never sold. Not a conflict; **is** a search-results competitor. |
| **Varde Kommune** — a Danish municipality and town in Jutland | Low | Place names are not obstacles. Slight "this is a Danish town" reading for Scandinavians. |
| **Varden** — Norwegian regional newspaper (Telemark) | Low | Different word form, different sector. |
| `varde.com` / `varde.no` are taken (`varde.no` → Vardegruppen) | Low | Only matters if a public domain is ever wanted. `varde.app`, `varde.dev`, `getvarde.*` are the fallbacks. |
| Hints at **path and progress** more than at **home** | Medium | The one genuine weakness. Mitigated by the tagline doing the "household" work — but if "home" must be in the name itself, take **Tun** or **Tuntre** below. |

---

## Alternatives

### 1. **Tun** — the best *word*, the worst *namespace*

> **tun** *(no.)* — the yard at the centre of a Norwegian farmstead: the open
> ground the buildings face onto, where everyone's paths cross. The physical
> ancestor of the kitchen wall tablet.

- **Evokes:** home, shared ground, the household as one place. Conceptually this
  is the single best fit in the whole list — a *tun* is literally "the common
  area of a household", which is the product in one syllable.
- **Norwegian:** perfect. One syllable, instantly understood, warm.
- **English:** an unknown word (the obscure English *tun* is a large cask). It
  reads as clean and Nordic.
- **Risk — and it is serious:** `tun` is the Linux **TUN/TAP virtual network
  device**. GitHub search for "tun" returns `xjasonlyu/tun2socks` (5.4k★),
  `TunSafe` (947★), `meh/rust-tun`, `awesome-tunneling` (21.5k★). npm `tun` is
  taken. For a *self-hosted* app whose audience is exactly the people who write
  `tun0` into VPN configs, that is a namespace clash in the worst possible
  demographic, and `tun.local` sitting next to a `tun0` interface is a permanent
  small papercut.
- **Verdict:** take it if you weight kitchen-warmth over GitHub discoverability.
  It is a genuinely better word and a genuinely worse handle.

### 2. **Tuntre** — the tree in the middle of the yard

> **tuntre** *(no.)* — the guardian tree standing in the centre of a farm's
> *tun*. Tended across generations; the household's luck was said to live in it.

- **Evokes:** home ✅, together ✅, growth ✅ — the only candidate that hits all
  four brief criteria at once. A tree the whole household tends, that only ever
  grows, standing in the shared yard.
- **Norwegian:** immediately recognised; slightly literary. Say it as a proper
  noun — "sjekk Tuntre" — the way Norwegians say "sjekk Vipps", rather than
  reaching for the definite *tuntreet*, which is clunky.
- **English:** `TOON-treh`; English speakers will say "tun-tree" and it is
  perfectly pronounceable, just opaque.
- **Namespace:** **completely clean.** GitHub: one unrelated `TunTrek`.
  npm 404, PyPI 404. No org, no trademark, no town. `tuntre.local` free.
- **Risk:** 6 letters and 2 syllables is at the edge of "short". Opaque to
  non-Norwegians in a way *Varde* is not (a cairn is a thing English speakers
  can picture from a one-line gloss; a *tuntre* needs two).
- **Verdict:** the strongest alternative if "home" must be in the name. Best
  logo of the lot: a tree ringed by farm buildings.

### 3. **Trinn** — the rung

> **trinn** *(no.)* — a step; a rung on a ladder; a level.

- **Evokes:** progress, the unlock ladder, one step at a time. Literally the
  word for what the level system does.
- **Norwegian:** plain, everyday, unpretentious. "Sjekk Trinn" is fine but the
  word is so common it reads generic — like naming it *Steg*.
- **English:** `trin`. The double-n is slightly foreign but harmless.
- **Namespace:** clean. GitHub hits are all **Trinnov** (a French high-end audio
  processor brand) — adjacent but not colliding. npm and PyPI free.
- **Risk:** says nothing about home or together. Mechanism-named, which the
  brief warns against — it is one abstraction away from "LevelApp".
- **Verdict:** solid, safe, a bit flat.

### 4. **Odel** — the family land

> **odel** *(no.)* — allodial right: the ancestral claim to the family farm,
> passed down and belonging to the line rather than to a person.

- **Evokes:** belonging, inheritance, obligation-that-comes-with-belonging —
  which is *exactly* the argument behind **plikt**. A duty you owe because you
  are part of this household, not because you are paid for it.
- **Norwegian:** everyone knows *odelsrett*; it carries real weight. Also carries
  a faint whiff of inheritance law and rural property disputes.
- **English:** `OH-del`. Clean, no bad readings.
- **Namespace:** clean. GitHub hits are all substring noise (`ODElab`,
  `odelay`, `ODELIA`). npm and PyPI free.
- **Risk:** legalistic and a bit solemn. Weak on progress and play. Zero warmth
  in the sound.
- **Verdict:** the most intellectually apt, the least fun.

### 5. **Heim** — home, in Norse

> **heim** *(no./nn.)* — home.

- **Evokes:** exactly what it says.
- **Norwegian:** warm, Nynorsk-flavoured, unmistakable.
- **English:** `hime`. Familiar from *Heimdall*, *Heimat*. No misreadings.
- **Risk — two, and together they are enough:**
  1. It is *HomeApp translated*. It names the category, not the thing, which is
     the same problem the codename has.
  2. The self-hosted namespace is already Heim-shaped: **Heimdall** (linuxserver,
     9.3k★) is *the* homelab dashboard, and `heim-rs/heim` (930★) is a widely
     used Rust system-info crate. Anyone in the target audience hears "Heimdall"
     first.
- **Verdict:** lovely, and taken by association.

### 6. **Tunet** — ruled out by a live collision

`Tunet` is the natural Norwegian definite ("sjekk Tunet") and would otherwise
have been the recommendation. It is **out**:

> **`oyvhov/Tunet`** — *"Tunet Dashboard for Home Assistant with real-time cards,
> drag-and-drop layout, and an integrated Hass.io add-on."*
> 300 ★ · topics: `dashboard`, `home-assistant`, `react`, `vite`, `smarthome`,
> `websocket` · **last pushed 2026-08-05** — actively developed.

Same word, same Norwegian, same self-hosted household space, same React + Vite
stack. Also collides with **TUNet**, the Tsinghua University campus-network
client family (several repos). This is not a near-miss; it is the same shelf.

---

## Rejected — and why (do not re-propose)

| Name | Meaning | Why it dies |
|---|---|---|
| **Hird** | Old Norse: the household retinue of a king — literally "hearth-band". Etymologically ideal. | **Hirden** was the paramilitary wing of Nasjonal Samling, Quisling's party, 1933–45. Disqualified in Norway, permanently. |
| **Nav** | The hub of a wheel. "The household hub." | **NAV** is the Norwegian Labour and Welfare Administration. Naming a Norwegian family app *NAV* is an unrecoverable joke. |
| **Virke** | To work, to function; material. | **Virke** is Norway's main employers' federation. Owned. |
| **Sammen** | Together. | **Sammen** is the student welfare organisation for western Norway. Owned. |
| **Dugnad** | Communal voluntary work for the common good — culturally perfect. | Unpronounceable outside Scandinavia (`DOOG-nahd`), and connotes neighbourhood work parties, not households. |
| **Saga** | An ongoing story. Reads perfectly in both languages. | The **saga pattern** is core distributed-systems vocabulary — catastrophic for an event-sourcing repo. Plus Saga.so, Icelandair Saga Class, and a hundred others. |
| **Ember** | Hearth-adjacent, warm, only glows brighter when tended. | **Ember.js.** Non-starter in a JavaScript repo. |
| **Glo** | Norwegian: a glowing ember. Reads as "glow" in English. | **glo** is British American Tobacco's heated-tobacco brand; **Glo** is Globacom, a Nigerian telecom. Also *å glo* = to stare. |
| **Arne** | Norwegian for *hearth* — the root of *arnested*, "the place something is kindled". | One of the most common Norwegian male first names. "Sjekk Arne" sounds like asking after granddad. |
| **Grind** | A farm gate. | English *grind* = drudgery. The exact opposite of the product. |
| **Sti** | A path. | English reads it as *sty* — a pig pen. |
| **Lag** | Norse: fellowship, a law-bound community. | English *lag* = latency. In software, fatal. |
| **Stabbur** | The stilted farm storehouse. Iconic and very Norwegian. | Starts with "stab". Seven letters. No. |
| **Rede** | Nest; *å re opp senga* (make the bed); *gjøre rede for* (account for); *redelig* (honest). A remarkable cluster of meanings. | English readers see *read* / *reed* / *redo*. Too ambiguous for a repo name. |
| **Grue** | Older Norwegian for the open hearth. | *Å grue seg* = to dread. |
| **Åre**, **Løype**, **Dåd** | Hearth / marked trail / deed. | Non-ASCII. Fails hostname, repo name and PWA label at once. |
| **Nest**, **Hearth**, **Kin**, **Kindred**, **Loft** | English equivalents. | All heavily occupied (Google Nest; loft.sh; Kin the crypto token) and none say anything Norwegian. |

---

## Recommendation summary

| Rank | Name | Best at | Worst at |
|---|---|---|---|
| ⭐ **1** | **Varde** | Clean namespace, sayable, the "only ever grows" metaphor | Says "path" more than "home" |
| 2 | **Tuntre** | Hits home + together + growth; namespace totally clean | Opaque to English speakers; slightly long |
| 3 | **Tun** | The single best word in the list | TUN/TAP network device; hopeless on GitHub |
| 4 | **Trinn** | Safe, short, on-mechanic | Generic; mechanism-named |
| 5 | **Odel** | Most apt to the *plikt* argument | Solemn, legalistic, no play |
| 6 | **Heim** | Warm and obvious | Names the category; Heimdall owns the space |
| ✗ | **Tunet** | — | Live collision: `oyvhov/Tunet`, a Home Assistant dashboard |

**If the name must contain "home", take Tuntre. Otherwise take Varde.**

---

## Rename checklist (once chosen)

Written as a proposal, when nothing in the codebase had been renamed. **It has since been executed**
— [`../backlog/RENAME-TO-VARDE.md`](../backlog/RENAME-TO-VARDE.md) is the record of the run, and
[`../agent-reports/2026-08-07-finishing-the-varde-rename.md`](../agent-reports/2026-08-07-finishing-the-varde-rename.md)
of the parts it missed the first time. Each item below names what it became, so the list reads as
history rather than as work.

- [x] The solution and the JetBrains sidecars — now `Varde.slnx`
- [x] The project file's `AssemblyName` and `RootNamespace` — now `Source/Varde/Varde.csproj`
- [x] Every namespace across the source tree, and `GlobalUsings.cs` — now `Varde.*`
- [x] `Program.cs` — `ChronicleOptions.ProgramIdentifier`, `configureChronicleOptions.EventStore`
      and `SegmentsToSkipForRoute` (route generation drops the leading namespace segment).
      `options.EventStore = "Varde"`
- [x] The project's `CratisProxiesSegmentsToSkip` — must stay in step with the above
- [x] `appsettings.json` — `Cratis:MongoDB:Database`
- [x] The app's `package.json` `name`, and the root `package.json` `workspaces`
- [x] `public/manifest.webmanifest` — `name`, `short_name`, `description`
- [x] [`UX.md`](UX.md) — ~12 occurrences of the codename
- [ ] ~~`DesignSystem/tokens.css`'s header, and the `home-*` / `--home-*` token prefix~~ —
      **the header was renamed; the prefix deliberately was not, and that is now a decision rather
      than a deferral.** 303 custom properties and every `text-home-*` utility keep it, exactly as
      the original parenthetical proposed — *"a large, mechanical, high-blast-radius rename —
      consider keeping `home-` as the CSS prefix even after the product is renamed."* Do not
      revisit it as tidying
- [ ] `README.draft.md` → `README.md` — **still outstanding, 2026-08-10.** The root `README.md` is
      one line reading `# Varde`; the 999-line draft sits beside it

**Not on the original list and deliberately not renamed:** the working directory, which is still
`HomeApp`. `docker compose` derives its project name from it, so the containers are `homeapp-*` and
`scripts/smoke.sh`'s `CHRONICLE` default is correct as written.
