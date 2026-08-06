using Home.Household.Members.Add;
using MongoDB.Driver;

namespace Home.Household.Members.Listing;

/// <summary>
/// A member of the household, as everyone in the app sees them.
/// </summary>
/// <remarks>
/// Deliberately carries no credential. Arc generates a TypeScript proxy for every read model a
/// query returns, so any field here is a field the browser receives — the PIN verifier lives in
/// <see cref="Credentials.MemberCredential"/>, which has no query method and therefore no route.
/// </remarks>
/// <param name="Id">The member's id.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The picture the member signs in by.</param>
/// <param name="Role">What the member is allowed to do.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record Member(
    MemberId Id,
    DisplayName Name,
    Avatar Avatar,
    MemberRole Role)
{
    /// <summary>
    /// Every member of the household, live.
    /// </summary>
    /// <param name="collection">The member collection.</param>
    /// <returns>An observable of every member.</returns>
    /// <remarks>
    /// Anonymous on purpose: this is what paints the sign-in picker, so it has to be readable
    /// before anyone is signed in. It exposes names, avatars and roles to anyone who can reach the
    /// app — which, on a household LAN, is the household. Nothing sensitive is in the shape.
    /// </remarks>
    [AllowAnonymous]
    public static ISubject<IEnumerable<Member>> AllMembers(IMongoCollection<Member> collection) =>
        collection.Observe();
}
