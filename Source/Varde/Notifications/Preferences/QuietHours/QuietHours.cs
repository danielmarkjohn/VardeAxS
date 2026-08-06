namespace Varde.Notifications.Preferences.QuietHours;

/// <summary>
/// A whole hour of the household's day.
/// </summary>
/// <param name="Value">The hour, from 0 to 23.</param>
/// <remarks>
/// Whole hours, not a <c>TimeOnly</c>. Nobody has ever wanted the tablet to go quiet at 21:47, and a
/// minute-precision setting is a minute-precision thing to get wrong, to render, and to explain to a
/// seven-year-old. It is also an <see cref="int"/> rather than a time type on the wire, which keeps a
/// durable event free of any date-and-time serialization question at all.
/// </remarks>
public record QuietHour(int Value) : ConceptAs<int>(Value)
{
    /// <summary>The first hour of the day.</summary>
    public static readonly QuietHour Midnight = new(0);

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="QuietHour"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator QuietHour(int value) => new(value);
}

/// <summary>
/// Validates that an hour is an hour of the day.
/// </summary>
public class QuietHourValidator : ConceptValidator<QuietHour>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="QuietHourValidator"/> class.
    /// </summary>
    public QuietHourValidator()
    {
        RuleFor(_ => _.Value)
            .GreaterThanOrEqualTo(0)
            .WithMessage(_ => NotificationsMessages.QuietHours_MustBeAnHourOfTheDay);

        RuleFor(_ => _.Value)
            .LessThanOrEqualTo(23)
            .WithMessage(_ => NotificationsMessages.QuietHours_MustBeAnHourOfTheDay);
    }
}

/// <summary>
/// Sets the hours during which the household is left alone.
/// </summary>
/// <param name="From">The hour quiet starts.</param>
/// <param name="Until">The hour quiet ends.</param>
/// <remarks>
/// A household setting rather than a per-member one, deliberately. The thing being protected is the
/// kitchen wall tablet and the phone on the bedside table, and those are shared objects — a
/// per-member quiet hour would still let a child's tablet chirp at 23:00 because a parent's
/// preference did not cover it. One setting for the house is also one conversation for the house.
/// <para>
/// Parents only. It is the kind of setting that decides whether the app is welcome in the home, and
/// a child who discovers that turning quiet hours off gets them told about things sooner has been
/// handed the wrong lever.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record QuietHours(QuietHour From, QuietHour Until) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this setting is appended to.
    /// </summary>
    /// <returns>The household settings stream.</returns>
    /// <remarks>
    /// A fixed key rather than an id, because there is deliberately no HouseholdId in this app — one
    /// deployment serves one household, and a second one would be a Chronicle namespace rather than
    /// an id threaded through every event. A household-wide setting still needs <i>a</i> stream, so
    /// it gets a well-known constant one; see <see cref="HouseholdQuietHours.Stream"/>.
    /// </remarks>
    public EventSourceId GetEventSourceId() => HouseholdQuietHours.Stream;

    /// <summary>
    /// Records the setting.
    /// </summary>
    /// <returns>The setting event.</returns>
    public QuietHoursSet Handle() => new(From, Until);
}

/// <summary>
/// Validates that the quiet window is a window.
/// </summary>
public class QuietHoursValidator : CommandValidator<QuietHours>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="QuietHoursValidator"/> class.
    /// </summary>
    public QuietHoursValidator() =>

        // Selects the whole command and null-checks inside Must rather than selecting each hour's
        // value: a payload that omits one leaves the concept null, and the selector would dereference
        // it — directly or through the implicit conversion to int — throwing out of the validator
        // rather than rejecting the command.
        RuleFor(command => command)
            .Must(command => command.From is not null && command.Until is not null && command.From != command.Until)
            .WithMessage(_ => NotificationsMessages.QuietHours_MustNotStartAndEndTogether);
}

/// <summary>
/// Emitted when the household decides when it wants to be left alone.
/// </summary>
/// <param name="From">The hour quiet starts.</param>
/// <param name="Until">The hour quiet ends.</param>
[EventType]
public record QuietHoursSet(QuietHour From, QuietHour Until);

/// <summary>
/// The hours during which this household is left alone.
/// </summary>
/// <remarks>
/// Quiet hours suppress <i>delivery</i> and nothing else. The inbox still fills up, the badge still
/// counts, the digest still groups — a parent who looks at their phone at 23:05 sees everything. What
/// does not happen is the phone deciding to interrupt them. Conflating the two would mean a quiet
/// night silently losing the notices it covered, which is the one thing worse than a badly timed
/// ping.
/// <para>
/// There is deliberately no catch-up burst when quiet hours end. A phone that buzzes eleven times at
/// 07:00 has moved the interruption rather than removed it, and everything it would have said is
/// already waiting in the digest.
/// </para>
/// </remarks>
/// <param name="Id">The household settings key. There is only ever one instance.</param>
/// <param name="From">The hour quiet starts.</param>
/// <param name="Until">The hour quiet ends.</param>
[ReadModel]
public record HouseholdQuietHours(string Id, QuietHour From, QuietHour Until)
{
    /// <summary>The well-known stream every household-wide setting is appended to.</summary>
    public static readonly EventSourceId Stream = "household";

    /// <summary>
    /// The quiet hours a household has before anybody has chosen any.
    /// </summary>
    /// <remarks>
    /// Quiet by default, from 21:00 to 07:00. A setting that starts switched off means the very first
    /// household to install this gets a wall tablet chirping at 23:00, and that household turns
    /// notifications off for good the next morning — which costs them the entire reward loop to save
    /// them one settings screen. Defaults are the setting almost everybody keeps.
    /// </remarks>
    public static readonly HouseholdQuietHours Default = new(Stream.Value, new QuietHour(21), new QuietHour(7));

    /// <summary>
    /// Whether a given hour of the day falls inside the quiet window.
    /// </summary>
    /// <param name="hourOfDay">The hour to check, from 0 to 23.</param>
    /// <returns>True when the household is being left alone.</returns>
    /// <remarks>
    /// The window is inclusive of its start and exclusive of its end, and wraps around midnight —
    /// which is the normal case, because the hours worth protecting are the night. A window that
    /// starts and ends at the same hour would mean either "always" or "never" depending on which way
    /// you squint; the validator rejects it rather than this method guessing.
    /// </remarks>
    public bool Covers(int hourOfDay) =>
        From.Value <= Until.Value
            ? hourOfDay >= From.Value && hourOfDay < Until.Value
            : hourOfDay >= From.Value || hourOfDay < Until.Value;

    /// <summary>
    /// The household's quiet hours as they currently stand.
    /// </summary>
    /// <param name="readModels">Reads the household settings stream.</param>
    /// <returns>The chosen quiet hours, or the defaults when nobody has chosen any.</returns>
    /// <remarks>
    /// Readable by everyone. Knowing when the house goes quiet is not a privilege, and a child who
    /// can see why their tablet said nothing at bedtime is better served than one who cannot.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<HouseholdQuietHours> Current(IReadModels readModels) =>
        await readModels.GetInstanceById<HouseholdQuietHours>(Stream.Value) ?? Default;
}

/// <summary>
/// Folds the household settings stream into the quiet hours currently in force.
/// </summary>
public class HouseholdQuietHoursReducer : IReducerFor<HouseholdQuietHours>
{
    /// <summary>
    /// Records the window the household chose.
    /// </summary>
    /// <param name="event">The setting event.</param>
    /// <param name="current">The setting so far, unused because the newest answer is the whole truth.</param>
    /// <param name="context">The context the event was appended with.</param>
    /// <returns>The quiet hours now in force.</returns>
    public HouseholdQuietHours Chose(
        QuietHoursSet @event,
        HouseholdQuietHours? current,
        EventContext context) =>
        new(context.EventSourceId.Value, @event.From, @event.Until);
}
