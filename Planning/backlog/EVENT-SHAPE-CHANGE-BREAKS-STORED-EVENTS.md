# Changing an event property's type makes every event already stored unreadable

🟠 **Open, and it is a process problem rather than a code defect.** Nothing in the tree is wrong
today. What is missing is durable migration handling for a routine, correct change to an event's
shape that can silently destroy the ability to read every event already written in that shape. The
flags changes and reward entry-id/date additions have now landed.

## What was observed

A store seeded on 2026-08-06 by the then-current build was read by the build at `58600d4` a few hours
later. Every read that replays events failed **server-side inside the Chronicle kernel**:

```text
fail: Grpc.AspNetCore.Server.ServerCallHandler[6]
      Error when executing service method 'GetAllInstances'.
      System.InvalidOperationException: An element of type 'String' cannot be converted to a 'System.Int32'.
         at Cratis.Json.JsonValueExtensions.ToTargetTypeValue(JsonValue value, Type targetType)
         at Cratis.Chronicle.Json.ExpandoObjectConverter.ConvertJsonValueToSchemaType(JsonNode, JsonSchema)
         at Cratis.Chronicle.Storage.MongoDB.EventConverter.ResolveContent(EventType eventType, JsonObject content)
         at Cratis.Chronicle.Storage.MongoDB.EventCursor.MoveNext()
```

Reaching the app, that arrives as an ordinary-looking query failure with no hint that the store is the
problem:

```json
{
    "isSuccess": false,
    "hasExceptions": true,
    "exceptionMessages": [
        "Status(StatusCode=\"Unknown\", Detail=\"Exception was thrown by handler. …\")"
    ]
}
```

Emily's board — the app's front page — was blank because of it. A fresh store on the same build works
perfectly.

## The mechanism

**Enums reach events as their _name_, not their number.** This is true of every enum on every event,
in a stale store and a fresh one alike. Verified on a freshly seeded store:

```text
ChoreCompleted schema:  "kind": {"type":"integer","enum":[0,1,2],"x-enumNames":["None","Plikt","Oppdrag"]}
ChoreCompleted content: {"kind":"Oppdrag", …}
MemberJoinedHousehold:  {"role":"Child", …}
```

So the schema says integer and the payload says `"Oppdrag"`, and that is _fine_ — `x-enumNames` is
what maps the name back to `2`.

It stops being fine the moment the property is no longer an enum. `ChoreDefined.Schedule` used to be
the raw `[Flags] Weekdays` enum and is now the `ChoreSchedule` **int concept**, whose schema is:

```json
"schedule": {"type":"integer","format":"int32"}      ← no x-enumNames
```

Events written before that change carry `"schedule":"Saturday"`. Events written after carry
`"schedule":32`. Against the new schema there is nothing to map `"Saturday"` through, so the
conversion throws — and it throws inside a cursor, so it takes down the whole read rather than one
event.

⚠️ **The direction matters and it is the counter-intuitive part.** The change that broke the store is
the one [`FLAGS-ENUMS-STILL-ON-EVENTS.md`](FLAGS-ENUMS-STILL-ON-EVENTS.md) correctly prescribes and
that [slice.md invariant 6](../../.ai/rules/slice.md) requires. **The fix is right; it is just not
backward compatible**, and nothing said so.

## Why it matters now rather than later

The flags fixes requested by `FLAGS-ENUMS-STILL-ON-EVENTS.md` have landed. Their historical
compatibility hazard remains relevant to every `DishRegistered` and `RoutineDefined` written before
the type changes, in the same way the Chores fix affected its older events.

It is **free today and expensive later**, for the same reason the rename is
([`RENAME-TO-VARDE.md`](RENAME-TO-VARDE.md)): nothing production has ever written. The moment a real
household has a fortnight of meals in the store, this stops being a `docker compose down -v`.

A second shape landed on 2026-09-06 and adds another failure mode worth naming. `RewardClaimed` and
`RewardSettled` gained Guid entry ids and household dates. An older event does not become unreadable,
but its absent id becomes `Guid.Empty`: every old claim or settlement then has the same child key and
collapses into one projected row, while an absent date becomes `0001-01-01` and sorts ahead of real
household history. There is still no production data, so `scripts/dev.sh reset` was run before the
first live ledger check. After deployment, these additions require an explicit revision or migration;
"additive" does not mean semantically backward compatible.

## What is owed

Not a migration engine. Chronicle has event generations and revisions for this, and reaching for them
on a single-household app with no production data would be building the expensive thing first. What is
owed is that the hazard stops being invisible:

**Done when:**

1. `.ai/rules/slice.md` states that changing an event property's _type_ — most sharply an enum to an
   int concept — is a breaking change to every stored event, names the symptom (a `String`/`Int32`
   conversion failure thrown server-side out of `ResolveContent`, surfacing as an opaque query
   exception), and says `scripts/dev.sh reset` is only the disposable-development answer. Household
   data must be preserved; an incompatible stored event requires an explicit revision or migration.
2. `scripts/smoke.sh` fails with that instruction rather than an unexplained exception. **Already
   done** — the board check prints it.
3. Kitchen's and Routines' flags fixes are landed **before** the first real deployment, and
   `FLAGS-ENUMS-STILL-ON-EVENTS.md` records that they invalidate stored events.

**Verify by:** seeding a disposable development store, changing an event's enum property to an int
concept, and observing the board fail; then using `scripts/dev.sh reset` and observing it recover.
The first half has already been observed unintentionally. For household data, verify an explicit event
revision or migration instead; destructive reset is not a recovery.

**Size by:** no slices. One rules paragraph, one line in the flags record.

## Related, and worth keeping straight

This is **not** the `[ChildrenFrom]`+`[AddFrom]` question
([`CHILDRENFROM-KERNEL-UNVERIFIED.md`](CHILDRENFROM-KERNEL-UNVERIFIED.md)), and it is not the
`Enum.IsDefined` defect in `Cratis.Json.EnumConverter` that
[`FLAGS-ENUMS-STILL-ON-EVENTS.md`](FLAGS-ENUMS-STILL-ON-EVENTS.md) documents. All three involve enums
and events and are easy to confuse:

|                                      | Where it lives                  | What it breaks                                              |
| ------------------------------------ | ------------------------------- | ----------------------------------------------------------- |
| `Enum.IsDefined` on a `[Flags]` enum | Cratis' converter               | an **undeclared combination**, written fine, throws on read |
| This record                          | the boundary between two builds | **every stored value** of a property whose type changed     |
| `[ChildrenFrom]`+`[AddFrom]`         | the projection engine           | a child collection stays empty, nothing throws              |
