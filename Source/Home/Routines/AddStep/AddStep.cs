using Home.Chores;
using Home.Routines.Catalog;

namespace Home.Routines.AddStep;

/// <summary>
/// Appends a step to a routine, phrased as an if-then plan.
/// </summary>
/// <param name="RoutineId">The routine to add to.</param>
/// <param name="When">The situation that fires the step.</param>
/// <param name="Then">The one thing that gets done.</param>
/// <param name="CompletesChore">
/// The chore this step also completes, or <see cref="ChoreId.NotSet"/> when it stands alone.
/// </param>
/// <remarks>
/// The two halves are supplied separately and stored separately rather than as one sentence, because
/// every surface in the module needs to reason about them apart: the next step is rendered as a full
/// sentence, the remaining ones as their actions, and the <i>when</i> of a step is usually the
/// <i>then</i> of the one before it — which is only a suggestion the editor can make if the halves
/// are addressable.
/// <para>
/// <see cref="CompletesChore"/> is the bridge to the chore board, and it points one way on purpose.
/// A step may complete a chore; a chore knows nothing about routines. The board keeps working
/// untouched, and a household that never writes a routine loses nothing.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record AddStep(
    RoutineId RoutineId,
    WhenClause When,
    ThenAction Then,
    ChoreId CompletesChore) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this step is appended to.
    /// </summary>
    /// <returns>The routine's event source id.</returns>
    /// <remarks>
    /// The command carries two stream keys, so the choice has to be stated rather than inferred. It
    /// is the routine's: a step is part of a plan. The chore id is a <i>reference</i> to another
    /// stream, not the stream this fact belongs on — keying on it would file the morning's steps
    /// under whichever chores they happen to touch, and leave a step that completes nothing with
    /// nowhere to live at all.
    /// </remarks>
    public EventSourceId GetEventSourceId() => RoutineId;

    /// <summary>
    /// Works out where the new step lands.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    /// <returns>The position the step takes, which is the end of the routine.</returns>
    /// <remarks>
    /// Appending rather than inserting is the whole of the add command's ordering behaviour; moving a
    /// step somewhere else is <c>ReorderSteps</c>. Two commands rather than one because they are two
    /// different acts — writing a new plan, and changing the order of plans that already exist — and
    /// an insert-at-index add would make every add a reorder.
    /// </remarks>
    public int Provide(Routine routine) => routine.Steps.Count();

    /// <summary>
    /// Records the step on the routine's stream.
    /// </summary>
    /// <param name="position">The position the step takes.</param>
    /// <returns>The step event, carrying the id the step is reordered, removed and ticked by.</returns>
    public StepAddedToRoutine Handle(int position) =>
        new(StepId.New(), When, Then, CompletesChore, position);
}

/// <summary>
/// Validates that there is a live routine to add a sayable step to.
/// </summary>
public class AddStepValidator : CommandValidator<AddStep>
{
    /// <summary>
    /// The most steps one routine may hold.
    /// </summary>
    /// <remarks>
    /// A cap on what a parent may write, never a judgement on what a child did. Steps are revealed
    /// one at a time, so a long routine is not a wall on screen — but it is still a chain nobody
    /// finishes, and a plan that is never finished stops being a plan. Seven is roughly the longest
    /// morning any household actually runs end to end; past that the honest fix is a second routine
    /// on a later anchor.
    /// </remarks>
    public const int MaximumSteps = 7;

    /// <summary>
    /// Initializes a new instance of the <see cref="AddStepValidator"/> class.
    /// </summary>
    /// <param name="routine">The routine, injected by event source id.</param>
    public AddStepValidator(Routine routine)
    {
        RuleFor(command => command)
            .Must(_ => !routine.IsRetired)
            .WithMessage(_ => RoutinesMessages.Step_RoutineMustBeLive);

        RuleFor(command => command)
            .Must(_ => routine.Steps.Count() < MaximumSteps)
            .WithMessage(_ => LocalizedMessage.With(RoutinesMessages.AddStep_TooManySteps, MaximumSteps));

        // Both halves are null-checked inside Must rather than selected with
        // RuleFor(c => c.When.Value): a payload that omits either field leaves the concept null, and
        // the selector would throw out of the validator instead of producing a validation error.
        // Length lives on the concept validators; presence has to live here, because a concept
        // validator never runs on an instance that was never constructed.
        RuleFor(command => command)
            .Must(command => command.When?.IsSet == true)
            .WithMessage(_ => RoutinesMessages.WhenClause_MustBeSet);

        RuleFor(command => command)
            .Must(command => command.Then?.IsSet == true)
            .WithMessage(_ => RoutinesMessages.ThenAction_MustBeSet);
    }
}

/// <summary>
/// Emitted when a step joins a routine.
/// </summary>
/// <remarks>
/// Carries its own <see cref="Routines.StepId"/> rather than relying on the stream key, because the
/// stream key is the <i>routine</i> — every step on it shares that. The id is what later lets exactly
/// one of two similar steps be moved, removed or ticked.
/// <para>
/// The position is carried too, so the collection has an order the moment it has more than one
/// member. Ordering a routine's steps by when they happened to be typed is right exactly once, when
/// the routine is first written; <c>ReorderSteps</c> is what maintains it afterwards.
/// </para>
/// </remarks>
/// <param name="StepId">Identifies the step within the routine.</param>
/// <param name="When">The situation that fires the step.</param>
/// <param name="Then">The one thing that gets done.</param>
/// <param name="CompletesChore">The chore this step also completes, or the unset sentinel.</param>
/// <param name="Position">Where the step sits in the routine, counted from zero.</param>
[EventType]
public record StepAddedToRoutine(
    StepId StepId,
    WhenClause When,
    ThenAction Then,
    ChoreId CompletesChore,
    int Position);
