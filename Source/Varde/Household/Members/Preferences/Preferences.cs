using Varde.Household.Members.Listing;
using Varde.Household.Members.Preferences.Set;
using Varde.Identity;

namespace Varde.Household.Members.Preferences;

/// <summary>
/// How much a completion is allowed to move on screen.
/// </summary>
/// <remarks>
/// <see cref="Still"/> is <b>not</b> "no feedback" — the state still changes, the tick still appears
/// and the bar still fills; it simply does not animate. A member who cannot tolerate motion must not
/// thereby lose the confirmation that the tap worked.
/// <para>
/// <see cref="Quiet"/> is the default rather than <see cref="Full"/>: the full tier's floating
/// "+18 xp" carries no information the card and the header do not already show, and free-floating
/// text crossing a large kitchen display is the most aversive motion class in the app. The full tier
/// stays available for the members who enjoy it.
/// </para>
/// </remarks>
public enum CelebrationLevel
{
    /// <summary>Unset — never a valid choice for a member who has expressed one.</summary>
    None = 0,

    /// <summary>Everything: the scale, the tick draw, the floating experience, the overshoot.</summary>
    Full = 1,

    /// <summary>Tick draw, bar fill and reorder. No float, no overshoot.</summary>
    Quiet = 2,

    /// <summary>The state changes with no animation at all.</summary>
    Still = 3,
}

/// <summary>
/// Whether a member wants less motion than the operating system already asks for.
/// </summary>
/// <remarks>
/// There is deliberately no <c>Increased</c>. The OS <c>prefers-reduced-motion</c> flag can only ever
/// be tightened here, never overridden upward — a wall tablet has one OS setting and four users, so a
/// member must be able to reduce further on their own account, but no member setting may re-enable
/// motion the machine's owner has switched off.
/// </remarks>
public enum MotionPreference
{
    /// <summary>Unset — never a valid choice for a member who has expressed one.</summary>
    None = 0,

    /// <summary>Follow whatever the operating system asks for.</summary>
    FromSystem = 1,

    /// <summary>Reduce motion regardless of what the operating system asks for.</summary>
    Reduced = 2,
}

/// <summary>
/// How saturated the colours are.
/// </summary>
/// <remarks>
/// <see cref="LowStimulus"/> is the same layout and the same tokens at reduced chroma, with no
/// gradients and no full-bleed saturated fills — identical information, lower load. It is a
/// token-level change rather than a second component tree, which is what keeps it from rotting.
/// </remarks>
public enum Palette
{
    /// <summary>Unset — never a valid choice for a member who has expressed one.</summary>
    None = 0,

    /// <summary>The household's ordinary identity colours.</summary>
    Standard = 1,

    /// <summary>The same layout at reduced chroma, without gradients or saturated fills.</summary>
    LowStimulus = 2,
}

/// <summary>
/// Which colours a member's app is drawn in.
/// </summary>
/// <remarks>
/// <b>A separate axis from <see cref="Palette"/>, and the separation is the whole design rather than
/// a naming preference.</b> <see cref="Palette"/> is a <i>chroma</i> axis whose job is to turn
/// stimulus <b>down</b> — it is <i>"the same layout and the same tokens at reduced chroma"</i>, and
/// the locale says it in a child's words: «Samme skjerm med fargen skrudd ned.» A pink is decoration
/// and points the other way. Fusing them into one enum would mean a member cannot have <b>calm</b>
/// and <b>pink</b> at the same time, so a child who needs low stimulus would be offered a choice
/// between her sensory need and her taste. That is the shape <c>DECIDED-D19</c> refused for sound —
/// two answers, because these are two machines — and it is refused here for the same reason.
/// <para>
/// So <see cref="Look"/> says <b>which</b> colours and <see cref="Palette"/> says <b>how much</b> of
/// them. They compose with no new mechanism: <c>tokens.css</c> section 8 redefines the <i>raw</i>
/// <c>--home-*</c> tokens and section 7 derives its quieted values <i>from</i> those, so the quiet
/// palette quiets whatever the look chose.
/// </para>
/// <para>
/// <b>The name is <c>Look</c> rather than <c>Theme</c>, and that collision is real.</b>
/// <c>DesignSystem/useTheme.ts</c> already exports <c>type Theme = 'light' | 'dark'</c> and already
/// writes <c>data-theme</c>; a second <c>Theme</c> would be two types with one name in one frontend.
/// It would also break the flat <c>SensoryChoice</c> union in <c>memberPresentationState.ts</c>,
/// whose seven member names are globally distinct by constraint rather than by accident.
/// </para>
/// <para>
/// ⚠ <b>Every look is free, for everyone, from day one, and none may ever become unlockable.</b> Not
/// at level 5, not seasonally, not tied to a streak. A locked look a child can see and cannot have is
/// a visible ranking, which <c>DECIDED-D3</c> refuses; and <c>DECIDED-D1</c>'s ladder gates
/// <i>work</i>, so putting a look on it is a new mechanic wearing the ladder's clothes rather than an
/// extension of it. <c>NEURODIVERGENCE.md</c> §3.10 names the harm exactly: the interest as
/// <b>lever</b> rather than <b>medium</b>, where <i>"on the day you are least able to perform, the
/// thing that would have helped you is withdrawn."</i> A member's colours are a regulation resource
/// on a bad day and must not be contingent on a good one. There is no <c>LookOffering</c> and there
/// must not be one.
/// </para>
/// <para>
/// The four are named for things in the world that are that colour — never for a person, an age or a
/// taste — which is the rule <c>memberColors.ts</c> already follows with <c>sky</c>, <c>grass</c>,
/// <c>berry</c> and <c>plum</c>. A colour name ages with the member who picked it; a stereotype is
/// something she would outgrow publicly, on a screen in the kitchen, in front of her family.
/// </para>
/// <para>
/// The set is closed at four because it has to be measured. <c>scripts/measure-contrast.mjs</c> walks
/// every look against both themes and both palettes, and an arbitrary colour cannot carry a contrast
/// guarantee — which is the same answer <c>NEURODIVERGENCE.md</c> §3.7 gives from the other
/// direction: <i>"an open field is more expensive than three options."</i> The app already spends
/// thirteen hues on member identity and status, leaving room for roughly three more accents at safe
/// separation, so there is no colour picker and must not be one.
/// </para>
/// </remarks>
public enum Look
{
    /// <summary>Unset — see <see cref="MemberPreferences.Look"/>, which never answers this.</summary>
    None = 0,

    /// <summary>Blåbær. The app as it has always been — the accent the base tokens define.</summary>
    Blueberry = 1,

    /// <summary>Rose. The pink.</summary>
    Rose = 2,

    /// <summary>Fjord. A cold blue-green.</summary>
    Fjord = 3,

    /// <summary>Sand. A warm near-neutral.</summary>
    Sand = 4,
}

/// <summary>
/// Whether a member reads time as a routine anchor, a clock, or both.
/// </summary>
/// <remarks>
/// The anchor is the default for a reason that is unusually well evidenced: Landsiedel, Williams and
/// Abbot-Smith (2017) found time-based prospective memory impaired in autism while event-based
/// prospective memory was largely intact. "After breakfast" is an event cue and works; "08:15" is a
/// time cue and does not.
/// <para>
/// The escape hatch matters just as much. An adult planning a week cannot put «etter middag» in a
/// calendar or coordinate it with a plumber, so adults default to the anchor <i>plus</i> a clock
/// hint. The clock never orders or gates anything — it is revealed by this setting and is otherwise
/// inert.
/// </para>
/// </remarks>
public enum TimeDisplay
{
    /// <summary>Unset — never a valid choice for a member who has expressed one.</summary>
    None = 0,

    /// <summary>The routine anchor alone: «Etter frokost».</summary>
    Anchor = 1,

    /// <summary>The anchor with the clock time it usually means: «Etter frokost · ca. 08:15».</summary>
    AnchorWithClock = 2,

    /// <summary>The clock time alone: «08:15».</summary>
    Clock = 3,
}

/// <summary>
/// When a chore's steps are on screen.
/// </summary>
/// <remarks>
/// <see cref="OnTap"/> is the default because opening the steps must not be a commitment, and a card
/// that always shows five lines has quintupled the density of the board for the benefit of the days
/// somebody needed it. <see cref="Never"/> exists because for some members five checkboxes are five
/// demands where there was one.
/// <para>
/// Whichever this is set to, steps never gate completion. The moment steps gate completion they stop
/// being help and become a procedure you can fail.
/// </para>
/// </remarks>
public enum StepVisibility
{
    /// <summary>Unset — never a valid choice for a member who has expressed one.</summary>
    None = 0,

    /// <summary>Steps are always open on the card.</summary>
    Always = 1,

    /// <summary>Steps are hidden until the member opens them, and closed again the next day.</summary>
    OnTap = 2,

    /// <summary>Steps are never shown.</summary>
    Never = 3,
}

/// <summary>
/// Whether a member's board follows the household's ordering or one they arranged themselves.
/// </summary>
/// <remarks>
/// A fixed personal order is both an autonomy expression and a predictability guarantee, and it costs
/// one field. Whichever is chosen, the board sorts — it never <i>sequences</i>: there is no "next
/// chore", no wizard, and no gating of the second card behind the first.
/// </remarks>
public enum BoardOrder
{
    /// <summary>Unset — never a valid choice for a member who has expressed one.</summary>
    None = 0,

    /// <summary>The household's ordering: assigned first, then by unlock level, then by name.</summary>
    Household = 1,

    /// <summary>An order the member arranged for themselves.</summary>
    Mine = 2,
}

/// <summary>
/// How many cards a member wants on their board at once.
/// </summary>
/// <param name="Value">The number of cards, where zero means no cap was ever stated.</param>
/// <remarks>
/// A cap is a member's own decision about how much of the day they want to look at, taken in advance
/// on a good day — which is the only time anybody can take it well. It is never adjusted by the app
/// on the member's behalf: an invisible rule that changes underfoot is the precise opposite of
/// predictability, and an automatic reduction would be a hidden performance model of a child that she
/// cannot see, question or correct.
/// </remarks>
public record BoardCap(int Value) : ConceptAs<int>(Value)
{
    /// <summary>No cap has been stated, which means <see cref="Default"/> applies.</summary>
    public static readonly BoardCap Nothing = new(0);

    /// <summary>The cap a member gets before they change anything — the existing six-card board.</summary>
    public static readonly BoardCap Default = new(6);

    /// <summary>Every card that is due, however many that is.</summary>
    public static readonly BoardCap All = new(int.MaxValue);

    /// <summary>Implicitly converts an <see cref="int"/> to a <see cref="BoardCap"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator BoardCap(int value) => new(value);
}

/// <summary>
/// How one member's app behaves — all of it presentation, none of it changing what anyone owes
/// anyone.
/// </summary>
/// <remarks>
/// <b>Every field here is named for what it does, never for who is assumed to need it.</b> There is
/// deliberately no "autism mode" and no profile flag: one switch that changes everything labels the
/// person on a shared kitchen kiosk where they do not get to choose who sees it, bundles unrelated
/// preferences so somebody who wanted low motion also gets hidden levels, and implies the other mode
/// is the one for normal people. A parent with a headache should reach for the same switch and not
/// feel they are borrowing something.
/// <para>
/// <b>A member who has never changed anything has no document at all</b>, and the defaults in
/// <see cref="Presentation.Default"/> are what applies. That is deliberate, and it is the same
/// reasoning <c>MemberNotificationPreferences</c> uses: materializing the defaults into the read model would
/// freeze them at whatever they happened to be on the day each member joined, and the household
/// would have no way to tell a deliberate choice from a stale one.
/// </para>
/// <para>
/// <b><see cref="ShowLevels"/> is the one with a domain consequence rather than a presentation
/// one.</b> Off means every chore and every reward open to the member is available — see
/// <c>UnlockLadder.IsUnlocked</c>. That is the difference between "you may hide the game" and "you
/// may leave the game", and only the second is a real opt-out. Without it, a member who finds the
/// points stressful has no exit that is not "stop participating in the household", which makes the
/// points the terms of participation rather than a record of what happened. Experience still
/// accumulates while it is off; nothing is lost, and turning it back on restores exactly the level
/// the member would have had.
/// </para>
/// </remarks>
/// <param name="Id">The member. The same key every other per-member read model uses.</param>
/// <param name="Celebration">How much a completion is allowed to move on screen.</param>
/// <param name="Motion">Whether to reduce motion beyond what the operating system asks for.</param>
/// <param name="Palette">How saturated the colours are.</param>
/// <param name="Look">Which colours the app is drawn in. Normalised on the way out — see the property.</param>
/// <param name="TimeDisplay">Whether time reads as a routine anchor, a clock, or both.</param>
/// <param name="Steps">When a chore's steps are on screen.</param>
/// <param name="BoardCap">How many cards the member wants on the board at once.</param>
/// <param name="BoardOrder">Whether the board follows the household's order or the member's own.</param>
/// <param name="ShowLevels">Whether the member is in the levelling game at all. Off unlocks everything.</param>
/// <param name="ShowStreak">Whether the streak is shown. Off by default — see
/// <see cref="Presentation.Default"/>.</param>
/// <param name="ShowLockedWork">Whether locked chores appear as teasers.</param>
/// <param name="ShowMoneyWaiting">Whether the money a parent still owes is shown.</param>
/// <param name="TickSteps">Whether steps carry a tick box. The ticks are never stored.</param>
[ReadModel]
[FromEvent<MemberPresentationSet>]
public record MemberPreferences(
    MemberId Id,
    CelebrationLevel Celebration,
    MotionPreference Motion,
    Palette Palette,
    Look Look,
    TimeDisplay TimeDisplay,
    StepVisibility Steps,
    BoardCap BoardCap,
    BoardOrder BoardOrder,
    bool ShowLevels,
    bool ShowStreak,
    bool ShowLockedWork,
    bool ShowMoneyWaiting,
    bool TickSteps)
{
    readonly Look _look = Look;

    /// <summary>
    /// Gets which colours the app is drawn in.
    /// </summary>
    /// <remarks>
    /// ⚠ <b>Normalised on the way out, and this accessor is the whole migration.</b> Every
    /// <c>MemberPresentationSet</c> already in the store was written before this field existed, so it
    /// carries no <c>look</c> — and an absent property materializes as the enum's zero,
    /// <see cref="Look.None"/>, not as a sensible default. This is the same problem
    /// <c>MemberStanding</c>'s four totals solve the same way, and for the same reason: a parameter
    /// default cannot do it, because materialization also assigns through <c>init</c>.
    /// <para>
    /// <b>The hazard it removes is on the SAVE, not on the read, which is what makes it sharp.</b>
    /// <c>Set</c> replaces the whole record and the panel sends back what it was given. So without
    /// this, a member with a stored preference would read <see cref="Look.None"/>, send
    /// <see cref="Look.None"/>, and be refused by <c>SetValidator</c>'s <c>NotEqual</c> rule — every
    /// member who has ever saved a preference becomes unable to save <i>any</i> preference, told off
    /// about a field she never touched. The build is green, every spec is green, and it bites the
    /// first person who moves a switch.
    /// </para>
    /// <para>
    /// Because the normalisation happens here, the validator rule downstream is safe to add and the
    /// panel never sees a value that is not a real look. Never having chosen a look and having chosen
    /// Blåbær are the same fact about a member, so they are the same value here.
    /// </para>
    /// </remarks>
    public Look Look
    {
        get => _look is Look.None ? Look.Blueberry : _look;
        init => _look = value;
    }

    /// <summary>
    /// The preferences in force for a member, whether or not they have ever changed one.
    /// </summary>
    /// <param name="memberId">The member whose settings to read.</param>
    /// <param name="readModels">Reads the member and their stored preferences.</param>
    /// <returns>The stored preferences, or the defaults for the member's role.</returns>
    /// <remarks>
    /// The resolver a composition should go through, so "what is in force" has one implementation
    /// rather than one per caller. It decides what work a person is allowed to be paid for, and a
    /// rule enforced once per caller is a rule that is one new caller away from being wrong.
    /// <para>
    /// ⚠️ <b>This paragraph used to name <c>Chores/Board</c>, <c>Progression/Profile</c> and
    /// <c>Rewards/Showcase</c> as the callers, and it was wrong in both directions.</b> It is worth
    /// leaving the correction visible, because the sentence that went stale is the one arguing that
    /// this exact drift is the danger: it was right about the risk and then became an instance of it.
    /// The callers today, established by grep with <c>Rewards/Showcase</c> as the known-positive
    /// control: <c>Progression/Profile</c>, <c>Rewards/Showcase</c>, <c>Rewards/Claim</c> and
    /// <c>Chores/Ceiling</c>. Four, not three, and <c>Chores/Board</c> is not among them.
    /// </para>
    /// <para>
    /// <b><c>Chores/Board</c> resolves it inline instead</b>, with a <c>GetInstanceById</c> and a
    /// <c>?? Presentation.Default(…)</c> that are byte-for-byte this method's body — so there is no
    /// behavioural difference today, and that is exactly what makes it the dangerous kind of
    /// duplicate. The recommendation is to route it back through here; it was not done in the change
    /// that found it because <c>Chores/</c> belonged to another agent at the time.
    /// </para>
    /// <para>
    /// Own settings, or a parent reading a child's. They say nothing about anybody else and carry no
    /// balance, but they are still a personal choice rather than a household noticeboard.
    /// </para>
    /// <para>
    /// ⚠️ <b>That paragraph stood here as prose with nothing behind it.</b> Signed in as a Child on
    /// the seeded household, <c>GET /api/household/members/preferences/for-member</c> with a parent's
    /// id answered <b>HTTP 200 with that parent's whole document</b> — measured, not reasoned. It was
    /// the last of five queries claiming a session rule none of them had; the other four are in
    /// <c>Notifications</c> and were closed first.
    /// </para>
    /// <para>
    /// <b>The rule now lives in <see cref="MemberPreferencesForMemberValidator"/> rather than in this
    /// body, and that is the whole design of the fix.</b> This method has four C# callers and only
    /// one of them is the person the settings belong to. <c>Rewards/Showcase</c> and
    /// <c>Progression/Profile</c> are <i>deliberately</i> readable by anyone in the household, and
    /// <c>Chores/Ceiling</c> walks every member in a loop to add up what the board can pay — none of
    /// those has a signed-in member it is "acting as", so a guard written into this body would refuse
    /// three correct callers to close one open route. A <c>QueryValidator</c> guards the published
    /// route and nothing else, which is exactly the seam the defect was on: the HTTP boundary, where
    /// a <c>memberId</c> stops being a lookup key and starts being a claim about who is asking.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static async Task<MemberPreferences> ForMember(MemberId memberId, IReadModels readModels)
    {
        var member = await readModels.GetInstanceById<Member>(memberId.Value.ToString());
        var stored = await readModels.GetInstanceById<MemberPreferences>(memberId.Value.ToString());
        return stored ?? Presentation.Default(memberId, member?.Role ?? MemberRole.None);
    }
}

/// <summary>
/// The arguments <see cref="MemberPreferences.ForMember"/> is called with over HTTP.
/// </summary>
/// <param name="MemberId">The member whose settings were asked for.</param>
/// <remarks>
/// <b>The name is a convention, not a choice, and getting it wrong fails silently.</b> Arc looks for
/// <c>{ReadModel}{Query}Parameters</c> first and <c>{Query}Parameters</c> second, and binds whichever
/// it finds only if that type has a public property of matching name <i>and</i> type for every one of
/// the query's own arguments — injected dependencies excluded. When nothing matches, the validation
/// filter quietly falls back to validating each argument on its own, which runs the concept
/// validators and <b>not</b> the rule beside this type. So a rename of the query method, of the read
/// model, or of the one property here unwires the guard without breaking the build.
/// <para>
/// The prefixed form is deliberate: several read models in this tree publish a query called
/// <c>ForMember</c>, so the bare name is ambiguous across the assembly.
/// </para>
/// <para>
/// ⚠️ <b>Nothing about this can be settled by reading it.</b> The wiring was proved by request: a
/// Child asking for a parent's settings answered 200 with the document before this type existed, and
/// a localized refusal after — see <see cref="MemberPreferencesForMemberValidator"/>.
/// </para>
/// <para>
/// ⚠️ <b>And the unwiring was proved the same way, because "it would fail silently" is itself a claim
/// worth measuring.</b> Renaming this record's one property from <c>MemberId</c> to <c>Member</c> —
/// nothing else — put the hole straight back: the same Child asking for the same parent's settings
/// answered <b>HTTP 200 with the whole document again</b>. The build stayed clean, no warning was
/// emitted, and every other spec in the suite stayed green. The rename is a refactor an editor would
/// offer and a reviewer would wave through. <c>for_MemberPreferencesForMemberParameters</c> is the
/// one thing in this tree that goes red on it, and it did.
/// </para>
/// </remarks>
public record MemberPreferencesForMemberParameters(MemberId MemberId);

/// <summary>
/// Decides whether the caller may read the settings they asked for.
/// </summary>
/// <remarks>
/// <b>The same rule as <c>SetValidator</c> next door, in the same words</b> — deliberately, and it
/// reuses that rule's message rather than minting a second one. The settings a member cannot change
/// were, until this existed, settings anybody could read, and a household is entitled to one answer
/// to "whose are these" rather than two that happen to agree.
/// <para>
/// <b>A <c>QueryValidator</c> rather than a check inside the query body, because the query has four
/// C# callers and only the HTTP route is the problem.</b> See the remarks on
/// <see cref="MemberPreferences.ForMember"/> for why a guard in the body would have refused three
/// callers that are behaving correctly.
/// </para>
/// <para>
/// <b>This is the shape the whole application now refuses in.</b> Arc runs the validator before the
/// performer and short-circuits, so a refusal comes back as <c>isValid: false</c> with a
/// <b>localized</b> message and no <c>data</c> — HTTP 400, through the same channel a command
/// rejection already travels.
/// <para>
/// This paragraph used to end differently, and the difference is worth keeping. It read that the
/// <c>Notifications</c> four <i>"answer HTTP 500 with an English constant, because an exception out
/// of a query body is all Arc offers from in there"</i>. That was true and is no longer: those four
/// were moved onto this same validator shape, and the exception they threw did more damage than the
/// note recorded — every 500 also leaked an <c>exceptionStackTrace</c> naming the method, and all
/// four sent <c>Content-Language: nb-NO</c> while answering in English, so the response
/// <i>advertised</i> the household's language and delivered the other one.
/// </para>
/// <para>
/// ⚠️ <b>It also called the 403 unreachable, and it is not.</b> <c>IAuthorizationQueryFilter</c> was
/// executed on a live stack: it answers a genuine 403 with <c>isAuthorized: false</c>, no stack
/// trace, and it <i>can</i> carry a localized message. It is still not what this slice uses, and the
/// reason is architectural rather than technical — it is a <b>single global filter over every
/// query</b>, so routing per-query ownership through it needs a central registry of ownership rules,
/// which is the opposite of a vertical slice. A validator binds per route and lives beside the thing
/// it guards. 403 is the honester status code; a registry is the worse shape, and the shape wins.
/// </para>
/// </para>
/// <para>
/// ⚠️ <b>Empty and <see langword="null"/> were both unavailable as refusals, and not for the reason
/// they look unavailable.</b> Empty is a value this query legitimately returns — a member who has
/// never chosen anything gets <see cref="Presentation.Default"/>. And <see langword="null"/> only
/// looks distinguishable in C#: the generated proxy stands a default value in for a null result, and
/// that default is an empty object literal — so a refusal returned as nothing at all reaches the
/// browser shaped like a real answer with nothing in it.
/// </para>
/// </remarks>
public class MemberPreferencesForMemberValidator : QueryValidator<MemberPreferencesForMemberParameters>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MemberPreferencesForMemberValidator"/> class.
    /// </summary>
    /// <param name="session">Who is asking. The only thing that decides whether they may have it.</param>
    public MemberPreferencesForMemberValidator(IMemberSession session)
    {
        // The whole parameter rather than its .Value, and the concept is never dereferenced in the
        // selector: a request that omits memberId leaves it null, and a selector reaching through it
        // throws out of the validator instead of producing the refusal the caller should have got.
        RuleFor(parameters => parameters.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => HouseholdMessages.Preferences_MustBeOwnPreferences);
    }
}

/// <summary>
/// Decides how a member's app behaves before they have chosen anything.
/// </summary>
/// <remarks>
/// ⚠️ <b>A class of its own rather than a static factory on <see cref="MemberPreferences"/>, and the
/// reason is authorization rather than taste.</b> Arc discovers a static method on a read model by its
/// return shape and publishes it as an HTTP query. This one was <see langword="public"/>, so it was
/// <b>a real registered endpoint</b>: <c>/api/household/members/preferences/default</c>, with an
/// <b>empty roles array</b>, measured answering 401 under Production only because the fallback
/// authorization policy catches everything that named no roles. An empty roles array is not a role
/// check — it is the absence of one — so any signed-in member reached it, and outside Production
/// there is no fallback policy to catch it at all.
/// <para>
/// ⚠️ <b>This is where the remarks used to say "do not put <c>[Roles]</c> on this method" and stop,
/// and stopping there was the mistake.</b> The warning itself is true and stands: annotating a factory
/// registers it as a real query endpoint and breaks the DI container for the whole host — every
/// command then fails to resolve <c>Cratis.Chronicle.EventStoreName</c>, taking roughly 280 specs
/// with it. Measured, not guessed. But
/// the old text went on to conclude that leaving it bare was therefore fine, "nothing is exposed by
/// leaving it so", and that is what misled the next reader: bare is not a decision to leave a factory
/// in, it is a published route with no roles on it. There was always a third option and this is it —
/// move the method off the read-model type, at which point there is nothing to annotate and nothing on
/// the wire.
/// </para>
/// <para>
/// A local function does <b>not</b> work: the compiler lowers one to a private static on the same
/// type and the generator finds it again — see <c>Calendar/Agenda</c>'s <c>Folding</c>.
/// <c>Notifications/Inbox</c>'s <c>Receipts</c> and <c>Notifications/Preferences</c>'s <c>Answers</c>
/// are the same move for the same reason. <b>Do not fold this back in.</b>
/// </para>
/// </remarks>
public static class Presentation
{
    /// <summary>
    /// What applies to a member who has never changed anything.
    /// </summary>
    /// <param name="memberId">The member.</param>
    /// <param name="role">What the member is allowed to do, which decides two of the defaults.</param>
    /// <returns>The preferences in force before anybody has expressed one.</returns>
    /// <remarks>
    /// <b>A default is a design position, not a neutral one.</b> The rule applied here is: default on
    /// what is a <i>record</i>, default off what is a <i>demand</i>.
    /// <para>
    /// <b><see cref="MemberPreferences.ShowStreak"/> defaults to false, and this must not be "tidied"
    /// to true.</b> A
    /// streak is the only mechanic in this app that gets harder every day you succeed: on day 40 the
    /// cost of one bad day is 40 days. It penalises exactly the days when capacity is lowest —
    /// illness, a shutdown, a bad sensory week — and day-to-day capacity in this household is not
    /// predictable from yesterday, so it is a bet against a distribution the member does not control.
    /// It is also the one mechanic that violates the product's own constitution that nothing can
    /// decrease: it is a quantity that can only be destroyed, by a single miss. Restraint in how it
    /// is drawn cannot fix that, because the problem is structural rather than presentational. It
    /// stays in the model because some people genuinely love a streak and it is a real motivator for
    /// some autistic people specifically — but it is a thing you choose to take on, not the thing the
    /// app hands you on day one. See <c>Planning/Decisions/DECIDED-D11-*</c>.
    /// </para>
    /// <para>
    /// <see cref="MemberPreferences.ShowLockedWork"/> and <see cref="MemberPreferences.TimeDisplay"/>
    /// are the only two that differ by role, and neither is about age. Locked teasers are information
    /// about the future for somebody who wants it and clutter for somebody running the house; a clock
    /// hint is what makes a week plannable, and only the adults plan weeks.
    /// </para>
    /// </remarks>
    public static MemberPreferences Default(MemberId memberId, MemberRole role)
    {
        var isAdult = role is MemberRole.Parent or MemberRole.Administrator;

        return new MemberPreferences(
            memberId,
            CelebrationLevel.Quiet,
            MotionPreference.FromSystem,
            Palette.Standard,

            // Blåbær rather than a per-role or per-age guess. A look is taste, and the app does not
            // hold an opinion about whose taste is whose — the default is simply the app as it has
            // always looked, for everybody, until somebody says otherwise.
            Look.Blueberry,
            isAdult ? TimeDisplay.AnchorWithClock : TimeDisplay.Anchor,
            StepVisibility.OnTap,
            BoardCap.Default,
            BoardOrder.Household,
            ShowLevels: true,
            ShowStreak: false,
            ShowLockedWork: !isAdult,
            ShowMoneyWaiting: true,
            TickSteps: false);
    }
}
