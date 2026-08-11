# Every observable query returned an empty set, and the port was being ignored

✅ **Root-caused and fixed on 2026-08-10. Proven live, side by side, in a real browser.**

> ⚠️ **This record originally claimed "the application cannot be used by a human" and filed it 🔴.**
> That was an over-claim by the orchestrator, made from correct observations and a wrong inference,
> and it is corrected here rather than deleted. The defect was real and worth finding; it was **a
> development-environment misconfiguration**, not a production blocker. What follows is what was
> actually true.

## What was observed

A browser at `/` rendered the sign-in member picker as **"Nobody lives here yet"** with three members
in the store. Both `AllMembers` and `AllChores` delivered `data: []` over the observable stream — **Server-Sent Events**, which this record and the
corpus both called a websocket until 2026-08-11; the server offers both and the client picks SSE —
with
`isSuccess:true isReady:true`, while `scripts/smoke.sh` passed 12/12 and a signed-in child's board
rendered perfectly.

## The root cause

**The MongoDB driver silently re-targets away from the address you configure.**

The `cratis/chronicle:*-development` image initiates its bundled Mongo as a single-member replica set
whose member host is literally `localhost:27017` — the address as seen *inside* the container:

```
rs name: rs0
  member host: localhost:27017
hello.hosts: ["localhost:27017"]
```

Without `directConnection`, the driver treats `Cratis:MongoDB:Server` as a **seed only**. It
connects, asks `hello`, learns the topology, and re-targets every later operation to
`localhost:27017`. On the machine where this was found, that port belonged to **a different
repository's Chronicle stack**, on which no `Varde` database exists — and Mongo answers a nonexistent
database with **zero rows, not an error**. Hence `totalItems: 0`, `isSuccess: true`, no log line, and
no red gate.

⚠️ **The configured port was discarded outright.** Setting
`Cratis__MongoDB__Server=mongodb://localhost:27117` on a second instance still connected to 27017.
This could not have been fixed by pointing at the right port.

Evidence, in order: `lsof` on the running app showed **seven** connections to `127.0.0.1:27017`, one
to Chronicle's gRPC on 35100, and **zero** to the real Mongo on 27117; `$currentOp` on the *other
project's* server showed Varde's own change-stream cursors (`ns=Varde.members`, `op=getmore`) sitting
there.

**Why only the observables broke:** the app has two independent data paths. `IReadModels.GetInstances`
and `GetInstanceById` ride the **Chronicle gRPC** connection, which was pointed at the right kernel —
so keyed reads, composed views, commands and `smoke.sh` all worked. Only an injected
`IMongoCollection<T>` opens its own MongoDB connection, and only `Observe()` uses one.

It also explains the two frames that made no sense: frame 1 is the `BehaviorSubject` seeded with
`Array.Empty<T>()` inside Cratis's `Observe()`; frame 2 is `onNext` after the initial query, empty
because the `Find` ran against the wrong server. A direct write to the real Mongo produced no frame
because the change stream was watching the wrong one.

## Not a Cratis bug

Standard MongoDB driver SDAM behaviour, and Cratis anticipates it — `MongoDBOptions.DirectConnection`'s
own documentation names this case: *"in a Docker compose environment and the single replicate points
to 'localhost'"*. `Observe()` is fine. **The repository simply never set the option.**

## The fix

`Source/Varde/appsettings.Development.json` sets `Cratis:MongoDB:DirectConnection: true`.

In the Development file, not `appsettings.json`, because it is a property of the development image —
`deploy/docker-compose.yml` gives Mongo a real hostname whose replica-set member matches, so
discovery is correct in production and must stay enabled. The typed option is used rather than a
`?directConnection=true` query string deliberately, so it survives an operator overriding `Server`
alone, which is the override that would otherwise fail exactly as it did here.

## Proven live

A second instance of the **same unmodified binary** was run on port 5051 with only the Mongo server
overridden, so `DirectConnection` had to come from the edited file. Headless Chrome at `:5051`
rendered **three avatars — Emily, Pappa, Mamma** — where `:5050` rendered "Nobody lives here yet".
Poking the members collection delivered live frames, so the change stream works too.

**There are nine observable queries, not the two originally identified**, and all nine were affected:

| Route | before | after | docs |
|---|---|---|---|
| `household/members/listing/all-members` | 0 | **3** | 3 |
| `chores/catalog/all-chores` | 0 | **9** | 9 |
| `rewards/catalog/all-rewards` | 0 | **5** | 5 |
| `planning/tasks/register/all-tasks` | 0 | **4** | 4 |
| `calendar/events/detail/all-events` | 0 | **7** | 7 |
| `kitchen/planner/all-plans` | 0 | **5** | 5 |
| `kitchen/make/all-makings` | 0 | **11** | 11 |
| `kitchen/registry/all-dishes` | 0 | **6** | 6 |
| `routines/catalog/all-routines` | 0 | **2** | 2 |

## What it cost, and what it taught

[`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) invariant 11 was **wrong about the mechanism in
both halves** — an injected collection does not resolve against another namespace, and a one-shot
`Find` through it does return rows. The rule is corrected, with the wrong version's claim kept
visible, because it read perfectly plausibly and would otherwise be re-derived.

The standing lesson holds in both directions this time. A confident unverified claim is expensive —
including the orchestrator's own 🔴 framing of this record, written from real observations and a
wrong inference about their scope. **The observations were right; the conclusion drawn from them was
not, and the A/B run is what settled it.**

**Still true and still worth acting on:** no gate here reaches an injected MongoDB connection. A
smoke check that opens the members stream anonymously and asserts a non-empty frame would have
caught this on the day it appeared, and belongs in `smoke.sh` regardless. ⚠️ Write it against **SSE**
— a plain `EventSource`-shaped read, not a socket upgrade.
