#if DEBUG
using Varde.Chores.Catalog;
using Varde.Progression;

using AmendChore = Varde.Chores.Amend.Amend;

namespace Varde.Chores.Amend.when_amending_a_chore;

// Its own backdrop rather than the shared one, because the chore being a Plikt is the whole of what
// this spec is about.
//
// The interesting part is where the refusal comes from. The command carries no kind — kind is not
// amendable — so the rule cannot read one off the payload the way DefineValidator does. It reads the
// stored definition instead, which is what makes "a Plikt may not carry money" survive a command
// that has no idea what kind of chore it is amending.
public class and_a_plikt_is_given_a_price_it_never_had : Specification
{
    readonly ChoreId _theBed = ChoreId.New();
    readonly CommandScenario<AmendChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_theBed).ReadModel(
            new ChoreDefinition(
                _theBed,
                "Re sengen",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: false));
    }

    async Task Because() => _result = await _scenario.Validate(
        new AmendChore(
            _theBed,
            "Re sengen",
            Level.Start,
            new RewardAmount(25),
            new ExperiencePoints(10),
            Weekdays.EveryDay,
            MemberId.NotSet,
            IsSharedWork: false));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();

    [Fact] void should_say_a_plikt_cannot_pay() =>
        _result.ShouldHaveValidationErrorFor(ChoresMessages.Amend_PliktCannotPay);
}
#endif
