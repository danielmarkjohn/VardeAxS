namespace Varde.Identity;

/// <summary>
/// The name of the cookie that carries a signed-in household member.
/// </summary>
public static class HouseholdCookie
{
    /// <summary>The cookie name.</summary>
    public const string Name = ".varde-member";
}

/// <summary>
/// The claim types Varde writes into the sign-in cookie.
/// </summary>
public static class MemberClaims
{
    /// <summary>The member's id.</summary>
    public const string MemberId = "varde:member-id";
}
