namespace Varde.Chores;

/// <summary>
/// Identifies a chore, and keys the chore's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// The chore's stream holds what the chore <i>is</i> — defined, re-priced, retired. What happens
/// when someone <i>does</i> it is appended to that member's stream instead, because progression and
/// money belong to a person, not to a task.
/// </remarks>
public record ChoreId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="ChoreId"/>.</summary>
    public static readonly ChoreId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="ChoreId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ChoreId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="ChoreId"/>.</summary>
    /// <returns>A new <see cref="ChoreId"/>.</returns>
    public static ChoreId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a chore is called on the board.
/// </summary>
/// <param name="Value">The title.</param>
public record ChoreTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="ChoreTitle"/>.</summary>
    public static readonly ChoreTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="ChoreTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ChoreTitle(string value) => new(value);
}

/// <summary>
/// Validates that a chore title is present and readable at a glance.
/// </summary>
public class ChoreTitleValidator : ConceptValidator<ChoreTitle>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ChoreTitleValidator"/> class.
    /// </summary>
    public ChoreTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => ChoresMessages.ChoreTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(60)
            .WithMessage(_ => ChoresMessages.ChoreTitle_TooLong);
    }
}
