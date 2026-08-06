#if DEBUG
namespace Varde.Kitchen.for_Occasion.when_placing_a_date_in_the_year;

// Most of the year is not a season, and saying so is the point: only the three fixed holidays have
// one at all.
public class and_it_is_the_middle_of_summer : Specification
{
    Occasion _season;

    void Because() => _season = OccasionExtensions.SeasonOn(new DateOnly(2026, 7, 15));

    [Fact] void should_place_it_nowhere_in_particular() => Assert.Equal(Occasion.None, _season);
}
#endif
