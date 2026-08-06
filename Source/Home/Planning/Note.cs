namespace Home.Planning;

/// <summary>
/// A line of free text somebody added to jog a memory.
/// </summary>
/// <param name="Value">The note, or empty when none was written.</param>
/// <remarks>
/// Shared by list items and household tasks on purpose: "den med blå kork" and "spør etter Kjell,
/// ikke sentralbordet" are the same kind of fact — the bit of context that turns an instruction into
/// something a second person can actually carry out.
/// <para>
/// Empty rather than null, so the events that carry it never have to be nullable.
/// </para>
/// </remarks>
public record Note(string Value) : ConceptAs<string>(Value)
{
    /// <summary>The sentinel value representing no note.</summary>
    public static readonly Note None = new(string.Empty);

    /// <summary>Gets a value indicating whether anything was written at all.</summary>
    public bool IsSet => !string.IsNullOrWhiteSpace(Value);

    /// <summary>Implicitly converts a <see cref="string"/> to a <see cref="Note"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator Note(string value) => new(value);
}

/// <summary>
/// Validates that a note stays a note rather than becoming a document.
/// </summary>
public class NoteValidator : ConceptValidator<Note>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="NoteValidator"/> class.
    /// </summary>
    public NoteValidator()
    {
        RuleFor(_ => _.Value)
            .MaximumLength(500)
            .WithMessage(_ => "A note must be 500 characters or fewer");
    }
}
