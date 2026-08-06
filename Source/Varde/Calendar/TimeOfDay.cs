namespace Varde.Calendar;

/// <summary>
/// A clock time on a day, or nothing.
/// </summary>
/// <param name="Value">The time, or <see cref="TimeOnly.MinValue"/> when none was given.</param>
/// <remarks>
/// A <see cref="TimeOnly"/> beside a <see cref="DateOnly"/>, never a <see cref="DateTime"/> and never
/// a <see cref="DateTimeOffset"/>. This is a hard rule of the project and it is not a stylistic one:
/// "tannlege tirsdag 14:30" is a statement about a wall clock in one household's time zone, and the
/// moment it becomes an instant it acquires an offset that is wrong twice a year and a rendering that
/// depends on which server answered.
/// <para>
/// The unset case is <see cref="TimeOnly.MinValue"/> — midnight — rather than a null, so the events
/// carrying it never have to be nullable. The cost is stated honestly: an entry starting at exactly
/// 00:00 is indistinguishable from an all-day entry. Nothing a household schedules starts at
/// midnight, and the alternative — a nullable on an event, or a second boolean field that can
/// disagree with the time beside it — is worse on both counts.
/// </para>
/// </remarks>
public record TimeOfDay(TimeOnly Value) : ConceptAs<TimeOnly>(Value)
{
    /// <summary>The sentinel value representing no time — an all-day entry.</summary>
    public static readonly TimeOfDay NotSet = new(TimeOnly.MinValue);

    /// <summary>Gets a value indicating whether a time was given at all.</summary>
    public bool IsSet => Value != TimeOnly.MinValue;

    /// <summary>Implicitly converts a <see cref="TimeOnly"/> to a <see cref="TimeOfDay"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator TimeOfDay(TimeOnly value) => new(value);

    /// <summary>
    /// Builds a time from an hour and a minute.
    /// </summary>
    /// <param name="hour">The hour, on a twenty-four hour clock.</param>
    /// <param name="minute">The minute.</param>
    /// <returns>The time.</returns>
    /// <remarks>
    /// Exists so specs and seed data can say <c>TimeOfDay.At(14, 30)</c> rather than construct a
    /// <see cref="TimeOnly"/> around a concept around a struct.
    /// </remarks>
    public static TimeOfDay At(int hour, int minute) => new(new TimeOnly(hour, minute));

    /// <summary>
    /// Whether this time is later in the day than another.
    /// </summary>
    /// <param name="other">The time to compare against.</param>
    /// <returns>True when both are set and this one is strictly later.</returns>
    /// <remarks>
    /// Answers false when either side is unset, which is what makes "ends after it starts" a rule
    /// that only fires on entries that actually carry both. An all-day entry has no ordering to get
    /// wrong.
    /// </remarks>
    public bool IsAfter(TimeOfDay other) => IsSet && other.IsSet && Value > other.Value;
}
