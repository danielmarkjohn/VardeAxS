#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.Rejoin;
using Varde.Household.Members.StepBack;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_member_rejoins;

// pi-lens-ignore: lsp:CS0246
public class and_the_household_can_be_told : Specification
{
    readonly MemberId _emily = MemberId.New();

    // pi-lens-ignore: lsp:CS0246
    ReadModelScenario<MemberNotificationLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new MemberSteppedBack(),
                new MemberRejoinedHousehold());

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_record_the_return_as_a_notice() => Assert.Single(
        _scenario.Instance!.All(),
        notice => notice.Kind == NotificationKind.MemberRejoined);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_address_it_to_everybody_else_in_the_household() => Assert.Equal(
        NotificationAudience.Household,
        Notified.Audience(NotificationKind.MemberRejoined));
}
#endif
