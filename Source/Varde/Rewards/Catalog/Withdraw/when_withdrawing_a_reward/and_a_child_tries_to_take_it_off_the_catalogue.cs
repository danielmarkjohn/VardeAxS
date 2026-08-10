#if DEBUG
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using WithdrawReward = Varde.Rewards.Catalog.Withdraw.Withdraw;

namespace Varde.Rewards.Catalog.Withdraw.when_withdrawing_a_reward;

// What is on the catalogue is the household's decision, not one a member can make about the treats
// their siblings are saving towards. There is no validator on this command at all, so the role gate
// is the whole of the protection and is worth a spec of its own.
public class and_a_child_tries_to_take_it_off_the_catalogue : Specification
{
    readonly RewardId _skjermtid = RewardId.New();
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<WithdrawReward> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child);

        _scenario.Given.ForEventSource(_skjermtid).Events(
            new RewardOffered("Skjermtid", RewardKind.Experience, new RewardAmount(20), Level.Start, MemberId.NotSet));
    }

    async Task Because() => _result = await _scenario.Execute(new WithdrawReward(_skjermtid));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_not_let_a_child_through() => _result.ShouldNotBeAuthorized();

    [Fact] async Task should_leave_the_treat_on_the_catalogue() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(EventSequenceNumber.Unavailable);
}
#endif
