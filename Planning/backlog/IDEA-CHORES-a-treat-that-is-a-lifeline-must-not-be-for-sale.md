# Skjermtid is on the reward catalogue at a price, and for some people it is not a treat

🟡 **`RewardKind.Experience` names *skjermtid* as an example of something to price.** For a person
who uses it to regulate, pricing it means that on the day they were least able to earn, the thing
that would have helped is the thing that was withdrawn. **One boolean fixes it:** a reward that is
always available, has no price, and cannot be claimed.

Small record. The reasoning is the whole of it, and it is already made in
`../design/NEURODIVERGENCE.md` §3.10 and §5.6; this is the filing.

## What is actually true

`Rewards/RewardKind.cs`, in the `Experience` member's own documentation:

> *"Something to do rather than something to keep: skjermtid, filmkveld, velge middag, overnatting
> hos en venn, bake sammen. Priced like anything else, so it competes with money on equal terms."*

That sentence is right about three and a half of those five. `RewardOffering` has a `Price`, a
`UnlocksAt`, an `AvailableTo` and an `IsWithdrawn`, and **every reward on the catalogue is for sale**
— the only alternative the model offers is withdrawing it, which removes it entirely.

## Why it earns its place

**The line, and it is sharp:** an interest or a regulation strategy is legitimate as a *medium* and
harmful as a *lever*.

| Fine | Not fine |
|---|---|
| The reward catalogue contains something she chose to aim for | The thing she uses to cope is the currency the household pays in |
| «Filmkveld» at 40 kr — an evening with her parents, genuinely a treat | «Skjermtid» at 20 kr — twenty minutes of the thing that makes an overwhelming day survivable, withheld until the work is done |

**Why the second column is harmful rather than merely tacky.** Making a regulation strategy
contingent on performance means it is withdrawn exactly when performance is lowest — which is exactly
when it is needed. That is the mechanism by which a reward system becomes a punishment system with
nobody deciding to punish anybody, and it needs no new evidence to see: it follows from the
contingency itself.

**Be honest about the evidence tier.** The supporting literature here is thin and the design brief
labels it so: Wood (2021) on intense interests in education is autistic-authored argument rather than
a trial, and the monotropism account (Murray, Lawson & Lesser 2005,
<https://doi.org/10.1177/1362361305051398>) is theoretical with recent and thinly-validated
measurement. The one solidly-evidenced neighbouring result — performance-contingent reward producing
the largest undermining effect in Deci, Koestner & Ryan's meta-analysis at *d* = −0.88
(<https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf>) — is about
grading quality, not about pricing screen time, and stretching it to cover this would be exactly the
citation laundering this project has already deleted two claims for. **This is a mechanism argument
and a values call. It should be adopted for those reasons or not at all.**

The cost of being wrong is one boolean and one line of copy. The cost of being right and not building
it is a catalogue that holds a child's coping strategy hostage to her board.

## What it is

`RewardOffering.IsAlwaysAvailable` — default `false`.

An always-available reward:

- **has no price.** The `Offer` validator refuses one, in the same shape and for the same reason
  `DefineValidator` refuses a paying Plikt: *"silently discarding what a parent typed is worse than
  saying why"*;
- **cannot be claimed.** `ClaimValidator` refuses it. **Both checks, deliberately** — `domain.md` on
  the plikt/oppdrag rule: *"the definition-time check is the courtesy; the payment-time check is the
  invariant. Do not remove either."* An offering created before this rule existed, or flipped
  afterwards, must still be unclaimable today;
- **appears on the showcase anyway**, in its own group, as a statement rather than an offer:
  «Dette trenger du ikke kjøpe».

That last part is the feature. A boolean that merely hid the reward would be equivalent to never
offering it, and the household would go on discussing screen time with no shared record of the
household's position. The catalogue saying *this exists and is not for sale* is the artefact.

## What it touches

| Rule | Consistent? |
|---|---|
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases | Yes. It removes a way to lose access, and adds none. |
| [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) — the app never moves money | Yes, untouched. |
| [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) — a real opt-out, not a hidden one | Same family of thinking: the mechanic stays available for the households that want it, and the default is the one that cannot hurt. |
| `domain.md` — the catalogue prices three things in one currency, *"and that is the point"* | ⚠️ **This is the one it argues with.** The catalogue's whole design is that cash, an experience and a savings goal compete on equal terms, and this puts one item outside the market. The reconciliation: the currency argument is about *making a real trade*, and something you would never withhold was never a trade. `RewardKind`'s `<remarks>` should say so, next to the sentence that currently names skjermtid. |
| `domain.md` — no parental approval gating a reward | Yes. Always-available is the opposite of a gate. |
| `NEURODIVERGENCE.md` §3.10 — never infer an interest | Yes. A parent ticks a box; the app notices nothing. |
| `slice.md` invariant 7 — a `[ReadModel]` parameter carries no default value | The exception is a `bool` driven by `[SetValue<T>]`, which `IsWithdrawn` already is. `IsAlwaysAvailable` comes from `RewardOffered`, so it is an ordinary projected property and takes **no** default. |

## Which module and which slices

**Rewards.**

| Slice | Type | What changes |
|---|---|---|
| `Rewards/Catalog/Offer` | state change | `Offer` and `RewardOffered` gain `bool IsAlwaysAvailable`; the validator refuses a price on one — key `Offer_AlwaysAvailableCannotBePriced` |
| `Rewards/Catalog` | state view | `RewardOffering` carries it |
| `Rewards/Claim` | state change | `ClaimValidator` refuses it — key `Claim_AlwaysAvailableIsNotForSale` |
| `Rewards/Showcase` | composed view | a fourth group beside `Affordable`, `SavingUpFor` and `Locked`; excluded from all three, including the locked teasers, because something that is not for sale cannot be *nearly* for sale |
| `Rewards/Catalog/OfferRewardDialog.tsx` | React | one checkbox that disables the price field |

One event property. No new event, no new slice, no new read model.

## What is owed

**Done when:** a reward can be marked always-available; such a reward cannot be given a price and
cannot be claimed by anybody, whatever the balance or the level; it appears on the showcase in its own
group; and ordinary rewards behave exactly as they do today.

**Verify by:**
- `Source/Varde/Rewards/Catalog/Offer/when_offering_a_reward/and_an_always_available_reward_is_priced.cs`
  — refused.
- `Source/Varde/Rewards/Claim/when_claiming_a_reward/and_it_is_always_available.cs` — refused, **with
  a balance that would have covered it**, so the spec cannot pass for the wrong reason.
- `…/and_it_was_priced_before_the_rule_existed.cs` — an offering seeded with both a price and the
  flag is still unclaimable. This is the payment-time half of the double check and it is the one that
  is invisible if only the validator is specced.
- `Source/Varde/Rewards/Showcase/for_rewardShowcase/when_something_is_not_for_sale/` — present in its
  own group, absent from `Affordable`, `SavingUpFor` and `Locked`. Assert all four, because the
  interesting failure is a leak into one list, not an absence from all of them.
- **A mutation:** delete the `ClaimValidator` rule and confirm the payment-time spec goes red. If it
  does not, only the courtesy was built.

**Size by:** one event property, three changed slices, one changed dialog. The smallest item in this
set.

## What would make this a bad idea

- **It is a boolean encoding a household's parenting position**, and the household may hold a
  different one. Plenty of families price screen time deliberately and would find the app's refusal
  presumptuous. The defence is that this is opt-in — the default is `false` and the catalogue works
  exactly as it does today until somebody ticks it — but a feature that exists to express a position
  is a feature that argues.
- **The evidence is thin and this record says so twice.** If it is adopted, it should be adopted as a
  values call, and if it is later removed, that removal is not a regression.
- **A fourth group on the showcase is real cost on a screen with a clear job.** `RewardShowcase`'s
  `<remarks>` argue carefully for exactly three lists answering exactly three questions a child asks.
  A fourth answers a question she did not ask, and it is placed on her screen by an adult making a
  point. That may still be right; it is not free.
- **Nothing stops the same harm through a different door.** A parent can equally price «lese
  dinosaurbøker» or «tid med hesten», and no boolean will catch it. The flag makes one instance
  impossible and the underlying mistake remains one form field away — which is an argument for a
  sentence of guidance in the offer dialog as well, not instead.
