# D4 — Children sign in by avatar tap; parents use a PIN

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** `Source/Varde/Identity/when_signing_in/` —
> `and_a_child_taps_her_own_face.cs`, whose own summary reads *"The whole of `D4`, finally reaching
> the server"*, plus `and_she_taps_it_five_times_in_a_row.cs` on the child side and
> `and_a_parent_taps_their_face_without_typing_anything.cs` on the parent side. ⚠️ **Those specs
> belong to [D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md), written a day later.**
> Between this ruling and that one, D4 was enforced nowhere and the backend actively contradicted it
> — see
> [`../backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](../backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md).
> **Raised by:** the product research in
> [`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §5, *"Auth — one
> pushback on your current design"*, against `Pin.cs` as it then stood

> ⚠️ **This file was written on 2026-08-10, four days after the ruling, and no contemporaneous record
> of the reasoning exists.** The Decision below is the ruling exactly as the
> [index](README.md) states it. The Reason is **reconstructed** from the research report named
> above, which recommends this arrangement in almost the ruling's words, and from the three later
> documents that argue from D4 —
> [`../backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](../backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md),
> [D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md) and
> [`../design/UX.md`](../design/UX.md) §3.1. Every claim below is attributed to the document it came
> from; where a document is quoted the words are that document's, not this one's.

## Decision needed

`Pin.cs` required four digits of every member, and its own comment gave the reason: *"because the
primary user is seven years old and signs in on a wall tablet several times a day."* The research
report read the same sentence as an argument for the opposite conclusion.

So: does a seven-year-old type a code to reach her own chore board, or does the tap itself sign her
in — and if the tap is enough, what happens the day a second child arrives?

## Why it's needed

Sign-in is the first thing in the daily loop and the only part of it a child cannot skip. Whatever it
costs, she pays several times a day, standing up, on a tablet in a hallway — and the app's whole
premise is that the loop is short enough to stay used.

It is also the decision that is cheapest to make once and most expensive to discover later. A PIN
that every member has is baked into the join command, the verifier, the picker and the lockout
counter; the escape hatch, if it is ever needed, has to be reachable without any of those changing
shape.

## Decision

**A child signs in by tapping her own avatar. No code. A parent or an administrator taps their
avatar and then types a four-digit PIN.**

**The escape hatch is stated with the ruling: add child PINs when a second child exists *and*
actually causes a problem** — not before.

## Reason

*Reconstructed. The three arguments below are the research report's, quoted; the fourth — how the
rule is recorded per member rather than per role — is [D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md)'s
and was decided later.*

**The friction is real and the threat is not.** The report puts it plainly: *"A 4-digit PIN typed
several times a day is a real barrier at seven, and right now it defends against a threat that
doesn't exist — there is no sibling."* That is a statement about this household in 2026, which is
why the ruling carries its own expiry condition rather than pretending the trade is permanent.

**The strongest adoption signal in the surveyed category is no login at all.** The report's evidence:
*"HomeHub (1.2k★, the strongest adoption signal of any self-hosted family app) is deliberately
no-login: 'trusted home network, zero auth friction for non-technical family.' OpenChore does the
same — kids authenticate by header session, PIN-gated admin panel only."* This ruling is the
half-measure between those two products and a per-member password: the surface that moves money and
changes the household keeps a credential, and the surface that only records a child's own day does
not.

**It was already a policy change rather than an architecture change.** The report again: *"Your
`IMemberSession` design already accommodates this — it's a policy change, not an architecture
change."* That turned out to be optimistic about the backend but exactly right about the seam:
identity was already server-side authority, so the question was only what the server accepts as
proof, never who it believes the caller is.

**Why the ruling could not stay a role check.** Not part of D4 — this is
[D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md), recorded here because a reader arriving
at D4 will otherwise infer the wrong mechanism. Inferring "no PIN" from `MemberRole.Child` matches D4
exactly today and cannot express *"the older child has a code and the younger does not"*, which makes
D4's own escape hatch a migration. So the fact is per member, `RequiresPin`, and `SetPin` moves it in
one command.

**What this decision does not buy.** A member with no PIN has no credential at all: anyone who can
reach the app *is* that member. D4 as indexed does not appear to have said so, and
[D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md) exists partly because the security
consequence deserved to be written down once rather than inferred from a validator. Read D12 before
touching any of this.

## Scope

The sign-in surface: `Source/Varde/Household/Members/Listing/MemberPicker.tsx`, which reads
`requiresPin` per member and only draws `Source/Varde/Components/PinKeypad.tsx` for a member who has
one. [`../design/UX.md`](../design/UX.md) §3.1 draws both halves and carries the keypad's own
decisions — no submit button, dots rather than digits, `‹` as the escape.

The server half is [D12](DECIDED-D12-a-member-may-have-no-credential-at-all.md)'s scope table and is
not repeated here.

**Out of scope, and stated as such:** a per-device or per-session trust window; a "who is this?"
prompt on a shared tablet; and any reading of this decision as a claim about security. The boundary
is the household LAN. This ruling is about **friction**, and it is only defensible while the network
boundary holds — see D12's *"The credential trade, stated plainly"*.

**The condition that reopens this:** a second child in the household who claims the first one's
chores. That is the threat the report names, and `Household/Members/SetPin` is the answer to it.
Nothing else reopens it — in particular, not a general wish for the app to feel more secure, which
the LAN boundary already answers better than four digits ever could.
