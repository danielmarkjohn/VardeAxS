#if DEBUG
using Varde.Chores.Catalog;
using Varde.Household.Members.Add;
using Varde.Progression;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

// The sibling spec pins the "already done today" rule against a hand-built completion history. This
// one refuses to hand one over: the history is projected from the events that actually happened, so
// the rule is only reachable if the projection genuinely populates it.
//
// That distinction is the whole spec. The history used to hang off MemberStanding beside a
// root-level [AddFrom] fed by the same ChoreCompleted event, and that combination projects no
// children at all — so this rule could never fire, and one chore could be completed and paid out
// again and again in a single day. Nothing threw and the totals looked right, which is why it
// survived; a spec that seeds the read model by hand cannot see it, because it never asks the
// projection to produce the history in the first place. See MemberCompletionLog for how far that
// failure reaches and why the two must stay apart.
public class and_the_same_chore_is_completed_twice_in_one_day : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            new ChoreCompleted(
                CompletionId.New(),
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                _today,
                new ExperiencePoints(35),
                new RewardAmount(15),
                Level.Start));

        _scenario.Given.ForEventSource(_washTheCar).ReadModel(
            new ChoreDefinition(
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: false));
    }

    async Task Because() => _result = await _scenario.Validate(new CompleteChore(_emily, _washTheCar));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_refuse_to_pay_for_the_same_chore_twice() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Complete_AlreadyDoneToday);
}
#endif
