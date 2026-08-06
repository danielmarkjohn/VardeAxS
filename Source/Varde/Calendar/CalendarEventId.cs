namespace Varde.Calendar;

/// <summary>
/// Identifies something on the household calendar, and keys that thing's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// The stream holds what the entry <i>is</i> and what has happened to it — scheduled, moved,
/// cancelled, made to repeat. It never holds occurrences: a weekly swimming lesson is one stream with
/// a day mask on it, not fifty-two streams, which is the whole reason
/// <see cref="Recurrence"/> is a mask rather than a generator.
/// <para>
/// Deliberately not <see cref="MemberId"/>, even for an event that belongs to one person. A calendar
/// entry outlives the question of whose it is — it gets handed from one parent to the other, and
/// household-wide entries belong to nobody at all — so ownership is a field, not an identity.
/// </para>
/// </remarks>
public record CalendarEventId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="CalendarEventId"/>.</summary>
    public static readonly CalendarEventId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="CalendarEventId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator CalendarEventId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="CalendarEventId"/>.</summary>
    /// <returns>A new <see cref="CalendarEventId"/>.</returns>
    public static CalendarEventId New() => new(Guid.NewGuid());
}

/// <summary>
/// Identifies a single move within one calendar entry's history.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key — moves live on the entry's own stream. It exists for the same reason
/// <c>CompletionId</c> and <c>ItemId</c> do: the same entry is moved more than once, so neither the
/// entry nor the date it landed on identifies a particular move, and a children collection cannot
/// tell two of them apart without something to key on.
/// </remarks>
public record RescheduleId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="RescheduleId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator RescheduleId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="RescheduleId"/>.</summary>
    /// <returns>A new <see cref="RescheduleId"/>.</returns>
    public static RescheduleId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a calendar entry is called.
/// </summary>
/// <param name="Value">The title.</param>
/// <remarks>
/// The household's own phrasing — "Tannlege Emily", "Fotballtrening", "Mormor kommer". It is read
/// off a wall tablet from across a kitchen, so it is short by design rather than by accident, and
/// anything longer belongs in <see cref="EventNotes"/>.
/// </remarks>
public record EventTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="EventTitle"/>.</summary>
    public static readonly EventTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to an <see cref="EventTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator EventTitle(string value) => new(value);
}

/// <summary>
/// Validates that a calendar entry says what it is, at a glance.
/// </summary>
public class EventTitleValidator : ConceptValidator<EventTitle>
{
    /// <summary>
    /// The longest a title may be.
    /// </summary>
    /// <remarks>
    /// Longer than a chore title, because a calendar entry routinely carries a name and a place
    /// — "Tannlege Emily, Storgata" — and short enough that a day column on the tablet does not
    /// have to wrap three lines to render one appointment.
    /// </remarks>
    public const int MaximumLength = 80;

    /// <summary>
    /// Initializes a new instance of the <see cref="EventTitleValidator"/> class.
    /// </summary>
    public EventTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => CalendarMessages.EventTitle_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => CalendarMessages.EventTitle_TooLong);
    }
}

/// <summary>
/// Anything the household needs to know beyond the title.
/// </summary>
/// <param name="Value">The note, or empty when none was written.</param>
/// <remarks>
/// Its own concept rather than <c>Varde.Planning.Note</c>, even though the two are the same shape.
/// Reusing that one would put a calendar concern inside the Planning namespace and bind the two
/// modules' length limits together — and the limits genuinely differ, because a note on a calendar
/// entry is a room number and a phone number, while a note on a shopping list is "den med blå kork".
/// <para>
/// Empty rather than null, so the events carrying it never have to be nullable.
/// </para>
/// </remarks>
public record EventNotes(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing no note.</summary>
    public static readonly EventNotes None = new(string.Empty);

    /// <summary>Gets a value indicating whether anything was written at all.</summary>
    public bool IsSet => !string.IsNullOrWhiteSpace(Value);

    /// <summary>Implicitly converts a <see cref="string"/> to <see cref="EventNotes"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator EventNotes(string value) => new(value);
}

/// <summary>
/// Validates that a note stays a note.
/// </summary>
public class EventNotesValidator : ConceptValidator<EventNotes>
{
    /// <summary>The longest a note may be.</summary>
    public const int MaximumLength = 1000;

    /// <summary>
    /// Initializes a new instance of the <see cref="EventNotesValidator"/> class.
    /// </summary>
    public EventNotesValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => CalendarMessages.EventNotes_TooLong);
}

/// <summary>
/// Where the thing happens.
/// </summary>
/// <param name="Value">The place, or empty when it does not matter.</param>
/// <remarks>
/// Free text, and never a coordinate or a place id. The household writes "Tannlegen i Storgata" or
/// "Hallen", which is everything a person standing in a hallway with a car key needs — and a
/// structured place would buy a map integration nobody asked for at the price of an address form
/// somebody has to fill in.
/// <para>
/// It is also the one field that travels straight through to the iCalendar feed as
/// <c>LOCATION</c>, which is what lets a phone offer directions without this app knowing what a
/// direction is.
/// </para>
/// </remarks>
public record EventLocation(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing no location.</summary>
    public static readonly EventLocation NotSet = new(string.Empty);

    /// <summary>Gets a value indicating whether a place was given at all.</summary>
    public bool IsSet => !string.IsNullOrWhiteSpace(Value);

    /// <summary>Implicitly converts a <see cref="string"/> to an <see cref="EventLocation"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator EventLocation(string value) => new(value);
}

/// <summary>
/// Validates that a location stays a line rather than becoming a paragraph.
/// </summary>
public class EventLocationValidator : ConceptValidator<EventLocation>
{
    /// <summary>The longest a location may be.</summary>
    public const int MaximumLength = 200;

    /// <summary>
    /// Initializes a new instance of the <see cref="EventLocationValidator"/> class.
    /// </summary>
    public EventLocationValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => CalendarMessages.EventLocation_TooLong);
}
