namespace Varde.Upkeep;

/// <summary>
/// Identifies something the household looks after, and keys its event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// <b>The stream is the thing's, never a member's, and that is the load-bearing decision in this
/// module.</b> Everything that happens to the smoke alarm is appended here: it was taken on, it was
/// seen to, it was let go. Nothing is appended to whoever happened to do it.
/// <para>
/// That is not a filing convenience. A chore completion is a fact about a person's day and belongs
/// on the member's stream; seeing to the smoke alarm is a fact about <i>the smoke alarm</i>. Keying
/// it here means the model has no way to answer "who does the upkeep round here" or "who never does
/// any" — not because a query was left unwritten, but because the data to answer it was never
/// recorded. See <see cref="SeeTo.UpkeepSeenTo"/>, which deliberately carries no member id.
/// </para>
/// </remarks>
public record UpkeepId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="UpkeepId"/>.</summary>
    public static readonly UpkeepId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to an <see cref="UpkeepId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator UpkeepId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="UpkeepId"/>.</summary>
    /// <returns>A new <see cref="UpkeepId"/>.</returns>
    public static UpkeepId New() => new(Guid.NewGuid());
}

/// <summary>
/// What the household calls something it looks after.
/// </summary>
/// <param name="Value">The title.</param>
/// <remarks>
/// Names the object and the act together — "Bytte batteri i røykvarsleren", "Service på sykkelen".
/// The title is the whole of what a person reads, because there is no card, no assignee and no
/// amount beside it.
/// </remarks>
public record UpkeepTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="UpkeepTitle"/>.</summary>
    public static readonly UpkeepTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to an <see cref="UpkeepTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator UpkeepTitle(string value) => new(value);
}

/// <summary>
/// Validates that an upkeep title is present and readable at a glance.
/// </summary>
public class UpkeepTitleValidator : ConceptValidator<UpkeepTitle>
{
    /// <summary>
    /// The longest an upkeep title may be.
    /// </summary>
    /// <remarks>
    /// Matched to <c>RoutineTitleValidator.MaximumLength</c>. The list is read on a phone in a
    /// hallway, and a title that wraps to three lines is one nobody scans.
    /// </remarks>
    public const int MaximumLength = 40;

    /// <summary>
    /// Initializes a new instance of the <see cref="UpkeepTitleValidator"/> class.
    /// </summary>
    public UpkeepTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => UpkeepMessages.UpkeepTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => LocalizedMessage.With(
                UpkeepMessages.UpkeepTitle_TooLong, MaximumLength));
    }
}
