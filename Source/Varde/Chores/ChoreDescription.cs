namespace Varde.Chores;

/// <summary>
/// One step of a chore, as a single readable line.
/// </summary>
/// <param name="Value">The line.</param>
/// <remarks>
/// A line, not a paragraph. The cap exists so a step is legible at a glance on a wall tablet from a
/// metre away — a step that wraps onto three lines is a paragraph a child has to parse before she can
/// act on it, which is the load the steps were added to remove.
/// <para>
/// There is deliberately no <c>StepTextValidator</c>. A <c>ConceptValidator</c> fires where the
/// concept sits on a command as a property of its own, and this one only ever arrives inside a
/// collection — so the validator would look like enforcement, compile, and never run. The rules that
/// really hold are in <c>DescribeValidator</c>, over the collection, where they can.
/// </para>
/// </remarks>
public record StepText(string Value) : ConceptAs<string>(Value)
{
    /// <summary>
    /// The longest a step may be — one line on a kiosk card.
    /// </summary>
    public const int MaximumLength = 80;

    /// <summary>The sentinel value representing an unset <see cref="StepText"/>.</summary>
    public static readonly StepText NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="StepText"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator StepText(string value) => new(value);
}

/// <summary>
/// What the household may write down about the order a chore goes in.
/// </summary>
/// <remarks>
/// Not a type — the steps travel as an ordinary ordered collection of <see cref="StepText"/>. This
/// class exists to give the one number a name and somewhere to state why it is that number.
/// </remarks>
public static class ChoreSteps
{
    /// <summary>
    /// The most steps one chore may carry, and zero is the normal case.
    /// </summary>
    /// <remarks>
    /// Beyond about five the list is itself a thing to hold in working memory, so the help becomes the
    /// load it was there to remove. A chore that genuinely needs nine steps is two chores, or is not a
    /// chore.
    /// <para>
    /// ⚠️ The tempting fix when a parent hits this is to split the chore into sub-chores, and it is the
    /// wrong one. Five four-experience cards where there was one twenty-experience card is five
    /// decisions, five demands and five opportunities to stop; the expensive part was never the size of
    /// the job, it was entering it. Bigger, fewer, coherent cards are better here, which is the
    /// opposite of ordinary productivity advice.
    /// </para>
    /// </remarks>
    public const int Most = 5;
}

/// <summary>
/// The one physical action that starts a chore.
/// </summary>
/// <param name="Value">The action, without any framing word — «åpne luka», not «Først: åpne luka».</param>
/// <remarks>
/// <b>An initiation cue, which is a different artefact from a reminder.</b> A reminder addresses
/// prospective memory — <i>this thing exists and you meant to do it</i>. An initiation cue addresses
/// inertia — <i>here is the first physical action, and it is smaller than you think</i>. Somebody stuck
/// at the start already knows about the chore, so reminding them adds a demand to a state that is
/// already painful. Alarms and reminders alone are the intervention the participatory research found
/// did <i>not</i> help; a minimal first step is one of the few that did.
/// <para>
/// It is not step one. It is smaller than step one and is frequently not part of the job at all —
/// «ta fram støvsugeren» is not vacuuming.
/// </para>
/// <para>
/// The value holds the action alone and the screen supplies the «Først:» framing, so the frame is
/// right in both languages and cannot be lost by a parent who typed only the verb. It also stops the
/// field turning into a second title.
/// </para>
/// <para>
/// ⚠️ <b>Never generate one from the title.</b> A derived first move will be subtly wrong, and a
/// subtly wrong first move that a child has been told to follow is worse than none at all.
/// </para>
/// </remarks>
public record FirstMove(string Value) : ConceptAs<string>(Value)
{
    /// <summary>
    /// The longest a first move may be. It shares the card with the title, so it gets one line.
    /// </summary>
    public const int MaximumLength = 80;

    /// <summary>The sentinel value representing an unset <see cref="FirstMove"/>.</summary>
    public static readonly FirstMove NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="FirstMove"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator FirstMove(string value) => new(value);
}

/// <summary>
/// What the finished state looks like — «ingen tallerkener på benken».
/// </summary>
/// <param name="Value">The description of the finished state.</param>
/// <remarks>
/// A description of a state, never an instruction and never a standard. It answers the second of the
/// two barriers the chore card had nothing for: <i>I did not know what counted as finished</i>. Said
/// precisely, it is what closes the anxious re-checking loop.
/// <para>
/// ⚠️ <b>It is only safe to state precisely because Varde has no quality scoring.</b> There is no
/// rating, no star, no approval step and no event that can refuse a completion, so this is information
/// handed to the person doing the work rather than a bar they are measured against. The identical field
/// in an app with a parental approval step is a rubric, and a parent grading a seven-year-old's
/// bed-making through software is worse than an unmade bed.
/// <para>
/// So if quality scoring ever arrives, this field becomes a different thing and has to be reconsidered
/// as part of that change — not carried across on the grounds that it already exists.
/// </para>
/// </para>
/// </remarks>
public record DoneLooksLike(string Value) : ConceptAs<string>(Value)
{
    /// <summary>
    /// The longest a description of the finished state may be — a sentence, not a specification.
    /// </summary>
    public const int MaximumLength = 140;

    /// <summary>The sentinel value representing an unset <see cref="DoneLooksLike"/>.</summary>
    public static readonly DoneLooksLike NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="DoneLooksLike"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DoneLooksLike(string value) => new(value);
}

/// <summary>
/// Why the chore exists at all — «Så vi kan spise sammen ved bordet».
/// </summary>
/// <param name="Value">The reason, in the household's own words.</param>
/// <remarks>
/// <b>The rationale, and it is the one ingredient of autonomy support the model had no field for.</b>
/// The four are a meaningful rationale, acknowledging that the thing may not be appealing, offering
/// choice, and declarative rather than controlling language. Varde already ships the last three: a
/// decline that costs nothing, a board that sorts and never sequences, and a locale corpus written in
/// the third person. This is the missing one.
/// <para>
/// It answers a question a child asks out loud and the app previously could not: <i>why do I have to?</i>
/// The answer belongs beside the chore rather than in a parent's memory, because the value of a
/// rationale is that it is the same every time and is available at the moment of asking.
/// </para>
/// <para>
/// ⚠️ <b>A reason, never a justification aimed at the reader.</b> «Så vi kan spise sammen ved bordet»
/// states a fact about the household. «Fordi du må lære å ta ansvar» is a verdict on the person and is
/// the shape this field must never acquire — the form's help text says so where it is typed.
/// </para>
/// </remarks>
public record WhyItMatters(string Value) : ConceptAs<string>(Value)
{
    /// <summary>
    /// The longest a reason may be. One sentence — a paragraph reads as an argument being won.
    /// </summary>
    public const int MaximumLength = 140;

    /// <summary>The sentinel value representing an unset <see cref="WhyItMatters"/>.</summary>
    public static readonly WhyItMatters NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="WhyItMatters"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator WhyItMatters(string value) => new(value);
}

/// <summary>
/// Validates the length of a first move.
/// </summary>
/// <remarks>
/// Length only. Every field a chore's description carries is optional, so an empty value is a real
/// state — the sentinel — and a <c>NotEmpty</c> rule here would refuse the ordinary case of a chore
/// nobody has needed to describe.
/// </remarks>
public class FirstMoveValidator : ConceptValidator<FirstMove>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="FirstMoveValidator"/> class.
    /// </summary>
    public FirstMoveValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(FirstMove.MaximumLength)
            .WithMessage(_ => LocalizedMessage.With(ChoresMessages.FirstMove_TooLong, FirstMove.MaximumLength));
}

/// <summary>
/// Validates the length of a description of the finished state.
/// </summary>
public class DoneLooksLikeValidator : ConceptValidator<DoneLooksLike>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DoneLooksLikeValidator"/> class.
    /// </summary>
    public DoneLooksLikeValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(DoneLooksLike.MaximumLength)
            .WithMessage(_ => LocalizedMessage.With(ChoresMessages.DoneLooksLike_TooLong, DoneLooksLike.MaximumLength));
}

/// <summary>
/// Validates the length of a reason.
/// </summary>
public class WhyItMattersValidator : ConceptValidator<WhyItMatters>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="WhyItMattersValidator"/> class.
    /// </summary>
    public WhyItMattersValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(WhyItMatters.MaximumLength)
            .WithMessage(_ => LocalizedMessage.With(ChoresMessages.WhyItMatters_TooLong, WhyItMatters.MaximumLength));
}
