namespace Varde.Planning;

/// <summary>
/// The day a household task is wanted by, or nothing.
/// </summary>
/// <param name="Value">The date, or <see cref="DateOnly.MinValue"/> when no date was given.</param>
/// <remarks>
/// A <see cref="DateOnly"/>, never a <see cref="DateTime"/>. "Bestille dekkskift innen fredag" is a
/// statement about a day in the household's own time zone; attaching a time of day to it invents
/// precision nobody typed and makes the answer to "is this overdue" depend on which side of midnight
/// UTC the server happens to be.
/// <para>
/// The unset case is a sentinel rather than a null, so the events carrying it never have to be
/// nullable. Most household tasks genuinely have no date — "fikse lekkasjen under vasken" wants
/// doing, not scheduling — and forcing a date on them is how a task list becomes a calendar nobody
/// keeps up with.
/// </para>
/// </remarks>
public record DueDate(DateOnly Value) : ConceptAs<DateOnly>(Value)
{
    /// <summary>The sentinel value representing no due date.</summary>
    public static readonly DueDate NotSet = new(DateOnly.MinValue);

    /// <summary>Gets a value indicating whether a date was given at all.</summary>
    public bool IsSet => Value != DateOnly.MinValue;

    /// <summary>Implicitly converts a <see cref="DateOnly"/> to a <see cref="DueDate"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DueDate(DateOnly value) => new(value);

    /// <summary>
    /// Whether the day has passed, as of a given day.
    /// </summary>
    /// <param name="today">The household's idea of today.</param>
    /// <returns>True when the task is past its date.</returns>
    /// <remarks>
    /// A function of a date, never a stored flag. Overdue is not a fact about a task, it is a fact
    /// about a task <i>and a day</i> — the instant a projection wrote it down it would start lying,
    /// silently, at the next local midnight, and no event would ever arrive to correct it. Every
    /// read surface in this module therefore asks this question at query time with
    /// <c>IHouseholdClock.Today()</c> in hand.
    /// <para>
    /// A task with no date is never overdue. Nothing was promised, so nothing was missed — and a
    /// list that turns red because somebody wrote down a thought is a list people stop writing
    /// thoughts on.
    /// </para>
    /// </remarks>
    public bool IsOverdueOn(DateOnly today) => IsSet && Value < today;

    /// <summary>
    /// Whether the day is exactly the given day.
    /// </summary>
    /// <param name="today">The household's idea of today.</param>
    /// <returns>True when the task is due that day.</returns>
    public bool IsDueOn(DateOnly today) => IsSet && Value == today;
}
