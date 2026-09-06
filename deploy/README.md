# Deploying Varde

## Something is wrong right now

You are probably a parent, it is probably late, and somebody wants the app back. These three, in
order. Everything else in this file can wait until tomorrow.

```bash
ssh you@your-host
cd /opt/varde

docker compose ps                        # 1. what is up, and what is (unhealthy)
docker compose logs --tail=100 home      # 2. why — the reason is in the log, never in the response
./deploy.sh <previous-version>           # 3. put back the version that worked, from your laptop
```

The third one is run from your laptop, not the host: `VARDE_HOST=you@your-host ./deploy/deploy.sh
0.1.41`. Every deploy prints the version it is replacing as `currently deployed:` on its first line,
so the number you need is in the scrollback of the run that broke it.

| What `docker compose ps` shows          | What it means                                                                                                                                 |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `home` is `Up (healthy)`                | The app is serving and can reach both Mongo and Chronicle. The problem is elsewhere — start with the browser and the URL below.               |
| `home` is `Up (unhealthy)`              | The process is alive and `/health/ready` is failing, so Chronicle or Mongo is unreachable. `docker compose logs --tail=100 home` names which. |
| `home` is `Up` with no health at all    | It is still inside its 120-second start period. Wait, then look again.                                                                        |
| `home` is `Restarting`                  | It is crashing on boot. The log is the whole story, and it scrolls — `docker compose logs home \| head -50`.                                  |
| `mongo` is not `(healthy)`              | Nothing else can work. Everything depends on it, so fix this first.                                                                           |
| `caddy` is up but the browser times out | A name or firewall problem, not an app problem. See _Reaching the app_ below.                                                                 |

A `502` in the browser means Caddy is up and the app is not. That is deliberate: Caddy is not gated
on the app being healthy, so you get a page that says something rather than a refused connection
that says nothing.

---

One host. One `docker compose` stack. Images built by GitHub Actions, pushed to GHCR, pulled by the
host. No Kubernetes, no Pulumi, no private registry, no state file you must never lose.

The security boundary of this deployment is **the household** — the LAN, or the tailnet if you use
Tailscale. That is a deliberate architectural choice, not a shortcut: a single household with a
single process and single-digit concurrent users does not have the problems that an ingress
NetworkPolicy, an OIDC proxy or a Percona operator exist to solve.

---

## Topology

```
household LAN / tailnet
  │
  ▼
caddy  :80 :443              ← the ONLY container that publishes a host port
  │  tls internal (Caddy's own local CA)
  ▼
home   :8080                 ← ghcr.io/woksin/varde:<VERSION>, ASP.NET + the Vite bundle in wwwroot
  ├──► mongo      :27017     ← single-node replica set rs0. Read models AND Chronicle's storage.
  ├──► chronicle  :35000     ← cratis/chronicle:16.17.0, event store, TLS-multiplexed single port
  └──► aspire-dashboard :18889 (OTLP in)   :18888 (UI — SSH tunnel or tailnet only)

mongo-init   one-shot rs.initiate(), idempotent, runs before chronicle and home
backup       nightly mongodump → ./backups (bind mount, so it can be synced off-host)
```

Nothing except Caddy has a `ports:` mapping. Mongo, Chronicle and the dashboard are not listening on
any host interface, so from the LAN they simply do not exist.

### Files

| File                             | What it is                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `deploy/docker-compose.yml`      | The production stack. Copied to the host once.                                      |
| `deploy/Caddyfile`               | TLS + reverse proxy. Three variants; pick one. Copied to the host once.             |
| `deploy/deploy.sh`               | Run from your laptop. ssh + write version + pull + up.                              |
| `/Source/Varde/Dockerfile`       | Copies a pre-published `out/` onto the runtime image. Compiles nothing.             |
| `/.dockerignore`                 | Keeps the context small — **and re-includes `out/**/wwwroot`. Read the comment.\*\* |
| `/.github/workflows/build.yml`   | The PR gate.                                                                        |
| `/.github/workflows/publish.yml` | Builds and pushes the image. Deploys nothing, ever.                                 |

The repository root `docker-compose.yml` is the **development** stack (Chronicle's `-development`
image with its own bundled MongoDB, plus a dashboard). It deploys nothing. Do not confuse the two.

---

## First-time host setup

Do this once, by hand. It is one machine; a configuration-management tool would be more moving parts
than the thing it manages.

### 1. The host

Any x86-64 or arm64 box that stays on: an N100 mini PC, a Raspberry Pi 5, an old Mac mini running
Linux, or a small cloud VM. The image is built for `linux/amd64` and `linux/arm64`, so all of those
work. Budget ~4 GB RAM: Mongo and Chronicle each want about 1 GB under load.

### 2. Docker

```bash
# Debian/Ubuntu
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-plugin
sudo usermod -aG docker "$USER"   # log out and back in for this to take effect
```

Verify with `docker compose version` — the **plugin**, not the old standalone `docker-compose`.
`deploy.sh` calls `docker compose`.

### 3. Tailscale (recommended)

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```

This is the authentication story. Every device in the household joins the tailnet; nothing else can
reach the app. It replaces an entire identity-provider integration, and for one household it is a
better fit rather than a lesser one.

If you skip Tailscale, the app is reachable from anything on the LAN — including guest Wi-Fi if your
router does not separate it.

### 4. The stack directory

```bash
sudo mkdir -p /opt/varde/backups
sudo chown "$USER" /opt/varde /opt/varde/backups
```

Copy the two config files up (from a checkout of this repository on your laptop):

```bash
scp deploy/docker-compose.yml deploy/Caddyfile you@your-host:/opt/varde/
```

They are copied, not generated. When you change either one, `scp` it again and re-run `deploy.sh`.

### 5. Edit the Caddyfile on the host

Replace the placeholder hostnames in the active site block with what the host actually answers to —
its `.local` name, its `<host>.<tailnet>.ts.net` name, or both. The file explains the three TLS
variants; `tls internal` is active.

**The name in the Caddyfile is the name the household types.** Read _Reaching the app_ below before
choosing it — the shipped default, `varde.local`, depends on the host publishing mDNS, which not
every Linux box does out of the box.

### 5a. Reaching the app

Nothing else in this file said what to type into a browser, and it is the first thing anybody needs.

**The address is whatever name you put in the Caddyfile's active site block, over `https`.** There is
no path and no port: `https://varde.local/`. Caddy holds 443, the app is behind it, and 80 redirects.

Pick one of these three and make the Caddyfile agree with it.

| Way in                                      | What to type                         | What it needs                                                                                                                                                                                                                                                                |
| ------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The host's IP** — always works            | `https://192.168.1.42/`              | Add the literal IP as a site name in the Caddyfile. Certificate warnings on every device; `tls internal` cannot name an IP any browser will trust quietly. Good enough to prove the stack is up.                                                                             |
| **mDNS `.local`** — nice when it works      | `https://varde.local/`               | The host must actually publish the name. On Debian/Ubuntu that is `sudo apt-get install -y avahi-daemon`, and the name it publishes is the machine's hostname — so `varde.local` requires `sudo hostnamectl set-hostname varde`. Android does not resolve `.local` reliably. |
| **Tailscale MagicDNS** — the one to aim for | `https://varde.your-tailnet.ts.net/` | Tailscale on the host and on every device. Works off the LAN, on mobile data, at grandmother's house. Pair it with Caddyfile VARIANT 2 and the certificate warnings disappear entirely.                                                                                      |

Confirm the name resolves before blaming the app:

```bash
ping -c1 varde.local                              # does the name resolve at all
curl -kI https://varde.local/                     # does Caddy answer (expect HTTP/2 200)
curl -kI https://varde.local/health/ready         # does the app answer (expect 204)
```

`-k` skips certificate verification, which is exactly what a `tls internal` certificate needs from
`curl`. A browser will still warn until the root is trusted.

**Trusting the local CA**, once per device, so the household stops seeing warnings:

```bash
ssh you@your-host 'cd /opt/varde && docker compose cp \
    caddy:/data/caddy/pki/authorities/local/root.crt ./root.crt'
scp you@your-host:/opt/varde/root.crt .
```

Then install `root.crt` as a trusted root: iOS — AirDrop or mail it, install the profile, then
_Settings → General → About → Certificate Trust Settings_ and switch it on (the second step is the
one everybody misses). Android — _Settings → Security → Encryption & credentials → Install a
certificate → CA certificate_. macOS — Keychain Access, _System_ keychain, set to _Always Trust_.

⚠️ **`caddy-data` holds that CA.** Lose the volume and Caddy mints a new root, every device starts
warning again, and every one of those steps has to be repeated. It is a few kilobytes — see
_Backing up off the box_.

**The kitchen wall tablet.** Once it is signed in it stays signed in for 30 days with sliding
expiry, so it only re-authenticates if it sits unused for a month. That is only true because the
Data Protection key ring is on a volume now (`varde-data-protection`) — without it every deploy
signed the tablet out. Add the URL to the home screen so it opens without browser chrome; the app
ships a `manifest.webmanifest` for exactly this.

### 6. GHCR access

`ghcr.io/woksin/varde` is **private by default**. Either:

- Make the package public in GitHub → your profile → Packages → varde → Package settings. For a
  household app whose images contain no secrets this is the simplest choice; or
- Create a classic PAT with `read:packages` and log the host in once:

    ```bash
    echo "<PAT>" | docker login ghcr.io -u woksin --password-stdin
    ```

    The credential persists in `~/.docker/config.json`, so this is once per host, not once per deploy.

### 7. First deploy

```bash
VARDE_HOST=you@your-host ./deploy/deploy.sh <version>
```

The first run has no Mongo to snapshot; the script says so and continues. `mongo-init` runs
`rs.initiate()` once, then Chronicle and the app start.

### 8. The first administrator

**Do this on the first deploy, and then undo it.** A brand-new event store holds no members.
`Household/Members/Add` requires an administrator, and there is not one yet — so without this step
the app comes up healthy, the member picker renders an empty row of avatars, and that is the whole
application.

Two values in the host's `.env` create exactly one administrator on the next boot. You can add them
before step 7 and save yourself a round trip; the order below assumes you did not.

```bash
ssh you@your-host
cd /opt/varde
touch .env && chmod 600 .env       # do this FIRST — see below
cat >> .env <<'EOF'
Household__FirstAdministrator__Name=Mamma
Household__FirstAdministrator__Pin=8214
EOF
```

**`chmod 600 .env`, and do it before the PIN goes in.** `deploy.sh` creates `.env` with whatever the
host's umask gives it, which on a default Debian or Ubuntu install is `0644` — world-readable. The
next thing this file tells you to do is write a cleartext household PIN into it, and later a calendar
feed key, so the two instructions together were quietly asking you to publish a credential to every
account on the box. Once set, the permission survives: `deploy.sh` rewrites the file by `mv`-ing a
replacement over it, so re-check after any manual edit.

```bash
ls -l .env        # want: -rw------- 1 you you
```

Pick a real name and a real four-digit PIN. Then deploy as usual:

```bash
VARDE_HOST=you@your-host ./deploy/deploy.sh <version>
```

Confirm it worked before doing anything else:

```bash
ssh you@your-host 'cd /opt/varde && docker compose logs home | grep -i administrator'
```

| What the log says                                                         | What happened                                                                                                                                             |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Created the household's first administrator, Mamma.`                     | It worked. Go and sign in.                                                                                                                                |
| `The household already has members - no first administrator was created.` | Nothing was added. Expected on every boot after the first.                                                                                                |
| `The household refused the configured first administrator: …`             | Your values were rejected — the message is the household's own. Fix `.env`, redeploy.                                                                     |
| `Could not create the household's first administrator`                    | It could not read the member list and refused to guess. Check that Chronicle and Mongo are up, then restart.                                              |
| _nothing_                                                                 | **Ambiguous — see below.** The bootstrap saw no configuration. That is either a typo, or the correct and expected output after you removed the two lines. |

#### When the log says nothing at all

This row used to read "neither value reached the container", and that is only half of it. `nothing`
is also the **correct** output on every boot for the rest of the household's life, which makes it the
row an operator hits on their _second_ visit and misreads as a failure.

Both states produce identical silence for the same reason: `Bootstrap` logs
`No first administrator is configured` at **`Debug`**, and there is no `Logging` section in
`Source/Varde/appsettings.json`, so the default minimum level is `Information` and the line is never
emitted. Nothing is wrong with the code; the message just cannot be seen at the shipped verbosity.

Two ways to tell the two apart. Use the first — it is one command and it answers directly:

```bash
# Does the container hold a VALUE, or just the empty defaults compose always passes?
docker compose exec home printenv | grep FirstAdministrator
```

| What that prints                                                    | What it means                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Household__FirstAdministrator__Name=Mamma` (a value after the `=`) | The values arrived. The silence is a real problem — the bootstrap should have said something. Go to _Could not create…_ above.                                                                                                                           |
| `Household__FirstAdministrator__Name=` (empty, both lines)          | Nothing arrived. If `.env` still has the lines: they did not interpolate — check for a **single** underscore where there should be two, and that you re-ran `deploy.sh`. If `.env` no longer has them: **this is the finished state.** Nothing is wrong. |
| _no output at all_                                                  | You are looking at the wrong service or the container is not running.                                                                                                                                                                                    |

⚠️ The variables are **always present and always printed**, because `docker-compose.yml` passes them
as `${Household__FirstAdministrator__Name:-}` — an unset value becomes an empty one rather than an
absent one. So `grep FirstAdministrator` finding two lines proves nothing on its own; what matters is
whether there is anything after the `=`.

The second way makes the app say it out loud, which is worth knowing for any other `Debug` line too:

```bash
# Add to .env, redeploy, read the log, then remove it again.
Logging__LogLevel__Varde.Household.Bootstrap=Debug
```

With that set, the silent case prints `No first administrator is configured - the household bootstrap
has nothing to do`, and "the bootstrap ran and found nothing" stops being indistinguishable from "the
bootstrap never ran".

Now open the app from a phone on the LAN — see _Reaching the app_ for what to type — tap the one
avatar, enter the PIN, and add the rest of the household from the Household screen.

#### Then remove both lines

```bash
ssh you@your-host
cd /opt/varde
grep -v '^Household__FirstAdministrator__' .env > .env.next && mv .env.next .env
docker compose up -d
```

**Why this is not optional housekeeping.** The PIN is written to `.env` in cleartext, and it is in
your shell history too. It reaches the event store _hashed_ — `Add.Provide` runs it through
`PinHasher` before anything is appended, and the raw value never touches the ledger — so the stored
credential is fine. The `.env` line is the problem: it is a real credential at rest on the host, next
to a compose file that anybody with shell access is already reading. Deleting it costs one command.

Leaving the lines in place is not _dangerous_ — the bootstrap refuses to run against a household that
already has members, so no second administrator appears no matter how many times you redeploy. It is
the cleartext PIN sitting on disk that you are cleaning up, nothing else.

#### Never boot with `ASPNETCORE_ENVIRONMENT=Development` to get in

This was the only known way in before the bootstrap existed, and it is worse than the problem. It
does three things at once, and two of them cannot be undone:

1. It **disables the authorization fallback policy** (`Source/Varde/Program.cs`), so every generated
   command and query on the household's real event store is anonymous for as long as the container
   runs.
2. It **seeds Mamma, Pappa and Emily — PIN `1234` for all three** — into the household's real store.
3. It makes the store non-empty, so neither the seeder nor the bootstrap will ever run again.

Point 2 is permanent. There are 47 `[EventType]` records in this repository and **not one of them
retires a member**: `MemberJoinedHousehold` has no counterpart, and there is no `Remove` slice. Three
people who do not exist stay on the member picker forever, and `UniqueMemberNameConstraint` then
refuses the real child her own name. `Source/Varde/Dockerfile` and `/.dockerignore` each
independently delete `appsettings.Development.json` for exactly this reason.

### 8a. Surviving a power cut

**`restart: unless-stopped` is not a boot policy.** After a power cut the Docker daemon starts and
restarts each container that was running — independently, all at once, in whatever order it happens
to reach them. It does **not** replay `depends_on`. So Chronicle and the app can be up and connecting
before Mongo has elected itself a primary, and `mongo-init` may not run at all. Usually it settles
after a few restarts; sometimes it does not, and the household finds an app that never came back.

A one-shot unit that brings the stack up through `docker compose` on boot fixes it, because compose
is the thing that knows the ordering. This is deliberately **not** a file in the repository: it names
a host path and a host user, so it belongs on the host it describes.

Write `/etc/systemd/system/varde.service`:

```ini
[Unit]
Description=Varde household stack
Requires=docker.service
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/varde
# Compose reads .env itself; EnvironmentFile is not needed and would double-parse the quoting.
ExecStart=/usr/bin/docker compose up -d --remove-orphans
ExecStop=/usr/bin/docker compose stop
# A cold boot pulls nothing, but Mongo electing a primary and Chronicle starting take a while, and
# `up -d` with service_healthy conditions waits for them.
TimeoutStartSec=600

[Install]
WantedBy=multi-user.target
```

Then:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now varde.service
sudo systemctl status varde.service
```

Two things worth knowing:

- `Type=oneshot` with `RemainAfterExit=yes` is correct here. The unit is not a process to supervise —
  `docker compose up -d` returns immediately and the containers are the daemon's business. systemd's
  job is to run it once, in the right order, after the network and Docker are up.
- `ExecStop` uses `stop`, not `down`. `down` removes containers and the network on every shutdown and
  reboot, which is slower and turns an ordinary restart into a full recreate.

Test it the only way that means anything: `sudo reboot`, then open the app from a phone.

### 9. Backing up off the box

**Everything above lives on one disk, and that disk is the single point of total loss.** The nightly
dump, the volumes and the host are the same piece of hardware; a failed SSD takes all three at once.
This step is the only one on the list that cannot be redone in an evening afterwards.

#### What has to leave the machine

| What                                       | Where                             | Why it matters                                                                   | If you lose it                                                                                                                                                           |
| ------------------------------------------ | --------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `backups/*.archive.gz`                     | `/opt/varde/backups` (bind mount) | The event store and the read models. Every chore, every completion, every krone. | **Unrecoverable.** The app's whole proposition is that the record accumulates.                                                                                           |
| `backups/caddy-data.tar.gz`                | written by `backup`               | The local CA root `tls internal` issues from.                                    | Caddy mints a new root and every phone, tablet and laptop in the house warns again until it is re-trusted, by hand, one device at a time — including a seven-year-old's. |
| `backups/varde-data-protection.tar.gz`     | written by `backup`               | The key ring the authentication cookie is encrypted with.                        | Everyone is signed out once, including the wall tablet. Recoverable — but it is the failure this volume was added to stop.                                               |
| `backups/chronicle-data-protection.tar.gz` | written by `backup`               | The Chronicle kernel's own key ring.                                             | Signed out of the Workbench. Cheap; it is backed up because it costs one line, not because it matters.                                                                   |
| `.env`                                     | `/opt/varde/.env`                 | Version, feed key, any host-local setting.                                       | Rebuildable by hand, but you have to remember what was in it. Note it holds secrets — encrypt the copy.                                                                  |

`mongo-data` deliberately is **not** on that list: the nightly dump is its copy, and it is the copy
that can actually be restored into a different MongoDB version.

⚠️ **This table used to list two named volumes and to say they had to be copied by hand. There are
three, and the third was in no list anywhere** — `docker-compose.yml` declares **five** volumes
(`mongo-data`, `chronicle-data-protection`, `varde-data-protection`, `caddy-data`, `caddy-config`),
and `chronicle-data-protection` had been added underneath a table that was never updated. Count them
with `docker volume ls` or by reading the `volumes:` block, not from prose.

#### Getting the volumes out

**The `backup` service now does this itself**, on the same schedule as the dump: the three volumes are
mounted into it read-only and tarred into `/backups` beside the archives, each written to a `.part`
file and renamed only on success. Nothing has to be remembered and nothing has to be typed.

They are deliberately **unable to fail the dump** — a missing or unreadable volume logs
`volume backup FAILED <name>` and leaves `LAST-OK` alone, because the dump is the thing that cannot
be rebuilt and these three can. And they overwrite rather than accumulate: they change rarely, and the
newest is the only copy worth having.

⚠️ **Verified in a throwaway container, not on a live stack**: the tar step was exercised against a
directory that exists, a directory that does not, and a forced failure, and it behaved correctly in
all three. It has **not** been watched running against real Docker named volumes, because the
rehearsal never started Caddy. Check `ls /opt/varde/backups` after the first deploy that includes this.

That puts everything in one directory. Now get that directory off the box:

```bash
# restic to a second machine, a NAS, or a cloud bucket. Run it from cron on the host.
restic -r sftp:backup@nas:/varde backup /opt/varde/backups
restic -r sftp:backup@nas:/varde forget --keep-daily 30 --keep-weekly 12 --keep-monthly 24 --prune

# or plain rclone, if the target is object storage
rclone sync /opt/varde/backups remote:varde-backups
```

⚠️ **Prune off the box, never on it.** The `backup` service keeps every archive by default
(`BACKUP_RETENTION_DAYS=0`) precisely so that the only automatic deletion in this system happens
where there is more than one copy. Deleting the on-box archive on a timer, when it is also the only
archive, is not retention.

#### Is it actually running?

```bash
cat /opt/varde/backups/LAST-OK          # UTC timestamp of the last dump that succeeded
```

`deploy.sh` prints this file's age at the start of every deploy and warns loudly past 48 hours. That
line exists because the alternative — `backup ok` in a container log — is indistinguishable from
three weeks of silent failure, and silent failure is how a recoverable incident becomes total loss.
If the file is missing or stale: `docker compose logs --tail=50 backup`.

---

## Deploying

```bash
VARDE_HOST=you@your-host ./deploy/deploy.sh 0.1.42
```

Idempotent and safe to re-run — if you are not sure whether the last run finished, run it again.

`VARDE_DIR` overrides the stack directory (default `/opt/varde`).

**Publishing is not deploying.** `publish.yml` builds and pushes an image and stops there. It never
touches this host. Rolling a version out is this command, at a time you chose.

**Where versions come from.** `publish.yml` derives `0.1.<run number>` today, because this
repository has no `major`/`minor`/`patch` labels for `cratis/release-action@v1` to read. The
workflow comment explains how to switch to real semver when the labels exist. Whatever the scheme,
the tag is exact — never `:latest`. `docker-compose.yml` uses `${VARDE_VERSION:?…}` so a deploy
with no version set fails loudly at parse time instead of quietly running whatever `:latest` was.

---

## Rolling back

```bash
VARDE_HOST=you@your-host ./deploy/deploy.sh 0.1.41
```

That is the whole procedure. Same command, previous tag. This is exactly why images are pinned to
exact tags: rollback is not a special mode, it is a deploy that happens to go backwards.

`deploy.sh` prints the currently deployed version before it changes anything, and takes a `mongodump`
snapshot into `backups/pre-deploy-<timestamp>.archive.gz` first — so rolling back a version that
migrated something is survivable. `docker image prune -f` removes untagged layers only, never the
previous version's image, so the rollback pull is usually a no-op.

---

## Backups, and the restore

The `backup` service dumps the whole Mongo instance to `/opt/varde/backups/home-<ts>.archive.gz`
once every 24 hours (immediately on stack start, then every 86400s), writes `backups/LAST-OK` on
success, and **keeps every archive**. A failed dump deletes its own partial file, so a truncated
archive can never be mistaken for a good one.

The dump is taken with `--oplog`, which is what makes it restorable rather than merely written.
`mongodump` reads collections one after another from a live server, so without it a chore completed
while the dump was running can land in the event store's collection and not in the read model's — a
snapshot of a moment that never existed. `--oplog` also captures the oplog entries written during the
dump, and `mongorestore --oplogReplay` applies them to bring every collection to one instant.

⚠️ **Restoring an `--oplog` archive without `--oplogReplay` silently gives back the inconsistent
snapshot.** No error, no warning. The commands below carry the flag; keep them that way.

**Retention is off by default** — `BACKUP_RETENTION_DAYS=0`. It used to be 14, which made the backup
service also a deletion service: a corruption noticed on day 15 was unrecoverable. A household of
four writes a handful of events a day and the archives are gzipped, so a full year is single-digit
gigabytes. Prune off the box instead, where more than one copy exists — see _Backing up off the box_.
Set a positive number of days only for a specific disk with a specific problem.

**An untested backup is not a backup.** ✅ **It has now been tested — 2026-08-11, twice, end to end,
against this compose file.** What that rehearsal found is written into the three subsections below;
the summary is that the restore works and the two commands are right, and that everything _around_
them had a defect. Full account, including the exact commands and the measurements:
`../Planning/agent-reports/2026-08-11-the-restore-run-for-the-first-time.md`.

Re-run it after any change to this file, to the Mongo version, or to an event shape. It costs about
forty minutes.

### Restore — the two commands

```bash
# 1. Stop the app so nothing writes while the data underneath it is being replaced.
#    Mongo stays up; it is what you are restoring INTO.
ssh you@your-host 'cd /opt/varde && docker compose stop home chronicle'

# 2. Restore. --drop replaces each collection in the archive; --gzip matches how it was written;
#    --oplogReplay applies the oplog the dump captured, which is what makes it consistent.
ssh you@your-host 'cd /opt/varde && docker compose exec -T mongo \
    mongorestore --archive --gzip --drop --oplogReplay' < backups/home-20260806T033000Z.archive.gz
```

Then bring it back up:

```bash
ssh you@your-host 'cd /opt/varde && docker compose start chronicle home'
```

⚠️ **DO NOT HAND THE TABLET BACK THE MOMENT IT ANSWERS. A restored store serves wrong answers for a
window after it comes up, and they are the money-affecting kind.** Measured twice on 2026-08-11, on
two independently restored stacks: `scripts/smoke.sh` run as soon as `/health/ready` answered 204
failed the _already-done-today_ assertions — the same chore was completed and **paid three times over**,
and the run reported _"she is owed 10 kr more, once and only once"_ as a failure. The identical suite
on the identical store, after the app was restarted and given roughly half a minute, passed with zero
failures. Before the backup, on the same data, it had passed 28 of 28.

So the app comes up before its projections have caught up, and `Chores/Complete`'s refusal rule reads
a read model that has not yet been rebuilt. Nothing is corrupted — the events are all there and the
projection settles by itself — but a child tapping _done_ in that window is paid for every tap.

**Wait for it before letting the household in**, and check rather than counting seconds. The read
models are consistent with the log when every observer's watermark has reached the log's highest
sequence number:

```bash
ssh you@your-host 'cd /opt/varde && docker compose exec -T mongo mongosh --quiet --eval "
  const log  = db.getSiblingDB(\"Varde+es+Default\").getCollection(\"event-log\");
  const top  = log.find({}).sort({_id:-1}).limit(1).toArray()[0];
  const rm   = db.getSiblingDB(\"Varde\");
  const behind = rm.getCollectionNames()
      .flatMap(c => rm.getCollection(c).find({__lastHandledEventSequenceNumber: {\$lt: top._id}}).toArray().map(d => c))
      .filter((v,i,a) => a.indexOf(v) === i);
  print(behind.length ? \"STILL CATCHING UP: \" + behind.join(\", \") : \"caught up to \" + top._id);
"'
```

⚠️ **A read model can be legitimately behind, so read that output with judgement rather than waiting
for it to be empty forever.** `MemberCompletionLog` does not observe `RewardSettled`, so its watermark
sits below the log's highest sequence whenever the most recent events were payouts — that is correct
and permanent, not lag. This trap cost real time during the rehearsal: a watermark of 132 against a
log at 135 read exactly like a stalled projection and was fully correct. What you are waiting for is
the number to **stop moving**, not to reach the top.

#### Then prove the restore, rather than looking at it

```bash
CHRONICLE=varde-mongo-1 scripts/smoke.sh
```

⚠️ **`CHRONICLE` is the container holding MONGO, and in this stack that is not Chronicle.**
`scripts/smoke.sh` defaults it to `<project>-chronicle-1`, which is right for the dev stack — there
the `-development` image bundles its own Mongo. Here Mongo is its own service, so the default finds no
`members` collection and the script reports _"has the seed run?"_ against a perfectly restored
database. Set it to `<project>-mongo-1`.

⚠️ **And do not verify a restore with `curl`.** The member picker and the chores catalogue are
observable queries: they answer **202** with an empty envelope and stream their rows over SSE, so
`curl .../all-members` shows an empty household on a fully restored one. Use a browser —
`node scripts/browser-check.mjs` is the harness, and during the rehearsal it was the instrument that
could tell a restored household from a re-seeded one.

**Plant something unguessable before you trust any of this.** A re-seed produces a household that
looks entirely healthy: three members, nine chores, a plausible event log. During the rehearsal a
wiped-and-re-seeded store measured **109 events and 618 documents** against the real store's **129 and
650** — close enough that a count would have passed it. What separated them was a chore titled
_"Polere trappegelenderet 7391"_ and a balance of exactly **115 kr**, neither of which any seeder
produces. Check for a specific fact, never for a plausible quantity.

Notes worth having read before you need them:

- The archive holds **every** database, including Chronicle's own event store. Restoring it rewinds
  the event log and the read models together, which is what you want — restoring only one of the two
  leaves projections describing events that no longer exist.
- `--drop` drops collections present in the archive. A collection created _after_ the backup is not
  in the archive and therefore survives the restore. If you need a truly clean slate, remove the
  `mongo-data` volume first (`docker compose down`, `docker volume rm varde_mongo-data`,
  `docker compose up -d`) and let `mongo-init` re-initiate the replica set before restoring.
- If you copied the archive to the host already, drop the `< …` redirect and use
  `docker compose exec -T mongo mongorestore --archive=/backups/home-<ts>.archive.gz --gzip --drop --oplogReplay`.
- A `pre-deploy-<ts>.archive.gz` from `deploy.sh` restores exactly the same way. Those are taken with
  `--oplog` too.

---

## The calendar feed

The household types an appointment once, on the tablet, and it appears on every phone in the family —
no app installed, no account, and the phone's own reminder fires because the family subscribed to a
calendar rather than because Varde pushed a notification at them. It is the only route in this
product to "my phone tells me", and it costs one setting.

**Off by default.** With no key configured both routes answer `404`, which is the only safe default
for a surface authentication cannot reach.

### Turning it on

```bash
ssh you@your-host
cd /opt/varde
ls -l .env                                    # must be -rw------- ; see "The first administrator"
printf 'Household__CalendarFeedKey=%s\n' "$(openssl rand -hex 24)" >> .env
docker compose up -d
grep '^Household__CalendarFeedKey=' .env      # this is the value you need below
```

`openssl rand -hex 24` is 48 hex characters. It is guessed rather than cracked, so length is the
whole defence — do not shorten it to something typeable.

### The two URLs

| Feed                | URL                                                                      |
| ------------------- | ------------------------------------------------------------------------ |
| The whole household | `https://<your-host>/api/calendar/feed/household.ics?key=<KEY>`          |
| One member          | `https://<your-host>/api/calendar/feed/member/<member-id>.ics?key=<KEY>` |

A member's feed carries that member's entries **and** every entry with no owner, because a parent
subscribing to her own feed and not seeing the family trip would reasonably conclude the feed was
broken. Member ids are GUIDs; the household feed is the one to start with.

Check it answers before handing the URL to a phone:

```bash
curl -k "https://<your-host>/api/calendar/feed/household.ics?key=<KEY>" | head -8
```

Expect `BEGIN:VCALENDAR`. A `404` means the key is wrong, or none is configured, or the stack was not
recreated after the `.env` edit — the response deliberately does not distinguish those.

### ⚠️ The URL is the credential

There is no cookie and no sign-in here. A subscription client is a background fetcher with no session
and no way to be given one, so the key travels in the query string as a bearer token: **anyone
holding that URL can read the household's calendar, from anywhere they can reach the host.** That is
the same mechanism Google and Apple use for private calendar URLs, and it has the same property.

- Do not paste a feed URL into a group chat, a shared document, or a screenshot.
- It is a secret at rest in `.env`, in your shell history, and in the calendar settings of every
  device that subscribes.
- **Rotating it is silent.** Change the key and every subscribed phone keeps polling the old URL and
  simply stops updating — no error anywhere, on any device. Treat a rotation as "re-subscribe every
  phone in the house", and expect to be asked why the calendar stopped changing.
- There is no per-member key and no revocation list. Revoking one device means rotating the key and
  re-subscribing the others.

### Subscribing

**Google Calendar** — desktop browser only; the Android app cannot add a subscription.
_Other calendars → From URL_, paste, _Add calendar_. ⚠️ Google fetches on its own schedule and is
widely observed to take many hours, sometimes a day, to pick up changes. It is not broken; it is
Google. If the household wants same-hour updates, use the phone's native calendar instead.
Google must also be able to **reach the host** — a `.local` name or a tailnet name will not work, and
`tls internal` will not be trusted. Google is only realistic if the host has a public name with a
publicly trusted certificate, which is Caddyfile VARIANT 3 and carries its own warnings.

**iOS / iPadOS** — the one that actually works well on a household LAN.
_Settings → Apps → Calendar → Calendar Accounts → Add Account → Other → Add Subscribed Calendar_,
paste the URL, _Next_, _Save_. Then _Fetch New Data_ to choose how often it refreshes. Over Tailscale
this works off the LAN too. If the certificate is not trusted the subscription fails silently — trust
the root first (_Reaching the app_).

**macOS** — Calendar → _File → New Calendar Subscription_, paste, and set _Auto-refresh_.

**Android** — no native subscription support. Subscribe in Google Calendar on a desktop and let it
sync, with the reach caveat above.

### What has never been tested

Written down rather than assumed. **No calendar client has ever subscribed to this feed.** What is
verified is that the routes are mapped and the guard works: with no key both answer `404`; with a key
configured, a wrong key answers `404` and the correct key answers `200 text/calendar; charset=utf-8`
carrying a well-formed `BEGIN:VCALENDAR` document. Whether Google or Apple _accepts_ that document,
renders the entries, and refreshes on a schedule anybody is happy with is unknown. Subscribe one
device and confirm before telling the household it works.

There is also no UI: the key is set by hand in `.env`, the URLs are assembled by hand, and there is
no key-rotation command. That is scope, not oversight — see `Planning/design/CALENDAR.md` §5.

---

## Reaching the dashboard, Mongo and Chronicle

None of them are published to the host. That is on purpose — the Aspire dashboard runs unsecured and
anonymous, and it shows every trace, log and metric the app emits, including request URLs.

```bash
# Aspire dashboard
ssh -L 18888:localhost:18888 you@your-host
# then open http://localhost:18888

# Mongo shell
ssh you@your-host 'cd /opt/varde && docker compose exec -it mongo mongosh'

# Chronicle Workbench
ssh -L 35000:localhost:35000 you@your-host
```

Over Tailscale you can reach the host directly by its tailnet name without the tunnel, but the
container ports are still unpublished — use `docker compose exec`, or add a temporary `ports:`
mapping and remember to remove it.

### Rebuilding a read model without deleting the household

First distinguish a derived-model problem from an event-evolution problem:

- A clean but stale or missing read model after its projection changed needs a **replay**.
- `An element of type 'String' cannot be converted to a 'System.Int32'` from
  `EventConverter.ResolveContent` means an older event no longer matches its schema. A replay cannot
  read through that; restore the compatible build and introduce an event revision or migration.

For a read-model replay:

1. Take and verify a backup first. Never remove the Chronicle or Mongo volumes.
2. Deploy the projection change.
3. Open Chronicle Workbench through the tunnel above, authenticate, and select the `Varde` event
   store and its namespace.
4. Find the observer that owns the changed read model and replay it from the beginning. Workbench
   labels can move between Chronicle versions; confirm the observer and event store before starting.
5. Keep the household off the affected screen while replay runs. `/health/ready` only says the
   process and stores answer; it does not say projections have caught up.
6. Query the rebuilt model, run `scripts/smoke.sh`, and use `scripts/browser-check.mjs` for observable
   queries. `curl` cannot read their streamed rows.

Chronicle's current [rebuild scenario documentation](https://cratis.io/chronicle/scenarios/rebuild-a-read-model/)
describes the sequence as deploy, replay the observer from Workbench (or programmatically), then
query the model to confirm the new logic. This repository has
not yet rehearsed a production-shaped replay, so these steps are a runbook to verify, not a claim that
one has already succeeded.

---

## Version pinning that must move together

| Thing                  | Where                                                 | Today                                  |
| ---------------------- | ----------------------------------------------------- | -------------------------------------- |
| Chronicle NuGet        | `Directory.Packages.props` → `CratisChronicleVersion` | `16.45.0`                              |
| Chronicle image (prod) | `deploy/docker-compose.yml` → `chronicle.image`       | `cratis/chronicle:16.45.0`             |
| Chronicle image (dev)  | root `docker-compose.yml`                             | `cratis/chronicle:16.45.0-development` |

The client and the kernel negotiate wire shapes. A drifted pair fails in ways that look like domain
bugs rather than version bugs, which is the expensive kind of failure. Change all three in one
commit or none.

### Everything else is pinned exact too

There are no floating tags left in `deploy/docker-compose.yml`. `deploy.sh` runs `docker compose
pull` on every deploy, so a floating tag turned each deploy into an unannounced upgrade of whatever
had moved — and rolling back the app's tag rolls back only the app.

| Image                                     | Pinned to                                          | What it was floating on                                            |
| ----------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| MongoDB — `mongo`, `mongo-init`, `backup` | `mongo:8.0.28`                                     | `mongo:8`, which resolved to **MongoDB 8.2.12**, not an 8.0 at all |
| Caddy                                     | `caddy:2.11.4`                                     | `caddy:2` — same digest at the time of pinning, so nothing moved   |
| Aspire dashboard                          | `mcr.microsoft.com/dotnet/aspire-dashboard:13.4.2` | `:latest` — same digest at the time of pinning                     |

**The MongoDB one was not a no-op, and it is the reason this mattered.** `mongo:8` was serving 8.2,
which is a MongoDB _minor_ release: MongoDB stops patching a minor release as soon as the next one
ships, so a home server that is deployed and forgotten drifts off the security-fix track unless
somebody is chasing it. `8.0` is a _major_ release with a five-year lifecycle. That is the line a
household box wants.

It is also the concrete version of the rollback problem. Mongo refuses to start against a `/data/db`
written by a newer server, so if a routine `docker compose pull` had moved the minor version, going
back would have meant restoring a dump — not re-deploying the previous tag. "Roll back to the
previous version" was simply untrue for that one class of failure.

Moving MongoDB deliberately is fine. Move all three services at once, read the release notes for the
jump, and **take a backup first** — the pre-deploy snapshot only covers the app version.

---

## The rename to Varde

The app was renamed from **HomeApp** to **Varde** — a cairn, the stack of stones marking a mountain
route. **It has happened.** Everything here uses the new names: assembly `Varde.dll`, solution
`Varde.slnx`, paths `Source/Varde/`, namespace `Varde.*`, image `ghcr.io/woksin/varde`, stack
directory `/opt/varde`, environment variables `VARDE_HOST` / `VARDE_DIR` / `VARDE_VERSION`.

It was done before the first deploy on purpose, because two of the names are **data** rather than
code and only the empty state made them free:

- The Chronicle **event store name**, `"Varde"` in `Source/Varde/Program.cs`. It is the key every
  stream is filed under; changing it after events exist does not migrate them, it orphans them.
- The MongoDB **database name**, `Varde` in `Source/Varde/appsettings.json` and in
  `Cratis__MongoDB__Database` below. Same shape of problem, for the read models.

Both would have read as total data loss rather than as a config change — the app boots clean against
an empty store and every screen comes back empty. Nothing had ever run, so there was nothing to
orphan. **That window is now shut**: after the first real deploy neither name can move again without
a dump-and-reload.

### The image name, which used to be a trap and no longer is

The image line below is `ghcr.io/woksin/varde`, and `publish.yml` derives what it actually pushes
from `$GITHUB_REPOSITORY`, lowercased.

✅ **The GitHub repository was renamed to `woksin/Varde` on 2026-08-10**, so the two agree and nothing
in the workflow needed editing. GitHub redirects the old remote URL, so existing checkouts keep
working.

⚠️ This section used to say the rename was still owed and to suspect the mismatch first if
`deploy.sh` failed on the pull. **That advice is now wrong** and would send you chasing a problem
that no longer exists — which is why the paragraph is corrected rather than deleted. If a pull does
404, check that the version tag exists and that the GHCR package is public.

### Deliberately not renamed

- **The `home:` compose service**, its `OTEL_SERVICE_NAME=home`, and the `home-<ts>.archive.gz`
  backup filenames. These are internal to the compose network — a service name Caddy proxies to and
  a filename prefix — and none of them is user-visible or namespaced to the product. Renaming them
  would also invalidate the restore commands above, which name archives by that prefix. Free to
  change later; there is no data argument forcing it now.
- **`homeapp-chronicle-1` in `scripts/smoke.sh`.** Compose derives a container name from the
  _project_, which it takes from the checkout directory — still `HomeApp`. That default is correct
  as written and renaming it would break the script today. It moves when the directory does, not
  when the product name does.

---

## What has NOT been verified

Written down rather than assumed, because a deployment document that overstates its confidence is
worse than one that admits gaps.

None of the following could be executed in the environment these files were written in — no Docker
daemon, no GitHub Actions runner, and a standing instruction not to run `dotnet`, `docker` or `yarn`
because other work was building concurrently.

1. **No image has ever been built.** `Source/Varde/Dockerfile`, `/.dockerignore` and the publish
   workflow are unrun. The `!**/out/**/wwwroot` re-include is reproduced from a repository where it
   is proven, and its pattern semantics were reasoned through against Docker's matcher — but not
   executed here.
2. ✅ **Executed 2026-08-11 — the data plane comes up.** `docker compose config` parses, the `mongo`
   healthcheck answers, `mongo-init`'s `rs.initiate()` runs and is idempotent across restarts, and
   startup ordering behaves as declared. `caddy` and `home` were **not** started (no image was built
   and publishing 80/443 on a shared machine was not acceptable), so this covers `mongo`,
   `mongo-init`, `chronicle` and `backup` only.

    ⚠️ **And it found one thing that stops the stack dead — see item 3.**

3. ⚠️ **DISPROVED, AND THE REAL FAULT IS WORSE. `cratis/chronicle:16.17.0` REFUSES TO START AT ALL
   WITH THIS COMPOSE FILE.** The connection string named here was suspected of being the weak line;
   it is not. The client never gets the chance to be wrong, because the **kernel** exits on boot:

    ```
    fail: Cratis.Chronicle.Server.Kernel[714488696]
          No TLS certificate is configured. The Chronicle port requires a certificate to serve
          gRPC and HTTP on a single port
    crit: Cratis.Chronicle.Server.Kernel[642275441]
          Unhandled exception occurred (terminating: True)
          System.InvalidOperationException: … Provide one through Tls:CertificatePath (and
          Tls:CertificatePassword) in configuration.
    ```

    Nothing in `deploy/` sets `Tls:CertificatePath`. The `-development` image the dev stack uses ships
    a self-signed certificate — which is exactly why `skipTlsValidation=true` is right on the _client_
    and why this was never noticed; the release image ships none. Under `restart: unless-stopped` it
    crash-loops, and **`chronicle` has no healthcheck**, so `docker compose ps` reports it `running`
    between restarts. The app's own `/health/ready` does catch it (503, _"chronicle down, mongodb up"_)
    and Caddy would answer 502.

    **This deployment cannot work until Chronicle is given a certificate.** Deciding what to give it —
    a mounted self-signed pair, or terminating at Caddy and re-encrypting — is a real choice and is not
    made here. Everything below this line was rehearsed with the `-development` image substituted for
    the kernel, with storage still pointed at the `mongo` service, so the backup and restore findings
    are unaffected: the data lives in `mongo-data` either way and that is what `mongodump` reads.

4. **Whether the plain Chronicle image demands client credentials.** Still unknown, and now known to
   be unreachable behind item 3 — the kernel never got far enough to accept or refuse a connection.
5. ✅ **Executed 2026-08-11 — `mongodump` is in the image and `--oplog` works against this replica
   set.** The tools are present, `--oplog` reads `local` on an unauthenticated single-node `rs0`
   without complaint, and a real archive was written, verified as gzip, and restored.

    ⚠️ **But the predicted symptom happened for an unpredicted reason, and it happened on every fresh
    stack.** The first automatic dump — the one that exists to prove the backup path works — **always
    failed**, with `backup FAILED` and no `LAST-OK`, exactly as this item anticipated. The cause was
    not permissions: `backup` depended only on `mongo` being _healthy_, and that healthcheck answers
    before `rs.initiate()` has run, so the dump raced the replica-set initiation and lost with
    `error getting oplog start: … no documents in result`. It then slept 86400 seconds, so a newly
    deployed household had **no backup for 24 hours** while `deploy.sh` called the missing marker
    _"expected on the very first deploy"_.

    Fixed by adding `mongo-init: service_completed_successfully` to `backup`'s `depends_on`, and
    verified by mutation: the identical `up` on an identical fresh stack went from `backup FAILED` to
    `backup ok` with the archive and `LAST-OK` both written.

    ⚠️ **`--quiet` was also hiding the reason.** A failing dump logged `backup FAILED <ts>` and nothing
    else — measured, the captured stderr of a failing `mongodump --quiet` is the **empty string**. The
    flag is gone; output is captured and echoed only on failure, so a healthy run is as quiet as before.

6. **The image's frontend has never been built by CI.** `yarn install`, `yarn build` and the whole
   suite now run locally and pass, and `yarn.lock` _is_ tracked (`.gitignore` line 303 re-includes it
   with `!/yarn.lock`), so the original blocker here is gone. What remains unproven is the same
   sequence inside the Docker build, which is item 1.
7. **The `home` healthcheck has never run inside a container.** It now exists:
   `Source/Varde/Health/HealthEndpoints.cs` maps `/health/live` and `/health/ready`,
   `Source/Varde/Dockerfile` installs `curl` for it, and `docker-compose.yml` polls
   `/health/ready` every 15s after a 120s start period. What is unverified is the container half —
   that `apt-get install curl` succeeds on the `aspnet:10.0-noble` base for both architectures, and
   that the probe passes inside the compose network. The endpoints themselves _are_ verified against
   a locally-run app by `scripts/smoke.sh` and `scripts/production-reachability.sh`.
   ⚠️ If `home` sits at `(unhealthy)` while the app is plainly working, suspect `curl` before
   suspecting the app: `docker compose exec home curl -fsS -o /dev/null http://localhost:8080/health/ready`.
8. **The first-administrator bootstrap has never run against a real stack.** Its specs pass
   in-process — including one that drives the real `Add` command as a trusted system actor and
   asserts the appended `MemberJoinedHousehold` — but no container has executed it, so the two
   environment variables have never been shown to _arrive_ through compose interpolation. If the log
   says nothing at all on a fresh store, that is the first thing to check:
   `docker compose exec home printenv | grep FirstAdministrator`.
9. **Whether `aspnet:10.0-noble` carries tzdata.** `Household__TimeZone=Europe/Oslo` is now set
   explicitly, but `HouseholdClock` falls back to UTC _silently_ on a zone it cannot resolve, and
   nothing has confirmed the image can resolve this one. The symptom is a board that rolls over one
   or two hours late; the check is in the comment beside the setting in `docker-compose.yml`.
10. **The Data Protection key ring has never been persisted to a Docker volume.** The mechanism _is_
    verified against a locally-run Production app: pointed at a writable directory the app writes a
    `key-<guid>.xml` there and reuses it; pointed at one it cannot create, it prints
    `Varde: cannot persist the Data Protection key ring to …` and falls back to an ephemeral ring
    rather than refusing to boot. What is unverified is the container half — that the
    `varde-data-protection` volume mounts at `/var/lib/varde/data-protection-keys` and that the
    process can write there. ⚠️ **The symptom of getting this wrong is the symptom it was added to
    fix**: everyone signed out after a deploy. Check for that stderr line in
    `docker compose logs home` after the first deploy, and confirm with
    `docker compose exec home ls /var/lib/varde/data-protection-keys` — one `key-*.xml` means it is
    working. Keys are stored unencrypted at rest (there is no DPAPI on Linux and no key vault here);
    the file is inside a volume on the household's own box, which is the same trust boundary as the
    event store beside it.
11. **`systemd` boot ordering.** The `varde.service` unit in _Surviving a power cut_ is written out
    rather than executed. `Type=oneshot` + `RemainAfterExit=yes` around `docker compose up -d` is the
    standard shape, but nothing here has rebooted a host to confirm it.
12. **No calendar client has ever subscribed to the iCalendar feed.** See _The calendar feed →
    What has never been tested_. The routes, the guard and the document shape are verified against a
    locally-run Production app; every claim about Google and Apple is from their documented
    behaviour, not from a device in this house.

## What you must do by hand, in order

1. ~~Commit `yarn.lock`~~ — done; `.gitignore` re-includes it with `!/yarn.lock`.
2. Get the frontend compiling, then delete `continue-on-error: true` from `build.yml`'s frontend job.
3. ~~Do the Varde rename~~ — done, including both persisted names. **Rename the GitHub repository to
   `woksin/Varde`** so the published image name matches the `image:` line here; see _The rename to
   Varde_ above.
4. Provision the host: steps 1–6 of _First-time host setup_. **`chmod 600 .env` before writing any
   secret into it**, and decide the name the household will type — _Reaching the app_.
5. Run `publish.yml` once by hand (`workflow_dispatch`) and confirm the image appears in GHCR for
   both architectures: `docker buildx imagetools inspect ghcr.io/woksin/varde:<version>`.
6. Deploy, then immediately test the restore in _Backups, and the restore_.
7. Create the first administrator: _First-time host setup_ step 8. Sign in from a phone, add the
   rest of the household, **then delete the two `.env` lines**. Do not reach for
   `ASPNETCORE_ENVIRONMENT=Development` if it does not work first time — read the log line instead;
   the reason is in it.
8. Confirm the key ring landed on its volume, or the household gets signed out by the next deploy:
   `docker compose exec home ls /var/lib/varde/data-protection-keys` — expect one `key-*.xml`.
9. Install the `varde.service` unit and **reboot the host once** to prove the stack comes back on its
   own — _Surviving a power cut_.
10. Set up the off-box copy: _Backing up off the box_. Until this exists, one disk failure is the end
    of the household's record, and nothing else on this list can undo that.
