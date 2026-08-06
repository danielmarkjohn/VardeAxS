#if DEBUG
namespace Varde.Kitchen.Suggestions.for_TagProposal.when_proposing_tags_for_a_dish;

// Every box comes back unticked, which is the honest answer for an unfamiliar dish and the one that
// leaves the parent describing it themselves.
public class and_nothing_in_the_words_is_recognised : Specification
{
    TagProposal _proposal = null!;

    void Because() => _proposal = TagProposal.For("Restemiddag", "det som var igjen i kjøleskapet");

    [Fact] void should_propose_no_protein() => Assert.Equal(MainIngredient.None, _proposal.MainIngredients);

    [Fact] void should_propose_no_diet() => Assert.Equal(DietStyle.NotStated, _proposal.Diet);

    [Fact] void should_propose_no_effort() => Assert.Equal(Effort.Unspecified, _proposal.Effort);

    [Fact] void should_propose_no_attention() => Assert.Equal(Attention.Unspecified, _proposal.Attention);

    [Fact] void should_propose_no_occasion() => Assert.Equal(Occasion.None, _proposal.Occasions);
}
#endif
