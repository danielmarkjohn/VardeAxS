namespace Varde.Common;

/// <summary>
/// The name a household member is shown by, everywhere in the app.
/// </summary>
/// <param name="Value">The underlying name.</param>
/// <remarks>
/// A first name or a nickname, not a legal name — the whole audience is one family, and the wall
/// tablet has to render it at a glance.
/// </remarks>
public record DisplayName(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing an unset <see cref="DisplayName"/>.</summary>
    public static readonly DisplayName NotSet = new(string.Empty);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="DisplayName"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator DisplayName(string value) => new(value);
}

/// <summary>
/// Validates that a <see cref="DisplayName"/> is present and short enough to render.
/// </summary>
public class DisplayNameValidator : ConceptValidator<DisplayName>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DisplayNameValidator"/> class.
    /// </summary>
    public DisplayNameValidator()
    {
        RuleFor(_ => _.Value)
            .NotEmpty()
            .WithMessage(_ => CommonMessages.DisplayName_MustBeSet);

        RuleFor(_ => _.Value)
            .MaximumLength(40)
            .WithMessage(_ => CommonMessages.DisplayName_TooLong);
    }
}
