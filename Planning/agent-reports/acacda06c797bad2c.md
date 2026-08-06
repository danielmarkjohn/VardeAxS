# Agent report `acacda06c797bad2c`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** In the NuGet package cache (~/.nuget/packages/) find the Cratis Chronicle / Arc assemblies used by /Volumes/sourcecode/repos/woksin/HomeApp (Cratis Arc 21 + Chronicle 16, .NET 10). I need the EXACT pu…

---

Findings below. Everything is decompiled from the exact DLLs the project resolves (Chronicle 16.17.0, Arc 21.0.0), not from memory.

## Package versions / assembly locations

From `/Volumes/sourcecode/repos/woksin/HomeApp/Directory.Packages.props`: `CratisVersion` = **21.0.0**, `CratisChronicleVersion` = **16.17.0**.

- `<home>/.nuget/packages/cratis.chronicle/16.17.0/lib/net10.0/Cratis.Chronicle.dll` (+ `Cratis.Chronicle.xml`, 1.2 MB of docs)
- `<home>/.nuget/packages/cratis.arc.core/21.0.0/lib/net10.0/Cratis.Arc.Core.dll` (+ `.xml`)
- `<home>/.nuget/packages/cratis.arc/21.0.0/lib/net10.0/Cratis.Arc.dll`, `<home>/.nuget/packages/cratis.arc.chronicle/21.0.0/lib/net10.0/Cratis.Arc.Chronicle.dll`

XML doc files exist alongside every DLL. `ilspycmd` 9.1.0 is installed at `<home>/.dotnet/tools/ilspycmd` — signatures below are its output.

## Projection attributes — namespace `Cratis.Chronicle.Projections.ModelBound`

All implement the marker `IProjectionAnnotation`.

```csharp
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Struct, AllowMultiple = true)]
public sealed class FromEventAttribute<TEvent>(string? key = null, string? parentKey = null)
    : Attribute, IProjectionAnnotation, IFromEventAttribute, IEventBoundAttribute, IKeyedAttribute
{
    public Type EventType => typeof(TEvent);
    public string? Key { get; }         // = key
    public string? ParentKey { get; }   // = parentKey
    public string? ConstantKey { get; init; }   // init-only, named-arg only
}

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = false)]
public sealed class FromEveryAttribute(string? property = null, string? contextProperty = null)
    : Attribute, IProjectionAnnotation
{
    public string? Property { get; set; }
    public string? ContextProperty { get; set; }
}

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class SetFromAttribute<TEvent>(string? eventPropertyName = null)
    : Attribute, IProjectionAnnotation, ISetFromAttribute, IEventBoundAttribute, ICanMapToEventProperty
{
    public Type EventType => typeof(TEvent);
    public string? EventPropertyName { get; }
}

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class SetValueAttribute<TEvent>(object value)          // value is REQUIRED, positional
    : Attribute, IProjectionAnnotation, ISetValueAttribute, IEventBoundAttribute
{
    public Type EventType => typeof(TEvent);
    public object Value { get; }
}

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class AddFromAttribute<TEvent>(string? eventPropertyName = null)
    : Attribute, IProjectionAnnotation, IAddFromAttribute, IEventBoundAttribute, ICanMapToEventProperty
{
    public Type EventType => typeof(TEvent);
    public string? EventPropertyName { get; }
}

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class SubtractFromAttribute<TEvent>(string? eventPropertyName = null)
    : Attribute, IProjectionAnnotation, ISubtractFromAttribute, IEventBoundAttribute, ICanMapToEventProperty
{
    public Type EventType => typeof(TEvent);
    public string? EventPropertyName { get; }
}
```

### Count / Increment / Decrement

There is **no** `CountFromAttribute`. It is `CountAttribute<TEvent>`, and it has **no constructor parameters at all** — only a parameterless ctor plus an init-only `ConstantKey`:

```csharp
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class CountAttribute<TEvent> : Attribute, IProjectionAnnotation, ICountAttribute, IEventBoundAttribute
{
    public Type EventType => typeof(TEvent);
    public string? ConstantKey { get; init; }
}
// usage: [Count<SomethingHappened>]  or  [Count<SomethingHappened>(ConstantKey = "...")]
```

`IncrementAttribute<TEvent>` and `DecrementAttribute<TEvent>` are shaped identically (no ctor args, `ConstantKey { get; init; }`).

### Children (note: `Key` here is the *event* property, not the child id)

```csharp
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class ChildrenFromAttribute<TEvent> : Attribute, IProjectionAnnotation, IChildrenFromAttribute, IKeyedAttribute
{
    public ChildrenFromAttribute(string? key = null, string? identifiedBy = null, string? parentKey = null);
    public Type EventType => typeof(TEvent);
    public string Key { get; }          // = key ?? "$eventSourceId"   (non-nullable after ctor)
    public string? IdentifiedBy { get; }
    public string? ParentKey { get; }
}
```

Doc semantics, verbatim from `Cratis.Chronicle.xml`:
- `key` — "Optional property name **on the event** that identifies the child. Defaults to `WellKnownExpressions.EventSourceId`."
- `identifiedBy` — "Optional property name **on the child model** that identifies it. If not specified, will look for `[Key]` attribute, then an `Id` property by convention, finally defaulting to `WellKnownExpressions.EventSourceId`."
- `parentKey` — "Optional property name that identifies the parent. Defaults to `WellKnownExpressions.EventSourceId`."

Positional order is `(key, identifiedBy, parentKey)` — so `[ChildrenFrom<E>(key: "...", identifiedBy: "...")]`.

### Removal

`RemovedWithAttribute<TEvent>` is the one attribute that works **both** at class level (removes the whole read model instance) and at property level (removes a child):

```csharp
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Struct | AttributeTargets.Property | AttributeTargets.Parameter,
                AllowMultiple = true)]
public sealed class RemovedWithAttribute<TEvent> : Attribute, IProjectionAnnotation, IRemovedWithAttribute, IKeyedAttribute, IEventBoundAttribute
{
    public RemovedWithAttribute(string? key = null, string? parentKey = null);
    public Type EventType => typeof(TEvent);
    public string Key { get; }         // = key ?? "$eventSourceId"
    public string ParentKey { get; }   // = parentKey ?? "$eventSourceId"
}
```
Docs: "When used on a class, it indicates the event that removes the read model instance. When used on a property or parameter, it indicates the event that removes a child from a collection." `key` = "property name on the event that identifies the instance to remove"; `parentKey` = "only used for children".

```csharp
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Struct | AttributeTargets.Property | AttributeTargets.Parameter,
                AllowMultiple = true)]
public sealed class RemovedWithJoinAttribute<TEvent> : Attribute, IProjectionAnnotation, IRemovedWithJoinAttribute, IKeyedAttribute, IEventBoundAttribute
{
    public RemovedWithJoinAttribute(string? key = null);
    public Type EventType => typeof(TEvent);
    public string Key { get; }   // = key ?? "$eventSourceId"
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class ClearWithAttribute<TEvent> : Attribute, IProjectionAnnotation, IClearWithAttribute
{
    public Type EventType => typeof(TEvent);   // no ctor args
}
```

### Join

```csharp
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter, AllowMultiple = true)]
public sealed class JoinAttribute<TEvent>(string? on = null, string? eventPropertyName = null)
    : Attribute, IProjectionAnnotation, IJoinAttribute, IEventBoundAttribute, ICanMapToEventProperty
{
    public Type EventType => typeof(TEvent);
    public string? On { get; }
    public string? EventPropertyName { get; }
}
```

### Remaining ModelBound attributes (complete list, so nothing is missed)

`FromAllAttribute(string? contextProperty = null, string? property = null)` (property-only, `AllowMultiple = false`, both props get-only); `SetFromContextAttribute<TEvent>(string? contextPropertyName = null)` with `ContextPropertyName`; `NestedAttribute` (no args, property/parameter); `NotRewindableAttribute` (no args, class/struct).

Supporting interfaces: `IKeyedAttribute { string? Key { get; } }`, `IFromEventAttribute : IEventBoundAttribute, IKeyedAttribute { string? ParentKey; string? ConstantKey; }`, `IChildrenFromAttribute : IKeyedAttribute { Type EventType; string? ParentKey; string? IdentifiedBy; }`.

## Keying

There is **no `EventSourceIdAttribute`** anywhere in Chronicle 16.17.0 or Arc 21.0.0 — I grepped all four assemblies. Keying is done with:

```csharp
// Cratis.Chronicle.Keys
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed class KeyAttribute : Attribute { }          // no members, no ctor args

[AttributeUsage(AttributeTargets.Method)]
public sealed class ContextKeyAttribute(string property) : Attribute { public string Property { get; } }

// Cratis.Chronicle.Captures.ModelBound
public sealed class CaptureKeyAttribute(string property) : Attribute { public string Property { get; } }

// Cratis.Chronicle.Projections
public sealed class NoAutoMapAttribute   // opts a property/param out of convention auto-mapping
```

Well-known key expressions live in `Cratis.Chronicle.WellKnownExpressions` (static class, `public const string`):
`EventSourceId = "$eventSourceId"`, `Add = "$add"`, `Subtract = "$subtract"`, `Increment = "$increment"`, `Decrement = "$decrement"`, `EventContext = "$eventContext"`, `Value = "$value"`, `Count = "$count"`, `Composite = "$composite"`, `This = "$this"`, `Id = "$id"`, `CausedBy = "$causedBy"`, `All = "$all"`.

## `ICanProvideEventSourceId`

```csharp
namespace Cratis.Chronicle.Events;
public interface ICanProvideEventSourceId
{
    EventSourceId GetEventSourceId();
}
```
Docs: implement on a reactor class to override the default, which uses the `EventSourceId` from the incoming `EventContext`; applies to side-effect events returned from handler methods. Arc consumes it at `Cratis.Arc.Chronicle.Commands.EventSourceValuesProvider.ProvidedEventSourceIdOrUnspecified(ICanProvideEventSourceId)`.

## Arc attributes

```csharp
// Cratis.Arc.Queries.ModelBound  (Cratis.Arc.Core.dll)
[AttributeUsage(AttributeTargets.Class)]
public sealed class ReadModelAttribute : Attribute { }    // marker only, zero parameters

// Cratis.Arc.Authorization  (Cratis.Arc.Core.dll)
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true, Inherited = true)]
public class AuthorizeAttribute : Attribute
{
    public string? Policy { get; set; }
    public string? Roles { get; set; }
    public string? AuthenticationSchemes { get; set; }
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class RolesAttribute : AuthorizeAttribute
{
    public RolesAttribute(params string[] roles);   // sets base.Roles = string.Join(',', roles)
}

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false, Inherited = true)]
public sealed class AllowAnonymousAttribute : Attribute { }

public static class AllowAnonymousExtensions
{
    public static bool IsAnonymousAllowed(this MemberInfo member);
}
```

Load-bearing behaviour in `IsAnonymousAllowed`: applying **both** `[AllowAnonymous]` and `[Authorize]`/`[Roles]` to the same member throws `AmbiguousAuthorizationLevel`. With neither, it falls back to `member.DeclaringType?.IsAnonymousAllowed() ?? false` — i.e. default is *not* anonymous.

Also relevant: `Cratis.Arc.Chronicle.Reactors.ExecuteCommandsAsSystemAttribute(params string[] roles)` with `public IReadOnlyList<string> Roles { get; }`, `[AttributeUsage(AttributeTargets.Class)]`.

Other Arc attributes present (`Cratis.Arc.dll`): `Cratis.Arc.AspNetResultAttribute`, `Cratis.Arc.IgnoreValidationAttribute`, `Cratis.Arc.TreatWarningsAsErrorsAttribute`, `Cratis.Arc.ModelBinding.FromRequestAttribute`.

## `IReadModels` — `Cratis.Chronicle.ReadModels` (Cratis.Chronicle.dll)

```csharp
public interface IReadModels
{
    IMaterializedReadModels Materialized { get; }
    Task Register();
    Task Register<TReadModel>();
    Task<TReadModel> GetInstanceById<TReadModel>(ReadModelKey key, ReadModelSessionId? sessionId = null);
    Task<object> GetInstanceById(Type readModelType, ReadModelKey key, ReadModelSessionId? sessionId = null);
    Task<IEnumerable<TReadModel>> GetInstances<TReadModel>(EventCount? eventCount = null);
    Task<IEnumerable<ReadModelSnapshot<TReadModel>>> GetSnapshotsById<TReadModel>(ReadModelKey readModelKey);
    IObservable<ReadModelChangeset<TReadModel>> Watch<TReadModel>();
    IReadModelWatcher<TReadModel> GetWatcherFor<TReadModel>();
    Task DehydrateSession(ReadModelSessionId sessionId, Type readModelType, ReadModelKey readModelKey);
    Task<TReadModel> Release<TReadModel>(TReadModel instance);
    Task<IEnumerable<TReadModel>> Release<TReadModel>(IEnumerable<TReadModel> instances);
}
```

`GetInstanceById` takes **`ReadModelKey`**, not `string`. `ReadModelKey : ConceptAs<string>` with implicit conversions **from** `string`, `Guid` and `EventSourceId`, and implicit conversion **to** `EventSourceId` — so passing a `string` or `Guid` compiles directly (this is what `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Chores/Board/Board.cs:66` relies on: `GetInstanceById<MemberStanding>(memberId.Value.ToString())`). Also `ReadModelKey.Unspecified` = `"*"` and `bool IsSpecified`. `ReadModelSessionId : ConceptAs<Guid>` with `NotSet` = `Guid.Empty`, `static New()`, implicit from `Guid`.

Note the declared return type of the generic `GetInstanceById<TReadModel>` is `Task<TReadModel>` (not `Task<TReadModel?>`), yet HomeApp null-checks the result at `Board.cs:67` — the nullability annotation does not advertise the null case, so a `is null` guard is correct but will draw no compiler help.

Existing HomeApp read models using these attributes, for reference: `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Chores/Catalog/Catalog.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Chores/Board/Board.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Progression/Standing/Standing.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Progression/Profile/Profile.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Household/Members/Listing/Listing.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Household/Members/Credentials/Credentials.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Rewards/Catalog/Catalog.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Rewards/Showcase/Showcase.cs`, `/Volumes/sourcecode/repos/woksin/HomeApp/Source/Home/Rewards/Queue/Queue.cs`.
