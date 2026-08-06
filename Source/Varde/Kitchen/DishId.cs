using Varde.Resources;

namespace Varde.Kitchen;

/// <summary>
/// Identifies a dish in the registry, and keys the dish's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// The dish's stream holds what the dish <i>is</i> — registered, re-tagged. What happens when the
/// household <i>plans</i> it or <i>makes</i> it goes on its own stream instead, because a plan has a
/// lifecycle of its own and a making is a fact about a day rather than a property of a dish.
/// <para>
/// "The same dish" means the same name. Fårikål is one entry however many autumns it survives, which
/// is what lets the registry accumulate a history worth reading back — and is why
/// <c>UniqueDishNameConstraint</c> is enforced by the kernel rather than advised by a validator.
/// </para>
/// </remarks>
public record DishId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="DishId"/>.</summary>
    public static readonly DishId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="DishId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DishId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="DishId"/>.</summary>
    /// <returns>A new <see cref="DishId"/>.</returns>
    public static DishId New() => new(Guid.NewGuid());
}

/// <summary>
/// Identifies one entry on the meal calendar, and keys that entry's event stream.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// A plan is an intention, and intentions have a life of their own: they get moved to another day
/// and they get abandoned. That lifecycle is what earns the plan a stream rather than making it a
/// child of the dish — and it is why planning the same dish three weeks running makes three plans
/// rather than one plan with three dates.
/// </remarks>
public record PlanId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="PlanId"/>.</summary>
    public static readonly PlanId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="PlanId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator PlanId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="PlanId"/>.</summary>
    /// <returns>A new <see cref="PlanId"/>.</returns>
    public static PlanId New() => new(Guid.NewGuid());
}

/// <summary>
/// Identifies one occasion on which the household actually made something.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Its stream holds exactly one event and never grows. That is the point: a making is a fact about a
/// day that has happened, so there is nothing to revise, nothing to undo, and no state to transition
/// through. Keeping it apart from the plan is what guarantees the balance engine reads only reality
/// — a plan that never happened cannot reach it, because it is not the same kind of thing.
/// </remarks>
public record MakingId(Guid Value) : EventSourceId<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="MakingId"/>.</summary>
    public static readonly MakingId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="MakingId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator MakingId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="MakingId"/>.</summary>
    /// <returns>A new <see cref="MakingId"/>.</returns>
    public static MakingId New() => new(Guid.NewGuid());
}

/// <summary>
/// What a dish is called in the household.
/// </summary>
/// <param name="Value">The name.</param>
/// <remarks>
/// The household's own word for it, not a recipe title — "Mormors fiskegrateng" is a better entry
/// than "Fish gratin with leek". It is also the dish's identity, so it is what the uniqueness
/// constraint guards.
/// </remarks>
public record DishName(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="DishName"/>.</summary>
    public static readonly DishName NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="DishName"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DishName(string value) => new(value);
}

/// <summary>
/// Validates that a dish name is present and readable at a glance.
/// </summary>
public class DishNameValidator : ConceptValidator<DishName>
{
    /// <summary>The longest a dish name may be.</summary>
    public const int MaximumLength = 60;

    /// <summary>
    /// Initializes a new instance of the <see cref="DishNameValidator"/> class.
    /// </summary>
    public DishNameValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => KitchenMessages.DishName_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => KitchenMessages.DishName_TooLong);
    }
}

/// <summary>
/// What goes into a dish, as the household writes it down.
/// </summary>
/// <param name="Value">The ingredient lines, one per line.</param>
/// <remarks>
/// Free text on purpose. Parsing quantities and units would buy a shopping-list feature and cost a
/// recipe editor, and the household's real note is "torsk, potet, gulrot, hvit saus" — which is
/// already everything the tag suggester needs and everything the cook was going to look at.
/// <para>
/// It is an input to <see cref="TagSuggester"/> and a reminder to whoever is cooking. Nothing in the
/// app reads it as data.
/// </para>
/// </remarks>
public record Ingredients(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="Ingredients"/>.</summary>
    public static readonly Ingredients NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to <see cref="Ingredients"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Ingredients(string value) => new(value);
}

/// <summary>
/// Validates that an ingredient note stays a note.
/// </summary>
public class IngredientsValidator : ConceptValidator<Ingredients>
{
    /// <summary>
    /// The longest an ingredient note may be.
    /// </summary>
    /// <remarks>
    /// Generous enough for a long list and short enough that nobody mistakes the field for somewhere
    /// to paste a method. Steps are a separate, unmade decision.
    /// </remarks>
    public const int MaximumLength = 2000;

    /// <summary>
    /// Initializes a new instance of the <see cref="IngredientsValidator"/> class.
    /// </summary>
    public IngredientsValidator() =>
        RuleFor(_ => _.Value)
            .MaximumLength(MaximumLength)
            .WithMessage(_ => KitchenMessages.Ingredients_TooLong);
}
