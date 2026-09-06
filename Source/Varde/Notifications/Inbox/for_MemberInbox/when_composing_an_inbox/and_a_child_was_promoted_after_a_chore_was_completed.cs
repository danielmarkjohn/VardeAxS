#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.Listing;
using Varde.Household.Members.SetRole;
using Varde.Notifications.given;
using Varde.Progression;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

// pi-lens-ignore: lsp:CS0246
public class and_a_child_was_promoted_after_a_chore_was_completed : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oliver = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    HouseholdReadModels _household = null!;
    MemberInbox _inbox = null!;

    async Task Establish()
    {
        // pi-lens-ignore: lsp:CS0246
        var member = new ReadModelScenario<Member>();
        await member.Given
            .ForEventSource(_oliver)
            .Events(
                new MemberJoinedHousehold("Oliver", "bear", MemberRole.Child, "hashed:4321"),
                new MemberRoleChanged(MemberRole.Parent));

        _household = new HouseholdReadModels()
            .WithMembers(
                new Member(_emily, "Emily", "fox", MemberRole.Child),
                member.Instance!)
            .WithNotices(
                new MemberNotificationLog(
                    _emily,
                    "Emily",
                    "fox",
                    [
                        new Notice(
                            new NotificationId(4),
                            NotificationKind.ChoreCompleted,
                            "Vaske bilen",
                            new RewardAmount(15),
                            SettlementKind.None,
                            _saturday)
                    ]));
    }

    async Task Because() => _inbox = await MemberInbox.ForMember(_oliver, _household.Reading);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_show_the_earlier_completion_to_the_new_parent() => Assert.Single(
        _inbox.Unread,
        entry => entry.Kind == NotificationKind.ChoreCompleted);
}
#endif
