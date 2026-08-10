# D9 — The product is called Varde

> **Status:** DECIDED 2026-08-06 · executed 2026-08-07, completed 2026-08-10
> **Owner:** Owner   ·   **Enforced by:** **not verified** — nothing asserts the product's name. The
> namespace half is held by the compiler, since a stray `namespace Home` no longer resolves against
> anything; prose, configuration and any new file are held by review only. The mutation that would
> settle the rest: set `options.EventStore` back to `"Home"` in `Source/Varde/Program.cs` and run
> `dotnet build -c Debug`, `dotnet build -c Release` and `dotnet test`. Nothing found by inspection
> reads that string as a name — but the mutation has not been run, so the result is unknown.
> Execution is recorded in
> [`../backlog/RENAME-TO-VARDE.md`](../backlog/RENAME-TO-VARDE.md).
> **Raised by:** a naming brief — *"name this product"* — recorded in
> [`../agent-reports/a2f9f8a47c497deac.md`](../agent-reports/a2f9f8a47c497deac.md), which produced
> [`../design/NAMING.md`](../design/NAMING.md)

> ✅ **The reasoning for this one is on the record and needs no reconstruction.**
> [`../design/NAMING.md`](../design/NAMING.md) is the full analysis — seven tests stated before the
> candidates, six alternatives assessed, twenty-odd names rejected with reasons, and the collision
> evidence for each. This file summarises it and does not replace it; read `NAMING.md` before
> re-opening anything here. The only reconstruction below is marked as such: which of the seven
> tests the owner weighted most heavily is not recorded, because the recommendation was accepted as
> given.

## Decision needed

`HomeApp` was a placeholder — [`../design/NAMING.md`](../design/NAMING.md) opens by saying so. It
names the category rather than the thing, it fails on the household test (it reads as a home-server
utility), and it was never going to survive first contact with a repository name, a hostname and a
PWA label.

What is the product called?

## Why it's needed

A codename becomes load-bearing quietly. It is the namespace, the assembly, the Chronicle event store
name, the auth cookie, the claim type, the Docker image, the CSS token prefix and the word on the
kitchen tablet — and one of those is persisted data.
[`../backlog/RENAME-TO-VARDE.md`](../backlog/RENAME-TO-VARDE.md) states the cost curve exactly:
**"The Chronicle event store name is persisted data."** Renaming it after a household's history is in
the store orphans every stream, and *"the app would boot against an empty store and every read model
would be empty, which reads as data loss rather than as a config change."*

Nothing had ever run ([`../backlog/NEVER-RUN-LIVE.md`](../backlog/NEVER-RUN-LIVE.md)), so there were
no streams to orphan. That window is why this was decided when it was decided rather than when the
product felt finished.

## Decision

**The product is called Varde.**

> **varde** *(no.)* — a cairn. A stack of stones raised on a mountain to mark the route. Every walker
> who passes adds one. From Old Norse *varði*, the same root as *ward* and *warden*.

Pronounced `VAR-de` in Norwegian, `VAR-day` in English. The repository, the assembly, the event store
and the PWA label all carry it.

## Reason

**The metaphor and the product's hardest invariant are the same statement.** This is the argument
that decided it, and
[`../agent-reports/a2f9f8a47c497deac.md`](../agent-reports/a2f9f8a47c497deac.md) states it in one
line: *"Varde's defining constraint is that **nothing can ever decrease** — and nobody takes a stone
off a cairn."* That is [D3](DECIDED-D3-no-punishments-scores-or-leaderboards.md) rendered as a
physical object. The second and third readings fall out of the same image without being reached for:
a cairn is built by many hands one stone each, which is the household model where a parent's stone
and a seven-year-old's are the same size ([D7](DECIDED-D7-the-whole-household-not-a-kids-chore-app.md));
and a cairn *shows the way*, which is the unlock ladder and its locked teasers
([D1](DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)).

**It passes the test that eliminated the better words.** [`../design/NAMING.md`](../design/NAMING.md)
calls test 7 — a clean software namespace — *"the killer test. Several beautiful words fail only
here."* And they did. **Tunet** was the natural Norwegian definite and would otherwise have been the
recommendation; it is disqualified by a live collision — `oyvhov/Tunet`, 300★, *"Tunet Dashboard for
Home Assistant"*, same word, same language, same self-hosted household space, same React and Vite
stack, last pushed the day before the analysis. **Tun** is *"the best word in the list and the worst
handle"*: `tun` is the Linux TUN/TAP device, which is a namespace clash in exactly this app's
demographic. **Heim** is *"HomeApp translated"* and the self-hosted space already belongs to
Heimdall. Varde's own sweep came back clean: repo free, `varde.local` clean, npm 404, PyPI 404, no
crates entry, no dev-tool word collision.

**The one real trademark holder does not conflict.** Värde Partners is a global credit investment
firm with $100bn+ invested and owns `varde.com` — but the mark is umlaut-spelled Swedish for "value",
in financial services, and *"different Nice class, different goods, no commercial overlap with an
MIT-licensed household app that is never sold."* The honest note beside it:
*"Not a conflict; **is** a search-results competitor."*

**The weakness, stated in the source and worth repeating.** Varde *"hints at path/progress more than
home."* [`../design/NAMING.md`](../design/NAMING.md) rates it Medium and names the alternative for
anyone who disagrees: *"If the name must contain 'home', take Tuntre. Otherwise take Varde."*
**Tuntre** — the guardian tree at the centre of a farmyard — is the only candidate that scores all
four brief criteria and its namespace is completely clean. The ruling took Varde, which means the
household test is answered by the tagline rather than by the word.

*Reconstruction, marked:* nothing records **why** the owner weighted the invariant metaphor over the
"home" reading. The recommendation was made with that ordering already in it and was accepted as
given.

**One method caveat carried forward from the source.** The collision checks ran through the GitHub
API, direct registry queries, DNS and WebFetch, because the session's web-search budget was already
exhausted. The report calls that *"strong evidence for software-namespace collisions and weaker for
non-tech trademark sweeps"* and recommends two minutes of manual searching before anything is
committed to publicly. That has not been done.

## Scope

The rename touched everything and is recorded, with its own measurements, in
[`../backlog/RENAME-TO-VARDE.md`](../backlog/RENAME-TO-VARDE.md) and
[`../agent-reports/2026-08-07-finishing-the-varde-rename.md`](../agent-reports/2026-08-07-finishing-the-varde-rename.md).
The solution is `Varde.slnx`, the source root `Source/Varde/`, the project `Varde.csproj`,
`Program.cs` sets `options.EventStore = "Varde"`, and the GitHub repository is `woksin/Varde` — which
is what finally made `publish.yml`'s derived image name agree with what `deploy/docker-compose.yml`
had always pulled.

**Two things deliberately kept their old name, and neither is an oversight:**

| Kept | Why |
|---|---|
| The working directory, `HomeApp` | `docker compose` derives its project name from the directory, so the containers are `homeapp-*` and `scripts/smoke.sh`'s `CHRONICLE` default is correct as written. Renaming the checkout breaks that default for no gain |
| The `home-` / `--home-` CSS and Tailwind token prefix | 303 custom properties in `DesignSystem/tokens.css` plus every utility class in `Components/`. [`../design/NAMING.md`](../design/NAMING.md)'s own checklist flagged it as *"a large, mechanical, high-blast-radius rename — consider keeping `home-` as the CSS prefix"*, and that is what happened. `tokens.css` says **Varde** in its header and the tokens still say `--home-`. Anything in [`../design/UX.md`](../design/UX.md) naming a `text-home-*` class or a `--home-*` variable is **current**, not stale |

**Verified residue, 2026-08-10** — two places still say the old name and neither is tracked anywhere:

- `README.draft.md` was never renamed to `README.md`. The root `README.md` is one line long and
  reads `# Varde`; the 999-line draft sits beside it. It is the last unticked item on
  [`../design/NAMING.md`](../design/NAMING.md)'s rename checklist.
- `deploy/README.md` lines 363–364 state that *"the GitHub repository is **still `woksin/HomeApp`**,
  so today it would push `ghcr.io/woksin/homeapp` and the pull here would 404."*
  [`../SESSION_HANDOVER.md`](../SESSION_HANDOVER.md) records the repository as `woksin/Varde`, so
  that paragraph now describes a problem that no longer exists and would send somebody chasing it.

**Do not re-open the name.** [`../design/NAMING.md`](../design/NAMING.md) keeps the rejected list
*with its reasons* precisely so nobody re-proposes a landmine — **Hird** in particular, which is
etymologically ideal and permanently disqualified in Norway.
