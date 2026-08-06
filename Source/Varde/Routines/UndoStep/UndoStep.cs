using Varde.Identity;
using Varde.Routines.CompleteStep;
using Varde.Routines.Progress;

namespace Varde.Routines.UndoStep;

/// <summary>
/// Takes a step's tick back.
/// </summary>
/// <param name="MemberId">The member whose step it is.</param>
/// <param name="RoutineId">The routine the step is on.</param>
/// <param name="StepId">The step to un-tick.</param>
/// <remarks>
/// <b>The counterweight to <c>CompleteStep</c>, and a first-class command rather than an
/// afterthought.</b> The person tapping is seven, the tablet is in a hallway, and the most common
/// thing that happens to a list of small taps is a wrong one. An app that cannot take a tap back
/// teaches that taps are dangerous, and a child who is careful about tapping stops using the plan.
/// <para>
/// Nothing in this app is punitive or one-way. Un-ticking costs nothing, needs no permission beyond
/// ticking did, and leaves nothing behind — there is no "was undone" mark on the day, because a mark
/// like that is a small accusation and this module does not make those.
/// </para>
/// <para>
/// <b>It does not take back what the tick earned.</b> A step wired to a chore appends a chore
/// completion, and that completion stands: experience and money already credited are never clawed
/// back in this app, and undoing a tick is a correction to a plan's record, not a punishment. The
/// asymmetry is deliberate and should stay.
/// </para>
/// <para>
/// Its own slice rather than a second command in <c>CompleteStep</c>: routes are generated from the
/// slice namespace with the command name left out, so two commands sharing a namespace would be two
/// commands claiming one route.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record UndoStep(MemberId MemberId, RoutineId RoutineId, StepId StepId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this un-tick is appended to.
    /// </summary>
    /// <returns>The member's event source id.</returns>
    /// <remarks>
    /// The same stream the tick went on, for the same reason: it is the member's day being corrected.
    /// </remarks>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>
    /// Finds today's tick for this step.
    /// </summary>
    /// <param name="routineLog">The member's routine record, injected by event source id.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The tick to take back, or a rejection when there is nothing ticked today.</returns>
    /// <remarks>
    /// Resolved to a concrete tick id rather than left as "the one for that step". A projection drops
    /// a child by an event that names that child, and the same step ticked on Monday and again on
    /// Tuesday is two entries — an un-tick that named only the step would be ambiguous about which
    /// day it meant, and the wrong answer is a day in the past quietly losing a tick.
    /// </remarks>
    public Result<StepCompletionId, ValidationResult> Provide(MemberRoutineLog routineLog, IHouseholdClock clock)
    {
        return routineLog.CompletionFor(StepId, clock.Today()) switch
        {
            { } completionId => completionId,
            _ => ValidationResult.Error(RoutinesMessages.UndoStep_NotDoneToday),
        };
    }

    /// <summary>
    /// Records the un-tick on the member's stream.
    /// </summary>
    /// <param name="completionId">The tick being taken back.</param>
    /// <returns>The un-tick event.</returns>
    public RoutineStepUndone Handle(StepCompletionId completionId) => new(completionId, RoutineId, StepId);
}

/// <summary>
/// Validates that this member may take this tick back.
/// </summary>
public class UndoStepValidator : CommandValidator<UndoStep>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="UndoStepValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// The only rule is whose day it is. Whether there was anything to undo is answered by
    /// <see cref="UndoStep.Provide"/>, which has to look it up anyway to name the tick.
    /// </remarks>
    public UndoStepValidator(IMemberSession session) =>
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => RoutinesMessages.Routine_MustBeOwnRoutine);
}

/// <summary>
/// Emitted when a tick is taken back.
/// </summary>
/// <remarks>
/// A separate event rather than a tick carrying a boolean. The log should read as what happened —
/// somebody ticked this, then somebody took it back — and a single event with a flag makes the two
/// indistinguishable at a glance in exactly the place a person is looking to understand a surprise.
/// <para>
/// The step goes back to simply not being done. It does not become "undone", and the read models
/// carry no trace that it ever was ticked, because a trace is a record of a mistake and this app does
/// not keep those about children.
/// </para>
/// </remarks>
/// <param name="StepCompletionId">The tick being taken back.</param>
/// <param name="RoutineId">The routine the step belongs to.</param>
/// <param name="StepId">The step that was un-ticked.</param>
[EventType]
public record RoutineStepUndone(StepCompletionId StepCompletionId, RoutineId RoutineId, StepId StepId);
