# The rename to Varde has not been executed

> ✅ **Done 2026-08-07**, in commits `23bdeb5` and `1503553`. The title and the table below are the
> claim as it stood before the work and are left unedited so the record stays checkable. Re-measured
> 2026-08-10: the solution is `Varde.slnx`, the source root `Source/Varde/`, the project
> `Varde.csproj`, and `Program.cs` sets `options.EventStore = "Varde"`. What remains is named and
> deliberate, all of it outside `Source/`: the GitHub repository is still `woksin/HomeApp`, so
> `publish.yml` and [`deploy/README.md`](../../deploy/README.md) still say `homeapp` on purpose, and
> the spec folder `Source/Varde/Serialization/for_HomeJsonSerialization/` was missed. See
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
