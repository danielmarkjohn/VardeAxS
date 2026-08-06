#if DEBUG
using Varde.Household;
using Varde.Identity;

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
