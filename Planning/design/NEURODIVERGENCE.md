# Neurodivergence — design brief

> **Status:** research + design proposal. Nothing in here is built. 2026-08-06.
> Written to be read alongside `UX.md` (§4 conflicts directly with parts of it),
> `HOUSEHOLD.md` and `KITCHEN.md`.

Varde is a chore and reward app for one household in which **the primary child
user and at least one adult are autistic**. This document is not an accessibility
appendix. A gamified chore app is, structurally, the single most demand-dense
piece of software a household can own, and the population it is being built for
is the one for whom demands are most expensive. That is either the reason the app
fails or the reason it is good, and which one it turns out to be is decided by
design decisions that are being made right now.

The argument in short:

1. Varde has already made most of the hard calls correctly, and mostly for the
   wrong reasons — "nothing can decrease" was adopted because it is kind to a
   seven-year-old, and it happens to be the single most important anti-compliance
   guarantee available (§2).
2. The two mechanics that are still wrong are the **streak** and the **ambient
   kiosk board**, and both are wrong in the same way: they publish a standing
   claim about a person that only ever gets harder to satisfy (§4).
3. The biggest untapped win is not on the child's surface at all. It is executive
   function support for the **adult who has to author and operate the system**
   (§3.11).

---

## 0. How to read the evidence in this document

Autism research has a quality problem that matters here: a large fraction of the
literature measures autistic people against neurotypical norms, was designed
without autistic input, and studies laboratory tasks that predict very little
about a Tuesday morning. Meanwhile some of the most explanatory ideas in the
field — monotropism, the double empathy problem, autistic burnout — originate
with autistic researchers and have thin but rapidly growing empirical support.

Every claim below carries one of these tags:

| Tag | Means |
|---|---|
| **[PR]** | Peer-reviewed, replicated or meta-analytic. Treat as established. |
| **[PR-thin]** | Peer-reviewed but single-study, contested, or with known methodological problems. Named, with the problem stated. |
| **[CBPR]** | Community-based participatory research — autistic-led or co-produced, peer-reviewed. Small samples, high ecological validity. The most useful category for this document. |
| **[COM]** | Autistic community consensus. Not research. Consistent enough across decades of first-person accounts to design on, and stated as such. |
| **[PRAC]** | Practitioner practice with little or no controlled evidence. Widely used; may be wrong. |
| **[EXT]** | My own extrapolation from the above to this specific product. No evidence at all; argument only. |

The design recommendations in §3–§6 are all **[EXT]** unless they say otherwise.
The evidence constrains them; it does not produce them.

---

## 1. The evidence base

### 1.1 Executive function

**[PR]** The best single summary is Demetriou et al. (2018), a meta-analysis of
235 studies: a broad, moderate executive function difference (Hedges' g ≈ 0.48)
that is *not* localised to one domain — it shows up in flexibility, planning,
working memory, generativity and inhibition roughly evenly, and does not narrow
with age.
<https://www.nature.com/articles/mp201775>

Three cautions that change what you can do with that number:

- **Lab tasks under-predict daily life.** The gap between performance-based EF
  measures and informant-report measures (BRIEF) is large and consistent. The
  everyday impairment is bigger than the lab impairment, because real tasks are
  self-initiated, unstructured and interrupted, and lab tasks are none of those.
  Design for the unstructured case.
- **"Deficit" framing is contested.** Autistic researchers argue much of what is
  measured as inflexibility is better explained as the cost of leaving an
  attention tunnel (§1.2), not as a broken switching mechanism. The predictions
  differ: a broken switch says *train switching*; a tunnel says *stop making them
  switch*.
- **It is a group mean over an enormously spiky population.** A spiky profile —
  strong in some domains, severely impaired in others, in the same person — is
  the rule, not the exception. Any feature that assumes a uniform ability level
  will be wrong for everybody.

**Prospective memory is the finding with the most direct product consequence.**
**[PR]** Landsiedel, Williams & Abbot-Smith (2017), a meta-analysis and
systematic review, found **time-based prospective memory impaired in autism while
event-based prospective memory was largely intact** — remembering to do something
*at 15:00* is hard; remembering to do it *when you come in from school* is much
less so.
<https://link.springer.com/article/10.1007/s10803-016-2987-y>

That is direct empirical support for a decision Varde has already made for other
reasons: routine anchors ("etter frokost") over clock times. See §3.4, where it is
also qualified.

**Time perception.** **[PR-thin]** The "time blindness" story is much better
evidenced in ADHD than in autism. Casassus et al. (2019), a systematic review of
time perception in autism, found mixed and methodologically heterogeneous results
with no clean overall deficit.
<https://onlinelibrary.wiley.com/doi/10.1002/aur.2170>
**[COM]** Autistic self-report of losing hours is nonetheless near-universal, and
monotropism explains it without needing a timing deficit: you do not lose track of
time, you lose track of *everything that is not the thing you are doing*, and time
is one of those things. Design as if time perception is unreliable; do not claim
the literature says why.

### 1.2 AuDHD — treat it as the default, not the edge case

**[PR]** Co-occurrence is high enough that designing for "autism, and separately
ADHD" is the wrong shape. Lai et al. (2019), a meta-analysis of co-occurring
conditions in autism, put ADHD at ~28 %; Rong et al. (2021) put it at ~38 %.
DSM-5 (2013) permitted the dual diagnosis for the first time, so anyone diagnosed
before then was systematically under-counted, and the true figure is probably
higher again.
<https://www.thelancet.com/journals/lanpsy/article/PIIS2215-0366(19)30289-5/fulltext>

What AuDHD changes for this product, and it is not a small thing:

| | Autistic pull | ADHD pull | The AuDHD result |
|---|---|---|---|
| Novelty | costly, avoided | sought, required | a routine that is both necessary and unbearable |
| Structure | wanted | resisted | wants the plan, cannot follow the plan |
| Task entry | needs a tunnel | needs interest or urgency | starting is the hardest single act of the day |
| Day-to-day variance | moderate | extreme | **capacity is not predictable from yesterday** |

That last row is the design consequence. **[EXT]** Any feature that assumes today
resembles yesterday — a target, a streak, an average, a "you usually do three" —
is calibrated on a distribution the user does not have. This is the argument
against the streak in §4, and for the capacity signal in §3.9.

### 1.3 Monotropism

**[PR-thin, CBPR]** Monotropism is the theory that autistic attention is drawn
strongly to a small number of interests at a time, leaving fewer resources for
everything outside the current tunnel. It originates with autistic theorists Dinah
Murray and Wenn Lawson (with Mike Lesser), and is increasingly treated by autistic
researchers as the most explanatory single account of autism — Milton has argued
it does more work than any competing model.

- Murray, Lawson & Lesser (2005), *Attention, monotropism and the diagnostic
  criteria for autism*, Autism 9(2).
  <https://journals.sagepub.com/doi/10.1177/1362361305051398>
- <https://monotropism.org/> — the community reference site, with the Monotropism
  Questionnaire and its validation work.

Empirical status, honestly: the 2005 paper is theoretical. The measurement work
(the Monotropism Questionnaire, developed with substantial autistic involvement)
is recent and its predictive validation is still thin. It is the best *design*
model available and it is not yet the best-evidenced one. I am going to use it
anyway, because every one of its predictions is independently reported by autistic
adults **[COM]** and because the alternative models produce worse software.

**What it predicts, and what each prediction means for Varde:**

| Prediction | Consequence for this app |
|---|---|
| Switching tracks is expensive because the tunnel must be *exited and re-entered*, and re-entry costs as much as entry | A completion flow that navigates away, or a sign-out that discards state, charges the full re-entry cost. §4 on the 90-second timeout. |
| Interruption does not pause the tunnel, it destroys it | **The app must never initiate contact.** No notifications, no pop-ups, no "still there?" This is already Varde's position (`HOUSEHOLD.md` §5.6) and it should be promoted from "not yet decided" to a principle. |
| "Just start it" is not advice, because entering a tunnel is not volitional | An initiation cue is a different artefact from a reminder. §3.3. |
| Transitions need runway in *and* out | Forewarning matters — but forewarning delivered by a device that interrupts you is itself the harm. §3.4. |
| A tunnel aligned with the task is the most productive state available | Do not fragment work into many small demands to be "helpful". Two chores that are actually one job should be one card. §3.2. |

**The strategic reading:** an app for monotropic people should aim to be *entered
rarely and exited cleanly*, not to be sticky. Every engagement metric a normal
product optimises is, here, a measure of harm. Varde's three-tap loop is already
built on this instinct; §3 makes it explicit.

### 1.4 Demand avoidance / PDA

This is the section that matters most for a chore app, and the one with the
weakest evidence.

**What it is.** **[PRAC]** PDA — Pathological Demand Avoidance, described by
Elizabeth Newson in the 1980s–2000s — names a profile in which everyday demands
provoke an anxiety response strong enough to make compliance genuinely
impossible, not merely unwanted. The critical and counter-intuitive features:

- The demand does not have to be unreasonable, unkind, or unexpected.
- **It does not have to come from someone else.** Self-imposed demands trigger it
  too — including a task the person chose, wants, and agreed to five minutes ago.
- It is not oppositional. The person often wants to do the thing and cannot.
- Perceived loss of autonomy is the trigger, more than the content of the task.

**Evidence status — be honest about this.** **[PR-thin]** PDA is **not** in
DSM-5-TR or ICD-11. Newson et al. (2003) proposed it as a distinct syndrome
<https://adc.bmj.com/content/88/7/595>; Green et al. (2018) argued in *Lancet
Child & Adolescent Health* that it is "symptoms but not a syndrome"
<https://www.thelancet.com/journals/lanchi/article/PIIS2352-4642(18)30044-0/fulltext>;
Kildahl et al. (2021), a systematic review in *Autism* covering 13 peer-reviewed
studies, concluded that "evidence that PDA is either a separate disorder or
constitutes a stable subtype or trait in autistic individuals is currently
lacking" — and noted that almost all of it rests on parent report, with the
perspective of PDA'ers themselves largely absent
<https://journals.sagepub.com/doi/10.1177/13623613211034382>.
The UK National Autistic Society and the PDA Society describe it as a *profile*
of autism rather than a diagnosis
<https://www.pdasociety.org.uk/what-is-pda-menu/about-autism-and-pda/>.
**[COM]** Many autistic adults reframe the acronym as **Persistent Drive for
Autonomy** — a community term, not a research one, and a better description of
the phenomenology than "pathological".

**The design position I am taking, and why it does not depend on the diagnosis
being real.** Every mitigation for a PDA profile — declarative phrasing, real
opt-outs, choice of order, no deadlines, no evaluation — is *also* good design for
every other user in the household, costs nothing to implement, and removes nothing
from anyone. The expected value is positive even if PDA is never validated as a
construct. This is the rare case where you should design for the contested thing.

**Declarative language.** **[PRAC]** The most concrete tool in this space. The
distinction is between *imperative* language, which requires a response (comply or
refuse), and *declarative* language, which shares information and leaves the
response space open. Popularised for this population by Linda K. Murphy's
*Declarative Language Handbook* (2020) <https://www.declarativelanguage.com/> and
by the PDA Society's low-demand guidance. It has no controlled evidence behind it.
It is nonetheless the highest-leverage change available to this app, because a
chore app is made almost entirely of sentences that tell someone to do something.

The mechanism, stated precisely, because it is easy to get wrong:

> An imperative creates a slot in the conversation that only two things fit into:
> compliance or refusal. A declarative creates no slot. The person is left holding
> a fact and their own agency, which is the only combination that produces action
> under a demand-avoidant profile.

It is **not** politeness. "Would you mind emptying the dishwasher?" is an
imperative in a coat — the slot is still there, and adding "would you mind"
adds a social obligation on top of the practical one. Nor is it hinting. It is
saying the true thing about the world and stopping.

A full before/after table for Varde's real surfaces, in both languages, is §3.1.

### 1.5 Interoception, burnout, shutdown and meltdown

**[PR-thin]** Interoception — the sense of the body's internal state — is
commonly reported as atypical in autism, but the research is methodologically
contested. Garfinkel et al. (2016) found a *discrepancy* between interoceptive
accuracy and interoceptive sensibility associated with anxiety, rather than a
simple deficit; the heartbeat-counting tasks the field relies on have been
criticised as measuring beliefs about heart rate rather than perception of it.
**[COM]** First-person reports of not noticing hunger, thirst, fatigue, needing
the toilet, or being close to overwhelm until it is acute are near-universal and
consistent.

**[CBPR]** **Autistic burnout** is the best-defined of these and comes from
genuinely co-produced research: Raymaker et al. (2020) defined it from autistic
accounts as chronic exhaustion, **loss of skills**, and reduced tolerance to
stimulus, lasting three months or more, caused by life stressors — including
masking and unrelenting demands — exceeding available supports.
<https://www.liebertpub.com/doi/10.1089/aut.2019.0079>

The phrase that should shape this product is **loss of skills**. In burnout, a
person stops being able to do things they could do last month. Not "won't" — the
capability is gone, temporarily.

**[COM]** **Shutdown vs meltdown**: both are responses to overwhelm past capacity.
A meltdown is outward (crying, shouting, movement); a shutdown is inward
(withdrawal, going non-speaking, immobility). Neither is a behaviour to be
managed; both are the end of a process that began much earlier. Shutdown is
systematically under-recognised because it looks like compliance.

**[EXT] What Varde must therefore never do:**

- Model a member's normal as a target. A person in burnout will fail against
  their own baseline, at the worst possible moment, and the app will tell them so.
- Treat a run of empty days as a signal that needs surfacing to anyone. It is the
  parent's job to notice a child who has stopped doing things, and they will
  notice it by living with her, not by reading a chart.
- Add any demand to a low day. Including the demand to *record* that it is a low
  day — see §3.9, where the capacity signal is deliberately never prompted.

### 1.6 Alexithymia

**[PR]** Roughly half of autistic people meet criteria for alexithymia —
difficulty identifying and describing one's own emotions — against 5–10 % in the
general population. Kinnaird, Stewart & Tchanturia (2019), systematic review and
meta-analysis in *European Psychiatry*, is the standard reference.
<https://www.cambridge.org/core/journals/european-psychiatry/article/investigating-alexithymia-in-autism-a-systematic-review-and-metaanalysis/6C9A81F2A48FF6D2F27C0BEFC0431E32>

**[PR]** The *alexithymia hypothesis* (Bird & Cook, 2013, *Translational
Psychiatry*) goes further: many emotional differences attributed to autism track
co-occurring alexithymia rather than autism itself.
<https://www.nature.com/articles/tp201361>

**[EXT] Consequence, and it kills a feature almost every family app ships:** a
mood check-in — five faces, "how are you feeling today?" — is unanswerable for
about half of the intended users. What it collects is not mood; it is *the
answer the user believes is expected*, produced under time pressure. That is
masking, implemented as a tap target, and it also poisons any data built on it.

If a member's state must be captured at all, capture **capacity**, not emotion:
"lite i dag" is a claim about the day and the body that people can actually make,
where "trist / glad / sint" is a claim about an interior state that many cannot.
And any such control needs a first-class *I don't know* that is a real answer
rather than a dismissal. See §3.9 and §6.1.

### 1.7 Autistic inertia

**[CBPR]** Buckle, Leadbitter, Poliakoff & Gowen (2021), *"No Way Out Except From
External Intervention": First-Hand Accounts of Autistic Inertia*, Frontiers in
Psychology — a participatory study, and the best single source on this.
<https://www.frontiersin.org/articles/10.3389/fpsyg.2021.631596/full>

Findings that matter here:

1. **Difficulty starting and difficulty stopping are the same phenomenon.** The
   stopping half is ignored by essentially all task software. A person who cannot
   disengage from a task is in exactly as much difficulty as one who cannot begin,
   and is more likely to be praised for it.
2. It is **not** laziness, avoidance, or lack of motivation — participants
   described wanting intensely to act and being unable to, and described that gap
   as distressing in itself.
3. **External input helps** — most of all the *social presence* of another person
   working nearby. This is the empirical basis for body doubling (§3.3).
4. **Alarms and reminders alone were ineffective for most participants.** This is
   the finding the whole reminder industry is built against, reported by the
   people it is built for.
5. What did help, alongside social presence: **breaking a task down to a minimal
   first step**, environmental scaffolding, and — awkwardly for this document —
   time-sensitive prompts that created genuine urgency.
6. Being pushed at the wrong moment makes it worse. Participants also described
   *excessive segmentation* as a planning problem in its own right.

**[EXT]** Points 3, 4 and 6 together are the whole design problem. The thing that
helps is another person; the thing that harms is pressure; and the thing software
is best at — the alarm — is the thing participants said does not work. Software is
extremely good at pressure and extremely bad at being another person. The correct
conclusion is that **the app should make it easy for a human to do the helping**,
and should not attempt to do it itself. That is, conveniently, already Varde's
stated constitution: *the app reports; a parent acts in person.*

**The honest tension in point 5.** Urgency does help some autistic people start,
and this document argues against deadlines (§3.3, §6.12) on Self-Determination
Theory grounds. Both are true, and the resolution is *who supplies the urgency*: a
deadline the app imposes is a control the user did not choose and cannot decline;
an urgency the user manufactures for themselves — a self-started timer, a "I'll do
it before dad gets back" — is autonomy-preserving and is exactly what the
participants were describing. Varde should make self-imposed urgency easy and must
never manufacture urgency on a member's behalf. Point 5 is also the strongest
support in the literature for `FirstMove` (§3.3), and point 6 is the reason
`ChoreSteps.Most` is 5 rather than 15 (§5.2).

### 1.8 Sensory processing

**[PR]** Sensory hyper- and hypo-reactivity is a DSM-5 diagnostic criterion (B4)
and is reported by the large majority of autistic people. Robertson &
Baron-Cohen (2017) in *Nature Reviews Neuroscience* is a solid overview of the
perceptual findings. <https://www.nature.com/articles/nrn.2017.112>

**[PR / standards]** The relevant implementable standards already exist and should
simply be adopted as floors:

- WCAG 2.2 **2.3.1** — nothing flashes more than three times per second.
- WCAG 2.2 **2.2.2** — any motion lasting over five seconds can be paused,
  stopped or hidden. *An always-on kiosk with a 45-second rotating panel is
  squarely in scope for this.*
- WCAG 2.2 **2.3.3** (AAA) — motion animation from interactions can be disabled.
- W3C **Making Content Usable for People with Cognitive and Learning
  Disabilities** (COGA) — the most useful single document for this whole brief,
  and one almost nobody implements. <https://www.w3.org/TR/coga-usable/>

**[COM]** Consistently reported and worth designing around even though the
research is weak: peripheral motion is more aversive than motion you are looking
at; maximum contrast (pure black on pure white) is uncomfortable for sustained
reading; large saturated fills are more fatiguing than the same hue at lower
chroma; a light source in a room you live in that cannot be turned off is a
low-grade continuous cost.

Varde's kiosk is a large, permanently lit, permanently moving rectangle in the
room the household spends most of its waking time in. §3.6 and §4.5.

### 1.9 Change, transition and uncertainty

**[PR]** "Insistence on sameness" is DSM-5 criterion B2, but the better-evidenced
mechanism underneath it is **intolerance of uncertainty**. Boulter et al. (2014)
found IU statistically mediates the relationship between autism and anxiety in
children and adults.
<https://link.springer.com/article/10.1007/s10803-013-2001-x>

**[EXT]** That reframing changes what the app should do. If the problem were
sameness-for-its-own-sake, the answer would be "never change anything". If the
problem is uncertainty, the answer is: **change is fine, being surprised is not.**
A schedule that changes with notice, a reason, and an explicit statement of what
is *not* changing is materially easier than a schedule that silently differs.

Varde computes the board per member per day from a weekday mask. Nothing in the
model or the UI marks a day as different from the last one, which means every
change is delivered as a surprise. §3.5 and §5.4.

### 1.10 Double empathy, and the stance this document takes

**[PR-thin, CBPR]** Milton (2012), *On the ontological status of autism: the
"double empathy problem"*, argues the communication breakdown between autistic and
non-autistic people is **mutual** — a difference in norms between two parties, not
a deficit in one. <https://kar.kent.ac.uk/62639/> Supporting experimental work
exists (Crompton et al. 2020 on information transfer within and across
neurotypes) and the model is now widely accepted in autism research.

**[EXT]** The consequence for a piece of software is not sentimental. It is a test
you can apply to any feature:

> Does this feature help the user do the thing they are trying to do, or does it
> help the user *appear* the way the household expects?

A chore card that says "the dishwasher is full" passes. A prompt that says "say
thank you to your brother" fails. A completion animation passes; a mood check-in
that asks a child to render her interior state in a form a parent can read fails.
Varde's existing scope — concrete household work, never social behaviour — puts it
on the right side of this line by construction, and that is worth stating
explicitly so nobody later adds the feature that crosses it.

---

## 2. The hard tension: a reward system is a token economy

Varde pays experience points and kroner for completing prescribed tasks, tracks
each member's accumulation, and gates access to better-paid work behind that
accumulation. That is a **token economy**. Token economies were formalised by
Ayllon & Azrin in the 1960s, are a core component of Applied Behaviour Analysis,
and ABA is the intervention that a large and vocal part of the autistic adult
community describes as having harmed them.

There is no way around this by renaming things. Either the argument gets made or
the app is built on an unexamined assumption. So:

### 2.1 What the autistic critique of ABA actually says

**[COM]** The community objection is not primarily "rewards are bad". It is:

1. **The target behaviours were wrong.** Eye contact, quiet hands, "appropriate"
   play, not stimming, indistinguishability from peers. ABA's founding success
   criterion (Lovaas, 1987) was literally indistinguishability. The critique is
   that the intervention suppressed self-regulation and self-expression to produce
   an appearance.
2. **It taught compliance as a terminal value.** Being trained that an adult's
   instruction overrides your own bodily signals, for years, is a poor preparation
   for having boundaries later.
3. **It taught masking**, and masking has consequences.

**[PR-thin]** The most-cited empirical claim — Kupferstein (2018), reporting
elevated PTSD symptoms in autistic people exposed to ABA — has real
methodological problems: convenience sampling, unvalidated exposure and outcome
measures, no diagnostic verification, and a published rebuttal (Leaf et al.,
2018). It should not be leaned on. Cite it only alongside its critique.

**[PR]** The *well*-evidenced end of this argument is masking, and it is strong
enough to carry the whole case on its own. Camouflaging is associated with
poorer mental health outcomes, and Cassidy et al. (2018, *Molecular Autism*) found
camouflaging to be a risk marker for suicidality in autistic adults —
independently of depression and anxiety.
<https://molecularautism.biomedcentral.com/articles/10.1186/s13229-018-0226-4>
Cage & Troxell-Whitman (2019) found similar associations with anxiety, depression
and stress.

So the defensible form of the argument is: **a system that rewards a person for
appearing a certain way is training a behaviour with a documented association
with serious harm.** That is a much narrower and much more solid claim than
"reward systems are bad", and it happens to be a claim Varde can satisfy.

### 2.2 What Self-Determination Theory adds

**[PR]** SDT (Ryan & Deci) says motivation is supported by three needs: autonomy,
competence and relatedness. Deci, Koestner & Ryan's 1999 meta-analysis of 128
experiments is the key result: **tangible rewards that are expected and contingent
on task performance reliably undermine intrinsic motivation**; unexpected rewards
and verbal/informational feedback do not, and can enhance it.
<https://selfdeterminationtheory.org/SDT/documents/1999_DeciKoestnerRyan.pdf>

The mechanism SDT names is the one that resolves this whole section. A reward has
two possible functional meanings, and the same reward can carry either:

| | **Informational** — supports motivation | **Controlling** — undermines it |
|---|---|---|
| What it says | "here is what you did" | "here is what you must do to get this" |
| Expectation | after the fact, or non-salient | announced in advance as the reason |
| Contingency | on doing the thing, loosely | on doing it a particular way, tightly |
| Surveillance | none | performance is watched and judged |
| Deadlines | none | present |
| Comparison | none | ranked against others |
| Losable | no | yes — response cost, forfeiture |
| Refusable | yes, at no cost | no, or at a cost |

**[EXT]** Read down the right-hand column and note how much of it Varde has
already ruled out on other grounds: no quality scoring (surveillance), no point
deduction (losable), no penalties (losable), no sibling leaderboards (comparison),
nothing that can decrease (losable). Four of the seven controlling features are
already structurally impossible. The name of the product is an argument for the
fifth.

What is **not** yet ruled out: deadlines (the streak is one, delivered daily), and
refusability (there is currently no way to decline a card, and no way to be a
member of this household without being in the game).

### 2.3 What the autistic critique adds that SDT does not

**[EXT]** SDT is a general theory of motivation and is neurotype-blind. Two
additions from the autistic literature that SDT does not cover:

1. **Which behaviours are being selected.** SDT will tell you a reward is
   controlling; it will not tell you the behaviour is *normative rather than
   functional*. The double empathy problem (§1.10) supplies that test. Varde
   rewards emptying a dishwasher, which is a real outcome in the physical world.
   That is much closer to a job than to compliance training, and the moral
   difference between "6 kr for the dishwasher" and "a token for eye contact" is
   not a matter of degree — they are different activities that happen to share a
   mechanism.
2. **The cost of a refusal is different.** In a neurotypical model, declining a
   task is a choice. Under a demand-avoidant profile (§1.4) or in inertia (§1.7)
   the person may be *unable* to act on something they want to do. A system that
   only distinguishes "did" from "did not" therefore silently encodes "able" as
   "willing", and every consequence attached to non-completion lands on the wrong
   thing.

### 2.4 The opinionated answer

**A reward system supports autonomy when the reward is a record, and becomes
compliance training when the reward is a price.** Concretely, five mechanisms
decide which one you have built. Varde has three of them and needs two.

| # | Mechanism | Status in Varde |
|---|---|---|
| 1 | **Nothing can ever be taken away.** No deduction, no forfeiture, no expiry, no response cost. A reward that can be removed is a punishment in a good mood. | ✅ Already a hard constraint. The best decision in the project. |
| 2 | **The reward is never the reason offered.** The app records what happened; it does not bargain in advance. No "do three and you get…". | ✅ Structurally — the app has no way to offer a deal. Keep it that way. |
| 3 | **What is rewarded is work, never conduct.** Physical outcomes in the world; never social behaviour, emotional expression, attitude, or effort-as-judged. | ✅ By scope. §6 names the features that would break it. |
| 4 | **Every task is refusable at zero cost.** A "not today" that costs nothing, records nothing, and shows nothing. This is what converts a card from a demand into an offer. | ❌ **Missing.** §3.8. |
| 5 | **The game itself is opt-out, per member, without leaving the household.** A member can turn off levels, XP, streaks and teasers and still be on the board, still do chores, still be paid. | ❌ **Missing.** §3.12. |

Mechanism 5 is the one that makes the whole thing honest. If the points cannot be
declined, they are not a record — they are the terms of participation, and a
household member who finds them stressful has no exit that is not "stop
participating in the household". With the switch, the points are a thing offered
to people who like points, which is what they should always have been.

**[COM]** And many autistic people *do* like points — genuinely, not as
internalised compliance. Collections, completion, ordered sets, a number that only
goes up, a visible system with legible rules: these are not incidental pleasures
for a lot of autistic people, and building an app that refuses to offer them on
ideological grounds would be its own kind of condescension. The answer is not to
remove the game. It is to make it declinable.

### 2.5 Defaults

**[EXT]** Where a setting exists, the default is a design position, not a
neutral one. The rule I would apply:

> **Default on** what is a *record*. **Default off** what is a *demand*.

| Feature | Default | Because |
|---|---|---|
| Experience and levels | **on** | A record of what you did. Monotonic. Declinable. |
| Money owed for oppdrag | **on** | A record of a debt somebody owes you. |
| Unlock ladder | **on** | Nothing is lost; new work appears. |
| Locked teasers | **on for children, off for adults** | Information about the future for someone who wants it; clutter for someone running the house. |
| Streak | **off** | The only mechanic in the app that gets harder every day you succeed. §4.11. |
| Celebration animation | **quiet tier** | §3.6. The full tier stays available. |
| Sound | **off** | ⚠️ **Not "already correct" — there is nothing to be correct.** No audio exists anywhere in the tree: no `Audio`, no `AudioContext`, no `speechSynthesis`, and no `Sound` dimension on `MemberPreferences` beside `Celebration`, `Motion` and `Palette`. This row read *"already correct"* and described a setting that has never existed; **off by default is true only because nothing can be on.** See [D19](../Decisions/DECIDED-D19-the-app-is-silent-the-board-is-not.md). |
| Capacity signal | **available, never prompted** | §3.9. |

---

## 3. Recommendations

### 3.1 Declarative and low-demand phrasing

**The rule, in four lines.** Apply in this order; the first one that fires wins.

1. **Describe the world, not the person.** No second person. `du` and `you` should
   be near-absent from child surfaces. The bin is full; the bed is unmade; the
   dishwasher finished at 16:10.
2. **Indicative, not imperative.** No verb in the command form as a card title,
   button label, or empty state.
3. **Record, not verdict.** State what happened, never how well. "Senga er redd,
   +18 xp" is a record. "Bra jobba!" is a judgement issued by a machine.
4. **Never ask a question whose only acceptable answer is yes.** "Klar?",
   "Skal vi begynne?", "Ready to start?" are imperatives wearing a question mark,
   and under a demand-avoidant profile the question mark makes it worse, because
   now refusing is also socially rude.

**Where the imperative actually lives, and who can fix it.** Varde's chore titles
are free text typed by a parent, and Norwegian parents type imperatives — *Re opp
senga*, *Tøm oppvaskmaskinen*, *Mat katta*. The app cannot rewrite them. It can do
two things that matter more: change the **field label and hint** in the chore
definition form so the parent is invited to write a noun phrase, and seed the
catalogue with noun-phrase examples. A board of nouns — *Senga*,
*Oppvaskmaskinen*, *Kattemat* — reads as an inventory of the day's things. A board
of imperatives reads as a list of orders from someone who is not in the room.

| Surface | Before (EN) | After (EN) | Before (NO) | After (NO) |
|---|---|---|---|---|
| **Chore form, title field** | "What is it called?" | "What is it about?" — hint: *A thing, not an instruction. "The dishwasher", not "Empty the dishwasher".* | «Hva heter den?» | «Hva gjelder den?» — hint: *En ting, ikke en beskjed. «Oppvaskmaskinen», ikke «Tøm oppvaskmaskinen».* |
| **Chore card title** | "Make your bed" | "The bed" | «Re opp senga» | «Senga» |
| **Board greeting** | "Hi Emily! Here's what you need to do today" | "Thursday" | «Hei, Emily! Her er det du skal gjøre i dag» | «Torsdag» |
| **Board count** | "2 left" | *(nothing — the cards are the count)* | «2 igjen» | *(ingenting)* |
| **Card accessible name** | "Mark Make your bed as done. 18 experience and 6 kroner." | "The bed. Not done yet. 18 experience, 6 kroner." | «Kryss av Re opp senga som gjort. 18 erfaring og 6 kroner.» | «Senga. Ikke gjort ennå. 18 erfaring, 6 kroner.» |
| **Completion** | "Great job! +18 xp" | "The bed is made. +18 xp" | «Bra jobba! +18 xp» | «Senga er redd. +18 xp» |
| **Empty state, all done** | "All done! Well done, Emily!" | "The board is empty for today." | «Alt er gjort! Flink jente!» | «Tavla er tom for i dag.» |
| **Empty state, nothing scheduled** | "You have no chores today!" | "Nothing is on the board today." | «Du har ingen plikter i dag!» | «Ingenting står på tavla i dag.» |
| **Not done — on the card** | "Overdue" / "You still need to do this" | *(no state at all — the card just is not ticked)* | «Ikke gjort» / «Du må fortsatt gjøre denne» | *(ingen tilstand)* |
| **Not done — end of day** | "You didn't finish 2 chores today" | *(nothing. The day ends. Tomorrow's board is tomorrow's.)* | «Du gjorde ikke ferdig 2 plikter i dag» | *(ingenting)* |
| **Reminder → initiation cue** | "Time to empty the dishwasher!" | "The dishwasher finished at 16:10." | «På tide å tømme oppvaskmaskinen!» | «Oppvaskmaskinen ble ferdig 16:10.» |
| **First-step cue** | "Start now" | "First: open the door." | «Start nå» | «Først: åpne luka.» |
| **Steps, when opened** | "How to do it" / "Follow these steps" | "How it usually goes" | «Slik gjør du det» | «Sånn pleier den å gå» |
| **Definition of done** | "Do it properly" | "Finished looks like: no plates on the bench." | «Gjør det ordentlig» | «Ferdig ser sånn ut: ingen tallerkener på benken.» |
| **Decline** | "Skip" / "Postpone" | "Not today" | «Hopp over» | «Ikke i dag» |
| **Locked teaser** | "🔒 Locked — 3 levels away" | "Opens at level 9" *(no padlock)* | «🔒 Låst — 3 nivåer igjen» | «Åpner på nivå 9» *(ingen hengelås)* |
| **Level up** | "Level 7! Keep it up!" | "Level 7. Washing the car is open now." | «Nivå 7! Stå på!» | «Nivå 7. Bilvask er åpen nå.» |
| **Money, child side** | "12 kr balance" / "Ask mum for your money" | "12 kr waiting" *(already correct — keep)* | «12 kr på konto» | «12 kr venter» |
| **Payout queue, parent side** | "Pay Emily 18 kr" | "Emily · 18 kr · not handed over" — button: "Handed over" | «Betal Emily 18 kr» | «Emily · 18 kr · ikke utbetalt» — knapp: «Utbetalt» |
| **Kitchen observation** | "You haven't had white fish this week" | "White fish: last time 4 weeks ago." | «Dere har ikke spist hvit fisk denne uka» | «Hvit fisk: sist for fire uker siden.» |
| **Kitchen suggestion** | "You should eat more vegetarian meals" | "Meat-free: last time 3 weeks ago." | «Dere burde spise mer vegetarisk» | «Uten kjøtt: sist for tre uker siden.» |
| **Schedule change** | *(nothing — the board silently differs)* | "Today is different: swimming. The dishwasher is not on the board today. Everything else is the same." | *(ingenting)* | «I dag er annerledes: svømming. Oppvaskmaskinen står ikke på tavla i dag. Alt annet er som vanlig.» |
| **Completed on behalf** | *(card is silently ticked)* | "Dad ticked this one." | *(kortet er bare krysset av)* | «Pappa krysset av denne.» |
| **Capacity control** | "How are you feeling today?" | *(a button, never a question)* "Quiet day" | «Hvordan har du det i dag?» | *(en knapp, aldri et spørsmål)* «Rolig dag» |
| **Idle / sign-out** | "Are you still there?" | *(nothing — it just returns to ambient)* | «Er du der fortsatt?» | *(ingenting)* |
| **PIN failure** | "Wrong PIN!" | "That PIN did not match." *(already correct — keep)* | «Feil kode!» | «Den koden stemte ikke.» |

**One string in the shipped locale files should change on this argument alone.**
`no/chores.ts` glosses *plikt* as «noe alle i huset **skal gjøre**». *Skal* is the
obligation modal; it makes the gloss itself a demand, and it is the first thing a
child reads when the term is introduced. «noe alle i huset **gjør**» — *something
everyone in the house does* — states the same social fact as a description of how
the household works rather than as a rule aimed at the reader. English: "something
everyone in the house is expected to do" → "something everyone in the house does".

**Tradeoff, stated.** Declarative phrasing is less warm on first read. «Tavla er
tom for i dag» is colder than «Alt er gjort! Flink jente!», and a parent reviewing
these strings will feel that. The answer is that the warmth should come from the
parent, in the room, and that praise from software is *evaluation by a machine
that has been watching* — which is precisely the dynamic §2 is trying to avoid.
The app records; the parent says «bra jobba» out loud, where it means something.
This is the same division of labour Varde already applies to money.

### 3.2 Task breakdown

**[PR]** Working memory constraints and the EF findings in §1.1 both support
chunking. **[COM]** "I don't know where to start" and "I didn't know what counted
as finished" are two of the most consistently reported barriers, and they are
different problems needing different fields.

**Recommendation:**

| Decision | Answer | Reasoning |
|---|---|---|
| How many steps | **At most 5**, and 0 is the normal case | Beyond ~5 the list is itself a thing to hold in working memory. A chore needing 9 steps is two chores or is not a chore. |
| Revealed how | **Hidden by default, one tap to open, opened state is not remembered across days** | Opening the steps must not be a commitment. And a card that always shows five lines has quintupled the visual density of the board for the benefit of the days you needed it. |
| Do steps get ticked | **Optional, per member, and the ticks are not stored** | §5.2. Some people love ticking; some experience five checkboxes as five demands where there was one. |
| Do steps gate completion | **Never.** The chore can be ticked done with every step untouched | The moment steps gate completion they stop being help and become a procedure you can fail. |
| Separate "definition of done" | **Yes, its own field** | "What counts as finished" is a different statement from "what order to do it in", and it is the one that prevents the anxious re-checking loop. It is safe to state precisely here *because Varde has no quality scoring* — nobody is going to be marked against it. |

**How it interacts with one-chore-one-card:** it does not change the model. The
card stays one card, one tap, one `ChoreCompleted`. Steps are *description
attached to the chore definition*, in the same way the ingredient note is
description attached to a dish. The board still has at most six cards; a card with
steps is the same height until it is opened.

**The anti-recommendation:** do not split a chore into sub-chores to "make it
easier". Five 4-xp cards where there was one 20-xp card is five decisions, five
demands, and five opportunities to stop, and monotropism (§1.3) says the expensive
part was never the size of the job — it was entering it. Bigger, fewer, coherent
cards are better for this population, which is the opposite of the usual
productivity advice.

### 3.3 Task initiation

**A reminder and an initiation cue are different artefacts.** This distinction is
worth putting in the design vocabulary:

> A **reminder** addresses prospective memory: *this thing exists and you meant to
> do it.* An **initiation cue** addresses inertia: *here is the first physical
> action, and it is smaller than you think.* A person in inertia already knows
> about the task. Reminding them is adding a demand to a state that is already
> painful (§1.7).

**[CBPR]** This is not a rhetorical distinction. Buckle et al. (2021) found
**alarms and reminders alone were ineffective for most participants**, while
breaking a task down to a minimal first step, and the social presence of another
person, were among the things that did help. A chore app that ships reminders has
shipped the thing the research says does not work, and has usually shipped it
*instead of* the two things that do.

**Recommendations:**

1. **The first-step cue.** Any chore may carry an optional `FirstMove` — one
   physical action, deliberately trivial. «Først: åpne luka.» «Først: ta fram
   støvsugeren.» It appears on the card without being opened. It is not step 1 of
   the step list; it is smaller than step 1 and is often not part of the job at
   all. **[CBPR]** This is the "minimal first step" finding, implemented as a
   field: input without pressure, which is about as close as software gets to what
   Buckle's participants said helped.
2. **Body doubling, opt-in, non-comparative.** **[CBPR]** Doing a task alongside
   someone else doing their own task was the single most-reported support in
   Buckle et al., and is reported near-universally in the community. Implementable as: a member may mark themselves *«holder på nå»*, and
   other members who have opted in see it. Two hard constraints: it is opt-in on
   both sides, and **a child never sees a sibling's marker** — that is a
   comparison surface with a friendly name. Adults' markers are fine and are the
   useful case anyway ("Pappa holder på med sitt nå").
3. **Timers: count up, never down; started by a person, never by the app.** A
   countdown is a deadline, deadlines are autonomy-undermining under SDT (§2.2),
   and for an inertia-prone person a countdown converts difficulty into visible
   failure. A count-up timer records how long something took and has no failure
   state. If a countdown is wanted — and some people do want one — it must be
   started deliberately, and running out must produce nothing at all.
4. **A start ritual is a fixed sequence, and its value is entirely that it never
   changes.** Same words, same place, same order, every time. Which means: do not
   randomise the encouraging phrase, do not vary the layout, do not A/B anything.
   Novelty is a cost here.

### 3.4 Time and transitions — is the routine-anchor decision right?

**Verdict: yes, and it is better evidenced than the team knew — but it needs a
per-member escape hatch, and the anchors need to survive the days the routine
does not.**

**Why the anchors are right.** §1.1: Landsiedel et al. (2017) found event-based
prospective memory largely intact in autism while time-based PM was impaired.
«Etter frokost» is an event cue. «Kl. 08:15» is a time cue. The literature says
the first one works and the second one does not, for exactly this population.
**[PR]** This is the strongest single empirical endorsement of an existing Varde
decision in this document.

**Where the anchors fail, and they do fail:**

| Failure | Fix |
|---|---|
| The routine does not happen (sick day, holiday, a Saturday that started at 11:00). The anchor never fires and the chore is never cued. | Anchors order the board; they do not gate it. A chore whose anchor never arrived is still on today's board, un-highlighted. Never hide a card because its anchor has not fired. |
| An adult planning the week needs clock times. «Etter middag» cannot be put in a calendar or coordinated with a plumber. | Per-member `TimeDisplay`. Adults default to anchor **plus** clock hint. |
| **[COM]** A time-blind AuDHD user can be between two anchors for four hours with no signal that time is passing. | The optional analogue duration disc, below. Not a countdown against a task — an ambient indication that the day has a shape. |
| An anchor is ambiguous: whose breakfast? | The anchor set is small, closed and household-specified. Not free text. §5.5. |

**Recommendation — `TimeDisplay`, per member:**

| Value | Shows | Default for |
|---|---|---|
| `Anchor` | «Etter frokost» | children |
| `AnchorWithClock` | «Etter frokost · ca. 08:15» | adults |
| `Clock` | «08:15» | nobody by default; available |

**Analogue duration, not digital.** **[PRAC]** The disappearing-disc timer (the
Time Timer form) is near-universal in autism practice and has thin research
support. Its actual merit is that it makes *duration* perceptible without
numeracy or subtraction — a seven-year-old cannot compute 08:15 − 07:52, and a
time-blind adult can read 40 % of a disc at a glance when they cannot read a
clock. Recommend it as the representation for any duration Varde ever displays,
and recommend that Varde display very few.

**Forewarning belongs to the parent, not to the app.** **[PRAC]** The standard
practice is a warning 5 and 2 minutes before a transition. **[EXT]** But §1.3 says
an unsolicited interruption to a monotropic person *is* the transition cost, paid
early and twice. A tablet that pings «2 minutter til middag» has not softened the
transition; it has added one. So: the app's forewarning job is to tell the
**parent** what is coming, on the parent's own surface, when they look at it. The
human does the forewarning. This keeps `HOUSEHOLD.md` §5.6 closed, which is the
right answer for reasons that go well beyond notification fatigue.

### 3.5 Predictability and change

**[PR]** §1.9: intolerance of uncertainty mediates autism-related anxiety. The
implication is not "never change the schedule" — it is "never let a change arrive
as a surprise".

Varde currently computes the board from a weekday mask with nothing anywhere that
says *this differs from last week*. Every schedule change is therefore delivered
as a silent surprise, discovered by a child looking at a board that is not the
board she expects.

**Recommendations:**

1. **A change has an effective date, and the date is in the future by default.**
   A parent editing a schedule on Tuesday for Thursday should produce a fact
   dated Thursday, visible from Tuesday. §5.4.
2. **"Today is different" is a banner, not a diff.** Three parts, in this order,
   and the third is the one everyone omits and the one that does the work:
   - what changed — «Oppvaskmaskinen står ikke på tavla i dag»
   - why — «det er svømming»
   - **what is unchanged** — «alt annet er som vanlig»
3. **New cards are marked, in a way that reads as information and not as alarm.**
   A card that was not on this member's board on this weekday last week gets a
   quiet «ny» marker. Computed at the query edge from the schedule; nothing
   stored. §5.4.
4. **A change nobody announced is worse than a change nobody made.** If the
   household changes something in a way the app cannot describe — a chore is
   retired mid-week — the app should say the chore left, once, rather than have it
   vanish. `ChoreDefinition.IsRetired` already keeps retired chores visible to
   parents "with the reason they stopped appearing" (`UX.md` §2.3); extend the
   same courtesy to the member whose board it was on.
5. **Stable ordering is already a rule and should be promoted to a principle.**
   `UX.md` §3.1 says the member picker "never re-sorts by most recent — a child
   navigates it from memory and a list that reorders itself destroys that." That
   sentence is the entire predictability argument, correctly reasoned, and it
   should apply to the chore board too. The board's sort key must be stable within
   a day: a completed card sinking below a divider is a legible, caused movement;
   a board that reorders because a projection caught up is not.

### 3.6 Sensory-safe defaults

Not "what should be configurable" — what the **default** should be. Each of these
is a change to a shipped or specified behaviour.

| Element | Current | Recommended default | Why |
|---|---|---|---|
| Completion animation | Full 480 ms: card scale, tick draw, disc pop with 1.04 overshoot, "+18 xp" float over 900 ms, bar fill, reorder | **Quiet tier:** tick draw + bar fill + reorder. **Drop the float and the overshoot.** | `UX.md` §6.2 says the float is "decorative only; the number is already recorded in the card and in the header". Free-floating text crossing the screen is the most aversive motion class in the app and carries zero information. Overshoot is fine on a button; on a shared kitchen display it is a small startle 15 times a day. |
| Full celebration | Default | **Opt-in per member** | Some children want the whole thing. They should have it. It should not be the household's default. |
| Level-up sequence | 2.2 s staged, non-blocking | **Keep as-is** | Already correct: nothing blocks, nothing modal, no confetti, and it is rare. The staging (cause before effect) is genuinely good design. |
| `prefers-reduced-motion` | Collapses everything to ~1 ms | **Keep, and add a per-member override** | A wall tablet has one OS setting and four users. The OS flag must be honoured, but a member preference must be able to reduce further independently. |
| Kiosk pixel drift | 16 px over 15 min | **Keep** | Below the perceptual threshold. Genuinely invisible; genuinely prevents burn-in. |
| Rotating ambient panel | Changes every 45 s | **Every 5 min, cross-fade only, and a "still" mode** | This is peripheral motion, on a permanently lit display, in the room the household lives in, 96 times an hour. WCAG 2.2.2 applies to it. The drift already handles burn-in for that region. |
| Kiosk brightness | Dims at 3 min / 12 min; **never blanks** | **Add a real off:** long-press anywhere → dark. Any touch brings it back | `UX.md` §4.2 argues a blanked screen "would make it a switched-off appliance". For a sensory-sensitive household member, an un-turn-off-able lit rectangle is a continuous cost with no exit, and the exit costing one deliberate long-press does not damage the ambient case at all. |
| Sound | Off by default, opt-in | **Keep** | Already correct, and for better reasons than stated: an unexpected sound is not an annoyance for this population, it is a startle. |
| Contrast | WCAG AA, `--home-text-tertiary` at 4.6:1 | **Keep the floor, and do not raise it toward maximum.** Off-white surfaces, never `#fff` on `#000` | Meeting AA is required; exceeding it toward pure black on pure white is uncomfortable for sustained reading **[COM]**, and W3C COGA recommends against contrast extremes. |
| Colour | Okabe–Ito identity colours; gold XP bar | **Add a `LowStimulus` palette:** same layout, same tokens, reduced chroma, no gradients, no full-bleed saturated fills | Identical information, lower load. This is a token-level change, not a second component tree. |
| Flashing | unspecified | **Explicit floor: nothing over 3 Hz, ever** | WCAG 2.3.1. Currently true by accident. Make it a rule so it stays true. |
| Autoplay | none | **Never** | Includes video, sound, and any animation that starts without an interaction other than the ambient panel. |

### 3.7 Choice and control

**Autonomy support is not the same as unlimited choice**, and conflating them
produces a worse app. **[PR]** SDT's autonomy need is about *volition* — acting
from one's own endorsement — not about the size of the option set. Choice overload
is a real effect, and under the EF findings in §1.1 an open field is more
expensive than three options.

The distinction that resolves it:

> **Choice over sequence and timing is nearly free and enormously autonomy-
> supporting. Choice over what exists is expensive and is the parent's job.**

| Give the member choice over | Do not |
|---|---|
| Which chore to do first, and in what order | Which chores exist |
| Whether to do it now or later today | What it pays |
| Whether to open the steps | Whether it appears at all |
| Whether it happens today at all (§3.8) | What the household needs done |
| Which reward to aim at | What is in the catalogue |
| How their own board is presented (§3.12) | How anyone else's is |

**Concrete:** the board must never enforce an order. It sorts, it does not
sequence. There is no "next chore", no wizard, no gating of card 2 behind card 1.
Varde is already built this way; the point is not to lose it when somebody
proposes a guided mode.

**And offer a member-chosen order.** A member may drag their own board into an
order that matches their day and it stays that way. This is worth more than it
sounds: a fixed personal order is both an autonomy expression and a
predictability guarantee, and it costs one field.

### 3.8 Refusal and non-completion

This is the single highest-leverage missing feature in the app, and it is small.

**«Ikke i dag» — a decline on every card.** One tap. The card greys and moves
under the done divider — *not* into a "skipped" section, which is a scoreboard for
refusals. It reappears on the next day the schedule includes it, unchanged.

Why this is the biggest available change:

- It converts every card from a demand into an **offer**. Under a demand-avoidant
  profile (§1.4), the existence of a refusal that costs nothing is often what makes
  action possible — the demand stops being a demand once declining it is free, and
  people who could not do the task under obligation frequently do it once the
  obligation is gone.
- It is mechanism 4 of the five in §2.4, and without it the reward system does not
  meet its own test.
- It gives inertia (§1.7) somewhere to go other than the card sitting there,
  un-actioned, all day, being a standing accusation.

**Hard constraints on the decline, all of which are about not re-introducing the
demand through the back door:**

| Constraint | Because |
|---|---|
| It records **nothing durable** (§5.3) | A stored decline is a "declined 4 times this week" query waiting to be written, which is a compliance metric with a friendly name. |
| No count, no history, no "you skipped this 3 times" | Same. |
| No reason is asked for | «Hvorfor ikke?» demands an account. In inertia there frequently is no answer, and being unable to produce one is experienced as being caught lying. §6.15. |
| It is not visible on anyone else's surface | The parent finds out by living in the house. |
| It is reversible for the rest of the day | Declining and then doing it must both be available. Ticking is already reversible in `Planning/Lists`; the same courtesy applies here. |

**What the app does when a chore is simply not done: nothing.** No overdue state,
no bell, no orange tint, no carry-over, no accumulation. The chore was on today's
board; today ended; tomorrow's board is computed fresh from the day mask. This is
already how the model works — `BoardEntry` is composed per member per day and
nothing is pre-generated — and it is a genuinely excellent property that should be
named and defended, because the pressure to add a "catch-up" list will be constant
and it is the single most reliable way to turn a chore app into a debt ledger.

**What it shows and what it deliberately does not:**

| Shows | Does not show |
|---|---|
| The week strip as dots — full, half, empty | The fraction under each dot (`3/3`, `1/3`) on a child surface. A fraction is a score. Keep it on the parent's view if anyone wants it. |
| Today's cards, ticked or not | Yesterday's un-ticked cards |
| Cumulative experience and level | Completion rate, percentage, average per day |
| «12 kr venter» | How long it has been waiting |
| Nothing at all after the last card | A summary of the day |

**One deliberate exception, and it is on the parent's surface only.** A chore that
has appeared on a member's board every scheduled day for several weeks and has
never once been done is *information about the chore*, not about the member —
usually it is priced wrong, described wrong, or was never actually agreed to. Show
it in the chore catalogue, phrased about the chore: «Denne har stått på tavla i
fire uker uten å bli gjort». Not on the member's board, not with the member's name
first, and not as a count of failures.

### 3.9 Capacity and low-energy days

**Should the app model this? Yes — but as a control the member reaches for, never
as a question the app asks.** The distinction is the whole design.

**Why not ask.** A daily "how are you today?" is (a) a demand, arriving every
morning, (b) unanswerable for the ~50 % with alexithymia (§1.6), and (c) the seed
of a trend chart. What it collects from an alexithymic user is the answer they
believe is expected — masking, in one tap — and what it collects from anyone is
data that will eventually be plotted.

**The design:**

| Decision | Answer | Reasoning |
|---|---|---|
| Prompted? | **Never.** Always reachable in one tap from the member's own header; never surfaced, never asked, never nagged. | §1.5: adding a demand to a low day is the exact failure. |
| How many states | **Two: normal, and «rolig dag».** | A five-point scale invites a precision nobody has under §1.6, and invites a chart. Two states cannot be trended into anything interesting, which is the point. |
| What it is called | «Rolig dag» / "Quiet day" | A claim about the day, not a deficit claim about the person. "Low energy", "bad day", "struggling" all describe the member. |
| What it does | Board collapses to a member-chosen **minimum set** (default: nothing, i.e. an empty board); locked teasers hidden; streak hidden; celebration drops to the quiet tier | The minimum set is chosen in advance, on a good day, by the member — which is the only time anyone can choose it well. |
| Who sees it | The member. And the parent, as a neutral present-tense fact on the parent board: «Emily: rolig dag». No history, no count. | A parent needs to know today. Nobody needs to know it was the fourth this month. |
| Durability | Appended as a fact; **queryable only for today** (§5.3) | Honest event sourcing, with the trend query deliberately absent. |
| Ends how | Automatically at the day boundary, and by the member at any time | A state that must be manually cancelled is a demand you created for yourself yesterday. |

**Tradeoff, honestly.** A parent will want the history. It is a completely
reasonable thing to want, and the answer is still no: the moment "quiet days per
month" is a number, the child's self-report becomes a thing with consequences, and
the self-report stops being honest within a fortnight. The value of the signal is
entirely dependent on it being costless to give. **[EXT]**, but this follows the
same logic `HOUSEHOLD.md` §4 already applies to adults: "a measurement of housework
between cohabiting adults gets used in an argument. Not maybe, not eventually — it
is what such numbers are *for*."

### 3.10 Special interests as a motivational lever

**[PR-thin, CBPR]** Autistic intense interests are increasingly framed in the
research literature as a strength and a regulation resource rather than a symptom
to be managed — Wood (2021) argues for harnessing rather than restricting them in
education, and the monotropism account (§1.3) predicts that interest-aligned
attention is the most effective state available to a monotropic person, not a
distraction from a better one.

**The line, and it is sharp:**

| Legitimate — the interest as *medium* | Exploitative — the interest as *lever* |
|---|---|
| The avatar is a horse because she likes horses | 20 minutes of horse videos if you do three chores |
| A list is named «Dinosaurutstyr» | Access to the dinosaur books, contingent on the board |
| A chore is described in the vocabulary of the interest | The interest withheld until the work is done |
| The reward catalogue *contains* something interest-related that she chose to aim for | The interest is the currency the household pays in |

**Why the second column is genuinely harmful and not merely tacky.** **[COM]** For
many autistic people the intense interest is the primary regulation strategy — the
thing that makes an overwhelming day survivable. Making it contingent on
performance means that on the day you are least able to perform, the thing that
would have helped you is withdrawn. That is the mechanism by which a reward system
becomes a punishment system without anyone deciding to punish anybody.

**Consequence for the existing reward catalogue.** `RewardKind.Experience` covers
*skjermtid* and *filmkveld*. **Skjermtid is very often a regulation strategy**, not
a treat, and pricing it makes exactly the mistake above. Recommendation:
`RewardOffering` gains an **`IsAlwaysAvailable`** flag (§5.6). An always-available
reward has no price, cannot be claimed, and appears in the catalogue purely as a
statement that it is there and is not for sale. It costs one boolean and it is the
difference between a reward catalogue and a hostage list.

**And one thing the app should simply not do:** infer interests. No "we noticed you
like…", no interest-based suggestion engine. A special interest is not telemetry.

### 3.11 The autistic adult — the biggest win in the product

The brief for this document says a parent may also be autistic. That is not a
secondary consideration. **The child's surface asks for three taps a day; the
adult's surface asks them to author, price, schedule, monitor and settle a system
for four people, indefinitely, with no deadline pressure and no external
accountability.** That is the shape of task that autistic and AuDHD adults most
reliably cannot sustain, and it is where this app will actually die.

`HOUSEHOLD.md` already names the failure mode — "gamified chore apps burn out in
2–12 weeks" — and correctly identifies that the durable half is the part that was
never a game. The neurodivergence angle sharpens it: **the app burns out when the
adult's executive function budget runs out, not when the child gets bored.**

**What the parent-side UI needs:**

1. **One screen per decision, never a wizard.** Already true of the chore form
   (six fields, one screen, one Save) and it is the single best parent-side
   decision in the project. A wizard is a state machine you have to hold in
   working memory while being interrupted by a seven-year-old.
2. **Consequences stated inline, at the point of decision.** Already done —
   *"Emily gets 30 xp at level 6"* under the reward field. Extend this pattern
   everywhere a decision has a non-obvious downstream effect. It removes the need
   to simulate the system mentally, which is precisely the load.
3. **State survives interruption.** A half-filled chore form must survive a
   navigation, a background, a tablet sleep and a sign-out. §1.3: re-entry costs
   as much as entry, and a form that discards itself charges that cost as a
   punishment for having a family. **This is the highest-value item in this
   section and it is pure engineering.**
4. **Definition is batched, never per-occurrence.** Already true (the weekday
   mask, and the board computed rather than pre-generated). Never add a screen
   where a parent assigns tomorrow's chores.
5. **"Same as" duplication.** A new chore should be able to start as a copy. Six
   fields is one screen; six fields eleven times is a project.
6. **A single "what is on today, for everyone" view.** The parent's own
   prospective memory support, in the surface they already open. Not a
   notification.
7. **The payout queue is the highest-EF-load surface in the app, and it is on the
   critical path of the child's trust.** It is a debt that accrues silently, must
   be discharged in the physical world, with cash, in person. It is the canonical
   shape of thing an autistic or ADHD adult intends to do for three weeks. See
   §4.7 for the specific changes; the principle is: **make it easy, and never make
   the child the mechanism that applies pressure to the parent.**
8. **No notifications. Still.** An adult with a monotropic attention style being
   pinged about the washing-up loses whatever they were doing. `HOUSEHOLD.md` §5.6
   should be closed as decided-no, not left open.
9. **Low-demand language applies to adults too.** The household task board must
   never say "3 overdue" in red at a person who is already aware. `HOUSEHOLD.md`
   already gets this right — "overdue is a colour on a screen, computed at read
   time, and nothing else", and "a task with no date is never overdue" — and those
   two sentences are, per unit length, the best neurodivergence design in the
   repository. They should be quoted in the top-level README as project policy.

### 3.12 Per-member profile — and what should just be everyone's default

**The rule for deciding which is which:** a setting is a decision cost and a
discoverability problem. Make something configurable only when members genuinely
differ; make it the default when it helps everyone and removing it helps nobody.

**Not configurable — just how the app is, for everybody:**

| Default | Because |
|---|---|
| No second person in observations; declarative phrasing throughout | Helps everyone; nobody wants the app to nag them specifically. |
| Descriptive records, never evaluative praise | §2. There is no member for whom machine-issued praise is better. |
| Sound off | Opt-in is already the rule. |
| Nothing decreases; no penalties; no comparison; no leaderboard | The constitution. |
| Stable ordering everywhere | §3.5. |
| No app-initiated notifications | §3.11.8. |
| Steps never gate completion | §3.2. |
| «Ikke i dag» on every card | §3.8. Making refusal a setting would mean some members have it and some do not, which is exactly the wrong household to be. |
| Definition-of-done available on any chore that has one | §3.2. |
| Reduced-motion honoured, and the quiet celebration tier as the baseline | §3.6. |
| Capacity signal reachable, never prompted | §3.9. |

**Configurable per member** (all of it presentation, none of it changing what
anyone owes anyone):

| Setting | Values | Default |
|---|---|---|
| `Celebration` | `Full` · `Quiet` · `Still` | `Quiet` |
| `Motion` | `Standard` · `Reduced` | from OS, member may reduce further |
| `Palette` | `Standard` · `LowStimulus` | `Standard` |
| `TimeDisplay` | `Anchor` · `AnchorWithClock` · `Clock` | `Anchor` (child) / `AnchorWithClock` (adult) |
| `ShowLevels` | on/off | on |
| `ShowStreak` | on/off | **off** (§4.11) |
| `ShowLockedWork` | on/off | on (child) / off (adult) |
| `ShowMoneyWaiting` | on/off | on |
| `Steps` | `Always` · `OnTap` · `Never` | `OnTap` |
| `StepTicking` | on/off | off |
| `BoardCap` | `3` · `6` · `All` | `6` |
| `BoardOrder` | `Household` · `Mine` | `Household` |

**`ShowLevels = off` is not cosmetic and needs a stated consequence.** Levels gate
the board through `UnlockLadder.IsUnlocked`. A member who turns levels off must
not thereby be locked out of work. So: **`ShowLevels = off` implies every chore
assigned to or open to that member is available.** Experience is still accumulated
— nothing is lost, and turning levels back on restores exactly the level they
would have had — it simply stops being shown and stops gating anything. That is
the difference between "you may hide the game" and "you may leave the game", and
only the second one is a real opt-out (§2.4, mechanism 5).

---

## 4. Where this conflicts with what is already built

Verdicts first, then the argument for each. "Drop" here never means delete the
code — it means remove from the default experience.

| # | Thing | Verdict | One line |
|---|---|---|---|
| 4.1 | Experience and levels | **Keep** | Monotonic record. The best-designed mechanic in the app. Needs the off switch. |
| 4.2 | The unlock ladder | **Keep** | Genuinely the anti-token-economy choice, and the reasoning in `UnlockLadder.cs` is correct. |
| 4.3 | Locked teasers **on the board** | **Modify** | Move them off the board; drop the padlock; re-word from denial to schedule. |
| 4.4 | Celebration animations | **Modify** | Quiet tier as default; drop the floating "+18 xp"; full tier opt-in. |
| 4.5 | The always-on kiosk ambient board | **Modify — the largest change in this document** | Per-member progress and "2 left" on a shared always-on display is a standing public statement about each person. |
| 4.6 | Avatar-tap sign-in | **Keep** — with the 90 s timeout modified | Recognition over recall, fixed grid, no reading. Close to ideal. The timeout destroys state. |
| 4.7 | The payout queue | **Modify** | Sound mechanism; it makes a child's earnings depend on an adult's executive function, and shows her the wait. |
| 4.8 | Plikt / oppdrag | **Keep** — change one word | A stated, explicit social rule. Rare and valuable. The gloss is a demand. |
| 4.9 | Routine anchors | **Keep** — add an escape hatch | Better evidenced than the team knew. Needs a clock for the adults. |
| 4.10 | Kitchen balance observations | **Keep** — re-phrase | Excellently tuned thresholds. Second person in the strings. |
| 4.11 | The streak | **Drop from the default** | The only mechanic in the app that gets harder every day you succeed. |
| 4.12 | Difficulty on the child card | **Drop from the child card** | "Easy" becomes a verdict on you the day you find it hard. |
| 4.13 | The `overdue` chore tone (bell, orange) | **Drop for chores** | A chore that was on offer and not taken is not late. Nobody was promised anything. |
| 4.14 | "Done chores sink, they do not disappear" | **Keep — a win** | Correct for reasons stronger than the ones given. |
| 4.15 | Complete-on-behalf | **Keep** — add an explanation | An unexplained state change is a stressor. |
| 4.16 | "I'm done" explicit sign-out | **Keep — a win** | An explicit exit is autonomy support. |
| 4.17 | Lists and household tasks | **Keep entirely — the best part of the app** | Already the most neurodivergence-friendly module in the repository, by some distance. |
| 4.18 | The week strip fractions (`3/3`, `1/3`) | **Drop from the child surface** | A fraction is a score. |

### 4.1 Experience and levels — **keep**

`total(L) = 40(L-1) + 8(L-1)²` is monotonic, unbounded and unlosable. Every
property that makes a token economy dangerous (§2.2) is absent. There is no
expiry, no decay, no forfeiture, no target, and no comparison.

**The one change:** it must be possible to be a member of this household without
being in the game (§3.12, `ShowLevels`). Right now participation in the chore
board is participation in the progression system, and there is no exit that is not
"stop using the app". That is mechanism 5 in §2.4, and without it the levels are
the terms of participation rather than an offer.

### 4.2 The unlock ladder — **keep**

The reasoning already written into `UnlockLadder.cs` is right, and is a better
argument than most of the published literature on this:

> "she cannot level out of easy chores by taking on harder ones that do not
> exist, so decay becomes a treadmill with no exit, and she experiences months of
> pay cuts for getting better at her job."

Replacing diminishing returns with unlocking converts the progression beat from a
**deduction** into a **reveal**, which is the difference between a controlling and
an informational reward in SDT terms (§2.2). This was adopted for game-design
reasons and it lands exactly where the autistic critique of reward systems would
have put it. Keep it, and keep the doc comment — it is load-bearing.

One caveat to note somewhere: the ladder makes *available work* a function of
accumulated participation. For a member in burnout (§1.5) that is fine — nothing
is lost and nothing expires — but it does mean a long absence leaves the board
smaller than the person's actual capability. Since `ShowLevels = off` unlocks
everything (§3.12), the escape hatch already exists; it just needs to be reachable
without a conversation about it.

### 4.3 Locked teasers on the board — **modify**

Three separate problems, in increasing order of importance.

1. **The padlock is denial iconography.** `UX.md` §5.4 lists `locked` with a
   padlock icon, grey tint and dimmed reward. That composition says *you are not
   allowed*. The true statement is *this is not open yet*, which is a schedule, not
   a permission. Recommendation: no padlock, no grey tint. A quiet outline and
   «Åpner på nivå 9».
2. **"3 levels away" measures the gap.** «Åpner på nivå 9» names the destination.
   The first is a distance from where you are; the second is a fact about the
   chore. Same information, and only one of them is about the reader.
3. **They are on the board, and the board should be exactly today.** This is the
   real conflict. `Board.cs` appends up to three locked chores to the day's
   entries, and — by design — those teasers *ignore the weekday schedule*
   ("this is a preview of what levelling up makes possible, not a claim about what
   is due today"). The comment is honest about it, and it is exactly the problem:
   the board now mixes *what is on today* with *what is not available at all*, in
   the same list, on a surface whose entire value is that it is a reliable answer
   to one question. For a user whose anxiety is driven by uncertainty (§1.9), a
   board where some cards mean "now" and some mean "someday" is a board that has to
   be parsed rather than read.

   **Recommendation: move the teasers off the board and onto the profile /
   progress screen**, which is already the "look how far I've come" surface and is
   the right home for "look what is coming". Keep `LockedTeasersShown = 3`. The
   motivation the ladder provides is not lost — it is one tap away, on the screen
   people go to precisely when they are thinking about progression.

   **Tradeoff:** the teaser loses ambient visibility, and `NAMING.md` explicitly
   calls the visible locked chore "most of the motivation it provides". That is a
   real cost and it is worth paying: a board that is *only* today is worth more, to
   this household, than a teaser that is always in view. If it turns out to matter,
   `ShowLockedWork` can put them back per member.

### 4.4 Celebration animations — **modify**

The principles in `UX.md` §6.1 are excellent — nothing blocks, transform and
opacity only, under half a second, escalation is earned, sound off by default —
and the level-up staging (cause before effect, with the 200 ms hold) is a genuinely
sophisticated piece of design. Keep all of that.

Change the default tier (§3.6): **drop the "+18 xp" float and the 1.04 overshoot
from the default completion.** The float is documented as "decorative only; the
number is already recorded in the card and in the header", so it costs nothing
informationally, and free-floating text traversing a large kitchen display is the
most aversive motion class in the app. The overshoot is a small startle repeated
fifteen times a day on a screen in the room people eat in.

**Keep the tick draw and the bar fill.** Both carry information about a state
change, both are local to where the user is already looking, and `UX.md` §5.6's
observation that "every celebration carries its information in the resulting
state" means removing them costs nothing but removing them is also unnecessary.

### 4.5 The always-on kiosk ambient board — **modify**

This is the biggest conflict in the document and the one I would push hardest on.

`UX.md` §4.1 has the ambient board showing, permanently, for every member: avatar,
name, XP bar, level, and **"2 left" / "all done ✓"**. The rules around it are
carefully thought through — it deliberately does *not* list anyone's chores, on the
explicit grounds that "a shared always-on display that itemises what a specific
child has failed to do is a public shaming device, and siblings will use it as
one." That reasoning is correct. It just stops one step short.

**"2 left" next to "all done ✓" is the same device with the details removed.** It
is a ranked, permanent, unavoidable, publicly-visible statement of each household
member's outstanding obligations, in the room the household lives in, visible to
every guest who walks through the kitchen. The absence of a leaderboard component
does not prevent it from being a leaderboard; four rows of counts side by side
*is* the comparison. And a member who is having a quiet day, or is in burnout, or
is seven and had a hard afternoon, is publishing that fact continuously to
everyone in the house.

Add the demand dimension: for a demand-avoidant profile (§1.4), an unavoidable
standing reminder of an unmet obligation is the highest-friction possible form of
demand — it cannot be dismissed, cannot be closed, and re-asserts itself every time
you walk past. It is a demand with no off switch, in your kitchen.

**Recommendation — the ambient board shows the household's day, not the members'
scores:**

| Keep on ambient | Move behind sign-in |
|---|---|
| Date, and the clock | Per-member XP bar |
| Avatars + names (it is the picker, and that is its best property) | Per-member level |
| Today's meal plan from `Kitchen/Calendar` — genuinely useful, genuinely not about anyone | **"2 left" / "all done ✓"** |
| Anything the household as a whole is doing today | Streak flames |
| The rotating panel, slowed (§3.6) | Anything with a number attached to a person |

This preserves everything `UX.md` §4.1 actually argues for. Rule 1 ("it is the
member picker") is untouched — tapping a face still goes straight to the keypad.
Rule 6 (auto sign-out) is untouched. What goes is the per-person progress
telemetry, which was on the ambient board because it looks good from across a
room, not because anyone needed it there.

**And add a real off** (§3.6): long-press to blank, any touch to restore. `UX.md`
§4.2's "the screen is never blanked" is right about the *default* and wrong as an
absolute. A lit rectangle in a shared room that no household member can turn off
is a sensory imposition with no exit, and one deliberate long-press does not
damage the ambient case.

### 4.6 Avatar-tap sign-in — **keep**, with one change

This is, unintentionally, some of the best autistic-friendly interaction design in
the app, and the reasoning in `UX.md` §3.1 gets there entirely on child-usability
grounds:

- **Recognition over recall** — you pick a face, you do not remember a username.
- **"Order is stable. It never re-sorts by most recent"** — the single most
  important predictability guarantee in the product, correctly argued.
- **A fixed keypad grid that "never moves between visits, so entering the PIN
  becomes muscle memory rather than reading"** — this is motor-pattern learning
  substituting for cognitive load, which is exactly right.
- **No system soft keyboard** — no layout that changes underneath you.
- **Lockout as a friendly countdown, not an error** — blame-free.

**The one change: the 90-second idle sign-out.** Under §1.3, being signed out
mid-task is not an inconvenience, it is the destruction of a state that costs as
much to rebuild as it cost to enter. Recommendations: extend the window to five
minutes whenever a sheet, a step list or a form is open; and on the next sign-in,
restore exactly the view that was open. The security model here is a sibling
picking up a tablet in a kitchen, which five minutes handles fine.

### 4.7 The payout queue — **modify**

The mechanism is right and `UX.md` §3.6 gets the important things correct:
grouped per member with one button, "Handed over" rather than "Pay", the pending
tone, and "HomeApp does not pretend money has moved". Keep all of it.

Three neurodivergence-specific risks:

1. **It makes a child's earnings depend on an adult's executive function**, and
   the adult may be the one with the executive function difficulty. This queue is
   the archetype of the task that is intended daily for three weeks: it requires a
   physical object (cash), in a specific place, with another person, and it has no
   deadline. It will rot.
2. **«12 kr venter» is an open loop on a child's screen.** For an anxious or
   uncertainty-intolerant child, an unresolved number that has been there for three
   weeks is not neutral. **[COM]** Open loops are expensive.
3. **The obvious fix is the worst one.** Aging the queue, or turning the badge
   red, or showing the child how long she has waited, makes the child the
   mechanism that applies pressure to the parent. Do not do this.

**Recommendations:**

- **The child never sees the wait.** «12 kr venter» — no date, no age, no
  "since Monday", no colour change over time. Keep the `CoinAmount` pending tone
  exactly as specified.
- **The parent sees it, once, and gently.** A single neutral line on the parent's
  own surface: «Emily · 18 kr · eldste fra 12. juli». Never a badge that escalates,
  never red, never a count of days.
- **Allow a non-cash settlement.** "Satt inn i sparegrisen" / "paid into the
  savings jar" as a settlement kind. The blocker on this queue is frequently that
  nobody has coins, and an alternative that is honest about what happened
  (`RewardKind.SavingsGoal` already exists in the model) unblocks it without the
  app pretending to move money.
- **Do not add a reminder.** §3.11.8.

### 4.8 Plikt / oppdrag — **keep**, change one word

**This split is a genuine asset for an autistic household and it is worth saying
why.** **[COM]** One of the most consistently reported difficulties is unstated
social expectation — rules everybody is assumed to know and nobody says. *Plikt*
and *oppdrag* make the household's most consequential unwritten rule — *when does
work get paid* — explicit, named, glossed in two languages, and arguable by name.
The locale comment in `en/chores.ts` about refusing to translate them because "the
family argues about them by name" is exactly right, for reasons beyond
translation quality.

**The one change**, from §3.1: the Norwegian gloss says *plikt* is «noe alle i
huset **skal gjøre**». *Skal* is the obligation modal, and it puts a demand in the
first sentence a child reads about the concept. «noe alle i huset **gjør**» states
the same social fact descriptively — this is how this house works — rather than as
a rule aimed at the reader. English follows: "expected to do" → "does".

That is a one-word change to a shipped string and it is the highest
value-per-character edit in this entire document.

### 4.9 Routine anchors — **keep**, add the escape hatch

Fully covered in §3.4. Summary: correct, and now with a citation
(Landsiedel et al. 2017 — event-based prospective memory intact, time-based
impaired). Add per-member `TimeDisplay`; make sure an anchor that never fires does
not hide a card; keep the anchor set closed and household-defined.

### 4.10 Kitchen balance observations — **keep**, re-phrase

`Balance.cs` is the most carefully tuned piece of tone engineering in the
repository. The severities (`Observation` / `Suggestion`, with the deliberate
absence of `Warning` and `Violation`), the day window on the white-fish
suggestion — "on Monday 'no white fish yet this week' is trivially true of every
household alive, and on Sunday it is a report card on a week nobody can still act
on" — and above all `TaggedDinnersBeforeNoticing = 10` are all doing the same job
this document is doing, and doing it well.

**The only change is at the rendering layer:** the engine returns structure and
the frontend composes the sentence, so this costs nothing in the domain. Drop the
second person. «Dere har ikke spist hvit fisk denne uka» is a comment about the
family; «Hvit fisk: sist for fire uker siden» is a fact about the record. Same
information, no addressee, no implied should.

And keep `KITCHEN.md` §6.6 (notifications) closed. A nudge found on a screen you
opened is a fundamentally different object from one that arrives.

### 4.11 The streak — **drop from the default**

`UX.md` already flags it: "a streak is the one mechanic that can make a child feel
bad, so it is drawn with restraint", and the handling is as careful as it could
be — the flame just goes cold, nothing is announced, no "at risk" warnings on the
shared board. Every mitigation available has been applied.

**It is still the wrong mechanic, and restraint cannot fix it, because the problem
is structural rather than presentational:**

1. **It is the only thing in the app that gets harder every day you succeed.** On
   day 40 the cost of a bad day is 40 days. Varde's constitution is that nothing
   can decrease; a streak is a quantity that can only be destroyed, and it is
   destroyed by a single miss. It is the one mechanic in the app that violates the
   principle the product is named after.
2. **It penalises exactly the days when capacity is lowest.** Illness, a shutdown,
   a bad sensory week, a burnout period (§1.5) — the days on which a person is
   least able are the days it costs the most. Under AuDHD's day-to-day variance
   (§1.2), it is a bet against a distribution the user does not control.
3. **It creates a demand that accrues.** A 40-day streak is a 40-day obligation
   sitting on your board, and under §1.4 an obligation you created yourself is
   still an obligation. This is the mechanic most likely to produce a distressed
   seven-year-old doing a chore at 21:45 to protect a number.
4. **"Nothing is announced when it breaks" does not help.** She will look. The
   silence spares the app from having to say it; it does not spare her from
   knowing.

**Recommendation: `ShowStreak` defaults off; available per member.** Not deleted —
some people genuinely love a streak, it is a real motivator for some autistic
people specifically, and the mechanic can stay in the model. But it should be a
thing you choose to take on, not the thing the app hands you on day one.

**And if it stays on for someone: never add a streak freeze or a repair.** That
would reframe the streak as a possession you can lose and buy back, which is
response cost with extra steps. If a mechanic needs a freeze, the mechanic is
wrong.

### 4.12 Difficulty on the child card — **drop from the child card**

`UX.md` §3.2 puts a five-pip difficulty meter and a word — `▮▮░░░ Easy`,
`▮░░░░ Easy peasy` — on every chore card on the child's board.

**"Easy" is an evaluation of the task that becomes an evaluation of the person the
moment they find it hard.** That is not a rare edge case; on a low-capacity day
(§1.5) the easy-peasy chore is the one that does not happen, and the card is
sitting there with a label describing how easy it was supposed to be. For a child
with a spiky profile (§1.1) — fluent reader, cannot start the dishwasher — a
household-wide difficulty scale is systematically wrong about her in a way she
will notice and cannot argue with.

Difficulty already has a real job in the model: it drives `UnlocksAt`, and the
chore form explains that consequence inline to the parent, well. Keep it there.
**On the child's card show what it gives, not how hard the household thinks it
is.** The reward pills already carry everything she needs.

### 4.13 The `overdue` chore tone — **drop for chores**

`UX.md` §5.4 defines a status tone `overdue` — bell icon, orange tint — and §4.1
refers to "overdue chores surfaced on the member's own board".

A chore is scheduled by a weekday mask. It is an **offer that is open today**. It
was not promised to anyone, it has no due date, and nobody is owed it. Calling it
overdue imports a debt relationship that does not exist in the model — and
`HOUSEHOLD.md` has already reasoned this out correctly for the other module: "a
task with no date is never overdue — nothing was promised, so nothing was missed,
and a board that turns red because somebody recorded a thought is a board people
stop recording thoughts on."

Exactly the same argument applies to a chore, and more strongly, because the chore
board is a child's daily surface. **Recommendation: chores have `due`, `done` and
`locked`. There is no `overdue`.** Keep the tone for `HouseholdTask`, where a real
`DueDate` exists and somebody actually promised something.

### 4.14 "Done chores sink, they do not disappear" — **keep, a win**

`UX.md` §3.2 keeps completed cards visible under a divider because "seeing what she
has already done is most of the reward, and a vanishing card reads as 'that did not
count'." Both true, and there is a third reason: **an item that disappears when you
act on it makes the surface unstable**, and a stable surface is worth more here
than screen space. The `─── Done today ───` divider on phone is the right
treatment.

### 4.15 Complete-on-behalf — **keep**, add the explanation

Long-press → "Mark done for Emily" is right, and making it deliberately harder than
a tap is right.

**Add:** the member's own card should say who ticked it. «Pappa krysset av denne.»
This is not attribution and not surveillance — it is the removal of an unexplained
state change, and an unexplained state change on a predictable surface is a real
stressor (§1.9). A child who finds a chore already done and does not know why has
to work out whether she did it and forgot, whether it counted, and whether the
board is trustworthy.

### 4.16 "I'm done" — **keep, a win**

An explicit, always-available exit that is not a timeout. `UX.md` argues it from
handing the tablet to a sibling; it is also autonomy support in the SDT sense
(§2.2) and it is the counterpart to «Ikke i dag» — the app never traps you in
either a task or a session.

### 4.17 Lists and household tasks — **keep entirely**

`HOUSEHOLD.md` is, without having set out to be, the most neurodivergence-friendly
document in the repository. Specifically:

- **`Drop` as a first-class command, reversible by `Reopen`.** A blessed way to
  say "this no longer needs doing" without lying that it was done is one of the
  most valuable affordances that exists for demand-avoidant and inertia-prone
  people, and essentially nothing ships it. The reasoning given — "without a way to
  say 'this no longer needs doing', the only exits are lying that it was done or
  leaving it to rot" — is precisely right.
- **`Untick` as its own first-class slice.** Nothing is one-way.
- **Owner and due date both optional**, with the stated reason that "an app that
  demands a name and a date before it will write something down is an app that
  stops getting told things". That is executive-function support, correctly
  derived from first principles.
- **`TaskCompleted` carries nothing** — not who, not when. No scoring surface can
  ever be built on it.
- **Unassigned tasks appear on everyone's board rather than nobody's.**

Change nothing. Consider promoting §4 of that document ("Why this module is not
gamified") to project-level policy.

### 4.18 The week strip fractions — **drop from the child surface**

The dot row (● ◐ ○) is a good representation: shape-coded, colour-independent,
non-numeric. The `3/3 · 2/2 · 4/4 · 3/3 · 1/3` line underneath it is a **daily
completion rate**, which is a score, on the child's own profile screen, next to her
level. `1/3` on Friday is the app telling a seven-year-old she got 33 % on Friday.

Keep the dots. Drop the fractions from the child surface. If a parent wants the
numbers, the parent's view is the place for them.

---

## 5. Domain model additions

Written in the repository's idiom: streams own state, optional values are
sentinels rather than nulls, derived facts are computed at the query edge and
never projected, and anything that would become a score is deliberately not
representable.

### 5.0 The line: durable fact vs. setting vs. neither

Three categories, and putting a concept in the wrong one is how this feature set
turns into a surveillance surface.

| Category | Test | Storage | Examples |
|---|---|---|---|
| **Durable fact** | Somebody did something, and the household would want to know it happened even years later | An event on a stream | `ChoreCompleted`, `RewardPaidOut` |
| **Setting** | A standing decision about how the app behaves, which replaces its predecessor | Also an event — "the household decided X on this date" — projected to a current-value read model | `MemberPresentationSet`, `ChoreStepsDescribed` |
| **Neither** | A momentary presentation choice with no future reader | **Nothing. Client-side, session-scoped, gone.** | Which cards are expanded, «ikke i dag», step ticks |

The third row is the one that matters. Event sourcing makes it very cheap to
record things, and the cost of recording them shows up years later as a query
somebody writes. `KITCHEN.md` already applies exactly this reasoning to
`TagSuggester` — "it has **no command and no event** … the boundary is structural,
not a convention someone has to remember" — and the same structural argument is
the right one here.

### 5.1 `Household/Preferences/` — how one member's app behaves

New stream, keyed by `MemberId`. One command, one event, replacing the whole
record.

| Command | Who may | What changes |
|---|---|---|
| `Preferences/Set` | The member themselves; Parent, Admin for a child | `MemberPresentationSet(...)` — **replaces all dimensions at once, never a delta** |

**Why one wholesale event and not one command per toggle.** Same reasoning as
`Kitchen/Tag`, which "replaces all five tag dimensions at once, never a delta": a
preferences screen is submitted as a set, twelve commands is twelve round trips
and eleven ways to end up half-applied, and a delta event makes the current value
a fold rather than a read.

**Why it is on a stream at all rather than in a config table.** "Emily turned the
streak off in September" is a fact the household may want to explain later, and a
preference that quietly changes with no record is exactly the kind of unexplained
change §1.9 says to avoid. The read model holds the current value; the log holds
why it is that value.

**Concepts:**

| Concept | Shape | Unset is | Notes |
|---|---|---|---|
| `CelebrationLevel` | enum | `Quiet` | `Full` · `Quiet` · `Still`. `Still` is not "no feedback" — the state still changes, it just does not animate |
| `MotionPreference` | enum | `FromSystem` | `FromSystem` · `Reduced`. Never `Increased`; the OS flag can only be tightened, never overridden upward |
| `Palette` | enum | `Standard` | `Standard` · `LowStimulus` |
| `TimeDisplay` | enum | `Anchor` | `Anchor` · `AnchorWithClock` · `Clock` |
| `StepVisibility` | enum | `OnTap` | `Always` · `OnTap` · `Never` |
| `BoardCap` | `ConceptAs<int>` | `6` | `3`, `6` or all. Ties to the existing "at most 6 cards" rule |
| `BoardOrder` | enum | `Household` | `Household` · `Mine` |
| `ShowLevels`, `ShowStreak`, `ShowLockedWork`, `ShowMoneyWaiting`, `TickSteps` | `bool` | see §3.12 | Booleans because each is genuinely binary |

**`ShowLevels` is the one with a domain consequence, not just a presentation
one.** `Board.ForMember` filters through `UnlockLadder.IsUnlocked`. When
`ShowLevels` is false, that filter must be skipped and every non-retired chore
open to the member appears. Experience still accrues on `MemberStanding`; the
level is still computed; nothing is lost and turning it back on restores the
exact level. This belongs in `UnlockLadder` as a stated rule, not in the frontend:

```
UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)
```

— because a rule enforced only in the UI is a rule that is one new caller away
from being wrong, and this one decides what work a person is allowed to be paid
for.

### 5.2 Chore steps and the definition of done

Extends the existing `ChoreId` stream. No new stream: steps describe a chore, they
are not a thing with its own lifecycle.

| Command | Who may | What changes |
|---|---|---|
| `Chores/Describe` | Parent, Admin | `ChoreStepsDescribed(ChoreId, Steps, DoneLooksLike, FirstMove)` — replaces all three at once |

| Concept | Shape | Unset is | Notes |
|---|---|---|---|
| `StepText` | `ConceptAs<string>` | `NotSet` | Max ~80 — one line on a kiosk card |
| `ChoreSteps` | ordered collection of `StepText` | empty | **`ChoreSteps.Most = 5`**, with the reason in the doc comment: beyond five, the list is itself a working-memory load (§3.2) |
| `DoneLooksLike` | `ConceptAs<string>` | `None` | A description of the finished state, not an instruction. Safe to state precisely *because there is no quality scoring to be measured against it* |
| `FirstMove` | `ConceptAs<string>` | `None` | One physical action, deliberately trivial (§3.3). Not step 1 — smaller than step 1, and often not part of the job |

**Step ticks are not events, and this is a structural decision, not an
optimisation.** There is no `StepTicked`, no command, nothing to replay. Reasons,
in order of importance:

1. A durable per-step record is a **partial-completion surface**, and partial
   completion is the seam a "you only got 3 of 5 steps done" reading grows out of.
2. It would be a second thing that can disagree with `ChoreCompleted`, which is
   the one fact that matters and is already atomic.
3. `ChoreCompleted` copies its reward onto the event "so that re-pricing a chore
   cannot rewrite what a child was promised" (`KITCHEN.md` §2). Nobody was ever
   promised anything about a step.

The ticks live in client state for the duration of the session and are gone. That
is not a limitation to be fixed later; it is the feature.

### 5.3 Capacity, and the decline

**«Ikke i dag» — nothing.** Not an event, not a command, not a field. A
client-side, session-scoped, day-scoped presentation choice, exactly like which
cards are expanded. The counter-argument — that a parent might want to know — is
answered the same way `HOUSEHOLD.md` answers it for `ItemTicked`: "if the household
wants to know who bought the milk, they ask." A stored decline is one `GROUP BY`
away from a compliance metric, and it would be written by someone with good
intentions inside a year.

**«Rolig dag» — a fact, with the trend query deliberately absent.**

| Command | Who may | What changes |
|---|---|---|
| `Members/DeclareQuietDay` | The member themselves | `QuietDayDeclared(DateOnly)` on the member's stream |
| `Members/EndQuietDay` | The member themselves | `QuietDayEnded(DateOnly)` |

| Read model | Shape | Holds |
|---|---|---|
| `QuietDay` | Projected, `[SetFrom<QuietDayDeclared>]` | `MemberId`, `LastDeclared`, `LastEnded` — **two dates, and nothing else** |

`IsQuietOn(today)` is a **pure function** over those two dates, specified directly,
in the same shape and for the same reason as `DueDate.IsOverdueOn` — the durable
half is the date somebody declared, the perishable half is derived every time
somebody looks, and a stored `IsQuietToday` boolean goes silently wrong at
midnight with nothing in the log that could correct it.

**There is deliberately no `QuietDay.History()` and no count.** The read model
holds the *latest* declaration, not a collection of them, so the trend query is not
merely absent — it is **unrepresentable without a new projection**, which is a
deliberate, visible act rather than a one-line addition. This is the same
technique `KITCHEN.md` uses to keep intentions out of the balance engine: "the
engine cannot see an intention, so no future maintainer can forget the filter that
excludes them."

Roles: **only the member may declare their own quiet day.** Not a parent, not on
behalf of. A capacity signal somebody else can set about you is a label, not a
signal — and for a child too young to reach it, the answer is that a parent
already knows and does not need the app to record it.

### 5.4 Schedule change and "today is different"

Two additions, one durable and one derived.

**Durable — a schedule change has an effective date.** Today a chore's `Weekdays`
mask is set at `Define` and there is no edit; changing it means retire-and-redefine,
which loses the connection and gives the member no notice.

| Command | Who may | What changes |
|---|---|---|
| `Chores/Reschedule` | Parent, Admin | `ChoreRescheduled(Weekdays, EffectiveFrom)` on the chore's stream |

| Concept | Shape | Unset is | Notes |
|---|---|---|---|
| `EffectiveFrom` | `ConceptAs<DateOnly>` | today | **Defaults to the next day, not to today.** Forewarning is the feature; a change that lands the instant it is saved is a surprise, and §1.9 says surprise is the cost, not change |

`ChoreDefinition.Schedule` becomes "the schedule in force on a date" — the latest
`ChoreRescheduled` whose `EffectiveFrom` is on or before the day being computed.
`Board.ForMember` already takes `today`; it gains no new dependency.

**Derived — nothing stored.** Two flags on `BoardEntry`, composed at the query
edge, in the same style as `IsDone` and `LevelsUntilUnlocked`:

| Field | Meaning | Computed from |
|---|---|---|
| `IsNewToday` | This chore was not on this member's board on this weekday last week | The schedule in force then vs. now |
| `IsAwayToday` | This chore is normally on this weekday and is not today | Same |

These are true only of a particular member on a particular day, which is exactly
the test `Board.cs` already states for what belongs in a shape-only read model:
"nothing here is stored, because none of it is a durable fact."

The «i dag er annerledes» banner is composed from those two collections plus the
count of everything unchanged — and the third part, «alt annet er som vanlig», is
the one that does the anxiety work (§3.5) and is the cheapest to compute.

### 5.5 Routine anchors

The anchor is part of the chore definition and is a closed set, not free text — a
household that types its own anchors ends up with "etter frokost", "etter maten"
and "etter frokosten" and no way to group them, which is exactly the argument
`HOUSEHOLD.md` §5.8 makes for `ListKind`.

| Concept | Shape | Unset is | Notes |
|---|---|---|---|
| `RoutineAnchor` | enum | `Anytime` | `BeforeSchool` · `AfterSchool` · `BeforeDinner` · `AfterDinner` · `BeforeBed` · `Anytime`. Household-scoped; add members when the household needs one |
| `ClockHint` | `ConceptAs<TimeOnly>` | `NotSet` | What the anchor usually means in clock terms. **Never used to order or gate anything** — it is revealed by `TimeDisplay` and is otherwise inert |

**The anchor orders the board; it never gates it.** A chore whose anchor has not
arrived is still on today's board, in its anchor group, not hidden and not dimmed.
§3.4: the routine is the thing most likely to be missing on the day the support is
most needed.

### 5.6 One field on rewards

| Field | Shape | Default | Why |
|---|---|---|---|
| `RewardOffering.IsAlwaysAvailable` | `bool` | `false` | An always-available reward has no price, cannot be claimed, and appears in the catalogue as a statement that it exists and is not for sale. §3.10: a reward that is also a regulation strategy must never be contingent on performance, and *skjermtid* very often is one |

### 5.7 What was considered and deliberately not added

| Temptation | What to do instead |
|---|---|
| Store the decline so a parent can see refusals | Nothing is stored. `HOUSEHOLD.md`: "if the household wants to know who bought the milk, they ask" |
| A `Capacity` scale of 1–5 | Two states. A scale invites a precision alexithymia does not supply (§1.6) and a chart nobody should have |
| `QuietDayDeclared` count / history query | The read model holds two dates. The trend is unrepresentable without a new projection |
| Per-step completion events | Client state, session-scoped. §5.2 |
| A `MemberCapability` or difficulty-adjustment model | Nothing. §6.9 — an invisible rule that changes underfoot is the opposite of predictability, and it is a hidden performance model of a child |
| `MoodRecorded` | Nothing. §6.1 |
| An `AutismProfile` flag on `Member` | Nothing. §6.5 — settings named for what they do, never for who they are assumed to be |

---

## 6. What NOT to build

Everything here sounds supportive. Each will be proposed by someone who means
well. The harm is named specifically, because "it's patronising" is not an
argument anyone loses to.

**6.1 — A mood check-in.** Five faces, "how are you feeling today?", once a day.
**Harm:** unanswerable for roughly half the intended users (§1.6, alexithymia
~50 %). What it actually collects is *the answer the user believes is expected*,
produced under time pressure, which is masking implemented as a tap target — and
masking has the strongest evidence for harm in this whole document (§2.1, Cassidy
et al. 2018). It also poisons anything built on it, because the data is not mood.
If a state must be captured, capture capacity, never emotion (§3.9).

**6.2 — Chores for conduct.** "Say good morning to your brother." "Look at people
when they talk to you." "Sit nicely at dinner." **Harm:** this is the exact thing
the autistic critique of ABA is about (§2.1) — paying for an appearance rather
than an outcome. Varde is currently on the right side of this line *by scope*,
which is fragile: the chore title is free text, and nothing in the model stops a
parent typing it. Worth a sentence in the chore form's guidance rather than a
validator, because a validator would be both unenforceable and insulting.

**6.3 — A stim, sensory-diet or self-regulation tracker.** **Harm:** logging
self-regulation turns it into a monitored performance. Stimming that is recorded is
stimming that is being counted, and a child works out very quickly that a counted
thing is a judged thing. This suppresses the regulation strategy, which is the
harm — not the data collection.

**6.4 — Any trend chart about a person.** Completion rate over time, average
chores per day, quiet days per month, streak length history, "you're doing better
than last month". **Harm:** a trend creates a baseline; a baseline creates a
deviation; a deviation gets used in an argument. `HOUSEHOLD.md` §4 already makes
this case for adults — "a measurement of housework between cohabiting adults gets
used in an argument. Not maybe, not eventually — it is what such numbers are
*for*" — and it is at least as true of a seven-year-old, who cannot argue back.
It is also flatly wrong as a signal: a drop in the chart during burnout (§1.5) is
a loss of capability, and a chart will present it as a decline in effort.

**6.5 — An "autism mode" toggle.** One switch that changes everything. **Harm:**
three, and any one is enough. It **labels** — on a shared kitchen kiosk, that
label is visible to every guest, and a household member does not get to choose who
knows. It **bundles** unrelated preferences, so someone who wants low motion gets
plain language and hidden levels they did not ask for. And it implies the *other*
mode is the normal one, for normal people. Ship the granular settings from §3.12,
named for what they do — "quiet celebration", "low stimulus" — never for who is
assumed to need them. A non-autistic parent with a headache should reach for the
same switch and not feel they are borrowing something.

**6.6 — Notifications, reminders, and push of any kind.** **Harm:** to a
monotropic person an interruption is not a nudge, it is the destruction of a state
that costs as much to rebuild as it cost to enter (§1.3). To a demand-avoidant
person an uninvited demand is the highest-friction delivery mechanism that exists
(§1.4). And practically: a household app that pings about the washing-up gets
muted inside a week and takes everything useful with it. `HOUSEHOLD.md` §5.6 and
`KITCHEN.md` §6.6 both currently leave this open. **Close both as decided-no.**

**6.7 — A wellbeing or "are you OK?" check.** **Harm:** §6.1, plus it makes the
household's chore board into a clinical instrument, plus it is asking a question
whose honest answer the app cannot do anything with. A family app that asks a
child if she is all right and then displays her chore list has done something
worse than not asking.

**6.8 — Predicting the user.** "You usually do this around 16:00 — shall I remind
you?" "You haven't done this three Mondays running." **Harm:** it converts an
observation into an expectation. The moment the app knows your pattern, deviating
from the pattern becomes a thing the app has noticed, and that is surveillance
regardless of intent. It is also unreliable in exactly the way that matters: under
AuDHD's day-to-day variance (§1.2), the prediction is worst on the days the user
is least like themselves.

**6.9 — Adaptive difficulty, or auto-adjusting targets.** "We noticed you're
finding this hard, so we've reduced your board." **Harm:** an invisible rule that
changes underfoot is the precise opposite of predictability (§1.9), and this one
also constitutes a hidden performance model of a child that she cannot see,
question or correct. If the board should be smaller, a person decides that and the
member can see the decision. §3.9's minimum set is the honest version: chosen in
advance, by the member, visibly.

**6.10 — Icons instead of words.** **Harm:** stripping text on the assumption of
low reading ability is wrong about a population in which early and fluent reading
is common — hyperlexia is over-represented in autism — and pictograms have their
own ambiguity that has to be learned. `UX.md` §5.3 already has the right rule
("icon first, word second… every child-surface control has a glyph and a word").
Keep the word. The mistake is made by removing it, not by adding the icon.

**6.11 — App-generated social stories, scripts or "when this happens, do this"
guidance.** **Harm:** patronising, and wrong in a way that is hard to correct — a
script written by software about a specific family's life will be subtly wrong,
and a subtly wrong script that a child has been told to follow is worse than no
script. Social stories written by a person who knows the child are a real tool;
generated ones are a plausible-sounding artefact.

**6.12 — Countdown timers with a failure state.** "You have 10 minutes!" and then
a red screen. **Harm:** a deadline is autonomy-undermining under SDT (§2.2), and
for an inertia-prone person (§1.7) it converts difficulty into a visible,
timestamped failure. Count up, started by a person, no end state (§3.3).

**6.13 — A compliance, cooperation or effort score for a parent's eyes.** Named
here because someone will propose it, in good faith, as "just for me to keep an
eye on things". **Harm:** it is a private performance record of a child, and the
day it is mentioned out loud is the day the child learns the board has been
reporting on her.

**6.14 — Streak freezes, repairs or "protect your streak" purchases.** **Harm:**
this reframes the streak as a possession that can be lost and bought back, which
is response cost wearing a helpful face — and response cost is the single most
ABA-flavoured mechanic there is. It also directly contradicts the product's
constitution: nothing decreases. If the streak needs a freeze to be humane, the
streak is wrong (§4.11).

**6.15 — "Why didn't you do it?"** Any prompt asking for a reason a task did not
happen. **Harm:** it demands an account. In inertia (§1.7) there frequently *is* no
answer — participants in Buckle et al. described wanting intensely to act and being
unable to — and being unable to produce a reason is experienced as being caught in
a lie. It also converts non-completion from a non-event into an incident requiring
explanation, which is the whole thing §3.8 is trying to prevent.

**6.16 — A calm-down mode, breathing exercise, or meltdown button.** **Harm:**
during a meltdown or shutdown nobody is operating a tablet, so the feature cannot
work at the moment it claims to; what it actually does is make the device a
participant in the worst moments of the household's week, which is a bad thing for
a device the family also has to use for chores. Regulation is a person's job, and
the tools that help are physical and were chosen in advance.

---

## 7. Sources

Grouped by the evidence tag they carry in the text, because the grouping is the
point.

### Peer-reviewed, replicated or meta-analytic — **[PR]**

| Work | Used for |
|---|---|
| Demetriou et al. (2018), *Autism spectrum disorders: a meta-analysis of executive function*, Molecular Psychiatry 23. <https://doi.org/10.1038/mp.2017.75> | §1.1 — broad moderate EF difference, g ≈ 0.48, not localised |
| Landsiedel, Williams & Abbot-Smith (2017), *A meta-analysis and systematic review of the literature on prospective memory in autism*, JADD 47. <https://doi.org/10.1007/s10803-016-2987-y> | §1.1, §3.4 — **time-based PM impaired, event-based PM largely intact.** The empirical basis for routine anchors |
| Lai et al. (2019), *Prevalence of co-occurring mental health diagnoses in the autism population*, Lancet Psychiatry 6. <https://doi.org/10.1016/S2215-0366(19)30289-5> | §1.2 — ADHD co-occurrence |
| Kinnaird, Stewart & Tchanturia (2019), *Investigating alexithymia in autism*, European Psychiatry 55. <https://doi.org/10.1016/j.eurpsy.2018.09.004> | §1.6 — alexithymia ~50 % vs 5–10 % |
| Bird & Cook (2013), *Mixed emotions: the contribution of alexithymia to the emotional symptoms of autism*, Translational Psychiatry 3. <https://doi.org/10.1038/tp.2013.61> | §1.6 — the alexithymia hypothesis |
| Cassidy et al. (2018), *Risk markers for suicidality in autistic adults*, Molecular Autism 9. <https://doi.org/10.1186/s13229-018-0226-4> | §2.1 — camouflaging as an independent risk marker. The strongest empirical claim in the ABA critique |
| Cage & Troxell-Whitman (2019), *Understanding the reasons, contexts and costs of camouflaging*, JADD 49. <https://doi.org/10.1007/s10803-018-03878-x> | §2.1 |
| Boulter et al. (2014), *Intolerance of uncertainty as a framework for understanding anxiety in children and adults with ASD*, JADD 44. <https://doi.org/10.1007/s10803-013-2001-x> | §1.9 — IU mediates autism-related anxiety |
| Robertson & Baron-Cohen (2017), *Sensory perception in autism*, Nature Reviews Neuroscience 18. <https://doi.org/10.1038/nrn.2017.112> | §1.8 |
| Deci, Koestner & Ryan (1999), *A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation*, Psychological Bulletin 125(6). <https://doi.org/10.1037/0033-2909.125.6.627> | §2.2 — the overjustification result, and the informational/controlling distinction |
| Ryan & Deci (2000), *Self-determination theory and the facilitation of intrinsic motivation*, American Psychologist 55(1). <https://doi.org/10.1037/0003-066X.55.1.68> | §2.2 — autonomy, competence, relatedness |

### Peer-reviewed but thin, single-study or contested — **[PR-thin]**

| Work | Used for | The problem with it |
|---|---|---|
| Murray, Lawson & Lesser (2005), *Attention, monotropism and the diagnostic criteria for autism*, Autism 9(2). <https://doi.org/10.1177/1362361305051398> | §1.3 | Theoretical. The measurement work (Monotropism Questionnaire) is recent and its predictive validation is thin |
| Milton (2012), *On the ontological status of autism: the "double empathy problem"*, Disability & Society 27(6). <https://kar.kent.ac.uk/62639/> | §1.10, §2.3 | Conceptual paper; the supporting experimental work came later and is small-N |
| Newson, Le Maréchal & David (2003), *Pathological demand avoidance syndrome*, Arch Dis Child 88. <https://adc.bmj.com/content/88/7/595> | §1.4 | Clinical case series; the proposal, not the validation |
| Green et al. (2018), *Pathological Demand Avoidance: symptoms but not a syndrome*, Lancet Child & Adolescent Health 2(7). <https://doi.org/10.1016/S2352-4642(18)30044-0> | §1.4 | The counter-case |
| Kildahl et al. (2021), *Pathological demand avoidance in children and adolescents: a systematic review*, Autism 25(8). <https://doi.org/10.1177/13623613211034382> | §1.4 | 13 studies, almost all parent-report; "evidence that PDA is either a separate disorder or constitutes a stable subtype or trait … is currently lacking" |
| Casassus et al. (2019), *Time perception and autistic spectrum condition: a systematic review*, Autism Research 12(10). <https://doi.org/10.1002/aur.2170> | §1.1 | Mixed, methodologically heterogeneous. Do not claim "time blindness" is an autism finding |
| Garfinkel et al. (2016), *Discrepancies between dimensions of interoception in autism*, Biological Psychology 114. <https://doi.org/10.1016/j.biopsycho.2015.12.003> | §1.5 | Heartbeat-counting paradigms are contested as a measure |
| Kupferstein (2018), *Evidence of increased PTSD symptoms in autistics exposed to applied behavior analysis*, Advances in Autism 4(1) — **and** Leaf et al. (2018), the published rebuttal | §2.1 | Convenience sample, unvalidated measures, no diagnostic verification. **Cited only alongside its critique. Do not lean on it** |
| Wood (2021), *Autism, intense interests and support in school*, Cambridge Journal of Education | §3.10 | Autistic-authored; argument rather than trial |

### Community-based participatory research — **[CBPR]**

| Work | Used for |
|---|---|
| Raymaker et al. (2020), *"Having all of your internal resources exhausted beyond measure and being left with no clean-up crew": defining autistic burnout*, Autism in Adulthood 2(2). <https://doi.org/10.1089/aut.2019.0079> | §1.5 — the definition, and **loss of skills** as its core feature |
| Buckle, Leadbitter, Poliakoff & Gowen (2021), *"No way out except from external intervention": first-hand accounts of autistic inertia*, Frontiers in Psychology 12:631596. <https://doi.org/10.3389/fpsyg.2021.631596> | §1.7, §3.3 — starting and stopping; **alarms and reminders were ineffective**; social presence and minimal first steps helped |
| Crompton et al. (2020), *Autistic peer-to-peer information transfer is highly effective*, Autism 24(7). <https://doi.org/10.1177/1362361320919286> | §1.10 — experimental support for double empathy |

### Standards, practice literature and community reference — **[PRAC] / [COM]**

| Source | Used for |
|---|---|
| W3C, *Making Content Usable for People with Cognitive and Learning Disabilities* (COGA). <https://www.w3.org/TR/coga-usable/> | §1.8, §3.6 — the most directly applicable standard for this entire brief |
| W3C, *WCAG 2.2*. <https://www.w3.org/TR/WCAG22/> | §3.6 — 2.2.2 pause/stop/hide, 2.3.1 three flashes, 2.3.3 motion from interactions |
| Monotropism.org. <https://monotropism.org/> | §1.3 — the community reference, and the Monotropism Questionnaire |
| PDA Society. <https://www.pdasociety.org.uk/what-is-pda-menu/about-autism-and-pda/> | §1.4 — PDA as a profile; low-demand and collaborative approaches |
| Murphy, L. K. (2020), *Declarative Language Handbook*. <https://www.declarativelanguage.com/> | §1.4, §3.1 — the imperative/declarative distinction. Practitioner literature; no controlled evidence |
| Autistic Self Advocacy Network. <https://autisticadvocacy.org/> | §2.1 — the community position on ABA and compliance |

**On link verification.** Every DOI in the [PR] and [PR-thin] tables was resolved
through `doi.org` during the writing of this document and points at a real
article. Three sources were additionally read and their content confirmed against
what is claimed here: Buckle et al. (2021), Kildahl et al. (2021) and the PDA
Society page. The remainder are cited from knowledge of the literature with a
verified identifier — the DOI is right, the *characterisation* of the finding is
mine and should be checked before anything load-bearing is built on it. Two
figures are quoted from memory without a resolved link and are flagged as such
in-text: Rong et al. (2021) on ADHD prevalence in autism, and the Leaf et al.
(2018) rebuttal to Kupferstein.

---

## 8. What I am least sure about

Written down so the next reader argues with the right things.

| Claim | Confidence | What would change my mind |
|---|---|---|
| Drop the streak from the default (§4.11) | **Medium-high on the reasoning, medium on the call.** This is the most contestable recommendation here | If the seven-year-old, having used it, says the streak is her favourite part. Then it is her streak and she should keep it — which is what `ShowStreak` is for. The recommendation is about the *default*, not about her |
| Move locked teasers off the board (§4.3) | **Medium.** `NAMING.md` argues the visible teaser is most of the ladder's motivation, and that is a real counter-argument | If board purity turns out not to matter to her, and the teasers do. Watch which she looks at |
| Strip progress from the ambient kiosk (§4.5) | **High** on the principle, medium on the exact split | Nothing much. The counts are the part that makes it a public statement; the faces and the date are the part that makes it useful |
| Declarative phrasing throughout (§3.1) | **High** on direction, **low** on the specific Norwegian strings | A native ear. Every NO string here should be read out loud by an adult in the household before it ships — the difference between «Tavla er tom for i dag» landing as calm and landing as cold is entirely in the delivery |
| «Ikke i dag» on every card (§3.8) | **High.** Cheapest large improvement in the document | If it turns out nothing ever gets done. Then the answer is fewer chores, not a removed decline |
| Capacity as two states, never prompted (§3.9) | **Medium.** A parent will want the history and the argument for refusing is principled rather than empirical | Nothing available. This is a values call, and it matches the one `HOUSEHOLD.md` §4 already made |
| No notifications, ever (§6.6) | **High** | If the household explicitly asks for them, they are the household's app. But make it a decision with this section in front of it, not a default that crept in |
| That the parent-side EF burden is the bigger win (§3.11) | **High.** This is the prediction I would most want checked against reality in six months | Observing that the app is still in daily use at week 12 without any parent-side change. That would falsify it and I would be glad |

### If only three things get built

1. **«Ikke i dag» on every card** (§3.8). One tap, nothing stored. It converts the
   entire board from a set of demands into a set of offers, and it is the missing
   mechanism 4 of the five in §2.4.
2. **The one-word gloss change and the declarative string pass** (§3.1, §4.8).
   Costs nothing, ships with the next locale edit, and changes the register of
   every screen in the app.
3. **Parent-side form state that survives interruption** (§3.11.3). Pure
   engineering, no design debate, and it is the thing most likely to determine
   whether the app is still being maintained in March.
