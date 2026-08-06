#if DEBUG
using Varde.Kitchen.Registry;

using TagDish = Varde.Kitchen.Tag.Tag;

namespace Varde.Kitchen.Tag.when_tagging_a_dish;

// A dish is typically made five times before anybody gets round to describing it. This is the step
// where the registry stops being a list of names.
public class and_the_household_finally_knows_what_is_in_it : Specification
{
    readonly DishId _fiskegrateng = DishId.New();
    readonly CommandScenario<TagDish> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_fiskegrateng).ReadModel(
            new Dish(
                _fiskegrateng,
                "Mormors fiskegrateng",
                DishKind.Dinner,
                "torsk, makaroni, hvit saus, ost",
                MainIngredient.None,
                DietStyle.NotStated,
                Effort.Unspecified,
                Attention.Unspecified,
                Occasion.None));
    }

    async Task Because() => _result = await _scenario.Execute(
        new TagDish(
            _fiskegrateng,
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_all_five_dimensions_on_the_dishs_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<DishTagged>(
            _fiskegrateng,
            @event =>
                @event.MainIngredients == MainIngredient.WhiteFish &&
                @event.Diet == DietStyle.NotStated &&
                @event.Effort == Effort.Ordinary &&
                @event.Attention == Attention.HandsOn &&
                @event.Occasions == Occasion.Everyday);

    [Fact] async Task should_append_nothing_besides_the_tagging() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
