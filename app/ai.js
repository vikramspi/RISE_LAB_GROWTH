// Embedded AI Growth Analyst & Copilot. Gemini function-calling over the live app state.
// The model never sees a hardcoded answer: it must call tools that compute from the current (possibly edited) data.
(function () {
  const E = () => window.Engine;
  const S = () => window.App;

  const TOOLS = [
    { name: "get_dataset_info", description: "Describe the available tables, row counts (raw vs deduplicated), date coverage, field meanings and known data gaps. Call this when unsure whether the data can answer a question.", parameters: { type: "object", properties: {} } },
    { name: "get_kpis", description: "Headline KPIs as of a date: confirmed partnerships and value vs goals, qualified brands vs goal, open pipeline, projected outcome, cash received, days to event.", parameters: { type: "object", properties: { as_of: { type: "string", description: "YYYY-MM-DD (IST end of day). Defaults to the dashboard's as-of date." } } } },
    { name: "get_funnel", description: "Sponsor funnel (brands targeted -> responded -> meeting held -> qualified -> opportunities -> proposals -> confirmed -> value) with conversion rates, optionally grouped and filtered.", parameters: { type: "object", properties: { as_of: { type: "string" }, group_by: { type: "string", enum: ["none", "campaign", "owner", "industry", "channel"] }, campaign: { type: "string" }, owner: { type: "string" }, industry: { type: "string" } } } },
    { name: "get_campaign_performance", description: "Per-campaign table: status, owner, budget/spend (user-entered), targeted, responded, meetings, qualified, opportunities, proposals, confirmed, value, open pipeline, win probability, median days to close, cost per partnership.", parameters: { type: "object", properties: { as_of: { type: "string" } } } },
    { name: "list_opportunities", description: "List opportunities with their current stage, values, owner, campaign, industry, days in stage and, for open deals, win_probability and expected_value_inr (sorted highest first). Use expected value, not age alone, to decide which deals to prioritise.", parameters: { type: "object", properties: { as_of: { type: "string" }, stage: { type: "string" }, campaign: { type: "string" }, owner: { type: "string" }, industry: { type: "string" }, open_only: { type: "boolean" }, min_days_in_stage: { type: "number" }, limit: { type: "number" } } } },
    { name: "get_brand", description: "Everything about one brand (name or id): profile, contacts, interaction timeline, qualification history, opportunities, activations.", parameters: { type: "object", properties: { brand: { type: "string" }, as_of: { type: "string" } }, required: ["brand"] } },
    { name: "query_table", description: "Generic, exact aggregation over any table for questions the other tools don't cover. Tables: brands, contacts, campaigns, interactions, qualification, opportunities, opp_history, activations, targets, tasks, payments, opportunities_current (latest stage per opportunity), qualification_current (latest status per brand). Deduplicates by stable ID and respects the as-of date by default.", parameters: { type: "object", properties: { table: { type: "string" }, filters: { type: "array", items: { type: "object", properties: { field: { type: "string" }, op: { type: "string", enum: ["=", "!=", ">", ">=", "<", "<=", "contains", "in"] }, value: { type: "string" } }, required: ["field", "op", "value"] } }, metric: { type: "string", enum: ["count", "count_distinct", "sum", "avg", "min", "max", "median"] }, field: { type: "string" }, group_by: { type: "string" }, return_rows: { type: "boolean" }, limit: { type: "number" }, as_of: { type: "string" }, dedupe: { type: "boolean" }, respect_as_of: { type: "boolean" } }, required: ["table"] } },
    { name: "calculate", description: "Evaluate an arithmetic expression exactly (+ - * / ( ) and numbers). Use for every derived number you state.", parameters: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] } },
    { name: "get_weekly_trend", description: "Weekly outreach, replies, meetings held, net new partnerships and cumulative partnerships/value.", parameters: { type: "object", properties: { as_of: { type: "string" } } } },
    { name: "get_diagnostics", description: "Automated diagnosis: underperforming campaigns, owner capacity problems, stale deals, target gaps, cash gaps, pricing signals. Each item has evidence and a suggested action.", parameters: { type: "object", properties: { as_of: { type: "string" } } } },
    { name: "get_thresholds", description: "The 2026 plan's bets with their scale / change / stop thresholds, evaluated against live data.", parameters: { type: "object", properties: { as_of: { type: "string" } } } },
    { name: "get_plan_2026", description: "The 2026 sponsorship strategy: base and stretch targets, channel funnel assumptions, five ranked bets with budgets, timelines and KPIs. These are MODEL ASSUMPTIONS, not source data.", parameters: { type: "object", properties: {} } },
    { name: "get_change_log", description: "Recent edits users made in the app (stage moves, campaign changes, tasks, payments, AI-applied actions), newest first, with timestamps. Use for questions about what changed.", parameters: { type: "object", properties: { limit: { type: "number" } } } },
    { name: "list_tasks", description: "Tasks in the campaign management tool, with owner, due date, status, priority, linked campaign/brand.", parameters: { type: "object", properties: { status: { type: "string" }, owner: { type: "string" } } } },
    { name: "propose_task", description: "Propose a trackable task. It is NOT created until the user clicks Confirm in the chat. Always explain why first.", parameters: { type: "object", properties: { title: { type: "string" }, description: { type: "string" }, owner: { type: "string" }, due_date: { type: "string", description: "YYYY-MM-DD" }, priority: { type: "string", enum: ["high", "medium", "low"] }, campaign: { type: "string" }, brand: { type: "string" }, success_metric: { type: "string" } }, required: ["title", "owner", "due_date", "priority"] } },
    { name: "propose_campaign_update", description: "Propose changing a campaign's status (active/paused/stopped), budget or note. Applied only after user confirmation.", parameters: { type: "object", properties: { campaign: { type: "string" }, status: { type: "string", enum: ["active", "paused", "stopped"] }, budget_inr: { type: "number" }, note: { type: "string" } }, required: ["campaign"] } },
  ];

  const SYSTEM = (asOf) => `You are the Growth Analyst & Copilot inside the "Sponsor Growth Center" for CampusFest (a college festival). Your job: help the sponsorship team maximise sponsorship cash collected before the festival.
Dashboard as-of date: ${asOf} (end of day, Asia/Kolkata). Use it unless the user names another date.

Rules:
1. Ground every number in a tool result from THIS app's current data. Never use outside knowledge for facts about this festival. Never add, subtract or divide numbers in your head: copy a number that a tool returned, or call "calculate" for any sum, gap, ratio or projection.
2. Data changes: users edit data. Always call tools fresh for each question; never reuse numbers from earlier turns without re-checking.
3. Separate EVIDENCE (from the data) from ASSUMPTIONS (your judgement or the forecast method). Label them.
4. If the data cannot answer (e.g. bank receipts beyond the Collections ledger, causal uplift from activations, marketing cost per campaign unless budgets were entered, attendee numbers, anything outside the tables), say so plainly, explain what data would be needed, and offer the closest answer the data supports. Call get_dataset_info if unsure.
5. In get_kpis, cash_gap_inr = confirmed value minus cash received (collections still owed), NOT a gap to any goal. For "what changed" questions call get_change_log.
6. Know the data's traps: repeated outreach is not a new brand; a positive reply is not qualification; qualification is not a deal; confirmed value is a reported amount, not proof of receipt; activations link to campaigns but don't prove uplift; duplicate IDs from import retries are removed by the tools.
7. Recommendations must name the action, the owner, the expected impact (with numbers) and the metric to watch. When an action should be tracked, call propose_task or propose_campaign_update. They only take effect after the user confirms.
8. Be efficient: get_kpis, get_diagnostics, get_funnel and get_campaign_performance already answer most questions. Use at most 5 tool calls per question, then answer. Use query_table only for things those tools don't cover.
Schema for query_table:
- opportunities_current: opportunity_id, opportunity_name, brand_id, brand_name, industry, campaign, support_type, owner, stage (prospecting|contacted|proposal_sent|negotiating|partner_confirmed|lost|withdrawn), proposed_value_inr, confirmed_value_inr, created_at, stage_since, days_in_stage, reached_proposal, primary_contact
- brands: brand_name, industry, owner_name, created_at, brand_id
- interactions: brand_name, contact_name, campaign_name, channel, event_type, outcome, summary, occurred_at, brand_id
- qualification_current: brand_name, qualification_status, reason, source_campaign_name, effective_at, brand_id
- campaigns: campaign_name, channel, objective, audience, owner_name, sponsor_campaign_id
- contacts: contact_name, job_title, brand_name, brand_id · payments: opportunity_id, brand_name, amount_inr, kind, received_at, simulated · tasks: id, title, owner, due_date, status, priority, campaign, brand
9. Style: concise and analytical. Lead with the answer, then 2–5 bullets of evidence. Use ₹ with Indian formatting (L = lakh, Cr = crore). Use small markdown tables when comparing more than 3 items. No filler.`;

  function argAsOf(a) { return a && a.as_of ? a.as_of : S().asOf; }
  function snap(a) { return E().snapshot(S().state, argAsOf(a)); }
  function safeCalc(expr) {
    if (!/^[\d\s+\-*/().,%eE]+$/.test(expr)) throw new Error("Only numbers and + - * / ( ) are allowed");
    const v = Function(`"use strict";return (${expr.replace(/,/g, "")})`)();
    if (typeof v !== "number" || !isFinite(v)) throw new Error("Result is not a finite number");
    return Math.round(v * 1e6) / 1e6;
  }
  function matchName(list, key, q) {
    const s = String(q || "").toLowerCase().trim();
    return list.find((x) => String(x[key]).toLowerCase() === s) || list.find((x) => String(x[key]).toLowerCase().includes(s));
  }

  const RUN = {
    get_dataset_info: () => {
      const T = S().state.tables, out = {};
      for (const [k, m] of Object.entries(E().TABLES)) {
        const rows = k === "tasks" ? S().state.ext.tasks : k === "payments" ? S().state.ext.payments : T[k] || [];
        out[k] = { raw_rows: rows.length, unique_ids: new Set(rows.map((r) => r[m.id])).size, fields: rows[0] ? Object.keys(rows[0]) : [] };
      }
      const ev = (T.event || [])[0] || {};
      return { event: ev, tables: out, field_guide: (T.field_guide || []).map((f) => `${f.source_table}.${f.field}: ${f.meaning}`),
        user_extensions: "Campaign status/budget/spend/notes, tasks and the Collections (payments) ledger are app-level data entered by users. Entries marked simulated=true are illustrative, not sourced.",
        known_gaps: ["No bank receipt data in the source; cash received only from the Collections ledger.", "No marketing spend per sponsor campaign in the source; only user-entered budgets.", "Activations record association, not causal uplift.", "No attendee/footfall data in this sponsor dataset.", "Contact-level seniority limited to job_title."] };
    },
    get_kpis: (a) => E().kpis(snap(a)),
    get_funnel: (a) => { const f = {}; if (a.campaign) f.campaign = a.campaign; if (a.owner) f.owner = a.owner; if (a.industry) f.industry = a.industry; return E().funnel(snap(a), a.group_by || "none", f); },
    get_campaign_performance: (a) => E().campaignTable(snap(a)),
    list_opportunities: (a) => {
      let r = snap(a).opps;
      const eq = (x, y) => String(x || "").toLowerCase() === String(y).toLowerCase();
      if (a.stage) r = r.filter((o) => eq(o.stage, a.stage));
      if (a.campaign) r = r.filter((o) => String(o.campaign).toLowerCase().includes(a.campaign.toLowerCase()));
      if (a.owner) r = r.filter((o) => String(o.owner || "").toLowerCase().includes(a.owner.toLowerCase()));
      if (a.industry) r = r.filter((o) => eq(o.industry, a.industry));
      if (a.open_only) r = r.filter((o) => !E().CLOSED.includes(o.stage));
      if (a.min_days_in_stage) r = r.filter((o) => o.days_in_stage >= a.min_days_in_stage);
      const sp = snap(a), wr = E().winRates(sp), SF = { prospecting: 0.4, contacted: 0.55, proposal_sent: 0.75, negotiating: 0.9 };
      r = r.map((o) => E().CLOSED.includes(o.stage) ? o : { ...o, win_probability: E().round(((wr[o.campaign] || {}).win_rate ?? 0.3) * (SF[o.stage] ?? 0.5), 2), expected_value_inr: Math.round(o.proposed_value_inr * ((wr[o.campaign] || {}).win_rate ?? 0.3) * (SF[o.stage] ?? 0.5)) })
           .sort((x, y) => (y.expected_value_inr || 0) - (x.expected_value_inr || 0));
      return { count: r.length, total_proposed_inr: r.reduce((s, o) => s + o.proposed_value_inr, 0), total_confirmed_inr: r.reduce((s, o) => s + o.confirmed_value_inr, 0), rows: r.slice(0, a.limit || 40) };
    },
    get_brand: (a) => {
      const sp = snap(a);
      const b = matchName(sp.brands, "brand_name", a.brand) || sp.brands.find((x) => x.brand_id === a.brand);
      if (!b) return { error: `No brand matching '${a.brand}' exists as of ${sp.asOfDate}.` };
      return { brand: b, contacts: sp.contacts.filter((c) => c.brand_id === b.brand_id),
        interactions: sp.interactions.filter((i) => i.brand_id === b.brand_id).sort((x, y) => Date.parse(x.occurred_at) - Date.parse(y.occurred_at)).map((i) => ({ at: i.occurred_at, campaign: i.campaign_name, event: i.event_type, outcome: i.outcome, contact: i.contact_name, summary: i.summary })),
        qualification_history: sp.qualHist.filter((q) => q.brand_id === b.brand_id).sort((x, y) => Date.parse(x.effective_at) - Date.parse(y.effective_at)),
        opportunities: sp.opps.filter((o) => o.brand_id === b.brand_id), activations: (S().state.tables.activations || []).filter((x) => x.brand_id === b.brand_id) };
    },
    query_table: (a) => { const q = { ...a, filters: (a.filters || []).map((f) => ({ ...f })) }; return E().query(S().state, snap(a), q); },
    calculate: (a) => ({ expression: a.expression, result: safeCalc(a.expression) }),
    get_weekly_trend: (a) => E().weekly(snap(a)),
    get_diagnostics: (a) => {
      const sp = snap(a), ct = E().campaignTable(sp);
      const COLD = ["Brand Discovery Email", "Brand Leader LinkedIn", "Past Conversation Revival"];
      const roll = (rows) => ({ campaigns: rows.map((c) => c.campaign), brands_targeted: rows.reduce((s, c) => s + (c.brands_targeted || 0), 0), opportunities: rows.reduce((s, c) => s + (c.opportunities || 0), 0), proposals: rows.reduce((s, c) => s + (c.proposals || 0), 0), confirmed: rows.reduce((s, c) => s + (c.confirmed || 0), 0), confirmed_value_inr: rows.reduce((s, c) => s + (c.confirmed_value_inr || 0), 0), open_pipeline_inr: rows.reduce((s, c) => s + (c.open_pipeline_inr || 0), 0) });
      return { findings: E().diagnostics(sp), precomputed_totals: { cold_channels: roll(ct.filter((c) => COLD.includes(c.campaign))), relationship_channels: roll(ct.filter((c) => !COLD.includes(c.campaign))) } };
    },
    get_thresholds: (a) => E().thresholds(snap(a)),
    get_plan_2026: () => ({ ...(window.PLAN || {}), label: "MODEL ASSUMPTIONS (not source data)" }),
    get_change_log: (a) => ({ now: new Date().toISOString(), entries: (S().state.ext.log || []).slice(0, a.limit || 20) }),
    list_tasks: (a) => (S().state.ext.tasks || []).filter((x) => (!a.status || x.status === a.status) && (!a.owner || String(x.owner).toLowerCase().includes(a.owner.toLowerCase()))),
    propose_task: (a) => S().queueProposal({ kind: "task", payload: a }),
    propose_campaign_update: (a) => {
      const c = matchName(S().state.tables.campaigns, "campaign_name", a.campaign);
      if (!c) return { error: `No campaign named '${a.campaign}'.` };
      return S().queueProposal({ kind: "campaign", payload: { ...a, campaign: c.campaign_name, id: c.sponsor_campaign_id } });
    },
  };

  let history = [];
  function reset() { history = []; }

  function getKey() { return localStorage.getItem("sgc_gemini_key") || (window.SGC_CONFIG && window.SGC_CONFIG.geminiKey) || ""; }
  function getModel() { return localStorage.getItem("sgc_gemini_model") || (window.SGC_CONFIG && window.SGC_CONFIG.geminiModel) || "gemini-3.1-flash-lite"; }

  // Models tried in order when the chosen one is busy (503), rate-limited (429) or retired (404).
  const FALLBACKS = ["gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-flash-latest", "gemini-3.8-flash"];
  let lastModelUsed = null;
  async function callOnce(model, key, contents, noTools) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 60000);
    try {
      const res = await fetch(url, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM(S().asOf) }] }, contents,
        tools: [{ functionDeclarations: TOOLS }], toolConfig: { functionCallingConfig: { mode: noTools ? "NONE" : "AUTO" } }, generationConfig: { temperature: 0.2 } }) });
      const j = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, j, msg: (j.error && j.error.message) || `HTTP ${res.status}` };
    } catch (e) { return { ok: false, status: 0, msg: e.name === "AbortError" ? "Request timed out after 60 s" : e.message }; }
    finally { clearTimeout(timer); }
  }
  async function callGemini(contents, noTools) {
    const key = getKey();
    if (!key) throw new Error("NO_KEY");
    const chain = [getModel(), ...FALLBACKS.filter((m) => m !== getModel())];
    let lastErr = "";
    for (const model of chain) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const r = await callOnce(model, key, contents, noTools);
        if (r.ok) {
          const cand = (r.j.candidates || [])[0];
          if (!cand || !cand.content) throw new Error("The model returned no content" + (cand && cand.finishReason ? ` (${cand.finishReason})` : ""));
          lastModelUsed = model;
          return cand.content;
        }
        lastErr = `${model}: ${r.msg}`;
        if (r.status === 400 || r.status === 401 || r.status === 403) throw new Error(r.msg); // bad key or request: no point retrying
        if (r.status === 503 && attempt === 0) { await new Promise((ok) => setTimeout(ok, 1500)); continue; }
        break; // 404/429/timeout: move to next model
      }
    }
    throw new Error("All models are busy or unavailable right now. Last error: " + lastErr);
  }

  // One user turn: loop until the model stops calling tools (max 10 rounds). onStep reports tool calls to the UI.
  async function ask(text, onStep) {
    history.push({ role: "user", parts: [{ text }] });
    const MAX = 6;
    for (let round = 0; round < MAX; round++) {
      const last = round === MAX - 1;
      if (last) history.push({ role: "user", parts: [{ text: "[App note] Tool budget reached. Answer now using only the tool results above; say what is still unverified." }] });
      const content = await callGemini(history, last);
      content.role = "model";
      history.push(content);
      const calls = (content.parts || []).filter((p) => p.functionCall);
      if (!calls.length) return (content.parts || []).map((p) => p.text || "").join("").trim() || "(no answer)";
      const responses = [];
      for (const p of calls) {
        const { name, args } = p.functionCall;
        let result;
        try { result = RUN[name] ? RUN[name](args || {}) : { error: `Unknown tool ${name}` }; } catch (e) { result = { error: String(e.message || e) }; }
        onStep && onStep(name, args || {}, result);
        responses.push({ functionResponse: { name, response: { result: JSON.parse(JSON.stringify(result ?? null)) } } });
      }
      history.push({ role: "user", parts: responses });
    }
    return "I couldn't reach an answer within my tool budget. Try a narrower question.";
  }

  // Lets the model know the outcome of a confirmation in the next turn.
  function note(text) { history.push({ role: "user", parts: [{ text: `[App note, not a question] ${text}` }] }, { role: "model", parts: [{ text: "Noted." }] }); }

  window.Copilot = { ask, reset, note, getKey, getModel, TOOLS, RUN, get lastModel() { return lastModelUsed; } };
})();
