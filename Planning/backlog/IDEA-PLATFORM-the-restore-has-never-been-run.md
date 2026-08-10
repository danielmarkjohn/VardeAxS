# The backup is written but the restore has never been run, and two volumes are not in it

🟠 **`deploy/README.md` says "An untested backup is not a backup. Run the restore once, now." It has
not been run. Meanwhile the thing being protected is the only artefact in this system that cannot be
rebuilt from anything else.**

## What it is

`deploy/docker-compose.yml` carries a `backup` service: `mongodump --host mongo --archive --gzip`
into a bind-mounted `./backups`, immediately on stack start and then every 86,400 seconds, deleting
archives older than `BACKUP_RETENTION_DAYS` (default 14) and removing its own partial file on
failure. `deploy/README.md` documents a two-command restore beside it. Both are well reasoned and
well commented, and the archive genuinely covers the important thing — every database, so
Chronicle's event log and the read models are rewound together rather than one against the other.

Four things are missing, and they are of very different sizes.

### 1. Nobody has ever restored one

The README says to. Nothing in `Planning/` records it happening, and
[`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md) plus [`SESSION_HANDOVER.md`](../SESSION_HANDOVER.md) put
the whole deployment stack at written-but-unexecuted. The restore procedure has one manual
`docker compose stop`, one shell redirect into `docker compose exec -T`, and a filename with a
timestamp in it, typed by hand, at whatever hour this is discovered. Each of those is a plausible
place to get it wrong on the first attempt, and the first attempt is the one that counts.

### 2. Two volumes hold state and neither is in the archive

`mongodump` dumps Mongo. `deploy/docker-compose.yml` declares four volumes:

| Volume | Holds | In the backup? |
|---|---|---|
| `mongo-data` | read models **and** Chronicle's event log | yes |
| `caddy-data` | the local CA `tls internal` issues from | **no** |
| `chronicle-data-protection` | the kernel's ASP.NET Data Protection key ring | **no** |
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

1. **Do the restore once, on purpose, and write down what happened** — into a scratch stack, from a
   real archive, ending with `scripts/smoke.sh` green against the restored store. That single act
   discharges most of this record's value.
2. **Add the two volumes.** A `docker run --rm -v caddy-data:/from -v ./backups:/to` tar into the
   same directory, on the same schedule. Small, and it removes the "re-trust every phone" scenario.
3. **Fix the stale healthcheck comment and add the healthcheck**, now that the probes exist. Note
   the base image ships neither `curl` nor `wget`, which the compose file already flags — so this
   is either a tiny addition to the image or a `CMD` that uses what is there.
4. **Name the off-host destination.** Even "a USB disk plugged into the same box, synced by a
   systemd timer" is a decision; "point restic at it" is not.

**Done when:** an archive taken from a running stack has been restored into an empty one and
`scripts/smoke.sh` passes against the result, the archive set includes `caddy-data`, and
`deploy/README.md` records the date the rehearsal was performed and how long it took.

**Verify by:** the rehearsal itself, and then a nastier one — restore an archive into a stack whose
Mongo volume was removed entirely, so `mongo-init` has to re-initiate the replica set first. That is
the disk-failure case and it is the one the two documented commands do not cover on their own; the
README already anticipates it in a note, so the note is a hypothesis waiting to be run.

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
