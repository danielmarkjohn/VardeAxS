#if DEBUG
using Varde.Chores;
using Varde.Chores.Catalog;
using Varde.Chores.Complete;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;

using TickStep = Varde.Routines.CompleteStep.CompleteStep;

namespace Varde.Routines.CompleteStep.when_completing_a_step;

// She did the thing, so the step ticks — the app says what happened. It simply does not pay for the
// chore a second time. Refusing the tick instead would punish a child for the household having two
// screens that both mention the bed.
public class and_the_chore_it_stands_in_for_was_already_done_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _makeTheBed = StepId.New();
    readonly ChoreId _reSengen = ChoreId.New();
    readonly CommandScenario<TickStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberRoutineLog(_emily, []));

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberCompletionLog(
                _emily,
                [
                    new CompletionEntry(
                        CompletionId.New(),
                        _reSengen,
                        "Re sengen",
                        _today,
                        new ExperiencePoints(10),
                        RewardAmount.Nothing,
                        Level.Start)
                ]));

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberStanding(
                _emily,
                "Emily",
                new ExperiencePoints(120),
                RewardAmount.Nothing,
                RewardAmount.Nothing,
                RewardAmount.Nothing));

        _scenario.Given.ForEventSource(_reSengen).ReadModel(
            new ChoreDefinition(
                _reSengen,
                "Re sengen",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.EveryDay,
                _emily,
                IsSharedWork: false));

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                _emily,
                Weekdays.SchoolDays,
                [new RoutineStep(_makeTheBed, "Når jeg har spist,", "så rer jeg sengen.", _reSengen, 0)]));
    }

    async Task Because() => _result = await _scenario.Execute(new TickStep(_emily, _morning, _makeTheBed));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_still_tick_the_step() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepCompleted>(
            _emily,
            @event => @event.StepId == _makeTheBed);

    [Fact] async Task should_not_credit_the_chore_a_second_time() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
