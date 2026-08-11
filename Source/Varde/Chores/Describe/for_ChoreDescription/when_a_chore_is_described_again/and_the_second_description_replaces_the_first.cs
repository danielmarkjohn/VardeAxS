#if DEBUG
namespace Varde.Chores.Describe.for_ChoreDescription.when_a_chore_is_described_again;

// The whole reason the command carries all four fields every time. A shorter list has to come back
// shorter, and a cleared field has to come back cleared — if either accumulated instead, a parent who
// simplified a five-step chore down to two would find the old three still on the child's card, and
// nothing anywhere would say why.
public class and_the_second_description_replaces_the_first : Specification
{
    readonly ChoreId _theDishwasher = ChoreId.New();
    ReadModelScenario<ChoreDescription> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_theDishwasher)
            .Events(
                new ChoreDescribed(
                    "åpne luka",
                    ["ta ut det reine", "sett det på plass", "sett inn det skitne"],
                    "ingen tallerkener på benken",
                    "Så vi kan spise sammen ved bordet"),
                new ChoreDescribed(
                    "åpne luka",
                    ["tøm hele maskina"],
                    "ingen tallerkener på benken",
                    WhyItMatters.NotSet));

    [Fact] void should_hold_only_the_steps_of_the_second_description() =>
        Assert.Equal(["tøm hele maskina"], _scenario.Instance!.Steps.Select(step => step.Value));

    [Fact] void should_forget_the_reason_that_was_cleared() =>
        Assert.Equal(WhyItMatters.NotSet, _scenario.Instance!.WhyItMatters);

    [Fact] void should_keep_the_first_move_that_was_sent_again() =>
        Assert.Equal("åpne luka", _scenario.Instance!.FirstMove.Value);

    [Fact] void should_keep_what_the_finished_state_looks_like() =>
        Assert.Equal("ingen tallerkener på benken", _scenario.Instance!.DoneLooksLike.Value);

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_theDishwasher, _scenario.Instance!.Id);
}
#endif
