using Varde.Routines.Catalog;

namespace Varde.Routines.ReorderSteps;

/// <summary>
/// Puts a routine's steps in a new order.
/// </summary>
/// <param name="RoutineId">The routine to reorder.</param>
/// <param name="Order">Every step on the routine, in the order it should run.</param>
/// <remarks>
/// The whole order is supplied at once rather than "move this one up". A drag-and-drop list already
/// knows the resulting order, and a sequence of pairwise swaps arriving from a tablet with a slow
/// connection can interleave into an order nobody asked for.
/// <para>
/// Order matters more here than on a chore board, and for a reason specific to this module: the
/// steps are revealed one at a time, so the order is not a preference about layout — it is the order
/// the child is told to do things in. Getting it wrong means the app asks for shoes before socks.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record ReorderSteps(RoutineId RoutineId, IEnumerable<StepId> Order)
{
    /// <summary>
    /// Records the new order on the routine's stream.
    /// </summary>
    /// <returns>One move per step, then the record of the reorder itself.</returns>
    /// <remarks>
    /// Fans out into one event per step rather than emitting a single event carrying the list. A
    /// projection updates a child by an event that names that child, so a list-carrying event would
    /// need the read model to grow a second, parallel way of learning about order — and two paths
    /// into one collection is how a routine ends up showing steps in an order nothing in the log
    /// explains. <see cref="RoutineStepsReordered"/> follows as the record of the act itself, which
    /// the individual moves cannot express: seven steps changing place together because a parent
    /// redesigned the morning is a different fact from seven separate second thoughts.
    /// </remarks>
    public IEnumerable<object> Handle()
    {
        var order = Order.ToList();
        List<object> events = [.. order.Select((stepId, position) => new RoutineStepMoved(stepId, position))];
        events.Add(new RoutineStepsReordered(order.Count));
        return events;
    }
}

/// <summary>
/// Validates that the new order accounts for every step and invents none.
/// </summary>
public class ReorderStepsValidator : CommandValidator<ReorderSteps>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ReorderStepsValidator"/> class.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    public ReorderStepsValidator(Routine routine)
    {
        RuleFor(command => command)
            .Must(_ => !routine.IsRetired)
            .WithMessage(_ => RoutinesMessages.Step_RoutineMustBeLive);

        // A partial order is refused rather than applied to the part it covers. Anything left out
        // would keep its old position and quietly land somewhere arbitrary among the moved steps —
        // and a child would be the one to find out, standing in the hallway.
        RuleFor(command => command)
            .Must(command => IsCompleteOrderFor(routine, command.Order))
            .WithMessage(_ => RoutinesMessages.ReorderSteps_OrderMustCoverEveryStep);
    }

    static bool IsCompleteOrderFor(Routine routine, IEnumerable<StepId>? order)
    {
        // Null-checked here rather than selected with RuleFor(c => c.Order), so an omitted field
        // becomes a validation error rather than an exception out of the validator.
        if (order is null)
        {
            return false;
        }

        var supplied = order.Where(stepId => stepId is not null).ToList();
        var existing = routine.Steps.Select(step => step.StepId).ToList();

        return supplied.Count == existing.Count &&
               supplied.Distinct().Count() == supplied.Count &&
               supplied.TrueForAll(existing.Contains);
    }
}

/// <summary>
/// Emitted when a step takes a new place in its routine.
/// </summary>
/// <param name="StepId">The step that moved.</param>
/// <param name="Position">Where it sits now, counted from zero.</param>
[EventType]
public record RoutineStepMoved(StepId StepId, int Position);

/// <summary>
/// Emitted when a routine's steps are reordered as a set.
/// </summary>
/// <remarks>
/// A record of the act, not the mechanism of it: the steps move by the
/// <see cref="RoutineStepMoved"/> events that precede this one. The read model deliberately does not
/// react to it at all, which is what keeps there being exactly one way for a step to change place.
/// </remarks>
/// <param name="StepsMoved">How many steps the reorder covered.</param>
[EventType]
public record RoutineStepsReordered(int StepsMoved);
