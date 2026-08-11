#if DEBUG
namespace Varde.Chores.Describe.for_ChoreDescription.when_a_chore_is_described;

// A parent opened the form, changed their mind and saved anyway — or cleared the last field a chore
// had. The document exists and says nothing, which is a different state from having no document, and
// the screen has to be able to tell them apart without crashing on either.
public class and_every_field_was_left_empty : Specification
{
    readonly ChoreId _theDishwasher = ChoreId.New();
    ReadModelScenario<ChoreDescription> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_theDishwasher)
            .Events(new ChoreDescribed(
                FirstMove.NotSet,
                [],
                DoneLooksLike.NotSet,
                WhyItMatters.NotSet));

    [Fact] void should_stand_on_the_chores_own_id() => Assert.Equal(_theDishwasher, _scenario.Instance!.Id);

    [Fact] void should_hold_no_steps() => Assert.Empty(_scenario.Instance!.Steps);

    [Fact] void should_hold_no_first_move() =>
        Assert.Equal(FirstMove.NotSet, _scenario.Instance!.FirstMove);

    [Fact] void should_hold_no_description_of_the_finished_state() =>
        Assert.Equal(DoneLooksLike.NotSet, _scenario.Instance!.DoneLooksLike);

    [Fact] void should_hold_no_reason() =>
        Assert.Equal(WhyItMatters.NotSet, _scenario.Instance!.WhyItMatters);

    [Fact] void should_have_nothing_to_open() => Assert.False(_scenario.Instance!.SaysAnything());
}
#endif
