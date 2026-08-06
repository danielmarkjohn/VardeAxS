namespace Varde.Common;

/// <summary>
/// The picture a household member is identified by on the member picker and the board.
/// </summary>
/// <param name="Value">The avatar key.</param>
/// <remarks>
/// Stored as a stable key (for example <c>fox</c> or <c>astronaut</c>) rather than an image path or
/// an emoji, so the artwork can be redrawn without rewriting history. A seven-year-old signs in by
/// finding her picture, so this is load-bearing for authentication, not decoration.
/// </remarks>
public record Avatar(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="Avatar"/>.</summary>
    public static readonly Avatar NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to an <see cref="Avatar"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Avatar(string value) => new(value);
}

/// <summary>
/// Validates that an <see cref="Avatar"/> carries a usable key.
/// </summary>
public class AvatarValidator : ConceptValidator<Avatar>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="AvatarValidator"/> class.
    /// </summary>
    public AvatarValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => CommonMessages.Avatar_MustBeChosen);
    }
}
