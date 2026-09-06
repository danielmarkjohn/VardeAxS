#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.SetRole;

namespace Varde.Notifications.Inbox.for_MemberNotificationLog.when_a_members_role_changes;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_can_be_told_what_changed : Specification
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
                new MemberRoleChanged(MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_record_the_role_change_as_a_notice() => Assert.Equal(
        NotificationKind.MemberRoleChanged,
        RoleChange().Kind);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_name_the_new_role_without_putting_a_language_in_the_read_model() => Assert.Equal(
        nameof(MemberRole.Parent),
        RoleChange().Title.Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_address_it_to_the_member_whose_authority_changed() => Assert.Equal(
        NotificationAudience.Subject,
        Notified.Audience(NotificationKind.MemberRoleChanged));

    Notice RoleChange() =>
        _scenario.Instance!.All().Single(notice =>
            notice.Kind == NotificationKind.MemberRoleChanged);
}
#endif
