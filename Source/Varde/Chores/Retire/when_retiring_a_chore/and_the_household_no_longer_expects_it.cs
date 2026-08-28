#if DEBUG
using Varde.Chores.Define;
using Varde.Progression;

using RetireChore = Varde.Chores.Retire.Retire;

namespace Varde.Chores.Retire.when_retiring_a_chore;

public class and_the_household_no_longer_expects_it : Specification
{
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<RetireChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_washTheCar).Events(
            new ChoreDefined(
                "Vaske bilen",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.Weekend,
                MemberId.NotSet,
                IsSharedWork: true));
    }

    async Task Because() => _result = await _scenario.Execute(new RetireChore(_washTheCar));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_take_the_chore_off_the_board() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreRetired>(_washTheCar);

    // Retiring is one fact about what the household expects. It must not rewrite or erase any of the
    // work and money already recorded against the chore.
    [Fact] async Task should_append_nothing_besides_the_retirement() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
