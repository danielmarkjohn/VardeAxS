# D12 — A member may have no credential at all

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** `Source/Varde/Identity/when_signing_in/`,
> `Source/Varde/Household/Members/SetPin/when_setting_a_members_code/`,
> `Source/Varde/Household/Members/Add/when_adding_a_member/`,
> `Source/Varde/Household/Members/Listing/for_Member/when_deciding_what_leaves_the_server/`
> **Raised by:** [`backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](../backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md)
> — [D4](README.md) was recorded as settled and only ever landed on the frontend

## Decision needed

[D4](README.md) rules that a child signs in by tapping her avatar with no PIN. The backend never
learned it: `PinValidator` demanded four digits unconditionally, `Add` took a `Pin` for every member,
and `SignIn` verified one for every member. So `POST /api/identity/sign-in` answered a child 401 —
**and counted it**, so five taps on her own face locked her out for five minutes.

Implementing D4 means a member with no PIN, and a member with no PIN has **no credential at all**.
Is that acceptable, and if so, where does the fact live?

## Why it's needed

A four-digit code typed several times a day is real friction at seven, and the naive fix — "make
`Pin` optional for a `Child`" — quietly buys that friction back the day the household grows, because
the rule would be inferred from a role rather than recorded per member. More importantly, the
security consequence is not a side effect of a validator change. It deserves to be stated once, in a
place that survives the session that made it.

## Decision

**Whether a member is asked for a code is a per-member fact, `RequiresPin`, and a member for whom it
is false is signed in by selection alone.**

- That sign-in **never touches the lockout counter** — it neither increments it nor clears it.
- A **parent or administrator may not be credential-less**, at joining time or afterwards.
- Setting and clearing a code is an ordinary command (`Household/Members/SetPin`), Administrator
  only, so the arrangement is managed rather than fixed at creation.

## Reason

### The credential trade, stated plainly

A member with no PIN has **no credential**. Anyone who can reach the app *is* that member: they can
mark her chores done, claim from the reward catalogue against her balance, and read everything her
board shows. Nothing about this is mitigated by the network — it is bought with it.

That is acceptable here, and the reasons are specific rather than general:

- **The boundary is the network, not the code.** One deployment serves one household, on a household
  LAN behind Tailscale. Reaching the app already means being in the house or on the household's
  tailnet. A four-digit PIN — ten thousand values, typed on a wall tablet in a shared kitchen, in
  front of whoever is standing there — was never the thing keeping anyone out, and pretending
  otherwise is the more dangerous position, because it invites the app to be exposed on the belief
  that it defends itself.
- **The threat that actually occurs in a family is a sibling claiming someone else's chores**, not an
  attacker. Today there is one child, so that threat has nobody to come from; the day there are two,
  `SetPin` gives her a code in one command, which is exactly the escape hatch D4 asked for
  ("add child PINs if a second child makes it necessary").
- **The friction is not free.** The primary user is seven. She signs in several times a day, standing
  up, on a tablet. A code between her and her own chore board is a tax she pays for a threat that
  does not exist — and the app's whole premise is that the loop is short enough to stay used.

**The trade is bounded deliberately.** A parent settles money and defines what work is worth; an
administrator can change every other member's code. A credential-less administrator would turn the
household screen into a tap-to-become-an-administrator screen, and no amount of network boundary
makes that reasonable inside a family — the sibling threat is real precisely at that seam. So the
optional credential stops at `Child`, enforced in both `AddValidator` and `SetPinValidator`; the
second is not redundant, because without it the first is one command away from being undone.

### Why the lockout exemption is the load-bearing half

A refused sign-in counts towards a five-attempt lockout. Without the exemption, a credential-less
member would fail the verify path — there is nothing to verify against — and lock *herself* out in
five taps, having typed nothing. That is the exact inverse of the frictionless path D4 exists to
create, and it is invisible in any downstream assertion, because the success path clears the counter.
`Identity/when_signing_in/and_a_child_taps_her_own_face` therefore asserts the counter directly, and
that assertion was mutation-proved.

The exemption is deliberately asymmetric: the credential-less path does not *clear* the counter
either. Clearing is what a proven credential earns; an unauthenticated tap must not be able to wipe
the rate limit standing against somebody else's account.

### Why a per-member fact rather than a role check

Option (a) — infer it from `MemberRole.Child` — is smaller and matches D4 exactly today. It was
rejected: it puts a household decision in a role enum, it cannot express "the older child has a code
and the younger does not", and it makes D4's own follow-up a migration. `RequiresPin` is one boolean
that survives the household changing its mind.

### How "no PIN" is modelled, given an event property may never be nullable

The rule leaves two options — a separate event, or a non-null sentinel — and **both are used, for
different questions**:

- The **verifier** uses the sentinel: `MemberJoinedHousehold.PinHash` is `PinHash.NotSet`.
- The **decision** is its own non-null `bool RequiresPin` on the same event, because an empty
  verifier is indistinguishable from one that failed to project, and "this member deliberately has
  no credential" must never be a conclusion drawn from a missing value. `Add.Handle` mints both
  together from the hash it was handed, so they cannot drift.
- **Changing** a code afterwards uses separate events — `MemberPinSet` and `MemberPinCleared` —
  because they are two different household facts, and because a projection can only be told to blank
  a verifier by an event that means blanking.

Both booleans default to *requiring* a code, at the event and at both read models: a value that never
arrived asks for a PIN rather than opening a door.

## Scope

| Where | What changed |
|---|---|
| `Identity/Pin.cs` | `PinValidator` accepts four digits **or** nothing; `Pin.NotSet` documented as a real state |
| `Household/Members/Add/` | `Add` takes an optional PIN; `AddValidator` refuses a credential-less parent; `MemberJoinedHousehold` gains `RequiresPin` |
| `Household/Members/SetPin/` | **new slice** — Administrator-only `SetPin`, emitting `MemberPinSet` or `MemberPinCleared` |
| `Household/Members/Credentials/` | `MemberCredential` gains `RequiresPin`; clearing blanks the verifier. **Still no query method** |
| `Household/Members/Listing/` | `Member` gains `RequiresPin` — the **boolean only**, because `AllMembers` is `[AllowAnonymous]` |
| `Identity/IdentityEndpoints.cs` | `SignIn` signs a credential-less member in before the lockout check, and touches the counter on neither side |
| `Listing/MemberPicker.tsx` | reads `requiresPin` directly; the attempt-once-and-remember workaround is gone |

**Out of scope, deliberately:** a per-device or per-session trust window, a "who is this?" prompt on a
shared tablet, and any UI for `SetPin` beyond the command itself. `MemberCredential` **must never
gain a query method** — that absence is the mechanism keeping the verifier off the wire, and
`RequiresPin` is published through `Member` precisely so nobody has a reason to add one.
