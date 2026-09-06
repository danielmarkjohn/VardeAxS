#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.Claim;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_the_same_reward_is_claimed_twice;

// The case that decides the whole shape of this read model. RewardClaimed carries no id of its own,
// so a [ChildrenFrom<RewardClaimed>] collection would have nothing to tell two claims apart and
// would silently collapse them into one — a parent would be told about one filmkveld and owe two.
// A reducer folds them as a list, with no key resolution involved at all.
public class and_both_claims_are_kept : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RewardId _filmkveld = RewardId.New();
    ReadModelScenario<MemberNotificationLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 14)),
                new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(40), new DateOnly(2026, 3, 14)));

    [Fact] void should_keep_both_claims() =>
        Assert.Equal(2, Claims().Count);

    [Fact] void should_give_the_two_claims_different_ids() =>
        Assert.NotEqual(Claims()[0].Id, Claims()[1].Id);

    [Fact] void should_name_the_reward_as_it_read_at_the_time() =>
        Assert.All(Claims(), claim => Assert.Equal("Filmkveld", claim.Title.Value));

    [Fact] void should_carry_what_the_reward_cost_at_the_time() =>
        Assert.All(Claims(), claim => Assert.Equal(40, claim.Amount.Value));

    List<Notice> Claims() =>
        [.. _scenario.Instance!.All().Where(notice => notice.Kind == NotificationKind.RewardClaimed)];
}
#endif
