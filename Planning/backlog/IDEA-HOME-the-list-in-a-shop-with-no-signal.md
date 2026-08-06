# The shopping list is served from a box at home, and nothing can be captured without it

🟡 **`ItemId` is minted on the server, so a phone with no signal cannot even write a line down —
and the reason given for minting it there does not hold for a GUID.**

## What it is

Move the minting of `ItemId` from `AddItem.Handle()` to the caller, so the client can write a line
locally and post it when it can reach the house. Then the whole list module is replay-safe, and an
offline queue becomes a frontend concern rather than a modelling one.

## Why it earns its place

Varde runs on one machine in the house. A phone in the shop reaches it over the household's remote
access or not at all, and shops are where coverage goes to die — a basement Kiwi, a Meny with a
concrete roof, a hytta trip where the nearest shop is out of range of everything. The list is
*exactly* the surface used furthest from the server, and it is the surface with no tolerance for
being unreachable.

The moment is small and it is the one that kills a list: standing at the shelf, noticing the household
is out of gjær, opening the app, and getting a spinner. The thought is gone by the time signal comes
back. [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) makes the case itself, about a different
obstacle: *"An app that demands a name and a date before it will write something down is an app that
stops getting told things."* A network round trip is a harsher demand than a date.

### The server mint, and why it is the blocker

```csharp
public ItemAddedToList Handle() => new(ItemId.New(), Title, Quantity, Note);
```
— `Source/Varde/Planning/Lists/AddItem/AddItem.cs:29`

[`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §1 gives the reason: *"Letting the browser supply
it would let two phones in the same shop collide."*

**That reason does not survive contact with the type.** `ItemId` is a `ConceptAs<Guid>`. Two phones
generating GUIDs do not collide; not-colliding is the entire specification of a GUID. The property
server-minting actually buys is *the browser cannot choose the value* — which matters for an id that
authorizes something, and an `ItemId` authorizes nothing. The worst a malicious phone achieves by
choosing its own is a line on a list it was already allowed to write to.

This is a correction to a design brief's rationale, not to a
[`../Decisions/README.md`](../Decisions/README.md) ruling. Nothing settled is being reopened.

### What the module already gets right for this

Offline replay only works if the commands are idempotent under a retry that lands twice. Three of the
four already are, by construction rather than by luck:

| Command | Replayed twice | Why |
|---|---|---|
| `TickItem` | Safe | `ItemTicked(ItemId)`, and the child projection sets `IsTicked = true`. Setting true twice is true. The validator only requires that the line be on a live list |
| `UntickItem` | Safe | Same shape, the other way |
| `RemoveItem` | Safe | `[RemovedWith<ItemRemovedFromList>(key: ItemId)]` names the line; removing an absent line removes nothing |
| `AddItem` | **Not safe today** | Server-minted id, so a retry mints a second one and the household gets two lines saying `gjær` |

With a client-minted id, `AddItem` joins them: `[ChildrenFrom<ItemAddedToList>(key: ItemId,
identifiedBy: ItemId)]` keys the child by that id, so a duplicate append should update the same child
rather than add a second. ⚠️ **Should — that is a claim about the projection sink and it has not been
tested.** It is the first thing the spec below has to establish, and if it is false the record is
wrong and the queue needs de-duplication of its own.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) concepts | Yes — `ItemId` stays a `ConceptAs<Guid>` identifying an entry within a stream, never a stream key |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) events, rule 1 | Yes — no new nullable, no new date, event shape unchanged in *shape*, only in who fills the field |
| [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §1, "lines are not streams" | Yes; unchanged. This moves the mint, not the modelling |
| [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §1, the collision rationale | **No — this record argues that rationale is wrong for a GUID.** Stated plainly rather than worked around |
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) | Untouched. Nothing here counts, scores or compares |

## Which module and which slices

**Planning — one state change.** `Planning/Lists/AddItem` takes `ItemId` on the command:

```
AddItem(ListId, ItemId, ItemTitle, Quantity, Note)  →  ItemAddedToList(ItemId, Title, Quantity, Note)
```

`ItemAddedToList` is unchanged. The validator grows one rule — the id is present — written in the
whole-command `Must` form that [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) rule 15
requires, because an omitted concept arrives null.

The queue itself is frontend: a service worker, a durable outbox, and a flush on reconnect. It is
not a slice and should not become one — an outbox stored server-side is a second event log with none
of the guarantees of the first.

**Done when:** a line written on a phone with the server unreachable is on the list once the phone
gets home, and flushing the same queue twice still leaves one line.

**Verify by:**
`Source/Varde/Planning/Lists/AddItem/when_adding_an_item/and_the_same_line_is_posted_twice.cs` — a
`ReadModelScenario` appending `ItemAddedToList` twice with one `ItemId` and asserting the list holds
one line; and `…/and_no_item_id_is_given.cs` asserting a validation error rather than a throw out of
the validator. Mutation to prove the first: append with two different ids and watch the count go to
two.

**Size by:** one changed state-change slice (`Planning/Lists/AddItem`), one new projection spec, zero
new events, zero read-model changes. The offline shell is frontend work of a different order and
should be sized separately, after [`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md).

## What would make this a bad idea

- **An outbox that flushes late re-animates the dead.** A phone that has been in a pocket since
  Saturday flushes on Wednesday and re-adds three lines the household bought and cleared on Sunday.
  This is the classic failure of offline queues and it is worse than the problem it solves, because a
  ghost line looks exactly like a line somebody wrote. A staleness rule — drop, or ask — has to be
  part of the work, not a follow-up.
- **The house may already be reachable.** If the household's remote access is up and the shops it
  uses have signal, the whole premise is a story about a basement. That is checkable in an afternoon
  and should be checked before any of this is built.
- **It is mostly frontend.** The backend half is an hour. Filing it as a backend item risks landing
  the cheap half and calling the item done, which is the exact shape
  [`ESLINT-LINTS-GENERATED-PROXIES.md`](ESLINT-LINTS-GENERATED-PROXIES.md) records going wrong here
  before.
