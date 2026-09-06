using Varde.Household.Members.Add;
using Varde.Identity;
using Varde.Routines.Progress;

namespace Varde.Routines.SetAside;

/// <summary>Closes one routine for the rest of the household day at no cost.</summary>
/// <param name="MemberId">The member whose routine is closing.</param>
/// <param name="RoutineId">The routine to leave until tomorrow.</param>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record SetAside(MemberId MemberId, RoutineId RoutineId) : ICanProvideEventSourceId
{
    /// <inheritdoc/>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>Gets the household day being closed.</summary>
    /// <param name="clock">Supplies the household date.</param>
    /// <returns>Today's date.</returns>
    public DateOnly Provide(IHouseholdClock clock) => clock.Today();

    /// <summary>Records that this routine is finished for now.</summary>
    /// <param name="today">The household day.</param>
    /// <returns>The set-aside fact.</returns>
    public RoutineSetAsideForToday Handle(DateOnly today) => new(RoutineId, today);
}

/// <summary>Validates the free exit from a routine already underway.</summary>
public class SetAsideValidator : CommandValidator<SetAside>
{
    /// <summary>Initializes a new instance of the <see cref="SetAsideValidator"/> class.</summary>
    /// <param name="routineLog">The member's completed steps, absent before the first tick.</param>
    /// <param name="setAside">The member's current set-aside state, absent before the first use.</param>
    /// <param name="session">Who is making the choice.</param>
    /// <param name="clock">Supplies the household day.</param>
    public SetAsideValidator(
        MemberRoutineLog? routineLog,
        MemberRoutinesSetAside? setAside,
        IMemberSession session,
        IHouseholdClock clock)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RoutinesMessages.Routine_MustBeOwnRoutine);

        RuleFor(command => command)
            .Must(command => routineLog?.DoneOn(command.RoutineId, clock.Today()).Count > 0)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RoutinesMessages.SetAside_MustHaveStarted);

        RuleFor(command => command)
            .Must(command => setAside?.IsSetAsideOn(command.RoutineId, clock.Today()) != true)

            // pi-lens-ignore: lsp:CS0103
            .WithMessage(_ => RoutinesMessages.SetAside_AlreadySetAside);
    }
}

/// <summary>Emitted when a member says a routine is finished for now.</summary>
/// <param name="RoutineId">The routine.</param>
/// <param name="SetAsideOn">The household day it is closed for.</param>
[EventType]
public record RoutineSetAsideForToday(RoutineId RoutineId, DateOnly SetAsideOn);

/// <summary>Emitted when a later tick brings a set-aside routine back.</summary>
/// <param name="RoutineId">The routine.</param>
/// <param name="ResumedOn">The household day it came back.</param>
[EventType]
public record RoutineResumedForToday(RoutineId RoutineId, DateOnly ResumedOn);

/// <summary>One routine's latest set-aside state, never a history or count.</summary>
/// <param name="RoutineId">The routine.</param>
/// <param name="ChangedOn">The latest household day on which the state changed.</param>
/// <param name="IsSetAside">Whether the routine is currently set aside for that day.</param>
public record RoutineSetAsideState(
    RoutineId RoutineId,
    [property: SetFrom<RoutineSetAsideForToday>(nameof(RoutineSetAsideForToday.SetAsideOn))]
    [property: SetFrom<RoutineResumedForToday>(nameof(RoutineResumedForToday.ResumedOn))]
    DateOnly ChangedOn,
    [property: SetValue<RoutineSetAsideForToday>(true)]
    [property: SetValue<RoutineResumedForToday>(false)]
    bool IsSetAside);

/// <summary>Private per-member state answering only whether one routine is set aside today.</summary>
/// <param name="Id">The member.</param>
/// <param name="Routines">One latest-state child per routine.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberRoutinesSetAside(
    MemberId Id,
    [property: ChildrenFrom<RoutineSetAsideForToday>(
        key: nameof(RoutineSetAsideForToday.RoutineId),
        identifiedBy: nameof(RoutineSetAsideState.RoutineId))]
    [property: ChildrenFrom<RoutineResumedForToday>(
        key: nameof(RoutineResumedForToday.RoutineId),
        identifiedBy: nameof(RoutineSetAsideState.RoutineId))]
    IEnumerable<RoutineSetAsideState> Routines)
{
    /// <summary>Checks one routine on one household day.</summary>
    /// <param name="routineId">The routine.</param>
    /// <param name="on">The household day.</param>
    /// <returns>True only while the latest state says set aside on that day.</returns>
    public bool IsSetAsideOn(RoutineId routineId, DateOnly on) =>
        (Routines ?? []).Any(routine =>
            routine.RoutineId == routineId &&
            routine.ChangedOn == on &&
            routine.IsSetAside);
}
