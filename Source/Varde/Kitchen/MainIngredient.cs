namespace Varde.Kitchen;

/// <summary>
/// The animal protein a dish is built on.
/// </summary>
/// <remarks>
/// A flags enum, because a dish genuinely has more than one: pølser i lompe with bacon, a lapskaus
/// with both pork and beef, surf and turf. One value per protein would force a "primary" choice the
/// cook does not make.
/// <para>
/// It lists <b>animal proteins only</b>, and that omission is the module's central design decision.
/// Vegetarian and vegan are claims about <i>absence</i>, and absence cannot be a flag sitting beside
/// the things it denies — a flat enum over the owner's whole tag list would make "vegan and beef" a
/// representable state. They live on <see cref="DietStyle"/> instead, which is what makes that
/// combination unrepresentable rather than merely discouraged.
/// </para>
/// <para>
/// <see cref="None"/> therefore means "no animal protein <i>recorded</i>", which is deliberately not
/// the same as "meat-free" — a dish nobody has described yet also reads as <see cref="None"/>.
/// <see cref="Balance"/> leans on that distinction hard.
/// </para>
/// </remarks>
/// <remarks>
/// Members are declared in ascending value order, which is why the composites sit where they do
/// rather than grouped at the end — <see cref="Fish"/> lands after <see cref="OilyFish"/> because
/// that is exactly the span it covers, and <see cref="Meat"/> is last because it is the widest.
/// </remarks>
[Flags]
public enum MainIngredient
{
    /// <summary>No animal protein recorded. Not a claim that there is none — see the remarks.</summary>
    None = 0,

    /// <summary>Torsk, sei, hyse, lyr — the lean white fish a Norwegian week is short of.</summary>
    WhiteFish = 1 << 0,

    /// <summary>Laks, ørret, makrell, sild.</summary>
    OilyFish = 1 << 1,

    /// <summary>Any fish, white or oily.</summary>
    Fish = WhiteFish | OilyFish,

    /// <summary>Reker, krabbe, blåskjell, kamskjell.</summary>
    Shellfish = 1 << 2,

    /// <summary>Anything out of the sea.</summary>
    Seafood = Fish | Shellfish,

    /// <summary>Kylling and kalkun.</summary>
    Chicken = 1 << 3,

    /// <summary>Storfe — biff, kjøttdeig, karbonade.</summary>
    Beef = 1 << 4,

    /// <summary>Svin — ribbe, koteletter, bacon, medisterkaker.</summary>
    Pork = 1 << 5,

    /// <summary>Lam and får — fårikål, pinnekjøtt, lammestek.</summary>
    Lamb = 1 << 6,

    /// <summary>Vilt — elg, hjort, rein, rådyr.</summary>
    Game = 1 << 7,

    /// <summary>
    /// Anything that walked. The subject of the only "plenty of this lately" rule the engine has.
    /// </summary>
    Meat = Chicken | Beef | Pork | Lamb | Game,
}

/// <summary>
/// Tests what a dish is built on.
/// </summary>
public static class MainIngredientExtensions
{
    /// <summary>
    /// Whether a dish contains any of the given proteins.
    /// </summary>
    /// <param name="ingredients">What the dish is built on.</param>
    /// <param name="any">The proteins to test for, composites included.</param>
    /// <returns>True when at least one of them is present.</returns>
    /// <remarks>
    /// Reads as an ordinary sentence at the call site — <c>dish.MainIngredients.Includes(Meat)</c> —
    /// which matters because every balance rule is one of these and they should be readable as rules
    /// rather than as bit arithmetic.
    /// </remarks>
    public static bool Includes(this MainIngredient ingredients, MainIngredient any) =>
        (ingredients & any) != MainIngredient.None;
}
