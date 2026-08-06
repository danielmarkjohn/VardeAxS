#if DEBUG
namespace Varde.Progression.for_Levelling.when_pricing_a_level;

public class and_it_is_the_level_everyone_starts_at : Specification
{
    ExperiencePoints _total = null!;

    void Because() => _total = Levelling.TotalExperienceForLevel(Level.Start);

    [Fact] void should_cost_nothing() => Assert.Equal(0, _total.Value);
}
#endif
