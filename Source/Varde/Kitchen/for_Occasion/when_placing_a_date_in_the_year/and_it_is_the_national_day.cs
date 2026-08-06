#if DEBUG
namespace Varde.Kitchen.for_Occasion.when_placing_a_date_in_the_year;

public class and_it_is_the_national_day : Specification
{
    Occasion _season;

    void Because() => _season = OccasionExtensions.SeasonOn(new DateOnly(2026, 5, 17));

    [Fact] void should_place_it_on_the_seventeenth_of_may() =>
        Assert.Equal(Occasion.SeventeenthOfMay, _season);
}
#endif
