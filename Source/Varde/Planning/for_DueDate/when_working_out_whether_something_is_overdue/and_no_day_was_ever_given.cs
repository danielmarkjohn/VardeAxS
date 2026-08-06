#if DEBUG
namespace Varde.Planning.for_DueDate.when_working_out_whether_something_is_overdue;

public class and_no_day_was_ever_given : Specification
{
    bool _isOverdue;
    bool _isDueToday;
    bool _isSet;

    // Most of what a household writes down has no date. Nothing was promised, so nothing can have
    // been missed — a board that turns red because somebody recorded a thought is a board people
    // stop recording thoughts on.
    void Because()
    {
        var today = new DateOnly(2026, 3, 16);
        _isOverdue = DueDate.NotSet.IsOverdueOn(today);
        _isDueToday = DueDate.NotSet.IsDueOn(today);
        _isSet = DueDate.NotSet.IsSet;
    }

    [Fact] void should_never_be_overdue() => Assert.False(_isOverdue);

    [Fact] void should_never_be_due_today() => Assert.False(_isDueToday);

    [Fact] void should_not_count_as_having_a_day_at_all() => Assert.False(_isSet);
}
#endif
