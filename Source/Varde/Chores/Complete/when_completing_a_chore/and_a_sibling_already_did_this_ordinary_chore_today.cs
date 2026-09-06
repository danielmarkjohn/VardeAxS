#if DEBUG
using Varde.Chores.Define;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;

using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

// Two members, one chore, one day — and both are meant to be paid. "Re sengen" is everybody's job
// individually, so a sibling having made her own bed says nothing about whether Oliver has made his.
// This is the default and the overwhelmingly common case.
//
// The regression guard for the shared-work rule leaking into the default. Byte for byte the same
// setup as and_a_sibling_already_did_this_shared_chore_today except for IsSharedWork, so the pair
// isolates the flag and nothing else: if the new rule ever stopped consulting it, this spec is what
// goes red, and what it would be catching is a household of two children paid half what it earned
// with nothing on the board to explain why.
//
// ⚠️ The sibling's completion is seeded onto the CHORE's stream rather than hers, for the harness
// reason set out in full in the shared-chore spec. Read that note before changing this one.
public class and_a_sibling_already_did_this_ordinary_chore_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _oliver = MemberId.New();
    readonly ChoreId _makeTheBed = ChoreId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_oliver, MemberRole.Child).WithToday(_today);
        _scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());

        _scenario.Given.ForEventSource(_oliver).Events(
            new MemberJoinedHousehold("Oliver", "bear", MemberRole.Child, "hashed:1234"));

        _scenario.Given.ForEventSource(_makeTheBed).Events(
            new ChoreDefined(
                "Re sengen",
                ChoreKind.Oppdrag,
                Level.Start,
                new RewardAmount(15),
                new ExperiencePoints(35),
                Weekdays.EveryDay,
                MemberId.NotSet,
                IsSharedWork: false),
            new ChoreCompleted(
                CompletionId.New(),
                _makeTheBed,
                "Re sengen",
                ChoreKind.Oppdrag,
                _today,
                new ExperiencePoints(35),
                new RewardAmount(15),
                Level.Start));
    }

    async Task Because() => _result = await _scenario.Execute(new CompleteChore(_oliver, _makeTheBed));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_pay_him_for_his_own_bed() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreCompleted>(
            _oliver,
            @event =>
                @event.CompletionId.Value != Guid.Empty &&
                @event.ChoreId == _makeTheBed &&
                @event.Title.Value == "Re sengen" &&
                @event.Kind == ChoreKind.Oppdrag &&
                @event.CompletedOn == _today &&
                @event.ExperienceAwarded.Value == 35 &&
                @event.RewardAwarded.Value == 15 &&
                @event.LevelAtCompletion.Value == 1);

    [Fact] async Task should_append_nothing_besides_the_completion() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
