# Production-readiness gap analysis — Varde on a home server

> Read-only study, 2026-08-07. Nothing was built, tested or run: a concurrent agent was building the
> same tree, so `dotnet build`, `dotnet test`, `yarn build` and `docker` were all off limits. Every
> claim below is either **read from a file** (path and line given) or **reasoned** (marked as such).
> Where I could not check something, it says so.

This builds on [`aeccadd852d368127.md`](aeccadd852d368127.md), the deployment study that produced the
topology this repository followed. That study is still right about the shape — one host, one compose
stack, Caddy, GHCR, no Kubernetes — and this report does not re-argue it. What it does is measure
where the built thing has drifted from the studied thing, and what is still missing between "the
files exist" and "a seven-year-old taps her face on the kitchen wall and it works, and keeps
working."

**The deployment target, restated, because every recommendation below turns on it.** One household.
A home server on the LAN. A wall tablet and a few phones. Single-digit concurrent users. The person
who fixes it at 22:00 is the parent who lives there. There is no rota, no runbook culture, no
alerting audience. Over-engineering this is a real failure mode, so several sections below say *do
not build that* — and mean it.

---

## 1. What has changed since the deployment study

The study's "What has NOT been verified" list (`deploy/README.md:291-326`) has partly resolved.
Verified against the current tree:

| Study said | Today |
|---|---|
| No health endpoints exist | ✅ **Resolved.** `Source/Varde/Health/HealthEndpoints.cs` maps `/health/live` (204, checks nothing) and `/health/ready` (Chronicle lifecycle + Mongo `ping`, 2s deadline each, 204/503, no body). Mapped in `Program.cs:143`, before `UseCratis`. |
| `yarn.lock` is not tracked, so every CI step fails | ✅ **Resolved.** `.gitignore:297` still has `**/yarn.lock`, but `.gitignore:303` adds `!/yarn.lock`, and `git ls-files yarn.lock` returns it. |
| The frontend has never been installed or built | ✅ **Mostly resolved.** 52 `.tsx` files exist, `Source/Varde/wwwroot/` holds a built bundle (untracked, correctly). `Planning/SESSION_HANDOVER.md` records 141 frontend specs passing and a succeeding production build. |
| The rename to Varde has not happened | ⚠️ **Partly.** Source root, solution, namespaces, assembly, cookie (`.varde-member`) and the Chronicle event store name (`Program.cs:43`, `"Varde"`) have all moved. Several things have not — see gap 6. `Planning/BACKLOG.md` still lists the rename as 🔴 not-started and is stale. |
| Nothing has ever run live | ⚠️ **Partly.** `SESSION_HANDOVER.md §2` records a real boot: seeded household, real projections, `/health/ready` 204, a cookie minted, correct level/XP/kroner. No browser has loaded a page. |
| No image has ever been built; CI has never run | ❌ **Unchanged.** Both still true. |
| The stack has never been brought up | ❌ Unchanged for `deploy/docker-compose.yml`. The **root** dev compose has been up. |

Two things the study could not have known, because they are consequences of work done since:

- The `home` service's commented-out healthcheck (`deploy/docker-compose.yml:99-111`) is now blocked
  on only *half* its stated reason. The endpoints exist; the missing HTTP client in the base image
  does not.
- `scripts/smoke.sh` now exists and is, per its own header, the only gate that can catch the class of
  defect that cost this project a day. Nothing runs it. See gap 14.

---

## 2. Ranked gap list — worst first

Ranking is by *expected cost to this household*, which is not the same as severity in the abstract.
A gap that silently destroys the event store outranks a gap that annoys everyone daily, which
outranks a gap that wastes an afternoon once.

---

### 1. Backups never leave the box, and the restore has never been run

**What is missing.** `deploy/docker-compose.yml`'s `backup` service dumps all of Mongo to
`./backups` — a bind mount, deliberately, so it *can* be synced off-host. Nothing syncs it.
`deploy/README.md:141` says "Point `restic` or `rclone` at `/opt/homeapp/backups` on a schedule, plus
one off-site copy" and that is the whole implementation: a sentence. `deploy/deploy.sh:45-51` writes
pre-deploy snapshots into the same directory, on the same disk.

`deploy/docker-compose.yml:270` deletes archives older than `BACKUP_RETENTION_DAYS` (default 14).

**What it costs when it bites.** This is the only entry on this list that is unrecoverable. Read
models can always be reprojected from events; events cannot be reconstructed from anything. One
failed SSD takes the event store and every copy of it in the same instant. A household that has been
running this for two years loses two years of a child's completions, levels and settled payouts —
and the app's entire emotional proposition is that the record accumulates.

Second-order: a 14-day window means a corruption noticed on day 15 is unrecoverable too. That is
cloud-shaped thinking imported into a context where it does not apply — a household's gzipped event
store is small enough that deleting backups is a choice with no benefit.

**What to do.**

1. **One off-box copy, on a timer.** `restic` or `rclone` from `/opt/varde/backups` to a second
   machine in the house over the tailnet, or a USB disk. Plus one copy that is not in the house — a
   relative's NAS over Tailscale, or a few pennies a month of object storage. *LAN-only alternative:*
   a USB disk rotated by hand and kept at work. It loses on the thing that actually matters, which is
   being remembered — the failure mode of manual rotation is that the last copy is eleven months old.
   State that trade openly and pick one.
2. **Rehearse the restore before real data exists**, not after. The two commands are already written
   at `deploy/README.md:195-209`. Running them once is the difference between a backup and a hope.
3. **Add `--oplog` to the `mongodump` and `--oplogReplay` to the documented restore.** Without it a
   dump of a live replica set is collection-by-collection and not point-in-time consistent across
   collections. At single-digit writes per day this is nearly always fine; `--oplog` makes it always
   fine, for one word.
4. **Stop deleting.** Keep nightlies for 30 days and one monthly archive indefinitely. Reconsider if
   the directory ever passes a few GB, which it will not for years.
5. **Back up `caddy-data` too** — see gap 12. It is not in the mongodump and it is not in any volume
   the backup service can see.

**Size.** Half a day for the off-box sync and the restore rehearsal. One word for `--oplog`. One
line for retention.

---

### 2. The app's Data Protection key ring is ephemeral, so every restart signs the whole household out

**What is missing.** `Source/Varde/Program.cs` configures cookie authentication (lines 54-79) and
never calls `AddDataProtection`. ASP.NET Core therefore generates a key ring on startup and persists
it to the container's own filesystem — which a `docker compose up -d` on a new image discards. The
`home` service in `deploy/docker-compose.yml` has **no `volumes:` key at all**, while the `chronicle`
service two blocks below it *does* have `chronicle-data-protection:/home/app/.aspnet/DataProtection-Keys`
with a comment (lines 136-140) explaining this exact failure mode for the Workbench. The lesson was
learned and applied to the dependency, not to the app.

**What it costs.** Every deploy and every power cut invalidates every cookie in the house. The wall
tablet — which `Program.cs:63-65` deliberately keeps signed in for 30 days with sliding expiration —
returns to the member picker. Parents retype PINs. It reads to the household as "it logged us out
again", which is the most visible operational defect available, and it happens on exactly the
occasions when someone is already mildly annoyed.

**What to do.** Name the location explicitly rather than relying on the container's `$HOME`, which
depends on whether the base image sets `USER` (I did not verify what `aspnet:10.0-noble` does):

```csharp
// Non-Development only; a developer's key ring living in the container is correct.
builder.Services.AddDataProtection()
    .SetApplicationName("Varde")
    .PersistKeysToFileSystem(new DirectoryInfo("/keys"));
```

plus a `varde-data-protection:/keys` volume on the `home` service. The keys are then unencrypted at
rest — which is the same trade `deploy/docker-compose.yml` already accepts for Chronicle, and on a
LAN box whose disk *is* the trust boundary it buys nothing to encrypt them with a key stored on the
same disk. Add the volume to the off-box backup set from gap 1; losing it is a one-time re-sign-in,
not a disaster, but there is no reason to accept even that.

**Size.** Ten lines of C#, three lines of compose. Half an hour.

---

### 3. Nothing catches a wedged app, and boot after power loss is not deterministic

**What is missing.** Two related things.

*No healthcheck.* `deploy/docker-compose.yml:99-111` carries a commented-out healthcheck and the
reason it is commented out: no health endpoints, and no `curl`/`wget` in `aspnet:10.0-noble`. The
first half is now false — the endpoints exist. The second half I **could not verify**; the compose
comment asserts it and Microsoft's runtime images have historically shipped neither. So today
`restart: unless-stopped` catches a process that *exits* and nothing catches a process that is alive
and not serving.

*Boot ordering.* `mongo-init` is `restart: "no"` (correctly — it must not loop), and `chronicle` and
`home` depend on it with `condition: service_completed_successfully`. **`depends_on` is a
`docker compose up` concept, not a daemon concept** — when the Docker daemon restarts containers at
boot under their restart policies, it does not replay the dependency graph. *(Reasoned from known
Docker behaviour; not observed here.)* So after a power cut, `chronicle` and `home` can come up
before `mongo` is accepting connections. The replica-set configuration itself is safe — it lives in
the `mongo-data` volume, so `mongo-init` not re-running is harmless.

**What it costs.** A home server loses power. The recovery path is currently "whatever Docker
happens to do", and if it comes back wrong the symptom is an app that answers on 443 and cannot
reach the event store — with no healthcheck to notice and nothing to restart it.

**What to do.**

1. Put an HTTP client in the image. One line in `Source/Varde/Dockerfile`:
   `RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*`.
   Then uncomment the healthcheck that is already written.
2. Make boot go through compose, so the dependency graph is honoured. A oneshot systemd unit on the
   host:

   ```ini
   [Unit]
   After=docker.service
   Requires=docker.service
   [Service]
   Type=oneshot
   RemainAfterExit=yes
   WorkingDirectory=/opt/varde
   ExecStart=/usr/bin/docker compose up -d
   [Install]
   WantedBy=multi-user.target
   ```

3. Add `depends_on: mongo: {condition: service_healthy}` to `chronicle` and `home` directly, not only
   transitively through `mongo-init`. `mongo` already has a healthcheck.

**Size.** An hour, including writing it into `deploy/README.md`'s first-time setup.

---

### 4. Container logs have no rotation, on a single-disk box nobody watches

**What is missing.** There is no `logging:` key anywhere in `deploy/docker-compose.yml`, no
`/etc/docker/daemon.json` in `deploy/`, and `deploy/README.md`'s Docker install step (lines 64-71)
stops at `apt-get install`. Docker's default `json-file` driver does not rotate.

**What it costs.** Five long-running containers writing forever. Mongo and Chronicle are both chatty.
The disk fills over months, Mongo stops accepting writes, and the stack fails in a way that looks
exactly like data corruption to a parent at 22:00. This is, in my judgement, the single most likely
way this deployment dies unattended — and it is the cheapest thing on the list to prevent.

Worth noting the app itself is well-behaved here: `HealthLogMessages.Ready` is `LogLevel.Debug`
(`HealthEndpoints.cs:265-268`), so a probe polled every 15 seconds writes nothing at the default
level. The problem is the containers around it.

**What to do.** A YAML anchor at the top of `deploy/docker-compose.yml` referenced by every service:

```yaml
x-logging: &logging
    driver: json-file
    options: { max-size: '10m', max-file: '3' }
```

or the same defaults in `/etc/docker/daemon.json`, which also covers anything added later. Prefer the
daemon file for a box like this — it cannot be forgotten on a new service.

**Size.** Ten minutes.

---

### 5. CI has never run, and there are two concrete first-run failures waiting

**What is missing.** Both workflows are unexecuted. Reading them against the tree, here is what I
expect to break, in order of likelihood.

**(a) The SDK pin, and this is the likely one.** `global.json` pins `10.0.301` with **no
`rollForward`**. The default is `latestPatch`, which accepts `10.0.3xx` and refuses a later feature
band. Both workflows ask `actions/setup-dotnet@v4` for `dotnet-version: '10.0.x'`
(`build.yml:26`, `publish.yml:47`), which installs the newest 10.0 SDK available. If that is
`10.0.4xx` or later, every `dotnet` command fails with "compatible SDK not found" before compiling a
line. *Reasoned from documented `global.json` semantics; not observed.* Fix either end:
`"rollForward": "latestFeature"` in `global.json`, or `dotnet-version: '10.0.301'` in both workflows.
The first is better — it also fixes a developer's machine.

**(b) Lockfile drift.** `yarn install --immutable` now has a lockfile to read (that blocker is gone),
but `--immutable` also fails if the lockfile is out of sync with any `package.json`. Not verifiable
without running yarn.

**(c) `publish.yml` will realistically only ever fire on dispatch.** It triggers on
`pull_request: types: [closed]` against `main` (lines 23-33), but this project commits straight to
main and `.ai/rules/general.md` invariant 6 forbids agents opening PRs. "Publish on merge" is a
promise the current working style never redeems. Not a defect — worth knowing before the first
release, so nobody waits for an image that is not coming.

**(d) Version collisions.** `0.1.${{ github.run_number }}` (`publish.yml:97`) is per-workflow-file.
Rename or recreate `publish.yml` and the counter restarts, and the second `0.1.7` silently overwrites
the first in GHCR — which breaks the "rollback is the previous exact tag" guarantee the whole design
rests on. Cheap guard: fail the publish if the tag already exists. Better: switch to the label-driven
semver the file already documents at lines 58-85.

**(e) Is flipping the frontend job to blocking safe?** Probably, and it buys less than it looks.
`publish.yml:161-165` already runs `yarn build` as a **blocking** step, so a frontend that does not
build already blocks the release path. The value of deleting `continue-on-error: true`
(`build.yml:128`) is getting that signal on a PR instead of at publish time. Do it after one green
manual run of `yarn compile && yarn lint:ci && yarn test && yarn build` from `Source/Varde` on a
clean checkout of `main` — note the working tree currently carries uncommitted changes to
`eslint.config.mjs`, `Components/Difficulty.tsx`, `Components/LevelBadge.tsx` and four locale files,
so a local green today is not `main`'s green.

**Also not wired:** `.ai/scripts/check-ai-corpus.sh` exists and no workflow runs it. Low value for
deployment; mentioned so it is not mistaken for coverage.

**Size.** Minutes per fix, plus one manual verification run and one `workflow_dispatch` of each.

---

### 6. The rename is ~90% done, and the remainder includes two values that become permanent

**What is missing.** `scripts/rename-to-varde.sh` has clearly been run and did the hard part well.
Its substitution list (lines 96-110) covers `HOMEAPP_VERSION`, `.homeapp-member`,
`homeapp:member-id`, `HomeApp`, `Home.Resources`, `namespace Home.`, `using Home.`, `Home.csproj`,
`Home.dll` and `Source/Home` — and it excludes `*.ts`. Bare lowercase `homeapp` and the literal
string `"Home"` in JSON were never in scope. Snapshot of what survived (the orchestrator may be
closing some of these while I write):

**Two with a deadline — free today, expensive later:**

- **The read-model database is still `Home`.** `Source/Varde/appsettings.json:13` and
  `deploy/docker-compose.yml:75` (`Cratis__MongoDB__Database=Home`), while the Chronicle event store
  is `"Varde"` (`Program.cs:43`). Renaming a Mongo database after real data exists is a dump,
  restore-under-a-new-name and a maintenance window. Today it is `docker compose down -v`.
- **`IcsWriter.UidDomain = "homeapp.local"`** (`Source/Varde/Calendar/Ics/IcsWriter.cs:55`). Every
  published `UID` is `<eventId>@homeapp.local`. This is **still free** because the ICS endpoints are
  not mapped — `Program.cs` maps health, identity, Cratis and the SPA fallback and nothing else, and
  `SESSION_HANDOVER.md §6.7` confirms it. The moment a phone subscribes, that domain is written into
  the phone's calendar store, and changing it afterwards orphans every imported entry while the new
  ones arrive as duplicates.

**One that costs a small annoyance later:**

- `Source/Varde/public/manifest.webmanifest` — `"name": "Home"`, `"short_name": "Home"`. This is the
  label under the icon once the PWA is added to the wall tablet's home screen. After install, fixing
  it means re-adding it on each device.

**Cosmetic, but they are what someone greps at 22:00:** `HealthEndpoints.cs:30`
`LoggerCategory = "Home.Health"`; `Program.cs:22`'s comment about the dropped `"Home."` segment;
`Properties/launchSettings.json` profile `"Home"`; `Locales/en/progression.ts:39`;
`DesignSystem/homePtPreset.ts`; `Components/homeTwMergeTokens.ts`; `commandProblems.ts:7`;
`.frontend/vite.config.ts:9`.

**The whole deployment surface is still on the old name:** `ghcr.io/woksin/homeapp`
(`deploy/docker-compose.yml:60`), `/opt/homeapp`, `HOMEAPP_HOST`/`HOMEAPP_DIR`
(`deploy/deploy.sh:8-9,25-26`), `home.local, homeapp.local` (`deploy/Caddyfile:41`), the compose
service name `home`, `OTEL_SERVICE_NAME=home`, backup filenames `home-<ts>.archive.gz`,
`CHRONICLE=homeapp-chronicle-1` (`scripts/smoke.sh:33`).

⚠️ **`deploy/README.md:262-266` is now actively wrong.** It reads: *"The app is being renamed from
**Varde** to **Varde**… **It has not happened.** Everything here uses the current names: … paths
`Source/Varde/`, namespace `Home.*`…"* — the `s/HomeApp/Varde/g` rewrote both halves of the sentence
and left a section that contradicts itself and the tree. That is the file a person opens when the
deploy is broken. Rewrite the section; do not patch it.

⚠️ **A coupling worth knowing:** `publish.yml:218-223` derives the image name from
`$GITHUB_REPOSITORY`, lowercased. The GitHub remote is still `woksin/HomeApp`, so it produces
`ghcr.io/woksin/homeapp` — which matches the hardcoded name in `deploy/docker-compose.yml:60`. They
agree *today*. Renaming the GitHub repository moves one and not the other, and the first deploy
afterwards fails on a pull of an image that does not exist. Change both in the same commit, or stop
deriving it.

**Size.** An hour plus a Release rebuild for the code side. The deployment side is a second hour and
touches a host directory name, so do it before the host is provisioned, not after.

---

### 7. Nothing checks that a deploy actually worked

**What is missing.** `deploy/deploy.sh` ends with `docker image prune -f` and `docker compose ps`
(lines 64-66). `ps` reports a container as `Up` the moment it starts. With no healthcheck on `home`
(gap 3), a container that starts and cannot reach Chronicle reports `Up` indefinitely.

**What it costs.** You discover the deploy was bad when a child taps her face and nothing happens —
typically hours later, typically during dinner, and typically without the memory that anything was
deployed.

**What to do.** Six lines at the end of the remote heredoc in the script that already exists: poll
`http://localhost:8080/health/ready` from inside the compose network (or the Caddy hostname from
outside) until 204 or a 90-second timeout, and on failure print
`Deploy unhealthy — roll back with: ./deploy.sh <previous>` and exit non-zero. `deploy.sh:38` already
prints the previously deployed version, so the rollback target is on screen.

**Size.** Twenty minutes. Highest value per line in this report.

---

### 8. The event-shape hazard is documented but not mechanized, and two known-breaking changes are pending

**What is missing.** `Planning/backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md` records the
measurement: changing an event property's type — sharply, an enum to an int concept — makes every
stored event of that type unreadable, thrown server-side out of
`EventConverter.ResolveContent` mid-cursor, surfacing to the app as an opaque
`Status(StatusCode="Unknown", …)`. `.ai/rules/slice.md` invariant 6 now carries the warning and
`scripts/smoke.sh` prints the instruction. What does not exist is anything that *notices* the change
being made.

And `Planning/backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md` is still open: `Kitchen.MainIngredient`,
`Kitchen.Occasion` on `DishRegistered`/`DishTagged`, and `Chores.Weekdays` on `RoutineDefined` are
each exactly this change, still pending.

**What it costs.** Once — an hour of misdiagnosis, because it reads like a projection bug rather than
a store problem. After real data exists, it costs a maintenance window and a migration written under
pressure.

**What the household should actually do the first time it happens with real data.** A drill, not an
engine:

1. **Never make the change on the live box first.** Dump, copy the archive off, and restore it into a
   scratch stack. This is the same restore rehearsal as gap 1 — which is why that rehearsal earns its
   keep twice, and why it is worth doing before anyone needs it.
2. **Deploy the new build there and load the board. Watch it break.** This is the step that tells you
   *which* event types are affected. The compiler cannot, and a code reading will miss one.
3. **Write and test the rewrite there.** At household scale that is a `mongosh` pass over Chronicle's
   event documents turning `"schedule":"Saturday"` into `"schedule":32` — not a migration framework.
   Verify by loading the board in the scratch stack.
4. **Apply to the live box inside a window**: `docker compose stop home`, dump, run the rewrite,
   start, check `/health/ready` and the board, and keep the dump.

⚠️ I have **not** verified Chronicle's on-disk event document shape, nor whether the stored
per-event-type schema also has to be updated for the read to resolve. Step 2 is what tells you that.
Do not skip it on the strength of this paragraph.

**On Chronicle event generations: premature today — and stop saying "premature" the day real data
exists.** Generations are the right mechanism when a system must serve old and new event shapes
*simultaneously*, across a rolling deploy, with readers you do not control. This deployment has one
process, one household, no rolling anything, and can afford ten minutes of downtime at 22:00. A
stop-rewrite-start is strictly simpler and leaves no long-lived compatibility surface to maintain
forever. Reach for generations only when a change arrives that cannot be expressed as a one-time
rewrite — a genuinely additive field that old events must keep answering for, say. *I did not verify
what Chronicle 16.17's generations API looks like or how it is wired from this codebase; that is a
prerequisite to using them and is not a small read.*

**The prevention worth building, and building now.** A committed snapshot of every `[EventType]`
record's property names and types, plus a spec that fails when it changes, with a failure message
naming the hazard and pointing at the drill above. That turns a silent breaking change into a red
gate at the exact moment someone makes it. It is cheapest to write while there is still no data to
lose, and it is the single highest-value item in this report *for the period after first data
exists*.

**Size.** Half a day for the guard (one spec plus one generated text file). Zero for the scheduling
decision: land the Kitchen and Routines flags fixes **before** first data, which the backlog already
asks for.

---

### 9. Observability: the dashboard loses everything at exactly the moment you need it

**What is missing.** `deploy/docker-compose.yml`'s `aspire-dashboard` has no volume. The Aspire
dashboard holds telemetry in memory in a bounded ring. It is reached over an SSH tunnel or the
tailnet, which is correct — it is unauthenticated and shows request URLs.

**What it costs.** The one moment you want traces is after a crash, and a crash that takes the stack
down takes the dashboard's contents with it. What survives is `docker compose logs`, which today has
no rotation (gap 4) and, once rotated, has a bounded window.

**Is that the right amount for a parent? Mostly yes — and the gap is not more telemetry.** A parent
does not read traces. What a parent needs is two things, and neither is an observability stack:

1. **A page that says "Varde is starting" instead of a Caddy 502.** `handle_errors` in
   `deploy/Caddyfile` serving one static, localized HTML file. On a wall tablet, a raw gateway error
   is indistinguishable from "the app is broken forever."
2. **A way to know the backup is still running.** Today `backup ok <ts>` goes to a container log
   nobody reads, so a backup service that has been failing for three weeks is completely invisible —
   and that is the failure that compounds with gap 1 into total loss. Cheapest honest fix, zero new
   infrastructure: have the backup loop write `backups/LAST-OK` with a timestamp on success, and have
   `deploy.sh` print its age at the start of every deploy. If the parent deploys monthly, they learn
   monthly. That is the right cadence for this household.

**What is not worth it.** Loki, Tempo, Prometheus, Grafana, an alerting pipeline, or a hosted uptime
monitor. The study ruled these out and nothing has changed. The monitor is a person standing in the
kitchen, and she has a very low latency.

**Size.** An hour for both.

---

### 10. Secrets — mostly a non-problem, and the report should say so plainly

Assessed rather than assumed. Verified by reading:

- **PIN hashing needs no application secret.** `Source/Varde/Identity/PinHasher.cs` uses
  PBKDF2-HMAC-SHA256, 100,000 iterations, a fresh 16-byte salt per PIN, stored as `salt.hash` in the
  `PinHash` concept, with `FixedTimeEquals` on the compare. No pepper, nothing to rotate, nothing to
  lose. The `<remarks>` already states the honest position — a four-digit PIN cannot be made
  expensive to guess offline, so the real defence is the five-attempt lockout in
  `IdentityEndpoints.cs`. That is correct for this threat model, which is a sibling, not an attacker.
- **The auth cookie is the only real secret in the system**, and its home is gap 2 — a Docker volume
  on the box. A secret manager (Vault, or a cloud KMS) would add a service that must be up *before*
  the app can start, and an unseal key the parent must never lose. On a LAN box where the disk is
  already the trust boundary, that is strictly worse: it converts one failure mode into two.
- **Chronicle client credentials are not in use.** The commented block at
  `deploy/docker-compose.yml:150-153` shows `CHRONICLE_CLIENT_SECRET` coming from the host `.env`,
  which is the right home. **But `deploy.sh:56-57` writes `.env` with no mode set and
  `deploy/README.md` never mentions permissions.** Add `chmod 600 /opt/varde/.env` to first-time
  setup, before anything is put in it.
- **Web Push VAPID keys do not exist and are not needed yet.**
  `Notifications/Delivery/WebPushNotificationChannel.cs` sends nothing and says so in detail. When it
  lands, the key pair belongs in the same `.env`, and **the private key must be in the backup set** —
  losing it forces every device in the house to re-subscribe.
- **GHCR credentials.** `deploy/README.md:111-121` offers a classic PAT persisted in
  `~/.docker/config.json` (base64, not encryption) or making the package public. **Make it public.**
  The image contains no secrets — the Dockerfile is a file copy of a published output — and a public
  package removes a long-lived credential from the box entirely. That is a real security improvement
  achieved by deleting something.

**Size.** One `chmod`, one decision, one sentence in the README.

---

### 11. The household time zone fails soft, and fails silently

**What is missing.** `Source/Varde/Identity/HouseholdClock.cs` reads `Household:TimeZone`, defaults
to `Europe/Oslo`, and on `TimeZoneNotFoundException` returns `TimeZoneInfo.Utc` — **with no log
line**. Nothing in `deploy/docker-compose.yml` or `appsettings.json` sets `Household:TimeZone` or
`TZ`.

**What it costs, if the runtime image ships no tzdata** (which I **could not verify** for
`mcr.microsoft.com/dotnet/aspnet:10.0-noble`): the board rolls over at 01:00 or 02:00 local instead of
midnight. A chore done at 00:30 lands on yesterday. Nothing errors, nothing logs, and the symptom is
"the app is weird late at night" — which nobody debugs, because nobody knows there is anything to
debug.

The fail-soft itself is correct policy and `.ai/rules/csharp.md` says so explicitly ("the board being
an hour off is recoverable, a boot loop on the home server is not"). The silence is the defect.

**What to do.** Add a `[LoggerMessage]` warning on the fallback path — one line, and it turns an
invisible failure into a grep. Then set `TZ=Europe/Oslo` and `Household__TimeZone=Europe/Oslo`
explicitly on the `home` service so the intent is stated where an operator looks. Confirm once on the
real box: `docker compose exec home date`, and watch one midnight rollover.

**Size.** Twenty minutes.

---

### 12. Caddy: placeholder hostnames, and an unbacked-up certificate authority

**What is missing.**

- `deploy/Caddyfile:41` still reads `home.local, homeapp.local, localhost`. These are placeholders,
  and the `tls internal` certificate is issued *for those exact names*. Getting them wrong means
  either a warning on every device or re-minting after the root has already been installed.
- `caddy-data` holds the local CA root. It is a named volume, and the nightly `mongodump` cannot see
  it. `deploy/README.md:137-139` says to back it up and nothing does. Losing it re-mints a new root
  and every phone, tablet and laptop in the house starts warning again until it is re-trusted. It is
  a few kilobytes.
- **Variant 2 is probably better and is still commented out.** `deploy/Caddyfile:55-76` describes
  Tailscale-issued, publicly-trusted certificates for a `*.ts.net` name — no root CA to install on
  four devices, no warnings. If Tailscale is being used anyway (and `deploy/README.md:74-86` makes it
  the authentication story), this removes an entire class of setup work. It needs the tailscaled
  socket mounted into the Caddy container and a Caddy build with the Tailscale certificate getter,
  neither of which is verified here.

**What to do.** Try Variant 2 for ten minutes before installing a root CA on four devices. Whichever
you land on, set the real hostnames *before* certificates are minted, and get `caddy-data` into the
same off-box copy as the Mongo archives.

**Size.** Half an hour, plus however long Variant 2 takes to prove or abandon.

---

### 13. Floating image tags, in a stack whose entire discipline is exact tags

**What is missing.** The app image is exact and refuses to start without a version
(`${VARDE_VERSION:?…}`). The Chronicle tag is pinned in lockstep across three files and there is a
table in `deploy/README.md:250-254` enforcing it. Then three infrastructure images float:
`mcr.microsoft.com/dotnet/aspire-dashboard:latest`, `caddy:2`, `mongo:8`.

**What it costs.** `mongo:8` is the one that matters. `deploy/deploy.sh:59` runs `docker compose
pull` on every deploy, so a routine version bump can move the MongoDB server's minor version
underneath the data directory — and MongoDB does not always let you go back down. That turns "roll
back to the previous tag", the guarantee this whole design is built on, into a lie for one class of
failure. `:latest` on the dashboard is a smaller version of the same thing.

**What to do.** Pin `mongo:8.0.x` exactly and the dashboard exactly. `caddy:2` is defensible — it is
stateless apart from the CA — but pinning it costs nothing. Bump each deliberately, the way the
Chronicle tag already is, and add them to the lockstep table.

**Size.** Ten minutes. Cheap insurance against the class of surprise that happens on a Tuesday
because someone upstream shipped a release.

---

### 14. The one gate that can catch this project's characteristic bug does not run

**What is missing.** `scripts/smoke.sh` exists precisely because the spec suite structurally cannot
see the defect that let a chore be completed repeatedly — its header says so, and
`Planning/backlog/DUPLICATE-COMPLETION-LIVE.md` is the record. Nothing runs it: not `build.yml`, not
`publish.yml`, not `deploy.sh`.

**And it cannot simply be pointed at the household stack.** It requires the Development seed (Emily
and Pappa, PIN 1234), reads member ids out of Mongo via `docker exec` against a container named
`homeapp-chronicle-1` (`smoke.sh:33`), and — decisively — **it writes completions**. Running it
against real data puts fabricated chores into a child's permanent history, in an app whose entire
premise is that the history is real.

**What to do, in order of value.**

1. The `/health/ready` poll in `deploy.sh` (gap 7). Small, safe against real data, catches the
   "deployed a broken image" case, which is the one that actually happens.
2. *Later:* a CI job that brings up the dev compose stack, runs the app, lets it seed, and runs
   `smoke.sh`. This is the real answer and it is the largest single item in this report — a day to
   build, plus flakiness you then own forever. **Do not do this before the first deploy.** It is the
   right thing to build once the app is in daily use and a regression would be felt.

**Size.** (1) twenty minutes. (2) a day, deferred deliberately.

---

## 3. The first-deploy checklist, in order

⚠️ marks the items that are **free now and expensive later**. The rename was one of those and is
mostly done; these are the rest.

**Before the image is built**

1. ⚠️ **Finish the rename.** Specifically the Mongo database name (`appsettings.json:13`,
   `deploy/docker-compose.yml:75`) and `IcsWriter.UidDomain`. Also `manifest.webmanifest`. Rewrite
   `deploy/README.md:262-266` rather than patching it, and decide the image-name question (gap 6)
   before the GitHub repository is renamed.
2. ⚠️ **Land the Kitchen and Routines flags-enum fixes** (`FLAGS-ENUMS-STILL-ON-EVENTS.md`). Each one
   invalidates every stored event of its type. Today that costs `docker compose down -v`.
3. ⚠️ **Add the event-shape guard spec** (gap 8). Cheapest to write now, and it is what stops 1 and 2
   from recurring silently.
4. **Persist the Data Protection key ring** (gap 2). Adding it later costs one forced sign-out, which
   is survivable — but the location is easier to settle before devices are trusted.
5. Set `TZ` / `Household__TimeZone`, and log the time-zone fallback (gap 11).
6. Put `curl` in the Dockerfile and enable the healthcheck (gap 3).
7. Pin `mongo` and the Aspire dashboard exactly (gap 13).
8. Add log rotation (gap 4) and the `depends_on: service_healthy` edges (gap 3).
9. Add the post-deploy `/health/ready` poll to `deploy.sh` (gap 7), and the `LAST-OK` backup marker
   (gap 9). Add `--oplog` to the dump and stop the 14-day delete (gap 1).

**Get the pipeline green**

10. Fix `global.json`'s `rollForward` (or pin `dotnet-version`), then run `build.yml` once by
    `workflow_dispatch` and get it green — backend first, then the frontend job.
11. Run `publish.yml` once by dispatch. Confirm both architectures:
    `docker buildx imagetools inspect ghcr.io/woksin/<name>:<version>`.
12. Delete `continue-on-error: true` from `build.yml`'s frontend job, now that it has been green
    once.

**Provision the host**

13. Docker + compose plugin, Tailscale, unattended security updates, `/opt/varde` and
    `/opt/varde/backups`, `chmod 600 .env`, the `varde.service` systemd unit, daemon-level log
    rotation.
14. Decide the Caddy variant and set the **real** hostnames before any certificate is minted
    (gap 12). Try Tailscale certificates first.
15. Make the GHCR package public, or log the host in once with a PAT (gap 10). Public is better.

**First deploy, empty store**

16. Deploy. Watch `/health/ready` go 204 through Caddy, from the wall tablet's browser.
17. Walk one path end to end on the tablet: pick a member, see the board, complete a chore, watch the
    XP move, find it in the parent payout queue. `Planning/backlog/NEVER-RUN-LIVE.md` is still open on
    exactly this and no browser has ever done it.

**Before anyone relies on it — and this is the step everyone skips**

18. **Run the restore.** Bring up a scratch stack, restore last night's archive into it, load the
    board. The commands are already written at `deploy/README.md:195-209`. Until this has happened
    once, the backup is a hope.
19. Set up the off-box copy, run it once, and **confirm a file has actually landed on the other
    machine.** Include `caddy-data` and the new Data Protection volume.

**Then, and only then**

20. Add the family. Trust the CA root on each device (or skip it, if Variant 2 worked).

---

## 4. Needed before a real household uses this — versus needed eventually

### Before real family data exists

Because each one is either irreversible, or a silent failure the household cannot diagnose:

| | Why it cannot wait |
|---|---|
| Off-box backup + one tested restore (gap 1) | the only unrecoverable failure in the system |
| Persisted Data Protection keys (gap 2) | otherwise everyone is signed out on every restart, immediately and forever |
| Log rotation (gap 4) | a full disk stops the event store, and looks like corruption |
| Finish the rename: Mongo database, ICS UID domain (gap 6) | both become persisted data on first use |
| Kitchen/Routines flags fixes (gap 8) | each invalidates stored events; free only while the store is empty |
| Healthcheck + deterministic boot (gap 3) | a home server loses power, and this one has no supervisor |
| Post-deploy health poll (gap 7) | twenty minutes, and it catches the failure that actually happens |
| Real Caddy hostnames before minting the CA (gap 12) | changing them after four devices trust the root is a re-trust round |
| Pin `mongo` exactly (gap 13) | a data-directory upgrade you cannot undo |
| `chmod 600` on the host `.env` (gap 10) | before anything is put in it |
| Time-zone fallback logging + explicit `TZ` (gap 11) | otherwise a silent off-by-one-hour board |
| CI green once, both workflows (gap 5) | you cannot ship an image you have never built |

### Needed eventually — real, and not now

| | When |
|---|---|
| The event-shape guard spec (gap 8) | ideally before first data, but it is genuinely deferrable — it only pays out on the *next* shape change |
| `smoke.sh` in CI against a live stack (gap 14) | once the app is in daily use and a regression would be felt. A day of work and permanent flakiness ownership |
| Chronicle event generations (gap 8) | only when a change arrives that a one-time rewrite cannot express |
| Web Push and its VAPID keys | when the log channel is demonstrably not enough. The subscription store is the real work, not the keys |
| Label-driven semver (`publish.yml:58-85`) | when a version number needs to mean something. `0.1.<run>` is fine until then |
| A Caddy `handle_errors` page (gap 9) | first time the tablet shows a raw 502 to a child |
| Backup `LAST-OK` marker (gap 9) | with the first off-box sync, ideally |

### Explicitly not worth doing — calling this out is the point

The deployment study already rejected the platform, and reality has not moved. Restating, because
each of these will look tempting at some 2am:

- **Kubernetes, Pulumi, a managed database, a private registry, cert-manager, an OIDC proxy,
  NetworkPolicies.** One process, one household, single-digit users. The study's reasoning stands.
- **Loki + Tempo + Prometheus + Grafana.** Five services to run, size, back up and upgrade, for an
  audience of one who will not read them. The Aspire dashboard plus rotated container logs is the
  right amount. *(LAN alternative to a hosted APM: this. It "loses" only the ability to query
  history, which nobody here would do.)*
- **A hosted uptime monitor.** The monitor is a parent in the kitchen with sub-minute latency and
  perfect context.
- **A secret manager.** Adds a service that must be up before the app starts and a seal key that must
  never be lost. The host `.env` at mode 600 and a Docker volume are strictly better here — see gap
  10 for what each secret actually is.
- **A migration engine, today.** Gap 8 argues the case: a stop-rewrite-start beats generations for a
  system that can take ten minutes of downtime and has no second reader.
- **Zero-downtime deploys, multiple replicas, blue-green, canaries.** The household can lose the app
  for forty seconds. `Recreate` is correct.
- **Porting the reference project's 400-line `restore-prod-locally.sh`.** The two commands in
  `deploy/README.md` are the right size. Their problem is that they have never been *run*, and 400
  more lines does not fix that.
- **A permanent staging environment.** A scratch stack brought up on demand for a migration rehearsal
  is enough, and it is the same stack the restore drill uses.
- **Continuous deployment on merge.** `publish.yml`'s header already refuses, with the right reason:
  the blast radius is "the kitchen tablet stops working during dinner" and the person who would fix
  it merged the PR. Keep the separation.
- **Rewriting the frontend's error handling for the child board.** Already correct —
  `Chores/Board/BoardPage.tsx:49-67` deliberately passes an **empty** exception list to
  `commandProblemsOrFallback`, so a transport failure shows one localized four-word sentence rather
  than `Error during server call: TypeError: Failed to fetch`. The parent screens
  (`ChoresPage.tsx`, `RewardsPage.tsx`, `PayoutQueuePage.tsx`) pass exceptions through on purpose.
  That split is right; do not "unify" it.

---

## 5. Two behavioural questions the brief asked, answered directly

**What happens when Chronicle is down and a child taps her avatar?**

Reading the code path: sign-in reads `MemberCredential` and `Member` through `IReadModels`
(`IdentityEndpoints.cs:124-125`), which are MongoDB-backed read models. So with Chronicle down and
Mongo up, **she signs in normally and her board renders** — `Chores/Board` is a composed view over
read models, and `Chores/Catalog` observes a Mongo collection. Then she taps a chore, the `Complete`
command tries to append, and it fails. She sees one localized sentence
(`strings.chores.board.completionFailed`), not a stack trace, because `BoardPage.tsx` already handles
this. That is a good failure: the app looks alive, refuses the write clearly, and nothing is lost.

Meanwhile `/health/ready` returns 503 and — once gap 3 lands — Docker marks the container unhealthy,
which is visible in `docker compose ps` without being fatal. That is the correct split, and
`HealthEndpoints.cs`'s remarks argue it well.

The **inverse** is worse and unhandled: with **Mongo** down, queries fail and `BoardPage.tsx:220`
renders `EmptyState` with `strings.app.loading` — the board sits on "loading" forever with no way for
a child to tell the difference between slow and broken. Not urgent (Mongo down means Chronicle is
down too, since they share it), but worth a timeout-into-a-message when someone next touches that
file. *Read from code; not observed running.*

**Does the app restart cleanly on power loss?**

Unknown, and gap 3 explains why it is not merely unknown but structurally uncertain: restart policies
are per-container and do not replay `depends_on`. The systemd oneshot unit makes the answer
deterministic and is the single fix. Until it exists, the honest statement is *not verified* — and
this is a machine that will certainly lose power.

---

## 6. What I verified, and what I did not

**Verified by reading the file** (paths and lines cited throughout): both compose files, the
Caddyfile, `deploy.sh`, `deploy/README.md`, both workflows, `.dockerignore`, `Source/Varde/Dockerfile`,
`Program.cs`, `Health/HealthEndpoints.cs`, `Identity/{HouseholdCookie,PinHasher,HouseholdClock,IdentityEndpoints}.cs`,
`Notifications/Delivery/WebPushNotificationChannel.cs`, `Development/DevelopmentSeeding.cs`,
`Calendar/Ics/IcsWriter.cs`, `appsettings*.json`, `global.json`, `Directory.Packages.props`,
`Directory.Build.props`, both `package.json` files, `Varde.slnx`, `scripts/rename-to-varde.sh`,
`scripts/smoke.sh` (first 120 lines), every file in `Planning/backlog/`, `Planning/BACKLOG.md`,
`Planning/SESSION_HANDOVER.md`, and `aeccadd852d368127.md` in full.

Verified by command: `git ls-files yarn.lock` (tracked), `git remote -v` (still `woksin/HomeApp`),
`git ls-files Source/Varde/wwwroot` (zero — correctly untracked), and a `grep -ril homeapp` census
across the tree.

**Reasoned, not observed** — flagged inline, restated here so none of it is mistaken for measurement:

- `global.json` `rollForward` semantics and therefore the predicted CI failure (gap 5a).
- That the Docker daemon does not replay `depends_on` on boot (gap 3).
- That `mongodump` without `--oplog` is not cross-collection consistent (gap 1).
- That unbounded `json-file` logging will eventually fill the disk (gap 4).
- The Chronicle-down and Mongo-down behaviours in §5, which are read from code paths, not run.

**Could not check at all:**

- Whether `mcr.microsoft.com/dotnet/aspnet:10.0-noble` ships `curl`, `wget` or `tzdata`. Three
  recommendations (gaps 3 and 11) depend on this and each states the dependency.
- Whether `yarn.lock` is in sync with the `package.json` files — `--immutable` will answer it.
- Whether `dotnet build`, `dotnet test`, `yarn lint` or `yarn build` are green **on the current
  working tree**, which carries uncommitted changes to `eslint.config.mjs`, two components, four
  locale files and roughly twenty `.cs` files. `SESSION_HANDOVER.md`'s numbers are a snapshot of a
  different tree.
- Anything about Chronicle's on-disk event document shape, or its event-generations API. Gap 8's
  migration drill is written to be correct *without* that knowledge, which is deliberate.
- Whether `deploy/docker-compose.yml` is even valid to `docker compose config`. It was read as YAML
  and as intent, and it has never been parsed by compose.

**One meta-observation.** `Planning/BACKLOG.md` still lists the Varde rename as 🔴 not-started, and
`deploy/README.md`'s rename section contradicts itself. The tree has moved ahead of the documents
that describe it, and the documents are what a person reads when the deploy is broken. Reconciling
them is not paperwork — it is the same category of work as gap 7.
