using MongoDB.Driver;
using Varde.Identity;
using Varde.Kitchen.Registry;
using Varde.Resources;

namespace Varde.Kitchen.Make;

/// <summary>
/// Writes up something the household actually made.
/// </summary>
/// <param name="Dish">The dish that was made.</param>
/// <param name="On">The day it was made on.</param>
/// <remarks>
/// The other half of the plan/reality split, and the half everything downstream reads. A plan says
/// what the household meant to do; this says what it did, and only this reaches
/// <see cref="Balance"/> — which is why a Tuesday that turned into pizza cannot leave a mark on what
/// the app says about the family's week.
/// <para>
/// It carries no link back to the plan it fulfilled, deliberately. The only thing that link supports
/// is a plan-adherence number, and a number that grades the household against its own intentions is
/// a score — which this app does not keep.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Make(DishId Dish, DateOnly On)
{
    /// <summary>
    /// Opens the making's own stream.
    /// </summary>
    /// <returns>The new making id and the event.</returns>
    /// <remarks>
    /// A stream with exactly one event on it and no way to grow. Nothing in this app rewrites what
    /// happened, so a making has no lifecycle to model — and giving it an identity of its own is
    /// what lets the diary be read as rows rather than folded out of every dish in the registry.
    /// </remarks>
    public (MakingId, DishMade) Handle() => (MakingId.New(), new DishMade(Dish, On));
}

/// <summary>
/// Validates a write-up.
/// </summary>
public class MakeValidator : CommandValidator<Make>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MakeValidator"/> class.
    /// </summary>
    /// <param name="readModels">Reads the dish that was made.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    public MakeValidator(IReadModels readModels, IHouseholdClock clock)
    {
        // Null-checked rather than selected with RuleFor(c => c.Dish.Value): a payload that omits
        // the field leaves the concept null, and dereferencing it here would throw out of the
        // validator instead of producing the validation error the caller should have received.
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
                command.Dish is not null &&
                await readModels.GetInstanceById<Dish>(command.Dish.Value.ToString()) is not null)
            .WithMessage(_ => KitchenMessages.Make_DishMustExist);

        // The plan/reality boundary, enforced rather than assumed. A making dated tomorrow is a
        // plan wearing the wrong hat, and letting one through would put an intention into the only
        // input the balance engine has — which is precisely the thing the two-fact model exists to
        // make impossible.
        RuleFor(command => command)
            .Must(command => command.On <= clock.Today())
            .WithMessage(_ => KitchenMessages.Make_DayMustNotBeFuture);
    }
}

/// <summary>
/// Emitted when the household actually makes something.
/// </summary>
/// <remarks>
/// The registry's evidence. Everything the memory queries know about how often and how recently
/// comes from counting these, and everything the balance engine says comes from joining them to the
/// dish's tags as they stand now.
/// <para>
/// It does not copy the dish's tags onto itself, unlike <c>ChoreCompleted</c>. The test is whether
/// the copied value was a promise to somebody: a chore's reward was, a dish's tags never were. See
/// the module brief for why that makes a correction reach backwards.
/// </para>
/// </remarks>
/// <param name="Dish">The dish that was made.</param>
/// <param name="On">The household-local day it was made on.</param>
[EventType]
public record DishMade(DishId Dish, DateOnly On);

/// <summary>
/// One occasion on which the household made something.
/// </summary>
/// <remarks>
/// The kitchen diary, one row per making. It carries no tags of its own on purpose — the dish it
/// points at is where the description lives, and reading through the pointer is what lets a tag
/// corrected today fix what the engine says about last month.
/// </remarks>
/// <param name="Id">The making's id.</param>
/// <param name="Dish">The dish that was made.</param>
/// <param name="On">The household-local day it was made on.</param>
[ReadModel]
[FromEvent<DishMade>]
public record Making(MakingId Id, DishId Dish, DateOnly On)
{
    /// <summary>
    /// Everything the household has ever written up, live.
    /// </summary>
    /// <param name="collection">The diary collection.</param>
    /// <returns>An observable of every making.</returns>
    /// <remarks>
    /// Anyone in the household can read the diary. "When did we last have that" is a question the
    /// children ask more often than the parents, and there is nothing in a making that belongs to
    /// one person.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<Making>> AllMakings(IMongoCollection<Making> collection) =>
        collection.Observe();
}
