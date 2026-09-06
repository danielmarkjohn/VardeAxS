#if DEBUG
using Varde.Household.Members.Listing;
using Varde.Notifications.given;
using Varde.Planning;
using Varde.Rewards;

namespace Varde.Notifications.Inbox.for_MemberInbox.when_composing_an_inbox;

// pi-lens-ignore: lsp:CS0246
public class and_a_task_is_handed_to_the_reader : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    readonly HouseholdTaskId _task = HouseholdTaskId.New();
    HouseholdReadModels _household = null!;
    MemberInbox _mumInbox = null!;
    MemberInbox _dadInbox = null!;

    void Establish() =>
        _household = new HouseholdReadModels()
            .WithMembers(
                new Member(_mum, "Mamma", "owl", MemberRole.Parent),
                new Member(_dad, "Pappa", "bear", MemberRole.Parent))
            .WithTaskAssignments(
                new TaskAssignmentLog(
                    _task,
                    "Ring rørleggeren",
                    [
                        new AssignedTaskNotice(
                            new NotificationId(42),
                            _mum,
                            "Ring rørleggeren",
                            new DateOnly(2026, 3, 14))
                    ]));

    async Task Because()
    {
        _mumInbox = await MemberInbox.ForMember(_mum, _household.Reading);
        _dadInbox = await MemberInbox.ForMember(_dad, _household.Reading);
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_the_new_owner() => Assert.Single(_mumInbox.Unread);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_nobody_else() => Assert.Empty(_dadInbox.Unread);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_name_the_task() => Assert.Equal(
        "Ring rørleggeren",
        _mumInbox.Unread.Single().Title.Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_subject_only_kind() => Assert.Equal(
        NotificationAudience.Subject,
        Notified.Audience(NotificationKind.TaskAssigned));
}
#endif
