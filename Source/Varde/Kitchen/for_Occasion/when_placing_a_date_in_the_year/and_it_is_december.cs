#if DEBUG
namespace Varde.Kitchen.for_Occasion.when_placing_a_date_in_the_year;

// Year-agnostic, which is what makes a dish made three Decembers ago count as a Christmas dish today.
public class and_it_is_december : Specification
{
    Occasion _season;

    void Because() => _season = OccasionExtensions.SeasonOn(new DateOnly(2026, 12, 24));

    [Fact] void should_place_it_at_christmas() => Assert.Equal(Occasion.Christmas, _season);
}
#endif
