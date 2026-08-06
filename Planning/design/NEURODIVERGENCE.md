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
Kildahl et al. (2021), a systematic review in *Autism*, concluded the evidence
base is limited and does not establish PDA as a separate diagnostic entity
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
3. **External input helps** — another person's presence, a prompt from outside, an
   arbitrary external event. This is the empirical basis for body doubling (§3.3).
4. Being pushed at the wrong moment makes it worse.

**[EXT]** Point 3 and point 4 together are the whole design problem. The thing
that helps is another person; the thing that harms is pressure. Software is
extremely good at pressure and extremely bad at being another person. The correct
conclusion is that **the app should make it easy for a human to do the helping**,
and should not attempt to do it itself. That is, conveniently, already Varde's
stated constitution: *the app reports; a parent acts in person.*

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
