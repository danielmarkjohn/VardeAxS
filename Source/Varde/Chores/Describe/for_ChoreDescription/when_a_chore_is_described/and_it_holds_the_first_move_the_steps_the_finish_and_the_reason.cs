#if DEBUG
namespace Varde.Chores.Describe.for_ChoreDescription.when_a_chore_is_described;

// The creating event on its own, which is the state every described chore is in the first time
// anybody reads one. It is also the only spec in the tree that drives an ordered collection of
// concepts through a projection: no event anywhere else carries one, so whether the shape survives
// the round trip is checked here rather than assumed.
public class and_it_holds_the_first_move_the_steps_the_finish_and_the_reason : Specification
{
    readonly ChoreId _theDishwasher = ChoreId.New();
    ReadModelScenario<ChoreDescription> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_theDishwasher)
            .Events(new ChoreDescribed(
                "åpne luka",
                ["ta ut det reine", "sett det på plass", "sett inn det skitne"],
                "ingen tallerkener på benken",
                "Så vi kan spise sammen ved bordet"));

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_theDishwasher, _scenario.Instance!.Id);

    [Fact] void should_show_where_to_start() =>
        Assert.Equal("åpne luka", _scenario.Instance!.FirstMove.Value);

    [Fact] void should_hold_every_step_that_was_written() =>
        Assert.Equal(3, _scenario.Instance!.Steps.Count());

    [Fact] void should_keep_the_steps_in_the_order_they_were_written() =>
        Assert.Equal(
            ["ta ut det reine", "sett det på plass", "sett inn det skitne"],
            _scenario.Instance!.Steps.Select(step => step.Value));

    [Fact] void should_show_what_the_finished_state_looks_like() =>
        Assert.Equal("ingen tallerkener på benken", _scenario.Instance!.DoneLooksLike.Value);

    [Fact] void should_show_why_the_chore_exists() =>
        Assert.Equal("Så vi kan spise sammen ved bordet", _scenario.Instance!.WhyItMatters.Value);

    [Fact] void should_have_something_to_open() => Assert.True(_scenario.Instance!.SaysAnything());
}
#endif
