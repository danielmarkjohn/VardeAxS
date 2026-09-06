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

    /// <summary>The credential generation proved when this cookie was issued.</summary>
    public const string CredentialVersion = "varde:credential-version";

    /// <summary>Whether the current credential was actually proved with a PIN.</summary>
    public const string PinProven = "varde:pin-proven";
}
