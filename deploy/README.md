# Deploying Varde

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

| File | What it is |
|---|---|
| `deploy/docker-compose.yml` | The production stack. Copied to the host once. |
| `deploy/Caddyfile` | TLS + reverse proxy. Three variants; pick one. Copied to the host once. |
| `deploy/deploy.sh` | Run from your laptop. ssh + write version + pull + up. |
| `/Source/Varde/Dockerfile` | Copies a pre-published `out/` onto the runtime image. Compiles nothing. |
| `/.dockerignore` | Keeps the context small — **and re-includes `out/**/wwwroot`. Read the comment.** |
| `/.github/workflows/build.yml` | The PR gate. |
| `/.github/workflows/publish.yml` | Builds and pushes the image. Deploys nothing, ever. |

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
cat >> .env <<'EOF'
Household__FirstAdministrator__Name=Mamma
Household__FirstAdministrator__Pin=8214
EOF
```

Pick a real name and a real four-digit PIN. Then deploy as usual:

```bash
VARDE_HOST=you@your-host ./deploy/deploy.sh <version>
```

Confirm it worked before doing anything else:

```bash
ssh you@your-host 'cd /opt/varde && docker compose logs home | grep -i administrator'
```

| What the log says | What happened |
|---|---|
| `Created the household's first administrator, Mamma.` | It worked. Go and sign in. |
| `The household already has members - no first administrator was created.` | Nothing was added. Expected on every boot after the first. |
| `The household refused the configured first administrator: …` | Your values were rejected — the message is the household's own. Fix `.env`, redeploy. |
| `Could not create the household's first administrator` | It could not read the member list and refused to guess. Check that Chronicle and Mongo are up, then restart. |
| *nothing* | Neither value reached the container. Check for a single underscore where there should be two. |

Now open the app from a phone on the LAN, tap the one avatar, enter the PIN, and add the rest of the
household from the Household screen.

#### Then remove both lines

```bash
ssh you@your-host
cd /opt/varde
grep -v '^Household__FirstAdministrator__' .env > .env.next && mv .env.next .env
docker compose up -d
```

**Why this is not optional housekeeping.** The PIN is written to `.env` in cleartext, and it is in
your shell history too. It reaches the event store *hashed* — `Add.Provide` runs it through
`PinHasher` before anything is appended, and the raw value never touches the ledger — so the stored
credential is fine. The `.env` line is the problem: it is a real credential at rest on the host, next
to a compose file that anybody with shell access is already reading. Deleting it costs one command.

Leaving the lines in place is not *dangerous* — the bootstrap refuses to run against a household that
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

### 9. Back up the volumes off-host

Two volumes matter beyond the nightly dump:

- `mongo-data` — covered by the nightly `mongodump`, plus the raw volume.
- `caddy-data` — holds the local CA root that `tls internal` issues from. **Lose it and Caddy mints
  a brand-new root**, and every phone, tablet and laptop in the house starts showing certificate
  warnings again until you re-install it. It is a few kilobytes; there is no excuse.

Point `restic` or `rclone` at `/opt/varde/backups` on a schedule, plus one off-site copy. A backup
that lives only on the machine that will fail is not a backup.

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
once every 24 hours (immediately on stack start, then every 86400s) and deletes archives older than
`BACKUP_RETENTION_DAYS` (default 14). A failed dump deletes its own partial file, so a truncated
archive can never be mistaken for a good one.

**An untested backup is not a backup.** Run the restore once, now, into a scratch environment, so
that the first time you run it is not at 2am with the household waiting.

### Restore — the two commands

```bash
# 1. Stop the app so nothing writes while the data underneath it is being replaced.
#    Mongo stays up; it is what you are restoring INTO.
ssh you@your-host 'cd /opt/varde && docker compose stop home chronicle'

# 2. Restore. --drop replaces each collection in the archive; --gzip matches how it was written.
ssh you@your-host 'cd /opt/varde && docker compose exec -T mongo \
    mongorestore --archive --gzip --drop' < backups/home-20260806T033000Z.archive.gz
```

Then bring it back up:

```bash
ssh you@your-host 'cd /opt/varde && docker compose start chronicle home'
```

Notes worth having read before you need them:

- The archive holds **every** database, including Chronicle's own event store. Restoring it rewinds
  the event log and the read models together, which is what you want — restoring only one of the two
  leaves projections describing events that no longer exist.
- `--drop` drops collections present in the archive. A collection created *after* the backup is not
  in the archive and therefore survives the restore. If you need a truly clean slate, remove the
  `mongo-data` volume first (`docker compose down`, `docker volume rm varde_mongo-data`,
  `docker compose up -d`) and let `mongo-init` re-initiate the replica set before restoring.
- If you copied the archive to the host already, drop the `< …` redirect and use
  `docker compose exec -T mongo mongorestore --archive=/backups/home-<ts>.archive.gz --gzip --drop`.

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

---

## Version pinning that must move together

| Thing | Where | Today |
|---|---|---|
| Chronicle NuGet | `Directory.Packages.props` → `CratisChronicleVersion` | `16.17.0` |
| Chronicle image (prod) | `deploy/docker-compose.yml` → `chronicle.image` | `cratis/chronicle:16.17.0` |
| Chronicle image (dev) | root `docker-compose.yml` | `cratis/chronicle:16.17.0-development` |

The client and the kernel negotiate wire shapes. A drifted pair fails in ways that look like domain
bugs rather than version bugs, which is the expensive kind of failure. Change all three in one
commit or none.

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

### The one name that still has to move, and it is not in this repository

The image line below is `ghcr.io/woksin/varde`, but `publish.yml` derives what it actually pushes
from `$GITHUB_REPOSITORY`, lowercased — and the GitHub repository is **still `woksin/HomeApp`**, so
today it would push `ghcr.io/woksin/homeapp` and the pull here would 404.

**Rename the GitHub repository to `woksin/Varde` before the first publish.** That single act aligns
the two; nothing in the workflow needs editing. GitHub redirects the old remote URL, so local
checkouts keep working. Until it happens, the mismatch is the first thing to suspect if `deploy.sh`
fails on the pull.

### Deliberately not renamed

- **The `home:` compose service**, its `OTEL_SERVICE_NAME=home`, and the `home-<ts>.archive.gz`
  backup filenames. These are internal to the compose network — a service name Caddy proxies to and
  a filename prefix — and none of them is user-visible or namespaced to the product. Renaming them
  would also invalidate the restore commands above, which name archives by that prefix. Free to
  change later; there is no data argument forcing it now.
- **`homeapp-chronicle-1` in `scripts/smoke.sh`.** Compose derives a container name from the
  *project*, which it takes from the checkout directory — still `HomeApp`. That default is correct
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
2. **The stack has never been brought up.** `docker compose config` was not run; the YAML was
   validated as YAML only. Service startup ordering, the `mongo` healthcheck command, and
   `mongo-init`'s `rs.initiate()` are all unexecuted.
3. **`Cratis__Chronicle__ConnectionString=chronicle://chronicle:35000/?skipTlsValidation=true`** is
   the most likely line to be wrong. Chronicle 16 removed the older `disableTls` option in favour of
   `skipTlsValidation`; that is recorded fact from the reference repository, but this exact string
   against the plain (non-`-development`) `cratis/chronicle:16.17.0` image has not been tried. If the
   app starts and cannot reach the event store, start here.
4. **Whether the plain Chronicle image demands client credentials.** The reference deployment
   configures `Cratis__Chronicle__Clients__0__*`; this stack connects anonymously. A commented block
   in `docker-compose.yml` shows what to add if the kernel refuses.
5. **`mongodump` in the `mongo:8` image.** The official image is expected to carry the database
   tools, but that was not confirmed by running it. If `backup` crash-loops with
   `mongodump: not found`, swap it for `mongodb/mongodb-community-server` or install the tools.
6. **The image's frontend has never been built by CI.** `yarn install`, `yarn build` and the whole
   suite now run locally and pass, and `yarn.lock` *is* tracked (`.gitignore` line 303 re-includes it
   with `!/yarn.lock`), so the original blocker here is gone. What remains unproven is the same
   sequence inside the Docker build, which is item 1.
7. **The health endpoints exist but have never answered inside a container.**
   `Source/Varde/Health/HealthEndpoints.cs` maps `/health/live` and `/health/ready`, and
   `scripts/smoke.sh` gates on both against a locally-run app. The `home` service still has no
   `healthcheck`, because the `aspnet:10.0-noble` base image ships neither curl nor wget — a
   commented-out block in `docker-compose.yml` shows the shape, and it needs something in the image
   that can make an HTTP request first. Until then `restart: unless-stopped` catches a process that
   exits, not one that is wedged.
8. **The first-administrator bootstrap has never run against a real stack.** Its specs pass
   in-process — including one that drives the real `Add` command as a trusted system actor and
   asserts the appended `MemberJoinedHousehold` — but no container has executed it, so the two
   environment variables have never been shown to *arrive* through compose interpolation. If the log
   says nothing at all on a fresh store, that is the first thing to check:
   `docker compose exec home printenv | grep FirstAdministrator`.
9. **Whether `aspnet:10.0-noble` carries tzdata.** `Household__TimeZone=Europe/Oslo` is now set
   explicitly, but `HouseholdClock` falls back to UTC *silently* on a zone it cannot resolve, and
   nothing has confirmed the image can resolve this one. The symptom is a board that rolls over one
   or two hours late; the check is in the comment beside the setting in `docker-compose.yml`.

## What you must do by hand, in order

1. ~~Commit `yarn.lock`~~ — done; `.gitignore` re-includes it with `!/yarn.lock`.
2. Get the frontend compiling, then delete `continue-on-error: true` from `build.yml`'s frontend job.
3. ~~Do the Varde rename~~ — done, including both persisted names. **Rename the GitHub repository to
   `woksin/Varde`** so the published image name matches the `image:` line here; see *The rename to
   Varde* above.
4. Provision the host: steps 1–6 of *First-time host setup*.
5. Run `publish.yml` once by hand (`workflow_dispatch`) and confirm the image appears in GHCR for
   both architectures: `docker buildx imagetools inspect ghcr.io/woksin/varde:<version>`.
6. Deploy, then immediately test the restore in *Backups, and the restore*.
7. Create the first administrator: *First-time host setup* step 8. Sign in from a phone, add the
   rest of the household, **then delete the two `.env` lines**. Do not reach for
   `ASPNETCORE_ENVIRONMENT=Development` if it does not work first time — read the log line instead;
   the reason is in it.
