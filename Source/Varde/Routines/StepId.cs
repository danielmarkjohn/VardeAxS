namespace Varde.Routines;

/// <summary>
/// Identifies one step within a routine.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key — steps live on the routine's stream. It exists because a step has to be
/// reordered, removed, ticked and un-ticked after the fact, and nothing else on the step identifies
/// it: a routine genuinely holds two steps whose action reads "legg i kurven", and doing one must not
/// do the other.
/// <para>
/// Minted by <c>AddStep</c> rather than supplied by the caller, so two tablets editing the same
/// routine cannot mint the same step.
/// </para>
/// </remarks>
public record StepId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="StepId"/>.</summary>
    public static readonly StepId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="StepId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator StepId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="StepId"/>.</summary>
    /// <returns>A new <see cref="StepId"/>.</returns>
    public static StepId New() => new(Guid.NewGuid());
}

/// <summary>
/// The <i>if</i> half of a step's if-then plan: the situation that fires it.
/// </summary>
/// <param name="Value">The clause, written as the child would say it.</param>
/// <remarks>
/// <b>This half is the mechanic, not decoration.</b> Implementation intentions — plans of the form
/// "når X, så gjør jeg Y" — were meta-analysed across 42 studies and roughly 13 000 children
/// (Breitwieser et al., <i>British Journal of Psychology</i>) at Hedges' <i>g</i> = 0.31, and the
/// effect was <b>larger in younger children</b> and in children with ADHD. What carries that effect
/// is the contingency: the plan names a cue, so the cue does the remembering instead of the child.
/// <para>
/// A bare imperative — "puss tenner" — is a goal intention and is not the thing that was measured.
/// Everything in this module that renders a step renders the whole sentence for that reason.
/// </para>
/// <para>
/// Written in the first person, present tense, because the child is the one making the plan: "Når jeg
/// er ferdig med frokost". Free text rather than a generated phrase from the anchor, because the
/// sentence has to be one she recognises as hers — usually inherited from the anchor for the first
/// step and from the previous step's action for the rest, but always editable at the table.
/// </para>
/// </remarks>
public record WhenClause(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing no clause — a step that has not been phrased yet.</summary>
    public static readonly WhenClause NotSet = new(string.Empty);

    /// <summary>Gets a value indicating whether a clause was given at all.</summary>
    public bool IsSet => !string.IsNullOrWhiteSpace(Value);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="WhenClause"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator WhenClause(string value) => new(value);
}

/// <summary>
/// The <i>then</i> half of a step's if-then plan: the one thing that gets done.
/// </summary>
/// <param name="Value">The action, written as the child would say it.</param>
/// <remarks>
/// One action, phrased concretely enough that there is nothing left to decide — "så setter jeg
/// tallerkenen i oppvaskmaskinen", not "så rydder jeg". A step that still needs interpreting is a
/// step that needs an adult standing over it, which is the thing the plan exists to remove.
/// </remarks>
public record ThenAction(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing no action — a step that has not been phrased yet.</summary>
    public static readonly ThenAction NotSet = new(string.Empty);

    /// <summary>Gets a value indicating whether an action was given at all.</summary>
    public bool IsSet => !string.IsNullOrWhiteSpace(Value);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="ThenAction"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ThenAction(string value) => new(value);
}

/// <summary>
/// Validates that the <i>if</i> half of a plan stays sayable.
/// </summary>
/// <remarks>
/// Length only. Presence is checked by <c>AddStepValidator</c> rather than here, because a payload
/// that omits the field leaves the concept null and a concept validator never runs on an instance
/// that does not exist.
/// </remarks>
public class WhenClauseValidator : ConceptValidator<WhenClause>
{
    /// <summary>
    /// The longest a when-clause may be.
    /// </summary>
    /// <remarks>
    /// Short on purpose. The whole sentence — when plus then — has to be read in one go by a
    /// seven-year-old, out loud, standing up, holding a plate.
    /// </remarks>
    public const int MaximumLength = 80;

    /// <summary>
    /// Initializes a new instance of the <see cref="WhenClauseValidator"/> class.
    /// </summary>
    public WhenClauseValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => RoutinesMessages.WhenClause_TooLong);
}

/// <summary>
/// Validates that the <i>then</i> half of a plan stays a single doable thing.
/// </summary>
/// <remarks>
/// Length only, for the same reason as <see cref="WhenClauseValidator"/>.
/// </remarks>
public class ThenActionValidator : ConceptValidator<ThenAction>
{
    /// <summary>
    /// The longest an action may be.
    /// </summary>
    /// <remarks>
    /// A cap is the cheapest guard against a step that is secretly three steps. It cannot catch
    /// "rydd rommet og pusse tenner" at forty characters, but it stops the paragraph.
    /// </remarks>
    public const int MaximumLength = 80;

    /// <summary>
    /// Initializes a new instance of the <see cref="ThenActionValidator"/> class.
    /// </summary>
    public ThenActionValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => RoutinesMessages.ThenAction_TooLong);
}
