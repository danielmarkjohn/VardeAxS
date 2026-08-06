# Agent report `a2f9f8a47c497deac`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** Two deliverables: **name this product**, and **write a genuinely striking GitHub README** for it.  ## The product A self-hosted family life operating system. Runs on a home server (LAN only) for one h…

---

Both deliverables are written. Here's the report.

## 🏆 Recommended name: **Varde**

> **varde** *(no.)* — a cairn. The stack of stones raised on a mountain to mark the route. Every walker who passes adds one. From Old Norse *varði*, same root as English *ward / warden*.

**Why it wins:** it is the product's hardest principle rendered as a physical object. Varde's defining constraint is that **nothing can ever decrease** — and *nobody takes a stone off a cairn*. The metaphor and the invariant are the same statement. It's also built by many hands one stone each (the household model, where a parent's stone and a 7-year-old's are the same size), and it *shows the way* — which is exactly the unlock ladder and its locked teasers.

- **Norwegian:** `VAR-de`. Universally known, warm, ceremonial. "Sjekk Varde" / "Det står på Varde" both sound natural.
- **English:** `VAR-day`. Two syllables, no ambiguous letters, no bad homophone. Ear lands near "ward/warden", which isn't wrong.
- **Handles:** `varde` repo free · `varde.local` clean · npm 404 · PyPI 404 · no crates entry · no dev-tool word collision. Logo draws itself.
- **Weakness (honest):** hints at *path/progress* more than *home*. If "home" must be in the name, take **Tuntre**.

### Collision findings

| Name | Verdict |
|---|---|
| **Varde** ⭐ | Clean software namespace. Real trademark holder is **Värde Partners** — global credit investment firm, $100bn+ invested, owns `varde.com` — but umlaut-spelled, financial-services class, zero overlap with an MIT household app. Plus Varde Kommune (Danish town), *Varden* (Telemark newspaper), a hiking shoe. None blocking; all are search-results competitors. `varde.no` → Vardegruppen. |
| **Tunet** ❌ | **Disqualified — live collision.** `oyvhov/Tunet`, 300★, *"Tunet Dashboard for Home Assistant"*, topics `home-assistant`/`react`/`vite`/`smarthome`, **last pushed 2026-08-05**. Same word, same Norwegian, same self-hosted household space, same stack. Also TUNet (Tsinghua campus network clients). |
| **Tun** | Best *word* in the list (the farmyard at the heart of a household) — worst *handle*. `tun` is the Linux TUN/TAP device: `tun2socks` 5.4k★, `awesome-tunneling` 21.5k★, `TunSafe`, `rust-tun`; npm taken. A namespace clash in exactly the homelab demographic. |
| **Tuntre** | The guardian tree in the middle of the farmyard. Hits home + together + growth — the only candidate that scores all four brief criteria. **Namespace totally clean** (GitHub, npm, PyPI, no org, no trademark). Slightly long and opaque to English. **Best alternative.** |
| **Trinn** | A rung. Clean (only Trinnov audio nearby). Safe but generic and mechanism-named. |
| **Odel** | Allodial family-farm right — intellectually the most apt to the *plikt* argument. Clean. Solemn, legalistic, no play. |
| **Heim** | Warm and obvious, but it's *HomeApp translated*, and Heimdall (9.3k★) + `heim-rs/heim` (930★) already own the self-hosted "Heim" space. |

**Rejected with reasons** (all in the doc, so nobody re-proposes them): **Hird** (Hirden = Nasjonal Samling's paramilitary — permanently disqualified in Norway), **Nav** (the welfare agency), **Virke** (employers' federation), **Sammen** (student welfare org), **Saga** (saga *pattern*, fatal in an event-sourcing repo), **Ember** (Ember.js), **Glo** (BAT's tobacco brand), **Grind/Sti/Lag** (bad English readings — drudgery / pig-sty / latency), **Arne** (means *hearth*, but is Norway's granddad name), **Stabbur**, **Dugnad**, **Rede**, and the non-ASCII set.

## Files written

- **`/Volumes/sourcecode/repos/woksin/HomeApp/README.draft.md`** (≈1,000 lines) — hero with ASCII cairn + 8 shields.io badges + nav; parent-voice "why"; screenshot placeholder block with prioritised shot guidance plus two box-drawn kiosk mocks; features by *child / parent / household*; Plikt vs Oppdrag; the unlock-ladder argument; **The negative space** as an 8-row reasoned table; accessibility & neurodivergence in three contracts (predictability / sensory-reading / language); mermaid round-trip diagram + real folder tree; Built with AI; honest status table; roadmap; contributing; MIT.
- **`/Volumes/sourcecode/repos/woksin/HomeApp/Planning/design/NAMING.md`** (254 lines) — full analysis, collision evidence, rejected list, and a rename checklist (unexecuted).

Nothing else was touched. No builds run. No renames performed.

## ⚠️ Things I could not verify — and did not claim

Three of the briefing's premises did not survive contact with the repo, so I wrote around them honestly:

1. **There is no `.ai/` rule corpus.** No `.ai/`, no skills, no ADR register. The `.gitignore` references one (`.ai/skills/replicate-from-design/SKILL.md`, `Planning/backlog/`, `QA/**`, `Docs/Development/scripts/`) — carried over from another project. What genuinely exists is `Planning/design/UX.md` (842 lines, excellent) and the doc comments, which really do function as inline decision records. The "Built with AI" section is built on that, with an explicit *"an extracted `.ai/` corpus is on the roadmap and is not in this repository yet."*
2. **Specs are partial.** 18 inline specs exist, all for `Levelling` and `UnlockLadder`. No slice has command specs yet (the old ones are staged as deleted). Stated as-is.
3. **The frontend won't run today.** `.frontend/vite.config.ts` imports `@cratis/arc.vite`, but `Source/Home/package.json` still lists `@cratis/applications.*` 17.2.1, and the root `workspaces` still points at the pre-move `./Home`. `App.tsx` renders a placeholder. Marked 🚧.

Three drift bugs found while verifying, all flagged in the README's status table:

- `docker-compose.yml` pins `cratis/chronicle:14.0.8-development`; `Directory.Packages.props` pins `Cratis.Chronicle 16.17.0` — with a comment stating these move in lockstep. They don't.
- `Source/Home/Dockerfile` is stale: .NET 9 SDK, `npm install`, `HomeApp.sln`, pre-restructure paths.
- `.github/` is empty — both workflows deleted in the restructure, so the build badge stays dark until restored (noted in an HTML comment beside the badge).

One caveat on method: **the WebSearch budget for this session was exhausted (200/200) before I could use it**, so collision checks ran via the GitHub API (`gh search repos`, org lookups), direct registry queries (npm/PyPI/crates), DNS, and WebFetch against Bing and vendor sites. That's strong evidence for software-namespace collisions and weaker for non-tech trademark sweeps — a quick manual search on any final candidate before you commit to it would be worth two minutes.

Sources: [Värde Partners](http://varde.com/) · [oyvhov/Tunet](https://github.com/oyvhov/Tunet)
