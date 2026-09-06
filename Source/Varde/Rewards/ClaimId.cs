namespace Varde.Rewards;

/// <summary>Identifies one claim a member made against the reward catalogue.</summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key. Claims live on the member's stream, and this id distinguishes two choices of
/// the same reward so each promise can be granted exactly once.
/// </remarks>
public record ClaimId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="ClaimId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ClaimId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="ClaimId"/>.</summary>
    /// <returns>A new <see cref="ClaimId"/>.</returns>
    public static ClaimId New() => new(Guid.NewGuid());
}
