using Varde.Household.Members.Add;
using Varde.Household.Members.SetPin;
using Varde.Identity;

namespace Varde.Household.Members.Credentials;

/// <summary>
/// A member's stored sign-in verifier, and whether they are asked for one at all.
/// </summary>
/// <remarks>
/// This read model deliberately declares <b>no query method</b>. Arc builds the HTTP surface — and
/// the generated TypeScript proxy — from query methods, so a read model without one is reachable
/// only in-process through <c>IReadModels.GetInstanceById</c>. That is the whole mechanism keeping
/// the PIN verifier off the wire, and adding a query method here would silently publish it.
/// <b>Do not add one</b>, not even for the requirement flag alone — the sign-in picker gets that
/// from <see cref="Listing.Member"/>, which exists precisely so this model never has to be
/// reachable.
/// <para>
/// Kept separate from <see cref="Listing.Member"/> rather than hidden behind a projection flag,
/// because "which fields leave the server" is a decision that should be visible in the file layout
/// rather than in an attribute someone can remove without noticing.
/// </para>
/// <para>
/// <b>"No PIN" is a state here, never an empty string.</b> The requirement is its own boolean, and
/// the blank verifier is only its consequence. Deciding from emptiness instead would conflate
/// "she deliberately has no code" (<c>D12</c>) with "the verifier did not project", and the second
/// of those must never silently open a door. This is also the <b>authority</b> on the question:
/// <see cref="Listing.Member"/> carries the same flag, but that copy is a rendering hint handed to
/// a browser, while this one is what <c>IdentityEndpoints.SignIn</c> reads before letting anybody
/// in.
/// </para>
/// <para>
/// The credential trade this records, stated plainly so nobody has to reconstruct it: a member with
/// no code has <b>no credential at all</b>, so anyone who can reach the app is that member. On a
/// household LAN behind Tailscale the network is the boundary and the real threat is a sibling
/// claiming someone else's chores. That is a decision — see <c>D12</c> — not an oversight, and
/// making PINs mandatory again "for safety" would undo it while protecting nothing.
/// </para>
/// </remarks>
/// <param name="Id">The member's id.</param>
/// <param name="PinHash">
/// The verifier for the member's sign-in PIN, or <see cref="PinHash.NotSet"/> when they have none.
/// Blanked when a code is cleared: a withdrawn code left on disk is one flipped boolean away from
/// working again.
/// </param>
/// <param name="RequiresPin">
/// Whether the member has to prove who they are before being let in. Defaults to requiring a code,
/// so that an instance materialized without the field asks for one rather than waving the member
/// through — the fail-closed direction. A read-model parameter carries no default in this codebase
/// except a boolean driven by <c>[SetValue&lt;T&gt;]</c>, which this is.
/// </param>
/// <param name="CredentialVersion">
/// The credential generation. A cookie is valid only for the generation whose PIN it proved.
/// </param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberCredential(
    MemberId Id,
    [property: SetFrom<MemberPinSet>(nameof(MemberPinSet.PinHash))]
    [property: SetValue<MemberPinCleared>("")]
    PinHash PinHash,
    [property: SetFrom<MemberJoinedHousehold>(nameof(MemberJoinedHousehold.RequiresPin))]
    [property: SetValue<MemberPinSet>(true)]
    [property: SetValue<MemberPinCleared>(false)]
    bool RequiresPin = true,
    [property: SetFrom<MemberJoinedHousehold>(nameof(MemberCredential.CredentialVersion))]
    [property: SetFrom<MemberPinSet>(nameof(MemberPinSet.CredentialVersion))]
    [property: SetFrom<MemberPinCleared>(nameof(MemberPinCleared.CredentialVersion))]
    int CredentialVersion = 1);
