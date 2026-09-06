namespace Varde.Rewards;

/// <summary>Identifies one settlement recorded against a member's balance.</summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key. Settlements live on the member's stream, and this id gives each ledger row a
/// stable identity even when two settlements land on the same household date.
/// </remarks>
public record SettlementId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="SettlementId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator SettlementId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="SettlementId"/>.</summary>
    /// <returns>A new <see cref="SettlementId"/>.</returns>
    public static SettlementId New() => new(Guid.NewGuid());
}
