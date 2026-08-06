namespace Varde.Rewards;

/// <summary>
/// Identifies a reward on the catalogue, and keys the reward's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// The reward's stream holds what the reward <i>is</i> — offered, withdrawn. What happens when
/// someone <i>claims</i> it is appended to that member's stream instead, for the same reason a
/// completed chore is: what a person earned and what they spent it on are one story, and it belongs
/// to the person rather than to the thing.
/// </remarks>
public record RewardId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="RewardId"/>.</summary>
    public static readonly RewardId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="RewardId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RewardId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="RewardId"/>.</summary>
    /// <returns>A new <see cref="RewardId"/>.</returns>
    public static RewardId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a reward is called on the catalogue.
/// </summary>
/// <param name="Value">The title.</param>
public record RewardTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="RewardTitle"/>.</summary>
    public static readonly RewardTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="RewardTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RewardTitle(string value) => new(value);
}

/// <summary>
/// Validates that a reward title is present and readable at a glance.
/// </summary>
public class RewardTitleValidator : ConceptValidator<RewardTitle>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RewardTitleValidator"/> class.
    /// </summary>
    public RewardTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => RewardsMessages.RewardTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(60)
            .WithMessage(_ => RewardsMessages.RewardTitle_TooLong);
    }
}
