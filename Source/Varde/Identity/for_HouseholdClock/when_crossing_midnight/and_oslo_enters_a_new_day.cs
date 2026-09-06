#if DEBUG
namespace Varde.Identity.for_HouseholdClock.when_crossing_midnight;

// pi-lens-ignore: lsp:CS0246
public class and_oslo_enters_a_new_day : given.a_household_clock
{
    DateOnly _before;
    DateOnly _after;

    void Because()
    {
        Time.Now = new DateTimeOffset(2026, 6, 14, 21, 59, 0, TimeSpan.Zero);
        _before = Clock.Today();
        Time.Now = new DateTimeOffset(2026, 6, 14, 22, 1, 0, TimeSpan.Zero);
        _after = Clock.Today();
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_finish_the_old_household_day() =>
        Assert.Equal(new DateOnly(2026, 6, 14), _before);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_begin_the_new_household_day() =>
        Assert.Equal(new DateOnly(2026, 6, 15), _after);
}
#endif
