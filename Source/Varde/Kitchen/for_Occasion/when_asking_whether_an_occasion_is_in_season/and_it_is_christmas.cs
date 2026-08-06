#if DEBUG
namespace Varde.Kitchen.for_Occasion.when_asking_whether_an_occasion_is_in_season;

public class and_it_is_christmas : Specification
{
    bool _onChristmasEve;
    bool _inNovember;

    void Because()
    {
        _onChristmasEve = Occasion.Christmas.IsInSeason(new DateOnly(2026, 12, 24));
        _inNovember = Occasion.Christmas.IsInSeason(new DateOnly(2026, 11, 30));
    }

    [Fact] void should_be_in_season_through_december() => Assert.True(_onChristmasEve);

    [Fact] void should_not_have_started_the_day_before_it() => Assert.False(_inNovember);
}
#endif
