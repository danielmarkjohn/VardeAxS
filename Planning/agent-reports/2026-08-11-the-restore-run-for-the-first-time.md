# The restore, run for the first time

**Date:** 2026-08-11 · **Verdict: the restore works, and everything around it was broken.**

Two full cycles: real data in, `docker compose down -v`, restore from a real archive, distinctive data
read back in a browser. The two commands in [`../../deploy/README.md`](../../deploy/README.md) are
correct as written and needed no change. What did not work was the backup that feeds them, the
first-boot path that proves it, and the state of the app for the first minute after it comes back.

**Everything below is live-verified** unless a line says otherwise, and three things are explicitly
marked *not verified*.

## What was actually run, and against which stack shape

⚠️ **The deployment shape, not the development one** — `deploy/docker-compose.yml`, with a
scratchpad override. This matters for how much the result is worth: a restore proved against the dev
stack and one proved against the deployment stack are different claims, and only the second protects
the household.

| | |
|---|---|
| Compose file | `deploy/docker-compose.yml`, project `varde-e`, all commands `-p varde-e` |
| Services started | `mongo`, `mongo-init`, `chronicle`, `backup` |
| Services **not** started | `caddy` (publishes 80/443 on a shared machine), `home` (no image has ever been built) |
| The app | run from source via `./scripts/dev.sh run` against that stack, standing in for `home` |
| Override | published `mongo`→27617 and `chronicle`→35600 so a host process could reach them; moved `backup`'s bind mount out of the repo |

The override changed one more thing, and it is the single biggest finding in this report:

⚠️ **The `chronicle` image had to be swapped to `-development`, because the release image the deploy
file names refuses to start.** Storage stayed pointed at the `mongo` service exactly as the base file
configures it, so the event log still landed in `mongo-data` and `mongodump` of that instance was
still the whole backup — the property under test is unaffected. But it means **the deployment stack
as committed has never served a request and cannot.** See finding 1.

## The data planted, and why it could not be guessed

A re-seed produces a household that looks completely healthy. The whole exercise turns on being able
to tell one from a restore, so:

| Fact | Value |
|---|---|
| A chore nobody would seed | `Polere trappegelenderet 7391` — Oppdrag, 47 kr, 23 xp |
| A second, a Plikt with no money | `Mate skilpadden Ferdinand 8802` — 11 xp |
| Emily completes the first | her balance moves 68 → **115 kr** |
| Emily's id | `f4d4a134-43f5-4f9a-8992-8396d209805f`, with her PIN |

## The three states, measured the same way each time

Instrument: a census of every database, collection and document in `varde-e-mongo-1`, plus direct
queries against Chronicle's `event-log`, plus a real browser.

| | Pre-backup | Wiped, then re-seeded | Restored |
|---|---|---|---|
| Documents | 650 | **618** | 652 |
| `Varde+es+Default.event-log` | **129** | **109** | **129** |
| `ChoreDefined` "…7391" | 1 | **0** | **1** |
| `ChoreDefined` "…8802" | 1 | **0** | **1** |
| `ChoreCompleted` …7391 @ 47 kr | 1 | **0** | **1** |
| Emily earned / paid / claimed | 167 / 27 / 25 | absent | **167 / 27 / 25** |
| Emily owed | 115 | absent | **115** |
| Browser: picker HTML | 15564 bytes | 4742 bytes | **15564 bytes, byte-identical** |
| `scripts/smoke.sh` | 28 passed, 0 failed | — | 22 passed, 0 failed *(after settling)* |

**The re-seed column is the point of the whole exercise.** 618 documents and 109 events is not an
empty database — it is a plausible one, and a check that counted rows would have passed it. The
picker rendered *"Who is it? Emily / Pappa / Mamma"*. Only the canaries separated them.

### The event log came back, not just the read models

This was the part most likely to be skipped, so it was measured directly rather than inferred from
the screen:

- `Varde+es+Default.event-log` holds **129 documents before and 129 after**, and the specific
  `ChoreDefined` and `ChoreCompleted` events carrying the canary titles are present by content query.
- The projections agree with the log rather than being rewound against it: `MemberStanding`'s
  `__lastHandledEventSequenceNumber` is **128**, and the log's highest sequence number is **128**.
- The credential came back too — Emily's *original* member id and PIN sign in after the restore. The
  hashed PIN survived, so this is the real member and not a re-created one.

### Exact commands that worked

```bash
# Backup — the backup service's own command, by restarting the service
docker restart varde-e-backup-1        # → backup ok 20260811T153951Z, 61263 bytes, gzip -t OK

# Destroy
docker compose -p varde-e --env-file <env> -f deploy/docker-compose.yml -f <override> down -v

# Restore — README step 2, unchanged apart from -p/-f and no ssh
docker compose -p varde-e --env-file <env> -f deploy/docker-compose.yml -f <override> \
    exec -T mongo mongorestore --archive --gzip --drop --oplogReplay \
    < home-20260811T153951Z.archive.gz
# → 652 document(s) restored successfully. 0 document(s) failed to restore.
```

Cycle two restored into a stack whose Mongo volume had been **removed entirely**, so `mongo-init`
re-initiated `rs0` first and Chronicle had never started against that store — the disk-failure case
the backlog record calls the nastier one. `632 document(s) restored successfully. 0 … failed.`

## Findings

### 1. 🔴 The deployment stack cannot start Chronicle at all

`cratis/chronicle:16.17.0` exits on boot:

```
fail: Cratis.Chronicle.Server.Kernel[714488696]
      No TLS certificate is configured. The Chronicle port requires a certificate to serve
      gRPC and HTTP on a single port
crit: … System.InvalidOperationException: … Provide one through Tls:CertificatePath …
```

Nothing in `deploy/` sets it. The `-development` image ships a self-signed certificate, which is why
the dev stack works and why this was never noticed. Under `restart: unless-stopped` it crash-loops,
and **`chronicle` has no healthcheck** — only `home` and `mongo` do — so `docker compose ps` reports
it `running` between restarts. This is not a backup problem and it is bigger than one.

⚠️ It also **disproves the README's own top suspect.** *What has NOT been verified* item 3 named the
client connection string as "the most likely line to be wrong". The client never gets a chance to be
wrong; the server dies first. Corrected in place.

### 2. 🟠 The first backup on every fresh stack failed, and that is the one that proves the path works

```
backup FAILED 20260811T152555Z          ← automatic, on stack start
backup ok     20260811T153951Z          ← same service, same command, after rs.initiate()
```

`backup` depended only on `mongo` being **healthy** — and that healthcheck runs
`db.adminCommand('ping')`, which answers *before* `rs.initiate()`. The compose file's own comment
says so, as the property `mongo-init` needs; it is equally a property `backup` must not be caught by.
So the dump raced the replica-set initiation and lost. Mechanism proven against a standalone `mongod`
in a throwaway container:

```
mongodump --oplog   → Failed: error getting oplog start: error getting recent oplog entry:
                      mongo: no documents in result          (exit 1)
mongodump (no flag) → exit 0
```

It then slept 86400 seconds. **A newly deployed household had no backup for 24 hours**, with no
`LAST-OK`, while `deploy.sh` printed *"Expected on the very first deploy."*

**Fixed** by adding `mongo-init: service_completed_successfully` to `backup`'s `depends_on`, and
**verified by mutation**: the identical `up` on an identical fresh stack went `backup FAILED` →
`backup ok`, with archive and `LAST-OK` both written.

### 3. 🟠 A restored store pays a child more than once, for about a minute

Measured on **two independent restores**. Running `scripts/smoke.sh` as soon as `/health/ready`
answered 204:

```
PASS  the first completion is accepted
FAIL  the immediate repeat is refused
FAIL  a repeat after the projection has settled is refused too
FAIL  she is owed 10 kr more, once and only once
```

The same chore was completed and **paid three times**. The identical suite on the identical store,
after the app was restarted and given ~30 seconds, passed with **zero failures** — and before the
backup, on the same data, it had passed **28 of 28**.

Nothing is corrupted: every event is present and the projection settles by itself. The app simply
answers `/health/ready` before its read models have caught up, and `Chores/Complete`'s refusal rule
reads one that has not. **The window is the whole defect, and readiness does not cover it.**

⚠️ **The first measurement of this was taken while four other agent stacks were running.** It was
re-run on a quiet machine with a properly controlled comparison — restoring a *freshly seeded* store
so the board state matched the passing baseline exactly — and it reproduced. Not contention.

This is a `Source/Varde/**` behaviour and I did not touch it, per my brief. What I did instead was
guard the procedure: `deploy/README.md` now tells the operator not to hand the tablet back at 204,
gives a watermark query to watch, and warns that a read model can be *legitimately* behind.

### 4. 🟡 Three volumes were in no backup, and one was in no list either

The backlog record says two; `docker-compose.yml` declares **five** volumes and **three** hold state
that `mongodump` cannot see. `varde-data-protection` — the key ring the household's sign-in depends
on — appears in neither the record's table nor the README's. It was added to the compose file after
both were written.

**Fixed**: all three are mounted read-only into `backup` and tarred into `/backups` on the same
schedule, via `.part` files renamed only on success, and deliberately **unable to fail the dump** — a
missing volume logs `volume backup FAILED <name>` and leaves `LAST-OK` alone.

### 5. 🟡 A failing backup would not say why

`mongodump --quiet` suppresses the failure **reason**, not just the progress chatter. Measured: the
captured stderr of a failing `--quiet` dump is the **empty string**; without the flag the same failure
yields the full diagnosis. So `backup FAILED <ts>` was all an operator would ever get, and finding 2's
cause had to be reproduced by hand to be named.

⚠️ **My first fix for this did not work and I shipped nothing until it did.** I captured stderr while
*keeping* `--quiet`, tested it, and got `backup FAILED <ts>: ` with an empty reason. The flag had to
go. Both paths are now verified in a throwaway container with a real `mongod`: a failing dump names
its reason in full, a successful one prints exactly one line.

### 6. 🟡 `smoke.sh` cannot find the members in a deploy-shape stack

`CHRONICLE` defaults to `<project>-chronicle-1`, correct for the dev stack where the `-development`
image bundles Mongo. In the deploy shape Mongo is its own service, so the default finds no `members`
collection and the script reports *"has the seed run?"* against a perfectly good database. Every
smoke run here needed `CHRONICLE=varde-e-mongo-1`. Documented in the README rather than changed,
since the variable is right for the stack it was written for.

### 7. ℹ️ Two of the record's claims had already been fixed

`--oplog` **is** on the dump command and has been, with `--oplogReplay` documented beside it; and
`BACKUP_RETENTION_DAYS` defaults to **0**, not 14. The record's item 4 describes a solved problem.
Corrected in place rather than deleted.

## Instruments, and proving they could report loss

Every number above is worth what the instrument behind it is worth, so:

- ⚠️ **My first event-log query returned 0 on a fully populated store.** Chronicle nests event content
  under a schema-revision key — `content.1.title`, not `content.title` — so the obvious query returns
  a confident, wrong zero. Had I run it only after the restore I would have reported the event log
  destroyed. The corrected query was proven against known positives (2 hits, 1 hit) **and** a
  known-negative title that must always return 0.
- **The census was run against the wiped stack before restoring**, and reported exactly what it should:
  event log 0, every canary 0, Emily absent. It has demonstrably seen "gone".
- **The browser was run against the re-seeded stack**, and rendered a healthy-looking household with
  both canaries at zero — so a screenshot of a working app is not evidence of a restore.
- ⚠️ **I nearly promoted a correct watermark into a defect.** `memberCompletionLogs` sat at 132 while
  the log was at 135, which reads exactly like a stalled projection. Events 134–135 were
  `RewardSettled`, which that read model does not observe, and 133 was on another member's stream. It
  was right. That trap is now written into the README beside the query that invites it.

## Changes made

| File | Change | Verified how |
|---|---|---|
| `deploy/docker-compose.yml` | `backup` waits for `mongo-init` | **Mutation on a live stack**: FAILED → ok |
| `deploy/docker-compose.yml` | `--quiet` dropped; stderr echoed only on failure | Throwaway container, both paths |
| `deploy/docker-compose.yml` | three volumes mounted read-only and tarred | Throwaway container; **not** against live named volumes |
| `deploy/README.md` | rehearsal recorded; post-restore warning + watermark check; verification section; volume table corrected; *What has NOT been verified* items 2/3/5 rewritten | — |
| `Planning/backlog/IDEA-…-restore-has-never-been-run.md` | corrections marked inline, claims withdrawn as withdrawn | — |

## What I did not check

Written plainly, because the value of this report depends on it.

**What this test systematically excludes.** I restored onto a stack I had torn down myself, on the
same machine, minutes later, from an archive I had just written. That shares a great deal with the
successful case and very little with a real disaster. Specifically untested:

- **A restore onto a different machine.** Everything here ran on one macOS host with one Docker
  daemon. A real recovery is a new disk or a new box, with a different Docker version and possibly a
  different CPU architecture. Nothing here exercises that.
- **A restore of an archive taken by an older schema.** Every archive was minutes old and written by
  the same binary that read it back. The interesting failure — an event shape that changed since the
  dump — is exactly the one this cannot see, and this project has already been bitten by event-shape
  changes breaking stored events.
- **A restore of an aged archive.** Nothing older than an hour was tested. Retention, an archive from
  three months ago, a Mongo version moved underneath it: all untested.
- **A subtly truncated or corrupted archive.** I verified `gzip -t` passes on a good archive. I never
  fed `mongorestore` a bad one, so I do not know whether it fails loudly or restores half a household.
- **A restore while the app is running.** The README says to stop `home` and `chronicle` and I did
  every time. What happens if someone skips that step is unknown.
- **Concurrent writes during the dump.** `--oplog`/`--oplogReplay` are the mechanism for exactly that,
  and both ran, but no write was deliberately staged mid-dump. The consistency guarantee is
  **argued, not demonstrated**.

**Also not checked:**

- **`caddy` and `home` were never started.** No image has ever been built. The Caddyfile, TLS to
  devices, the reverse proxy, and the healthcheck on `home` are all still unexecuted.
- **The volume tar has not run against real Docker named volumes** — only against directories in a
  throwaway container. Caddy never ran, so `caddy-data` never existed to be tarred.
- **`deploy.sh` was never executed**, including its pre-deploy snapshot and its `LAST-OK` age warning.
- **Finding 3's mechanism is not isolated.** I know it is real, reproducible and self-correcting. I do
  **not** know whether the stale read is Chronicle's observers replaying, an app-side cache, or
  something else, and I did not measure how long the window is beyond "less than the ~30 seconds that
  cleared it".
- **The off-host copy** (record item 4) is untouched. Everything still lives on one disk.
- **`node scripts/browser-check.mjs` needed `yarn install` and `yarn build` first**, because this
  worktree had no `wwwroot`. The bundle I photographed is one I built; it is not the one a deploy
  would ship.
