namespace Varde.Routines;

/// <summary>
/// The event in the household's day that a routine hangs off.
/// </summary>
/// <remarks>
/// <b>This is the module's central design decision, and it is deliberately not a clock time.</b>
/// A seven-year-old can read <i>17:00</i> off a clock face and cannot use it as a duration budget:
/// research on children's time cognition puts a reliable sense of <i>a day</i> in place around this
/// age, <i>a week</i> at the very edge of it, and <i>a month</i> well beyond it. "Kl. 08:00" is
/// therefore a number she can recite and cannot act on, whereas "etter frokost" is an event she has
/// just lived through. The anchor is the part of the plan that fires the plan.
/// <para>
/// That is also why these are the anchors and not more of them. Each one is a transition the whole
/// household already recognises without being told — the plate going in the dishwasher, the door
/// closing behind her, the table being laid. A member nobody in the house would name out loud is not
/// an anchor, it is a schedule with a Norwegian label on it.
/// </para>
/// <para>
/// <b>Do not add a clock-time member, and do not add a time-of-day field beside this.</b> The moment
/// a routine can say 08:00 it will, because that is how adults think about mornings, and the app
/// stops working for the person it is for. If a household genuinely needs an anchor this list lacks,
/// the fix is another <i>named event</i> here.
/// </para>
/// <para>
/// Norwegian, like <c>Plikt</c> and <c>Oppdrag</c> elsewhere in this codebase. These strings are what
/// the family says to each other; translating them into the code would put a second vocabulary
/// between the model and the conversation it is modelling.
/// </para>
/// <para>
/// Declared in the order the day happens, and the numbers matter: anchor order <i>is</i> the order
/// routines are shown in, so ordering by the enum value is the sort. Never renumber these to slot
/// something in — append and reorder the values as a set, or a stored anchor changes meaning.
/// </para>
/// </remarks>
public enum Anchor
{
    /// <summary>Unset — never valid on a defined routine.</summary>
    None = 0,

    /// <summary>When I wake up. The first transition of the day, before anything else has happened.</summary>
    NårJegVåkner = 1,

    /// <summary>After breakfast. The plate leaving the table is the cue.</summary>
    EtterFrokost = 2,

    /// <summary>After school. Coming through the door — bag, shoes, jacket.</summary>
    EtterSkolen = 3,

    /// <summary>Before dinner. Laying the table, washing hands, clearing the table of homework.</summary>
    FørMiddag = 4,

    /// <summary>After dinner. Clearing, the dishwasher, the kitchen back to how it was.</summary>
    EtterMiddag = 5,

    /// <summary>Before bedtime. Teeth, pyjamas, tomorrow's bag by the door.</summary>
    FørLeggetid = 6,
}
