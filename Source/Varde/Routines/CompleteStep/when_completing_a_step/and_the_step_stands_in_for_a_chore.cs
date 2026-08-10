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

// The bridge to the chore board, and the reason it needs no changes there: both events land on the
// member's stream, so the board learns about the completion through the projection it already reads.
public class and_the_step_stands_in_for_a_chore : Specification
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
        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberCompletionLog(_emily, []));

        // 120 experience puts Emily at level 3, which is what the chore completion has to stamp on
        // itself — the same fact a tap on the chore board would have recorded.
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

    [Fact] async Task should_record_the_tick() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineStepCompleted>(
            _emily,
            @event => @event.StepId == _makeTheBed);

    [Fact] async Task should_complete_the_chore_the_step_stands_in_for() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreCompleted>(
            _emily,
            @event =>
                @event.ChoreId == _reSengen &&
                @event.Title.Value == "Re sengen" &&
                @event.Kind == ChoreKind.Plikt &&
                @event.CompletedOn == _today &&
                @event.ExperienceAwarded.Value == 10 &&
                @event.RewardAwarded == RewardAmount.Nothing &&
                @event.LevelAtCompletion.Value == 3);

    [Fact] async Task should_append_the_tick_and_the_chore_completion_and_nothing_else() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(1);
}
#endif
