using System.Security.Claims;
using Cratis.Arc.Authorization;
using Cratis.Arc.Commands;
using Cratis.Chronicle;
using Cratis.Chronicle.ReadModels;
using Cratis.Chronicle.Registrations;
using Microsoft.AspNetCore.Authentication.Cookies;
using Varde.Calendar;
using Varde.Chores;
using Varde.Chores.Catalog;
using Varde.Household.Members.Listing;
using Varde.Identity;
using Varde.Kitchen;
using Varde.Kitchen.Registry;
using Varde.Planning;
using Varde.Planning.Lists.Detail;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards;
using Varde.Rewards.Catalog;
using Varde.Routines;
using Varde.Routines.Catalog;
using AddListItem = Varde.Planning.Lists.AddItem.AddItem;
using AddMember = Varde.Household.Members.Add.Add;
using AddRoutineStep = Varde.Routines.AddStep.AddStep;
using AddTask = Varde.Planning.Tasks.Add.Add;
using ClaimReward = Varde.Rewards.Claim.Claim;
using CompleteChore = Varde.Chores.Complete.Complete;
using DefineChore = Varde.Chores.Define.Define;
using DefineRoutine = Varde.Routines.Define.Define;
using MakeDish = Varde.Kitchen.Make.Make;
using OfferReward = Varde.Rewards.Catalog.Offer.Offer;
using PayOutReward = Varde.Rewards.PayOut.PayOut;
using PlanMeal = Varde.Kitchen.Plan.Plan;
using RegisterDish = Varde.Kitchen.Register.Register;
using ScheduleEvent = Varde.Calendar.Events.Schedule.Schedule;
using StartList = Varde.Planning.Lists.Start.Start;
using TickListItem = Varde.Planning.Lists.TickItem.TickItem;

namespace Varde.Development;

/// <summary>
/// Fills an empty event store with a plausible Norwegian household, so a first run of Varde opens
/// on a board somebody can actually use.
/// </summary>
/// <param name="environment">Confirms this is Development, as a second gate behind the registration.</param>
/// <param name="pipeline">Executes the commands the seed is made of.</param>
/// <param name="systemExecution">Establishes the principal a <c>[Roles]</c>-gated command is authorized against.</param>
/// <param name="httpContextAccessor">Carries the acting member to <see cref="IMemberSession"/>.</param>
/// <param name="scopeFactory">Opens a scope per read-model poll.</param>
/// <param name="clock">Supplies the real today the back-dated history is measured from.</param>
/// <param name="logger">Where the seed reports what it did.</param>
/// <remarks>
/// A brand new Varde boots into a household with no members. Nobody can sign in, so nothing can be
/// exercised, so the first thing anyone has to do is hand-POST commands at an API to see a single
/// screen. This closes that gap — and closes it with data shaped like the thing the app is for,
/// because a seed of "Member 1, Chore A" demonstrates that the plumbing works and nothing else.
/// <para>
/// <b>Everything here goes through <see cref="ICommandPipeline"/>.</b> Appending events directly
/// would be shorter and would be wrong: the validators, the uniqueness constraints and the
/// plikt/oppdrag invariant are what make the seeded state a state the domain could actually reach.
/// A seed that skips them can quietly produce a household no running app would ever have produced,
/// and then every screen built against it is built against a lie. The price is that the seeder has
/// to do what a request does — supply a principal, wait for the projections it reads — and that is
/// most of what this file is.
/// </para>
/// <para>
/// It runs as a <see cref="BackgroundService"/> rather than a startup call so a slow or absent
/// Chronicle delays the seed rather than the app. It is idempotent: if the household already has a
/// member, it does nothing at all.
/// </para>
/// </remarks>
sealed class HouseholdSeeder(
    IHostEnvironment environment,
    ICommandPipeline pipeline,
    ISystemExecution systemExecution,
    IHttpContextAccessor httpContextAccessor,
    IServiceScopeFactory scopeFactory,
    IHouseholdClock clock,
    ILogger<HouseholdSeeder> logger) : BackgroundService
{
    /// <summary>How long to wait for Chronicle artifact registration before giving up on seeding.</summary>
    static readonly TimeSpan _registrationTimeout = TimeSpan.FromMinutes(2);

    /// <summary>How long to wait for one projection to catch up before giving up on seeding.</summary>
    static readonly TimeSpan _readModelTimeout = TimeSpan.FromSeconds(30);

    /// <summary>How often to re-ask while waiting for anything.</summary>
    static readonly TimeSpan _pollInterval = TimeSpan.FromMilliseconds(150);

    /// <inheritdoc/>
    /// <remarks>
    /// Nothing is allowed to escape. A <see cref="BackgroundService"/> that throws stops the host by
    /// default, and a development convenience that takes the app down when it cannot do its job is
    /// worse than no development convenience — the developer wanted the app, not the seed.
    /// </remarks>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // The registration in DevelopmentSeeding never happens outside Development, so reaching this
        // line at all already means Development. Asserting it again is cheap, and it means the class
        // is safe even if some future composition root registers it directly.
        if (!environment.IsDevelopment())
        {
            return;
        }

        try
        {
            await Seed(stoppingToken);
        }
        catch (OperationCanceledException)
        {
            // The host is shutting down mid-seed. Not a failure, and not worth a stack trace.
        }
        catch (Exception exception)
        {
            SeedingLogMessages.Failed(logger, exception);
        }
    }

    async Task Seed(CancellationToken cancellationToken)
    {
        await WaitForChronicle(cancellationToken);

        if (await IsAlreadySeeded(cancellationToken))
        {
            SeedingLogMessages.AlreadySeeded(logger);
            return;
        }

        SeedingLogMessages.Starting(logger);

        var today = clock.Today();
        var members = await SeedMembers(cancellationToken);
        var chores = await SeedChores(members, cancellationToken);
        var rewards = await SeedRewards(members, cancellationToken);

        await SeedHistory(members, chores, today, cancellationToken);
        await SeedLedger(members, rewards, cancellationToken);
        await SeedKitchen(members, today, cancellationToken);
        await SeedPlanning(members, today, cancellationToken);
        await SeedCalendar(members, today, cancellationToken);
        await SeedRoutines(members, chores, cancellationToken);

        SeedingLogMessages.Finished(
            logger,
            members.Count,
            chores.Count,
            rewards.Count,
            SeedContent.Completions.Count,
            SeedContent.DevelopmentPin);
    }

    /// <summary>
    /// Waits until Chronicle has registered the member projection the seed reads first.
    /// </summary>
    /// <param name="cancellationToken">Cancels the wait when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <exception cref="SeedingTimedOut">Thrown when registration does not produce a usable member projection.</exception>
    /// <remarks>
    /// <c>Connection.Lifecycle.IsConnected</c> becomes true before connected handlers finish, and
    /// <c>RegisterAll</c> is one of those handlers. Reading in that window returns an empty member
    /// projection rather than an error, which can make an existing household look unseeded.
    /// <c>IEventStore.Registration</c> is the later signal and the member artifact is checked
    /// specifically so an unrelated broken projection does not block this development convenience.
    /// </remarks>
    async Task WaitForChronicle(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var eventStore = scope.ServiceProvider.GetRequiredService<IEventStore>();

        RegistrationOutcome registration;
        try
        {
            registration = await eventStore
                .WaitForRegistration(_registrationTimeout)
                .WaitAsync(cancellationToken);
        }
        catch (OperationCanceledException exception) when (!cancellationToken.IsCancellationRequested)
        {
            throw new SeedingTimedOut("Chronicle to register the member projection", exception);
        }

        var member = registration.Artifacts.FirstOrDefault(
            artifact => artifact.ArtifactType == typeof(Member))
            ?? throw new SeedingTimedOut("Chronicle to register the member projection");

        if (member.Failure is not null)
        {
            throw new SeedingTimedOut("Chronicle to register the member projection", member.Failure);
        }
    }

    /// <summary>
    /// Decides whether there is anything to do.
    /// </summary>
    /// <param name="cancellationToken">Cancels the check when the host shuts down.</param>
    /// <returns>True when the household already has a member.</returns>
    /// <exception cref="SeedingTimedOut">Thrown when the member listing never becomes readable.</exception>
    /// <remarks>
    /// "Any member exists" rather than "any event exists", because a member is the thing the seed is
    /// for and the thing whose absence blocks a first run. Read through
    /// <see cref="IReadModels.GetInstances{TReadModel}"/>, which builds the instances by applying the
    /// events rather than reading whatever the materialized store has caught up to — so a re-run
    /// immediately after a restart cannot mistake projection lag for an empty household and seed a
    /// second family on top of the first.
    /// </remarks>
    async Task<bool> IsAlreadySeeded(CancellationToken cancellationToken)
    {
        var deadline = DateTimeOffset.UtcNow + _readModelTimeout;

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                using var scope = scopeFactory.CreateScope();
                var readModels = scope.ServiceProvider.GetRequiredService<IReadModels>();
                return (await readModels.GetInstances<Member>()).Any();
            }
            catch (Exception exception)
            {
                // The kernel registers the declared read models as it connects, so asking too early
                // is a normal transient failure rather than a reason to give up.
                SeedingLogMessages.StillWaiting(logger, "the member listing", exception);
            }

            if (DateTimeOffset.UtcNow > deadline)
            {
                throw new SeedingTimedOut("the member listing");
            }

            await Task.Delay(_pollInterval, cancellationToken);
        }
    }

    /// <summary>
    /// Puts the three people in the household.
    /// </summary>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>The member id each seeded name ended up with.</returns>
    async Task<IReadOnlyDictionary<string, MemberId>> SeedMembers(CancellationToken cancellationToken)
    {
        var members = new Dictionary<string, MemberId>(StringComparer.Ordinal);

        foreach (var member in SeedContent.Members)
        {
            // The very first Add is the bootstrap problem in miniature: the command demands an
            // administrator and there is not one yet. A synthetic system actor carries exactly that
            // one command; every later one runs as the administrator who now really exists, so the
            // synthetic principal never touches anything it did not have to.
            using (members.Count == 0
                ? systemExecution.AsSystem(nameof(MemberRole.Administrator))
                : ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
            {
                members[member.Name] = await Execute<MemberId>(
                    new AddMember(member.Name, member.Avatar, member.Role, SeedContent.DevelopmentPin),
                    cancellationToken);
            }
        }

        // Completing a chore requires the member's standing. The completion log is deliberately
        // absent until the first completion: Chronicle does not persist an untouched child
        // collection, and CompleteValidator treats that absence as an empty history.
        foreach (var (name, id) in members)
        {
            await AwaitReadModel<MemberStanding>(
                $"{name}'s standing",
                readModels => ById<MemberStanding>(readModels, id.Value.ToString()),
                cancellationToken);
        }

        return members;
    }

    /// <summary>
    /// Puts the chores on the board, spread across the unlock ladder.
    /// </summary>
    /// <param name="members">The seeded members, for the ones a chore is assigned to.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>The chore id each seeded title ended up with.</returns>
    async Task<IReadOnlyDictionary<string, ChoreId>> SeedChores(
        IReadOnlyDictionary<string, MemberId> members,
        CancellationToken cancellationToken)
    {
        var chores = new Dictionary<string, ChoreId>(StringComparer.Ordinal);

        using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
        {
            foreach (var chore in SeedContent.Chores)
            {
                chores[chore.Title] = await Execute<ChoreId>(
                    new DefineChore(
                        chore.Title,
                        chore.Kind,
                        new Level(chore.UnlocksAt),
                        new RewardAmount(chore.Reward),
                        new ExperiencePoints(chore.Experience),
                        chore.Schedule,
                        chore.AssignedTo is null ? MemberId.NotSet : members[chore.AssignedTo],
                        chore.IsSharedWork),
                    cancellationToken);
            }
        }

        // Completing a chore reads its definition by id and rejects the command when it is not there
        // yet, so the history below cannot start until every definition has landed.
        foreach (var (title, id) in chores)
        {
            await AwaitReadModel<ChoreDefinition>(
                $"the definition of \"{title}\"",
                readModels => ById<ChoreDefinition>(readModels, id.Value.ToString()),
                cancellationToken);
        }

        return chores;
    }

    /// <summary>
    /// Puts the reward catalogue up, with one of each kind the model knows about.
    /// </summary>
    /// <param name="members">The seeded members, for the one a reward is reserved for.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>The reward id each seeded title ended up with.</returns>
    async Task<IReadOnlyDictionary<string, RewardId>> SeedRewards(
        IReadOnlyDictionary<string, MemberId> members,
        CancellationToken cancellationToken)
    {
        var rewards = new Dictionary<string, RewardId>(StringComparer.Ordinal);

        using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
        {
            foreach (var reward in SeedContent.Rewards)
            {
                rewards[reward.Title] = await Execute<RewardId>(
                    new OfferReward(
                        reward.Title,
                        reward.Kind,
                        new RewardAmount(reward.Price),
                        new Level(reward.UnlocksAt),
                        reward.AvailableTo is null ? MemberId.NotSet : members[reward.AvailableTo]),
                    cancellationToken);
            }
        }

        foreach (var (title, id) in rewards)
        {
            await AwaitReadModel<RewardOffering>(
                $"the offering of \"{title}\"",
                readModels => ById<RewardOffering>(readModels, id.Value.ToString()),
                cancellationToken);
        }

        return rewards;
    }

    /// <summary>
    /// Replays two and a half weeks of chores, one day at a time.
    /// </summary>
    /// <param name="members">The seeded members.</param>
    /// <param name="chores">The seeded chores.</param>
    /// <param name="today">The real day the history is counted back from.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// The two things that make this a real history rather than a decorated one:
    /// <para>
    /// The household clock is pinned to the day being replayed, so the date on every
    /// <c>ChoreCompleted</c> is the one the domain chose — and the "already done today" rule is
    /// applied against that same day, exactly as it would have been at the time.
    /// </para>
    /// <para>
    /// Each completion waits for the member's standing to catch up before the next one is sent. That
    /// costs a few seconds and buys the only thing that cannot be reconstructed afterwards: the level
    /// stamped on each completion. Fired without waiting, forty completions would all read the same
    /// stale standing and Emily's whole history would claim she was level 1 throughout.
    /// </para>
    /// </remarks>
    async Task SeedHistory(
        IReadOnlyDictionary<string, MemberId> members,
        IReadOnlyDictionary<string, ChoreId> chores,
        DateOnly today,
        CancellationToken cancellationToken)
    {
        var earned = new Dictionary<string, int>(StringComparer.Ordinal);

        foreach (var completion in SeedContent.Completions.OrderByDescending(entry => entry.DaysAgo))
        {
            var memberId = members[completion.Member];
            var role = SeedContent.Members.First(member => member.Name == completion.Member).Role;
            var chore = SeedContent.Chores.First(entry => entry.Title == completion.Chore);

            using (SeedingClock.On(today.AddDays(-completion.DaysAgo)))
            using (ActAs(memberId, role))
            {
                await Execute(
                    new CompleteChore(memberId, chores[completion.Chore]),
                    cancellationToken);
            }

            var total = earned.GetValueOrDefault(completion.Member) + chore.Experience;
            earned[completion.Member] = total;

            await AwaitStanding(
                memberId,
                $"{completion.Member} at {total} xp",
                standing => standing.TotalExperience.Value >= total,
                cancellationToken);
        }

        foreach (var (name, total) in earned)
        {
            SeedingLogMessages.MemberSeeded(
                logger,
                name,
                total,
                Levelling.LevelFor(new ExperiencePoints(total)).Value);
        }
    }

    /// <summary>
    /// Settles part of what Emily is owed and spends part of the rest, so the ledger shows earned,
    /// paid and claimed rather than only earned.
    /// </summary>
    /// <param name="members">The seeded members.</param>
    /// <param name="rewards">The seeded reward catalogue.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    async Task SeedLedger(
        IReadOnlyDictionary<string, MemberId> members,
        IReadOnlyDictionary<string, RewardId> rewards,
        CancellationToken cancellationToken)
    {
        var emily = members[SeedContent.Emily];

        using (ActAs(members[SeedContent.Pappa], MemberRole.Parent))
        {
            await Execute(
                new PayOutReward(emily, new RewardAmount(SeedContent.SettledForEmily), SettlementKind.Cash),
                cancellationToken);
        }

        await AwaitStanding(
            emily,
            $"{SeedContent.Emily} settled to {SeedContent.SettledForEmily} kr",
            standing => standing.TotalPaidOut.Value >= SeedContent.SettledForEmily,
            cancellationToken);

        // Claimed by Emily herself rather than on her behalf: choosing what a fortnight of work was
        // for is the whole reward loop, and a seed where a parent made the choice would not show it.
        using (ActAs(emily, MemberRole.Child))
        {
            await Execute(
                new ClaimReward(emily, rewards[SeedContent.ClaimedReward]),
                cancellationToken);
        }
    }

    /// <summary>
    /// Writes the kitchen book, a fortnight of meals made and a week of meals planned.
    /// </summary>
    /// <param name="members">The seeded members, for the parent who writes them up.</param>
    /// <param name="today">The real day the meals are dated around.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    async Task SeedKitchen(
        IReadOnlyDictionary<string, MemberId> members,
        DateOnly today,
        CancellationToken cancellationToken)
    {
        var dishes = new Dictionary<string, DishId>(StringComparer.Ordinal);

        using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
        {
            foreach (var dish in SeedContent.Dishes)
            {
                dishes[dish.Name] = await Execute<DishId>(
                    new RegisterDish(
                        dish.Name,
                        dish.Kind,
                        dish.Ingredients,
                        dish.MainIngredients,
                        dish.Diet,
                        dish.Effort,
                        dish.Attention,
                        dish.Occasions),
                    cancellationToken);
            }
        }

        // Both planning and writing up read the dish by id and reject when it is not there.
        foreach (var (name, id) in dishes)
        {
            await AwaitReadModel<Dish>(
                $"the dish \"{name}\"",
                readModels => ById<Dish>(readModels, id.Value.ToString()),
                cancellationToken);
        }

        using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
        {
            // Two different facts, kept apart exactly as the domain keeps them: what the household
            // actually made only ever lands in the past, what it intends only ever in the future.
            foreach (var making in SeedContent.Makings)
            {
                await Execute(
                    new MakeDish(dishes[making.Dish], today.AddDays(making.DaysFromToday)),
                    cancellationToken);
            }

            foreach (var plan in SeedContent.Plans)
            {
                await Execute(
                    new PlanMeal(dishes[plan.Dish], today.AddDays(plan.DaysFromToday)),
                    cancellationToken);
            }
        }
    }

    /// <summary>
    /// Starts the household's lists and writes down the adult work it has to get done.
    /// </summary>
    /// <param name="members">The seeded members.</param>
    /// <param name="today">The real day the due dates are counted from.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    async Task SeedPlanning(
        IReadOnlyDictionary<string, MemberId> members,
        DateOnly today,
        CancellationToken cancellationToken)
    {
        foreach (var list in SeedContent.Lists)
        {
            var starter = SeedContent.Members.First(member => member.Name == list.StartedBy);
            ListId listId;

            using (ActAs(members[list.StartedBy], starter.Role))
            {
                listId = await Execute<ListId>(new StartList(list.Title, list.Kind), cancellationToken);

                // AddItemValidator takes the list as an injected read model, so a line added before
                // the projection has caught up is refused outright — the whole seed then aborts on
                // "the command targets an entity that does not exist". Same shape as the chore
                // definitions above, and it is a race rather than a certainty: it survives on an idle
                // machine and fails on a busy one, which is the worst way for it to be wrong.
                await AwaitReadModel<HouseholdList>(
                    $"the list \"{list.Title}\"",
                    readModels => ById<HouseholdList>(readModels, listId.Value.ToString()),
                    cancellationToken);

                foreach (var item in list.Items)
                {
                    await Execute(
                        new AddListItem(listId, item.Title, item.Quantity, item.Note),
                        cancellationToken);
                }
            }

            await TickSeededItems(list, listId, starter, members, cancellationToken);
        }

        using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
        {
            foreach (var task in SeedContent.Tasks)
            {
                await Execute(
                    new AddTask(
                        task.Title,
                        task.Note,
                        task.DueInDays is { } days ? new DueDate(today.AddDays(days)) : DueDate.NotSet,
                        task.Owner is null ? MemberId.NotSet : members[task.Owner]),
                    cancellationToken);
            }
        }
    }

    /// <summary>
    /// Writes Emily's morning and bedtime routines, a step at a time.
    /// </summary>
    /// <param name="members">The seeded members.</param>
    /// <param name="chores">The seeded chores, for the steps that also complete one.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// Every step has to wait for the previous one to be projected, and that is not a nicety: a step
    /// takes the position <c>routine.Steps.Count()</c> reports, so a routine whose steps are sent
    /// without waiting would put several of them at position zero and come out in an order nobody
    /// wrote.
    /// </remarks>
    async Task SeedRoutines(
        IReadOnlyDictionary<string, MemberId> members,
        IReadOnlyDictionary<string, ChoreId> chores,
        CancellationToken cancellationToken)
    {
        foreach (var routine in SeedContent.Routines)
        {
            RoutineId routineId;

            using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
            {
                routineId = await Execute<RoutineId>(
                    new DefineRoutine(
                        routine.Title,
                        routine.Anchor,
                        members[routine.BelongsTo],
                        routine.Days),
                    cancellationToken);
            }

            // The add command reads the routine to work out where the step lands, so the definition
            // has to have been projected before the first step is sent.
            await AwaitSteps(routineId, routine.Title, 0, cancellationToken);

            for (var position = 0; position < routine.Steps.Count; position++)
            {
                var step = routine.Steps[position];
                var completes = step.CompletesChore is null
                    ? ChoreId.NotSet
                    : chores[step.CompletesChore];

                using (ActAs(members[SeedContent.Mamma], MemberRole.Administrator))
                {
                    await Execute(
                        new AddRoutineStep(routineId, step.When, step.Then, completes),
                        cancellationToken);
                }

                await AwaitSteps(routineId, routine.Title, position + 1, cancellationToken);
            }
        }
    }

    /// <summary>
    /// Waits for a routine to hold a given number of steps.
    /// </summary>
    /// <param name="routineId">The routine to read.</param>
    /// <param name="title">What it is called, for the log and the timeout message.</param>
    /// <param name="steps">How many steps it has to hold.</param>
    /// <param name="cancellationToken">Cancels the wait when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <exception cref="SeedingTimedOut">Thrown when the routine never gets there.</exception>
    async Task AwaitSteps(
        RoutineId routineId,
        string title,
        int steps,
        CancellationToken cancellationToken) =>
        await AwaitReadModel<Routine>(
            $"\"{title}\" to hold {steps} steps",
            async readModels =>
            {
                var routine = await ById<Routine>(readModels, routineId.Value.ToString());
                return routine is not null && routine.Steps.Count() >= steps ? routine : null;
            },
            cancellationToken);

    /// <summary>
    /// Puts the next fortnight on the household calendar.
    /// </summary>
    /// <param name="members">The seeded members.</param>
    /// <param name="today">The real day the entries are dated from.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// Each entry is scheduled by whoever it belongs to, and household entries by the administrator.
    /// A child may only schedule for herself, so having Emily enter her own football training is both
    /// the realistic case and the one that proves the ownership rule is not simply denying children.
    /// <para>
    /// A repeat lands on the weekday its anchor date happens to fall on, worked out here rather than
    /// written into the seed data — the dates are relative to whenever somebody boots the app, so
    /// "every Tuesday" is not a fact the content can know.
    /// </para>
    /// </remarks>
    async Task SeedCalendar(
        IReadOnlyDictionary<string, MemberId> members,
        DateOnly today,
        CancellationToken cancellationToken)
    {
        foreach (var entry in SeedContent.Events)
        {
            var on = today.AddDays(entry.DaysFromToday);
            var actor = SeedContent.Members.First(
                member => member.Name == (entry.Owner ?? SeedContent.Mamma));

            using (ActAs(members[actor.Name], actor.Role))
            {
                await Execute(
                    new ScheduleEvent(
                        entry.Title,
                        entry.Notes,
                        on,
                        entry.StartsAt is { } startsAt ? new TimeOfDay(startsAt) : TimeOfDay.NotSet,
                        entry.EndsAt is { } endsAt ? new TimeOfDay(endsAt) : TimeOfDay.NotSet,
                        entry.Kind,
                        entry.Location,
                        entry.Owner is null ? MemberId.NotSet : members[entry.Owner],
                        entry.RepeatsEveryWeeks > 0 ? on.ToWeekday() : Weekdays.None,
                        new WeekInterval(Math.Max(1, entry.RepeatsEveryWeeks)),
                        RecurrenceUntil.Forever),
                    cancellationToken);
            }
        }
    }

    /// <summary>
    /// Ticks the lines the seed says are already dealt with.
    /// </summary>
    /// <param name="list">The seeded list.</param>
    /// <param name="listId">The id it was started under.</param>
    /// <param name="starter">Who started it, and therefore who ticks it.</param>
    /// <param name="members">The seeded members.</param>
    /// <param name="cancellationToken">Cancels the seed when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// Adding a line mints its id onto the event rather than returning it — the stream key is the
    /// list, so every line on it shares one — which means the only way to learn which line is which
    /// is to read the list back. That is also the read the tick command's own validator does, so
    /// waiting for it here is waiting for exactly the state the command will see.
    /// </remarks>
    async Task TickSeededItems(
        SeedList list,
        ListId listId,
        SeedMember starter,
        IReadOnlyDictionary<string, MemberId> members,
        CancellationToken cancellationToken)
    {
        var ticked = list.Items
            .Where(item => item.IsTicked)
            .Select(item => item.Title)
            .ToHashSet(StringComparer.Ordinal);

        if (ticked.Count == 0)
        {
            return;
        }

        var detail = await AwaitReadModel<HouseholdList>(
            $"the list \"{list.Title}\"",
            async readModels =>
            {
                var household = await ById<HouseholdList>(readModels, listId.Value.ToString());
                return household is not null && household.Items.Count() == list.Items.Count
                    ? household
                    : null;
            },
            cancellationToken);

        using (ActAs(members[list.StartedBy], starter.Role))
        {
            foreach (var item in detail.Items.Where(item => ticked.Contains(item.Title.Value)))
            {
                await Execute(new TickListItem(listId, item.ItemId), cancellationToken);
            }
        }
    }

    /// <summary>
    /// Runs a command as whoever is currently acting, and refuses to carry on when it is rejected.
    /// </summary>
    /// <param name="command">The command to run.</param>
    /// <param name="cancellationToken">Cancels the command when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <exception cref="SeedingRejected">Thrown when the domain refuses the command.</exception>
    async Task Execute(object command, CancellationToken cancellationToken)
    {
        var result = await pipeline.Execute(command, cancellationToken);
        Guard(command, result);
    }

    /// <summary>
    /// Runs a command that mints an id and hands the id back.
    /// </summary>
    /// <typeparam name="TResponse">The id the command returns.</typeparam>
    /// <param name="command">The command to run.</param>
    /// <param name="cancellationToken">Cancels the command when the host shuts down.</param>
    /// <returns>The id the command minted.</returns>
    /// <exception cref="SeedingRejected">
    /// Thrown when the domain refuses the command, or when it succeeds without returning an id.
    /// </exception>
    /// <remarks>
    /// A command whose handler returns <c>(TId, TEvent)</c> appends the event and surfaces the id as
    /// the command's response — the same value the browser receives. Taking it from here rather than
    /// searching the read models by title is what keeps the seeder from having to guess which
    /// "Filmkveld med popcorn" it just created.
    /// </remarks>
    async Task<TResponse> Execute<TResponse>(object command, CancellationToken cancellationToken)
        where TResponse : class
    {
        var result = await pipeline.Execute<TResponse>(command, cancellationToken);
        Guard(command, result);
        return result.Response ?? throw new SeedingRejected(command, "the command returned no id");
    }

    /// <summary>
    /// Turns a rejected command into a failure with the domain's own words in it.
    /// </summary>
    /// <param name="command">The command that was run.</param>
    /// <param name="result">What came back.</param>
    /// <exception cref="SeedingRejected">Thrown when the result is anything but success.</exception>
    /// <remarks>
    /// A seed that swallows a rejection produces a half-built household that looks like a bug in
    /// whatever screen renders it. Stopping on the first refusal keeps the cause attached to the
    /// effect, and the idempotency check means the half-built state is not silently topped up on the
    /// next boot either — see <c>Development/README.md</c> for how to reset.
    /// </remarks>
    static void Guard(object command, CommandResult result)
    {
        if (result.IsSuccess)
        {
            return;
        }

        var reasons = string.Join(
            "; ",
            result.ValidationResults.Select(validation => validation.Message).Concat(result.ExceptionMessages));

        throw new SeedingRejected(
            command,
            result.IsAuthorized ? reasons : $"not authorized: {result.AuthorizationFailureReason} {reasons}");
    }

    /// <summary>
    /// Reads one read model by its key, admitting that it can come back missing.
    /// </summary>
    /// <typeparam name="TReadModel">The read model to read.</typeparam>
    /// <param name="readModels">Where to read it from.</param>
    /// <param name="key">The key to read it by.</param>
    /// <returns>The instance, or null when there is not one yet.</returns>
    /// <remarks>
    /// <c>GetInstanceById</c> returns null for a key nothing has been projected for, which is the
    /// normal state everything below is waiting to leave — but its signature does not say so. This
    /// widens the result to nullable once, here, rather than at every call site.
    /// </remarks>
    static async Task<TReadModel?> ById<TReadModel>(IReadModels readModels, string key)
        where TReadModel : class =>
        await readModels.GetInstanceById<TReadModel>(key);

    /// <summary>
    /// Makes a member the one every command until the returned scope is disposed runs as.
    /// </summary>
    /// <param name="memberId">The member to act as.</param>
    /// <param name="role">The role they hold.</param>
    /// <returns>A scope that puts the previous actor back when disposed.</returns>
    /// <remarks>
    /// Two seams, because the app has two independent notions of "who is asking" and a seeded command
    /// has to satisfy both.
    /// <para>
    /// <see cref="ISystemExecution"/> is what <c>[Roles]</c> is evaluated against. Arc reads the
    /// principal from the in-progress HTTP request when there is one and from a server-side override
    /// otherwise; a hosted service is the "otherwise", and this is the seam the framework provides
    /// for it. The override is ignored while a real request is in flight, so nothing established here
    /// can ever influence the authorization of an HTTP-origin command.
    /// </para>
    /// <para>
    /// <see cref="IMemberSession"/> is what the domain's own rules read — "you may only complete your
    /// own chore", "the parent settling is the one signed in" — and it reads the ASP.NET request's
    /// user. So the acting member is also published there, carrying the same member-id claim
    /// <see cref="IdentityEndpoints"/> mints on a real sign-in. Without it a seeded completion is
    /// rejected as somebody else's chore, and a seeded payout is recorded as settled by nobody.
    /// </para>
    /// <para>
    /// Both seams are <see cref="AsyncLocal{T}"/>-backed, which is why this method is deliberately
    /// synchronous: written from a synchronous call the value lands in the caller's execution context
    /// and flows forward through every later await, which is the lifetime a using block here
    /// is meant to describe. Written from inside an asynchronous method it would be lost on return.
    /// It also means none of this is visible to any other flow in the process.
    /// </para>
    /// </remarks>
    Actor ActAs(MemberId memberId, MemberRole role)
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity(
            [
                new Claim(MemberClaims.MemberId, memberId.Value.ToString()),
                new Claim(ClaimTypes.NameIdentifier, memberId.Value.ToString()),
                new Claim(ClaimTypes.Role, role.ToString()),
            ],
            CookieAuthenticationDefaults.AuthenticationScheme));

        var previous = httpContextAccessor.HttpContext;
        httpContextAccessor.HttpContext = new DefaultHttpContext { User = principal };

        return new Actor(httpContextAccessor, previous, systemExecution.As(principal));
    }

    /// <summary>
    /// Waits for a read model to exist, or to say what the next command needs it to say.
    /// </summary>
    /// <typeparam name="TReadModel">The read model being waited for.</typeparam>
    /// <param name="what">What is being waited for, for the log and the timeout message.</param>
    /// <param name="read">Reads it, returning null while it is not there yet.</param>
    /// <param name="cancellationToken">Cancels the wait when the host shuts down.</param>
    /// <returns>The read model, once it is ready.</returns>
    /// <exception cref="SeedingTimedOut">Thrown when it never becomes ready.</exception>
    /// <remarks>
    /// Polled through <see cref="IReadModels"/> rather than the MongoDB collections, because that is
    /// the path a command's own injected read models arrive by. Waiting on a different path would
    /// mean waiting for a different thing to be true.
    /// </remarks>
    async Task<TReadModel> AwaitReadModel<TReadModel>(
        string what,
        Func<IReadModels, Task<TReadModel?>> read,
        CancellationToken cancellationToken)
        where TReadModel : class
    {
        var deadline = DateTimeOffset.UtcNow + _readModelTimeout;

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();

            TReadModel? value = null;
            try
            {
                using var scope = scopeFactory.CreateScope();
                value = await read(scope.ServiceProvider.GetRequiredService<IReadModels>());
            }
            catch (Exception exception)
            {
                SeedingLogMessages.StillWaiting(logger, what, exception);
            }

            if (value is not null)
            {
                return value;
            }

            if (DateTimeOffset.UtcNow > deadline)
            {
                throw new SeedingTimedOut(what);
            }

            await Task.Delay(_pollInterval, cancellationToken);
        }
    }

    /// <summary>
    /// Waits for a member's standing to have caught up to something.
    /// </summary>
    /// <param name="memberId">The member whose standing to read.</param>
    /// <param name="what">What is being waited for, for the log and the timeout message.</param>
    /// <param name="settled">What has to be true of the standing.</param>
    /// <param name="cancellationToken">Cancels the wait when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <exception cref="SeedingTimedOut">Thrown when the standing never catches up.</exception>
    async Task AwaitStanding(
        MemberId memberId,
        string what,
        Func<MemberStanding, bool> settled,
        CancellationToken cancellationToken) =>
        await AwaitReadModel<MemberStanding>(
            what,
            async readModels =>
            {
                var standing = await ById<MemberStanding>(readModels, memberId.Value.ToString());
                return standing is not null && settled(standing) ? standing : null;
            },
            cancellationToken);

    /// <summary>
    /// The member the seeder is currently acting as, for as long as it is not disposed.
    /// </summary>
    /// <param name="accessor">Where the acting member was published.</param>
    /// <param name="previous">Whoever was acting before, restored on the way out.</param>
    /// <param name="principal">The server-side principal scope to close.</param>
    sealed class Actor(IHttpContextAccessor accessor, HttpContext? previous, IDisposable principal) : IDisposable
    {
        /// <inheritdoc/>
        public void Dispose()
        {
            principal.Dispose();
            accessor.HttpContext = previous;
        }
    }
}
