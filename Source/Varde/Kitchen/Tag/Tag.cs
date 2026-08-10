using Varde.Kitchen.Registry;
using Varde.Resources;

namespace Varde.Kitchen.Tag;

/// <summary>
/// Says what a dish is, once somebody knows.
/// </summary>
/// <param name="Dish">The dish being described.</param>
/// <param name="MainIngredients">The animal proteins it is built on.</param>
/// <param name="Diet">Whether it is confirmed meat-free. Must be unstated when it has a protein.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Occasions">When it suits.</param>
/// <remarks>
/// All five dimensions at once, as a replacement rather than a delta. Tags are independent axes and
/// a partial update would have to answer what an omitted axis means — cleared, or left alone? — in
/// a payload that cannot distinguish the two. Sending the whole set makes the answer "whatever the
/// form shows", which is what the parent was looking at when they pressed the button.
/// <para>
/// This is also the far side of the suggestion boundary. <see cref="TagSuggester"/> proposes; this
/// command is the only way a proposal becomes a fact, and it carries what a parent confirmed rather
/// than what the table guessed.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Tag(
    DishId Dish,
    MainIngredient MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    Occasion Occasions)
{
    /// <summary>
    /// Records the tags on the dish's stream.
    /// </summary>
    /// <returns>The tagging event.</returns>
    /// <remarks>
    /// <see cref="MainIngredients"/> and <see cref="Occasions"/> are flags enums on the way in and
    /// <see cref="DishProteins"/> and <see cref="DishOccasions"/> on the event, converted by those
    /// concepts' implicit operators right here — the same boundary <c>Register</c> converts at, and
    /// for the same reason.
    /// </remarks>
    public DishTagged Handle() => new(MainIngredients, Diet, Effort, Attention, Occasions);
}

/// <summary>
/// Validates a re-tagging.
/// </summary>
public class TagValidator : CommandValidator<Tag>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TagValidator"/> class.
    /// </summary>
    /// <param name="readModels">Reads the dish being described.</param>
    public TagValidator(IReadModels readModels)
    {
        // Null-checked rather than selected with RuleFor(c => c.Dish.Value): a payload that omits
        // the field leaves the concept null, and dereferencing it here would throw out of the
        // validator instead of producing the validation error the caller should have received.
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
                command.Dish is not null &&
                await readModels.GetInstanceById<Dish>(command.Dish.Value.ToString()) is not null)
            .WithMessage(_ => KitchenMessages.Tag_DishMustExist);

        // The same invariant the registration enforces, restated here because this command can reach
        // the state the other one refused: a dish registered as vegetarian and later given a protein
        // would otherwise carry both.
        RuleFor(command => command)
            .Must(command =>
                command.Diet == DietStyle.NotStated ||
                command.MainIngredients == MainIngredient.None)
            .WithMessage(_ => KitchenMessages.Tag_DietMustNotContradictIngredients);
    }
}

/// <summary>
/// Emitted when the household says what a dish actually is.
/// </summary>
/// <remarks>
/// Deliberately <b>not</b> copied onto anything downstream. Every making of this dish reads whatever
/// the tags say today, so correcting a mis-tag corrects the history too — see the module brief. That
/// is the opposite of how a chore completion works, and the difference is that a chore's terms were
/// a promise to a child while a dish's tags are only ever a description.
/// </remarks>
/// <param name="MainIngredients">
/// The animal proteins it is built on, as a bit mask. Carried as a <c>DishProteins</c> rather than
/// the <c>MainIngredient</c> enum — see that type for why a flags enum cannot travel on an event.
/// </param>
/// <param name="Diet">Whether it is confirmed meat-free. Always unstated when it has a protein.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Occasions">
/// When it suits, as a bit mask. Carried as a <c>DishOccasions</c> rather than the <c>Occasion</c>
/// enum — see that type for why a flags enum cannot travel on an event.
/// </param>
[EventType]
public record DishTagged(
    DishProteins MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    DishOccasions Occasions);
