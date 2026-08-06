namespace Home.Identity;

/// <summary>
/// The code a household member types to sign in.
/// </summary>
/// <param name="Value">The digits.</param>
/// <remarks>
/// Four digits, because the primary user is seven years old and signs in on a wall tablet several
/// times a day. This is a household-LAN convenience credential, not a security boundary against a
/// motivated attacker — the boundary is the network. It exists so a sibling cannot claim someone
/// else's chores, which is the threat that actually occurs in a family.
/// </remarks>
public record Pin(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The number of digits every PIN has.</summary>
    public const int Length = 4;

    /// <summary>The sentinel value representing an unset <see cref="Pin"/>.</summary>
    public static readonly Pin NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="Pin"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Pin(string value) => new(value);
}

/// <summary>
/// Validates that a <see cref="Pin"/> is exactly four digits.
/// </summary>
public class PinValidator : ConceptValidator<Pin>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="PinValidator"/> class.
    /// </summary>
    public PinValidator() =>
        RuleFor(_ => _.Value)
            .Matches($"^[0-9]{{{Pin.Length}}}$")
            .WithMessage(_ => IdentityMessages.Pin_MustBeFourDigits);
}

/// <summary>
/// The stored verifier for a member's <see cref="Pin"/>.
/// </summary>
/// <param name="Value">The encoded salt and hash.</param>
/// <remarks>
/// This is what reaches the event stream; the PIN itself never does. An event store keeps every
/// value forever, so appending a raw credential would make it unrecoverable by design.
/// </remarks>
public record PinHash(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="PinHash"/>.</summary>
    public static readonly PinHash NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="PinHash"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator PinHash(string value) => new(value);
}
