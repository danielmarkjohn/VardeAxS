using Varde.Planning.Lists.AddItem;
using Varde.Planning.Lists.Archive;
using Varde.Planning.Lists.RemoveItem;
using Varde.Planning.Lists.Start;
using Varde.Planning.Lists.TickItem;
using Varde.Planning.Lists.UntickItem;

namespace Varde.Planning.Lists.Detail;

/// <summary>
/// One line on a list.
/// </summary>
/// <remarks>
/// Ticking is stored, because it is a durable fact: the milk either is in the trolley or is not, and
/// that stays true across midnight, across devices and across who is looking. This is the opposite
/// of the overdue flag on a household task, which is only ever true of a task <i>and a day</i> and
/// is therefore computed at the query edge instead.
/// </remarks>
/// <param name="ItemId">Identifies the line within the list.</param>
/// <param name="Title">What to get, or what to do.</param>
/// <param name="Quantity">How much, or empty when it does not matter.</param>
/// <param name="Note">Anything the person doing it needs to know, or empty.</param>
/// <param name="IsTicked">Whether the line has been picked up or dealt with.</param>
public record ListItem(
    ItemId ItemId,
    ItemTitle Title,
    Quantity Quantity,
    Note Note,
    [property: SetValue<ItemTicked>(true)]
    [property: SetValue<ItemUnticked>(false)]
    bool IsTicked = false);

/// <summary>
/// A list the household keeps, with everything on it.
/// </summary>
/// <remarks>
/// The children collection is fed by three events and emptied by one, all of them naming the line
/// they act on. That naming is the whole trick: the stream key is the <i>list</i>, so without an
/// item id on the event the projection has no way to tell two lines apart.
/// <para>
/// <b>There is deliberately no projected item count on this read model.</b> A root-level
/// <c>[AddFrom]</c> or <c>[Count]</c> fed by <see cref="ItemAddedToList"/> — the same event that
/// feeds <see cref="Items"/> — makes the children collection come back silently empty, with no
/// error anywhere to explain it. This codebase has been bitten by that once already. Counts here are
/// therefore methods over the children rather than projected fields; if a genuinely projected count
/// is ever needed, it belongs on a <i>second</i> read model, never on this one.
/// </para>
/// </remarks>
/// <param name="Id">The list's id.</param>
/// <param name="Title">What the list is called.</param>
/// <param name="Kind">What kind of list it is.</param>
/// <param name="Items">Everything on the list, in the order it was written.</param>
/// <param name="IsArchived">Whether the household has stopped keeping this list.</param>
[ReadModel]
[FromEvent<ListStarted>]
public record HouseholdList(
    ListId Id,
    ListTitle Title,
    ListKind Kind,
    [property: ChildrenFrom<ItemAddedToList>(
        key: nameof(ItemAddedToList.ItemId),
        identifiedBy: nameof(ListItem.ItemId))]
    [property: ChildrenFrom<ItemTicked>(
        key: nameof(ItemTicked.ItemId),
        identifiedBy: nameof(ListItem.ItemId))]
    [property: ChildrenFrom<ItemUnticked>(
        key: nameof(ItemUnticked.ItemId),
        identifiedBy: nameof(ListItem.ItemId))]
    [property: RemovedWith<ItemRemovedFromList>(key: nameof(ItemRemovedFromList.ItemId))]
    IEnumerable<ListItem> Items,
    [property: SetValue<ListArchived>(true)]
    bool IsArchived = false)
{
    /// <summary>
    /// Whether a given line is on this list.
    /// </summary>
    /// <param name="itemId">The line to look for.</param>
    /// <returns>True when the line is on the list.</returns>
    public bool Has(ItemId itemId) => Items.Any(item => item.ItemId == itemId);

    /// <summary>
    /// How many lines are still outstanding.
    /// </summary>
    /// <returns>The number of unticked lines.</returns>
    /// <remarks>
    /// Counted over the children rather than projected — see the note on the type about why a
    /// root-level counter fed by the same event would empty the collection.
    /// </remarks>
    public int Outstanding() => Items.Count(item => !item.IsTicked);

    /// <summary>
    /// How many lines are ticked off.
    /// </summary>
    /// <returns>The number of ticked lines.</returns>
    public int Ticked() => Items.Count(item => item.IsTicked);

    /// <summary>
    /// One list, with everything on it.
    /// </summary>
    /// <param name="listId">The list to look up.</param>
    /// <param name="readModels">Reads the list by its own id.</param>
    /// <returns>The list, or null when no such list exists.</returns>
    /// <remarks>
    /// Anyone in the household can read any list. A shopping list a child cannot see is a worse
    /// shopping list — she is standing next to the shelf — and there is nothing on one worth
    /// keeping from anybody: no balance, no credential, no record of who did what.
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<HouseholdList?> ListById(ListId listId, IReadModels readModels) =>
        await readModels.GetInstanceById<HouseholdList>(listId.Value.ToString());

    /// <summary>
    /// Every list the household is still keeping.
    /// </summary>
    /// <param name="readModels">Reads the lists.</param>
    /// <returns>The live lists, the ones with something outstanding first.</returns>
    /// <remarks>
    /// Archived lists are filtered out here rather than returned with a flag, which is the opposite
    /// of what the chore catalogue does. A retired chore has to stay visible to explain why it
    /// stopped appearing and because history points at it; an archived list explains itself and
    /// nothing points at it, so leaving it in the household's list of lists is just clutter on the
    /// screen people open in a shop.
    /// <para>
    /// GetInstances rather than an injected IMongoCollection: an Arc-injected collection resolves
    /// read models against the default namespace, so a one-shot Find returns nothing. The sorting is
    /// small enough to do in memory — a household keeps tens of lists, not millions.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<IEnumerable<HouseholdList>> ActiveLists(IReadModels readModels) =>
        [
            .. (await readModels.GetInstances<HouseholdList>())
                .Where(list => !list.IsArchived)
                .OrderByDescending(list => list.Outstanding() > 0)
                .ThenBy(list => list.Kind)
                .ThenBy(list => list.Title.Value, StringComparer.OrdinalIgnoreCase)
        ];
}
