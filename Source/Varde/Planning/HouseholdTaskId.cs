namespace Varde.Planning;

/// <summary>
/// Identifies a household task, and keys the task's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// A separate identity from <see cref="Chores.ChoreId"/>, and deliberately never convertible to one.
/// A chore is an entry in a progression economy — it unlocks at a level, it pays experience, doing
/// it appends to the doer's stream. A household task is a thing that needs doing. Sharing an id type
/// between them would be the first step towards sharing a projection, and the second towards
/// somebody earning 40 experience points for ringing the plumber.
/// <para>
/// Everything that happens to a task is appended to the task's own stream, including who owns it
/// and that it got done. Nothing about a task belongs to a person's ledger, because a task has no
/// ledger — which is exactly the difference this module exists to preserve.
/// </para>
/// </remarks>
public record HouseholdTaskId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="HouseholdTaskId"/>.</summary>
    public static readonly HouseholdTaskId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="HouseholdTaskId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator HouseholdTaskId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="HouseholdTaskId"/>.</summary>
    /// <returns>A new <see cref="HouseholdTaskId"/>.</returns>
    public static HouseholdTaskId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a household task is called.
/// </summary>
/// <param name="Value">The title.</param>
public record TaskTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="TaskTitle"/>.</summary>
    public static readonly TaskTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="TaskTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator TaskTitle(string value) => new(value);
}

/// <summary>
/// Validates that a task says what needs doing, without turning into the note.
/// </summary>
public class TaskTitleValidator : ConceptValidator<TaskTitle>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TaskTitleValidator"/> class.
    /// </summary>
    public TaskTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => PlanningMessages.TaskTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(120)
            .WithMessage(_ => PlanningMessages.TaskTitle_TooLong);
    }
}
