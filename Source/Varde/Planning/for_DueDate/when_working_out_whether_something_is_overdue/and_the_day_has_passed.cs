#if DEBUG
namespace Varde.Planning.for_DueDate.when_working_out_whether_something_is_overdue;

public class and_the_day_has_passed : Specification
{
    readonly DueDate _lastFriday = new(new DateOnly(2026, 3, 13));
    bool _isOverdue;
    bool _isDueToday;

    void Because()
    {
        var today = new DateOnly(2026, 3, 16);
        _isOverdue = _lastFriday.IsOverdueOn(today);
        _isDueToday = _lastFriday.IsDueOn(today);
    }

    [Fact] void should_be_overdue() => Assert.True(_isOverdue);

    [Fact] void should_not_be_due_today() => Assert.False(_isDueToday);
}
#endif
