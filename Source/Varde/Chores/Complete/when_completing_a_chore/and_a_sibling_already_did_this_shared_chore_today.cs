#if DEBUG
using Varde.Chores.Define;
using Varde.Household.Members.Add;
using Varde.Progression;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

// Saturday. «Vaske bilen» is open to anyone at 15 kr because a parent did not want to decide in
// advance which child would feel like it. One child does it at eleven. Oliver, who did not see her,
// taps the card at two.
//
// There is one car. Paying twice for it is the household deciding the app is unreliable, and not
// paying is a parent telling a child the number she was shown was wrong — and no event can withdraw
// that promise, because nothing in this model ever decreases. Refusing the second completion is the
// only correctness mechanism available, which is why this is prevention rather than reconciliation.
//
// This spec and and_a_sibling_already_did_this_ordinary_chore_today are deliberately identical apart
// from IsSharedWork and the outcome. That is what makes either of them worth anything: the pair
// pins the flag itself rather than the machinery around it, and a fix that leaked into the default
// would turn the other one red.
//
// ⚠️ The earlier completion is seeded onto the CHORE's stream, and in production it lands on the
// member's. Do not "correct" that — the spec goes green-to-red and the rule is not what broke.
// CommandScenario materializes a read model from the events given for that same event source only,
// so a completion seeded on a member's stream never reaches the chore-keyed log here, and the rule
// would read an empty history and accept. Nothing is lost by seeding it this way: CompletionDay
// records only the completion id and the date, so the instance this produces is identical to the one
// production builds. The cross-stream routing that production depends on is proven next door, in
// for_ChoreCompletionLog/when_a_chore_is_completed/and_the_member_who_did_it_is_not_recorded.
public class and_a_sibling_already_did_this_shared_chore_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _oliver = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_oliver, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_oliver).Events(
            new MemberJoinedHousehold("Oliver", "bear", MemberRole.Child, "hashed:1234"));

        _scenario.Given.ForEventSource(_washTheCar).Events(
            new ChoreDefined(
                "Vaske bilen",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: true),
            new ChoreCompleted(
                CompletionId.New(),
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                _today,
                new ExperiencePoints(35),
                new RewardAmount(15),
                Level.Start));
    }

    async Task Because() => _result = await _scenario.Validate(new CompleteChore(_oliver, _washTheCar));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    // Named rather than ShouldHaveValidationErrors(), which also passes when a different rule fires
    // and when the validator throws. That is not hypothetical here: the first implementation of this
    // rule called IReadModels.GetInstances, which throws GrainNotAvailableInTestScenario in the
    // harness, and Arc catches a throwing validator and refuses the command with a generic message.
    // ShouldHaveValidationErrors() was green against a rule that never ran.
    [Fact] void should_refuse_to_pay_a_second_time_for_one_car() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Complete_AlreadyDoneByAnother);
}
#endif
