# The ChildrenFrom + AddFrom conflict is unverified against a real kernel

🟡 A defect was found, fixed and mutation-proved — but **against the spec harness only**, and the
harness is where the fault appears to live.

## What was reproduced

A read model carrying a `[ChildrenFrom<TEvent>]` collection **and** a root-level `[AddFrom<TEvent>]`
fed by the same event projects **zero children**. Tested with a negative control:

| shape | children | root total |
|---|---|---|
| `[ChildrenFrom]` only | **1** | — |
| `[ChildrenFrom]` before `[AddFrom]` | **0** | 35 |
| hand-written fluent projection, root `.Add` + `.Children` | **0** | 35 |
| same, root `.Add` removed | **1** | — |

`[Nested]` is not an escape — it maps a single object, not a collection.

## Why it is only half-settled

The suppression was traced to `Cratis.Chronicle.Testing`'s `ProjectionReadModelProcessor.HandleEventFor`,
which resolves one key from the **root** projection and reuses it for every child; the child's key
then lacks the array indexer it needs and the add is dropped.

**The production kernel's `HandleEvent.Perform` re-resolves per child and, by code reading, does not
have this bug.** So the original write-up — that completion history was permanently empty in
production and the same chore could be paid out repeatedly — is **not supported** and has been
withdrawn.

⚠️ That conclusion is **code reading, not execution.** The kernel path has never been run.

The fix (splitting `MemberStanding` and `MemberCompletionLog`) stands regardless, on stronger ground:
**a money-affecting rule that no spec can reach is not a rule anyone can rely on.**

## What is owed

**Done when:** the two-shape probe has been run against a real Chronicle kernel and a real MongoDB,
and it is recorded whether the kernel projects one child or zero.

**Verify by:** boot the stack, append the same event sequence to a read model of each shape, and
read the materialized documents out of Mongo directly.

**Size by:** no slices. One probe, run once, recorded — and if the kernel *does* share the bug, this
becomes an upstream report rather than a local workaround.
