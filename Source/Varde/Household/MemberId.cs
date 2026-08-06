namespace Varde.Household;

/// <summary>
/// Identifies a household member, and keys that member's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// A member's stream is their whole story: joining the household, setting a PIN, every chore
/// completed and every reward paid out. Keying progression and rewards on the member — rather than
/// on the chore — is what lets experience, level and balance project from a single sequence.
/// <para>
/// There is deliberately no HouseholdId. One deployment serves one household; if a second household
/// ever matters it becomes a Chronicle namespace, which is the right isolation seam, not an id
/// threaded through every event.
/// </para>
/// </remarks>
public record MemberId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="MemberId"/>.</summary>
    public static readonly MemberId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="MemberId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator MemberId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="MemberId"/>.</summary>
    /// <returns>A new <see cref="MemberId"/>.</returns>
    public static MemberId New() => new(Guid.NewGuid());
}
