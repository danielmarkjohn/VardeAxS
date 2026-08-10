# Child sign-in still requires a PIN, so D4 is not actually implemented

✅ **RESOLVED 2026-08-06.** The record below is kept, not deleted — see
[`../README.md`](../README.md) rule 5. What shipped, and why it took the shape it did, is
[D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md).

## What shipped

Option **(b)**, the per-member `RequiresPin` fact, as this record recommended.

- `Identity/Pin.cs` — `PinValidator` now accepts four digits **or nothing**. `Pin.NotSet` is
  documented as a real state, not a missing value.
- `Household/Members/Add/` — `Add` takes an optional PIN and `Handle` mints the verifier and the
  `RequiresPin` flag together, so they cannot disagree. `AddValidator` refuses a credential-less
  parent or administrator.
- `Household/Members/SetPin/` — **new slice**, Administrator only, emitting `MemberPinSet` or
  `MemberPinCleared`. This is D4's own follow-up ("add child PINs if a second child makes it
  necessary") as one command rather than a migration. `SetPinValidator` applies the same floor as
  `AddValidator`, because without it the floor is one command away from being undone.
- `Household/Members/Credentials/` — `MemberCredential` carries `RequiresPin` as a real state and
  blanks the verifier when a code is cleared. **Still no query method.**
- `Household/Members/Listing/` — `Member` carries `RequiresPin`, the boolean and nothing else; the
  query is `[AllowAnonymous]`, and a spec pins the whole property list so a hash-derived field
  cannot be added quietly.
- `Identity/IdentityEndpoints.cs` — `SignIn` signs a credential-less member in on selection alone,
  **before** the lockout check, and touches the counter on neither side. A parent submitting nothing
  is still refused and still counts.
- `Listing/MemberPicker.tsx` — reads `requiresPin` directly. The attempt-once-per-page-load
  workaround described below is gone.

**Evidence: gate-verified.** Debug and Release both build at 0 warnings / 0 errors; the specs listed
under *Verify by* pass. Nothing here has been exercised against a running stack — see
[`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md).

The lockout assertion was mutation-proved: making the credential-less path call `RecordFailure`
turned `and_a_child_taps_her_own_face.should_leave_the_lockout_counter_untouched` red with
`Expected: 0 / Actual: 1`, and `and_she_taps_it_five_times_in_a_row` red with
`Expected: 0 / Actual: 5`.

**The credential trade this makes is recorded in [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md), not here.**
A member with no PIN has no credential at all; that is a decision, and D12 is where it is argued.

---

## The original record

🔴 **A ruling was recorded as settled and only ever landed on the frontend.**

## The gap

[D4](../Decisions/README.md) rules that **children sign in by tapping their avatar, with no PIN** —
a four-digit code typed several times a day is real friction at seven, and it currently defends
against a threat that does not exist, because there is only one child.

The backend never learned this:

- `Identity/Pin.cs` — `PinValidator` requires **exactly four digits**, unconditionally
- `Household/Members/Add/Add.cs` — `Add` takes a `Pin` for **every** member regardless of role
- `Identity/IdentityEndpoints.cs` — `SignIn` verifies the PIN for every member with no role branch

So `POST /api/identity/sign-in` with an empty PIN returns 401 for a child.

## Why it is worse than a plain gap

⚠️ **A failed sign-in counts toward the five-attempt lockout.** So a seven-year-old tapping her own
face five times would lock herself out of the app for five minutes, having done nothing wrong and
having typed nothing. That is the exact opposite of the frictionless path D4 exists to create.

The frontend agent found this while building the member picker and worked around it: a child's tile
attempts the PIN-less sign-in **once per page load**, remembers the refusal, and every later tap goes
straight to the keypad — showing no error, because a wrong-PIN message would accuse her of mistyping
one she never typed. It degrades gracefully and becomes correct the moment the backend allows it.

**That workaround is not the fix.** It hides the defect rather than removing it.

## What the fix has to decide

The naive change — make `Pin` optional for a `Child` — has a consequence worth stating: a child
account then has **no credential at all**, so anyone who can reach the app is that child. On a
household LAN behind Tailscale that is the intended trade (the network *is* the boundary, and the
threat model is a sibling claiming someone else's chores, not an attacker). But it should be a
recorded decision rather than a side effect.

Options:
- **(a)** `Pin` becomes optional; a member with no PIN signs in by selection alone. Simplest, matches
  D4 exactly. Requires that a PIN-less sign-in **not** count toward lockout.
- **(b)** A per-member `RequiresPin` fact, defaulting off for `Child` and on for `Parent`. More
  explicit, survives a second child who *does* need one, and pairs naturally with the per-member
  preferences the neurodivergence work introduced.

**(b) is the better shape** — it keeps the decision in the domain rather than inferring it from a
role, and D4's own reasoning ("add child PINs if a second child makes it necessary") is exactly the
change (b) supports without a migration.

**Done when:** a member configured without a PIN signs in by selection alone, a PIN-less attempt
never increments the lockout counter, and parents still require a PIN.

**Verify by:** a spec that signs in a PIN-less child and asserts success; a spec that asserts the
lockout counter is untouched by that path; and a spec that a parent without a PIN is still refused.
→ `Source/Varde/Identity/when_signing_in/and_a_child_taps_her_own_face.cs`,
`…/and_she_taps_it_five_times_in_a_row.cs`,
`…/and_a_parent_taps_their_face_without_typing_anything.cs`,
`Source/Varde/Household/Members/Add/when_adding_a_member/and_a_parent_is_given_no_pin.cs`.

**Size by:** one changed slice (`Household/Members/Add`), one changed concept (`Identity/Pin`), one
changed endpoint (`Identity/IdentityEndpoints`), plus an ADR recording the credential trade.
→ Shipped as that, plus one **new** slice (`Household/Members/SetPin`), which the choice of (b)
implies: a per-member fact that cannot be changed after joining is a role check wearing a boolean.
