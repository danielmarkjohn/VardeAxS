#if DEBUG
namespace Varde.Planning.for_DueDate.when_working_out_whether_something_is_overdue;

public class and_it_is_the_day_itself : Specification
{
    readonly DueDate _today = new(new DateOnly(2026, 3, 16));
    bool _isOverdue;
    bool _isDueToday;

    // The boundary the whole flag turns on. A task wanted by Friday is not late on Friday — it is
    // late on Saturday — and getting this off by one turns the board red a day early, every week.
    void Because()
    {
        var today = new DateOnly(2026, 3, 16);
        _isOverdue = _today.IsOverdueOn(today);
        _isDueToday = _today.IsDueOn(today);
    }

    [Fact] void should_not_be_overdue_yet() => Assert.False(_isOverdue);

    [Fact] void should_be_due_today() => Assert.True(_isDueToday);
}
#endif
