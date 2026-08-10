# A chore can be outgrown, and the only thing the app can do about it is delete it for everybody

🟡 **`Retire` is the whole vocabulary for a chore leaving a board, and it is household-wide,
permanent, and framed as an ending.** There is no way to say *she just does this now* — which is the
one outcome this product should be aiming at.

## What is actually true

`Chores/Retire/Retire.cs` is four lines and its `<remarks>` are right about what it is: *"Retired
rather than deleted. Every completion already recorded stays valid and every krone already earned
stays owed — the chore simply stops appearing on tomorrow's board."*

That is the correct model of **"the household does not do this any more."** It is the wrong model of
every one of these:

- «Pusse tenner» has happened every single day for four months and is now simply what she does.
- «Re sengen» is automatic for the nine-year-old and is the newest, hardest thing on the
  four-year-old's board.
- «Legge skittentøy i kurven» stopped needing a card in June and nobody wants to delete it, because
  deleting it says the household stopped caring about it.

`Retire` cannot express any of them, because it is a fact about the **chore** and these are facts
about a **member**. `ChoreDefinition.IsRetired` is a single boolean on a single definition, and
`Board.ForMember` filters every member's board through it.

## Why it earns its place

**The concrete situation.** It is January. The board has run since August. «Pusse tenner» has been
completed 150 times, 4 experience each. It has not been *thought about* since October. What it does
now is:

- occupy one of six card slots — `BoardCap.Default` is 6, and a slot spent on a solved problem is a
  slot not spent on the thing that still needs a card;
- keep paying experience for a behaviour that is no longer effortful, which is the one shape of
  reward the evidence base actually warns about. Deci, Koestner & Ryan's meta-analysis is benign
  about rewarding dull tasks (*d* = +0.18, not significant) precisely because there was no intrinsic
  motivation to undermine — the risk lives where the behaviour has become the person's own
  (<https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf>);
- and quietly teach that the board is a list of things you have always done, rather than a list of
  what the household is working on now. That is the state in which a child stops reading it.

**Graduation is the stated win condition of this whole product**, and the original research is blunt
that it should have been in v1: *"When a plikt becomes automatic, it graduates off the board with a
small ceremony… which is the win condition, not churn"*, and *"the success condition is that the app
becomes unnecessary for any given chore. Build graduation in from day one and treat it as the win,
not as churn"*
([`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §3.3, §8). It is
also the fading mechanism the token-economy literature says to plan for, rather than running a token
economy indefinitely.

**And it is the badge system that costs nothing to author.** The long-arc problem in
[`IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md`](IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md)
asks for something permanent and cumulative to accrue over a second year. A list of chores a member
has outgrown is exactly that — permanent, cumulative, never revocable, and **already written**,
because every entry in it is a chore a parent had already defined. No badge conditions to invent, no
achievement copy to write.

## What it is

**`Chores/Graduate` — a per-member fact that a chore has become automatic.**

- Appended to the **member's** stream, carrying the chore's title as it stood, in the same shape and
  for the same reason `ChoreCompleted` copies it: renaming the chore later must not rewrite what her
  history says she outgrew.
- The chore leaves **that member's** board and nobody else's. It stays on the catalogue, unretired,
  and stays on every other member's board.
- It shows on her profile as a permanent list — «Dette er bare noe du gjør nå». Never a count, never
  a percentage, never a comparison with anybody.
- **Every point of experience she earned from it stays.** Nothing is recalculated.

**One hard constraint: a Plikt may graduate and an Oppdrag may not.**

This is not a detail. Graduating an Oppdrag removes future income from a member for having got good
at the work — which is the exact mechanic
[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) exists to forbid: *"she
experiences months of pay cuts for getting better at her job. That is the inverse of how competence
works everywhere else."* A graduated Oppdrag is diminishing returns with a certificate. If a paid job
should stop being available, the parent retires it or reprices it, in the open, as a household
decision.

## What it touches

| Rule | Consistent? |
|---|---|
| [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) | Yes, **because of the Plikt-only rule.** Without that rule this record is a re-introduction of the thing D1 deleted, and it would arrive looking like a feature. |
| [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) — only an Oppdrag carries money | Yes, and it gives the distinction a second job: kind now decides both what a chore pays and whether it can be outgrown. Worth stating in `ChoreKind`'s `<remarks>`. |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases | Yes. Experience earned stays; the board gets shorter, which is not a total. |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — no comparison between members | ⚠️ **The risk.** Two children, one of whom has outgrown «Re sengen» and one of whom has not, is a visible difference in capability rendered by the app. The mitigation is that the list is on each member's **own** profile and never on the family view, and that the other child's board is simply unchanged — nothing announces the graduation to anybody else. |
| [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) — nothing counts non-completion | Yes, and it must stay so: **graduation may never be suggested by the app.** "She has done this 90 days running, shall we graduate it?" is prediction (`NEURODIVERGENCE.md` §6.8) built on a completion rate (§6.4). A person decides, from living in the house. |
| `slice.md` invariant 5 — copy what the fact was worth | Yes — the title travels on the event. |
| `slice.md` invariant 8 — one `[ChildrenFrom]` per model, and beware the `[AddFrom]` collision | Graduations get **their own read model** on the member's key, sibling to `MemberCompletionLog`. Whether two `[ChildrenFrom<T>]` collections of different event types can share one model is not known here, and `Progression/Standing/CompletionLog.cs` is the reason to be conservative rather than clever. |

## Which module and which slices

**Chores**, surfaced in **Progression**.

| Slice | Type | Contents |
|---|---|---|
| `Chores/Graduate` *(new)* | state change | `Graduate(MemberId, ChoreId)`, Parent/Administrator, `ICanProvideEventSourceId` → the member; `Provide` reads the `ChoreDefinition` by its own id, as `Chores/Complete` does; `ChoreGraduated(ChoreId, ChoreTitle Title, DateOnly GraduatedOn)`; validator refuses an Oppdrag, a retired chore, and one already graduated for this member |
| `Chores/Graduate` | state view | `MemberGraduations(MemberId, IEnumerable<GraduationEntry>)`, `[ChildrenFrom<ChoreGraduated>(key: nameof(ChoreGraduated.ChoreId))]` |
| `Chores/Board` | composed view | a graduated chore is off that member's board — the same filtering shape `MemberSetAside` already uses |
| `Progression/Profile` | composed view | the list on the member's own profile |

**Is there an un-graduate?** Yes, and its framing is the whole of its design. Habits lapse and a chore
may need to come back. `Chores/Graduate` should carry a second command returning it —
`ChoreReturnedToTheBoard` — and **the app must never state a reason, never link it to a lapse, and
never count how often it has happened.** A chore coming back because it was noticed to be slipping is
a penalty if the app says so and an ordinary parental decision if it does not. This is the single
most likely place for this feature to turn into the thing `domain.md` forbids.

## What is owed

**Done when:** a parent can mark a Plikt as outgrown for one member; that chore leaves only that
member's board; every other member's board is unchanged; the experience already earned is unchanged;
an Oppdrag cannot be graduated; and the member's profile shows what she has outgrown as a permanent
list with no count attached.

**Verify by:**
- `Source/Varde/Chores/Graduate/when_graduating_a_chore/and_it_is_an_oppdrag.cs` — **refused.** This
  is the D1 guard and it is the spec that matters most in the folder.
- `…/and_it_is_a_plikt.cs` — one `ChoreGraduated` on the member's stream and nothing else.
- `…/and_it_was_already_graduated.cs` — refused.
- `Source/Varde/Chores/Board/for_boardState/when_building_the_board/and_a_chore_was_graduated.cs` —
  absent from her board.
- `…/and_a_sibling_graduated_it.cs` — **still present** on this member's board. The per-member
  guarantee, asserted rather than assumed.
- `Source/Varde/Progression/Standing/for_MemberStanding/when_a_chore_is_graduated.cs` — **no total
  moves.** Assert all four. It is the "nothing decreases" invariant, and it is exactly the kind of
  thing that would be quietly broken by a well-meaning "tidy up her totals" change.
- **A mutation:** relax the validator to allow an Oppdrag and confirm the first spec goes red. Without
  that, the Plikt-only rule is a paragraph.

**Size by:** one new slice carrying two commands, two events and a read model; two changed composed
views. Two to three slices.

## What would make this a bad idea

- **A parent deciding a child has outgrown something is a judgement about the child**, delivered by
  an app, and it can land as *"you do not get points for that any more."* The intended reading —
  *"this is just who you are now"* — depends entirely on copy and on it being said in the kitchen
  first. The app cannot guarantee either. A version where the **member** asks for the graduation, and
  a parent records it, is probably better and is not what this record proposes, because it needs a
  request mechanism the app does not have.
- **The return path is a penalty with the labels filed off**, however carefully it is worded. Putting
  «Pusse tenner» back on a nine-year-old's board is a visible statement, and the fact that the app
  says nothing does not mean nothing was said. If the return cannot be made humane, the honest
  version of this feature is that graduation is **irreversible**, and a lapsed habit needs a
  differently-named chore.
- **It may simply never get used.** Retiring a chore is already possible and already rare; adding a
  second, subtler removal verb assumes a parent doing catalogue maintenance thoughtfully, months in.
  That is precisely the behaviour that
  [`DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md`](DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md)
  argues has no budget left.
- **Six-card boards do not have a slot problem yet.** The board-slot argument above assumes a full
  catalogue; with ten chores and one child it is theoretical, and the over-justification argument is
  the one doing the real work. Leading with the slot count would be overstating the case.
