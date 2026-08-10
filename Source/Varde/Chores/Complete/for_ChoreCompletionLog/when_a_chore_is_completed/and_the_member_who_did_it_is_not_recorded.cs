#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Complete.for_ChoreCompletionLog.when_a_chore_is_completed;

// The load-bearing half of the shared-work rule, and the half no command spec can reach.
//
// A completion is appended to the member's stream. This log is keyed on the chore. Nothing but the
// parentKey on the children clause carries the fact from one to the other, and if that routing ever
// stops working the collection goes quietly empty — no exception, no failing build — and the rule
// that reads it starts accepting every second completion of a shared chore again. So this spec
// deliberately drives the completion in on a stream that is not the chore's, and asserts it arrives
// anyway.
public class and_the_member_who_did_it_is_not_recorded : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CompletionId _completion = CompletionId.New();
    ReadModelScenario<ChoreCompletionLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because()
    {
        await _scenario.Given.ForEventSource(_washTheCar).Events(
            new ChoreDefined(
                "Vaske bilen",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: true));

        await _scenario.Given.ForEventSource(_emily).Events(
            new ChoreCompleted(
                _completion,
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                _today,
                new ExperiencePoints(35),
                new RewardAmount(15),
                Level.Start));
    }

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_washTheCar, _scenario.Instance!.Id);

    [Fact] void should_hold_the_completion_that_happened_on_somebody_elses_stream() =>
        Assert.Equal(_completion, Assert.Single(_scenario.Instance!.Completions).CompletionId);

    [Fact] void should_hold_the_day_it_was_done() =>
        Assert.Equal(_today, Assert.Single(_scenario.Instance!.Completions).CompletedOn);

    [Fact] void should_answer_that_the_household_has_done_it_today() =>
        Assert.True(_scenario.Instance!.WasCompletedOn(_today));

    [Fact] void should_answer_that_the_household_has_not_done_it_tomorrow() =>
        Assert.False(_scenario.Instance!.WasCompletedOn(_today.AddDays(1)));
}
#endif
