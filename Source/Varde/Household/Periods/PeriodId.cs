namespace Varde.Household.Periods;

/// <summary>
/// Identifies one period the household has declared.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key, and deliberately a <c>ConceptAs</c> rather than an <c>EventSourceId</c>. Every
/// period lands on the one well-known household stream — see <c>HouseholdPeriods</c> — so this
/// identifies an entry <i>within</i> a stream exactly as <c>CompletionId</c> does, and giving it a
/// stream of its own would scatter the household's announcements across a stream per holiday.
/// <para>
/// It exists because nothing else tells two periods apart. A household can declare «Hytta» twice in
/// one year over different dates, and withdrawing one has to leave the other standing.
/// </para>
/// </remarks>
public record PeriodId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="PeriodId"/>.</summary>
    public static readonly PeriodId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="PeriodId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator PeriodId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="PeriodId"/>.</summary>
    /// <returns>A new <see cref="PeriodId"/>.</returns>
    public static PeriodId New() => new(Guid.NewGuid());
}

/// <summary>
/// The household's own word for a stretch of days.
/// </summary>
/// <param name="Value">The name, as the family says it.</param>
/// <remarks>
/// «Påske», «Hytta», «Besteforeldrene». Free text rather than a chosen value, and that is the
/// decision the feature turns on: the tempting alternative is an enum of the five Norwegian school
/// holidays, which is a taxonomy somebody has to maintain, cannot express <i>besteforeldrene i to
/// uker</i>, and — worst — would have every member changing exactly the same behaviour, which makes
/// it a label wearing an enum's clothes. What a period <i>does</i> is <see cref="PeriodKind"/>. What
/// it is <i>called</i> is this.
/// <para>
/// Norwegian stays Norwegian here, for the same reason <c>Plikt</c> does: it is the word written on
/// the actual board, and it is what the banner says back to the child.
/// </para>
/// </remarks>
public record PeriodName(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="PeriodName"/>.</summary>
    public static readonly PeriodName NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="PeriodName"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator PeriodName(string value) => new(value);
}

/// <summary>
/// Validates that a period is called something, and something a banner can hold.
/// </summary>
public class PeriodNameValidator : ConceptValidator<PeriodName>
{
    /// <summary>
    /// The longest a period name may be.
    /// </summary>
    /// <remarks>
    /// The same ceiling a routine title gets, and for the same reason: it is read across a kitchen
    /// off a wall tablet, in one line, by somebody who is seven. A sentence explaining the trip
    /// belongs in nobody's head but the parents'.
    /// </remarks>
    public const int MaximumLength = 40;

    /// <summary>
    /// Initializes a new instance of the <see cref="PeriodNameValidator"/> class.
    /// </summary>
    public PeriodNameValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => HouseholdMessages.PeriodName_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => HouseholdMessages.PeriodName_TooLong);
    }
}
