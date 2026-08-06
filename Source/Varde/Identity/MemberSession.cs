using System.Security.Claims;

namespace Varde.Identity;

/// <summary>
/// Who is making the current request.
/// </summary>
/// <remarks>
/// The single server-side authority on identity. The frontend has a copy of the same facts for
/// rendering, but a member id or role arriving in a command payload is never trusted — it is read
/// from here instead.
/// </remarks>
public interface IMemberSession
{
    /// <summary>Gets the signed-in member's id, or <see cref="Household.MemberId.NotSet"/>.</summary>
    MemberId MemberId { get; }

    /// <summary>Gets the signed-in member's role, or <see cref="MemberRole.None"/>.</summary>
    MemberRole Role { get; }

    /// <summary>Gets a value indicating whether anyone is signed in at all.</summary>
    bool IsSignedIn { get; }

    /// <summary>Gets a value indicating whether the member may act on the household as a whole.</summary>
    bool IsParent { get; }

    /// <summary>
    /// Checks whether the signed-in member is the member given.
    /// </summary>
    /// <param name="memberId">The member to compare against.</param>
    /// <returns>True when the signed-in member is that member.</returns>
    bool Is(MemberId memberId);
}

/// <summary>
/// Reads the current member out of the request's authentication cookie.
/// </summary>
/// <param name="httpContextAccessor">Provides the current request.</param>
public class MemberSession(IHttpContextAccessor httpContextAccessor) : IMemberSession
{
    /// <inheritdoc/>
    public MemberId MemberId =>
        Guid.TryParse(Principal?.FindFirstValue(MemberClaims.MemberId), out var value)
            ? new MemberId(value)
            : MemberId.NotSet;

    /// <inheritdoc/>
    public MemberRole Role =>
        Enum.TryParse<MemberRole>(Principal?.FindFirstValue(ClaimTypes.Role), out var role)
            ? role
            : MemberRole.None;

    /// <inheritdoc/>
    public bool IsSignedIn => MemberId != MemberId.NotSet && Role != MemberRole.None;

    /// <inheritdoc/>
    public bool IsParent => Role is MemberRole.Parent or MemberRole.Administrator;

    ClaimsPrincipal? Principal => httpContextAccessor.HttpContext?.User;

    /// <inheritdoc/>
    public bool Is(MemberId memberId) => IsSignedIn && MemberId == memberId;
}
