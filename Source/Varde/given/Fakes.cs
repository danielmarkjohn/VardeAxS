#if DEBUG
using Cratis.Chronicle.EventSequences;
using Varde.Chores.Complete;
using Varde.Household;
using Varde.Household.Members;
using Varde.Identity;
using Varde.Rewards;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;
using Varde.Rewards.PayOut;

namespace Varde.given;

/// <summary>
/// A household clock pinned to a fixed date.
/// </summary>
/// <param name="today">The date every call returns.</param>
public class FakeHouseholdClock(DateOnly today) : IHouseholdClock
{
    /// <inheritdoc/>
    public DateOnly Today() => today;
}

/// <summary>
/// A signed-in member, without an HTTP request behind it.
/// </summary>
/// <param name="memberId">The member acting.</param>
/// <param name="role">The role they hold.</param>
public class FakeMemberSession(MemberId memberId, MemberRole role) : IMemberSession
{
    /// <summary>A session with nobody signed in.</summary>
    public static readonly FakeMemberSession NobodySignedIn = new(Household.MemberId.NotSet, MemberRole.None);

    /// <inheritdoc/>
    public MemberId MemberId { get; } = memberId;

    /// <inheritdoc/>
    public MemberRole Role { get; } = role;

    /// <inheritdoc/>
    public bool IsSignedIn => MemberId != Household.MemberId.NotSet && Role != MemberRole.None;

    /// <inheritdoc/>
    public bool IsParent => Role is MemberRole.Parent or MemberRole.Administrator;

    /// <inheritdoc/>
    public bool Is(MemberId memberId) => IsSignedIn && MemberId == memberId;
}

/// <summary>Accepts canonical household transitions in command specs that test another rule.</summary>
/// <remarks>
/// The real shared-stream coordinator has dedicated specs and a live concurrency proof. Command
/// slice specs substitute this collaborator so their one personal event and existing tail assertions
/// stay focused on the slice rather than on cross-stream infrastructure.
/// </remarks>
public class FakeHouseholdAdministration : IHouseholdAdministration
{
    /// <inheritdoc/>
    public Task<ValidationResult?> Adding(
        MemberId memberId,
        MemberRole role,
        bool requiresPin) =>
        Task.FromResult<ValidationResult?>(null);

    /// <inheritdoc/>
    public Task<ValidationResult?> ChangingRole(MemberId memberId, MemberRole role) =>
        Task.FromResult<ValidationResult?>(null);

    /// <inheritdoc/>
    public Task<ValidationResult?> SteppingBack(MemberId memberId) =>
        Task.FromResult<ValidationResult?>(null);

    /// <inheritdoc/>
    public Task<ValidationResult?> Rejoining(MemberId memberId) =>
        Task.FromResult<ValidationResult?>(null);

    /// <inheritdoc/>
    public Task<Result<int, ValidationResult>> SettingPin(
        MemberId memberId,
        bool requiresPin,
        MemberId actor) =>
        Task.FromResult<Result<int, ValidationResult>>(1);

    /// <inheritdoc/>
    public Task<AdministrationMember?> Current(MemberId memberId) =>
        Task.FromResult<AdministrationMember?>(null);
}

/// <summary>Returns each reward event through the wrapper the real canonical account uses.</summary>
public class FakeMemberRewardAccount : IMemberRewardAccount
{
    /// <summary>Gets a canonical completion refusal to return, or null to accept.</summary>
    public ValidationResult? CompletionFailure { get; init; }

    /// <inheritdoc/>
    public Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Completing(
        MemberId memberId,
        ChoreCompleted @event) =>
        CompletionFailure is null
            ? Transition(memberId, @event)
            : Task.FromResult<Result<EventsWithConcurrencyScopes, ValidationResult>>(CompletionFailure);

    /// <inheritdoc/>
    public Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Claiming(
        MemberId memberId,
        RewardClaimed @event) => Transition(memberId, @event);

    /// <inheritdoc/>
    public Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Settling(
        MemberId memberId,
        RewardSettled @event) => Transition(memberId, @event);

    /// <inheritdoc/>
    public Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Granting(
        MemberId memberId,
        RewardGranted @event) => Transition(memberId, @event);

    static Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Transition(
        MemberId memberId,
        object @event)
    {
        EventSourceId source = memberId;
        EventsWithConcurrencyScopes transition = new(
            [new EventForEventSourceId(source, @event)],
            []);
        return Task.FromResult<Result<EventsWithConcurrencyScopes, ValidationResult>>(transition);
    }
}

/// <summary>
/// A PIN hasher that is reversible and instant, for specs that only care that hashing happened.
/// </summary>
/// <remarks>
/// Never used outside a spec: it provides no protection whatsoever. It exists because the real
/// hasher runs a hundred thousand PBKDF2 iterations, which is the correct cost in production and
/// pure waste multiplied across a spec suite.
/// </remarks>
public class FakePinHasher : IPinHasher
{
    /// <inheritdoc/>
    public PinHash Hash(Pin pin) => new($"hashed:{pin.Value}");

    /// <inheritdoc/>
    public bool Verify(Pin pin, PinHash hash) => hash.Value == $"hashed:{pin.Value}";
}
#endif
