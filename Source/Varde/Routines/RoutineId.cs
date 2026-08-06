namespace Varde.Routines;

/// <summary>
/// Identifies a routine, and keys the routine's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// The routine's stream holds what the routine <i>is</i> — defined, given steps, reordered,
/// rehearsed, retired. What happens when a member <i>does</i> a step is appended to that member's
/// stream instead, exactly as chore completions are: doing something is a fact about a person's day,
/// not a property of the plan.
/// <para>
/// The routine belongs to one member rather than to the household. Two children in the same house
/// have different mornings, and a shared morning routine would make one of them wrong.
/// </para>
/// </remarks>
public record RoutineId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="RoutineId"/>.</summary>
    public static readonly RoutineId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="RoutineId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RoutineId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="RoutineId"/>.</summary>
    /// <returns>A new <see cref="RoutineId"/>.</returns>
    public static RoutineId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a routine is called.
/// </summary>
/// <param name="Value">The title.</param>
/// <remarks>
/// The title names the whole plan — "Morgenrutinen", "Leggetid" — and is never what the child acts
/// on. What she acts on is the if-then sentence on the current step. A title that tries to be an
/// instruction ends up competing with the step for her attention.
/// </remarks>
public record RoutineTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="RoutineTitle"/>.</summary>
    public static readonly RoutineTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="RoutineTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RoutineTitle(string value) => new(value);
}

/// <summary>
/// Validates that a routine title is present and readable at a glance.
/// </summary>
public class RoutineTitleValidator : ConceptValidator<RoutineTitle>
{
    /// <summary>
    /// The longest a routine title may be.
    /// </summary>
    public const int MaximumLength = 40;

    /// <summary>
    /// Initializes a new instance of the <see cref="RoutineTitleValidator"/> class.
    /// </summary>
    public RoutineTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => RoutinesMessages.RoutineTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => RoutinesMessages.RoutineTitle_TooLong);
    }
}
