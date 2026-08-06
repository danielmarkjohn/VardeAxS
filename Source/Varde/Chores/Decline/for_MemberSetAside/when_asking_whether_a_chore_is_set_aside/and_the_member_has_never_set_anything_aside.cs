#if DEBUG
namespace Varde.Chores.Decline.for_MemberSetAside.when_asking_whether_a_chore_is_set_aside;

// A projection sink writes only the properties an event has touched, so a member who has never
// declined anything has no such property in their document and it materializes as null rather than
// as an empty list. That is every member's very first board load, which is the one path that has to
// work.
public class and_the_member_has_never_set_anything_aside : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly DateOnly _today = new(2026, 3, 14);
    bool _isSetAside;

    void Because() => _isSetAside = new MemberSetAside(_emily, null!).IsSetAsideOn(_theDishwasher, _today);

    [Fact] void should_leave_every_chore_on_the_board() => Assert.False(_isSetAside);
}
#endif
