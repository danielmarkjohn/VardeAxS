using Varde.Chores;
using Varde.Chores.Catalog;
using Varde.Chores.Complete;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;
using Varde.Routines.SetAside;

namespace Varde.Routines.CompleteStep;

/// <summary>
/// Identifies a single act of ticking a routine step.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key — ticks live on the member's stream. This exists because the same member ticks
/// the same step on many different days, so neither the step nor the date alone identifies the entry
/// in her record. It is also what <c>UndoStep</c> names when it takes a tick back: a removal has to
/// point at one entry, not at "the one for that step, probably today".
/// </remarks>
public record StepCompletionId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="StepCompletionId"/>.</summary>
    public static readonly StepCompletionId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="StepCompletionId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator StepCompletionId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="StepCompletionId"/>.</summary>
    /// <returns>A new <see cref="StepCompletionId"/>.</returns>
    public static StepCompletionId New() => new(Guid.NewGuid());
}

/// <summary>
/// The chore a step also completes, priced as it stands right now.
/// </summary>
/// <param name="Chore">The chore definition.</param>
/// <param name="Level">The level the member stands at.</param>
public record LinkedChore(ChoreDefinition Chore, Level Level);

/// <summary>
/// Everything the handler needs to record a tick, gathered before it runs.
/// </summary>
/// <param name="Step">The step being ticked, as the plan currently reads.</param>
/// <param name="Today">Today's date in the household's time zone.</param>
/// <param name="Chore">The chore the step also completes, or null when it stands alone.</param>
/// <param name="ResumesRoutine">Whether this tick reopens a routine set aside today.</param>
public record StepCompletionContext(
    RoutineStep Step,
    DateOnly Today,
    LinkedChore? Chore,
    bool ResumesRoutine);

/// <summary>
/// Ticks one step of a routine done.
/// </summary>
/// <param name="MemberId">The member who did it.</param>
/// <param name="RoutineId">The routine the step is on.</param>
/// <param name="StepId">The step they did.</param>
/// <remarks>
/// The member is named in the payload rather than taken from the session, because a parent
/// legitimately ticks on behalf of a young child who is not holding the tablet. The validator is what
/// makes that safe: it checks the signed-in member is either this member or a parent.
/// <para>
/// <b>Reversible by design — see <c>UndoStep</c>.</b> A tick is a note that something happened, not a
/// score to be defended, and the tap is being made by a seven-year-old on a tablet in a hallway.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record CompleteStep(MemberId MemberId, RoutineId RoutineId, StepId StepId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this tick is appended to.
    /// </summary>
    /// <returns>The member's event source id.</returns>
    /// <remarks>
    /// The command carries two candidate ids, so the choice has to be stated rather than inferred.
    /// It is the member's: doing a step is a fact about a person's day, exactly as a chore completion
    /// is. Keying it on the routine instead would put every member's mornings in one stream and leave
    /// "what did Emily do today" as a scan across every plan the household has ever written.
    /// </remarks>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>
    /// Gathers the step, today's date, and the chore the step stands in for.
    /// </summary>
    /// <param name="readModels">Reads the routine, the chore, the member's standing and her history.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The completion context, or a rejection when the plan no longer holds that step.</returns>
    /// <remarks>
    /// The chore is looked up here rather than in the handler so the "already done today" question is
    /// answered once, before anything is appended. A step wired to a chore the member has already
    /// completed today still ticks — the child did the thing, and the app says so — it simply does not
    /// pay for it twice.
    /// </remarks>
    public async Task<Result<StepCompletionContext, ValidationResult>> Provide(
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var routine = await readModels.GetInstanceById<Routine>(RoutineId.Value.ToString());
        if (routine is null)
        {
            return ValidationResult.Error(RoutinesMessages.Routine_MustExist);
        }

        var step = routine.Step(StepId);
        if (step is null)
        {
            return ValidationResult.Error(RoutinesMessages.Step_MustBeOnTheRoutine);
        }

        var today = clock.Today();
        var setAside = await readModels.GetInstanceById<MemberRoutinesSetAside>(MemberId.Value.ToString());
        return new StepCompletionContext(
            step,
            today,
            await LinkedChoreFor(step, readModels, clock),
            setAside?.IsSetAsideOn(RoutineId, today) == true);
    }

    /// <summary>
    /// Records the tick, and the chore completion it stands in for.
    /// </summary>
    /// <param name="context">The step, today's date and the linked chore.</param>
    /// <returns>The tick, followed by a chore completion when the step is wired to one.</returns>
    /// <remarks>
    /// Both events land on the member's stream, which is what makes this one append rather than a
    /// command calling a command: <see cref="ChoreCompleted"/> is already a fact about a person's day
    /// and is already keyed on the member. The chore board therefore learns about it through exactly
    /// the projection it already reads, and <c>Chores/</c> needs to know nothing about routines.
    /// <para>
    /// The amounts are copied onto the chore event rather than looked up later, for the reason
    /// <c>Chores/Complete</c> gives: re-pricing a chore next month must not rewrite what a child was
    /// told she had earned this morning.
    /// </para>
    /// </remarks>
    public IEnumerable<object> Handle(StepCompletionContext context)
    {
        List<object> events =
        [
            new RoutineStepCompleted(
                StepCompletionId.New(),
                RoutineId,
                StepId,
                context.Step.Then,
                context.Today)
        ];

        if (context.ResumesRoutine)
        {
            events.Add(new RoutineResumedForToday(RoutineId, context.Today));
        }

        if (context.Chore is not null)
        {
            events.Add(new ChoreCompleted(
                CompletionId.New(),
                context.Chore.Chore.Id,
                context.Chore.Chore.Title,
                context.Chore.Chore.Kind,
                context.Today,
                context.Chore.Chore.Experience,
                UnlockLadder.RewardFor(context.Chore.Chore.Kind, context.Chore.Chore.Reward),
                context.Chore.Level));
        }

        return events;
    }

    async Task<LinkedChore?> LinkedChoreFor(RoutineStep step, IReadModels readModels, IHouseholdClock clock)
    {
        if (step.CompletesChore is null || step.CompletesChore == ChoreId.NotSet)
        {
            return null;
        }

        var chore = await readModels.GetInstanceById<ChoreDefinition>(step.CompletesChore.Value.ToString());
        if (chore is not { IsRetired: false })
        {
            // A step outliving the chore it was wired to is an ordinary thing — a parent retires the
            // chore and forgets the routine still points at it. The step ticks anyway. Refusing here
            // would break a child's morning over a piece of household bookkeeping she cannot see.
            return null;
        }

        var completionLog = await readModels.GetInstanceById<MemberCompletionLog>(MemberId.Value.ToString());
        if (completionLog?.HasCompleted(chore.Id, clock.Today()) == true)
        {
            return null;
        }

        // A member with no standing yet stands at the start of the ladder. Falling back rather than
        // refusing keeps a projection that has not caught up from blocking a tap.
        var standing = await readModels.GetInstanceById<MemberStanding>(MemberId.Value.ToString());
        return new LinkedChore(
            chore,
            standing is null ? Level.Start : Levelling.LevelFor(standing.TotalExperience));
    }
}

/// <summary>
/// Validates that this member may tick this step right now.
/// </summary>
public class CompleteStepValidator : CommandValidator<CompleteStep>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="CompleteStepValidator"/> class.
    /// </summary>
    /// <param name="routineLog">The member's routine record, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <remarks>
    /// The double-tap rule is here rather than treated as a no-op so the log stays honest: a step
    /// ticked twice would put two entries in the day and make "two of five done" read as four. It is
    /// not a rebuke — the copy says the step is already done, never that she did something wrong.
    /// </remarks>
    public CompleteStepValidator(MemberRoutineLog routineLog, IMemberSession session, IHouseholdClock clock)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => RoutinesMessages.Routine_MustBeOwnRoutine);

        RuleFor(command => command)
            .Must(command => !routineLog.IsDone(command.StepId, clock.Today()))
            .WithMessage(_ => RoutinesMessages.CompleteStep_AlreadyDoneToday);
    }
}

/// <summary>
/// Emitted when a member ticks one step of a routine done.
/// </summary>
/// <remarks>
/// Appended to the member's stream, not the routine's: this is a fact about a person's day.
/// <para>
/// The action is copied onto the event on purpose. A parent who rewrites "så setter jeg tallerkenen i
/// oppvaskmaskinen" months later must not retroactively change what a child's record says she did.
/// </para>
/// <para>
/// <b>There is no matching "not done" event, and there must never be one.</b> This module records
/// what happened and nothing about what did not: a step left un-ticked produces no event, no flag and
/// no row, so there is nothing for a future screen to count, compare or hold against anybody. That
/// silence is the design, not an omission — see <c>Today</c>.
/// </para>
/// </remarks>
/// <param name="StepCompletionId">Identifies this tick within the member's record.</param>
/// <param name="RoutineId">The routine the step belongs to.</param>
/// <param name="StepId">The step that was ticked.</param>
/// <param name="Then">What the step asked for, as it read at the time.</param>
/// <param name="DoneOn">The household-local date it was ticked on.</param>
[EventType]
public record RoutineStepCompleted(
    StepCompletionId StepCompletionId,
    RoutineId RoutineId,
    StepId StepId,
    ThenAction Then,
    DateOnly DoneOn);
