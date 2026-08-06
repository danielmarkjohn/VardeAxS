#if DEBUG
namespace Varde.Chores.Decline.for_MemberSetAside.when_asking_whether_a_chore_is_set_aside;

// «Ikke i dag» means today and only today. There is no carry-over and nothing to cancel: a decline a
// member had to remember to undo would be a demand they created for themselves yesterday.
public class and_it_was_set_aside_on_an_earlier_day : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _theDishwasher = ChoreId.New();
    readonly DateOnly _yesterday = new(2026, 3, 13);
    readonly DateOnly _today = new(2026, 3, 14);
    MemberSetAside _setAside;
    bool _setAsideYesterday;
    bool _setAsideToday;

    void Establish() => _setAside = new MemberSetAside(
        _emily,
        [new SetAsideEntry(_theDishwasher, _yesterday)]);

    void Because()
    {
        _setAsideYesterday = _setAside.IsSetAsideOn(_theDishwasher, _yesterday);
        _setAsideToday = _setAside.IsSetAsideOn(_theDishwasher, _today);
    }

    [Fact] void should_still_answer_for_the_day_it_was_set_aside_for() => Assert.True(_setAsideYesterday);

    [Fact] void should_put_the_chore_back_on_todays_board() => Assert.False(_setAsideToday);
}
#endif
