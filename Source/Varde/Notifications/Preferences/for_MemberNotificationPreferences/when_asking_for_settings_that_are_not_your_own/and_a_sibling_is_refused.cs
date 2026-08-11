#if DEBUG
using Varde.Notifications.given;

namespace Varde.Notifications.Preferences.for_MemberNotificationPreferences.when_asking_for_settings_that_are_not_your_own;

// The second query in this module whose remarks claimed this rule while the signature had no session
// on it. Settings carry no balance and say nothing about anybody else, which is precisely why the
// claim was easy to write and easy to believe — but what a member has chosen to be told about is
// still hers, and the write side has always said so.
public class and_a_sibling_is_refused : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly HouseholdReadModels _household = new();
    Exception? _refusal;
    MemberNotificationPreferences _herOwn = null!;

    async Task Because()
    {
        _refusal = await Record.ExceptionAsync(() => MemberNotificationPreferences.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_oskar, MemberRole.Child)));

        _herOwn = await MemberNotificationPreferences.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_emily, MemberRole.Child));
    }

    [Fact] void should_refuse_the_sibling() =>
        Assert.IsType<NotificationsBelongToAnotherMember>(_refusal);

    [Fact] void should_still_answer_the_member_herself() => Assert.NotEmpty(_herOwn.Choices);
}
#endif
