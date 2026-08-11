# The backup is written but the restore has never been run, and two volumes are not in it

✅ **RUN ON 2026-08-11, twice, end to end. The restore works.** An archive taken by the `backup`
service was restored into a stack destroyed with `down -v`, and the distinctive data came back:
129 events, a chore nobody could guess, and a balance of exactly 115 kr. The two documented commands
are correct as written. Full account:
[`../agent-reports/2026-08-11-the-restore-run-for-the-first-time.md`](../agent-reports/2026-08-11-the-restore-run-for-the-first-time.md).

**What the rehearsal found is that everything around those two commands was broken**, and the
headline number is this: **the automatic first backup on every fresh stack failed, every time.** The
one dump that exists to prove the backup path works was the one dump guaranteed not to. Corrections
to this record's own claims are marked ⚠️ inline below; the retained wording is deliberate, because
each wrong claim is a claim somebody believed.

⚠️ **The title undercounts. It is three volumes, not two** — `chronicle-data-protection` had been
added to `docker-compose.yml` under a table that was never updated, and this record inherited the
omission. All three are now tarred by the `backup` service on the same schedule as the dump.

🔴 **And the exercise surfaced something larger than backups: `deploy/docker-compose.yml` cannot
bring up Chronicle at all.** `cratis/chronicle:16.17.0` exits on boot with *"No TLS certificate is
configured"* and nothing in `deploy/` provides one. That is a separate defect and it blocks the whole
deployment; see `deploy/README.md`, *What has NOT been verified* item 3.

## What it is

`deploy/docker-compose.yml` carries a `backup` service: `mongodump --host mongo --archive --gzip`
into a bind-mounted `./backups`, immediately on stack start and then every 86,400 seconds, deleting
archives older than `BACKUP_RETENTION_DAYS` (default 14) and removing its own partial file on
failure. `deploy/README.md` documents a two-command restore beside it. Both are well reasoned and
well commented, and the archive genuinely covers the important thing — every database, so
Chronicle's event log and the read models are rewound together rather than one against the other.

Four things are missing, and they are of very different sizes.

### 1. Nobody has ever restored one

✅ **Done, 2026-08-11.** Two full cycles: seed → plant unguessable data → `backup` service dump →
`docker compose -p … down -v` → restore → verify in a browser. The second cycle restored into a stack
whose Mongo volume had been *removed entirely*, so `mongo-init` re-initiated the replica set first —
the disk-failure case this record's *Verify by* section calls the nastier one. Both worked.

⚠️ **This paragraph's risk assessment was wrong about where the danger was, and that is the useful
part.** It predicted the manual `stop`, the shell redirect and the hand-typed timestamp as the places
to get it wrong. **None of the three caused any trouble** — the redirect works, and `mongorestore`
reported `652 document(s) restored successfully. 0 document(s) failed` on the first attempt. The two
things that actually went wrong were both invisible from reading the procedure: the backup that never
ran, and a **money-affecting window after the restore comes up**, during which the *already-done-today*
rule does not fire and a chore can be completed and paid repeatedly. Measured on two independent
restores; it clears by itself once the projections settle. `deploy/README.md` now tells the operator
to wait and how to check.

The lesson worth keeping: the risk in a procedure is not distributed where the fiddly typing is.

### 2. Two volumes hold state and neither is in the archive

✅ **Fixed 2026-08-11** — all three are now mounted read-only into the `backup` service and tarred
into `/backups` on the same schedule, each via a `.part` file renamed only on success, and
deliberately unable to fail the mongodump.

⚠️ **It was FIVE volumes and THREE gaps, not four and two.** The table below is the record as
written; `varde-data-protection` is missing from it entirely, and it is the one that signs the whole
household out, including the wall tablet. It had been added to `docker-compose.yml` after this record
was written and no list caught up — `deploy/README.md`'s own table missed `chronicle-data-protection`
for the same reason. **Read `docker volume ls` or the `volumes:` block; a prose list of volumes is a
claim that expires the next time one is added.**

`mongodump` dumps Mongo. `deploy/docker-compose.yml` declares four volumes:

| Volume | Holds | In the backup? |
|---|---|---|
| `mongo-data` | read models **and** Chronicle's event log | yes |
| `caddy-data` | the local CA `tls internal` issues from | **no** → ✅ now tarred |
| `chronicle-data-protection` | the kernel's ASP.NET Data Protection key ring | **no** → ✅ now tarred |
| ⚠️ `varde-data-protection` | *missing from this record.* The app's key ring — the household's sign-in | **no** → ✅ now tarred |
| `caddy-config` | Caddy's own config state | no, and it does not matter |

The compose file already says what losing `caddy-data` costs, in its own words: *"Losing it
re-issues a NEW root, and every device that trusted the old one starts warning again. Back it up
with the same care as mongo-data, or accept re-trusting every phone in the house."* Nothing backs it
up with any care at all. Caddy's documentation is explicit that `tls internal` means *"use Caddy's
internal, locally-trusted CA to produce certificates for this site"*
(<https://caddyserver.com/docs/caddyfile/directives/tls>) and that automatic installation of that
root into a client's trust store *"is for convenience only and isn't guaranteed to work, especially
if containers are being used"* (<https://caddyserver.com/docs/automatic-https>) — so on this
deployment every phone was almost certainly trusted by hand, once. Losing the CA means doing that
again, to every device, including a seven-year-old's, before anybody can use the app.

Notably, neither Caddy page names iOS or Android specifically; the guidance is generic. That is a
gap in *their* docs, and a reason to write down what was actually done on each device in this house.

### 3. Nothing takes the archives off the host

`deploy/README.md` says *"Point `restic` or `rclone` at `/opt/homeapp/backups` on a schedule… a
backup that lives only on the machine that will fail is not a backup."* That sentence is an
instruction to a person, not a thing that runs. Fourteen days of archives sitting on the same disk
as the database protect against a bad deploy and against nothing else — not the disk, not the
house.

### 4. The dump runs against a live database, and it is documented not to be a point-in-time snapshot

⚠️ **ALREADY FIXED WHEN THIS WAS READ, AND THE RECORD IS THE STALE THING.** The command *does* carry
`--oplog` — `deploy/docker-compose.yml` has carried it, with a long comment explaining exactly the
reasoning below, and `deploy/README.md` documents `mongorestore --oplogReplay` beside it. The claim
*"the command carries no `--oplog`"* is simply false against the tree.

The same paragraph's other stale claim: `BACKUP_RETENTION_DAYS` does **not** default to 14. It
defaults to **0**, meaning keep everything, with a comment saying why the two failures are not
symmetric. Both had been fixed before the rehearsal started.

Verified working: `--oplog` really does read `local` on an unauthenticated single-node `rs0`, and
`--oplogReplay` restored cleanly. Left as a live-fire reminder that **this record is a snapshot of
someone's reading of the tree, not the tree** — the reasoning below is still correct and worth
keeping, it just describes a problem that was already solved.

The restore procedure stops `home` and `chronicle` first, correctly, so nothing writes while the
data underneath is replaced. The nightly dump stops nothing: `mongodump` runs while the app is
serving and Chronicle is projecting, and the command carries no `--oplog`.

MongoDB is explicit about what that means —
<https://www.mongodb.com/docs/database-tools/mongodump/>:

> *"Without `--oplog`, if there are write operations during the dump operation, the dump will not
> reflect a single moment in time."*

The same page notes that `--oplog` *"only works against nodes that maintain an oplog. This includes
all members of a replica set"* — which this deployment is, single-node `rs0`, so the option is
available.

The exposure here is not hypothetical. Chronicle's event log and the read models are separate
databases in the same instance, dumped in sequence. A completion appended while the dump is halfway
through can land in one and not the other, and the restored store then holds read models describing
events that are not there, or events with no projection of them — the exact inconsistency
`deploy/README.md` already warns about when it says restoring only one of the two *"leaves
projections describing events that no longer exist."* The nightly window is narrow and a household
mostly sleeps through it; the bedtime routine does not.

Two fixes, either sufficient: add `--oplog`, or stop `home` for the duration of the dump. On a
household app at 03:00 the second costs nothing and is easier to reason about.

## Why it earns its place on this deployment

Because the event store is *the* asset. Read models are derived and can be replayed
(<https://cratis.io/chronicle/scenarios/rebuild-a-read-model/>, and
[`DEFECT-PLATFORM-replay-is-the-recovery-a-wipe-is-not.md`](DEFECT-PLATFORM-replay-is-the-recovery-a-wipe-is-not.md)).
The Vite bundle is derived. The container image is derived and tagged in GHCR. The event log is the
household's actual history — every chore Emily has done, every krone owed and settled, and per
[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) it is a record that can only
ever grow. There is no second copy anywhere, no replica set with real replicas, and one disk.

Because `restart: unless-stopped` is not a safety net for this. Docker's restart policies react to a
container *exiting* — <https://docs.docker.com/engine/containers/start-containers-automatically/>,
*"restart policies to control whether your containers start automatically when they exit"* — and
`unless-stopped` specifically *"isn't restarted even after Docker daemon restarts"* once stopped. A
Mongo that is corrupting rather than crashing is not something a restart policy notices. The compose
file already knows this: it says the `home` service has no healthcheck and that
`restart: unless-stopped` *"only catches a process that exits, not one that is wedged."*
(That comment is now stale in one respect — it says `Program.cs` has no `/health/live` or
`/health/ready`, and `Health/HealthEndpoints.cs` provides both, mapped in `Program.cs`. The
healthcheck it describes can be added.)

Because the person restoring is the parent, at the worst possible hour, with a child who wants her
board back.

## What it touches

`deploy/docker-compose.yml`, `deploy/README.md`, and a `scripts/` entry if the rehearsal is worth
making repeatable.

## The shape worth building

1. ✅ **Do the restore once, on purpose, and write down what happened.** Done twice, 2026-08-11,
   with `scripts/smoke.sh` green against the restored store — but only **after** the projections had
   settled, which is itself the finding. See item 1 above.
2. ✅ **Add the two volumes** — three, and they are now tarred by the `backup` service rather than by
   a `docker run` a person has to remember. Verified in a throwaway container, **not** against live
   named volumes, because the rehearsal never started Caddy.
3. ⬜ **Fix the stale healthcheck comment and add the healthcheck.** ⚠️ **Both halves of this item
   are now stale themselves.** `home` already *has* a healthcheck in the compose file
   (`curl -fsS … /health/ready`, 15s/5s/3, 120s start period) and the comment above it already says
   the previous version was wrong. And `Source/Varde/Dockerfile` installs `curl` for exactly this,
   so "the base image ships neither `curl` nor `wget`" no longer holds. What remains genuinely
   missing is a healthcheck on **`chronicle`**, which has none — and that absence is what let the
   TLS crash-loop report itself as `running`.
4. ⬜ **Name the off-host destination.** Untouched. Still a decision nobody has made, and still the
   difference between surviving a bad deploy and surviving a dead disk.
5. 🔴 **NEW, AND IT BLOCKS EVERYTHING ELSE: give the Chronicle kernel a TLS certificate.** The release
   image exits on boot without one, so this stack has never served a request and cannot. Not a backup
   problem; found by trying to run the backup rehearsal against the real compose file.

**Done when:** ✅ an archive taken from a running stack has been restored into an empty one and
`scripts/smoke.sh` passes against the result; ✅ the archive set includes `caddy-data`; ✅
`deploy/README.md` records the rehearsal. **Still open:** item 4, item 5, and a live-volume check of
the tar step.

**Verify by:** ✅ the rehearsal itself, and ✅ the nastier one — the second cycle restored into a stack
whose Mongo volume had been removed entirely, so `mongo-init` re-initiated `rs0` first and Chronicle
had never once started against that store. `632 document(s) restored successfully. 0 … failed`. The
README's note was a hypothesis; it has now been run and it holds.

**Size by:** no slices. One rehearsal, one compose service or one line in the existing one, one
README section with a date in it.

## What would make it a bad idea

**Building a backup product.** Grandfather-father-son rotation, per-scope archives, an S3 lifecycle
policy, a restore script with a `--dry-run`. The deployment study already looked at exactly that
machinery in the systems this project was modelled on and concluded it does not belong here
(`Planning/agent-reports/aeccadd852d368127.md` §7.7). Nothing in this record asks to revisit that.

**Adding a managed backup service.** An off-site copy is the one place a cloud dependency is
genuinely tempting, and it is still the wrong trade if it means the household's complete record of
its own children leaves the house to a vendor account nobody will remember the password to in five
years. The LAN-only alternative is an encrypted `restic` repository on a second disk in the same
house plus one copy at a relative's, and what it loses is durability against the house burning
down — which is a real loss, and a smaller one than the thing it avoids. If an off-site copy is ever
made, it is encrypted client-side with a key the household holds, or it is not made.

**Automating the restore.** A one-command restore is Studio's `restore-prod-locally.sh` and it is
400 lines. The two commands in the README are the right size; what they lack is not automation, it
is a single line saying somebody has run them.
