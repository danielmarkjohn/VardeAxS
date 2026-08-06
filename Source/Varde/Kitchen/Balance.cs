namespace Varde.Kitchen;

/// <summary>
/// The handful of things the balance engine reasons about.
/// </summary>
/// <remarks>
/// Deliberately a smaller vocabulary than the registry can tag. The registry knows about lamb; there
/// is no useful thing to say to a household about lamb. Keeping the engine's subjects separate from
/// <see cref="MainIngredient"/> is what stops every new tag turning into a new thing the app has an
/// opinion about.
/// </remarks>
public enum BalanceSubject
{
    /// <summary>Unset — never valid on an observation.</summary>
    None = 0,

    /// <summary>Torsk, sei, hyse and the rest. The one the household actively wants more of.</summary>
    WhiteFish = 1,

    /// <summary>Laks, makrell, sild.</summary>
    OilyFish = 2,

    /// <summary>Anything that walked.</summary>
    Meat = 3,

    /// <summary>A dinner confirmed free of meat and fish. Never inferred from an untagged dish.</summary>
    Vegetarian = 4,
}

/// <summary>
/// What was noticed.
/// </summary>
/// <remarks>
/// Named for what is true, not for what the household should have done. There is no
/// <c>TooMuch</c> and no <c>Missing</c>: <see cref="PlentyOfLately"/> and
/// <see cref="NotForAWhile"/> say the same thing without the verdict attached.
/// </remarks>
public enum ObservationKind
{
    /// <summary>Unset — never valid on an observation.</summary>
    None = 0,

    /// <summary>There has been a run of this subject in the last few days.</summary>
    PlentyOfLately = 1,

    /// <summary>The week is well under way and this subject has not appeared in it yet.</summary>
    NoneYetThisWeek = 2,

    /// <summary>It has been a long time since this subject appeared at all.</summary>
    NotForAWhile = 3,
}

/// <summary>
/// How firmly an observation is meant.
/// </summary>
/// <remarks>
/// <b>This is a hard constraint on the module, not a naming preference, and it must not be
/// escalated.</b> The app's design principles forbid anything punitive: nothing decreases, nothing
/// is scored, nothing is graded, and nothing tells a family it failed
/// (<c>Planning/design/UX.md</c> §6.5, <c>README</c> "the negative space"). These nudges are the
/// single place in the codebase where the app comments on the household's own behaviour, which makes
/// them the one place that could quietly break that promise.
/// <para>
/// So the ladder stops at <see cref="Suggestion"/>. There is deliberately no <c>Warning</c>, no
/// <c>Alert</c>, no <c>Violation</c> and no severity number — adding one is not a small change to an
/// enum, it is a change to what the app is. A family eating meat six days running has not done
/// anything wrong, and an app that implies otherwise gets muted inside a fortnight, taking the
/// useful noticing with it.
/// </para>
/// </remarks>
public enum ObservationTone
{
    /// <summary>Unset — never valid on an observation.</summary>
    None = 0,

    /// <summary>
    /// Simply noticing something true. Carries no proposal and asks for nothing.
    /// </summary>
    Observation = 1,

    /// <summary>
    /// Noticing, and gently proposing something — but only where there is still time to act on it.
    /// A suggestion about a week that is already over is a report card, and this app does not issue
    /// those.
    /// </summary>
    Suggestion = 2,
}

/// <summary>
/// One dinner the household actually had.
/// </summary>
/// <remarks>
/// The engine's only input, and the reason the plan/reality split is enforced by the type system
/// rather than by a filter. There is no way to construct one of these from a plan: they are built
/// from <c>Making</c> rows, so an intention that never became dinner cannot reach a rule.
/// <para>
/// The tags are the dish's <i>current</i> tags rather than the ones it had on the night. That is
/// deliberate — see the module brief: a dish's tags are a description that gets filled in over time,
/// not a promise made to anyone, so correcting them corrects the history too.
/// </para>
/// </remarks>
/// <param name="On">The household-local date it was eaten on.</param>
/// <param name="MainIngredients">What the dish is built on, as tagged today.</param>
/// <param name="Diet">Whether it is a confirmed meat-free dish, as tagged today.</param>
public record EatenDinner(DateOnly On, MainIngredient MainIngredients, DietStyle Diet);

/// <summary>
/// Something the engine noticed about how the household has been eating.
/// </summary>
/// <remarks>
/// Structure, never a sentence. Rendering and translation belong to the frontend and to
/// <c>Resources/KitchenMessages.resx</c> — an engine that returned "you've had a lot of meat this
/// week" would be an engine that decides the tone in the one place the tone matters most, and it
/// would do it in English.
/// </remarks>
/// <param name="Kind">What was noticed.</param>
/// <param name="Tone">How firmly it is meant.</param>
/// <param name="Subject">What it is about.</param>
/// <param name="Count">
/// How many dinners the rule counted in the window it looked at. Zero where the rule is about a gap.
/// </param>
/// <param name="Weeks">
/// Whole weeks since the subject was last on the table. Zero where the rule is about a run.
/// </param>
public record BalanceObservation(
    ObservationKind Kind,
    ObservationTone Tone,
    BalanceSubject Subject,
    int Count,
    int Weeks);

/// <summary>
/// Reads what the household actually ate and notices patterns worth mentioning.
/// </summary>
/// <remarks>
/// Pure arithmetic over a list of dinners and a date, with no dependencies, so it is specified
/// directly rather than through the event store — the same treatment as
/// <see cref="Progression.Levelling"/>, and for the same reason: this is where all the interesting
/// judgement lives and it should be provable without a database.
/// <para>
/// Every threshold below is a constant with its reasoning attached, because every one of them is a
/// product decision rather than a technical one. The governing constraint on all of them is that
/// <b>an ordinary week must be silent.</b> An app that comments on a normal Tuesday is wallpaper
/// within a fortnight, and wallpaper cannot tell you anything when it matters.
/// </para>
/// <para>
/// The tone ceiling in <see cref="ObservationTone"/> is part of this class's contract. Read it
/// before adding a rule.
/// </para>
/// </remarks>
public static class Balance
{
    /// <summary>
    /// How many days back "lately" reaches.
    /// </summary>
    /// <remarks>
    /// A rolling seven days rather than the calendar week, deliberately. A run of meat that started
    /// on Friday is the same run on Tuesday, and a rule anchored to Monday would forget it overnight
    /// at exactly the point it became worth mentioning.
    /// </remarks>
    public const int RecentWindowDays = 7;

    /// <summary>
    /// How many meat dinners in <see cref="RecentWindowDays"/> before it is worth noticing.
    /// </summary>
    /// <remarks>
    /// A balanced Norwegian week runs to roughly two fish dinners, one or two meat-free ones, and
    /// three or four with meat. A threshold of four therefore fires on a perfectly ordinary week,
    /// which is the failure this whole feature has to avoid. Five out of seven means fish and
    /// meat-free together got at most two — a run the household would recognise if it were pointed
    /// out, which is the only test that matters here.
    /// </remarks>
    public const int MeatDinnersBeforeNoticing = 5;

    /// <summary>
    /// How many white-fish dinners a week is aiming at.
    /// </summary>
    /// <remarks>
    /// The owner's ask, taken literally: "you should have white fish at least once this week".
    /// </remarks>
    public const int WhiteFishPerWeek = 1;

    /// <summary>
    /// The first day of the week the weekly target is mentioned on, Monday being one.
    /// </summary>
    /// <remarks>
    /// Wednesday. On Monday, "no white fish yet this week" is trivially true of every household
    /// alive and reads as nagging about a week that has barely started. By Wednesday it is
    /// information.
    /// </remarks>
    public const int FirstDayForWeeklyTarget = 3;

    /// <summary>
    /// The last day of the week the weekly target is mentioned on, Monday being one.
    /// </summary>
    /// <remarks>
    /// Saturday. On Sunday the week is over, and telling a household what it did not manage is a
    /// report card rather than a suggestion — which is precisely the line
    /// <see cref="ObservationTone"/> exists to hold.
    /// </remarks>
    public const int LastDayForWeeklyTarget = 6;

    /// <summary>
    /// Whole weeks without white fish before it is worth mentioning.
    /// </summary>
    /// <remarks>
    /// Three weeks without white fish is a run of busy weeks and says nothing. Four is a month, and
    /// a month is the shortest span a family recognises as "we have stopped doing that".
    /// </remarks>
    public const int WeeksWithoutWhiteFishBeforeNoticing = 4;

    /// <summary>
    /// Whole weeks without a meat-free dinner before it is worth mentioning.
    /// </summary>
    /// <remarks>
    /// Shorter than the fish gap on purpose. Meat-free is the habit that decays quietly rather than
    /// dramatically, and it is the one the owner wanted encouraged — encouraged being the operative
    /// word, which is why it arrives as a suggestion and never as a count of what was missed.
    /// </remarks>
    public const int WeeksWithoutVegetarianBeforeNoticing = 3;

    /// <summary>
    /// How many tagged dinners must be on record before the engine says anything at all.
    /// </summary>
    /// <remarks>
    /// The most important number here. Without a floor, a household's first week is greeted by three
    /// things it has apparently not eaten — statements about the app being new, dressed up as
    /// statements about the family.
    /// <para>
    /// It counts <i>tagged</i> dinners only. A dinner nobody described is evidence of nothing, and
    /// ten untagged dinners must not unlock an engine that has been told nothing.
    /// </para>
    /// </remarks>
    public const int TaggedDinnersBeforeNoticing = 10;

    /// <summary>
    /// The subjects worth keeping in rotation, and how long an absence has to run first.
    /// </summary>
    /// <remarks>
    /// Two entries, and the restraint is the design. Oily fish has a tag but no absence rule: adding
    /// one doubles the fish traffic for a household already being told about white fish, and the
    /// honest thing is to see whether the first nudge is welcome before shipping a second.
    /// </remarks>
    static readonly (BalanceSubject Subject, int Weeks)[] _absenceRules =
    [
        (BalanceSubject.WhiteFish, WeeksWithoutWhiteFishBeforeNoticing),
        (BalanceSubject.Vegetarian, WeeksWithoutVegetarianBeforeNoticing),
    ];

    /// <summary>
    /// What is worth noticing about how the household has been eating.
    /// </summary>
    /// <param name="dinners">Every dinner actually eaten, in any order. Plans are not dinners.</param>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>
    /// The observations that hold right now, in a stable order, and nothing at all in an ordinary
    /// week.
    /// </returns>
    public static IEnumerable<BalanceObservation> Observe(IEnumerable<EatenDinner> dinners, DateOnly today)
    {
        // Only tagged dinners, and only ones that have happened. A dinner nobody described says
        // nothing about the household, and the "not for a while" rules would otherwise measure
        // gaps between things the app was never told about.
        var known = dinners
            .Where(dinner => dinner.On <= today && IsDescribed(dinner))
            .OrderBy(dinner => dinner.On)
            .ToList();

        if (known.Count < TaggedDinnersBeforeNoticing)
        {
            return [];
        }

        var observations = new List<BalanceObservation>();
        AddRunObservations(observations, known, today);
        AddWeeklyTargetObservations(observations, known, today);
        AddAbsenceObservations(observations, known, today);

        return
        [
            .. observations
                .OrderBy(observation => observation.Kind)
                .ThenBy(observation => observation.Subject)
        ];
    }

    /// <summary>
    /// The Monday of the week a date falls in.
    /// </summary>
    /// <param name="date">The date to place.</param>
    /// <returns>The Monday on or before it.</returns>
    /// <remarks>
    /// Monday-start, because that is the week a Norwegian household plans in — and because a
    /// Sunday-start week would put Saturday and Sunday in different weeks, which is where most of
    /// the cooking happens.
    /// </remarks>
    public static DateOnly StartOfWeek(DateOnly date) => date.AddDays(-(DayOfWeekNumber(date) - 1));

    /// <summary>
    /// The day of the week as a number, Monday being one and Sunday seven.
    /// </summary>
    /// <param name="date">The date to number.</param>
    /// <returns>A number from one to seven.</returns>
    public static int DayOfWeekNumber(DateOnly date) => (((int)date.DayOfWeek + 6) % 7) + 1;

    /// <summary>
    /// Whether anything at all is known about what a dinner was made of.
    /// </summary>
    /// <param name="dinner">The dinner to test.</param>
    /// <returns>True when it carries a protein or a confirmed diet.</returns>
    /// <remarks>
    /// The gate everything else stands behind. An undescribed dinner is evidence of nothing: it must
    /// not count towards <see cref="TaggedDinnersBeforeNoticing"/>, and it must not be mistaken for a
    /// meat-free one just because no protein is recorded against it.
    /// </remarks>
    public static bool IsDescribed(EatenDinner dinner) =>
        dinner.MainIngredients != MainIngredient.None || dinner.Diet != DietStyle.NotStated;

    static bool Is(EatenDinner dinner, BalanceSubject subject) => subject switch
    {
        BalanceSubject.WhiteFish => dinner.MainIngredients.Includes(MainIngredient.WhiteFish),
        BalanceSubject.OilyFish => dinner.MainIngredients.Includes(MainIngredient.OilyFish),
        BalanceSubject.Meat => dinner.MainIngredients.Includes(MainIngredient.Meat),
        BalanceSubject.Vegetarian => dinner.Diet >= DietStyle.Vegetarian,
        _ => false,
    };

    static void AddRunObservations(List<BalanceObservation> observations, List<EatenDinner> known, DateOnly today)
    {
        var from = today.AddDays(-(RecentWindowDays - 1));
        var meat = known.Count(dinner => dinner.On >= from && Is(dinner, BalanceSubject.Meat));

        if (meat >= MeatDinnersBeforeNoticing)
        {
            // An Observation rather than a Suggestion: it states what has been on the table and asks
            // for nothing. What to do about it — if anything — is the household's business, and the
            // frontend is where "kanskje noe vegetarisk?" belongs if it belongs anywhere.
            observations.Add(new BalanceObservation(
                ObservationKind.PlentyOfLately,
                ObservationTone.Observation,
                BalanceSubject.Meat,
                meat,
                0));
        }
    }

    static void AddWeeklyTargetObservations(
        List<BalanceObservation> observations,
        List<EatenDinner> known,
        DateOnly today)
    {
        var day = DayOfWeekNumber(today);
        if (day < FirstDayForWeeklyTarget || day > LastDayForWeeklyTarget)
        {
            return;
        }

        var monday = StartOfWeek(today);
        var whiteFish = known.Count(dinner =>
            dinner.On >= monday && dinner.On <= today && Is(dinner, BalanceSubject.WhiteFish));

        if (whiteFish < WhiteFishPerWeek)
        {
            observations.Add(new BalanceObservation(
                ObservationKind.NoneYetThisWeek,
                ObservationTone.Suggestion,
                BalanceSubject.WhiteFish,
                whiteFish,
                0));
        }
    }

    static void AddAbsenceObservations(
        List<BalanceObservation> observations,
        List<EatenDinner> known,
        DateOnly today)
    {
        foreach (var (subject, threshold) in _absenceRules)
        {
            var weeks = WeeksSince(known, subject, today);
            if (weeks >= threshold)
            {
                observations.Add(new BalanceObservation(
                    ObservationKind.NotForAWhile,
                    ObservationTone.Suggestion,
                    subject,
                    0,
                    weeks));
            }
        }
    }

    static int WeeksSince(List<EatenDinner> known, BalanceSubject subject, DateOnly today)
    {
        // A subject that has never been recorded is measured from the first dinner the app was told
        // about, not from the beginning of time. It reports "four weeks" only once four weeks of
        // history exist to say it about — otherwise a household that has never had white fish would
        // be told so on its first day, in a number it could not interpret.
        var last = known.LastOrDefault(dinner => Is(dinner, subject))?.On ?? known[0].On;
        return (today.DayNumber - last.DayNumber) / 7;
    }
}
