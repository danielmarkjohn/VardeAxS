# A member's role is decided once, at the door, and can never change

✅ **`SetRole`, `SetProfile` and the strict concurrent administrator floor are complete.**

**Status 2026-09-06:** `SetRole`, `MemberRoleChanged`, role/presence projections, the PIN floor,
last-present-administrator refusal, cookie claim refresh, and `/parent/household` controls are built
and specced. `HouseholdAdministration` now reads canonical event history and enrolls each transition
on one server-chosen source under its exact revision, in the same Arc transaction as the personal
member fact. Ten live rounds launched two self-demotions simultaneously: every round committed one,
returned one Chronicle concurrency violation, projected exactly one administrator, and restored both.
A sequential attempt returned the localized floor message. Five fresh promotion-versus-PIN-clearing
races also committed exactly one transition and rejected the other at the shared revision. Every PIN
change advances a canonical credential generation; cookies carry that generation and whether a PIN
was proved. A live 8/8 elevation check rejected and expired a tap-only cookie after PIN setup and
promotion, then accepted fresh PIN proof and returned canonical `/me` authority. Existing-store
initialization remains a one-time write-freeze requirement; there is no production data at landing.
The historical-inbox promotion demonstration also passes. `SetProfile` lets every member change only
their own name and picture on the same stream; the global case-insensitive name constraint covers both
join and rename events. Live checks proved sibling refusal, duplicate-name refusal, same-cookie `/me`
refresh, picker update and the Norwegian editor, then restored the seeded profile.

## What was found

The findings and proposal below record the original pre-implementation state. Role, name and avatar
changes are now implemented.

`Household/Members/` holds `Add`, `SetPin`, `Listing`, `Credentials` and `Preferences`.
`Add(DisplayName, Avatar, MemberRole, Pin)` is the only command that writes a role, and
`MemberJoinedHousehold` is the only event that carries one. There is no `Promote`, no
`MemberRoleChanged`, and nothing that changes a name or an avatar either.

`grep -rniE "promote|RoleChanged|MemberRemoved|MemberLeft|Rename|AvatarChanged"` over
`Source/Varde/**/*.cs` returns **prose only**. The hits are:

- `Household/MemberRole.cs` — _"A teenager can be promoted to `Parent` without the model learning
  about adolescence."_
- `Notifications/Inbox/Inbox.cs` — the inbox is composed rather than fanned out because
  _"a member promoted to parent would have no history"_.
- `Notifications/Inbox/NotificationLog.cs` — the same argument again: composing _"means a member
  promoted to parent tomorrow can see everything"_.

An entire module's storage design is justified by a capability the app does not have.

⚠️ **And one sentence in `MemberRole.cs` is not true of the code.** Its `Administrator` summary says
_"Exactly one member must hold this role at all times, which the household constraint enforces."_
The only `IConstraint` in `Household/` is `UniqueMemberNameConstraint`, on the display name.
`AddValidator` has two rules: the role is not `None`, and a non-`Child` has a PIN. **Nothing prevents
zero administrators and nothing prevents two.** Not verified — the mutation that would settle it is a
spec adding a second administrator and asserting a refusal. Today it would pass by adding one.

## Why it earns its place — three ordinary cases

**The child who turns thirteen.** `MemberRole`'s reasoning is that the distinction is authority and
not age, which is right, and which is exactly _why_ the household needs a way to say when authority
changed. The only route available today is adding a second member with the same face and a different
role — which `UniqueMemberNameConstraint` refuses, and which would otherwise split her experience,
her balance, her completion log and her notification history across two streams and leave the old
tile on the picker forever.

**A grandparent who moves in.** Added as `Parent` because that is the only role that can help run a
chore board — and now they can define chores, reassign the other adults' work and settle rewards.
Added as `Child` and they are in the levelling game. Neither is what anybody meant, and whichever is
picked at the door is permanent. (What a household actually wants here is its own question — see
[`IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md`](IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md).)

**A name and a face.** A seven-year-old picks a fox. She will not want a fox at eleven. `DisplayName`
and `Avatar` are write-once too — and the avatar is not decoration, it is the target she navigates
the picker by. `UX.md` §3.1's best property is that the picker is recognition over recall and never
re-sorts; changing an avatar therefore changes the thing she signs in with, which is a reason to
allow it deliberately and announce it, not a reason to forbid it. `NotificationKind.MemberJoined`
exists because _"the member picker changing under a seven-year-old with no explanation is worse than
a line saying who arrived"_ — a face changing is the same event from the same seat.

## The shape

`Household/Members/SetRole` — not `Promote`, because it goes down as well as up: a parent who asks to
be taken out of the administrator seat is the same act. Administrator only, emitting
`MemberRoleChanged(MemberRole)` on the member's stream.

This mirrors `SetPin`, which is the precedent this household has already set. From
[`CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md)'s closing line: _"a
per-member fact that cannot be changed after joining is a role check wearing a boolean."_ A role that
cannot be changed after joining is the same thing wearing an enum.

A companion `Household/Members/SetProfile` covers name and avatar together — one command replacing
both, for the same reason `Preferences/Set` replaces every dimension at once.

**⚠️ The part that makes this cheaper than it looks:** every consumer reads the role at read time and
none of them stores it. `Notified.Reaches(kind, about, recipient, role)`,
`Notified.ByDefault(kind, role)` and `MemberPreferences.Default(memberId, role)` all take a role as
an argument. So a role change propagates for free and nothing needs backfilling — which is the
property `Notifications/Inbox` was designed for and has never been able to demonstrate.

**The one place to look hard:** `MemberPreferences` defaults differ by role (`TimeDisplay`,
`ShowLockedWork`), and a member who has never expressed a preference will see their defaults change
under them at the moment they are promoted. That is the correct behaviour — a default means "what
applies now", and materializing defaults at join time is exactly what D11 refused. But it is a silent
change to a predictable surface, and
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §1.9 is that change is fine and _being surprised
is not_. The promotion should say what changed with it.

## What it touches

- **[`domain.md`](../../.ai/rules/domain.md)'s `Roles` section** — `Child → Parent → Administrator`,
  authority not age. This implements that sentence rather than altering it.
- **[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)** — the single most
  important rule on this slice. `AddValidator` refuses a credential-less parent or administrator,
  because _"a credential-less administrator turns the whole household into a
  tap-to-become-an-administrator screen"_. `SetRole` **must apply the same floor**, for exactly the
  reason `SetPinValidator` does: without it, the floor is one command away from being undone.
- **D4.** Untouched.
- No invariant is broken and nothing needs a ruling.

## Where it lands

`Household/Members/SetRole/` and `Household/Members/SetProfile/` — two new state-change slices.
`MemberRoleChanged` and `MemberProfileChanged`. `Listing/Member` projects both via `[SetFrom<…>]`.
The administrator floor now has both a localized validator refusal and a strict canonical
Administration concurrency boundary. A Chronicle constraint cannot be assumed to express a minimum
over several member streams. The landed strict shape is one server-chosen Administration source that holds canonical role/presence
state: each accepted transition atomically appends its personal fact to the member stream and a
coordination fact under the Administration source's exact expected revision. A conflict commits
neither. Expected-empty initialization, exact revision propagation and refusal are specified; the
real 22.10.4/16.45.0 kernel produced a conflict in all ten simultaneous rounds without leaking the
losing personal fact.

**Done when:** an administrator can change any member's role; a change to `Parent` or `Administrator`
is refused when that member has no PIN, with the same message `AddValidator` gives; the household can
never be left with no administrator; a promoted member's inbox immediately contains everything a
parent would have been told, with nothing backfilled; and a member can change their own name and
avatar.

**Verify by:**
`Source/Varde/Household/Members/SetRole/when_setting_a_role/and_a_child_with_no_pin_is_made_a_parent.cs`
(refused);
`.../and_the_only_administrator_steps_down.cs` (refused);
`.../and_a_child_becomes_a_parent.cs`;
and the one that pays for the whole notification module's design —
`Source/Varde/Notifications/Inbox/for_MemberInbox/when_a_child_is_promoted_after_a_chore_was_completed/`
asserting the new parent sees the earlier completion.
Mutation: make `MemberInbox` filter by the role held when the event was appended rather than the
current role, and that last spec goes red. That is the demonstration
[`NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §1 has been asserting on paper since it was written
and has never been able to run.

**Size by:** two new state-change slices, one changed state view (`Listing`), one new constraint, and
one `<remarks>` correction on `MemberRole.Administrator` either way — either the constraint exists or
the sentence goes.

## What would make this a bad idea

- **If role becomes derived from age.** `MemberRole`'s whole argument is that the model must never
  learn about adolescence; a birthday field is the first step to a birthday rule, and a birthday rule
  is a thing that changes what a person may do without anybody deciding it.
- **If a fourth rung is added in passing to solve the grandparent case.** That is a product change,
  [`domain.md`](../../.ai/rules/domain.md) states the ladder, and it needs the owner.
- **If a role change is silent.** §1.9. It changes what a member sees and what they are told about;
  it should say so once.
- **If `SetProfile` lets a parent rename a child without her knowing.** The picker is the surface she
  navigates from memory; her own tile changing is the case the announcement exists for.
