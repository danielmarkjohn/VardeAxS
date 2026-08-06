#if DEBUG
namespace Varde.Kitchen.for_TagSuggester.when_reading_when_a_dish_suits;

// "We have this for birthdays and at the weekend" is an ordinary sentence about an ordinary dish.
public class and_it_suits_more_than_one_occasion : Specification
{
    TagSuggestion _suggestion = null!;

    void Because() => _suggestion = TagSuggester.Suggest("Bløtkake til bursdag i helgen", Ingredients.NotSet);

    [Fact] void should_propose_every_occasion_the_words_point_at() =>
        Assert.Equal(Occasion.Birthday | Occasion.Weekend, _suggestion.Occasions);
}
#endif
