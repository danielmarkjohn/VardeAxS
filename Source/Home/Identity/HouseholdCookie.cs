namespace Home.Identity;

/// <summary>
/// The name of the cookie that carries a signed-in household member.
/// </summary>
public static class HouseholdCookie
{
    /// <summary>The cookie name.</summary>
    public const string Name = ".homeapp-member";
}

/// <summary>
/// The claim types HomeApp writes into the sign-in cookie.
/// </summary>
public static class MemberClaims
{
    /// <summary>The member's id.</summary>
    public const string MemberId = "homeapp:member-id";
}
