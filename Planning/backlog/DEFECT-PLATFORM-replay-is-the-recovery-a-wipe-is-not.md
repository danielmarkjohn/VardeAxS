# The recorded recovery is `down -v`; the correct one is a replay, and nobody here has run one

🟡 **The destructive guidance is removed; one real replay still has to be rehearsed.**

**Status 2026-09-06:** `slice.md` and `scripts/smoke.sh` now reserve `scripts/dev.sh reset` for
explicitly disposable development data and warn never to reset household data. `deploy/README.md`
distinguishes unreadable old events from stale derived models and carries the current deploy → replay
observer → verify sequence, including the Workbench tunnel and the warning that readiness is not
projection convergence. The remaining work is to perform one replay and replace runbook uncertainty
with measured controls, timing and outcome.

## What it is

There are 41 `[ReadModel]` records in `Source/Varde`, 17 of them carrying projection wiring
(`[FromEvent]`, `[AddFrom]`, `[ChildrenFrom]`). Every one of them is derived data — a pure function
of 47 event types and nothing else. Change one's shape, add a property, split one in two the way
`MemberStanding` and `MemberCompletionLog` were split, and the documents already in Mongo no longer
match the projection that has to maintain them.

Chronicle's documented answer is a replay:

> "Read models are derived data — the event log is the source of truth… Replay the observer so it
> reprocesses the event sequence from the beginning and rewrites its read model. You can trigger a
> replay from the Workbench or programmatically as part of your deployment."
> — <https://cratis.io/chronicle/scenarios/rebuild-a-read-model/>

The Workbench is built into the kernel and served in a browser
(<https://cratis.io/chronicle/workbench/>). **Nothing in this repository has yet replayed anything.**
The deployment runbook now explains how to reach Workbench and what to verify; rehearsal remains the
missing signal.

What this repository records instead is `docker compose down -v && docker compose up -d`. It is in
[`.ai/rules/slice.md`](../../.ai/rules/slice.md) ("reseed, do not debug"), it is in
`Development/README.md` under _Resetting_, and `scripts/smoke.sh` prints it as advice when the board
check fails:

```
A 'cannot be converted' exception here means the event store predates a change to an
event's shape. Reseed it: docker compose down -v && docker compose up -d
```

**That instruction is right for the failure it names and catastrophic for the one beside it.**
`-v` removes the volume. The volume holds Chronicle's storage. The event log is the only thing in
this system that cannot be rebuilt from anything else, and this is the one command that deletes it.

## The two failures, and why they are hard to tell apart

|                                 | Stored events unreadable                                                                                                        | Read model shape changed                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Cause                           | an event property's _type_ changed — [`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md) | a `[ReadModel]` was reshaped, split or re-keyed   |
| Where it throws                 | server-side in the kernel, `EventConverter.ResolveContent`                                                                      | usually nowhere — the document is stale or absent |
| What a person sees              | **Emily's board is empty**                                                                                                      | **Emily's board is empty**                        |
| Correct fix in dev              | reseed                                                                                                                          | replay                                            |
| Correct fix in a real household | an event generation / upcast (Chronicle documents them at <https://cratis.io/chronicle/understanding-event-evolution/>)         | replay                                            |
| What `down -v` does             | fixes it, by deleting the household                                                                                             | **deletes the household for no reason at all**    |

The presenting symptom is the same because both end at "the query returned nothing". One of them is
survivable by throwing the data away because the data is a dev seed; the other one is not, and the
distinction stops being academic the day the store holds a real fortnight.

## Why it earns its place on this deployment

Because of _who runs it_. There is no ops team and no runbook rehearsal: the person diagnosing an
empty board at 22:00 is the parent, and the only written instruction in this repository — printed
by the project's own smoke check, in the moment of failure — is the one that wipes the store. That
is a loaded gun handed over with the safety off.

Because a replay is cheap here and expensive nowhere. A household's event log is thousands of
events, not millions; the seeded one is 125. There is no argument from cost for not doing the right
thing.

And because the household is _using the app while it happens_. `Health/HealthEndpoints` probes the
Chronicle connection lifecycle and a Mongo ping and nothing else — projection convergence is
deliberately not part of readiness, which is correct, because a pod that never returns to service
after a rewind is worse. The consequence is that during a replay `/health/ready` answers 204, Caddy
routes traffic, the board renders empty, and Emily is told nothing. Somebody needs to know a rebuild
is in progress, and today nothing in the app can express it.

## What it touches

`.ai/rules/slice.md`, `scripts/smoke.sh` and `deploy/README.md` now carry the safe distinction.
`Health/HealthEndpoints.cs` and `Program.cs` remain untouched; programmatic replay is still a separate
choice after the manual mechanism has been rehearsed.

## The shape worth building

Smallest useful version first, and it is mostly writing:

1. **Separate the two diagnoses in the corpus.** `slice.md` currently gives one answer to what are
   two problems. It should name both, name the symptom that distinguishes them (a
   `String`/`Int32` conversion exception in the _server_ log versus a clean, empty result), and
   attach the right recovery to each.
2. **Write the replay down**, in `deploy/README.md`, beside the restore that is already there:
   how to reach the Workbench on a deployment where port 35000 is `expose`-only (SSH tunnel or
   tailnet — the README already documents that path for the Aspire dashboard), and which observer
   to replay.
3. **Rehearse it once**, against the dev stack, and record what actually happened — how long, what
   the board did while it ran, whether the read model came back byte-identical.
4. Only then consider a programmatic replay-on-deploy. It is the version that scales, and it is also
   the version that can rebuild 41 read models on every container restart if it is wired carelessly.

**Done when:** `deploy/README.md` carries a _Rebuilding a read model_ section with the exact steps,
the corpus no longer offers `down -v` as the answer to a read-model problem, and one replay has
actually been performed and its outcome recorded.

**Verify by:** on the dev stack with a seeded household — change a `[ReadModel]`'s shape (add a
property with a `[SetValue]`, or split one), observe the stale documents, run the replay from the
Workbench, and confirm the board returns without the Chronicle volume ever being removed. Then
`scripts/smoke.sh` green afterwards, from the same store.

**Size by:** no slices. One rules edit, one smoke-check message, one README section, one rehearsal.
A programmatic replay, if it is ever wanted, is a separate item.

## What would make it a bad idea

**Building a migration framework.** Chronicle already has generations and upcasting and the
`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md` record is explicit that reaching for them now would be
building the expensive thing first — that judgement stands and this record does not reopen it. This
is about the _read model_ side, where the mechanism already exists, is documented, and needs no
code at all: it needs someone to have done it once and written down what happened.

**Automating a replay on every boot.** It sounds safe — derived data, rebuilt from truth — and on a
home server it turns every restart into a window where the board is empty, with no way to tell a
rebuild from an outage.

And if the honest answer is that a household would simply restore last night's `mongodump` and
accept losing a day, that is a legitimate policy — but it is a _different_ policy, it costs a day of
Emily's chores, and it should be written down as a decision rather than arrived at by nobody
knowing replay existed. See [`IDEA-PLATFORM-the-restore-has-never-been-run.md`](IDEA-PLATFORM-the-restore-has-never-been-run.md).
