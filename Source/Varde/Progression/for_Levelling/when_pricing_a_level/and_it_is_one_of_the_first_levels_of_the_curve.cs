#if DEBUG
namespace Varde.Progression.for_Levelling.when_pricing_a_level;

public class and_it_is_one_of_the_first_levels_of_the_curve : Specification
{
    readonly int[] _publishedCurve = [0, 48, 112, 192, 288, 400, 528];
    readonly int[] _publishedStepCosts = [48, 64, 80, 96, 112, 128];
    int[] _totals = null!;
    int[] _stepCosts = null!;

    void Because()
    {
        _totals = [.. Enumerable.Range(1, 7).Select(level => Levelling.TotalExperienceForLevel(new Level(level)).Value)];
        _stepCosts = [.. _totals.Zip(_totals.Skip(1), (lower, higher) => higher - lower)];
    }

    [Fact] void should_price_each_level_off_the_published_curve() => Assert.Equal(_publishedCurve, _totals);

    [Fact] void should_make_every_level_cost_sixteen_more_than_the_one_before() =>
        Assert.Equal(_publishedStepCosts, _stepCosts);
}
#endif
