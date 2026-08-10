# D16 — The first administrator is created from configuration at boot

> **Status:** DECIDED 2026-08-10
> **Owner:** Owner   ·   **Enforced by:** **not verified** — `Source/Varde/Household/Bootstrap/` does
> not exist yet (confirmed by `ls`; the implementation is in flight in a separate session), so there
> is no spec path to name and none is invented here. Two mutations settle it once it lands: append
> `MemberJoinedHousehold` directly instead of driving `Add` through `ICommandPipeline`, and confirm a
> spec goes red for the constraint and validators that no longer run; and remove the
> empty-household check, and confirm a second administrator appears on a populated store.
> **Raised by:**
> [`../backlog/DEFECT-PLATFORM-first-boot-has-no-way-in.md`](../backlog/DEFECT-PLATFORM-first-boot-has-no-way-in.md)

## Decision needed

A brand-new event store holds no members. `Household/Members/Add` is
`[Roles(nameof(MemberRole.Administrator))]`, so creating the first member requires an administrator
who does not exist. Outside Development `Program.cs` installs an authorization fallback policy
requiring an authenticated user on anything that forgot its own attribute, so there is no accidental
way round it either.

**A production Varde cannot be bootstrapped at all.** How does the first administrator get in?

## Why it's needed

The complete anonymous surface of a Production Varde is sign-in, sign-out, `me`, `Listing.AllMembers`
and two health endpoints. On an empty store that is: nothing to sign in as, nobody, an empty list,
and 204. The member picker renders an empty row of avatars and that is the whole application. The
stack is healthy, the projections are correct, and the household is locked out of its own house.

**And the only known way in is worse than the fault.** Booting the production stack once with
`ASPNETCORE_ENVIRONMENT=Development` does three things at once, two of them permanent:

1. It disables the authorization fallback policy, so every generated command and query over the
   household's real event store is anonymous for as long as that container runs.
2. It seeds Mamma, Pappa and Emily — **PIN 1234 for all three** — into the real store.
3. It makes the store non-empty, so the seeder's own idempotency check never runs again.

**Point 2 cannot be undone, and that is not an assumption.** All 47 `[EventType]` records in the tree
were enumerated: `MemberJoinedHousehold` has `MemberPinSet`, `MemberPinCleared` and
`MemberPresentationSet` beside it and **no counterpart that removes or retires a member**. There is
no `MemberLeftHousehold`, and `Source/Varde/Household/Members/` holds only `Add`, `Credentials`,
`Listing`, `Preferences` and `SetPin`. A fake Norwegian family written into a real store is in the
ledger forever, on the member picker forever — and `UniqueMemberNameConstraint` then refuses the real
Emily her own name.

The person doing this is the parent who lives there, on the evening they finally stood the tablet up.
No ops team, no runbook rehearsal, no staging environment where the mistake is cheap. It is also the
last unreached step of [`../backlog/NEVER-RUN-LIVE.md`](../backlog/NEVER-RUN-LIVE.md): everything
verified so far ran against the Development seed, and nobody has ever started this application the
way the household will.

## Decision

**A first-administrator bootstrap, driven by configuration, running as a hosted service on the same
guards `Development/HouseholdSeeder` already uses — but Production-safe.**

- **It runs only when the household is empty.** The same check the seeder makes: no `Member` read
  model instances — the read model behind `Listing.AllMembers`. A populated store means it does
  nothing and logs that it did nothing.
- **It drives the real `Add` command through `ICommandPipeline`**, so `AddValidator`,
  `UniqueMemberNameConstraint` and `Add.Provide`'s PIN hashing all apply. It never appends an event
  itself.
- **Two configuration values**, and nothing else: `Household__FirstAdministrator__Name` and
  `Household__FirstAdministrator__Pin`, supplied through the host's `.env` alongside
  `VARDE_VERSION`. Absent configuration means the service does nothing.
- **No new HTTP route and no new anonymous surface.**
- **`deploy/README.md` says to remove both lines afterwards**, and says why.
- **`Add` itself does not change.** If `Add` needs changing, the design is wrong.

**Explicitly refused: a trust-on-first-use setup page** — an anonymous `POST /api/setup` that works
while the household is empty.

## Reason

### Why not the setup page

It sounds friendlier, and it is a **permanent unauthenticated write path in the codebase whose only
defence is a state check**. That path is live on the network from the moment the container starts, in
a house where the tablet is often plugged in before anybody sits down to configure it. The window is
not "the two minutes during setup"; it is "from first boot until whoever gets there first uses it",
and the thing it creates is an administrator — the role that can set every other member's PIN.

It also cuts against the invariant the rest of the app is built on: identity is server-side
authority, and a role never arrives from a payload. A setup endpoint is a payload asking to be made
an administrator, defended by a race.

Configuration is already how this deployment is parameterised — the Chronicle connection string, the
Mongo server, the environment name and the image tag all arrive that way, and `deploy.sh` already
writes into the host's `.env`. Nothing about the first member needs a UI it will show exactly once
and never again.

### Why not "just boot as Development once"

That is the status quo and it is refused as the answer, for the three reasons above. Two details make
it worse than it first reads. `Source/Varde/Dockerfile` and `.dockerignore` each independently delete
`appsettings.Development.json`, and the Dockerfile comment says why in as many words — so the
recommended procedure would be to defeat two deliberate locks on the same door. And the damage is
silent: the seeded household is a *correct* household as far as every projection is concerned. There
is no error, no warning, and nothing to notice until a real member cannot have her own name.

### Why the mechanism is a hosted service reusing the seeder's shape

Because the shape is proven and deliberately unreachable in production, and the interesting part is
already solved. `HouseholdSeeder` faces the same problem in miniature, and its own comment says so:

> The very first `Add` is the bootstrap problem in miniature: the command demands an administrator
> and there is not one yet. A synthetic system actor carries exactly that one command; every later
> one runs as the administrator who now really exists, so the synthetic principal never touches
> anything it did not have to.

That first command runs under `ISystemExecution.AsSystem(nameof(MemberRole.Administrator))` — a
server-side principal, which is consistent with identity being server-side authority rather than an
exception to it. The seeder's `ActAs` — which also publishes an `IMemberSession` identity — is the
shape for every *subsequent* command and is not what the first one needs; the bootstrap creates one
member and stops, so `AsSystem` is the whole of it.

The three guards that make `DevelopmentSeeding` structurally dev-only are the model to copy and
invert: the gate lives in the registration rather than at the call site, the service re-asserts its
own precondition, and it refuses to run against a non-empty store. The third one is the only guard
this service keeps — and it is the one that makes re-running `deploy.sh` safe.

### Why it goes through the command pipeline rather than appending

Because `UniqueMemberNameConstraint` is a kernel-enforced constraint at append time and
`AddValidator` carries [D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md)'s floor: a parent
or administrator may **not** be credential-less. That is why there are two configuration values and
not one — the first administrator must have a PIN, and the rule that says so lives in the validator,
not in this service. Anything that appends `MemberJoinedHousehold` directly is a second, weaker way
of creating a member, and it would be the one used the day somebody needs a shortcut.

### Why it must not grow

It becomes a bad idea outright if it turns into an installer — a setup wizard, a household-name
screen, a time-zone picker, a "welcome to Varde" flow. **The house has one deployment and one
first-run.** Anything past creating one administrator belongs in the app the parent is now signed
into, where it is an ordinary authenticated command with ordinary specs.

### The residue, stated plainly

**The PIN passes through `.env` in cleartext on the host, and through the deployer's shell history.**
It reaches the event store hashed — `Add.Provide` calls `IPinHasher`, and a raw PIN never reaches an
event, because an event store keeps every value forever. That is the part that matters, and it is
genuinely handled.

The `.env` line is not. It is a real credential at rest on the host until somebody deletes it, and
"somebody deletes it" is a README instruction, which is the weakest kind of control there is. This is
accepted rather than solved, for a bounded reason: it is a four-digit convenience credential for a
wall tablet on a household LAN, it is changeable in one command (`Household/Members/SetPin`) the
moment the administrator is signed in, and the boundary this deployment actually relies on is the
tailnet. `deploy/README.md` must say all of that, out loud, rather than presenting the removal step
as tidiness.

## Scope

| Where | What |
|---|---|
| `Source/Varde/Household/Bootstrap/` | **new** — the hosted service, its configuration binding, and its specs. Named for what it is; the module is `Household` because the fact it creates is a member joining |
| `Source/Varde/Program.cs` | one unconditional registration call, with the guard inside it — the same shape as `AddDevelopmentSeeding`, so a composition root cannot forget the check |
| `deploy/docker-compose.yml` | the two values passed into the `home` service's `environment` block |
| `deploy/README.md` | a first-boot section: set the two lines, deploy, sign in, **remove the two lines**, and the plain statement of what was at rest while they were there |

**Unchanged, and this is the test that it was done right:** `Household/Members/Add/Add.cs`,
`AddValidator`, `UniqueMemberNameConstraint`, `MemberJoinedHousehold`, `Identity/`, and the
authorization fallback policy. `Development/` is untouched — the development seeder keeps its own
three guards and its own environment gate, and the two services never both run, because the
production one finds a populated store.

**Out of scope, deliberately:** any HTTP route; any anonymous endpoint; seeding chores, rewards or
any other content into a production store; creating more than one member; a household-name or
time-zone setting; and a way to *undo* the bootstrap. The last one is not an oversight — there is no
member-retiring event in this tree and this decision does not add one. Whether a household ever needs
`MemberLeftHousehold` is its own question, raised by
[`../backlog/IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md`](../backlog/IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md)
and not answered here.

**Done when** a Production stack started against a completely empty Mongo volume, with no
`ASPNETCORE_ENVIRONMENT=Development` anywhere, reaches a state where a parent can sign in on the
member picker and add the rest of the household — and restarting the stack with the same `.env` still
in place adds nobody and logs that it did nothing.
