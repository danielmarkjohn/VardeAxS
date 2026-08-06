#if DEBUG
using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;

namespace Varde.Calendar.Events.Schedule.when_scheduling_an_event.given;

public abstract class a_parent_scheduling_an_event : Specification
{
    protected static readonly DateOnly Today = new(2026, 3, 2);
    protected static readonly DateOnly Tuesday = new(2026, 3, 3);

    protected readonly MemberId Mum = MemberId.New();
    protected readonly MemberId Emily = MemberId.New();
    protected CommandScenario<ScheduleEvent> Scenario;
    protected CommandResult Result;

    // AsMember rather than AsRole: the ownership rule reads IMemberSession, so a spec that registered
    // only a role would fail on resolution rather than on the rule it is about.
    void Establish() => Scenario = new CommandScenario<ScheduleEvent>()
        .AsMember(Mum, MemberRole.Parent)
        .WithToday(Today);
}
#endif
