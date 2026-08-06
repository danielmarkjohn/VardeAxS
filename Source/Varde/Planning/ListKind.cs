namespace Varde.Planning;

/// <summary>
/// What kind of list this is.
/// </summary>
/// <remarks>
/// Purely a label: nothing in the model branches on it, and nothing ever will. It exists so the app
/// can pick an icon and so "Rema" and "Byggern" do not read as the same errand on a phone held at
/// arm's length in a car park. The moment a rule keys off this enum, lists have stopped being lists.
/// <para>
/// Deliberately a closed set rather than free text, for the same reason the member picker shows
/// pictures: a household that types its own category names ends up with "Mat", "mat" and "Matvarer"
/// and no way to group them.
/// </para>
/// </remarks>
public enum ListKind
{
    /// <summary>Unset — never valid on a list that exists.</summary>
    None = 0,

    /// <summary>The weekly food shop.</summary>
    Groceries = 1,

    /// <summary>Things to buy that are not food.</summary>
    Shopping = 2,

    /// <summary>The trip to the builders' merchant, kept apart because it is a different errand.</summary>
    Hardware = 3,

    /// <summary>What goes in the bag — a holiday, a cabin weekend, a school trip.</summary>
    Packing = 4,

    /// <summary>Ting å fikse: the running list of things around the house that want attention.</summary>
    ToFix = 5,

    /// <summary>Anything the household needs a shared list for that the labels above do not cover.</summary>
    Other = 6,
}
