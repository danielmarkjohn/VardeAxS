#if DEBUG
namespace Varde.Kitchen.for_Occasion.when_asking_whether_an_occasion_is_in_season;

// A birthday lands on a different date for every member, so it describes a situation rather than a
// time of year and is never in season.
public class and_it_is_a_birthday : Specification
{
    bool _inSeasonAtChristmas;
    bool _inSeasonInSummer;

    void Because()
    {
        _inSeasonAtChristmas = Occasion.Birthday.IsInSeason(new DateOnly(2026, 12, 24));
        _inSeasonInSummer = Occasion.Birthday.IsInSeason(new DateOnly(2026, 7, 15));
    }

    [Fact] void should_not_be_in_season_in_december() => Assert.False(_inSeasonAtChristmas);

    [Fact] void should_not_be_in_season_in_july() => Assert.False(_inSeasonInSummer);
}
#endif
