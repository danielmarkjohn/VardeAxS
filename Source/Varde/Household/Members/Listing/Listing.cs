using MongoDB.Driver;
using Varde.Household.Members.Add;
using Varde.Household.Members.Rejoin;
using Varde.Household.Members.SetPin;
using Varde.Household.Members.SetProfile;
using Varde.Household.Members.SetRole;
using Varde.Household.Members.StepBack;

namespace Varde.Household.Members.Listing;

/// <summary>
/// A member of the household, as everyone in the app sees them.
/// </summary>
/// <remarks>
/// Deliberately carries no credential. Arc generates a TypeScript proxy for every read model a
/// query returns, so any field here is a field the browser receives — the PIN verifier lives in
/// <see cref="Credentials.MemberCredential"/>, which has no query method and therefore no route.
/// <para>
/// <see cref="RequiresPin"/> is the one thing here touching the subject, and it is a <b>bare
/// boolean</b>: whether to draw a keypad. Nothing derived from the hash may ever join it — not its
/// length, not whether it is set, not a masked form of it. The rule to hold is that this record is
/// read <b>anonymously</b>, before anyone has signed in, by whoever can reach the app; the only
/// question it is allowed to answer about a credential is "will this member be asked for one".
/// </para>
/// <para>
/// <see cref="IsHere"/> is a rendering and recipient-selection fact, not erasure. The anonymous
/// listing stays complete so old notices, completions and debts can still resolve a member's name.
/// Active surfaces filter the flag at their own boundary; filtering this source would silently make
/// a stepped-back member's unsettled balance disappear with their picker tile.
/// </para>
/// </remarks>
/// <param name="Id">The member's id.</param>
/// <param name="Name">What the member is shown as.</param>
/// <param name="Avatar">The picture the member signs in by.</param>
/// <param name="Role">What the member is allowed to do.</param>
/// <param name="RequiresPin">
/// Whether the sign-in picker should ask this member for a code. Defaults to asking, so a document
/// missing the field draws a keypad rather than silently attempting a credential-less sign-in; the
/// server decides either way, and this is only what the screen does first.
/// </param>
/// <param name="IsHere">Whether the member belongs on the household's active surfaces. Defaults to
/// present so existing callers and older materialized documents keep the member visible.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record Member(
    MemberId Id,
    [property: SetFrom<MemberProfileChanged>(nameof(MemberProfileChanged.Name))]
    DisplayName Name,
    [property: SetFrom<MemberProfileChanged>(nameof(MemberProfileChanged.Avatar))]
    Avatar Avatar,
    [property: SetFrom<MemberRoleChanged>(nameof(MemberRoleChanged.Role))]
    MemberRole Role,
    [property: SetFrom<MemberJoinedHousehold>(nameof(MemberJoinedHousehold.RequiresPin))]
    [property: SetValue<MemberPinSet>(true)]
    [property: SetValue<MemberPinCleared>(false)]
    bool RequiresPin = true,
    [property: SetValue<MemberJoinedHousehold>(true)]
    [property: SetValue<MemberSteppedBack>(false)]
    [property: SetValue<MemberRejoinedHousehold>(true)]
    bool IsHere = true)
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
    /// <para>
    /// That is exactly why <see cref="RequiresPin"/> may only ever be a boolean here. Adding the
    /// verifier, or anything computed from it, would publish a credential to an unauthenticated
    /// route in a single line that reviews as a convenience.
    /// </para>
    /// </remarks>
    [AllowAnonymous]

    // pi-lens-ignore: lsp:CS0111
    public static ISubject<IEnumerable<Member>> AllMembers(IMongoCollection<Member> collection) =>
        collection.Observe();

// pi-lens-ignore: lsp:CS1519
}
