#if DEBUG
namespace Varde.Planning.for_DueDate.when_working_out_whether_something_is_overdue;

public class and_the_day_is_still_ahead : Specification
{
    readonly DueDate _nextFriday = new(new DateOnly(2026, 3, 20));
    bool _isOverdue;
    bool _isDueToday;

    void Because()
    {
        var today = new DateOnly(2026, 3, 16);
        _isOverdue = _nextFriday.IsOverdueOn(today);
        _isDueToday = _nextFriday.IsDueOn(today);
    }

    [Fact] void should_not_be_overdue() => Assert.False(_isOverdue);

    [Fact] void should_not_be_due_today() => Assert.False(_isDueToday);
}
#endif
