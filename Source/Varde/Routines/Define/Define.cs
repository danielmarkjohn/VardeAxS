using Varde.Chores;

namespace Varde.Routines.Define;

/// <summary>
/// Defines a routine — a named plan that hangs off one event in the day.
/// </summary>
/// <param name="Title">What the routine is called.</param>
/// <param name="Anchor">The event in the day that starts it.</param>
/// <param name="BelongsTo">The member whose routine it is.</param>
/// <param name="Days">The days it runs on.</param>
/// <remarks>
/// Parents define, the same as chores, because the routine is a household agreement and the role
/// split in this app has always been about authority rather than age. That is a statement about the
/// permission model and nothing else: the routine is meant to be written <i>with</i> the child, at
/// the table, in her words — the evidence for if-then plans is explicit that the child has to be
/// motivated toward the goal, and a plan handed down does not clear that bar. The app cannot enforce
/// that conversation; it can refuse to pretend the plan works without it, which is what
/// <c>Rehearsal</c> is for.
/// <para>
/// The weekday mask is <see cref="Weekdays"/> from Chores rather than a routine-specific copy. It is
/// the same question — which days does this run — and the same bit test against today answers it, so
/// a second mask would be two things to keep in step for no gain.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Define(
    RoutineTitle Title,
    Anchor Anchor,
    MemberId BelongsTo,
    Weekdays Days)
{
    /// <summary>
    /// Opens the routine's own stream.
    /// </summary>
    /// <returns>The new routine id and the definition event.</returns>
    /// <remarks>
    /// <see cref="Days"/> is a <see cref="Weekdays"/> mask on the way in and a
    /// <see cref="RoutineDays"/> on the event, converted by the concept's implicit operator right
    /// here. The conversion belongs at this boundary and nowhere else: a parent ticking weekday boxes
    /// should never have to know that a flags enum cannot survive the event log, and every rule that
    /// reasons about days keeps doing so in <see cref="Weekdays"/>.
    /// </remarks>
    public (RoutineId, RoutineDefined) Handle() =>
        (RoutineId.New(), new RoutineDefined(Title, Anchor, BelongsTo, Days));
}

/// <summary>
/// Validates a routine definition.
/// </summary>
public class DefineValidator : CommandValidator<Define>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DefineValidator"/> class.
    /// </summary>
    public DefineValidator()
    {
        RuleFor(command => command.Anchor)
            .NotEqual(Anchor.None)
            .WithMessage(_ => RoutinesMessages.Define_AnchorMustBeChosen);

        RuleFor(command => command.Days)
            .NotEqual(Weekdays.None)
            .WithMessage(_ => RoutinesMessages.Define_DaysMustHaveADay);

        // Selects the whole command and null-checks inside Must, rather than the more readable
        // RuleFor(c => c.BelongsTo.Value). A payload that omits the field leaves the concept null, and
        // the selector would dereference it — directly, or through the concept's implicit conversion
        // to Guid — throwing out of the validator instead of producing the validation error the
        // caller should have received.
        RuleFor(command => command)
            .Must(command => command.BelongsTo is not null && command.BelongsTo != MemberId.NotSet)
            .WithMessage(_ => RoutinesMessages.Define_MustBelongToSomeone);
    }
}

/// <summary>
/// Emitted when a routine becomes part of a member's day.
/// </summary>
/// <remarks>
/// Carries no steps. A routine is defined first and grown a step at a time, because the steps are
/// where the thinking is: each one has to be phrased as an if-then plan, and a definition command
/// that swallowed a list of them would invite a parent to paste in a checklist — which is precisely
/// the shape the evidence says does not work.
/// </remarks>
/// <param name="Title">What the routine is called.</param>
/// <param name="Anchor">The event in the day that starts it.</param>
/// <param name="BelongsTo">The member whose routine it is.</param>
/// <param name="Days">
/// The days it runs on, as a weekday bit mask. Carried as a <c>RoutineDays</c> rather than the
/// <c>Weekdays</c> enum — see that type for why a flags enum cannot travel on an event.
/// </param>
[EventType]
public record RoutineDefined(
    RoutineTitle Title,
    Anchor Anchor,
    MemberId BelongsTo,
    RoutineDays Days);
