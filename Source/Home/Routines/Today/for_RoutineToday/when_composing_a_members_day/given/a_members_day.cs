#if DEBUG
using Home.Chores;
using Home.Routines.Catalog;
using Home.Routines.CompleteStep;
using Home.Routines.Progress;

namespace Home.Routines.Today.for_RoutineToday.when_composing_a_members_day.given;

// RoutineToday.Compose is pure and public precisely so the composition can be specified without a
// read-model store standing in the way — the ordering and the "which step is next" rule are the two
// things in this module most worth pinning, and neither of them needs a database to be wrong.
public abstract class a_members_day : Specification
{
    protected readonly MemberId Emily = MemberId.New();
    protected readonly RoutineId Morning = RoutineId.New();
    protected readonly StepId GetDressed = StepId.New();
    protected readonly StepId EatBreakfast = StepId.New();
    protected readonly StepId BrushTeeth = StepId.New();

    /// <summary>A Wednesday, so a school-days mask includes it and a weekend mask does not.</summary>
    protected readonly DateOnly Wednesday = new(2026, 3, 11);

    protected Routine TheMorningRoutine(params RoutineStep[] steps) =>
        new(Morning, "Morgenrutinen", Anchor.NårJegVåkner, Emily, Weekdays.SchoolDays, steps);

    protected static RoutineStep Step(StepId stepId, string when, string then, int position) =>
        new(stepId, when, then, ChoreId.NotSet, position);

    protected RoutineStep[] TheThreeSteps() =>
        [
            Step(GetDressed, "Når jeg står opp,", "så tar jeg på meg klær.", 0),
            Step(EatBreakfast, "Når jeg er kledd,", "så spiser jeg frokost.", 1),
            Step(BrushTeeth, "Når jeg har spist,", "så pusser jeg tenner.", 2)
        ];

    protected MemberRoutineLog TheLogWith(params StepId[] ticked) =>
        new(
            Emily,
            [
                .. ticked.Select(stepId => new RoutineStepDone(
                    StepCompletionId.New(),
                    Morning,
                    stepId,
                    "så gjorde jeg det.",
                    Wednesday))
            ]);
}
#endif
