using System.Diagnostics.CodeAnalysis;

namespace Varde.Identity;

/// <summary>
/// The code a household member types to sign in.
/// </summary>
/// <param name="Value">The digits, or empty for a member who signs in without a code.</param>
/// <remarks>
/// Four digits, because a member who has one signs in on a wall tablet several times a day. This is
/// a household-LAN convenience credential, not a security boundary against a motivated attacker —
/// the boundary is the network. It exists so a sibling cannot claim someone else's chores, which is
/// the threat that actually occurs in a family.
/// <para>
/// <b>A PIN is optional.</b> <see cref="NotSet"/> is a real, valid state, not a missing value:
/// decision <c>D12</c> rules that a child signs in by tapping her own face, because a four-digit
/// code typed several times a day is friction a seven-year-old pays for a threat that does not
/// exist inside her own kitchen. The trade is stated plainly there and is worth restating here:
/// a member with no PIN has <b>no credential at all</b>, so anyone who can reach the app is that
/// member. Do not "fix" that by making the code mandatory again — the LAN is the boundary, and
/// making a child type four digits to see her own chore board is the defect, not the protection.
/// </para>
/// </remarks>
public record Pin(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The number of digits a PIN has, when a member has one at all.</summary>
    public const int Length = 4;

    /// <summary>
    /// The sentinel value representing a member who signs in with no code.
    /// </summary>
    /// <remarks>
    /// Not "missing" and not "invalid" — it is what a PIN-less member sends, and what
    /// <see cref="PinValidator"/> deliberately accepts. Which members are allowed to be in this
    /// state is a rule about roles, so it lives in the command validators
    /// (<c>Household/Members/Add</c>, <c>Household/Members/SetPin</c>) rather than here.
    /// </remarks>
    public static readonly Pin NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="Pin"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Pin(string value) => new(value);

    /// <summary>
    /// Checks whether a code was actually given, as opposed to the member signing in without one.
    /// </summary>
    /// <param name="pin">The PIN off a command payload, which may be absent entirely.</param>
    /// <returns>True when there is a code to hash and to check against.</returns>
    /// <remarks>
    /// Static and null-tolerant on purpose. A payload that omits the field leaves the concept
    /// unset, and every caller here is either a validator — where dereferencing an absent concept
    /// throws <i>out of</i> the validator instead of producing a validation error (analyzer
    /// ARC0013) — or a <c>Provide</c> that runs before anything has proved the field arrived.
    /// <para>
    /// <c>NotNullWhen</c> is what lets a caller write
    /// <c>WasGiven(Pin) ? hasher.Hash(Pin) : PinHash.NotSet</c> without a null-forgiving <c>!</c>.
    /// Without it, a command declaring its PIN as <c>Pin?</c> — which
    /// <c>Household/Members/Add</c> does, and must — cannot pass the value on to
    /// <see cref="IPinHasher.Hash"/> inside the true branch, and the obvious way out is a <c>!</c>
    /// that suppresses the one check standing between an absent code and a
    /// <see cref="NullReferenceException"/>.
    /// </para>
    /// </remarks>
    public static bool WasGiven([NotNullWhen(true)] Pin? pin) => !string.IsNullOrEmpty(pin?.Value);
}

/// <summary>
/// Validates that a <see cref="Pin"/> is either four digits or not given at all.
/// </summary>
/// <remarks>
/// The empty value passes, because <see cref="Pin.NotSet"/> is a real state — see the remarks on
/// <see cref="Pin"/>. Tightening this back to <c>^[0-9]{4}$</c> would make it impossible to add a
/// child without a code and would silently re-close the gap <c>D12</c> exists to open.
/// </remarks>
public class PinValidator : ConceptValidator<Pin>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="PinValidator"/> class.
    /// </summary>
    public PinValidator() =>
        RuleFor(_ => _.Value)
            .Matches($"^(?:[0-9]{{{Pin.Length}}})?$")
            .WithMessage(_ => IdentityMessages.Pin_MustBeFourDigits);
}

/// <summary>
/// The stored verifier for a member's <see cref="Pin"/>.
/// </summary>
/// <param name="Value">The encoded salt and hash, or empty when the member has no code.</param>
/// <remarks>
/// This is what reaches the event stream; the PIN itself never does. An event store keeps every
/// value forever, so appending a raw credential would make it unrecoverable by design.
/// <para>
/// <see cref="NotSet"/> is what a member with no code carries. Nothing reads emptiness to decide
/// whether a code is required, though — that question is answered by the separate
/// <c>RequiresPin</c> fact on the events and read models, because an empty verifier is
/// indistinguishable from one that failed to project, and "she has no PIN" must never be a
/// conclusion drawn from a missing value.
/// </para>
/// </remarks>
public record PinHash(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing a member with no stored verifier.</summary>
    public static readonly PinHash NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="PinHash"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator PinHash(string value) => new(value);
}
