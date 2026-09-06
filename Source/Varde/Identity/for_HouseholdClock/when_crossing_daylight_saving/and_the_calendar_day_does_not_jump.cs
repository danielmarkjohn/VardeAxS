#if DEBUG
namespace Varde.Identity.for_HouseholdClock.when_crossing_daylight_saving;

// pi-lens-ignore: lsp:CS0246
public class and_the_calendar_day_does_not_jump : given.a_household_clock
{
    DateOnly _beforeSpringJump;
    DateOnly _afterSpringJump;
    DateOnly _beforeAutumnRepeat;
    DateOnly _afterAutumnRepeat;

    void Because()
    {
        Time.Now = new DateTimeOffset(2026, 3, 29, 0, 59, 0, TimeSpan.Zero);
        _beforeSpringJump = Clock.Today();
        Time.Now = new DateTimeOffset(2026, 3, 29, 1, 1, 0, TimeSpan.Zero);
        _afterSpringJump = Clock.Today();
        Time.Now = new DateTimeOffset(2026, 10, 25, 0, 59, 0, TimeSpan.Zero);
        _beforeAutumnRepeat = Clock.Today();
        Time.Now = new DateTimeOffset(2026, 10, 25, 1, 1, 0, TimeSpan.Zero);
        _afterAutumnRepeat = Clock.Today();
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_spring_transition_on_one_calendar_day()
    {
        Assert.Equal(new DateOnly(2026, 3, 29), _beforeSpringJump);
        Assert.Equal(_beforeSpringJump, _afterSpringJump);
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_repeated_autumn_hour_on_one_calendar_day()
    {
        Assert.Equal(new DateOnly(2026, 10, 25), _beforeAutumnRepeat);
        Assert.Equal(_beforeAutumnRepeat, _afterAutumnRepeat);
    }
}
#endif
