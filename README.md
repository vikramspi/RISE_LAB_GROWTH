# Sponsor Growth Center: RISA Growth APM Assignment (Challenge B: Sponsorship Growth)

**Author:** Vikram Rajendraprasad Kanaujiya
**Deliverables:** `Vikram_Rajendraprasad_Kanaujiya_22MF3IM21_RISA_Growth_APM.pdf` (3 slides), the working product in `app/`, and this README.
**Live app:** https://riselabgrowth-app.vercel.app/ (public, no login; works on desktop, tablet and mobile)

> **Important: to use the AI chatbot, enter your own Gemini API key.** The dashboard and management tools work without a key. The AI Growth Analyst needs one. Get a free key at https://aistudio.google.com/apikey, then paste it into **AI settings** (top right; the ⚙ gear icon on a phone). The default model is `gemini-3.1-flash-lite`, which works with the free tier. The key is stored only in your browser.

---

## 1. Choices at a glance

| Decision | Choice | Why |
|---|---|---|
| Challenge | **B: Sponsorship growth** | The sponsor data has a sharp, decision-ready signal. In 2025 the relationship channels won 24 of 25 proposals, and the cold channels won 0 of 21. A growth plan built on that signal is both ambitious and defensible. |
| City | **Mumbai** | It is India's advertising capital: the marketing HQs of most FMCG, media and BFSI brands, plus the big media agencies, are there. Fest sponsorship there is proven (Mood Indigo, IIT Bombay: 1.5 L+ attendance in 2022 and more than ₹1 Cr in corporate sponsorship). A dense fest calendar also makes a multi-fest consortium possible. |
| Target | **₹45.9 L cash (base) · ₹1.14 Cr (stretch)** | That is 2.1× and 5.1× the 2025 confirmed value of ₹22.4 L. |
| Budget | **₹3 L sales budget** | Assumed. It is 6.5% of base cash and 2.6% of stretch cash. |

---

## 2. Data handling (source facts)

Source: the RISA *Sponsor Dataset* (CampusFest 2025, synthetic). `model.py` and `app/engine.js` apply the dataset's own rules:

- **Deduplicate by stable ID.** Import retries repeat rows: 3 interaction IDs and 2 opportunity-history IDs are duplicated.
- **Use the latest full-state version per entity** on or before the selected date (end of day, IST). Nothing from later dates leaks into an earlier snapshot.
- **Count brands, not attempts.** Repeated outreach is not a new brand.
- **Keep these as separate populations:** a positive reply, a qualified brand, an opportunity and a confirmed partnership are different things.
- **Confirmed value ≠ cash received.** Cash comes only from the Collections ledger.
- **Activations show association, not causal uplift.**

### 2025 facts (computed in `model.py`)

| Metric | Value |
|---|---|
| Confirmed partnerships / value | **24 / ₹22.4 L** (goal: 28 partnerships, revised plan) |
| Average deal | ₹93,333 (range ₹35k–₹2 L) |
| Median days, first touch → confirmed | 16 (opportunity created → confirmed: 10) |
| Latest brand qualification | 60 qualified (goal 55), 63 dormant, 28 engaged, 21 unqualified |

**By channel:**

| Channel | Brands | Opportunities | Proposals | Won | Value | Open / stuck |
|---|---|---|---|---|---|---|
| Warm Partner Introductions | 8 | 9 | 9 | **8** | ₹7.85 L | 0 |
| Creator Network Referrals | 19 | 9 | 9 | **9** | ₹7.85 L | 0 |
| Partner Interest Form (inbound) | 17 | 7 | 7 | **7** | ₹6.70 L | 0 |
| Brand Discovery Email | 91 | 11 | 7 | **0** | 0 | ₹4.9 L |
| Brand Leader LinkedIn | 37 | 12 | 8 | **0** | 0 | ₹5.3 L |
| Past Conversation Revival | 20 | 10 | 6 | **0** | 0 | ₹4.2 L |

**Owner imbalance.** Kabir Shah owned 126 of 180 brands (70%) and closed 0. All 24 wins came from Riya Kapoor (10), Nisha Rao (9) and Meera Iyer (5).

**Leading indicator.** Of brands with an opportunity, 24 of 42 that held a meeting within 7 days of first touch signed (57%). Of the 15 that didn't, 0 signed.

---

## 3. The 2026 model (assumptions)

**Formula:** cash = prospects × conversation rate × proposal rate × win rate × average deal × collection rate.

- **Win rates** are Laplace-smoothed from 2025: (won + 1) / (proposals + 2). In the base case they are then multiplied by 0.8 to allow for scale. This avoids treating 9/9 as 100%.
- **Proposal rates** for creator and inbound use the 2025 brand → opportunity ratios (9/19 and 7/17).
- **Collection rate:** 90% base, 95% stretch, enforced by a 50% advance on signing and the balance due 7 days before the event.

| Channel | Prospects (base / stretch) | Conv. | Proposal | Win | Avg deal | Base cash | Stretch cash |
|---|---|---|---|---|---|---|---|
| Renewals + upgrades | 24 / 24 | 90% | 85% | 70% | ₹110k / 130k | ₹12.7 L | ₹20.3 L |
| Warm intros | 35 / 50 | 85% | 70% | 65% | ₹95k / 105k | ₹11.6 L | ₹31.3 L |
| Creator referrals | 40 / 60 | 85% | 47% | 73% | ₹85k / 95k | ₹8.9 L | ₹22.2 L |
| Inbound | 35 / 55 | 95% | 41% | 71% | ₹90k / 100k | ₹7.8 L | ₹20.9 L |
| Mumbai Fest Consortium | 12 / 18 | 50% | 50% | 30% | ₹6 L / 8 L | ₹4.9 L | ₹19.7 L |
| Cold outbound | 0 | – | – | – | – | ₹0 | ₹0 |
| **Total** | **146 / 207** | | | | | **₹45.9 L (49 deals)** | **₹1.14 Cr (97 deals)** |

**Assumptions to defend:**

- The renewal win rate of 70% assumes partners get a results report. 2025 has no renewal data, so this is a judgement call.
- The consortium win rate of 30% has no precedent, which is why the bet is time-boxed.
- Ticket sizes for the segments come from market observation, not the dataset.

**Sensitivity (base case, one factor moved at a time):**

| Factor moved | Base cash range |
|---|---|
| Prospects ±20% | ₹36.7–55.1 L |
| Win rate, average deal or proposal rate ±15% | ₹39.0–52.8 L |
| Collection ±5 pts | ₹43.4–48.5 L |

**Capacity check:**

- **Proposals:** 3 closers × 8 proposals/week × 10 weeks = 240 slots, against 72 (base) and 117 (stretch) needed.
- **Inventory:** 107 sellable slots; the stretch case uses 91% of them.

---

## 4. Prioritisation framework

**Score** = expected base cash (₹ L) × confidence ÷ effort (team-weeks).

| Rank | Bet | Base cash | Confidence | Effort | Score | Call |
|---|---|---|---|---|---|---|
| 1 | Renewals + upgrades | ₹12.7 L | 0.85 | 3 | 3.6 | Double down |
| 2 | Creator & community referrals | ₹8.9 L | 0.75 | 4 | 1.67 | Double down |
| 3 | Warm-intro flywheel | ₹11.6 L | 0.80 | 6 | 1.54 | Double down |
| 4 | Inbound engine | ₹7.8 L | 0.70 | 5 | 1.1 | Run |
| 5 | Mumbai Fest Consortium | ₹4.9 L | 0.30 | 5 | 0.29 | Time-box: stop at W3 without 3 MoUs |

**Rejected:**

- Cold email
- Mass LinkedIn outreach
- Reviving dormant conversations
- Barter deals
- Pay-after-fest deals
- A celebrity headliner

Slide 2 gives the reasons.

---

## 5. The product (`app/`)

A static web app with no build step and no server. Everything below runs in the browser.

| Requirement | Where it lives |
|---|---|
| Measure: funnel, targets vs actuals, conversions, budgets, projection | **Overview**: 6 KPI tiles against goals, weekly trend vs goal, brand → deal funnel, channel bubble chart. **Funnel & diagnosis**: funnel by campaign, channel, owner or industry. |
| Diagnose: what's working, bottlenecks, drivers | Automated findings with evidence and severity, e.g. "Brand Discovery Email: 7 proposals, 0 wins", "Kabir Shah owns 70% of brands, 0 wins", stale deals, cash gap, lost-deal pricing. Also a stage-stall chart. |
| Decide: scale, change or stop | **2026 plan & thresholds**: each bet's threshold is evaluated against live data and shows scale, change, stop or "not enough data". |
| Manage execution | **Campaigns:** status, budget, spend and notes. **Pipeline:** kanban; moving a card writes a new history version dated the as-of day. **Brands:** add brands, log interactions. **Tasks:** owners, due dates, overdue flags. **Collections:** payment ledger. A change log records edits. All of it persists in localStorage, with export, import and reset. |
| AI Growth Analyst & Copilot | The right-hand panel. Gemini with **16 function tools** over the live state. |

### How the AI copilot works

**No answers are hardcoded.** The model must call tools that compute from the current, possibly edited, data:

- `get_kpis`, `get_funnel`, `get_campaign_performance`, `list_opportunities`, `get_brand`
- `query_table`: a generic filter, aggregate and group-by over any table, for unfamiliar questions
- `calculate`: exact arithmetic
- `get_weekly_trend`, `get_diagnostics`, `get_thresholds`, `get_plan_2026`
- `get_dataset_info`: tables, fields and known gaps; used to decide when to say "the data can't answer this"
- `get_change_log`: recent user edits, for "what changed?" questions
- `list_tasks`
- `propose_task` and `propose_campaign_update`: these create a **confirmation card**, and nothing changes until the user clicks Confirm

**Rules in the system prompt:**

- Ground every number in a tool result.
- Re-query on every turn, because the data changes.
- Separate evidence from assumptions.
- Name what's missing.
- Respect the dataset's traps, such as treating a positive reply as qualification.

**Demo workflow:**

1. Ask *"Why are we behind the partnership goal?"* The copilot calls `get_kpis`, `get_funnel(group_by=campaign)` and `calculate`.
2. It returns evidence (cold channels: 0 of 21 proposals won) plus a labelled assumption (the forecast).
3. Follow up with *"Which of those deals should Riya take?"*
4. The copilot calls `propose_task`. Click **Confirm** and the task appears in Tasks.
5. Ask *"Did activations increase attendance?"* The copilot explains that the data records association only, and that attendee data isn't in this dataset.

### Forecast method (shown in the app)

Projected value = confirmed value + Σ over open deals of (proposed value × Laplace win rate of the deal's campaign × stage factor).

| Stage | Factor |
|---|---|
| Prospecting | 0.40 |
| Contacted | 0.55 |
| Proposal sent | 0.75 |
| Negotiating | 0.90 |

After the event starts, no further closes are projected.

### Simulated data (clearly labelled in the app)

- Campaign budgets and spend. The source has none.
- The Collections ledger: a 50% advance for all 2025 partners, plus the balance for about 70% of them. The source has no bank receipts.
- Six seed tasks.

All of it is marked `simulated` in the app. Clear it from **Collections** or **Data → Reset**.

---

## 6. Setup and deployment

**Run locally.** From `RISA_Growth/`, run the command below, then open http://localhost:8765:

```powershell
python -m http.server 8765 --directory app
```

**Turn on the AI:**

1. Get a free key at https://aistudio.google.com/apikey.
2. Paste it into **AI settings** (top right). It is stored only in your browser.
3. The default model is `gemini-3.1-flash-lite` and can be changed in the same dialog.

**Live deployment (Vercel):** https://riselabgrowth-app.vercel.app/

1. The repository is connected to Vercel (Hobby, free). Every push to `main` redeploys automatically.
2. Vercel settings: **Root Directory `app`**, Framework Preset *Other*, no build command. The app is static files only.
3. No API key ships with the deployment (`app/config.js` has `geminiKey: ""`). Each evaluator enters their own Gemini key in **AI settings**, as described above.

**Reproduce the numbers:**

1. `python model.py` writes `model.json`.
2. `python gen_plan.py` writes `app/plan.js`.
3. `python export_data.py` writes `app/data.js` from the original xlsx.
4. `python deck/build_deck.py` rebuilds the deck HTML.

---

## 7. Tools used

| Area | Tools |
|---|---|
| Analysis | Python 3.14 + openpyxl |
| App | Vanilla JS, Chart.js 4 (CDN), Google Gemini API (`generateContent` with function calling), browser localStorage |
| Deck | HTML/CSS/SVG charts, printed to PDF with headless Chrome |
| Hosting | GitHub + Vercel (Hobby plan), static deployment of `app/` |
| Development | Built with Claude (Anthropic). All numbers were re-computed in code and cross-checked between the Python model and the JS engine. |

All tools are on free tiers.

---

## 8. Testing done

- **Engine numbers match the Python model:** 24 partnerships, ₹22.4 L confirmed, 60 qualified, and the per-channel funnels.
- **Snapshots respect dates:** the as-of 15 Feb view shows 2 partnerships under the "Sponsor launch plan" goal (20). The 15 Mar view shows 17 under the revised goal (28).
- **Edits recompute and persist:** moving a negotiating deal to confirmed changed the KPIs from 24 → 25 partnerships and ₹22.4 L → ₹23.5 L. They stayed changed after a page reload, while the earlier snapshot (1 Mar) was unaffected.
- **Copilot tools tested directly:** `query_table` (Mobility confirmed value = ₹4.9 L), `calculate`, `get_brand` (including an unknown brand, which returns a clear error), `list_opportunities` (stale filter), and `get_dataset_info`.
- **Live copilot tests (Gemini, 27 Nov 2026):**

| Test | Result |
|---|---|
| "Why are we behind the partnership goal?" (as of 15 Mar) | Correct: 17 vs 28, cold channels 1 win from 120 brands, owner imbalance, 13 stale deals. 3 s, 2 tool calls. It correctly counted Cobalt Learning, which was confirmed on 15 Mar and lost later. |
| Follow-up with a task | Proposed "Take over Cedar Wellness" for Riya, due 27 Apr. Confirm created task T-1001, and it persisted. |
| Changed data | After moving Evergreen Pantry to confirmed, the copilot re-queried: 25 partnerships, ₹23.3 L, gap 3. It cited the change from the change log. |
| "Did activations increase attendance?" | Declined to give a number and explained the data needed. |
| Average Mobility vs F&B deal | ₹98,000 vs ₹91,667, +6.91% via `calculate`. Matches an independent check. |

**Bugs found and fixed during live testing:**

- Guessed field names caused a tool-call loop. `query_table` now rejects unknown fields and lists the valid ones, the schema is in the system prompt, and the copilot is forced to answer after 6 rounds.
- It did mental arithmetic (21 became "25"). The diagnosis tool now returns precomputed totals, and a strict "copy or calculate" rule is in the prompt.
- It had no visibility of edits. Added `get_change_log`.
- It recommended deals by age. `list_opportunities` now ranks by expected value.
- Retired or overloaded models. The app now uses an automatic fallback chain with retry.

---

## 9. Known limitations

- **Single-user persistence.** Data is stored in the browser (localStorage), so each reviewer's edits are local. Export and import move state between machines. Supabase would be the next step for shared, multi-user data.
- **The AI chatbot needs the user's own Gemini key.** No key ships with the app, so each evaluator enters a free key in **AI settings**. It is stored only in their browser (localStorage) and sent only to Google's Gemini API.
- **2026 figures are model assumptions.** The win rates rest on small 2025 samples (n = 7–9 per channel), so they are smoothed and haircut.
- **Simulated data** (budgets, ledger, tasks) is illustrative. The labels in the app keep it separate from sourced facts.
- **Quality varies with the model.** The default is `gemini-3.1-flash-lite` for speed (2–10 s per answer), with automatic fallback to `gemini-3.5-flash`, `gemini-flash-latest` and `gemini-3.8-flash` when a model is busy or retired. Free-tier models can occasionally misread an ambiguous question; the tools themselves are deterministic.

## Sources

- RISA CampusFest 2025 Sponsor Dataset (supplied with the assignment).
- Mood Indigo attendance: https://en.wikipedia.org/wiki/Mood_Indigo_(festival)
- Mood Indigo sponsorship: https://dnaindia.com/mumbai/report-brands-rule-at-iit-bombay-fest-1140945
- India's live-events market (₹13,000 Cr): https://www.ey.com/en_in/newsroom/2026/03/india-s-13-000-crore-live-events-market-fuels-shift-to-experiential-marketing-bookmyshow-ey-parthenon-report
