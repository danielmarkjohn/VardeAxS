#if DEBUG
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Chores.Amend.for_MemberStanding.when_a_chore_is_repriced_after_it_was_done;

// ⚠ The spec the Amend slice exists to make provable, and the reason it is written as a projection
// spec rather than a command spec.
//
// The rule is that re-pricing a chore must never rewrite what a member was told she had earned. A
// command spec can only show that the amendment appends one event on the chore's stream; it cannot
// show what a member's totals say afterwards. This drives MemberStanding directly, so it asserts the
// number a parent actually owes.
//
// The chore is done for 10 kr on Saturday and re-priced to 20 kr the following week. MemberStanding
// is fed both — the completion on Emily's stream, the amendment on the chore's — and must still read
// 10. It is fed the amendment on purpose, rather than being spared it: this is the one spec whose
// whole point is that a ChoreAmended reaching a member-facing projection changes nothing there. It
// goes red if anybody ever teaches MemberStanding to listen to the chore's stream, which is exactly
// the "helpful" fix somebody will one day reach for on the grounds that the totals look stale.
public class and_what_the_member_was_told_she_earned_stays_what_it_was : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _theCar = ChoreId.New();
    readonly CompletionId _completion = CompletionId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberStanding> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because()
    {
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new ChoreCompleted(
                    _completion,
                    _theCar,
                    "Vaske bilen",
                    ChoreKind.Oppdrag,
                    _saturday,
                    new ExperiencePoints(35),
                    new RewardAmount(10),
                    Level.Start));

        await _scenario.Given
            .ForEventSource(_theCar)
            .Events(new ChoreAmended(
                "Vaske bilen",
                Level.Start,
                new RewardAmount(20),
                new ExperiencePoints(70),
                Weekdays.Weekend,
                MemberId.NotSet,
                IsSharedWork: true));
    }

    [Fact] void should_still_owe_the_ten_kroner_the_chore_paid_that_day() =>
        Assert.Equal(10, _scenario.Instance!.TotalEarned.Value);

    // The same rule about experience, and it is the half that decides a level. A re-price that
    // reached back here would move Emily up or down a ladder she had already climbed.
    [Fact] void should_still_hold_the_experience_the_chore_gave_that_day() =>
        Assert.Equal(35, _scenario.Instance!.TotalExperience.Value);

    [Fact] void should_still_owe_the_member_what_it_owed_before_the_reprice() =>
        Assert.Equal(10, _scenario.Instance!.Owed().Value);
}
#endif
