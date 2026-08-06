using Home.Household.Members.Add;
using Home.Identity;

namespace Home.Household.Members.Credentials;

/// <summary>
/// A member's stored sign-in verifier.
/// </summary>
/// <remarks>
/// This read model deliberately declares <b>no query method</b>. Arc builds the HTTP surface — and
/// the generated TypeScript proxy — from query methods, so a read model without one is reachable
/// only in-process through <c>IReadModels.GetInstanceById</c>. That is the whole mechanism keeping
/// the PIN verifier off the wire, and adding a query method here would silently publish it.
/// <para>
/// Kept separate from <see cref="Listing.Member"/> rather than hidden behind a projection flag,
/// because "which fields leave the server" is a decision that should be visible in the file layout
/// rather than in an attribute someone can remove without noticing.
/// </para>
/// </remarks>
/// <param name="Id">The member's id.</param>
/// <param name="PinHash">The verifier for the member's sign-in PIN.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberCredential(MemberId Id, PinHash PinHash);
