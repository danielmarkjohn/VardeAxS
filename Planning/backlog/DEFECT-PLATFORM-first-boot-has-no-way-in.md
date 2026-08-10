# A production Varde boots into a house nobody can enter

🔴 **The first thing a real deployment does is fail, and the workaround is worse than the fault.**
Every module works. The platform has no front door.

## What it is

A brand-new event store holds no members. `Household/Members/Add` is
`[Roles(nameof(MemberRole.Administrator))]` (`Source/Varde/Household/Members/Add/Add.cs:25`), so
adding the first member requires an administrator who does not exist yet. Outside Development
`Program.cs` also installs a fallback policy requiring an authenticated user on anything that forgot
its own attribute, so there is no accidental way round it either.

The complete anonymous surface of a Production Varde is:

| Route | Source | What it can do on an empty store |
|---|---|---|
| `POST /api/identity/sign-in` | `Identity/IdentityEndpoints.cs:64` | nothing — no member to sign in as |
| `POST /api/identity/sign-out` | `Identity/IdentityEndpoints.cs:65` | nothing |
| `GET /api/identity/me` | `Identity/IdentityEndpoints.cs:66` | answers "nobody" |
| `Listing.AllMembers` | `Household/Members/Listing/Listing.cs:58` | returns an empty list |
| `GET /health/live`, `/health/ready` | `Health/HealthEndpoints.cs` | 204 |

So the member picker renders an empty row of avatars, and that is the whole application. The stack
is healthy, the projections are correct, and the household is locked out of its own house.

`Development/HouseholdSeeder` is the only code that has ever created a first member. It does it by
supplying a synthetic system actor for that one command — `ISystemExecution` plus an
`IHttpContextAccessor` carrying a member-id claim, both `AsyncLocal` — and
`DevelopmentSeeding.AddDevelopmentSeeding` returns without registering any of it outside
Development. **The mechanism is proven and deliberately unreachable in production.**

## Why the obvious workaround is the trap

The one way in today is to boot the production stack once with
`ASPNETCORE_ENVIRONMENT=Development`. That does three things at once, and two of them are permanent:

1. It disables the authorization fallback policy (`Program.cs`), so every generated command and
   query on the household's real event store is anonymous for as long as the container runs.
2. It seeds Mamma, Pappa and Emily, **PIN 1234 for all three**, into the household's real store.
3. It makes the store non-empty, so the seeder's own idempotency check will never run again — the
   household cannot be re-seeded and cannot be topped up.

And point 2 cannot be undone. There are 47 `[EventType]` records in this tree and **not one of them
retires a member.** `MemberJoinedHousehold` has no counterpart: no `MemberLeftHousehold`, no
`Remove` slice, nothing under `Household/Members/` but `Add`, `Credentials`, `Listing`,
`Preferences` and `SetPin`. A fake Norwegian family seeded into a real store is in the ledger
forever, on the member picker forever, and `UniqueMemberNameConstraint` then refuses the real Emily
her own name.

`Source/Varde/Dockerfile` and `/.dockerignore` each independently delete
`appsettings.Development.json` and the Dockerfile comment says why in as many words. Two locks on a
door that the only known bootstrap procedure asks you to open.

## Why it earns its place on this deployment

The person doing this is the parent who lives there, on the evening they finally stood the tablet
up. There is no ops team, no runbook rehearsal, no staging environment where the mistake is cheap.
The failure mode is not "setup is awkward" — it is "the household's permanent record opens with
three people who do not exist, and the way that happened also ran the app unauthenticated for an
evening."

It is also the last unreached step of [`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md). Everything verified
so far ran against the **Development** seed. Nobody has ever started this application the way the
household will.

## What it touches

`Source/Varde/Program.cs`, a new `Source/Varde/Household/Bootstrap/` slice or hosted service,
`deploy/docker-compose.yml`, `deploy/README.md`, and `HouseholdSeeder.SeedMembers` — which is the
piece to reuse rather than reinvent.

⚠️ **Correction, 2026-08-10.** This section previously named `Development/HouseholdSeeder.ActAs` as
the piece to reuse. **That is the wrong helper**, and it pointed the first implementation attempt at
a dead end. `ActAs` impersonates a member who **already exists**, which is precisely what an empty
store does not have. The mechanism that solves the bootstrap is one line above it:

```csharp
using (members.Count == 0
    ? systemExecution.AsSystem(nameof(MemberRole.Administrator))
    : ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
```

`Source/Varde/Development/HouseholdSeeder.cs:249-251`, under a comment that calls itself *"the
bootstrap problem in miniature"* and explains why the synthetic principal carries exactly one
command. **`AsSystem` is what a first-administrator bootstrap needs; `ActAs` is what every command
after it needs.**

Same correction to the emptiness check: this record and the ruling both said "runs only when
`Listing.AllMembers` is empty". `AllMembers` is an **observable** query returning `ISubject<…>` — the
wrong shape to await once at startup, and the reason it answers `isReady: false` over plain HTTP.
The seeder's own check is `(await readModels.GetInstances<Member>()).Any()`: same read model,
reached the way a hosted service can actually reach it.

## The shape worth building, and the one to refuse

**Build:** a first-administrator bootstrap driven by configuration, running as a hosted service on
the same three guards the seeder already uses — Production-safe, runs only when
`Listing.AllMembers` is empty, and drives the real `Add` command through `ICommandPipeline` so the
validators and `UniqueMemberNameConstraint` all apply. Two `.env` values
(`Household__FirstAdministrator__Name`, `Household__FirstAdministrator__Pin`), no new HTTP route,
no new anonymous surface, and `deploy/README.md` says to remove both lines afterwards.

**Refuse:** a trust-on-first-use setup page — an anonymous `POST /api/setup` that works while the
household is empty. It sounds friendlier and it is a permanent unauthenticated write path in the
codebase whose only defence is a state check, live on the network from the moment the container
starts, in a house where the tablet is often plugged in before anybody sits down to configure it.
Configuration is already how this deployment is parameterised; nothing about the first member needs
a UI it will never show again.

The residue to state plainly: the PIN passes through `.env` in cleartext on the host, and through
the deployer's shell history. It reaches the event store hashed (`Add.Provide`, `PinHasher`), which
is the part that matters, but the `.env` line is a real credential at rest until it is deleted. Say
so in the README rather than pretending otherwise.

**Done when:** a Production stack started against a completely empty Mongo volume, with no
`ASPNETCORE_ENVIRONMENT=Development` anywhere, reaches a state where a parent can sign in on the
member picker and add the rest of the household — and re-running `deploy.sh` against the now-populated
store adds nobody and logs that it did nothing.

**Verify by:** `docker volume rm` the Mongo volume, `deploy/deploy.sh <version>`, then from a phone
on the LAN: load the app, tap the one avatar, enter the configured PIN, add a second member.
Then restart the stack with the same `.env` still in place and confirm no second administrator
appears in `Listing.AllMembers`.

**Size by:** one slice or hosted service under `Household/`, its specs, one `deploy/` config block,
one README section. No change to `Add` itself — if `Add` needs changing, the design is wrong.

## What would make it a bad idea

If the answer turns out to be "the household is bootstrapped by running `scripts/` against the
store once, by hand, from a laptop", this is unnecessary machinery. That is a legitimate answer for
one deployment done once — but it has to be *written down and rehearsed*, because right now it is
neither, and the undocumented version of it is the Development-environment route above.

It becomes a bad idea outright if it grows into an installer: a setup wizard, a household-name
screen, a time-zone picker, a "welcome to Varde" flow. The house has one deployment and one
first-run. Anything past creating one administrator belongs in the app the parent is now signed
into.
