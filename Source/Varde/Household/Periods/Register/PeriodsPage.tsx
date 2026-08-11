import { PeriodsPanel } from './PeriodsPanel';

/**
 * Holidays and time away, on a screen a Parent can actually open.
 *
 * ── The disagreement this closes ─────────────────────────────────────────────────────────────────
 *
 * `Declare` and `Withdraw` are both `[Roles(Parent, Administrator)]`, and `Declare.cs` argues for
 * that in as many words: *"A parent or an administrator. A period is a household announcement, and
 * announcing one is an adult act — the child never declares one and never dismisses one; she sees
 * the banner."* The command is the considered decision.
 *
 * The only screen was `/parent/household`, which `AppShell` gates on `administrator`. In the seeded
 * household — Mamma an Administrator, Pappa a Parent — that means Pappa cannot type in the påske
 * dates, cannot take one back, and gets no explanation of why a thing the server would accept from
 * him has nowhere to be done. The route was narrower than the command by exactly one rank.
 *
 * ── Why a second screen rather than a wider door ─────────────────────────────────────────────────
 *
 * `HouseholdView` already names the two ways to close this and calls both the owner's: *"relax this
 * route to `parent` — it is the members table that wants administrator, not the periods — or mount
 * this panel a second time on a `parent` screen."* Its diagnosis is right and its first option is
 * the tidier one, and it is the one that cannot be taken here: relaxing `/parent/household` opens
 * `Members/Add` and `Members/SetPin` — both `[Roles(Administrator)]` — to a Parent as two controls
 * that can only ever fail. Gating them is the Kitchen pattern and it is an edit to
 * `Household/Members/`, which is not this change's to make.
 *
 * So the second option, which that comment sanctioned in advance. An administrator now meets the
 * panel twice, on this screen and at the foot of the members table, and that redundancy is the
 * honest cost: it is untidy and it is not a defect. **The follow-up is to drop `<PeriodsPanel />`
 * from `HouseholdView` and leave this as its only home**, at which point `/parent/household` goes
 * back to being about who lives here and nothing else.
 *
 * ── Why the page is this thin, and has no `PageHeader` ───────────────────────────────────────────
 *
 * `PeriodsPanel` owns its own query, its own commands, its own sheet **and its own title and
 * subtitle** — that is why it could be dropped into `HouseholdView` with one element and no
 * threading. A `PageHeader` above it drew *"Holidays and time away"* twice on one screen, once as
 * the `h1` and again as the panel's `h2` immediately underneath, with the same subtitle under each.
 * Seen in a browser rather than reasoned about; it reads as a rendering bug.
 *
 * The words are `household.periods.title` and there is no second, shorter key to use instead, so the
 * honest shape is to let the panel speak once. The cost is that this screen's first heading is an
 * `h2`. **The follow-up settles both at once**: when `<PeriodsPanel />` comes out of `HouseholdView`
 * and this is its only home, its heading becomes the page's `h1` and nothing else moves.
 *
 * Nothing here decides anything, so there is nothing here to specify.
 */
export const PeriodsPage = () => <PeriodsPanel />;
