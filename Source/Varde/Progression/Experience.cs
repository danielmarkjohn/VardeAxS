namespace Varde.Progression;

/// <summary>
/// Experience earned by doing chores.
/// </summary>
/// <param name="Value">The number of points.</param>
public record ExperiencePoints(int Value) : ConceptAs<int>(Value)
{
    /// <summary>No experience.</summary>
    public static readonly ExperiencePoints None = new(0);

    /// <summary>Implicitly converts an <see cref="int"/> to <see cref="ExperiencePoints"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ExperiencePoints(int value) => new(value);
}

/// <summary>
/// Validates that experience is never negative.
/// </summary>
public class ExperiencePointsValidator : ConceptValidator<ExperiencePoints>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ExperiencePointsValidator"/> class.
    /// </summary>
    public ExperiencePointsValidator() =>
        RuleFor(_ => _.Value)
            .GreaterThanOrEqualTo(0)
            .WithMessage(_ => ProgressionMessages.ExperiencePoints_CannotBeNegative);
}

/// <summary>
/// How far along a member is.
/// </summary>
/// <param name="Value">The level number, starting at one.</param>
public record Level(int Value) : ConceptAs<int>(Value)
{
    /// <summary>Where everyone starts.</summary>
    public static readonly Level Start = new(1);

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="Level"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Level(int value) => new(value);
}

/// <summary>
/// An amount of pocket money, in whole kroner.
/// </summary>
/// <param name="Value">The amount.</param>
/// <remarks>
/// Whole kroner, not decimals. A reward is handed over as coins by a parent, and "3.75 kr" is not
/// a thing anyone can pay a seven-year-old. Keeping it integral also removes every rounding
/// question from the scaling maths.
/// </remarks>
public record RewardAmount(int Value) : ConceptAs<int>(Value)
{
    /// <summary>Nothing.</summary>
    public static readonly RewardAmount Nothing = new(0);

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="RewardAmount"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RewardAmount(int value) => new(value);
}

/// <summary>
/// Validates that a reward is never negative.
/// </summary>
public class RewardAmountValidator : ConceptValidator<RewardAmount>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RewardAmountValidator"/> class.
    /// </summary>
    public RewardAmountValidator() =>
        RuleFor(_ => _.Value)
            .GreaterThanOrEqualTo(0)
            .WithMessage(_ => ProgressionMessages.RewardAmount_CannotBeNegative);
}
