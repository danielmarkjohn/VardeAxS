namespace Home.Planning;

/// <summary>
/// Identifies one line on a list.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key — items live on the list's stream. It exists because an item has to be tickable
/// and removable after the fact, and nothing else on the line identifies it: a household genuinely
/// writes "melk" twice, and ticking one must not tick the other.
/// <para>
/// Minted by the add command rather than supplied by the caller, so the browser can never choose an
/// id that collides with a line somebody else added while it was offline in the shop.
/// </para>
/// </remarks>
public record ItemId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="ItemId"/>.</summary>
    public static readonly ItemId NotSet = new(Guid.Empty);

    /// <summary>Implicitly converts a <see cref="Guid"/> to an <see cref="ItemId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ItemId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="ItemId"/>.</summary>
    /// <returns>A new <see cref="ItemId"/>.</returns>
    public static ItemId New() => new(Guid.NewGuid());
}

/// <summary>
/// What one line on a list says.
/// </summary>
/// <param name="Value">The title.</param>
public record ItemTitle(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="ItemTitle"/>.</summary>
    public static readonly ItemTitle NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to an <see cref="ItemTitle"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator ItemTitle(string value) => new(value);
}

/// <summary>
/// Validates that a list item says something, and stays short enough to scan in a shop.
/// </summary>
public class ItemTitleValidator : ConceptValidator<ItemTitle>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ItemTitleValidator"/> class.
    /// </summary>
    public ItemTitleValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => "Write what to get");

        RuleFor(_ => _.Value)
            .MaximumLength(80)
            .WithMessage(_ => "A list line must be 80 characters or fewer");
    }
}

/// <summary>
/// How much of an item is wanted.
/// </summary>
/// <param name="Value">The quantity as written, or empty when none was given.</param>
/// <remarks>
/// Free text, not a number and a unit. What a household writes is "2 l", "3 stk", "ei pakke" and
/// "nok til helga" — modelling that as a decimal and an enum of units would reject three of those
/// four, and the app has no reason to do arithmetic on any of them.
/// <para>
/// Empty rather than null, so the event that carries it never has to be nullable.
/// </para>
/// </remarks>
public record Quantity(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing no quantity given.</summary>
    public static readonly Quantity NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="Quantity"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Quantity(string value) => new(value);

    /// <summary>Gets a value indicating whether a quantity was given at all.</summary>
    public bool IsSet => !string.IsNullOrWhiteSpace(Value);
}

/// <summary>
/// Validates that a quantity stays short enough to sit beside the item on one line.
/// </summary>
/// <remarks>
/// Deliberately has no "required" rule: most lines have no quantity, and demanding one would turn
/// adding milk into a form.
/// </remarks>
public class QuantityValidator : ConceptValidator<Quantity>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="QuantityValidator"/> class.
    /// </summary>
    public QuantityValidator()
    {
        RuleFor(_ => _.Value)
            .MaximumLength(20)
            .WithMessage(_ => "A quantity must be 20 characters or fewer");
    }
}
