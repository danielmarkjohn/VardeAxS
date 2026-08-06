# Agent report `ac6de537ad2d3b6be`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** You are doing a literature review for a design report on making a family chore/routine app supportive for high-functioning autistic children and adults. Use WebSearch and WebFetch heavily. Do NOT writ…

---

The final agent returned and it **materially corrects** the notifications section of the brief I delivered above, and flags several claims I over-stated. Corrections take precedence over the draft.

---

# ⚠️ CORRECTIONS TO §6 AND §7

## Claims in the draft above that I could NOT verify — do not ship these without checking

| Claim as I wrote it | Status |
|---|---|
| Jenkinson 2020 pooled **r = 0.62, 95% CI [.52,.71], I²=69%, fail-safe N=679** | ⚠️ **NOT VERIFIED.** The PubMed record yields only the plain-language abstract: **12 studies, 10 with usable statistics, 9 of 10 significant.** No pooled effect size was retrievable. **Do not quote r=0.62 from this brief.** |
| **Ong et al. 2025 CUES-Junior RCT** (N=64, OR=34.48, 33% vs 0% improved) | ⚠️ **NOT VERIFIED and probably wrong.** Independent search found **only the feasibility trial** (Rodgers et al. 2023, JADD 53(9):3460–3474, PMID 35790596, N=50 randomised, 72% attended 4–8 sessions) whose own conclusion is *"CUES© should be evaluated in a clinical and cost effectiveness randomised controlled trial."* **Treat as: no published effectiveness RCT of CUES© exists.** |
| **Fitz et al. 2019 — "3× per day at 9am/3pm/9pm beat hourly and continuous"** | ⚠️ **NOT VERIFIED.** Citation is real (Computers in Human Behavior 101:84–94, DOI 10.1016/j.chb.2019.07.016, 153 citations). **Abstract was unretrievable** — OpenAlex has a null abstract index, Semantic Scholar returned HTTP 429 three times, publisher 403s. **Downgrade "batch to 3×/day" from a headline recommendation to a hypothesis to confirm.** |
| **Iqbal & Bailey 2010 — "−20% frustration, −25% reaction time for ~90 s deferral"** | ⚠️ **NOT VERIFIED.** Adamczyk & Bailey 2004 is confirmed real (it is reference [1] in Mark et al. 2008). The specific percentages and the 90-second figure could not be retrieved. |
| **Kushlev 2016 d = .44/.45 inattention/hyperactivity** | ⚠️ **NOT VERIFIED** (429). Citation real (CHI 2016, DOI 10.1145/2858036.2858359). |
| **SAM app study (Hoeberichts 2025, N=10, "4 prompts/day, users wanted 3")** | ⚠️ **NOT INDEPENDENTLY CONFIRMED.** Flag before use. |
| Boulter 2014 **N=224** | ⚠️ **Sample size is not in the abstract and could not be verified.** The mediation wording *is* verified. |

## Verified findings that REVERSE recommendations in the draft

**1. ⭐ Interrupted work is FASTER, not slower — and interruption *relevance* does not help.**

[Mark G, Gudith D & Klocke U (2008), CHI '08, DOI 10.1145/1357054.1357072](https://ics.uci.edu/~gmark/chi08-mark.pdf) — **N=48**, 3×2 counterbalanced, interruptions set to **2 minutes**.

Time to complete: baseline **22.77 min (SD 7.60)** vs same-context **20.31 (5.94)** vs different-context **20.60 (4.93)**; F(2,77.98)=3.36, p<.05. No difference in errors (p<.19) or politeness (p<.91). Emails were **shorter** when interrupted (F(2,92)=3.34, p<.04) — the speed is bought by writing less.

The cost is in state, not time (20-pt NASA-TLX): **Stress 6.92 → 9.46 → 9.13, F(2,92)=12.15, p<.001** · Frustration 4.73→6.63→6.48, p<.007 · Time pressure 11.02→12.69→12.17, p<.01 · Effort 9.50→11.04→11.52, p<.001 · Mental workload 10.02→10.83→11.50, p<.03.

> ⭐⭐ **Authors' verbatim conclusion: "Our results showed that *any* interruption introduces a change in work pattern and is not related to context per se."** **This kills the common design claim that "only interrupt with relevant things" mitigates cost. It does not.** And: **"After only 20 minutes of interrupted performance people reported significantly higher stress, frustration, workload, effort, and pressure."**

Personalisation payoff is real but small: stepwise regression F(2,47)=3.41, p<.04, **R²=.14**; openness β=−.363, p=.03; **need for personal structure β=−.346, p=.04**. Authors: *"suggest the need for customization to fit people's preferred interruption tolerance."*

> **Reframe the whole argument: the case against interrupting children is a WELL-BEING case, not a productivity case. Framing it as "interruptions make tasks take longer" is contradicted by the paper usually cited for it.**

**2. ⭐ The "23 minutes 15 seconds" figure is a fabrication-by-repetition — and even the real number doesn't mean what people think.**

[Mark G, Gonzalez VM & Harris J (2005), CHI '05, 321–330](https://ics.uci.edu/~gmark/CHI2005.pdf) — ethnographic shadowing, **N=24**, 13 months, **>700 formal observation hours**, ~25h42m per informant, timed to the second.

- Average time in a working sphere before switching/interruption: **11 min 4 sec (SD 18m9s)**. **11.7 (SD 2.4)** working spheres per person. **57.1%** of segments interrupted.
- Verbatim: **"When people did resume work on the same day, it took an average length of time of 25 min. 26 sec (sd = 54 min. 48 sec.)"** and **"before resuming work, our informants worked in an average of 2.26 (sd = 2.79) working spheres."**
- External interruptions **22 min 37 sec** vs internal **29 min 1 sec**, t(987)=1.92, p<.055. 77.2% resumed same-day.

> **"23 min 15 sec" appears nowhere in the paper. Any source citing Mark et al. for it did not read it.** And the real figure is **elapsed wall-clock time containing 2.26 other deliberate tasks** — it is not recovery overhead. **SD (54m48s) is more than double the mean and no median is reported: do not use it as a design constant.** The defensible numbers are the **~11-minute natural work chunk** and the **57% interruption rate**.

**3. ⭐⭐ Users prefer notifications SUPPRESSED, not DEFERRED — and content beats context.**

[Li T, Haines JK, Flores Ruiz De Eguino M, Hong J & Nichols J (2022), *ACM TOCHI*, DOI 10.1145/3478868](https://dl.acm.org/doi/10.1145/3478868) — **one-week experience sampling, N=35.**
- **"Users preferred suppressing alerts over deferring them."**
- **Content factors explained preferences better than contextual factors** — *what* the notification says beats *when/where* the user is. **This argues against investing in context-sensing and breakpoint deferral.**
- Personalised models trained on user actions: **+39%** over generic models.

[Yuan F, Gao X & Lindqvist J (2017), CHI '17](https://dl.acm.org/doi/10.1145/3025453.3025946) — graded interruptibility prediction, **ceiling 66.1% accuracy.** A third of predictions are wrong; do not build a silent gate on it.

[Fischer JE (2011), PhD thesis, Nottingham](https://eprints.nottingham.ac.uk/12184/) — receptivity significantly better at **endings of interaction episodes**; ⭐ **habituation occurs with redundant notifications** — repeated low-value alerts degrade responsiveness over time.

> **Revised recommendation, replacing the "defer ~90 s to a breakpoint" line in the table: don't send it at all rather than queue it; make the content self-explanatory in the first line; deliver at the end of an activity, not mid-activity; and treat every low-value notification as spending down a habituation budget.**

**4. ⭐ The transition-warning evidence is worse than I stated — there is a meta-analysis and it is null-to-negative.**

[**Kim JY, Ravichandran V, Moeyaert M, Ditzler H, Ryan M & Fienup DM (2026). *Behav Modif* 50(3):212–247. PMID 41781862**](https://pubmed.ncbi.nlm.nih.gov/41781862/) — **19 experiments, 16 articles**, multilevel meta-analysis of single-case data. Interventions coded **signaling stimulus** (advance notice, visual schedules) vs **other** (differential reinforcement, extinction).

> **Verbatim: "Results indicated that, although overall effects were not statistically significant, consequence-based interventions without signaling stimuli were associated with greater reductions in challenging behavior."** Two hypothesised controlling variables named: **unpredictability** and **negative incentive shifts**.

Basic-research analogue confirming the backfire: [Toegel F & Perone M (2022), *JEAB* 117(1):3–19, PMID 34859444](https://pubmed.ncbi.nlm.nih.gov/34859444/) — **"Advance notice did not reduce pausing in the rich-lean transition; instead, it tended to increase it."**

⚠️ **The meta-analysis codes "advance notice" categorically and reports NO intervals.** Combined with the Cote et al. 2005 abstract I verified directly (*"Both antecedent interventions were ineffective when implemented alone"* — 2-min warning; JABA 38(2):235–238, PMID 16033169): **the "5-minute warning" has no traceable empirical origin anywhere. Even the 1–2 minute figures I gave are just what studies happened to use, in studies that found warnings ineffective.**

> **Revised: state that transition warnings are a courtesy and an uncertainty-reduction device, and that the behaviour-analytic evidence does not support them as a behaviour-change mechanism at any interval.**

**5. Insistence on sameness ↔ anxiety is weaker than commonly claimed.** [Gotham et al. 2013, PMID 23258569](https://pubmed.ncbi.nlm.nih.gov/23258569/), **N=1429**: **"Anxiety and IS continuous variables were minimally, although significantly, associated with each other."** Anxiety predicted irritability/attention problems/aggression; **IS did not.**

**6. Badges — reconciling.** The independent search found **no** peer-reviewed research on badge counts. My own retrieval found exactly one: [Bartoli & Benedetto 2022, *PLoS ONE* 17(6):e0270888, N=1,009](https://pmc.ncbi.nlm.nih.gov/articles/PMC9246170/) — badges captured 10×–60× more first clicks, all p<.001. **Correct statement: there is one published study, it measured attention capture in a 90-second lab task, and there is NO research whatsoever linking badges to anxiety.** Anyone claiming otherwise is citing opinion.

## Additions worth keeping

- **ASA-A (adults):** [Rodgers et al. 2020, *Autism Adulthood* 2(1):24–33, PMID 36600985](https://pubmed.ncbi.nlm.nih.gov/36600985/) — **N=551**; bifactor: General Anxiety + Social Anxiety, **Uncertainty**, Anxious Arousal. **Clinical cutoff = 28.** Free.
- [Moore et al. 2025, JADD 55(3):981–996, PMID 38740697](https://pubmed.ncbi.nlm.nih.gov/38740697/) — 342 autistic + 316 non-autistic: the ASA-A is **structurally different across diagnostic groups — cannot be used for cross-group comparison**; ⭐ **"Uncertainty was the highest scoring factor for autistic participants."**
- ⭐ [Hodgson et al. 2017, PMID 26868412](https://pubmed.ncbi.nlm.nih.gov/26868412/) — parents distinguished IU from "dislike of change" and from fear, and **IU was evident in FAMILIAR as well as novel situations.** **Design consequence: predictability work is not only about new events — a known routine can still generate uncertainty.**
- ⭐ [Top DN, Luke SG, Stephenson KG & South M 2019, *Front Psychiatry* 9:783, PMID 30761031](https://pubmed.ncbi.nlm.nih.gov/30761031/) — **N=95**, pupillometry: autistic group had **significantly larger pupil size at baseline, before any stimulus**, sustained throughout. **Chronic hyperarousal — the app is adding load to an already-elevated baseline.**
- [Moore et al. 2022, JADD 52(10):4384–4396, PMID 34643864](https://pubmed.ncbi.nlm.nih.gov/34643864/) — **N=426 autistic adults**: serial mediation sensory → **alexithymia → IU → anxiety**; for insistence on sameness, **IU alone**.
- [Normansell-Mossa et al. 2021, *Front Psychol* 12:731753](https://pubmed.ncbi.nlm.nih.gov/34867612/) — 55 autistic + 199 non-autistic adults; the **neurodevelopmental path model (traits → sensory → IU → anxiety) fit better** than an evolutionary-stress model.
- **Dissenting data point, include it:** [Glod, Riby & Rodgers 2019, PMID 30919599](https://pubmed.ncbi.nlm.nih.gov/30919599/) — sensory→RRB mediated by IU **in Williams syndrome but NOT in autism**. And [Smith et al. 2025, PMID 40878447](https://pubmed.ncbi.nlm.nih.gov/40878447/) — IU mediated autism→anxiety in Cornelia de Lange but **not fragile X**. **The IU pathway is not universal.**
- ⭐ Kokina & Kern 2010 moderator worth acting on: Social Stories were more effective when the **child served as their own intervention agent**. Converges with INSTRC's "have students set their own timers" and with self-management being the only NCAEP practice with self-determination evidence.

---

# 9. THE THINGS TO SAY PLAINLY IN THE REPORT (completed)

1. **Visual schedules are evidence-based; visual timers are not.** Schedules: 65 NCAEP articles, ages 3–22. Timers: absent from AFIRM, BeyondAutism, Autism Toolbox and Queensland's Autism Hub; total peer-reviewed footprint **3 papers, ~9 participants**, one a null. The Time Timer's "RESEARCH PROVEN" badge traces to an **n=4 confounded study**.
2. **The WCAG-vs-autism contrast conflict is largely false.** WCAG sets a floor, not a ceiling; Understanding 1.4.6 explicitly encourages user-adjustable colour; the Home Office's "bright contrasting colours" line is about **chroma**, not luminance ratio; "off-black on off-white" has no authoritative source. **Ship a theme switcher with a calm default — not a lower default.**
3. **The Irlen/coloured-overlay base is discredited** — Griffiths 2016 (51 items), Miyasaka 2019, Ritchie 2011 (n=61; the *prescribed* colour was no better than a *wrong* one; the diagnostician found Irlen in ~75% of poor readers), AAP/AAO/AAPOS 2009. Pattern glare is a separate, better-evidenced phenomenon; don't conflate them.
4. **"Autism = muted pastels" is a stereotype the best-powered sources contradict.** NAS/Hassell (n=398): **"there is no standard autistic colour preference."** AASPIRE's own autistic team could not agree on a palette.
5. **Two meta-analyses deflate popular design claims** — Van der Hallen 2015 (**no enhanced local processing, no global deficit; only slower global processing**) and Casassus 2019 + Poole 2022 (**time perception is largely intact**). Design for **slower global parsing** and for the **felt** experience of time, not for a measured perceptual deficit.
6. **Auditory sensitivity is the strongest-evidenced constraint on the product** — Williams et al. 2021 meta-analysis, **n=13,093: 41.4% current, 60.6% lifetime hyperacusis.** Silence by default is the single best-supported decision you can make.
7. **Intolerance of uncertainty is the strongest coherent mechanism, and the weakest intervention base.** Broad, internally consistent, almost entirely cross-sectional questionnaire mediation; **one randomised trial and it was a feasibility study with no efficacy result.** And Jenkinson: the IU–anxiety link is **about the same strength as in non-autistic people** — IU is not an autism-specific lever, autistic people sit further along a shared distribution. Build on it as a **design principle**, not as a clinical claim.
8. ⭐ **Uncertainty is not a metaphor here — it is a measured construct.** When researchers built anxiety scales specifically for autistic children (ASC-ASD, n=170) and adults (ASA-A, n=551), **"Uncertainty" emerged as its own factor in both**, and it was the **highest-scoring factor for autistic adults**. Generic anxiety scales do not contain it. **This is the product's north star: every ambiguous state in the UI is spending down a budget that is already overdrawn.**
9. **The transition-warning practice is not supported by its own field's meta-analysis** — signaling stimuli underperformed consequence-based procedures, overall effects non-significant, and the "5-minute warning" has no traceable origin.
10. **The case against notifications is about stress, not productivity** — and interruption *relevance* does not reduce the cost (Mark 2008). The "23 minutes" figure is fabricated. Users want notifications **suppressed, not deferred** (Li 2022).
11. **This literature has never measured whether its methods hurt.** Bottema-Beutel 2021: **7% of 150 intervention reports mentioned adverse events; none monitored them systematically.** NSP2 found zero adverse effects across >1,000 studies and **deleted the category**. Across 972 NCAEP studies: **268 challenging-behaviour outcomes, 17 mental-health, 2 self-determination.**
12. ⭐ **Therefore: borrow the structural findings, explicitly reject the outcome model.** The mechanism (external visual structure reduces demands on prospective memory and transition planning) is well-replicated. The field's outcomes — compliance, on-task percentage, reduced stereotypy — are not what your users want. **Measure self-reported ease, autonomy and reduced anxiety. Never measure adherence.** Roestorf 2025: prospective-memory performance **did not predict quality of life**. Performance and wellbeing are dissociable, and this literature has only ever measured the former.

---

## Retrieval gaps to close before publication

Cote/Thompson/McKerchar 2005 full text (abstract verified, N not confirmed) · Wilder et al. transition warnings · Jenkinson 2020 pooled effect size · Boulter 2014 sample size · Fitz 2019 abstract and batching frequencies · Kushlev 2016 abstract · Iqbal & Bailey breakpoint numbers · Bailey & Konstan 2006 primary source · Test 2011 and Karkhaneh 2010 · the GAIA 28-item list (Portuguese only) · AutismGuide full text · ASSSIST-2 Social Stories trial effect sizes · the NCAEP PDF URL (currently 404s) · Ben-Sasson meta-analysis effect sizes.

**Session constraint worth recording:** WebSearch budget was exhausted at the outset, so all retrieval ran through NCBI E-utilities, Europe PMC, ERIC, OpenAlex and direct fetches with local `pdftotext`. Semantic Scholar rate-limited (HTTP 429) repeatedly, which is specifically what cost the notification-literature detail. Two research agents hung and were relaunched time-boxed.
