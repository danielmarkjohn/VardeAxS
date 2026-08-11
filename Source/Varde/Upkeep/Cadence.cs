namespace Varde.Upkeep;

/// <summary>
/// Roughly how often something wants seeing to, in whole months.
/// </summary>
/// <param name="Value">The number of months. Six means "about twice a year".</param>
/// <remarks>
/// <b>Months, and nothing finer, on purpose.</b> The unit is the guard: a household does not know
/// that the smoke alarm battery wants changing on the 14th of March, it knows it wants changing about
/// once a year. Storing days — or a date — would let the app state a precision nobody has, and a
/// stated precision is a deadline whether or not it is called one.
/// <para>
/// <b>Nothing in this module ever adds a cadence to a date.</b> There is no "next due" anywhere, and
/// that absence is the design rather than an omission. The cadence is only ever compared against
/// whole months already elapsed — see <see cref="Elapsed.HasComeRound"/> — so the one question it can
/// answer is the boolean <i>has this come round</i>. It cannot answer <i>when</i>, and it cannot
/// answer <i>how late</i>. An item three weeks past and an item eight months past are the same state,
/// and there is no property that distinguishes them.
/// </para>
/// <para>
/// The floor is deliberately two months rather than one. Below that a household is describing a
/// rhythm the app already holds better elsewhere: a weekday mask on a chore, or a repeating calendar
/// entry. This module begins where those stop, and the minimum is what keeps it from drifting into a
/// general scheduler with a monthly deadline in it.
/// </para>
/// </remarks>
public record Cadence(int Value) : ConceptAs<int>(Value)
{
    /// <summary>The sentinel value representing no cadence at all.</summary>
    public static readonly Cadence None = new(0);

    /// <summary>
    /// The shortest cadence accepted, in months.
    /// </summary>
    /// <remarks>
    /// Two, because one month is a rhythm a chore's weekday mask or a repeating calendar entry
    /// already carries, and this module exists for the cadences those two cannot express.
    /// </remarks>
    public const int Minimum = 2;

    /// <summary>
    /// The longest cadence accepted, in months.
    /// </summary>
    /// <remarks>
    /// Five years. Longer than the household will plausibly keep the same bike, and long enough for
    /// the genuinely rare jobs — the roof, the chimney — without the number becoming meaningless.
    /// </remarks>
    public const int Maximum = 60;

    /// <summary>
    /// Gets a value indicating whether a cadence was chosen at all.
    /// </summary>
    /// <remarks>
    /// Asks whether anything was chosen, not whether what was chosen is allowed. Conflating the two
    /// makes a picker left on its "not chosen" option and a cadence of one month indistinguishable,
    /// and they want different sentences: one asks the parent to choose, the other says which spans
    /// this module accepts.
    /// </remarks>
    public bool IsSet => Value != None.Value;

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="Cadence"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Cadence(int value) => new(value);
}

/// <summary>
/// Validates that a cadence is a span of months somebody could have meant.
/// </summary>
public class CadenceValidator : ConceptValidator<Cadence>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="CadenceValidator"/> class.
    /// </summary>
    /// <remarks>
    /// Silent on the "not chosen" sentinel, which <c>TakeOnValidator</c> answers with a sentence that
    /// asks the parent to choose. Without the guard both rules fire on an untouched picker and the
    /// form shows two messages about one empty field, the second of which reads as a complaint about
    /// a number nobody typed.
    /// </remarks>
    public CadenceValidator() =>
        RuleFor(_ => _.Value)
            .InclusiveBetween(Cadence.Minimum, Cadence.Maximum)
            .When(_ => _.IsSet)
            .WithMessage(_ => LocalizedMessage.With(
                UpkeepMessages.Cadence_OutOfRange, Cadence.Minimum, Cadence.Maximum));
}

/// <summary>
/// The day something was last seen to, or never.
/// </summary>
/// <param name="Value">The date, or <see cref="DateOnly.MinValue"/> when nobody has ever seen to it.</param>
/// <remarks>
/// A sentinel rather than a null, so the events carrying it never have to be nullable — the same call
/// <see cref="Planning.DueDate"/> makes, in the same direction. "Never seen to" is a real state and a
/// common one: a household starts looking after the smoke alarm long after it was installed, and
/// often cannot remember when the battery last went in.
/// <para>
/// <b>This is a date in the past, always, and there is deliberately no counterpart pointing
/// forward.</b> A past date is a statement of fact that cannot be missed. The moment the model could
/// also hold a future one it would acquire a promise, and a promise is the thing that can be broken —
/// which is precisely the guilt this module is built to keep out. <see cref="Planning.DueDate"/> is
/// allowed to point forward because a person typed it and meant it; nobody promises the kettle
/// anything.
/// </para>
/// <para>
/// Named for what it is rather than for where it is used. The read models and events call the
/// property <c>LastSeenOn</c>, and the type staying <c>SeenOn</c> keeps the sentinel reachable as
/// <c>SeenOn.Never</c> on a command whose own property carries the longer name.
/// </para>
/// </remarks>
public record SeenOn(DateOnly Value) : ConceptAs<DateOnly>(Value)
{
    /// <summary>The sentinel value representing something nobody has ever seen to.</summary>
    public static readonly SeenOn Never = new(DateOnly.MinValue);

    /// <summary>Gets a value indicating whether it has ever been seen to.</summary>
    public bool IsSet => Value != DateOnly.MinValue;

    /// <summary>Implicitly converts a <see cref="DateOnly"/> to a <see cref="SeenOn"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator SeenOn(DateOnly value) => new(value);
}
