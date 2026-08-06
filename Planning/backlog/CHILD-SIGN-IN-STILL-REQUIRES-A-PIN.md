# Child sign-in still requires a PIN, so D4 is not actually implemented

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

**Size by:** one changed slice (`Household/Members/Add`), one changed concept (`Identity/Pin`), one
changed endpoint (`Identity/IdentityEndpoints`), plus an ADR recording the credential trade.
