# The next wave — scoped, sequenced, not started

The brief outlives the agent that was going to do it. This file is rewritten each time a wave lands;
it is never a log of what happened, which is `SESSION_HANDOVER.md`'s job.

> **Wave 2 is complete.** All four of its briefs — the two money defects, the Rewards specs, the
> blanket assertions and the five frontends — shipped on 2026-08-10, along with the four ADRs,
> the flags-enum conversions, the avatars and two live gates. Nothing from it is carried forward.

Every agent brief here needs the same preamble: the traps in [`../.ai/rules/general.md`](../.ai/rules/general.md)
(the machine section especially), the invariants in [`../.ai/rules/slice.md`](../.ai/rules/slice.md),
and **`isolation: "worktree"` for anything that builds** — with the `.globalconfig` correction, or
the warning gate is meaningless. ⚠️ Tell every agent to check `git log --oneline -1` first; several
worktrees last session were created from a pre-rename commit 48 behind `main`.

---

## The ordering principle

Two things are true at once. **The app works** — a browser renders the picker, a child's board and
the household shell against a real stack, and 25 live smoke checks pass. **And nobody has ever
started it the way the household will.** Every live signal to date came from a Development stack with
a seeded fake family, which is precisely the configuration where the production authorization policy
does not exist — the hole that let the app serve a blank page to every device until it was found.

So the order below is not by value. It is: *make the first evening survivable, then make it good.*

---

## 1. Before a household can be trusted with it

Each of these is cheap now and expensive or unrecoverable later.

| | What | Why here |
|---|---|---|
| 1.1 | **Persist the Data Protection key ring.** No `AddDataProtection()` anywhere; the `home` service has no volume, while `chronicle` right below it has one for exactly this. | Every restart and every deploy signs the whole household out. The wall tablet is deliberately kept signed in for 30 days and drops to the member picker instead. It reads as "it logged us out again", at the worst moment |
| 1.2 | **A healthcheck on `home`.** Needs `curl` in the Dockerfile; the commented-out block's stated reason is now half false, because the endpoints exist. Add `depends_on: mongo: {condition: service_healthy}`, and a systemd oneshot so a power cut boots through compose | `restart: unless-stopped` catches a process that exits, not one that is alive and serving nothing |
| 1.3 | **Backups that could actually restore.** `--oplog` on the dump, stop the 14-day delete, one off-box copy, and a `LAST-OK` marker `deploy.sh` prints the age of. Include `caddy-data` and the key ring from 1.1 | One disk, no sync, and a `backup ok` line nobody reads. This is the only unrecoverable failure in the system |
| 1.4 | **Pin the floating tags** — `mongo:8`, `caddy:2`, `aspire-dashboard:latest`. `deploy.sh` pulls on every deploy | A minor MongoDB bump under the data directory is not always reversible, which makes "roll back to the previous tag" a lie for one class of failure |
| 1.5 | **Run D16 in a container.** The two `.env` values have never been shown to arrive through compose interpolation | Gate-verified is not live-verified, and this is the one path a real deployment cannot skip |
| 1.6 | **`deploy/README.md`**: the bootstrap log table's "nothing at all" row is wrong (it is also the correct output once the lines are removed, because `NotConfigured` logs at Debug); add `chmod 600` on `.env`; say how the household reaches the app at all; put three diagnosis commands at the top rather than line 300 | Free, and it is the file being read in the dark |

✅ **The image-name mismatch is closed.** The repository was renamed to `woksin/Varde` on
2026-08-10, so `publish.yml` — which derives the name from `$GITHUB_REPOSITORY` — now pushes exactly
what `deploy/docker-compose.yml` pulls. No file edit was needed, and none should be added.

**★ The marker.** A household can start using it for real after a Production stack is up, one whole
path works in a browser, **one backup has been restored**, and one copy exists on another machine.
Not before the restore — everything else on this list costs an evening to redo; the event store
cannot be recovered, and the app's whole proposition is that the record accumulates.

---

## 2. Defects a person can reach today

- **The task sheet never clears its command**, so an undated task silently inherits the previous
  task's due date, and an empty date box shows the English `"due is required"`. One line fixes the
  wording; clearing after a successful save is the other half.
- **A parent cannot add a PIN-less member**, though [D12](Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)
  says they may and the server is ready for it. Declaring `Add.Pin` nullable is the clean fix — ⚠️ no
  Varde command has a nullable property today, so do it deliberately, with specs.
- **The chore dialog greys out Save with no explanation**, and its comment describes a mechanism that
  does not exist.

All three → [`backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md`](backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md).

---

## 3. Finish what is now unblocked

- **The fourth `Usually` list.** `ForOccasion` was uncallable from a browser and now is not; the
  Kitchen module's headline feature — *"what we usually have at Christmas"* — is a rendering job plus
  a way to choose the occasion.
- **The Cratis upgrade.** Everything else is on latest. Chronicle 16.20 fails 420 specs against Arc
  21.0 and 34 against Arc 21.2, in the money slices, while both builds stay green and zero-warning.
  **It needs a live stack to settle whether that is the harness or the behaviour** →
  [`backlog/DEPENDENCY-UPGRADE.md`](backlog/DEPENDENCY-UPGRADE.md).
- **The remaining integrator items**: `Sheet`/`CommandDialog` do not compose, so the two date fields
  built for them are unused; the one-big-step primitive; the mirrored server limits.
- ⚠️ **Two new duplications, both from the fourth `Usually` list and both worth fixing before they
  spread further.** `browserToday()` is now a **third** private copy in Kitchen — it does not belong
  in `kitchenDates.ts`, which is deliberately clock-free, so it needs a home of its own. And
  `usuallyState.ts` carries a hand-ported copy of `OccasionExtensions._seasons`: three `(month, day)`
  windows that exist in C# and in TypeScript with **nothing keeping them in step**, because the
  windows are not on the wire. Specs pin all six boundaries from both sides so a C#-side change has
  somewhere to go red — but that is documentation, not enforcement. The real fix is to put the season
  on the wire.
- **Look at the unicorn again.** It reads slightly stern at picker size, and it is the avatar most
  likely to be chosen by the child this app is for.

---

## 4. Waiting on the owner — none of these is an agent's call

1. **`UX.md` §4.1 contradicts [D3](Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md).**
   It specifies per-member XP bars and outstanding counts on the shared kitchen kiosk — ranking
   household members against each other, on a wall. A design contract disagreeing with a settled ADR.
2. **A child cannot reach her own notification settings.** The command permits her, the routing does
   not, and the preference really does filter her inbox. Three shapes, and leaving it is the one state
   that is definitely wrong → [`backlog/IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md`](backlog/IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md).
3. **`Routines/Anchor` has Norwegian enum members** in generated code, against the English-only
   invariant. Currently used as generated and glossed in both locale trees.
4. **Is [D15](Decisions/DECIDED-D15-notifications-are-pull-only.md)'s scope right?** The dispatcher
   and log channel were demoted to a diagnostic rather than deleted, and quiet hours is left needing
   its own decision — retiring `QuietHoursSet` is an event-shape change, cheap now.
5. **[D10](Decisions/DECIDED-D10-a-decline-is-free.md) contradicts itself.** It says a declined chore
   leaves today's board *and* that completing it afterwards still works. Both hold in the backend;
   neither is reachable together, because once the card is gone there is no surface to complete it
   from. Accept that a decline is final for the day, keep the card visible but muted, or add a
   bring-it-back event. The decline affordance shipped today makes this visible for the first time.
6. **Eight nav pills on the house shell**, where D13 specified six. Nothing D13 forbids, but it is a
   density change on a wall tablet nobody has looked at.

---

## 5. Deliberately not doing

Kept because re-deciding these costs more than they do. Kubernetes, Loki/Tempo/Prometheus/Grafana, a
hosted uptime monitor, a secret manager, a migration engine, blue-green, a staging environment,
continuous deployment. **The monitor is a parent in the kitchen, with sub-minute latency.**

Also not: `smoke.sh` in CI. It needs the dev seed and it *writes completions*, so pointing it at the
household stack would put fabricated chores into a child's permanent history.

Also not: HTTPS beyond `tls internal` or Tailscale. Spend ten minutes on the Caddyfile's commented
Variant 2 and either promote it or write down that it did not work. **Do not** uncomment Variant 3 —
publishing a household PIN to the internet removes the boundary the whole threat model rests on.
