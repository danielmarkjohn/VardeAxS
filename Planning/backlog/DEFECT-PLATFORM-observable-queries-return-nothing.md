# Every observable query returns an empty set, so nobody can sign in

🔴 **The application cannot be used by a human, and every gate is green.**

Found on 2026-08-10, in a real browser, on the first run that ever loaded a page. Unlike everything
else in this folder, **this is not code reading** — it was observed, reproduced, and narrowed.

## What happens

A browser at `http://localhost:5050/` renders the sign-in member picker as
**"Nobody lives here yet"**, with three members in the store. The member picker is the only anonymous
surface in the application, so there is no way past it. A household cannot enter its own house.

React is fine. The bundle loads, React mounts, `#root` has children, the empty state is the app
correctly rendering an empty result. **The data never arrives.**

## The evidence

| Observation | Result |
|---|---|
| `ws://…/api/household/members/listing/all-members` | **2 frames, both `data: []`**, `isSuccess:true isReady:true isAuthorized:true` |
| `ws://…/api/chores/catalog/all-chores`, with a session cookie | **2 frames, 0 items** — so not one slice, and not authorization |
| `Varde.members` in MongoDB | **3 documents** — Mamma, Pappa, Emily |
| `Varde.choreDefinitions` | **9 documents** |
| `db.members.updateOne(...)` while the socket was open | **no frame at all** — the change-stream half is not delivering either |
| `scripts/smoke.sh` against the same stack | **12 passed, 0 failed** |
| Signed in as Emily, `/` in a browser | Her **full board, 7 chores**, correct kroner, unlock ladder, locked teasers — all correct |

So keyed reads work, composed `GetInstances` queries work, commands work, projections materialize,
the cookie pipeline works, and localization works. **The failure is isolated to one shape.**

## The shape

```csharp
[AllowAnonymous]
public static ISubject<IEnumerable<Member>> AllMembers(IMongoCollection<Member> collection) =>
    collection.Observe();
```

Two instances in the tree: `Household/Members/Listing/Listing.cs` and `Chores/Catalog/Catalog.cs`.
Both empty.

## ⚠️ It contradicts a documented invariant, and the invariant is what taught us to write it

[`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) invariant 11 currently says an Arc-injected
`IMongoCollection<T>` resolves against the default namespace so a one-shot `Find` returns nothing —
and then that *"an injected collection is correct only for the live-observable form:
`collection.Observe()`"*.

**That exception appears to be false.** `Observe()` returns nothing either. Until this is settled the
rule is actively instructing people to write the broken shape, which is the worst state for a rule to
be in. Root-causing is in flight; the rule must be corrected or its exception withdrawn either way.

## Why no gate caught it, and what that says

- **No spec covers `Observe()`.** The spec harness substitutes the sink and storage, so there is no
  in-process way to exercise a change stream; a query returning `ISubject<T>` is never subscribed.
- **`smoke.sh` never touches it.** All 12 checks are HTTP, signed in, against keyed and composed
  queries. It passes 12/12 while the front door is bricked.
- **The frontend specs cannot see it.** They spec pure state modules, which is right, and the state
  module is correctly turning an empty result into an empty state.

The previous session recorded that this websocket *"delivers an empty frame and then the three
members"*. Today it delivers empty, then empty. Either the earlier observation was of a differently
configured stack, or it was mistaken — **it is corrected here rather than deleted**, and it is a
third instance of the standing lesson that a confident, specific, unverified claim is the most
expensive thing produced here.

**Done when:** a real browser at `/` shows three avatars, and tapping one reaches a PIN prompt.

**Verify by:** the end-to-end check only —
`ws://localhost:5050/api/household/members/listing/all-members` must deliver a frame containing 3
members. A unit-level argument is not sufficient; this defect exists precisely because every
unit-level signal is green.

**Size by:** unknown until the root cause is known. If it is ours, one query shape and a spec that
can actually fail. If it is upstream in Cratis, a documented workaround plus a corrected rule.

## What this does not excuse

The rest of the app was seen working, and that is real. But this is the second time a defect has
lived in exactly the layer the harness substitutes — see
[`DUPLICATE-COMPLETION-LIVE.md`](DUPLICATE-COMPLETION-LIVE.md). **A gate that cannot reach the
transport cannot vouch for the transport.** The standing answer is more of what `smoke.sh` is: gates
that run the application. A smoke check that opens the members websocket anonymously and asserts a
non-empty frame would have caught this on the day it appeared, and belongs in `smoke.sh` regardless
of what the root cause turns out to be.
