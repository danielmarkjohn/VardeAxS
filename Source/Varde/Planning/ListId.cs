namespace Varde.Planning;

/// <summary>
/// Identifies a household list, and keys the list's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// The list's stream holds the whole list — started, added to, ticked, cleared, archived. Unlike a
/// chore, whose completions are appended to the <i>member</i> who did it, everything that happens to
/// a list belongs to the list. Nobody earns anything for ticking off milk, so there is no person for
/// the fact to be about; what matters is that two phones standing in the same shop converge on one
/// stream.
/// </remarks>
public record ListId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="ListId"/>.</summary>
    public static readonly ListId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="ListId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ListId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="ListId"/>.</summary>
    /// <returns>A new <see cref="ListId"/>.</returns>
    public static ListId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a list is called.
/// </summary>
/// <param name="Value">The title.</param>
public record ListTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="ListTitle"/>.</summary>
    public static readonly ListTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="ListTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ListTitle(string value) => new(value);
}

/// <summary>
/// Validates that a list title is present and readable at a glance.
/// </summary>
/// <remarks>
/// Messages are English literals rather than resource lookups: <c>Source/Varde/Resources</c> did not
/// exist when this module was written. Follow-up — move every message in this module into the .resx
/// once the localization work lands.
/// </remarks>
public class ListTitleValidator : ConceptValidator<ListTitle>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ListTitleValidator"/> class.
    /// </summary>
    public ListTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => PlanningMessages.ListTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(60)
            .WithMessage(_ => PlanningMessages.ListTitle_TooLong);
    }
}
