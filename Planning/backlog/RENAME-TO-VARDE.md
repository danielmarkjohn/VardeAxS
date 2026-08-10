# The rename to Varde has not been executed

> ✅ **Done 2026-08-07**, in commits `23bdeb5` and `1503553`. The title and the table below are the
> claim as it stood before the work and are left unedited so the record stays checkable. Re-measured
> **2026-08-10, second update: the rename is complete, including the parts that were outside the
> code.** The GitHub repository is now `woksin/Varde`, so `publish.yml` — which derives the image
> name from `$GITHUB_REPOSITORY` — pushes `ghcr.io/woksin/varde`, which is what
> `deploy/docker-compose.yml` has always pulled. That mismatch was the last thing standing between a
> published image and a deployment, and it needed no file edit.
>
> The missed spec folder is renamed too, and it turned out to be more than a folder: the class itself
> was `HomeJsonSerialization`, referenced from four `<see cref>`s across Chores, Kitchen and Routines.
> Now `VardeJsonSerialization`. Call sites were untouched, because it is reached as an extension
> method.
>
> ⚠️ **The working directory is still named `HomeApp`, and that is deliberate.** `docker compose`
> derives its project name from the directory, so the containers are `homeapp-*` and
> `scripts/smoke.sh`'s `CHRONICLE` default is correct as written. Renaming the checkout would break
> that default for no gain; the script documents the override.
>
> Earlier state: the solution is `Varde.slnx`, the source root `Source/Varde/`, the project
> `Varde.csproj`, and `Program.cs` sets `options.EventStore = "Varde"`. See
> [`../agent-reports/2026-08-07-finishing-the-varde-rename.md`](../agent-reports/2026-08-07-finishing-the-varde-rename.md).

🔴 The product is named ([D9](../Decisions/README.md)) and the codebase does not know it.

## What still says Home / HomeApp

| Where | Current |
|---|---|
| Solution | `HomeApp.slnx` |
| Source root | `Source/Home/` |
| Namespaces | `namespace Home.*` throughout |
| Assembly / root namespace | `Home` (`Home.csproj`) |
| Generated resource accessors | `Home.Resources.*Messages` |
| **Chronicle event store name** | `"Home"` in `Program.cs` |
| Auth cookie | `.homeapp-member` in `Identity/HouseholdCookie.cs` |
| Claim type | `homeapp:member-id` in `Identity/MemberClaims.cs` |
| Docker image / compose | `Home.dll`, `HOMEAPP_VERSION` |
| Docs | `README.draft.md`, several `Planning/` references |

## Why now is the cheapest it will ever be

⚠️ **The Chronicle event store name is persisted data.** Renaming it orphans every existing stream —
the app would boot against an empty store and every read model would be empty, which reads as data
loss rather than as a config change.

**Nothing has ever run** ([`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md)), so there are no streams to
orphan. The same is true of the cookie name and the Mongo database name. Every day this waits, the
rename gets marginally more expensive and eventually needs a migration.

## How

One mechanical pass, **with no agents running** — it touches every file, so a concurrent writer will
collide. Rebuild afterwards: the proxy generator rewrites every `.ts` from the new namespaces, so
expect a large generated diff, and let the Stop hook commit it separately.

**Done when:** no occurrence of `HomeApp` or `namespace Home` remains outside `Planning/` history,
the solution is `Varde.slnx`, the assembly is `Varde.dll`, the event store is `"Varde"`, and both
build gates are green.

**Verify by:** `rg -i 'homeapp|namespace Home\b' --glob '!Planning/**'` returns nothing, then
`dotnet build -c Debug -t:Rebuild` and `-c Release -t:Rebuild`, then `dotnet test`.

**Size by:** no slices. A mechanical rename plus a regenerated proxy set.
