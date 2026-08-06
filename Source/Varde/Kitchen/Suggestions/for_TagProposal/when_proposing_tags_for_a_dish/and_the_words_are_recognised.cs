#if DEBUG
namespace Varde.Kitchen.Suggestions.for_TagProposal.when_proposing_tags_for_a_dish;

// A query and nothing else: there is no command behind it, no event, nothing to replay and nothing
// that can write a tag. The registration form ticks what this returns and a parent submits whatever
// they leave ticked.
public class and_the_words_are_recognised : Specification
{
    TagProposal _proposal = null!;

    void Because() => _proposal = TagProposal.For("Fårikål", "fårekjøtt, kål, hel pepper");

    [Fact] void should_propose_what_the_dish_is_built_on() =>
        Assert.Equal(MainIngredient.Lamb, _proposal.MainIngredients);

    [Fact] void should_propose_no_diet_beside_the_protein() =>
        Assert.Equal(DietStyle.NotStated, _proposal.Diet);

    [Fact] void should_propose_that_it_makes_itself() =>
        Assert.Equal(Attention.MakesItself, _proposal.Attention);

    [Fact] void should_propose_nothing_about_how_much_work_it_is() =>
        Assert.Equal(Effort.Unspecified, _proposal.Effort);

    [Fact] void should_propose_no_occasion() => Assert.Equal(Occasion.None, _proposal.Occasions);
}
#endif
