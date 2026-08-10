namespace Varde.Kitchen.Suggestions;

/// <summary>
/// Tags the app thinks a dish probably has, for a parent to confirm.
/// </summary>
/// <remarks>
/// A shape-only read model, computed rather than projected. It is the whole of the "automatically
/// label" half of the feature, and it stops exactly here: <b>the proposal is never applied.</b>
/// <para>
/// That boundary is structural rather than a convention someone has to remember. This is a
/// <i>query</i> — there is no command behind it, no event, nothing to replay and nothing that can
/// write a tag. The registration form calls it, ticks the boxes it proposes, and a parent submits
/// <c>Register</c> or <c>Tag</c> with whatever they left ticked. A tag reaching a dish without a
/// parent having seen it is not something a bug could cause; there is no code path for it.
/// </para>
/// <para>
/// It matters more than it looks. Tags are what the balance engine reads, so a guess applied
/// silently would become the app telling a household something about its diet on the strength of a
/// keyword table.
/// </para>
/// </remarks>
/// <param name="MainIngredients">
/// The animal proteins the words point at, as a bit mask. Carried as a <c>DishProteins</c> rather
/// than the <c>MainIngredient</c> enum — see that type for why a flags enum cannot reach a read
/// model. A proposal is the case that makes it worst: a keyword table routinely proposes two
/// proteins at once, and almost none of those pairs is a declared member.
/// </param>
/// <param name="Diet">Whether the words suggest a confirmed meat-free dish.</param>
/// <param name="Effort">How much work the words suggest, where they suggest anything.</param>
/// <param name="Attention">Whether the words suggest something that makes itself.</param>
/// <param name="Occasions">
/// The occasions the words point at, as a bit mask. Carried as a <c>DishOccasions</c> rather than
/// the <c>Occasion</c> enum — see that type for why a flags enum cannot reach a read model.
/// </param>
[ReadModel]
public record TagProposal(
    DishProteins MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    DishOccasions Occasions)
{
    /// <summary>
    /// What the words in a dish's name and ingredient note suggest about it.
    /// </summary>
    /// <param name="name">What the household calls it.</param>
    /// <param name="ingredients">What goes in it, as the household wrote it down.</param>
    /// <returns>The proposed tags, all of them unset when nothing was recognised.</returns>
    /// <remarks>
    /// Parents only, unlike the rest of the kitchen's queries — not because the answer is sensitive,
    /// but because this is a control on a form only a parent can submit, and a query nobody can act
    /// on is a route with no reason to exist.
    /// <para>
    /// Deliberately takes the text rather than a dish id: it is called while the dish is still being
    /// typed, before anything exists to look up.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static TagProposal For(DishName name, Ingredients ingredients)
    {
        var suggestion = TagSuggester.Suggest(name, ingredients);

        return new TagProposal(
            suggestion.MainIngredients,
            suggestion.Diet,
            suggestion.Effort,
            suggestion.Attention,
            suggestion.Occasions);
    }
}
