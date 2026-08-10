using Varde.Resources;

namespace Varde.Kitchen.Register;

/// <summary>
/// Writes something the household makes into the kitchen book.
/// </summary>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Ingredients">What goes in it, as the household writes it down.</param>
/// <param name="MainIngredients">The animal proteins it is built on.</param>
/// <param name="Diet">Whether it is confirmed meat-free. Must be unstated when it has a protein.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Occasions">When it suits.</param>
/// <remarks>
/// The tags arrive with the registration rather than in a second step, because the registration form
/// is where <see cref="TagSuggester"/> has already proposed them and a parent has already ticked or
/// untucked the boxes. Splitting it would make confirming a suggestion a two-request ceremony for no
/// gain — and would leave a window where a dish exists with tags nobody chose.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Register(
    DishName Name,
    DishKind Kind,
    Ingredients Ingredients,
    MainIngredient MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    Occasion Occasions)
{
    /// <summary>
    /// Opens the dish's own stream.
    /// </summary>
    /// <returns>The new dish id and the registration event.</returns>
    /// <remarks>
    /// <see cref="MainIngredients"/> and <see cref="Occasions"/> are flags enums on the way in and
    /// <see cref="DishProteins"/> and <see cref="DishOccasions"/> on the event, converted by those
    /// concepts' implicit operators right here. The conversion belongs at this boundary and nowhere
    /// else: a parent ticking tag boxes should never have to know that a flags enum cannot survive
    /// the event log, and every rule downstream keeps reasoning in the enums.
    /// </remarks>
    public (DishId, DishRegistered) Handle() =>
        (DishId.New(),
         new DishRegistered(
            Name,
            Kind,
            Ingredients,
            MainIngredients,
            Diet,
            Effort,
            Attention,
            Occasions));
}

/// <summary>
/// Validates a registration.
/// </summary>
public class RegisterValidator : CommandValidator<Register>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="RegisterValidator"/> class.
    /// </summary>
    public RegisterValidator()
    {
        RuleFor(command => command.Kind)
            .NotEqual(DishKind.None)
            .WithMessage(_ => KitchenMessages.Register_KindMustBeChosen);

        // The invariant that keeps "vegan and beef" out of the model. MainIngredient lists animal
        // proteins and DietStyle claims their absence, so the two can contradict each other in a
        // payload even though neither can on its own — and this is where that is caught. Enforced
        // rather than silently corrected: quietly dropping the diet a parent ticked teaches them the
        // form is lying to them.
        RuleFor(command => command)
            .Must(command =>
                command.Diet == DietStyle.NotStated ||
                command.MainIngredients == MainIngredient.None)
            .WithMessage(_ => KitchenMessages.Register_DietMustNotContradictIngredients);
    }
}

/// <summary>
/// Guarantees two dishes never share a name.
/// </summary>
/// <remarks>
/// The name <i>is</i> the dish's identity — it is what every plan points at, what the memory queries
/// count, and what the household says out loud. Two entries called "Fiskegrateng" split the history
/// of one dish in half, which quietly costs the registry the only thing it is for.
/// <para>
/// The kernel rejects the duplicate at append time, so the rule holds even when two parents add the
/// same dish at once — which a validator read cannot guarantee.
/// </para>
/// </remarks>
public class UniqueDishNameConstraint : IConstraint
{
    /// <summary>The constraint name, cited by the specs.</summary>
    public const string Name = "unique-dish-name";

    /// <inheritdoc/>
    public void Define(IConstraintBuilder builder) => builder
        .Unique(_ => _
            .On<DishRegistered>(@event => @event.Name)
            .IgnoreCasing()
            .WithMessage(_ => KitchenMessages.Register_NameMustBeUnique)
            .WithName(Name));
}

/// <summary>
/// Emitted when something the household makes becomes part of its written memory.
/// </summary>
/// <remarks>
/// The first event on every dish stream. "Registered" rather than "Created", because the dish
/// already existed — the household has been making it for years. What is new is that it is written
/// down.
/// </remarks>
/// <param name="Name">What the household calls it.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Ingredients">What goes in it, as the household wrote it down.</param>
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
public record DishRegistered(
    DishName Name,
    DishKind Kind,
    Ingredients Ingredients,
    DishProteins MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    DishOccasions Occasions);
