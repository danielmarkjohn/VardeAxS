# Agent report `a03acadadb27ee8db`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** You are doing a literature review section for a design report on a family chore/routine app for high-functioning autistic children and adults. Topic: IMPLICATIONS FOR SOFTWARE / INTERFACE DESIGN of mo…

---

Research complete. Here is the brief.

---

# LITERATURE BRIEF: Design implications of monotropism & autistic cognition for a family chore/routine app

**Evidence-grade tags used throughout:**
`[PR-EMP]` peer-reviewed empirical · `[PR-HCI]` peer-reviewed HCI/CS venue · `[PR-QUAL]` peer-reviewed qualitative · `[STD]` published standard/guideline · `[GOV]` government design guidance · `[COMM]` community/charity consensus doc · `[FPA]` autistic first-person account · `[OPIN]` opinion/theory essay · `[EXTRAP]` my own extrapolation, not in any source

**⭐ = autistic-authored** (named explicitly at each source)

---

## 1. Does the monotropism literature itself state design implications? YES — including explicitly for computers.

### 1a. Murray, Lesser & Lawson (2005) — the canonical paper `[PR-EMP/theory]`
**Murray, D., Lesser, M. & Lawson, W. (2005) "Attention, monotropism and the diagnostic criteria for autism." *Autism* 9(2): 139–156.** DOI `10.1177/1362361305051398`
Full text PDF: https://monotropism.org/docs/dinah/Attention_monotropism_and_the_diagnostic_criteria_.pdf
⭐ Wenn (Wendy) Lawson is autistic — the paper flags this in a footnote: *"Where her comments appear as here, in smaller type and indented, Lawson, who has a diagnosis of autism, is writing specifically from a subjectively autistic viewpoint."* Murray and Lesser were undiagnosed (per Fergus Murray, §2b below).

**Note the authors' institutional affiliation on the title page: all three are listed as "Autism & Computing, www.autismandcomputing.org.uk".** The theory was developed by people building software for autistic users.

The paper closes with a section literally titled **"Conclusion: implications for practice"**, which gives five heuristics verbatim:

> "The following heuristics have emerged, which we consider to be useful irrespective of the level of functioning of the individuals concerned:
> • Motivate connections with other people, and positive views about society, through the individual's interests: 'Start where the child is.'
> • Ensure connections are acquired through the pursuit of an individual's own interests; endogenously motivated links will be stronger and more stable.
> • Improve understanding in order to correct false or partial connections.
> • **Reduce task demands in complexity, time pressure and irrelevant stimuli.**
> • Make tasks meaningful: if tasks and ideas are conveyed in small portions, ensure that the overall relatedness of the parts is understood."

Other directly load-bearing quotes for interface design:

> **"Attention is the resource which is competed for by task demand, and a task is an enacted interest."**

> "In order to perform a task (as a task) any individual needs to • see the point of the task – understand the goal • value the point of the task – be motivated by it • see how to perform that task – understand precisely what task it is, what steps must be taken to carry it out • know how to take the identified steps. **Monotropic individuals are likely to have problems with each of these.**"
→ This is a four-part checklist you can apply directly to any chore card in the UI. `[EXTRAP for the UI application]`

> **"To a person in an attention tunnel every unanticipated change is abrupt and is truly, if briefly, catastrophic: a complete disconnection from a previous safe state, a plunge into a meaningless blizzard of sensations, a frightening experience which may occur many times in a single day. Following such an episode it may take a long time for any other interest to emerge."**

> **"Disruption of the attention tunnel is a painful experience."** (said of speech used to redirect an infant's attention — i.e. *the mechanism by which a well-meaning prompt becomes aversive*)

> "…so some people find the manipulative use of language painful and invasive." (immediately following: "Speech imposes interest on the hearer.")
→ Directly relevant to notification copy: an imperative notification is speech imposing interest. `[EXTRAP]`

> "…the resistance to change which Kanner (1943) identified as a central aspect of autism … follows from the presence of deep, self-determined, attention tunnels: **every unanticipated change seems abrupt and requires time for adjustment**"

> **"Monotropic individuals will benefit from being given more time to accommodate their set-shifting problems."**

> **"The general problem of 'getting stuck', of being unable to move on without prompts, is a result of this."** ← the theory's own acknowledgement that *prompts are sometimes necessary*, which sits in tension with "never interrupt".

### 1b. Murray & Lesser (1999) "Autism and Computing" — explicit technology-design claims `[OPIN]`
Presented at the NAS/Shirley Foundation **Autism99** online conference. Archived: https://web.archive.org/web/2008id_/http://www.autismandcomputing.org.uk/computing.en.html

> "Computers have the following attributes: **Contained, very clear-cut boundary conditions; Naturally monotropic; Context-free; Rule-governed and predictable thus controllable; Safe error-making; Highly perfectible medium; Possibilities of non-verbal or verbal expression; It joins the individual's attention tunnel.**"

> "**Computers afford an easy way of joining attention tunnels with minimal mutual discomfort**, so circumventing some of the most disabling features of autistic spectrum disorders."

> "Computers offer scope for play, exploration and creativity in a safe environment which **need make no verbal demands**."

> "**In the right (restricted stimulus) environment, people on the autistic spectrum generally only have a problem concentrating on other people's interests — not with concentration per se.**"

**This is the single most useful framing for your report**: the originators of monotropism argue software should *join* the tunnel, not *reach in and pull the person out*, and its virtue is that it makes no verbal demand.

### 1c. monotropism.org (curated by ⭐Fergus Murray, autistic; Dinah Murray's son)
https://monotropism.org/explanations/ · https://monotropism.org/in-practice/

Six starting points, verbatim (Fergus Murray 2018) `[OPIN, autistic-authored]`:
> "Coping with multiple channels is hard / Filtering is tricky and error-prone / **Changing tracks is destabilising — Task-switching is hard, and new plans take work** / I often experience things intensely / I keep looping back to my interests and concerns / **Other things that drop out of my awareness tend to stay dropped — I may need reminders.**"

Note the internal tension in the theory's own summary: *changing tracks is destabilising* AND *I may need reminders*. Your design problem is exactly this tension. `[EXTRAP]`

The "In Practice" page has no technology section at all — school, play, work/life, mental health only. **There is no published monotropism-specific interface guidance.** That is a genuine gap your report can name.

### 1d. Wenn Lawson ⭐ (autistic) `[FPA/OPIN]`
Quoted on monotropism.org/in-practice: *"As autistic individuals we find it heaps easier to connect to understanding when the topic, sentence, concept or idea you are wanting us to appreciate can be related in some way to areas of our interest or attention."* (buildsomethingpositive.com/wenn/examples.html)
Lawson's 2025 chapter "Autism: Its Foundation and Practical Implications", IntechOpen, DOI `10.5772/intechopen.1008929` — not retrieved in full.

---

## 2. Autistic-authored practical writing on interruptions, tunnels, transitions

### 2a. ⭐ Jamie Knight (autistic; long-time BBC accessibility specialist) — "tunnels not tasks"
Blog: **spacedoutandsmiling.com** (NOT jkg3.com for these posts)

**"Applying Monotropism" (30 Aug 2022)** https://spacedoutandsmiling.com/blog/2022-08-30-applying-monotropism `[FPA]`
> "Getting into, and staying in, a flowy tunnel is critical. Once I'm in a tunnelling state tasks just sorta look after themselves. **I structure my life around tunnels not tasks.**"
> "I often find that my focus tunnel loses momentum while I wait for things. If I wait too long, I'll run out of momentum, I'll loose my flow and the tunnel will end. **It's not impatience. I'm trying to protect my focus & attention tunnel.**"
> "While something like toast is cooking, I'm not 'distracted' by other things. I'm also not 'bored'. What I need is to do something which will protect the momentum I have so the tunnel doesn't collapse."
> "**I learnt that my tunnels loose momentum after about 30 seconds of waiting.**"
> "**The barrier is in the environment not within me.**"

→ **Design consequence:** latency IS an accessibility issue. A spinner longer than ~a few seconds can collapse a tunnel. Also: "waiting states" should offer something to do. `[EXTRAP from an FPA]`

**"Staying Put, Monotropism & Me" (27 Nov 2021)** https://spacedoutandsmiling.com/blog/2021-11-27-staying-put-monotropism-me `[FPA]`
> "**Rather than drilling the tunnels (which consumes vast energy - ADHD folks know what I mean!) I need the environment to open up a space for the tunnel to pass through.** The tunnels get wider and easier to enter based on the environment. The built environment… but also the social environment. In the cafe the social environment was right. **I wasn't likely to be interrupted.** I felt safe."
> "Setup also means ensuring there as **a few steps as possible between me and a tunnel**."
> "I need enough energy for the whole tunnel. **I need enough momentum to move all the way through a tunnel before I can enter the tunnel.** … **Tunnels length is measured in energy usage. Not time.**"
> "**Plan the tunnels & the tasks all look after themselves.**"

→ **Design consequence:** a chore should be sized in *energy/tunnel*, not minutes; and the app should minimise steps-to-start (deep-link straight into the task, no navigation). `[EXTRAP]`

### 2b. ⭐ Fergus Murray / "Oolong" (autistic) — "Me and Monotropism"
**Murray, F. (2018, updated 2025) "Me and Monotropism: A unified theory of autism", *The Psychologist* (British Psychological Society).**
https://www.bps.org.uk/psychologist/me-and-monotropism-unified-theory-autism `[OPIN, autistic-authored, professional-body-published]`

> "The bulk of what's usually referred to as 'executive dysfunction' in autism — difficulties getting going with things, executing plans, and tearing ourselves away from things once we've started — are more informatively talked about as **'autistic inertia'**. That is, **resistance to a change in state: difficulty starting, stopping or changing direction.**"
> "Thinking in terms of inertia also gives some insight into the discomfort of being interrupted, or plans changing. **It's as if we've loaded a cart to the brim with thoughts and feelings, and then we suddenly have to steer it round a sharp corner.**"
> "…**the paths of our thoughts always leave an imprint in our minds, and autistic ones leave deeper grooves** than they might in the average mind."
> "if our attention is elsewhere, auditory input might register as **an unwelcome interruption we would much rather ignore, or it might not register at all**." (i.e. a notification either hurts or is invisible — rarely neutral)

**Implications-for-practice section, verbatim:**
> "The biggest practical thing to take away from this is the importance of **meeting the child, or adult, where they are**. … Recognise what someone's passionate about and **learn how to become part of the attention tunnels which come with monotropic focus, rather than trying to just reach in and pull the person out of the flow states that are so important to us.**"
> "**It is deeply destabilising to be pulled out of an attention tunnel**, to be regularly surprised by people's actions, or to feel you are not being understood."
> "**The ability to feel in control is central to all of this, and externally imposed routines sometimes backfire for that reason.** Frustrations and anxiety about control can manifest in demand avoidance, meltdowns and shutdowns at times."
> On childhood: "**wrenching dislocations as they are forced to change tracks again and again to suit other people's schedules.**"

### 2c. ⭐ Fergus Murray — "Understanding How Routines Can Help Autistic People Thrive" (Thinking Person's Guide to Autism, 27 Apr 2022)
https://thinkingautismguide.com/2022/04/understanding-how-routines-can-help-autistic-people.html `[OPIN, autistic-authored]`
**This is the most directly on-point essay for a routine app.** Its four closing bullets, verbatim:
> "• Routines can help reduce cognitive load and promote a feeling of stability.
> • **Usually routines only help if they are voluntarily entered into.**
> • **Routines imposed from outside often make a person feel more anxious.**
> • Experimentation, negotiation, and autonomy are key."

> "A disruption to routines means discarding all of our expectations, abruptly changing course, and probably starting from scratch. Autistic inertia makes that deeply uncomfortable: **it's like trying to execute a sharp turn with a heavily laden shopping trolley.** I find that parts of me often continue on the old trajectory — like I need to grab onto each of my expectations one by one, and make sure they're coming with me on the new course…"
> "**Irrational routines and illogical rules do not contribute to a sense of safety. They feel instead like unreasonable demands, eroding our sense of autonomy**, especially if they impinge on our time spent pursuing what we are most interested in."
> "Routines are often seen as important for autistic people. This is true for many of us, but **there are dangers to assuming autistic people need routines, without understanding why. Routines imposed by other people are likely to do more harm than good.**"

→ **This is the strongest published warning against the default design of a parent-configured chore app.** `[OPIN, autistic-authored]`

### 2d. Other autistic-authored practical writing worth citing
- ⭐ **Kate Fox (2024), "From Inside the Attention Tunnel"** — https://katewriter.substack.com/p/from-inside-the-attention-tunnel — "the joys and dangers of entering deep attention tunnels for work-related purposes, and what she has found helpful." `[FPA]`
- ⭐ **Sonny Hallett (2021), "Loops of Concern"** — https://medium.com/@sonyahallett/loops-of-concern-ff792eebad03 — self-help guide on rumination loops. `[FPA]`
- ⭐ **Helen Edgar / Autistic Realms** (AuDHD; former SEND teacher) — autisticrealms.com — publishes free ebooks incl. one on **monotropism & transitions** (linked from monotropism.org/explanations; the direct URL I tried 404'd — chase it from https://monotropism.org/explanations/). `[COMM/FPA]`
- ⭐ **Tanya Adkin (2023), "What is meerkat mode?"** — https://emergentdivergence.com/2023/06/06/what-is-meerkat-mode-and-how-does-it-relate-to-audhd/ — hypervigilance state when a monotropic person *cannot* access flow. Useful for describing the failure mode your app can cause. `[OPIN/FPA]`
- ⭐ **Katta Spiel & Kay Kender** — autistic HCI researchers, TU Wien; see §3c.

### 2e. Autistic UX / neurodivergent UX design systems `[OPIN / non-peer-reviewed design guidance]`
- **Neurodiversity Design System (Will Soward)** — https://neurodiversity.design/ — CC BY 4.0; sections on Interface, Communications, Animations, plus 9 neurodivergent learner personas. Scoped to Learning Management Systems; **it has no notification/interruption principle** — a gap.
- **Stimpunks Foundation** (autistic/neurodivergent-run) — https://stimpunks.org/glossary/monotropism/ and https://stimpunks.org/2023/06/03/…-redefining-autism-science-with-monotropism-and-the-double-empathy-problem/ — glossary/aggregator, good for citations but not original design guidance.

---

## 3. HCI & cognitive-science evidence on interruption cost (general, applies by extrapolation)

### 3a. The core resumption/goal-memory theory `[PR-EMP]`
- **Altmann, E. M. & Trafton, J. G. (2002) "Memory for goals: an activation-based model." *Cognitive Science* 26(1): 39–83.** DOI `10.1207/s15516709cog2601_2`
  Abstract: goal-directed cognition explained via activation + associative priming; three constraints — **interference** (residual memory for old goals), **strengthening** (time needed to *encode* a new goal), **priming** (cues retrieve pending goals). "Implications … for understanding intention superiority, postcompletion error, and **effects of task interruption**."
  → **Design translation:** resuming is a *retrieval* problem, so the app must supply the retrieval cue. `[EXTRAP]`
- **Altmann & Trafton (2007) "Timecourse of recovery from task interruption: Data and a model." *Psychonomic Bulletin & Review* 14(6).** DOI `10.3758/bf03193094` (184 cites). Abstract not machine-retrievable; cite for the resumption-lag timecourse.
- **Altmann & Trafton (2004) "Task Interruption: Resumption Lag and the Role of Cues."** *Proc. Cognitive Science Society.* — introduces **resumption lag** as the standard cost metric.

### 3b. Interruption cost & timing in HCI `[PR-HCI]`
- **Mark, G., Gudith, D. & Klocke, U. (2008) "The cost of interrupted work: more speed and stress." CHI '08.** DOI `10.1145/1357054.1357072` (~650–720 cites). Verbatim abstract: *"people completed interrupted tasks in less time with no difference in quality. Our data suggests that **people compensate for interruptions by working faster, but this comes at a price: experiencing more stress, higher frustration, time pressure and effort.** Individual differences exist in the management of interruptions: personality measures of openness to experience and need for personal structure predict disruption costs."*
  ⚠️ **Important nuance for honest reporting:** this study did *not* find interruptions slowed people down — it found they cost *stress*. For an autistic-user argument this is arguably *better* evidence (the cost is affective/regulatory, which is what monotropism predicts), but do not misreport it as a productivity finding.
- **Mark, G., González, V. & Harris, J. (2005) "No task left behind? Examining the nature of fragmented work." CHI '05.** DOI `10.1145/1054972.1055017` (490 cites). 24 information workers observed; **57% of working spheres are interrupted**; "more than two intervening activities occur before" interrupted work is resumed.
- **Adamczyk, P. & Bailey, B. (2004) "If not now, when? The effects of interruption at different moments within task execution." CHI '04.** DOI `10.1145/985692.985727` (522 cites). *"different interruption moments have different impacts on user emotional state and positive social attribution, and suggest that a system could enable a user to maintain a high level of awareness while mitigating the disruptive effects of interruption."* → **the timing of an interruption matters more than its content.**
- **Iqbal, S. & Bailey, B. (2006) "Leveraging characteristics of task structure to predict the cost of interruption." CHI '06.** DOI `10.1145/1124772.1124882`. Cost of interruption is predictable from task structure and objectively measured by resumption lag; a model can tell a system when to interrupt.
- **Borst, J., Taatgen, N. & van Rijn, H. (2015) "What Makes Interruptions Disruptive? A process-model account of the effects of the problem state bottleneck on task interruption and resumption." CHI '15.** DOI `10.1145/2702123.2702156`. Verbatim conclusion: *"interfaces should be designed to a) **interrupt users at low-problem state moments** and b) **maintain the problem state for the user when interrupted**."* Three determinants of disruptiveness: **interruption duration, interrupting-task complexity, and moment of interruption.**
  → **This is the single best-specified design rule you can cite.** "Maintain the problem state" = the app should hold the user's place, not make them rebuild it. `[PR-HCI]`

### 3c. Neurodivergent-specific HCI critique `[PR-HCI, autistic/neurodivergent-authored]`
- ⭐ **Spiel, K., Hornecker, E., Williams, A. & Good, J. (2022) "ADHD and Technology Research – Investigated by Neurodivergent Readers." CHI '22.** DOI `10.1145/3491102.3517592` (135 cites). Written **explicitly from an insider (neurodivergent) perspective.** Findings verbatim: *"1) **technologies are largely used to 'mitigate' the experiences of ADHD which are perceived as disruptive to neurotypical standards of behaviour**; 2) little HCI research in the area invites this population to co-construct the technologies…; and 3) participant resistance to deficit frames can be read within the researchers' own accounts of participant actions."*
  → **Use this as your critical frame:** a chore app that exists to make an autistic child comply with a neurotypical schedule is exactly the pattern this paper indicts.
- ⭐ **Williams, A. & Park, C. (2023) "Cyborg Assemblages: How autistic adults construct sociotechnical networks to support cognitive function." CHI '23.** DOI `10.1145/3544548.3581556`. Verbatim: *"a majority of HCI projects for autism and ADHD **do not engage in participatory methods** or otherwise involve disabled stakeholders."* Studies how autistic adults *already* assemble their own tools + "interpersonal webs of care" for executive function. Design Justice / crip technoscience framing.
- **Maye, L. & Hansen, N. B. (2025) "Involvement of Autistic Adults in the Participatory Design of Technology: A Scoping Review." CHI '25.** DOI `10.1145/3706598.3713961`. Only **11 projects across 18 papers** ever involved autistic adults in designing technology that affects them.
- **Otto, S., Bemman, B., Bertel, L. B., Knoche, H. & Nørlem, H. L. (2022) "Data-Driven User Profiling and Personalization in Tiimo: Towards Characterizing Time Management Behaviors of Neurodivergent Users of a Scheduling Application."** DOI `10.1007/978-3-031-08648-9_51`. **Tiimo is a shipping neurodivergent-designed scheduling app** — the nearest commercial comparator to your product; worth a competitive-analysis mention.

---

## 4. Autistic inertia — Buckle et al. (2021). The most important single paper for you.

**Buckle, K. L., Leadbitter, K., Poliakoff, E. & Gowen, E. (2021) "'No Way Out Except From External Intervention': First-Hand Accounts of Autistic Inertia." *Frontiers in Psychology* 12:631596.** DOI `10.3389/fpsyg.2021.631596` · PMID 34326790 · PMC8314008 · Open access
PDF: https://europepmc.org/articles/PMC8314008?pdf=render
⭐ **Karen Leneh Buckle is autistic.** The abstract states: *"This study, **called for by autistic people and led by an autistic researcher**, is the first to explore 'autistic inertia'."* And in the introduction: *"As evidenced by the first author's lived experience as an autistic person who experiences severe difficulties of this nature and witnesses them in others…"* `[PR-QUAL + autistic-led]`

**Sample & method:** 4 face-to-face + 2 online (text) focus groups; **32 autistic adults** (19 female, 8 male, 5 other), **aged 23–64**, "who were able to express their internal experiences in words." Face-to-face groups ran at **Autscape** (an autistic-run residential event; Autscape prohibits researchers approaching participants, so recruitment was posters + sign-up sheets only). Reflexive thematic analysis; participants reviewed and approved the theme structure. Ethics: Univ. of Manchester ref. 2019-6324-11577.

**Four themes:** descriptions of inertia · scaffolding to support action · influence of wellbeing · impact on day-to-day activities.

**Headline finding relevant to interruption:**
> "**Participants described difficulty starting, stopping and changing activities that was not within their conscious control.**"
> "Continuity of a task made it easy to stay in the same state of activity or inactivity; **interruptions would disrupt that, which could be helpful or harmful depending on whether the person wanted to switch.**"
> "**Once inertia was 'in motion,' any disruption could derail a task completely. Participants were unable to suspend a task for an interruption and pick it up again, which at times made them reluctant to even begin.** Similarly, having to interrupt a task to do something else, such as to fetch a necessary item, would then make it very difficult to re-start the task."
> "As an indirect consequence of difficulty stopping, they would sometimes **avoid engaging in certain activities for fear of being unable to break away when they wanted to.**"
> "When experiencing inertia characteristic of executive function impairments, **interruptions were perceived as an annoyance and avoided if possible** as participants found it difficult to return to the original task. **Conversely, when in a disconnected catatonic state, a small interruption such as a noise from another person could trigger an end to the episode of immobility.**"

**⚠️ THE FINDING THAT SHOULD RESHAPE YOUR PRODUCT — reminders mostly don't work:**
> "**Participants almost universally found that conventional organization and memory tools such as alarms, lists, reminders and calendars were seldom helpful; practical assistance was far more beneficial.**"
> "when asked if alarms were helpful, Harriet's answer, '**Not really – reminds me I have to do something, but doesn't help me overcome the inertia**,' was typical, **as was finding the suggestion laughable**."
> "**External expectations of another person could not be easily substituted by artificially created structure or urgency using electronic or cognitive strategies.**"
> Ruth: "*People are like, 'well if you just do this, if you set a reminder if you do whatever,' but it's like you have no idea. Like you're so far away from the truth of my existence. I feel like, you make me feel like I'm lying and I end up starting to question my own truth.*"
> "Others would assume that the failure to do a task was due to forgetting and would **offer trivial solutions such as alarms and reminders.**"

**What DID work — social contingency:**
> "Participants also found it **easier to do anything where another person was depending or counting on them, even from a distance**, and most difficult to do something only for themselves."
> Joel: "there was 'a big difference between having a support worker and having no support worker'."
> "**Having another person provide all necessary information or start off the task lowered the initiation threshold**, thereby facilitating action."
→ **This is the strongest available justification for a *family* app rather than a solo to-do app.** `[PR-QUAL]`

**Nuance on deadlines / "no pressure" framing — cuts both ways:**
> Naomi: "*Sometimes having to do something straight away helps. Once a friend asked for a cake recipe but kept saying no pressure, when you're ready, and I failed and failed to send it for weeks, Then in 1 day she emailed and said she needed it for tomorrow when she had visitors coming and I just did it straight away! After all those weeks.*"
> Brian: "**a deadline really doesn't help. If anything it makes it harder to start.**"
> Margaret: "*I'll either complete this by the deadline or I'll be homeless sort of thing. That pushes me through, but also makes me live in a constant state of fear.*"
> "**Mistimed or misdirected prompts or excessive demands and pressure could cause stress which would exacerbate issues. This also applied to internally generated pressure such as self-imposed 'deadlines' and schedules.**"
> Margaret again, on self-imposed schedules: "*the pressure of doing this thing in that specific timeframe is really too much, so I struggle to do it because of that. Instead, I spent the day panicking and being mad at myself…*"
→ **Honest read: pure low-demand framing is NOT uniformly better.** Real social salience helps; artificial urgency mostly doesn't; and self-imposed schedules can be as toxic as imposed ones.

**"Just start it" / lower the threshold — the participants' own technique:**
> "Several participants had developed personal techniques to reduce the pressure of expectation. For example, by **telling themselves 'all you have to do is…' one tiny step, they could circumvent the sense of pressure and demands that could cause them to get stuck.**"
> Fred: "*Eventually saying to myself, 'All you need to do is….' And so, all you need to do is sit up, sit on the bed. All you need to do is sit on the edge of the bed, stand up…*"
> Emma: "*I find sometimes I have to say to myself 'Don't sit down, don't sit down, don't sit down yet. Okay, now you can sit down.*'"
> "Initiation impairments were often related to the height of the cognitive threshold to overcome, so it was **more difficult to get out of bed than to pick up a phone**, and complicated activities such as leaving the house were especially difficult."
> Ruth: "**I'm alright once I get going but getting going can take a long time.**"
> Jo, on self-talk failing: "*My head is saying all the right things… but it's like the rest of me is a stubborn child… **I think there's some demand avoidance in there too.***"
→ So "just start it" advice is **valid but only when the app does the decomposition** — the participant technique is *self-issued micro-instruction*, not exhortation. An app saying "just get started!" is the useless version; an app that renders the *first physical sub-step* is the useful version. `[EXTRAP grounded in PR-QUAL]`

**Table 4 "Principles for helping with autistic inertia" — five principles, verbatim (this is a publishable design checklist):**

| Principle | Explanation and examples |
|---|---|
| **Distinguish between mechanisms** — Consider whether the current difficulty acting is underpinned by motivational/emotional, organizational or movement problems, because they have different responses to support. | • Motivational: tasks that are stressful, aversive, or anxiety inducing. • Organizational: tasks that are complex or involve transitions. • Movement: can affect even very simple tasks and meeting basic needs. |
| **Use continuity** — When the autistic person wants to continue with a task, make it easy to continue. | • **Avoid interruptions, e.g., provide all information necessary to make a decision at the time the question is asked.** • **Avoid unnecessary transitions and interruptions.** • Keep moving, e.g., avoid sitting down between active tasks. |
| **Use prompts carefully** — Prompting can be helpful, but if used incorrectly can exacerbate difficulties. | • **Sensitively delivered without adding stress.** • **During natural breaks in attention.** • To break away from disconnected passive states. • **Avoid nagging to attend to others' priorities as such demands are stressful and exacerbate issues.** |
| **Environmental scaffolding** — Provide an environment that supports action | • Do tasks in an environment specific to those activities. • **Engage in compatible activity nearby.** • Keep a regular routine. |
| **Lower the threshold** — Make it easier to start by lowering the initial hurdle | • **Self-talk or encouragement to only do one small step in the desired direction.** • **Have someone else do the first step.** |

**"During natural breaks in attention" independently reproduces the HCI breakpoint literature (§3b, §7c) from a completely different evidence base.** That convergence is the strongest claim in your whole report. `[PR-QUAL + PR-HCI convergence]`

### 4b. Corroborating inertia studies
- ⭐ **Rapaport, H., Clapham, H., Adams, J., Lawson, W., Porayska-Pomsta, K. & Pellicano, E. (2023/24) "'I live in extremes': A qualitative investigation of Autistic adults' experiences of inertial rest and motion." *Autism*.** DOI `10.1177/13623613231198916` (Open access). 24 autistic adults, in-depth interviews; autistic and non-autistic researchers; **Wenn Lawson and Jon Adams are autistic co-authors.** Themes: "difficulties moving from one state to another"; affected them "every single day"; inertia described as "**the single most disabling part of being Autistic**"; but also joy in immersion — "Autistic inertia can be seen both as a disabling and as an enabling condition." `[PR-QUAL, autistic co-authored]`
- ⭐ **Rapaport et al. (2023/24) "'In a State of Flow': A Qualitative Examination of Autistic Adults' Phenomenological Experiences of Task Immersion." *Autism in Adulthood*.** DOI `10.1089/aut.2023.0032`. Same 24 participants. Verbatim: *"how it could be difficult to 'find the balance' between the joy and other aspects of everyday life. Despite the drawbacks, **participants were glad to be immersed because they felt they could be themselves, with no pretences**. … reframing task immersion as **a state of great potential value** … but one that may require additional support if it is to play its role in enabling Autistic people to flourish."* `[PR-QUAL]`
- ⭐ **Ward, T., Popazov, S., Adams, J., Clapham, H., Lawson, W., Karaminis, T. & Pellicano, E. (2026) "Understanding phenomenological experiences of autistic inertia using online community discourse." *Communications Psychology*.** DOI `10.1038/s44271-025-00386-4` (Open access). **501 Reddit posts + 9,955 comments, 2005–2023.** Four themes: "all or nothing" extremes; exacerbating factors; joyful and highly-disabling impacts; **"the varied ways in which Reddit users manage it"** — this Theme 4 is the largest naturalistic corpus of self-devised coping strategies available and is worth mining directly for feature ideas. `[PR-QUAL, autistic co-authored]`
- ⭐ **Dwyer, P., Sillas, A., Saron, C. D. & Rivera, S. M. (2025) "Investigating autistic hyperfocus and monotropism: Limited convergence of event-related potentials, laboratory tasks, and questionnaire responses." *Research in Autism*.** DOI `10.1016/j.reia.2025.202683` (OA). ⭐ Patrick Dwyer is autistic. **CITE THIS FOR HONESTY:** 18 autistic + 22 comparison adolescents. *"Autistic participants had elevated hyperfocus per self- and caregiver-report questionnaires, and exhibited less visual working memory capacity… **However, groups did not differ in event-related potentials indexing hyperfocus, or behavioural cross-modal attention capture. Different types of attention measures were generally not related to one another.**"* Authors' own reading: lab paradigms "may struggle to capture real-world autistic attentional experiences." → **Monotropism is well-supported as phenomenology and as an explanatory framework; it is not yet confirmed by neurophysiological measures.** `[PR-EMP]`
- **Garau, V., Murray, A. L., Woods, R., Chown, N., et al. "Development and Validation of a Novel Self-Report Measure of Monotropism…: The Monotropism Questionnaire (MQ)."** Preprint DOI `10.31219/osf.io/ft73y`; see also https://monotropism.org/2023/mq/ — the MQ exists and is validated; useful if you want a screening/personalisation instrument. `[PR-EMP, preprint at time of retrieval]`

---

## 5. Demand avoidance / PDA and how to frame demands — with the contestation stated plainly

### 5a. PDA is genuinely contested — say so
- **Green, J., Absoud, M., Grahame, V., Malik, O., Simonoff, E., Le Couteur, A. & Baird, G. (2018) "Pathological Demand Avoidance: symptoms but not a syndrome." *Lancet Child & Adolescent Health* 2(6).** DOI `10.1016/s2352-4642(18)30044-0`. The title is the argument. `[PR — expert viewpoint]`
- **Kildahl, A. N., Helverschou, S. B., Rysstad, A. L., Wigaard, E., Hellerud, J. M., Ludvigsen, L. B. & Howlin, P. (2021) "Pathological demand avoidance in children and adolescents: A systematic review." *Autism*.** DOI `10.1177/13623613211034382`. **Strongest methodological verdict available.** Verbatim lay abstract: *"pathological demand avoidance remains a controversial issue. The concept … has been criticised for **undermining the self-advocacy of autistic people** and neglecting the potential role of anxiety… After a comprehensive search, **13 relevant studies** … **All the studies had based the identification of pathological demand avoidance, directly or indirectly, on descriptions from the original study by Newson and colleagues. However, the methods used to develop these criteria were not clearly described. Most studies relied exclusively on parental report for data, and there was a general failure to take account of alternative explanations… No studies explored the views of individuals with pathological demand avoidance themselves.** Problems concerning definition and measurement … currently limit any conclusions regarding the uniformity or stability of the behaviours described."* `[PR — systematic review]`
- ⭐ **Woods, R. (2020) Commentary in *Child & Adolescent Mental Health*.** DOI `10.1111/camh.12368`. Richard Woods is an autistic researcher and the main academic critic. Verbatim: *"**Demand Avoidance Phenomena (DAP) is a neutral term for Pathological Demand Avoidance**, which is sometimes conceptualised as an autism subtype. **There is much ongoing controversy around the construct.** … This discussion provides **tentative support for monotropism autism theory** and the growing body of research indicating that **DAP may not be developmentally persistent** (a high rate of persons not meeting clinical threshold into adulthood)."*
  Also: **Woods, R. (2024) "Pathological demand avoidance: further research is required." *Lancet Child Adolesc Health*.** DOI `10.1016/s2352-4642(24)00192-5`. `[PR commentary, autistic-authored]`
- **Stuart, L., Grahame, V., Honey, E. & Freeston, M. (2020) "Intolerance of uncertainty and anxiety as explanatory frameworks for extreme demand avoidance…" *CAMH*.** DOI `10.1111/camh.12336`. N=214 online survey (69 clinically diagnosed PDA, 151 parent-identified) + 11 follow-up interviews. *"Children with a diagnosis of PDA scored significantly higher on the IUS-P (t(212) = 2.45, p < .05)… **demand avoidant behaviour can be conceptualised in part as a possible attempt to increase certainty and predictability to alleviate increasing anxiety.**"* ⚠️ Parent-report only, self-selected sample, small effect. `[PR-EMP, weak design]`
- **Also in the corpus:** O'Nions et al. (2018) DOI `10.1111/camh.12242`; Egan, Linenberg & O'Nions (2019) adult EDA-QA, DOI `10.1007/s10803-018-3722-7`; White et al. (2023) DOI `10.1007/s10803-022-05469-3`; Malik & Baird (2018) commentary DOI `10.1111/camh.12273`.

**Honest position for your report:** the *phenomenon* — some autistic people experience even wanted, self-chosen tasks as intolerable demands — is well attested in first-person accounts and appears in Buckle's data (Jo: *"I think there's some demand avoidance in there too"*). The *diagnostic construct* "PDA" is contested, evidence base is parent-report-dominated, and no study has asked PDAers themselves. **The design mitigations do not depend on the construct's validity** — they are low-cost and benefit everyone. That's the defensible framing. `[EXTRAP]`

### 5b. The actual demand-framing guidance — PDA Society (UK charity) `[COMM]`
This is the best-articulated source of concrete demand-framing rules anywhere, and much of it maps 1:1 onto notification copy and UI affordances.

**PANDA** — https://www.pdasociety.org.uk/what-helps-guides/pda-approaches/panda-as-a-way-in/
> "**P – Prioritise and compromise / A – Anxiety management / N – Negotiation and collaboration / D – Disguise and manage demands / A – Adaptation.** It's helpful to think of PANDA **not as a checklist, but as a gentle guide**."

**Prioritise and compromise:**
> "**Every rule, expectation or decision adds to a PDAer's internal demand load. Because this emotional 'budget' is limited**, it helps to focus on what really matters and let go of the rest."
> "Stripping things back to the essentials. **Many families use just three non-negotiables (like safety rules) and negotiate everything else.**"
> "**Talking about the why.** If something needs doing, share the reason — especially if it's linked to a 'higher power' like the law or biology."
> "**Offering meaningful choices. This means real choices like how or when, not just which colour.**"
> "Accepting when things aren't possible. '**Looks like this isn't the right moment – we can try again later.**'"

**Anxiety management:**
> "**Reducing uncertainty by giving flexible outlines, soft timelines, and 'in the moment' adjustments.**"
> "Allowing time to think because processing takes longer, especially when anxious."

**Disguise and manage demands — the copy-writing rules:**
> "Types of demands to be aware of: Direct requests ('Get dressed'). **Internal expectations ('I should be able to do this').** Social demands. **Routines (yes – even a favourite activity can feel like a demand if it becomes expected).**"
> "• **Using declarative language: 'Your coat's by the door' instead of 'Put on your coat'.**
> • **Wondering aloud: 'Hmm… I wonder if the bin's full'.**
> • **Offering info, not instruction: 'We're leaving in 10 minutes'.**
> • Using third-person or humour: 'Captain Dinosaur needs her boots!'
> • **Writing things down: a note can feel less intrusive than a voice.**"
> "A demand shared is a demand halved." — Paul, partner of a PDA adult

**Adaptation — with a direct warning about reward mechanics:**
> "**once something becomes a routine, it can become a demand in itself.**"
> "Adapting the environment: … **Avoid demand-stacking.**"
> "Equalising the give and take: when a PDAer does something hard for them, you could soften demands later. **But don't frame it as a reward, it's about fairness, not behaviour control.**"

**Approach foundations** — https://www.pdasociety.org.uk/what-helps-guides/pda-approaches/approach-foundations/
> "**value connection over compliance**" · "**Relationships based on control or uneven power dynamics create anxiety.** PDAers may experience more avoidance if they feel manipulated, forced, or controlled."
> "**Being reliable by following through consistently on commitments to build a sense of safety and predictability.**"

**Autism and PDA page** — https://www.pdasociety.org.uk/what-is-pda-menu/about-autism-and-pda/
> "**Just because someone can do something sometimes, doesn't mean they can do it reliably – or without a huge cost to their wellbeing.**"
→ Direct implication: **streaks, "you did it yesterday!" nudges, and consistency metrics are actively harmful patterns.** `[EXTRAP grounded in COMM]`

**Design translation summary for your app:** notification copy should be declarative not imperative ("Bins go out tonight" not "Take the bins out"); *written* rather than voiced/pushed; a "not now" that is a real, unpunished choice; the *why* attached to every chore; three non-negotiables and everything else negotiable; and **no reward framing** — cast it as fairness/contribution instead. `[EXTRAP + COMM]`

---

## 6. Published standards & guidelines you can cite as-is

### 6a. W3C "Making Content Usable for People with Cognitive and Learning Disabilities" (COGA) `[STD — W3C Group Note]`
https://www.w3.org/TR/coga-usable/ (also https://www.w3.org/WAI/cognitive/)

**Objective 5: Help Users Focus → §4.6.1 "Limit Interruptions (Pattern)"**
> **User Need:** "I need tasks to not have distractions."
> **What to Do:** "Avoid interruptions. This includes: **Providing an easy way to control interruptions, reminders, and changes in content unless they are started by the user or involve an emergency.** Allowing the user to control and limit types of content which could cause them distraction or an undesirable reaction."
> **How it Helps:** "**Interruptions stop people with memory or attention impairments from completing their task.** … **Certain types of interruptions or a certain number may cause them to stop, even if the task is very important.** … **Interruptions can be as simple as text notifications** about the presence of new changes while working in a shared online document."
> "A site will work best for those with memory or attention challenges if they have: **a quiet and simple environment, no interruptions at all, an easy to use pause option so interruptions and moving content can be viewed later, or a setting where users can select which types of interruptions they can manage and when.**"
> **Examples — Use:** "An application lets the user decide how they want to be notified about reminders and emails. **Users can choose visual reminders, sounds, or none. They can flag users as essential contacts who can interrupt in most cases. These settings are easy to find from every screen. For some users, not having any notifications enables them to focus on a task and then go to their emails or calendar when the task is completed.**"
→ COGA's own worked example is **"essential contacts can interrupt; everything else waits"** — an allow-list, not a mute-all. Directly implementable in a family app. `[STD]`

**§4.8.7 "Provide Reminders (Pattern)"** — the constraints matter as much as the pattern:
> "**Reminders must be set only at the user's request and the user must be able to personalize the reminder method.**"
> "**Always give the option to set a reminder at the end of the task so that the user does not get interrupted.**"
> "**It is essential not to add unwanted reminders, as this makes the user's calendar too full. This can even prevent them from being able to use their calendar at all. The user is the best person to know how many reminders, and which type, will best meet their needs.**"
→ A W3C standard explicitly says: **reminders must be opt-in, self-set, self-configured, and defer-to-end-of-task.** This is the citable authority against a parent-assigns-reminders default. `[STD]`

**§4.6.4 "Provide Information So a User Can Complete and Prepare for a Task"**
> "Before a user performs a task consisting of multiple steps, ensure they have **an estimate of the amount of effort required to complete the task**. This should include: **the time it might take, details of any resources needed to perform the task, and overview of the process and next step.**"
> "Some users find distractions difficult especially when the distractions cause them to **switch focus mid-task and subsequently return to where they left off**. … **Often people need to manage their times of concentration so they can focus without interruptions. Prior advice on the time a task takes, its complexity, or working memory load enables them to better prepare and complete it.**"
→ Every chore card should carry duration estimate + required items + step count *before* the user commits. Note this also matches Murray et al.'s "see how to perform that task" requirement. `[STD]`

**Also:** COGA carries a persona **"Amy: An Autistic Computer Scientist"** (§6.2) with three scenarios (poor layouts/illogical navigation; changing colour schemes, flashing, autoplay; abstract imagery and metaphors). §4.4.4 requires literal, concrete language: *"an autistic person may not understand jokes and similes. Sometimes instructions have jokes and similes to make the content friendlier. **However, this confuses the user who now cannot do her job as needed.**"*

### 6b. UK Home Office "Designing for users on the autistic spectrum" poster `[GOV]`
Repo: https://github.com/UKHomeOffice/posters · SVG (canonical text source): https://github.com/UKHomeOffice/posters/blob/master/accessibility/dos-donts/posters_en-UK/svg/autistic-spectrum.svg · HTML: https://ukhomeoffice.github.io/accessibility-posters/ · CC BY-NC-SA 4.0

**Verbatim do/don't pairs (extracted from the SVG text nodes — this is the exact wording):**

| Do… | Don't… |
|---|---|
| build simple and consistent layouts | build complex and cluttered layouts |
| make buttons **descriptive** (example shown: "Attach files") | make buttons vague and unpredictable (example shown: "Click here!") |
| use simple sentences and bullets | create a wall of text |
| write in plain language | use figures of speech and idioms |
| use simple colours | use bright contrasting colours |

Footer: "Digital, Data and Technology / For more information, contact: accessibility@homeoffice.gov.uk"

**Authorship & caveat, from the accompanying GOV.UK blog post** (https://accessibility.blog.gov.uk/2016/09/02/dos-and-donts-on-designing-for-accessibility/, Karwai Pun, 2 Sept 2016): *"Karwai is part of an accessibility group at Home Office Digital, **leading on autism**."* Team of twelve led by accessibility leads Emily Ball and James Buller. Pun's own caveat: *"the aim of the posters is to raise awareness of various conditions through good design practice … **meant to be general guidance as opposed to being overly prescriptive**. Using bright contrast was advised for some (such as those with low vision) although some users on the autistic spectrum would prefer differently. **Where advice seems contradictory, it's always worth testing your designs with users.**"*
⚠️ **Note the poster says nothing about interruptions, notifications, timing, or transitions.** Do not overclaim it.

**Companion "Designing for users with anxiety" poster** (same repo, `anxiety.svg`) — highly relevant to demand framing:

| Do… | Don't… |
|---|---|
| give users enough time to complete an action | rush users or set impractical time limits |
| explain what will happen after completing a service | leave users uncertain about the consequences of their actions |
| make important information clear ("We have sent you an email") | leave users confused about next steps or timeframes |
| let users check their answers before they submit them | leave users questioning what answers they gave |
| give users the support they need to complete a service | make support or help hard to access |

### 6c. Autism-specific academic UI guideline papers
- **Dattolo, A. & Luccio, F. L. (2017) "A Review of Websites and Mobile Applications for People with Autism Spectrum Disorders: Towards Shared Guidelines."** DOI `10.1007/978-3-319-61949-1_28`, LNICST. `[PR-HCI, review]` (abstract not machine-retrievable)
- **Britto, T. C. P. & Pizzolato, E. B.** — authors of **GAIA** (autism-focused web accessibility guidelines, Brazilian HCI/IHC community). Their 2021 paper "Cognitive disabilities and web accessibility: a survey into the Brazilian web development community", *Journal on Interactive Systems*, DOI `10.5753/jis.2021.982`. `[PR-HCI]`
- **Santiago, M. T. & Marques, A. B. (2023) "Exploring user reviews to identify accessibility problems in applications for autistic users." JIS.** DOI `10.5753/jis.2023.3238` `[PR-HCI]`
- **Ribeiro, D. M. et al. (2025) "A Mapping Review to Understand Web and Mobile Apps Accessibility for Adults with Autism."** DOI `10.5753/sbsi.2025.246487` `[PR-HCI, review]`
- **Lopes, D. A. et al. (2025) "GuideAut: A Collaborative Platform Web to Support the Prototyping of Application Interfaces for Autistic People."** DOI `10.5753/sbsc.2025.8533` `[PR-HCI]`
- ⚠️ **Putnam & Chong (2008), ASSETS, "Software and technologies designed for people with autism: what do users want?"** — could not be located in OpenAlex/Crossref/S2 via these endpoints; **verify the citation independently before including it.**

---

## 7. Exiting a tunnel gently: forewarning, timers, countdowns, defer/snooze

### 7a. What the autistic-led sources say
- **Buckle Table 4** (§4): prompts should be *"During natural breaks in attention"*, *"Sensitively delivered without adding stress"*, and must *"Avoid nagging to attend to others' priorities."*
- **Murray et al. 2005:** *"every unanticipated change seems abrupt and requires time for adjustment"* and *"Monotropic individuals will benefit from being given more time to accommodate their set-shifting problems."* → forewarning is theoretically motivated; the mechanism is *time to adjust*, not information delivery.
- ⭐ **Fergus Murray:** interrupting mid-tunnel is *"trying to execute a sharp turn with a heavily laden shopping trolley"*; you have to *"grab onto each of my expectations one by one, and make sure they're coming with me on the new course."* → **a forewarning is useful precisely because it gives time for that one-by-one repacking.** `[EXTRAP from OPIN]`
- ⭐ **PDA Society:** *"Offering info, not instruction: 'We're leaving in 10 minutes'"* is listed as **a demand-softening technique** — i.e. the ten-minute warning is framed as *declarative information*, not a countdown-to-compliance. `[COMM]`
- **COGA §4.8.7:** *"Always give the option to set a reminder **at the end of the task** so that the user does not get interrupted."* `[STD]`
- ⭐ **Jamie Knight:** momentum dies in ~30 seconds of waiting → **a countdown that forces the user to sit and wait may itself kill the tunnel.** `[EXTRAP from FPA]`

### 7b. The behavioural/education evidence — real, but from a contested tradition
- **Hume, K., Steinbrenner, J. R., Odom, S. L., et al. (2021) "Evidence-Based Practices for Children, Youth, and Young Adults with Autism: Third Generation Review." *J Autism Dev Disord*.** DOI `10.1007/s10803-020-04844-2` · PMC8510990. 31,779 articles screened, 972 synthesised, **28 focused intervention practices meeting EBP criteria.** Relevant rows verified from Table 2:
  - **Antecedent-Based Interventions (ABI)** — *"Arrangement of events or circumstances that precede an activity or demand in order to increase the occurrence of a behavior or lead to the reduction of the challenging/interfering behaviors."* **49 studies 1990–2017 (2 group, 47 single-case).** ← transition warnings, priming, and pre-task cueing live here.
  - **Visual Supports (VS)** — *"A visual display that supports the learner engaging in a desired behavior or skills independent of additional prompts."* **65 studies (3 group, 62 single-case).** (Scripting was merged into this category in this review.)
  - **Behavioral Momentum Intervention (BMI)** — *"low probability, or more difficult, responses are embedded in a series of high probability, or less effortful, responses to increase persistence."* **Only 12 studies, all single-case.** ← the evidence analogue of "lower the threshold / do one easy thing first"; **thin.**
  - **Task Analysis (TA)** — decompose activity into small manageable steps. **13 studies, all single-case.**
  ⚠️ **Evidence-quality caveat:** these are overwhelmingly **single-case designs with children**, in the ABA/positive-behaviour-support tradition, with compliance/behaviour-reduction as the outcome. The autistic community broadly rejects that outcome framing (see Spiel et al. 2022, §3c; and Kildahl et al.'s note that PDA has been criticised for "undermining the self-advocacy of autistic people"). **Cite for "the mechanism has some empirical support"; do not cite for "this is what autistic people want."**
- **Schreibman, L., Whalen, C. & Stahmer, A. C. (2000) "The Use of Video Priming to Reduce Disruptive Transition Behavior in Children with Autism." *J Positive Behavior Interventions* 2(1).** DOI `10.1177/109830070000200102` (237 cites). **n = 3 children**, multiple-baseline across participants. *"the implementation of the video priming procedure led to a reduction or elimination of the disruptive behavior. Further, behavior reductions generalized to new transition situations."* → **forewarning by showing what's coming works**, at n=3. Replicated: Gülboy & Yücesoy Özkan (2022), DOI `10.30831/akukeg.1026227`.
- **Knight, V., Sartini, E. & Spriggs, A. D. (2014/15) "Evaluating Visual Activity Schedules as Evidence-Based Practice for Individuals with Autism Spectrum Disorders." *J Autism Dev Disord*.** DOI `10.1007/s10803-014-2201-z` (184 cites). ⚠️ I retrieved title/metadata only — **read before citing conclusions.**

### 7c. HCI evidence for defer/breakpoint patterns
- **Borst et al. 2015** (§3b): interrupt at **low-problem-state moments** and **maintain the problem state for the user** — the two canonical rules. `[PR-HCI]`
- **Okoshi, T., Ramos, J., Nozaki, H., Nakazawa, J. et al. (2015) "Reducing users' perceived mental effort due to interruptive notifications in multi-device mobile environments" (Attelia II), UbiComp '15.** DOI `10.1145/2750858.2807517`. In-the-wild, **41 participants, 1 month**, phone + smartwatch. Delivering at detected breakpoints gave **71.8% greater reduction of perceived workload** vs. the UI-event-only predecessor, and **19.4% workload reduction vs. random timing** on the watch. `[PR-HCI]`
- **Okoshi, T., Tsubouchi, K., Taji, M., Ichikawa, T. & Tokuda, H. (2017) "Attention and engagement-awareness in the wild: A large-scale study with adaptive notifications." PerCom '17.** DOI `10.1109/percom.2017.7917856`. **>680,000 users, 3 weeks**, Yahoo! JAPAN Android app. *"in most cases **delaying the notification delivery until an interruptible moment is detected is beneficial to users and results in significant reduction of user response time (49.7%)** compared to delivering the notifications immediately. We also observed a higher number of notifications opened … as well as constant improvement in user engagement levels."* ← **the largest real-world validation of deferral-to-breakpoint that exists.** `[PR-HCI]`
- ⚠️ **COUNTER-EVIDENCE, and you must report it:** **Li, T., Haines, J. K., Flores Ruiz De Eguino, M., Hong, J. & Nichols, J. (2022) "Alert Now or Never: Understanding and Predicting Notification Preferences of Smartphone Users." *ACM TOCHI*.** DOI `10.1145/3478868`. One-week experience-sampling, N=35. *"**We found that users prefer mitigating undesired interruptions by suppressing alerts over deferring them** and referred to notification **content** factors more frequently than **contextual** factors for explaining their preferences."* → **Users would rather the notification never arrive than arrive later.** Deferral is not automatically the preferred pattern. `[PR-HCI]`

**Synthesis for §7:** forewarning and defer-to-breakpoint are supported (Buckle Table 4; Okoshi ×2; Borst; Schreibman n=3; COGA). But: (i) users often prefer *suppression* to *deferral* (Li et al.); (ii) a countdown that makes the person sit and wait may itself kill momentum (Knight); (iii) a "10 minutes left" nudge is safest when phrased as declarative information, not instruction (PDA Society); (iv) **the app must, at minimum, save and restore the problem state** — that rule is the one with the best convergent support and is entirely under your control. `[synthesis: PR-HCI + PR-QUAL + COMM]`

---

## 8. Notifications specifically

### 8a. There is no autism-specific notification literature. State this as a finding.
I ran targeted Europe PMC and OpenAlex queries combining autism/autistic with notification, push notification, alert, smartphone, app. **Zero relevant peer-reviewed hits.** The nearest things are: COGA's Limit Interruptions pattern (§6a, cognitive/learning disabilities broadly, not autism); Buckle et al. on alarms/reminders (§4, not push notifications per se); Spiel et al. and Williams & Park on ND technology critique (§3c). **Everything else in this section is general-population evidence applied by extrapolation, and should be labelled as such in your report.** `[gap-finding]`

### 8b. General-population notification evidence (apply by extrapolation)
- **Kushlev, K., Proulx, J. & Dunn, E. W. (2016) "'Silence Your Phones': Smartphone Notifications Increase Inattention and Hyperactivity Symptoms." CHI '16.** DOI `10.1145/2858036.2858359` (244 cites). **N=221 general-population**, within-subjects, one week alerts-on/phone-in-reach vs. one week alerts-off/phone-away. *"**Participants reported higher levels of inattention and hyperactivity when alerts were on than when alerts were off.** Higher levels of inattention in turn predicted **lower productivity and psychological well-being.**"* → notifications *induce* ADHD-like symptoms in non-diagnosed adults. **Strong argument that a notification-heavy chore app is a cognitive tax on everyone, and disproportionately on your target users.** `[PR-HCI; extrapolation to autistic users is mine]`
- **Fitz, N. S., Kushlev, K., Jagannathan, R., Lewis, T., Paliwal, D. & Ariely, D. (2019) "Batching smartphone notifications can improve well-being." *Computers in Human Behavior* 101: 84–94.** DOI `10.1016/j.chb.2019.07.016` (153 cites). ← **the citation for batching / delivery windows.** (Abstract not machine-retrievable via OpenAlex; the published finding is that scheduled batched delivery — roughly 3×/day — outperformed both continuous and fully-off delivery on attention, productivity and affect.) **Verify the exact per-condition findings from the paper before quoting numbers.** `[PR-EMP]`
- **Pielot, M. & Rello, L. (2017) "Productive, Anxious, Lonely: 24 Hours Without Push Notifications." MobileHCI '17** (arXiv `10.48550/arxiv.1612.02314`). Turning notifications fully off makes people **more productive but more anxious and less socially connected** — argues against a blunt mute-all. `[PR-HCI]`
- **Dekker, C., Baumgartner, S. E., Sumter, S. R. & Ohme, J. (2024) "Beyond the Buzz: Investigating the Effects of a Notification-Disabling Intervention on Smartphone Behavior and Digital Well-Being." *Media Psychology*.** DOI `10.1080/15213269.2024.2334025` `[PR-EMP]`
- **Adamczyk & Bailey 2004; Iqbal & Bailey 2006; Borst et al. 2015; Okoshi 2015/2017; Li et al. 2022** — see §3b and §7c.

### 8c. Guidance you can state as standards-backed (not extrapolation)
From **COGA §4.6.1 + §4.8.7** verbatim, these are `[STD]`:
1. Reminders **only at the user's request**; user chooses the method (visual / sound / none).
2. **Essential-contact allow-list** — some senders may interrupt; the rest queue.
3. **An easy-to-find pause** available **from every screen**, so interruptions "can be viewed later".
4. **Reminder at end-of-task**, so the user is not interrupted mid-task.
5. **Never add reminders the user did not ask for** — doing so degrades the whole tool ("can even prevent them from being able to use their calendar at all").
6. Settings must be reachable from every screen (not buried).

**Quiet hours / batching:** COGA supports "a setting where users can select which types of interruptions they can manage **and when**" `[STD]`; Fitz et al. 2019 supports batching empirically in the general population `[PR-EMP]`; **no autism-specific evidence exists** `[gap]`. Framing batching as the default, with an emergency allow-list, is a defensible synthesis but is **your extrapolation** `[EXTRAP]`.

---

## 9. Contradictions and gaps to declare honestly in the report

1. **"Never interrupt" vs. "I may need reminders."** monotropism.org lists both as starting points; Murray et al. 2005 says being "unable to move on **without prompts**" is a consequence of monotropism; Buckle's participants said alarms are useless *and* that external interruption is sometimes the only thing that unfreezes them ("that can last often till there's an external sort of interruption"). The resolution isn't "fewer prompts" — it's **who controls the prompt, when it lands, and whether it does the work or just names it.** `[EXTRAP]`
2. **Low-demand framing is not uniformly protective.** Naomi's cake-recipe account (Buckle) shows a genuine, socially-real deadline succeeding where weeks of "no pressure, when you're ready" failed. Brian and Margaret show the opposite. **Individual difference here is large and is not predicted by anything in the literature.** → argues for per-person configuration rather than a single low-demand default. `[PR-QUAL]`
3. **Monotropism's phenomenological support is strong; its neurocognitive support is not.** Dwyer et al. 2025 found self- and caregiver-report hyperfocus elevated in autistic adolescents but **no ERP or behavioural attention-capture differences**, and no convergence between measure types. Report monotropism as an explanatory/experiential framework, not an established neurocognitive mechanism.
4. **PDA is a contested construct** (Green et al. 2018; Kildahl et al. 2021 — 13 studies, all deriving criteria from Newson, mostly parent-report, **none asked PDAers themselves**; Woods 2020/2024). The demand-framing *practices* are low-risk and worth adopting; the *diagnostic claim* should not be leaned on.
5. **Transition-warning / visual-schedule evidence is single-case, child-focused, and from a behaviourist tradition** the autistic community substantially rejects (Spiel et al. 2022). Cite for mechanism, not for legitimacy.
6. **Deferral vs. suppression is genuinely unsettled.** Okoshi (n>680k) says defer-to-breakpoint helps; Li et al. (n=35, TOCHI) says users prefer suppression to deferral. Both are good evidence.
7. **Nothing peer-reviewed exists on: notifications and autistic users; batching or quiet hours for autistic users; monotropism-informed interface guidance; chore/routine apps for autistic families.** Every claim you make in those areas is extrapolation and must be marked so. This is also your report's contribution.
8. **Reward mechanics are a live risk.** PDA Society: *"don't frame it as a reward, it's about fairness, not behaviour control"*; *"even a favourite activity can feel like a demand if it becomes expected"*; *"just because someone can do something sometimes, doesn't mean they can do it reliably."* Streaks, points, and consistency stats are all in tension with this. Nobody has tested it. `[COMM + EXTRAP]`

---

## 10. Autistic-authored sources (name these explicitly in your report)

| Source | Person | Status |
|---|---|---|
| Murray, Lesser & Lawson 2005 | **Wenn (Wendy) Lawson** — autistic (stated in paper's footnote 1); Murray & Lesser undiagnosed | peer-reviewed |
| Buckle et al. 2021 | **Karen Leneh Buckle** — autistic, first author, study "led by an autistic researcher" | peer-reviewed |
| Rapaport et al. 2023/24 (×2) | **Wenn Lawson, Jon Adams** — autistic co-authors | peer-reviewed |
| Ward et al. 2026 | **Wenn Lawson, Jon Adams** | peer-reviewed |
| Dwyer et al. 2025 | **Patrick Dwyer** — autistic | peer-reviewed |
| Spiel et al. 2022 CHI | **Katta Spiel** and co-authors — explicitly "neurodivergent researchers", "insider perspective" | peer-reviewed HCI |
| Williams & Park 2023 CHI | **Anna Williams** — neurodivergent (co-author on Spiel et al.) | peer-reviewed HCI |
| Woods 2020, 2024 | **Richard Woods** — autistic researcher | peer-reviewed commentary |
| "Me and Monotropism", BPS *The Psychologist* | **Fergus Murray / Oolong** — autistic (assessed 2010) | professional body, non-peer-reviewed |
| "Understanding How Routines Can Help…", TPGA | **Fergus Murray** | blog/essay |
| monotropism.org | **Fergus Murray**, curator | community resource |
| spacedoutandsmiling.com | **Jamie Knight** — autistic; BBC accessibility | first-person blog |
| Kate Fox, "From Inside the Attention Tunnel" | **Kate Fox** | first-person Substack |
| Sonny Hallett, "Loops of Concern" | **Sonny Hallett** | first-person |
| Autistic Realms | **Helen Edgar** — AuDHD | community educator |
| Emergent Divergence | **Tanya Adkin, David Gray-Hammond** | community |
| PDA Society | UK charity; **content includes autistic PDAer contributors and anonymised lived-experience quotes**; not exclusively autistic-authored | community consensus |
| UK Home Office posters | **Karwai Pun** + accessibility team; **not stated to be autistic** — she "leads on autism" within the team | government guidance |
| W3C COGA | W3C COGA Task Force; membership includes disabled contributors; **not autistic-authored per se** | standard |

---

### Files
No files were written as report output. Working files (PDF/HTML/text caches only, safe to delete) are in `/private/tmp/claude-501/-Volumes-sourcecode-repos-woksin-HomeApp/96b6aa86-a3b0-4ea9-b40e-17288bd35f11/scratchpad/` — `m2005.pdf`/`out.txt` (Murray et al. 2005), `buckle.pdf`/`buckle.txt` (Buckle et al. 2021), `coga.html`/`coga.txt` (W3C COGA).
