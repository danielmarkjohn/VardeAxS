using Varde.Calendar;
using Varde.Chores;
using Varde.Kitchen;
using Varde.Planning;
using Varde.Rewards;
using Varde.Routines;

namespace Varde.Development;

/// <summary>
/// A member the seeder puts in the household.
/// </summary>
/// <param name="Name">What the member is shown as, and the key the rest of this file refers to them by.</param>
/// <param name="Avatar">The avatar key, one of the twelve in <c>Components/AvatarPicker.tsx</c>.</param>
/// <param name="Role">What the member is allowed to do.</param>
public sealed record SeedMember(string Name, string Avatar, MemberRole Role);

/// <summary>
/// A chore the seeder puts on the board.
/// </summary>
/// <param name="Title">What the chore is called, and the key completions refer to it by.</param>
/// <param name="Kind">Whether it is a duty or a paid job.</param>
/// <param name="UnlocksAt">The level a member must reach before it is available to them.</param>
/// <param name="Reward">What it pays. Nothing for a duty.</param>
/// <param name="Experience">What it gives in experience.</param>
/// <param name="Schedule">The days it is expected on.</param>
/// <param name="AssignedTo">The member responsible, or null to leave it open to anyone.</param>
/// <param name="IsSharedWork">
/// True when the household needs this done once a day by whoever gets to it. Separate from
/// <paramref name="AssignedTo"/> on purpose — see <c>ChoreDefined</c> for why one cannot be read off
/// the other.
/// </param>
public sealed record SeedChore(
    string Title,
    ChoreKind Kind,
    int UnlocksAt,
    int Reward,
    int Experience,
    Weekdays Schedule,
    string? AssignedTo,
    bool IsSharedWork);

/// <summary>
/// A reward the seeder puts on the catalogue.
/// </summary>
/// <param name="Title">What the reward is called, and the key claims refer to it by.</param>
/// <param name="Kind">Whether it is cash, an experience or a savings goal.</param>
/// <param name="Price">What it costs to claim. Nothing for a cash-out.</param>
/// <param name="UnlocksAt">The level a member must reach before it is available to them.</param>
/// <param name="AvailableTo">The member it is reserved for, or null to leave it open to anyone.</param>
public sealed record SeedReward(
    string Title,
    RewardKind Kind,
    int Price,
    int UnlocksAt,
    string? AvailableTo);

/// <summary>
/// One chore a member did, on a day counted back from the day the seed runs.
/// </summary>
/// <param name="Member">Who did it.</param>
/// <param name="Chore">What they did.</param>
/// <param name="DaysAgo">How many days before today it was done. Zero is today.</param>
public sealed record SeedCompletion(string Member, string Chore, int DaysAgo);

/// <summary>
/// A dish the seeder writes into the kitchen book.
/// </summary>
/// <param name="Name">What the household calls it, and the key plans and makings refer to it by.</param>
/// <param name="Kind">Whether it is a dinner, baking, a drink or a procedure.</param>
/// <param name="Ingredients">What goes in it, as the household would write it down.</param>
/// <param name="MainIngredients">The animal proteins it is built on.</param>
/// <param name="Diet">Whether it is confirmed meat-free.</param>
/// <param name="Effort">How much work it is.</param>
/// <param name="Attention">Whether it needs tending while it cooks.</param>
/// <param name="Occasions">When it suits.</param>
public sealed record SeedDish(
    string Name,
    DishKind Kind,
    string Ingredients,
    MainIngredient MainIngredients,
    DietStyle Diet,
    Effort Effort,
    Attention Attention,
    Occasion Occasions);

/// <summary>
/// A dish on the calendar, or in the diary, on a day counted from the day the seed runs.
/// </summary>
/// <param name="Dish">The dish.</param>
/// <param name="DaysFromToday">Negative for something already made, zero or positive for something planned.</param>
public sealed record SeedMeal(string Dish, int DaysFromToday);

/// <summary>
/// A line on a seeded list.
/// </summary>
/// <param name="Title">What to get, or what to do.</param>
/// <param name="Quantity">How much, or empty.</param>
/// <param name="Note">Anything the person doing it needs to know, or empty.</param>
/// <param name="IsTicked">Whether the line has already been dealt with.</param>
public sealed record SeedListItem(string Title, string Quantity, string Note, bool IsTicked);

/// <summary>
/// A list the seeder starts, with everything on it.
/// </summary>
/// <param name="Title">What the list is called.</param>
/// <param name="Kind">What kind of list it is.</param>
/// <param name="StartedBy">Who starts it.</param>
/// <param name="Items">Everything on it.</param>
public sealed record SeedList(string Title, ListKind Kind, string StartedBy, IReadOnlyList<SeedListItem> Items);

/// <summary>
/// Something the household has written down that it has to get done.
/// </summary>
/// <param name="Title">What needs doing.</param>
/// <param name="Note">Anything whoever does it needs to know, or empty.</param>
/// <param name="DueInDays">How many days from today it is wanted by, or null when no day was given.</param>
/// <param name="Owner">The member who has taken it on, or null for whoever gets to it.</param>
public sealed record SeedTask(string Title, string Note, int? DueInDays, string? Owner);

/// <summary>
/// Something on the household calendar, on a day counted from the day the seed runs.
/// </summary>
/// <param name="Title">What it is called.</param>
/// <param name="Notes">Anything else worth knowing, or empty.</param>
/// <param name="DaysFromToday">How many days from today it happens.</param>
/// <param name="StartsAt">When it starts, or null for an all-day entry.</param>
/// <param name="EndsAt">When it ends, or null.</param>
/// <param name="Kind">What sort of thing it is.</param>
/// <param name="Location">Where it happens, or empty.</param>
/// <param name="Owner">Whose it is, or null when it belongs to the whole household.</param>
/// <param name="RepeatsEveryWeeks">
/// How many weeks apart it comes round, or zero when it happens once. A repeat lands on the same
/// weekday the entry itself falls on, which is worked out when the seed runs rather than written
/// here — the day of the week a relative date lands on depends on when somebody boots the app.
/// </param>
public sealed record SeedEvent(
    string Title,
    string Notes,
    int DaysFromToday,
    TimeOnly? StartsAt,
    TimeOnly? EndsAt,
    EventKind Kind,
    string Location,
    string? Owner,
    int RepeatsEveryWeeks);

/// <summary>
/// One step of a routine, phrased as an if-then plan.
/// </summary>
/// <param name="When">The situation that fires it.</param>
/// <param name="Then">The one thing that gets done.</param>
/// <param name="CompletesChore">
/// The chore this step also completes, or null when it stands alone.
/// </param>
public sealed record SeedStep(string When, string Then, string? CompletesChore);

/// <summary>
/// A routine the household has agreed on, and the steps it is made of.
/// </summary>
/// <param name="Title">What the routine is called.</param>
/// <param name="Anchor">The event in the day that starts it.</param>
/// <param name="BelongsTo">Whose routine it is.</param>
/// <param name="Days">The days it runs on.</param>
/// <param name="Steps">The steps, in the order they happen.</param>
public sealed record SeedRoutine(
    string Title,
    Anchor Anchor,
    string BelongsTo,
    Weekdays Days,
    IReadOnlyList<SeedStep> Steps);

/// <summary>
/// The household the development seeder creates: a Norwegian family of three, two and a half weeks
/// into using the app.
/// </summary>
/// <remarks>
/// Separated from <see cref="HouseholdSeeder"/> so the mechanics of driving the command pipeline and
/// the story being told stay legible independently. Everything here is data; nothing here knows how
/// it reaches the event store.
/// <para>
/// The content is Norwegian because the household is. The app localizes its own chrome, but a chore
/// called "Tidy your room" on the wall tablet in a Norwegian kitchen would be a developer's data
/// rather than a family's, and the whole point of seeding is to see what the family will see.
/// </para>
/// <para>
/// The numbers are not arbitrary. The completion schedule below is tuned so Emily boots at
/// <b>level 6</b> on 510 experience — past the level-5 gate on "Støvsuge stua" so the board shows the
/// ladder working, and short of "Vaske bilen" at 10 and "Helgevask av badet" at 15 so it also shows
/// two locked teasers. She has earned 105 kr, of which 25 has been handed over and 25 spent on a
/// filmkveld, leaving 55 kr outstanding and a payout queue with something in it. See
/// <c>Development/README.md</c> for the arithmetic.
/// </para>
/// </remarks>
public static class SeedContent
{
    /// <summary>
    /// The PIN every seeded member signs in with.
    /// </summary>
    /// <remarks>
    /// One PIN for everybody, and the most guessable one there is. That is not an oversight: this
    /// data only ever exists in a Development container, and a developer who has to remember three
    /// different PINs to check that role gating works will stop checking. A real household picks its
    /// own on the way in.
    /// </remarks>
    public const string DevelopmentPin = "1234";

    /// <summary>The administrator's name, used as the actor for everything a parent seeds.</summary>
    public const string Mamma = "Mamma";

    /// <summary>The second parent's name.</summary>
    public const string Pappa = "Pappa";

    /// <summary>The child's name. The reason this app exists, and the richest data in the seed.</summary>
    public const string Emily = "Emily";

    /// <summary>What Emily has already spent some of her earnings on.</summary>
    public const string ClaimedReward = "Filmkveld med popcorn";

    /// <summary>
    /// What a parent has already handed over, so the ledger shows both sides.
    /// </summary>
    /// <remarks>
    /// Twenty-five kroner of Emily's 105, settled by Pappa. Deliberately a part-payment rather than a
    /// clean sweep: the payout queue reconstructs which completions the coins covered by walking the
    /// history oldest-first, and a partial settlement landing mid-completion is the case that is
    /// worth being able to look at.
    /// </remarks>
    public const int SettledForEmily = 25;

    /// <summary>
    /// The three people in the household.
    /// </summary>
    /// <remarks>
    /// Exactly one administrator, as the household expects. Mamma is added first because the very
    /// first <c>Add</c> has no administrator to run as yet — the seeder supplies a synthetic one for
    /// that single command and then acts as her for everything after it.
    /// </remarks>
    public static readonly IReadOnlyList<SeedMember> Members =
    [
        new(Mamma, "fox", MemberRole.Administrator),
        new(Pappa, "bear", MemberRole.Parent),
        new(Emily, "unicorn", MemberRole.Child),
    ];

    /// <summary>
    /// The chores on the board, spread across the unlock ladder.
    /// </summary>
    /// <remarks>
    /// Four plikter and five oppdrag, and the split is the whole model in miniature: a plikt is part
    /// of belonging to the household and earns experience only, an oppdrag is work the household
    /// could plausibly have paid somebody else to do and therefore pays.
    /// <para>
    /// The unlock levels are the thing most worth seeing on a first boot, so they are deliberately
    /// spread either side of where Emily lands. At level 6 she can see and take everything up to
    /// "Støvsuge stua"; "Vaske bilen" and "Helgevask av badet" render as locked teasers with four and
    /// nine levels still to go. A board with nothing locked on it does not demonstrate a ladder.
    /// </para>
    /// <para>
    /// Six of the nine are open to anyone, and five of those six are <b>one job</b> — there is one
    /// table, one dishwasher, one living room, one car and one bathroom, so the household needs each
    /// done once a day by whoever gets to it rather than once per member. "Sortere sokker" is the
    /// instructive exception: it is open to anyone for the same reason the others are, and it is
    /// still everybody's own socks. That is why the answer is a separate field a parent gives rather
    /// than something read off <c>AssignedTo</c>, and the seed carries a case of each so the
    /// distinction is visible on a first boot instead of only in a spec.
    /// </para>
    /// <para>
    /// <b>The exception is due every day, and that is what makes it one.</b> While it was a weekend
    /// chore the only unshared open work in the household was off the board five days out of seven,
    /// so the distinction above was invisible on most first boots and the live control that depends
    /// on it — "everybody is still paid for their own socks", in <c>scripts/smoke.sh</c> — could not
    /// run at all on a weekday. The completion history below was never weekend-shaped either: it
    /// dates this chore two, six and thirteen days back, whichever weekdays those turn out to be. A
    /// weekend schedule was not what the seed described, and the one thing the seed has to keep
    /// carrying is a chore that two members can both be paid for on the same day.
    /// </para>
    /// </remarks>
    public static readonly IReadOnlyList<SeedChore> Chores =
    [
        new("Pusse tenner", ChoreKind.Plikt, 1, 0, 5, Weekdays.EveryDay, Emily, false),
        new("Rydde rommet", ChoreKind.Plikt, 1, 0, 15, Weekdays.EveryDay, Emily, false),
        new("Dekke bordet", ChoreKind.Plikt, 1, 0, 10, Weekdays.EveryDay, null, true),
        new("Legge klærne i skittentøyskurven", ChoreKind.Plikt, 2, 0, 10, Weekdays.SchoolDays, Emily, false),
        new("Tømme oppvaskmaskinen", ChoreKind.Oppdrag, 1, 10, 25, Weekdays.EveryDay, null, true),
        new("Sortere sokker", ChoreKind.Oppdrag, 2, 5, 20, Weekdays.EveryDay, null, false),
        new("Støvsuge stua", ChoreKind.Oppdrag, 5, 10, 30, Weekdays.Weekend, null, true),
        new("Vaske bilen", ChoreKind.Oppdrag, 10, 15, 35, Weekdays.Weekend, null, true),
        new("Helgevask av badet", ChoreKind.Oppdrag, 15, 25, 45, Weekdays.Saturday, null, true),
    ];

    /// <summary>
    /// Two and a half weeks of chores, oldest first.
    /// </summary>
    /// <remarks>
    /// Replayed one day at a time with the household clock pinned to that day, so every entry is a
    /// real <c>ChoreCompleted</c> carrying the level Emily actually stood at when she did it.
    /// <para>
    /// "Pusse tenner" runs unbroken from fifteen days ago to today, which is what puts a live streak
    /// on the board on the first screen anybody sees — a streak is counted back from today, so a
    /// history that stops at yesterday shows a flame of zero. One day is missed sixteen days back,
    /// because a seed where nothing is ever missed is a seed nobody believes.
    /// </para>
    /// <para>
    /// Today is deliberately left half done. "Tømme oppvaskmaskinen" and "Dekke bordet" are still
    /// open, so the board a developer lands on has something to press rather than a row of ticks.
    /// </para>
    /// <para>
    /// Pappa does a little too. Parents do chores — that is the point of a family board — and it also
    /// puts a second name in the payout queue, which is where a queue stops looking like a detail
    /// view of one person.
    /// </para>
    /// </remarks>
    public static readonly IReadOnlyList<SeedCompletion> Completions =
    [
        .. new[] { 17, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0 }
            .Select(daysAgo => new SeedCompletion(Emily, "Pusse tenner", daysAgo)),
        .. new[] { 12, 9, 6, 4, 2, 0 }
            .Select(daysAgo => new SeedCompletion(Emily, "Rydde rommet", daysAgo)),
        .. new[] { 8, 5, 3, 1 }
            .Select(daysAgo => new SeedCompletion(Emily, "Dekke bordet", daysAgo)),
        .. new[] { 16, 13, 10, 8, 6, 3, 1 }
            .Select(daysAgo => new SeedCompletion(Emily, "Tømme oppvaskmaskinen", daysAgo)),

        // Late on purpose. Both of these unlock above level 1, and the replay is chronological, so
        // dating them early would have Emily completing chores the board had not yet shown her —
        // valid, because completing does not re-check the ladder, but a history no board could have
        // produced. "Sortere sokker" lands once she is past level 2, "Støvsuge stua" past level 5.
        .. new[] { 13, 6, 2 }
            .Select(daysAgo => new SeedCompletion(Emily, "Sortere sokker", daysAgo)),
        .. new[] { 4, 1 }
            .Select(daysAgo => new SeedCompletion(Emily, "Støvsuge stua", daysAgo)),
        new(Pappa, "Tømme oppvaskmaskinen", 11),
        new(Pappa, "Tømme oppvaskmaskinen", 4),
        new(Pappa, "Dekke bordet", 7),
    ];

    /// <summary>
    /// The reward catalogue, one of each kind the model knows about.
    /// </summary>
    /// <remarks>
    /// The three kinds priced in the same currency is the part of the design that matters, so all
    /// three are here: a cash-out that the catalogue does not price, three experiences that cost
    /// roughly a week's oppdrag each, and a savings goal that costs about three months of them.
    /// <para>
    /// The LEGO-sett is deliberately far out of reach and reserved for Emily. At 300 kr against the
    /// 105 kr she has earned it renders as a <b>thirty-five-per-cent</b> bar, which is the honest
    /// shape of the only part of this model that teaches anything about money — the weeks of saving.
    /// <para>
    /// ⚠️ This paragraph said <i>"against her 55 kr balance … an eighteen-per-cent bar"</i>, and both
    /// halves were pre-D14. The bar is drawn from <c>MemberStanding.TotalEarned</c>, not from
    /// <c>Owed()</c> — see <c>ShowcaseEntry.ProgressTowards</c>, which exists so that a parent
    /// settling up cannot make a child's savings bar shrink. 55 kr is still the right balance
    /// (105 earned, 25 settled, 25 claimed), so the arithmetic was sound and the quantity was wrong;
    /// that is what made it survive a rename and two readings. The correction is kept visible because
    /// a number is the cheapest kind of claim to check and the easiest to keep believing.
    /// </para>
    /// </para>
    /// </remarks>
    public static readonly IReadOnlyList<SeedReward> Rewards =
    [
        new("Penger i hånda", RewardKind.Cash, 0, 1, null),
        new("Ekstra skjermtid", RewardKind.Experience, 15, 1, null),
        new("Filmkveld med popcorn", RewardKind.Experience, 25, 2, null),
        new("Velge middag på lørdag", RewardKind.Experience, 20, 3, null),
        new("LEGO-sett", RewardKind.SavingsGoal, 300, 5, Emily),
    ];

    /// <summary>
    /// The kitchen book.
    /// </summary>
    /// <remarks>
    /// Six dishes, tagged as a parent would tag them, and enough of them made over the last fortnight
    /// that the balance engine has something to say. It wants ten described dinners before it will
    /// speak with confidence; there are eleven makings below, nine of them dinners.
    /// </remarks>
    public static readonly IReadOnlyList<SeedDish> Dishes =
    [
        new(
            "Fiskegrateng",
            DishKind.Dinner,
            "torsk, makaroni, melk, smør, hvetemel, revet ost, egg",
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.MakesItself,
            Occasion.Everyday),
        new(
            "Taco",
            DishKind.Dinner,
            "kjøttdeig, tacokrydder, lefser, mais, agurk, tomat, revet ost, rømme",
            MainIngredient.Beef,
            DietStyle.NotStated,
            Effort.QuickFix,
            Attention.HandsOn,
            Occasion.Everyday | Occasion.Weekend),
        new(
            "Tomatsuppe med makaroni",
            DishKind.Dinner,
            "tomatsuppepulver, makaroni, vann, litt fløte",
            MainIngredient.None,
            DietStyle.Vegetarian,
            Effort.QuickFix,
            Attention.MakesItself,
            Occasion.Everyday),
        new(
            "Kjøttkaker i brun saus",
            DishKind.Dinner,
            "kjøttdeig, poteter, brun saus, ertestuing, tyttebær",
            MainIngredient.Beef,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday),
        new(
            "Kylling og ris",
            DishKind.Dinner,
            "kyllingfilet, ris, brokkoli, fløte, paprika",
            MainIngredient.Chicken,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday),
        new(
            "Boller",
            DishKind.Baking,
            "hvetemel, gjær, melk, smør, sukker, kardemomme",
            MainIngredient.None,
            DietStyle.Vegetarian,
            Effort.AheadOfTime,
            Attention.HandsOn,
            Occasion.Weekend),
    ];

    /// <summary>
    /// What the household actually made, over the last fortnight.
    /// </summary>
    public static readonly IReadOnlyList<SeedMeal> Makings =
    [
        new("Fiskegrateng", -16),
        new("Taco", -14),
        new("Kjøttkaker i brun saus", -13),
        new("Fiskegrateng", -11),
        new("Tomatsuppe med makaroni", -9),
        new("Kjøttkaker i brun saus", -7),
        new("Boller", -6),
        new("Taco", -5),
        new("Kylling og ris", -4),
        new("Tomatsuppe med makaroni", -3),
        new("Fiskegrateng", -2),
    ];

    /// <summary>
    /// What the household means to make, starting today.
    /// </summary>
    /// <remarks>
    /// A plan is an intention and never becomes a record of a meal, so these are a separate list from
    /// <see cref="Makings"/> on purpose — the same separation the domain enforces.
    /// </remarks>
    public static readonly IReadOnlyList<SeedMeal> Plans =
    [
        new("Taco", 0),
        new("Kylling og ris", 1),
        new("Fiskegrateng", 2),
        new("Kjøttkaker i brun saus", 3),
        new("Tomatsuppe med makaroni", 4),
    ];

    /// <summary>
    /// The lists the household keeps.
    /// </summary>
    /// <remarks>
    /// The groceries list is started by Emily, which is the module's whole argument made concrete:
    /// the person who notices the milk is gone is usually not the person who does the shopping.
    /// </remarks>
    public static readonly IReadOnlyList<SeedList> Lists =
    [
        new(
            "Handleliste",
            ListKind.Groceries,
            Emily,
            [
                new("Melk", "2 l", string.Empty, true),
                new("Grovbrød", "2 stk", string.Empty, true),
                new("Bananer", string.Empty, "de grønne, ikke de brune", false),
                new("Yoghurt", "6 stk", string.Empty, false),
                new("Kaffe", string.Empty, string.Empty, false),
                new("Tannkrem", string.Empty, "den til barn", false),
            ]),
        new(
            "Ting å fikse",
            ListKind.ToFix,
            Pappa,
            [
                new("Skifte lyspære på badet", string.Empty, "E27, den varme", false),
                new("Stramme dørhåndtaket på kjøkkenet", string.Empty, string.Empty, false),
                new("Bytte filter i kjøkkenvifta", string.Empty, string.Empty, true),
            ]),
    ];

    /// <summary>
    /// Emily's two routines, written as if-then plans rather than checklists.
    /// </summary>
    /// <remarks>
    /// Every step's <c>when</c> is the previous step's <c>then</c>, which is what turns a list into a
    /// chain a seven-year-old can follow without being asked what comes next. A seeded routine of
    /// "Step 1, Step 2, Step 3" would render identically and demonstrate none of that.
    /// <para>
    /// Three steps carry a chore link, so the bridge between the two modules is visible on the first
    /// boot: ticking the step also completes the chore, and the chore board knows nothing about it.
    /// The routines are seeded <b>defined but not yet walked through</b> — nothing here rehearses one,
    /// because a plan the household has not actually said out loud together is the honest starting
    /// state and is what the rehearsal prompt exists to point at.
    /// </para>
    /// </remarks>
    public static readonly IReadOnlyList<SeedRoutine> Routines =
    [
        new(
            "Morgenrutine",
            Anchor.NårJegVåkner,
            Emily,
            Weekdays.SchoolDays,
            [
                new("Når jeg våkner", "står jeg opp og trekker fra gardinene", null),
                new("Når gardinene er trukket fra", "pusser jeg tennene", "Pusse tenner"),
                new("Når tennene er pusset", "tar jeg på meg klærne som ligger klare", null),
                new("Når jeg har klærne på", "spiser jeg frokost", null),
                new("Når frokosten er spist", "setter jeg tallerkenen i oppvaskmaskinen", null),
                new("Når tallerkenen står i maskinen", "tar jeg på meg sko og jakke", null),
            ]),
        new(
            "Leggerutine",
            Anchor.FørLeggetid,
            Emily,
            Weekdays.EveryDay,
            [
                new("Når klokka er sju", "rydder jeg rommet mitt", "Rydde rommet"),
                new(
                    "Når rommet er ryddet",
                    "legger jeg klærne i skittentøyskurven",
                    "Legge klærne i skittentøyskurven"),
                new("Når klærne ligger i kurven", "pusser jeg tennene", null),
                new("Når tennene er pusset", "velger jeg en bok", null),
                new("Når boka er valgt", "leser vi sammen i senga", null),
            ]),
    ];

    /// <summary>
    /// What is on the household calendar over the next fortnight.
    /// </summary>
    /// <remarks>
    /// Two repeating activities, two appointments, a birthday, a trip and a weekly reminder — enough
    /// shapes that the agenda, the week view and the ICS feed each have something they alone render:
    /// a recurrence, an all-day entry, an entry owned by nobody in particular.
    /// <para>
    /// "Fotballtrening" is Emily's own and is scheduled <i>by</i> Emily, which is the one case the
    /// module's ownership rule exists to allow — a child writing down her own training is the
    /// calendar working, and it is the only place in the seed a child schedules anything.
    /// </para>
    /// </remarks>
    public static readonly IReadOnlyList<SeedEvent> Events =
    [
        new(
            "Fotballtrening",
            "Ta med drikkeflaske og leggbeskyttere",
            1,
            new TimeOnly(17, 0),
            new TimeOnly(18, 0),
            EventKind.Activity,
            "Grusbanen ved skolen",
            Emily,
            1),
        new(
            "Svømming",
            string.Empty,
            3,
            new TimeOnly(16, 0),
            new TimeOnly(17, 0),
            EventKind.Activity,
            "Svømmehallen",
            Emily,
            1),
        new(
            "Handle til helga",
            string.Empty,
            4,
            null,
            null,
            EventKind.Reminder,
            string.Empty,
            Pappa,
            1),
        new(
            "Tannlege",
            "Husk innkallingen som ligger på kjøkkenbenken",
            6,
            new TimeOnly(14, 30),
            new TimeOnly(15, 0),
            EventKind.Appointment,
            "Tannlegesenteret",
            Emily,
            0),
        new(
            "Foreldremøte",
            string.Empty,
            9,
            new TimeOnly(18, 0),
            new TimeOnly(19, 30),
            EventKind.School,
            "Skolen, klasserom 2B",
            null,
            0),
        new(
            "Bestemors bursdag",
            "Emily vil bake boller til henne",
            12,
            null,
            null,
            EventKind.Birthday,
            "Hos bestemor",
            null,
            0),
        new(
            "Hyttetur",
            string.Empty,
            16,
            null,
            null,
            EventKind.Trip,
            "Hytta på Sjusjøen",
            null,
            0),
    ];

    /// <summary>
    /// Adult work the household has written down. Pointedly not chores.
    /// </summary>
    /// <remarks>
    /// Nothing here unlocks at a level, pays anything or touches a member's standing, and having one
    /// of each shape in the seed — dated and owned, dated and unowned, neither — is what makes that
    /// visible next to the chore board rather than only true in the model.
    /// </remarks>
    public static readonly IReadOnlyList<SeedTask> Tasks =
    [
        new("Ring rørleggeren", "Spør etter Kjell, ikke sentralbordet", 2, Pappa),
        new("Bestille dekkskift", string.Empty, 9, null),
        new("Fikse lekkasjen under vasken", "Dryppet begynte i helga", null, Mamma),
        new("Melde Emily på svømming", "Påmelding stenger snart", 5, Mamma),
    ];
}
