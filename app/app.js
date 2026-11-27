// Sponsor Growth Center: UI, campaign management and persistence (browser localStorage).
(function () {
  const E = window.Engine;
  const KEY = "sgc_state_v1";
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => (n == null || isNaN(n) ? "–" : "₹" + E.fmt(n));
  const num = (n) => (n == null || isNaN(n) ? "–" : Number(n).toLocaleString("en-IN"));
  const pc = (n) => (n == null || isNaN(n) ? "–" : n + "%");
  const charts = [];

  // ---------- state ----------
  function freshState() {
    const tables = JSON.parse(JSON.stringify(window.SEED));
    const sim = { SC01: [15000, 15000], SC02: [10000, 8000], SC03: [20000, 20000], SC04: [12000, 11000], SC05: [25000, 22000], SC06: [5000, 5000] };
    const campaigns = {};
    for (const [id, [b, s]] of Object.entries(sim)) campaigns[id] = { status: "active", budget_inr: b, spend_inr: s, note: "Budget and spend are simulated (not in the source data).", simulated: true };
    return { version: 1, tables, ext: { campaigns, tasks: seedTasks(), payments: seedPayments(tables), seq: 1000, log: [] } };
  }
  function seedTasks() {
    const T = (id, title, owner, due, status, priority, campaign, brand, source) => ({ id, title, description: "", owner, due_date: due, status, priority, campaign, brand, success_metric: "", source, simulated: true, created_at: "2025-03-01" });
    return [
      T("T-001", "Send renewal + upgrade proposals to confirmed partners", "Riya Kapoor", "2025-04-25", "todo", "high", "Warm Partner Introductions", "", "plan"),
      T("T-002", "Rebalance Kabir Shah's 126-brand book to closers", "Nisha Rao", "2025-03-22", "in_progress", "high", "Brand Discovery Email", "", "insight"),
      T("T-003", "Ask engaged cold-channel brands for warm introductions", "Kabir Shah", "2025-03-28", "todo", "medium", "Brand Leader LinkedIn", "", "insight"),
      T("T-004", "Invoice balance for confirmed partners (due T-7)", "Meera Iyer", "2025-04-05", "todo", "high", "", "", "plan"),
      T("T-005", "Publish sponsor case-study page + partner form", "Nisha Rao", "2025-02-10", "done", "medium", "Partner Interest Form", "", "plan"),
      T("T-006", "Creator referral programme: onboard 10 creators", "Riya Kapoor", "2025-02-20", "done", "medium", "Creator Network Referrals", "", "plan"),
    ];
  }
  function seedPayments(tables) {
    const st = { tables, ext: { payments: [] } };
    const s = E.snapshot(st, "2025-04-20");
    const out = []; let k = 1;
    for (const o of s.opps.filter((o) => o.stage === "partner_confirmed")) {
      const conf = E.dedupe(tables.opp_history, "history_id").filter((h) => h.opportunity_id === o.opportunity_id && h.stage === "partner_confirmed").map((h) => Date.parse(h.effective_at)).sort()[0];
      const adv = new Date(conf + 5 * 864e5);
      out.push({ id: "P" + String(k++).padStart(3, "0"), opportunity_id: o.opportunity_id, brand_name: o.brand_name, amount_inr: Math.round(o.confirmed_value_inr * 0.5), kind: "advance 50%", received_at: E.istDate(+adv) + "T12:00:00+05:30", simulated: true });
      const h = [...o.opportunity_id].reduce((a, c) => a + c.charCodeAt(0), 0);
      if (h % 10 < 7) out.push({ id: "P" + String(k++).padStart(3, "0"), opportunity_id: o.opportunity_id, brand_name: o.brand_name, amount_inr: o.confirmed_value_inr - Math.round(o.confirmed_value_inr * 0.5), kind: "balance", received_at: "2025-04-07T12:00:00+05:30", simulated: true });
    }
    return out;
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || freshState(); } catch (e) { state = freshState(); }
  function save(msg) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alert("Could not save to browser storage: " + e.message); }
    if (msg) toast(msg);
    render();
  }
  function nextId(p) { state.ext.seq = (state.ext.seq || 1000) + 1; return p + state.ext.seq; }
  function logChange(text) { (state.ext.log = state.ext.log || []).unshift({ at: new Date().toISOString(), text }); state.ext.log = state.ext.log.slice(0, 200); }

  const ev = state.tables.event[0];
  const minD = ev.history_start.slice(0, 10), maxD = ev.history_end.slice(0, 10);
  const qs = new URLSearchParams(location.search);
  let asOf = qs.get("asof") || localStorage.getItem("sgc_asof") || maxD;
  let view = qs.get("view") || "overview";
  setTimeout(() => document.querySelectorAll("#nav button").forEach((x) => x.classList.toggle("on", x.dataset.v === view)), 0);
  const stamp = () => asOf + "T18:00:00+05:30";

  // ---------- header ----------
  $("#evname").textContent = ev.event_name;
  $("#evmeta").textContent = `Event ${ev.event_starts_at.slice(0, 10)} → ${ev.event_ends_at.slice(0, 10)} · data ${minD} → ${maxD} · ${ev.currency}`;
  const days = Math.round((Date.parse(maxD) - Date.parse(minD)) / 864e5);
  const rng = $("#asofRange"), dte = $("#asof");
  rng.min = 0; rng.max = days; dte.min = minD; dte.max = maxD;
  function setAsOf(d) { asOf = d; localStorage.setItem("sgc_asof", d); dte.value = d; rng.value = Math.round((Date.parse(d) - Date.parse(minD)) / 864e5); render(); }
  rng.oninput = () => setAsOf(new Date(Date.parse(minD) + rng.value * 864e5).toISOString().slice(0, 10));
  dte.onchange = () => dte.value && setAsOf(dte.value);
  document.querySelectorAll("#nav button").forEach((b) => (b.onclick = () => { view = b.dataset.v; document.querySelectorAll("#nav button").forEach((x) => x.classList.toggle("on", x === b)); render(); }));

  function toast(t) { const el = $("#toast"); el.textContent = t; el.style.display = "block"; clearTimeout(el._t); el._t = setTimeout(() => (el.style.display = "none"), 2600); }
  function modal(html, onMount) { $("#mbox").innerHTML = html; $("#modal").classList.add("on"); onMount && onMount($("#mbox")); }
  function closeModal() { $("#modal").classList.remove("on"); }
  $("#modal").onclick = (e) => { if (e.target.id === "modal") closeModal(); };
  function chart(el, cfg) { const c = new Chart(el, cfg); charts.push(c); return c; }
  Chart.defaults.font.family = "Inter, Segoe UI, Arial"; Chart.defaults.font.size = 11; Chart.defaults.color = "#475569";

  // ---------- views ----------
  function render() {
    while (charts.length) charts.pop().destroy();
    const snap = E.snapshot(state, asOf);
    $("#tv").textContent = snap.target ? snap.target.target_version : "no target yet";
    const m = $("#main");
    m.innerHTML = VIEWS[view](snap);
    (AFTER[view] || (() => {}))(snap, m);
    m.querySelectorAll("[data-task]").forEach((b) => (b.onclick = () => taskForm(JSON.parse(decodeURIComponent(b.dataset.task)))));
  }

  const kpiTile = (l, v, s, ratio, color) => `<div class="card kpi"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div>${ratio != null ? `<div class="bar"><i style="width:${Math.min(100, Math.max(0, ratio * 100))}%;background:${color || "var(--bl)"}"></i></div>` : ""}</div>`;
  const insightRows = (ds) => ds.map((d) => `<div class="ins"><span class="chip sev-${d.severity}">${d.severity.toUpperCase()}</span><div><div class="t">${esc(d.title)}</div><div class="e">${esc(d.evidence)}</div><div class="a"><b>Action:</b> ${esc(d.action)}</div></div><button class="btn o s" data-task="${encodeURIComponent(JSON.stringify({ title: d.action.slice(0, 90), description: d.title + " — " + d.evidence, owner: d.owner || "", priority: d.severity === "high" ? "high" : "medium", campaign: d.area === "Campaign" ? d.subject : "", source: "insight" }))}">+ Task</button></div>`).join("") || `<div class="b muted">No issues detected as of this date.</div>`;

  const VIEWS = {
    overview(s) {
      const k = E.kpis(s), fc = E.forecast(s);
      const goalP = k.confirmed_partnerships_goal, goalQ = k.qualified_brands_goal;
      return `
      <div class="row g6">
        ${kpiTile("Confirmed partnerships", `${k.confirmed_partnerships}${goalP ? ` <span class="small muted">/ ${goalP}</span>` : ""}`, goalP ? `${Math.round((100 * k.confirmed_partnerships) / goalP)}% of goal · gap ${k.partnership_gap_to_goal}` : "no goal yet", goalP ? k.confirmed_partnerships / goalP : null)}
        ${kpiTile("Confirmed value", inr(k.confirmed_value_inr), `avg deal ${inr(k.avg_deal_inr)}`, null)}
        ${kpiTile("Cash received", inr(k.cash_received_inr), `${k.confirmed_value_inr ? Math.round((100 * k.cash_received_inr) / k.confirmed_value_inr) : 0}% of confirmed${k.cash_received_simulated_inr ? " · simulated ledger" : ""}`, k.confirmed_value_inr ? k.cash_received_inr / k.confirmed_value_inr : null, "var(--gr)")}
        ${kpiTile("Qualified brands", `${k.qualified_brands}${goalQ ? ` <span class="small muted">/ ${goalQ}</span>` : ""}`, goalQ ? `${Math.round((100 * k.qualified_brands) / goalQ)}% of goal` : "", goalQ ? k.qualified_brands / goalQ : null)}
        ${kpiTile("Open pipeline", inr(k.open_pipeline_inr), `${fc.open_opportunities} open opportunities`, null)}
        ${kpiTile("Projected at event", `${k.projected_partnerships}`, `${inr(k.projected_value_inr)} · ${k.days_to_event} days to event`, goalP ? k.projected_partnerships / goalP : null, k.projected_partnerships >= (goalP || 0) ? "var(--gr)" : "var(--ac)")}
      </div>
      <div class="row g2a">
        <div class="card"><h3>Partnerships vs goal, weekly<span class="r muted small">bars: weekly outreach · line: cumulative confirmed</span></h3><div class="b" style="height:250px"><canvas id="cTrend"></canvas></div></div>
        <div class="card"><h3>Sponsor funnel (brands → deals)</h3><div class="b" style="height:250px"><canvas id="cFunnel"></canvas></div></div>
      </div>
      <div class="row g2b">
        <div class="card"><h3>Channel quality: volume vs win rate<span class="r muted small">bubble = confirmed value</span></h3><div class="b" style="height:260px"><canvas id="cScatter"></canvas></div></div>
        <div class="card"><h3>What needs attention <span class="r small muted">${E.diagnostics(s).length} findings</span></h3>${insightRows(E.diagnostics(s).slice(0, 5))}</div>
      </div>
      <div class="note">${esc(k.data_note)} Forecast method: ${esc(fc.method)}</div>`;
    },
    funnel(s) {
      const by = window._fby || "campaign";
      const rows = E.funnel(s, by);
      const cols = [["brands_targeted", "Targeted"], ["brands_responded", "Responded"], ["brands_meeting_held", "Meeting"], ["brands_qualified", "Qualified"], ["opportunities", "Opps"], ["proposals", "Proposals"], ["confirmed", "Won"]];
      const heat = (v) => (v == null ? "" : v >= 60 ? "color:var(--gr)" : v >= 30 ? "color:var(--am)" : "color:var(--rd)");
      return `<div class="card"><h3>Funnel by <select id="fby">${["campaign", "channel", "owner", "industry"].map((x) => `<option ${x === by ? "selected" : ""}>${x}</option>`).join("")}</select><span class="r small muted">brands are counted once per stage; repeated outreach is not a new brand</span></h3>
        <div class="b" style="overflow:auto"><table><tr><th>${by}</th>${cols.map((c) => `<th class="n">${c[1]}</th>`).join("")}<th class="n">Resp %</th><th class="n">Prop→Win %</th><th class="n">Value</th><th class="n">Open pipeline</th><th class="n">Avg deal</th></tr>
        ${rows.map((r) => `<tr><td><b>${esc(r.group)}</b></td>${cols.map((c) => `<td class="n">${num(r[c[0]])}</td>`).join("")}<td class="n">${pc(r.response_rate_pct)}</td><td class="n heat" style="${heat(r.proposal_to_win_pct)}">${pc(r.proposal_to_win_pct)}</td><td class="n">${inr(r.confirmed_value_inr)}</td><td class="n">${inr(r.open_pipeline_inr)}</td><td class="n">${inr(r.avg_deal_inr)}</td></tr>`).join("")}</table></div></div>
        <div class="row g2a" style="margin-top:16px">
          <div class="card"><h3>Where deals stall: current stage of every opportunity by ${by}</h3><div class="b" style="height:280px"><canvas id="cStage"></canvas></div></div>
          <div class="card"><h3>Diagnosis</h3>${insightRows(E.diagnostics(s))}</div>
        </div>`;
    },
    campaigns(s) {
      const ct = E.campaignTable(s);
      return `<div class="card"><h3>Campaign management<span class="r small muted">edit status, budget, spend and notes. Analytics update instantly</span></h3><div class="b" style="overflow:auto"><table>
        <tr><th>Campaign</th><th>Channel</th><th>Owner</th><th>Status</th><th class="n">Budget ₹</th><th class="n">Spend ₹</th><th class="n">Targeted</th><th class="n">Opps</th><th class="n">Won</th><th class="n">Value</th><th class="n">Win prob.</th><th class="n">Days to close</th><th class="n">Cost / deal</th><th class="n">Value / ₹ spend</th><th></th></tr>
        ${ct.map((c) => `<tr data-id="${c.id}"><td><b>${esc(c.campaign)}</b><div class="small muted">${esc(c.objective)}</div></td><td>${esc(c.channel)}</td><td>${esc(c.owner)}</td>
          <td><select data-f="status">${["active", "paused", "stopped"].map((x) => `<option ${x === c.status ? "selected" : ""}>${x}</option>`).join("")}</select></td>
          <td class="n"><input data-f="budget_inr" type="number" value="${c.budget_inr}" style="width:80px"></td><td class="n"><input data-f="spend_inr" type="number" value="${c.spend_inr}" style="width:80px"></td>
          <td class="n">${num(c.brands_targeted)}</td><td class="n">${num(c.opportunities)}</td><td class="n"><b>${num(c.confirmed)}</b></td><td class="n">${inr(c.confirmed_value_inr)}</td><td class="n">${c.win_probability != null ? Math.round(c.win_probability * 100) + "%" : "–"}</td><td class="n">${c.median_days_to_close ?? "–"}</td><td class="n">${inr(c.cost_per_partnership_inr)}</td><td class="n">${c.return_on_spend != null ? c.return_on_spend + "×" : "–"}</td>
          <td><button class="btn o s" data-save>Save</button></td></tr>
          <tr><td colspan="15" class="small muted" style="padding-top:0">Note: <input data-f="note" value="${esc(c.note)}" style="width:70%">${(state.ext.campaigns[c.id] || {}).simulated ? ' <span class="chip st-na">simulated budget</span>' : ""}</td></tr>`).join("")}
      </table></div></div>
      <div class="row g2" style="margin-top:16px"><div class="card"><h3>Confirmed value vs spend by campaign</h3><div class="b" style="height:240px"><canvas id="cSpend"></canvas></div></div>
      <div class="card"><h3>Change log</h3><div class="b small" style="max-height:240px;overflow:auto">${(state.ext.log || []).slice(0, 30).map((l) => `<div>${esc(l.at.slice(0, 16).replace("T", " "))} · ${esc(l.text)}</div>`).join("") || '<span class="muted">No edits yet.</span>'}</div></div></div>`;
    },
    pipeline(s) {
      const f = window._pf || {};
      let opps = s.opps;
      if (f.campaign) opps = opps.filter((o) => o.campaign === f.campaign);
      if (f.owner) opps = opps.filter((o) => o.owner === f.owner);
      const stages = [...E.STAGES, "lost", "withdrawn"];
      const owners = [...new Set(s.opps.map((o) => o.owner).filter(Boolean))];
      return `<div class="card"><h3>Opportunity pipeline <span class="r flex">
        <select id="pfc"><option value="">All campaigns</option>${s.campaigns.map((c) => `<option ${c.campaign_name === f.campaign ? "selected" : ""}>${esc(c.campaign_name)}</option>`).join("")}</select>
        <select id="pfo"><option value="">All owners</option>${owners.map((o) => `<option ${o === f.owner ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>
        <button class="btn s" id="newOpp">+ Opportunity</button></span></h3>
        <div class="b"><div class="kan">${stages.map((st) => { const os = opps.filter((o) => o.stage === st); return `<div class="col"><h4><span>${st.replace("_", " ")}</span><span>${os.length} · ${inr(os.reduce((a, o) => a + (st === "partner_confirmed" ? o.confirmed_value_inr : o.proposed_value_inr), 0))}</span></h4>
          ${os.sort((a, b) => b.proposed_value_inr - a.proposed_value_inr).map((o) => `<div class="op ${!E.CLOSED.includes(o.stage) && o.days_in_stage > 14 ? "stale" : ""}"><div class="bn">${esc(o.brand_name)}</div><div class="m">${esc(o.campaign)} · ${esc(o.owner || "–")}</div><div class="m">${inr(st === "partner_confirmed" ? o.confirmed_value_inr : o.proposed_value_inr)} · ${o.days_in_stage}d in stage</div>
          <div class="flex" style="margin-top:5px"><select data-opp="${o.opportunity_id}" style="font-size:11px;padding:2px">${stages.map((x) => `<option ${x === o.stage ? "selected" : ""}>${x}</option>`).join("")}</select><button class="btn o s" data-edit="${o.opportunity_id}">Edit</button></div></div>`).join("")}</div>`; }).join("")}</div>
        <div class="small muted" style="margin-top:8px">Moving a card writes a new full-state version to opportunity history, dated the as-of day (${asOf}). Amber edge = no stage change for 14+ days.</div></div></div>`;
    },
    brands(s) {
      const q = (window._bq || "").toLowerCase();
      const qual = s.qual;
      const rows = s.brands.filter((b) => !q || b.brand_name.toLowerCase().includes(q) || (b.industry || "").toLowerCase().includes(q)).slice(0, 200);
      return `<div class="card"><h3>Brands <span class="r flex"><input id="bq" placeholder="Search brand or industry" value="${esc(window._bq || "")}"><button class="btn s" id="newBrand">+ Brand</button><button class="btn o s" id="newInt">+ Log interaction</button></span></h3>
        <div class="b" style="max-height:calc(100vh - 170px);overflow:auto"><table><tr><th>Brand</th><th>Industry</th><th>Owner</th><th>Qualification</th><th class="n">Interactions</th><th>Opportunity</th><th class="n">Value</th></tr>
        ${rows.map((b) => { const o = s.opps.find((x) => x.brand_id === b.brand_id); return `<tr style="cursor:pointer" data-brand="${b.brand_id}"><td><b>${esc(b.brand_name)}</b></td><td>${esc(b.industry)}</td><td>${esc(b.owner_name)}</td><td>${esc((qual[b.brand_id] || {}).qualification_status || "–")}</td><td class="n">${s.interactions.filter((i) => i.brand_id === b.brand_id).length}</td><td>${o ? esc(o.stage) : "–"}</td><td class="n">${o ? inr(o.stage === "partner_confirmed" ? o.confirmed_value_inr : o.proposed_value_inr) : "–"}</td></tr>`; }).join("")}</table></div></div>`;
    },
    tasks(s) {
      const tasks = state.ext.tasks || [];
      const st = ["todo", "in_progress", "blocked", "done"];
      const overdue = (t) => t.status !== "done" && t.due_date && t.due_date < asOf;
      return `<div class="row g4">${st.map((x) => kpiTile(x.replace("_", " "), tasks.filter((t) => t.status === x).length, x === "done" ? "" : `${tasks.filter((t) => t.status === x && overdue(t)).length} overdue vs ${asOf}`, null)).join("")}</div>
        <div class="card"><h3>Tasks & action items<span class="r"><button class="btn s" id="newTask">+ Task</button></span></h3><div class="b" style="overflow:auto"><table>
        <tr><th>ID</th><th>Task</th><th>Owner</th><th>Due</th><th>Priority</th><th>Linked to</th><th>Source</th><th>Status</th><th></th></tr>
        ${tasks.slice().sort((a, b) => (a.status === "done") - (b.status === "done") || String(a.due_date).localeCompare(String(b.due_date))).map((t) => `<tr><td class="small">${esc(t.id)}</td><td><b>${esc(t.title)}</b>${t.description ? `<div class="small muted">${esc(t.description)}</div>` : ""}${t.success_metric ? `<div class="small">Metric: ${esc(t.success_metric)}</div>` : ""}</td>
          <td>${esc(t.owner)}</td><td style="${overdue(t) ? "color:var(--rd);font-weight:700" : ""}">${esc(t.due_date)}</td><td><span class="chip ${t.priority === "high" ? "sev-high" : t.priority === "medium" ? "sev-medium" : "sev-low"}">${esc(t.priority)}</span></td>
          <td class="small">${esc([t.campaign, t.brand].filter(Boolean).join(" · "))}</td><td class="small">${esc(t.source || "manual")}</td>
          <td><select data-tstat="${esc(t.id)}">${st.map((x) => `<option ${x === t.status ? "selected" : ""}>${x}</option>`).join("")}</select></td><td><button class="btn o s" data-tedit="${esc(t.id)}">Edit</button> <button class="btn r s" data-tdel="${esc(t.id)}">✕</button></td></tr>`).join("")}</table></div></div>`;
    },
    collections(s) {
      const conf = s.opps.filter((o) => o.stage === "partner_confirmed");
      const paid = {}; for (const p of s.payments) paid[p.opportunity_id] = (paid[p.opportunity_id] || 0) + Number(p.amount_inr);
      const tot = conf.reduce((a, o) => a + o.confirmed_value_inr, 0), rec = s.payments.reduce((a, p) => a + Number(p.amount_inr), 0);
      return `<div class="row g4">${kpiTile("Confirmed value", inr(tot), `${conf.length} partners`, null)}${kpiTile("Cash received", inr(rec), `${tot ? Math.round((100 * rec) / tot) : 0}% collected`, tot ? rec / tot : null, "var(--gr)")}${kpiTile("Outstanding", inr(tot - rec), `${conf.filter((o) => (paid[o.opportunity_id] || 0) < o.confirmed_value_inr).length} partners with a balance`, null)}${kpiTile("Ledger entries", s.payments.length, `${s.payments.filter((p) => p.simulated).length} simulated`, null)}</div>
        <div class="note" style="margin-bottom:10px">The source data has no bank receipts ("confirmed value is not proof of receipt"). This ledger is app data: entries marked simulated are illustrative and can be cleared.</div>
        <div class="card"><h3>Receivables by partner<span class="r flex"><button class="btn s" id="newPay">+ Record payment</button><button class="btn r s" id="clrSim">Clear simulated entries</button></span></h3><div class="b" style="overflow:auto"><table><tr><th>Partner</th><th>Campaign</th><th>Owner</th><th class="n">Confirmed</th><th class="n">Received</th><th class="n">Outstanding</th><th>Status</th></tr>
        ${conf.map((o) => { const r = paid[o.opportunity_id] || 0, out = o.confirmed_value_inr - r; return `<tr><td><b>${esc(o.brand_name)}</b></td><td>${esc(o.campaign)}</td><td>${esc(o.owner)}</td><td class="n">${inr(o.confirmed_value_inr)}</td><td class="n">${inr(r)}</td><td class="n">${inr(out)}</td><td><span class="chip ${out <= 0 ? "st-scale" : r > 0 ? "st-change" : "st-stop"}">${out <= 0 ? "paid" : r > 0 ? "partial" : "unpaid"}</span></td></tr>`; }).join("")}</table></div></div>`;
    },
    plan(s) {
      const P = window.PLAN || {};
      const th = E.thresholds(s);
      const cls = (x) => (x === "scale" ? "st-scale" : x === "change" ? "st-change" : x === "stop" ? "st-stop" : "st-na");
      return `<div class="row g4">${kpiTile("2025 actual", inr(P.y2025_value), `${P.y2025_deals} partnerships`, null)}${kpiTile("2026 base case (cash)", inr(P.base_cash), `${P.base_deals} deals · ${P.base_mult}× 2025`, null)}${kpiTile("2026 stretch (cash)", inr(P.stretch_cash), `${P.stretch_deals} deals · ${P.stretch_mult}× 2025`, null)}${kpiTile("Sales budget", inr(P.budget), "5 bets, 10-week window", null)}</div>
        <div class="card"><h3>Scale / change / stop thresholds, evaluated on live data</h3><div class="b"><table><tr><th>Bet</th><th>Proxy in data</th><th>Leading metric</th><th class="n">Live value</th><th class="n">n</th><th class="n">Scale if ≥</th><th class="n">Stop if &lt;</th><th>Decision</th></tr>
        ${th.map((r) => `<tr><td><b>${esc(r.bet)}</b></td><td>${esc(r.proxy_campaign)}</td><td>${esc(r.metric)}</td><td class="n">${r.value ?? "–"}</td><td class="n">${r.sample_size}</td><td class="n">${r.scale_if_at_least}</td><td class="n">${r.stop_if_below}</td><td><span class="chip ${cls(r.status)}">${esc(r.status)}</span></td></tr>`).join("")}</table></div></div>
        <div class="card" style="margin-top:16px"><h3>2026 bets (from the strategy deck)</h3><div class="b"><table><tr><th>#</th><th>Bet</th><th class="n">Base ₹</th><th class="n">Stretch ₹</th><th class="n">Budget</th><th>Timeline</th><th>KPI</th></tr>
        ${(P.bets || []).map((b, i) => `<tr><td>${i + 1}</td><td><b>${esc(b.name)}</b><div class="small muted">${esc(b.why)}</div></td><td class="n">${inr(b.base)}</td><td class="n">${inr(b.stretch)}</td><td class="n">${inr(b.budget)}</td><td>${esc(b.timeline)}</td><td class="small">${esc(b.kpi)}</td></tr>`).join("")}</table></div></div>`;
    },
    data(s) {
      const T = state.tables;
      const rows = Object.entries(E.TABLES).filter(([k]) => T[k]).map(([k, m]) => `<tr><td><b>${k}</b></td><td class="n">${T[k].length}</td><td class="n">${new Set(T[k].map((r) => r[m.id])).size}</td><td class="n">${T[k].length - new Set(T[k].map((r) => r[m.id])).size}</td></tr>`).join("");
      return `<div class="row g2"><div class="card"><h3>Source tables</h3><div class="b"><table><tr><th>Table</th><th class="n">Raw rows</th><th class="n">Unique IDs</th><th class="n">Duplicates removed</th></tr>${rows}</table></div></div>
        <div class="card"><h3>Data controls</h3><div class="b"><p class="small muted">All edits persist in this browser (localStorage). Export to back up or move to another machine; reset to restore the original RISA dataset.</p>
        <div class="flex" style="margin-top:10px"><button class="btn" id="exp">Export JSON</button><label class="btn o">Import JSON<input type="file" id="imp" accept=".json" hidden></label><button class="btn r" id="rst">Reset to original data</button></div>
        <p class="small" style="margin-top:12px"><b>Rules applied:</b> duplicate stable IDs from import retries are removed; each history uses its latest version on or before the as-of day (IST); planned dates are plans, not outcomes; confirmed value ≠ cash received; activations ≠ causal uplift.</p></div></div></div>`;
    },
  };

  const AFTER = {
    overview(s, m) {
      const w = E.weekly(s), goal = s.target ? s.target.confirmed_partnerships_goal : null;
      chart($("#cTrend"), { data: { labels: w.map((x) => x.week_start.slice(5)), datasets: [
        { type: "bar", label: "Outreach sent", data: w.map((x) => x.outreach_sent), backgroundColor: "#CBD5E1", yAxisID: "y1" },
        { type: "line", label: "Cumulative partnerships", data: w.map((x) => x.cumulative_partnerships), borderColor: "#2B579A", backgroundColor: "#2B579A", tension: 0.2, yAxisID: "y" },
        ...(goal ? [{ type: "line", label: "Goal", data: w.map(() => goal), borderColor: "#E8833A", borderDash: [5, 4], pointRadius: 0, yAxisID: "y" }] : []) ] },
        options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } }, scales: { y: { beginAtZero: true, title: { display: true, text: "partnerships" } }, y1: { position: "right", grid: { display: false }, beginAtZero: true, title: { display: true, text: "outreach" } } } } });
      const f = E.funnel(s)[0] || {};
      const st = [["Targeted", f.brands_targeted], ["Responded", f.brands_responded], ["Meeting held", f.brands_meeting_held], ["Qualified", f.brands_qualified], ["Opportunities", f.opportunities], ["Proposals", f.proposals], ["Confirmed", f.confirmed]];
      chart($("#cFunnel"), { type: "bar", data: { labels: st.map((x) => x[0]), datasets: [{ data: st.map((x) => x[1] || 0), backgroundColor: ["#0B1F3A", "#1E3A66", "#2B579A", "#4A74B8", "#7397CF", "#A2BBE2", "#E8833A"] }] },
        options: { indexAxis: "y", maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: (c) => (c.dataIndex ? `${Math.round((100 * st[c.dataIndex][1]) / (st[c.dataIndex - 1][1] || 1))}% of previous stage` : "") } } } } });
      const ct = E.campaignTable(s);
      chart($("#cScatter"), { type: "bubble", data: { datasets: ct.map((c, i) => ({ label: c.campaign, data: [{ x: c.brands_targeted || 0, y: c.proposal_to_win_pct || 0, r: 5 + Math.sqrt((c.confirmed_value_inr || 0) / 8000) }], backgroundColor: ["#94A3B8", "#15803D", "#64748B", "#2B579A", "#E8833A", "#CBD5E1"][i % 6] + "CC" })) },
        options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } }, scales: { x: { title: { display: true, text: "brands targeted" } }, y: { title: { display: true, text: "proposal → win %" }, min: -5, max: 110 } } } });
    },
    funnel(s, m) {
      $("#fby").onchange = (e) => { window._fby = e.target.value; render(); };
      const by = window._fby || "campaign", stages = [...E.STAGES, "lost", "withdrawn"];
      const groups = [...new Set(s.opps.map((o) => ({ campaign: o.campaign, owner: o.owner, industry: o.industry, channel: (s.campaigns.find((c) => c.campaign_name === o.campaign) || {}).channel })[by] || "(none)"))];
      const colors = ["#CBD5E1", "#94A3B8", "#7397CF", "#2B579A", "#15803D", "#B91C1C", "#F87171"];
      chart($("#cStage"), { type: "bar", data: { labels: groups, datasets: stages.map((st, i) => ({ label: st, data: groups.map((g) => s.opps.filter((o) => o.stage === st && (({ campaign: o.campaign, owner: o.owner, industry: o.industry, channel: (s.campaigns.find((c) => c.campaign_name === o.campaign) || {}).channel })[by] || "(none)") === g).length), backgroundColor: colors[i] })) },
        options: { maintainAspectRatio: false, indexAxis: "y", scales: { x: { stacked: true }, y: { stacked: true } }, plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } } } });
    },
    campaigns(s, m) {
      m.querySelectorAll("button[data-save]").forEach((b) => (b.onclick = () => {
        const tr = b.closest("tr"), id = tr.dataset.id, note = tr.nextElementSibling.querySelector("[data-f=note]");
        const e = (state.ext.campaigns[id] = state.ext.campaigns[id] || {});
        const before = JSON.stringify(e);
        e.status = tr.querySelector("[data-f=status]").value; e.budget_inr = +tr.querySelector("[data-f=budget_inr]").value || 0; e.spend_inr = +tr.querySelector("[data-f=spend_inr]").value || 0; e.note = note.value;
        if (JSON.stringify(e) !== before) { e.simulated = false; logChange(`Campaign ${id} updated: status ${e.status}, budget ₹${e.budget_inr}, spend ₹${e.spend_inr}`); }
        save("Campaign saved");
      }));
      const ct = E.campaignTable(s);
      chart($("#cSpend"), { type: "bar", data: { labels: ct.map((c) => c.campaign), datasets: [{ label: "Confirmed value ₹", data: ct.map((c) => c.confirmed_value_inr || 0), backgroundColor: "#2B579A" }, { label: "Spend ₹ (×10 for scale)", data: ct.map((c) => (c.spend_inr || 0) * 10), backgroundColor: "#E8833A" }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } } });
    },
    pipeline(s, m) {
      $("#pfc").onchange = (e) => { window._pf = { ...(window._pf || {}), campaign: e.target.value }; render(); };
      $("#pfo").onchange = (e) => { window._pf = { ...(window._pf || {}), owner: e.target.value }; render(); };
      m.querySelectorAll("select[data-opp]").forEach((sel) => (sel.onchange = () => moveOpp(s, sel.dataset.opp, sel.value)));
      m.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => editOpp(s, b.dataset.edit)));
      $("#newOpp").onclick = () => newOpp(s);
    },
    brands(s, m) {
      const bq = $("#bq"); bq.oninput = () => { window._bq = bq.value; clearTimeout(bq._t); bq._t = setTimeout(() => { render(); const x = $("#bq"); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
      m.querySelectorAll("[data-brand]").forEach((tr) => (tr.onclick = () => brandDrawer(s, tr.dataset.brand)));
      $("#newBrand").onclick = () => newBrand(); $("#newInt").onclick = () => newInteraction(s);
    },
    tasks(s, m) {
      $("#newTask").onclick = () => taskForm({});
      m.querySelectorAll("[data-tstat]").forEach((sel) => (sel.onchange = () => { const t = state.ext.tasks.find((x) => x.id === sel.dataset.tstat); t.status = sel.value; logChange(`Task ${t.id} → ${t.status}`); save("Task updated"); }));
      m.querySelectorAll("[data-tedit]").forEach((b) => (b.onclick = () => taskForm(state.ext.tasks.find((x) => x.id === b.dataset.tedit))));
      m.querySelectorAll("[data-tdel]").forEach((b) => (b.onclick = () => { if (confirm("Delete this task?")) { state.ext.tasks = state.ext.tasks.filter((x) => x.id !== b.dataset.tdel); logChange(`Task ${b.dataset.tdel} deleted`); save("Task deleted"); } }));
    },
    collections(s, m) {
      $("#clrSim").onclick = () => { if (confirm("Remove all simulated ledger entries?")) { state.ext.payments = state.ext.payments.filter((p) => !p.simulated); logChange("Simulated payments cleared"); save("Simulated entries cleared"); } };
      $("#newPay").onclick = () => {
        const conf = s.opps.filter((o) => o.stage === "partner_confirmed");
        modal(`<h2>Record payment received</h2><div class="fg"><label>Partner</label><select id="pp">${conf.map((o) => `<option value="${o.opportunity_id}">${esc(o.brand_name)}</option>`).join("")}</select><label>Amount ₹</label><input id="pa" type="number"><label>Received on</label><input id="pd" type="date" value="${asOf}"><label>Type</label><select id="pk"><option>advance</option><option>balance</option><option>full</option></select></div><div class="flex"><button class="btn" id="ps">Save</button><button class="btn o" onclick="document.getElementById('modal').classList.remove('on')">Cancel</button></div>`, (b) => {
          $("#ps", b).onclick = () => { const o = conf.find((x) => x.opportunity_id === $("#pp", b).value); const a = +$("#pa", b).value; if (!o || !(a > 0)) return alert("Pick a partner and a positive amount."); state.ext.payments.push({ id: nextId("P"), opportunity_id: o.opportunity_id, brand_name: o.brand_name, amount_inr: a, kind: $("#pk", b).value, received_at: $("#pd", b).value + "T12:00:00+05:30", simulated: false }); logChange(`Payment ₹${a} recorded for ${o.brand_name}`); closeModal(); save("Payment recorded"); };
        });
      };
    },
    data(s, m) {
      $("#exp").onclick = () => { const blob = new Blob([JSON.stringify(state)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sponsor-growth-center-data.json"; a.click(); };
      $("#imp").onchange = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { const j = JSON.parse(t); if (!j.tables || !j.ext) throw new Error("Not an export from this app"); state = j; save("Data imported"); } catch (err) { alert("Import failed: " + err.message); } }); };
      $("#rst").onclick = () => { if (confirm("Restore the original RISA dataset? All edits, tasks and ledger entries will be replaced.")) { state = freshState(); window.Copilot.reset(); save("Original data restored"); } };
    },
  };

  // ---------- management actions ----------
  function addHistory(o, stage, proposed, confirmed) {
    state.tables.opp_history.push({ opportunity_name: o.opportunity_name, brand_name: o.brand_name, stage, proposed_value_inr: proposed, confirmed_value_inr: confirmed, owner_name: o.owner, effective_at: stamp(), history_id: nextId("UH"), opportunity_id: o.opportunity_id, brand_id: o.brand_id, owner_id: null });
  }
  function moveOpp(s, id, stage) {
    const o = s.opps.find((x) => x.opportunity_id === id);
    const conf = stage === "partner_confirmed" ? o.confirmed_value_inr || o.proposed_value_inr : 0;
    addHistory(o, stage, o.proposed_value_inr, conf);
    logChange(`${o.brand_name}: ${o.stage} → ${stage} (as of ${asOf})`);
    save(`${o.brand_name} moved to ${stage}`);
  }
  function editOpp(s, id) {
    const o = s.opps.find((x) => x.opportunity_id === id);
    const owners = [...new Set(s.opps.map((x) => x.owner).filter(Boolean))];
    modal(`<h2>${esc(o.brand_name)}</h2><div class="fg"><label>Stage</label><select id="es">${[...E.STAGES, "lost", "withdrawn"].map((x) => `<option ${x === o.stage ? "selected" : ""}>${x}</option>`).join("")}</select>
      <label>Proposed ₹</label><input id="ep" type="number" value="${o.proposed_value_inr}"><label>Confirmed ₹</label><input id="ec" type="number" value="${o.confirmed_value_inr}"><label>Owner</label><select id="eo">${owners.map((x) => `<option ${x === o.owner ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
      <div class="small muted">Saves a new opportunity-history version dated ${asOf}.</div><div class="flex" style="margin-top:10px"><button class="btn" id="esv">Save</button><button class="btn o" onclick="document.getElementById('modal').classList.remove('on')">Cancel</button></div>`, (b) => {
      $("#esv", b).onclick = () => { o.owner = $("#eo", b).value; const st = $("#es", b).value; addHistory(o, st, +$("#ep", b).value || 0, st === "partner_confirmed" ? +$("#ec", b).value || +$("#ep", b).value || 0 : 0); logChange(`${o.brand_name} edited: ${st}, proposed ₹${$("#ep", b).value}`); closeModal(); save("Opportunity updated"); };
    });
  }
  function newOpp(s) {
    modal(`<h2>New opportunity</h2><div class="fg"><label>Brand</label><select id="nb">${s.brands.map((b) => `<option value="${b.brand_id}">${esc(b.brand_name)}</option>`).join("")}</select><label>Campaign</label><select id="nc">${s.campaigns.map((c) => `<option value="${c.sponsor_campaign_id}">${esc(c.campaign_name)}</option>`).join("")}</select><label>Owner</label><input id="no" value="Riya Kapoor"><label>Proposed ₹</label><input id="nv" type="number" value="100000"><label>Support</label><select id="nt"><option>cash</option><option>in_kind</option></select></div><div class="flex"><button class="btn" id="ns">Create</button></div>`, (b) => {
      $("#ns", b).onclick = () => { const br = s.brands.find((x) => x.brand_id === $("#nb", b).value), c = s.campaigns.find((x) => x.sponsor_campaign_id === $("#nc", b).value); const id = nextId("UO");
        const o = { opportunity_name: br.brand_name + " festival partnership", brand_name: br.brand_name, primary_contact_name: "", originating_campaign_name: c.campaign_name, support_type: $("#nt", b).value, created_at: stamp(), opportunity_id: id, brand_id: br.brand_id, primary_contact_id: null, sponsor_campaign_id: c.sponsor_campaign_id };
        state.tables.opportunities.push(o); addHistory({ ...o, owner: $("#no", b).value }, "prospecting", +$("#nv", b).value || 0, 0); logChange(`New opportunity ${br.brand_name} via ${c.campaign_name}`); closeModal(); save("Opportunity created"); };
    });
  }
  function newBrand() {
    modal(`<h2>New brand</h2><div class="fg"><label>Name</label><input id="bn"><label>Industry</label><input id="bi" value="Food and beverage"><label>Owner</label><input id="bo" value="Riya Kapoor"></div><div class="flex"><button class="btn" id="bs">Create</button></div>`, (b) => {
      $("#bs", b).onclick = () => { const n = $("#bn", b).value.trim(); if (!n) return; const id = nextId("UA"); state.tables.brands.push({ brand_name: n, industry: $("#bi", b).value, owner_name: $("#bo", b).value, created_at: stamp(), brand_id: id, owner_id: null }); state.tables.qualification.push({ brand_name: n, qualification_status: "unreviewed", reason: "Added in the Growth Center.", source_campaign_name: null, effective_at: stamp(), history_id: nextId("UQ"), brand_id: id, sponsor_campaign_id: null }); logChange(`Brand ${n} added`); closeModal(); save("Brand added"); };
    });
  }
  function newInteraction(s) {
    const ev = ["outreach_sent", "delivered", "replied", "meeting_booked", "meeting_held", "introduction_received", "web_inbound", "opt_out"];
    const oc = ["sent", "delivered", "positive", "neutral", "not_interested", "scheduled", "attended", "introduced", "interest_submitted", "do_not_contact"];
    modal(`<h2>Log interaction</h2><div class="fg"><label>Brand</label><select id="ib">${s.brands.map((b) => `<option value="${b.brand_id}">${esc(b.brand_name)}</option>`).join("")}</select><label>Campaign</label><select id="ic">${s.campaigns.map((c) => `<option value="${c.sponsor_campaign_id}">${esc(c.campaign_name)}</option>`).join("")}</select><label>Event</label><select id="ie">${ev.map((x) => `<option>${x}</option>`).join("")}</select><label>Outcome</label><select id="io">${oc.map((x) => `<option>${x}</option>`).join("")}</select><label>Summary</label><input id="is"></div><div class="flex"><button class="btn" id="isv">Save</button></div>`, (b) => {
      $("#isv", b).onclick = () => { const br = s.brands.find((x) => x.brand_id === $("#ib", b).value), c = s.campaigns.find((x) => x.sponsor_campaign_id === $("#ic", b).value);
        state.tables.interactions.push({ brand_name: br.brand_name, contact_name: "", campaign_name: c.campaign_name, channel: c.channel, event_type: $("#ie", b).value, outcome: $("#io", b).value, summary: $("#is", b).value, occurred_at: stamp(), interaction_id: nextId("UI"), attempt_id: null, origin_interaction_id: null, brand_id: br.brand_id, contact_id: null, sponsor_campaign_id: c.sponsor_campaign_id, owner_id: null });
        logChange(`Interaction ${$("#ie", b).value} logged for ${br.brand_name}`); closeModal(); save("Interaction logged"); };
    });
  }
  function brandDrawer(s, id) {
    const r = window.Copilot.RUN.get_brand({ brand: id, as_of: asOf });
    const b = s.brands.find((x) => x.brand_id === id) || { brand_name: id };
    modal(`<h2>${esc(b.brand_name)} <span class="small muted">${esc(b.industry || "")} · owner ${esc(b.owner_name || "")}</span></h2>
      <div class="small"><b>Contacts:</b> ${(r.contacts || []).map((c) => `${esc(c.contact_name)} (${esc(c.job_title)})`).join(", ") || "–"}</div>
      <div class="small" style="margin-top:4px"><b>Opportunity:</b> ${(r.opportunities || []).map((o) => `${esc(o.stage)} · ${inr(o.proposed_value_inr)} · ${esc(o.campaign)}`).join("; ") || "–"}</div>
      <h3 style="font-size:12px;margin:10px 0 4px">Timeline</h3><div class="tl">${(r.interactions || []).map((i) => `<div>${esc(i.at.slice(0, 10))} · <b>${esc(i.event)}</b> (${esc(i.outcome)}) · ${esc(i.campaign)}</div>`).join("") || "<div>No interactions.</div>"}
      ${(r.qualification_history || []).map((q) => `<div>${esc(q.effective_at.slice(0, 10))} · qualification <b>${esc(q.qualification_status)}</b>: ${esc(q.reason)}</div>`).join("")}</div>
      <div class="flex" style="margin-top:10px"><button class="btn o" onclick="document.getElementById('modal').classList.remove('on')">Close</button></div>`);
  }
  function taskForm(t) {
    const isNew = !t.id;
    modal(`<h2>${isNew ? "New task" : "Edit task " + esc(t.id)}</h2><div class="fg"><label>Title</label><input id="tt" value="${esc(t.title || "")}"><label>Description</label><textarea id="td" rows="2">${esc(t.description || "")}</textarea><label>Owner</label><input id="to" value="${esc(t.owner || "")}"><label>Due</label><input id="tu" type="date" value="${esc(t.due_date || asOf)}"><label>Priority</label><select id="tp">${["high", "medium", "low"].map((x) => `<option ${x === (t.priority || "medium") ? "selected" : ""}>${x}</option>`).join("")}</select><label>Campaign</label><input id="tc" value="${esc(t.campaign || "")}"><label>Brand</label><input id="tb" value="${esc(t.brand || "")}"><label>Success metric</label><input id="tm" value="${esc(t.success_metric || "")}"></div><div class="flex"><button class="btn" id="tsv">Save</button></div>`, (b) => {
      $("#tsv", b).onclick = () => {
        const v = { title: $("#tt", b).value.trim(), description: $("#td", b).value, owner: $("#to", b).value, due_date: $("#tu", b).value, priority: $("#tp", b).value, campaign: $("#tc", b).value, brand: $("#tb", b).value, success_metric: $("#tm", b).value };
        if (!v.title) return alert("Title is required");
        if (isNew) state.ext.tasks.push({ id: nextId("T-"), status: "todo", source: t.source || "manual", created_at: asOf, ...v });
        else Object.assign(state.ext.tasks.find((x) => x.id === t.id), v);
        logChange(`Task ${isNew ? "created" : "edited"}: ${v.title}`); closeModal(); save("Task saved");
      };
    });
  }

  // ---------- copilot UI ----------
  const pending = {};
  function queueProposal(p) {
    const id = "PR" + (Object.keys(pending).length + 1) + "-" + Date.now().toString(36).slice(-4);
    pending[id] = p;
    setTimeout(() => renderProposal(id, p), 0);
    return { status: "pending_user_confirmation", proposal_id: id, message: "A confirmation card is shown to the user. Nothing has changed yet." };
  }
  function renderProposal(id, p) {
    const d = p.payload;
    const body = p.kind === "task" ? `<b>${esc(d.title)}</b><div class="small">${esc(d.description || "")}</div><div class="small muted">Owner ${esc(d.owner)} · due ${esc(d.due_date)} · ${esc(d.priority)}${d.campaign ? " · " + esc(d.campaign) : ""}${d.success_metric ? " · metric: " + esc(d.success_metric) : ""}</div>`
      : `<b>${esc(d.campaign)}</b><div class="small">${d.status ? "status → " + esc(d.status) : ""} ${d.budget_inr != null ? "· budget → ₹" + esc(d.budget_inr) : ""} ${d.note ? "· note: " + esc(d.note) : ""}</div>`;
    const el = document.createElement("div");
    el.className = "prop"; el.innerHTML = `<div class="k">Proposed ${p.kind === "task" ? "task" : "campaign change"} · needs your confirmation</div>${body}<div class="flex" style="margin-top:7px"><button class="btn s" data-ok>Confirm</button><button class="btn o s" data-no>Dismiss</button></div>`;
    $("#msgs").appendChild(el); $("#msgs").scrollTop = 1e9;
    el.querySelector("[data-ok]").onclick = () => {
      let msg;
      if (p.kind === "task") { const tid = nextId("T-"); state.ext.tasks.push({ id: tid, status: "todo", source: "ai copilot", created_at: asOf, description: "", campaign: "", brand: "", success_metric: "", ...d }); msg = `User confirmed proposal ${id}: task ${tid} "${d.title}" was created.`; logChange(`AI task ${tid} created: ${d.title}`); }
      else { const e = (state.ext.campaigns[d.id] = state.ext.campaigns[d.id] || {}); if (d.status) e.status = d.status; if (d.budget_inr != null) e.budget_inr = d.budget_inr; if (d.note) e.note = d.note; e.simulated = false; msg = `User confirmed proposal ${id}: campaign ${d.campaign} updated.`; logChange(`AI change applied to ${d.campaign}`); }
      window.Copilot.note(msg); el.innerHTML = `<div class="k" style="color:var(--gr)">Applied</div>${body}`; save("Applied from copilot");
    };
    el.querySelector("[data-no]").onclick = () => { window.Copilot.note(`User dismissed proposal ${id}.`); el.innerHTML = `<div class="k" style="color:var(--sub)">Dismissed</div>${body}`; };
  }
  function md(text) {
    let h = esc(text);
    h = h.replace(/^\|(.+)\|\s*\n\|[-:| ]+\|\s*\n((?:\|.*\|\s*\n?)+)/gm, (m, head, body) => `<table><tr>${head.split("|").map((c) => `<th>${c.trim()}</th>`).join("")}</tr>${body.trim().split("\n").map((r) => `<tr>${r.replace(/^\||\|$/g, "").split("|").map((c) => `<td>${c.trim()}</td>`).join("")}</tr>`).join("")}</table>`);
    h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
    h = h.replace(/(^|\n)[*-] (.+)/g, "$1<li>$2</li>").replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>");
    h = h.replace(/^### (.+)$/gm, "<b>$1</b>").replace(/^## (.+)$/gm, "<b>$1</b>");
    return h.split(/\n{2,}/).map((p) => (/^<(table|ul)/.test(p.trim()) ? p : `<p>${p.replace(/\n/g, "<br>")}</p>`)).join("");
  }
  function addMsg(cls, html) { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; $("#msgs").appendChild(d); $("#msgs").scrollTop = 1e9; return d; }
  const SUGG = ["Which campaigns should we scale, change or stop?", "Why are we behind the partnership goal?", "Which open deals are stalled and who owns them?", "How much cash is still uncollected and from whom?", "Did activations increase attendance?"];
  $("#sugg").innerHTML = SUGG.map((s) => `<button>${esc(s)}</button>`).join("");
  $("#sugg").querySelectorAll("button").forEach((b) => (b.onclick = () => { $("#q").value = b.textContent; send(); }));
  function welcome() {
    $("#msgs").innerHTML = "";
    addMsg("a", window.Copilot.getKey() ? `Hi. I analyse this app's live sponsor data as of <b>${esc(asOf)}</b> (move the slider to change it). Ask me what's working, what's stuck, and what to do next. I can draft tasks for you to confirm.` : `To turn me on, add a free Gemini API key in <b>AI settings</b> (top right). Get one at aistudio.google.com/apikey. It's stored only in this browser.`);
  }
  let busy = false;
  async function send() {
    const q = $("#q").value.trim(); if (!q || busy) return;
    if (!window.Copilot.getKey()) { openSettings(); return; }
    busy = true; $("#q").value = ""; addMsg("u", esc(q));
    const steps = document.createElement("div"); steps.className = "steps"; $("#msgs").appendChild(steps);
    const thinking = addMsg("a", "<span class='muted'>Analysing…</span>");
    try {
      const ans = await window.Copilot.ask(q, (name, args) => { steps.textContent += (steps.textContent ? "  ·  " : "tools: ") + name + (args && Object.keys(args).length ? "(" + Object.entries(args).map(([k, v]) => `${k}=${typeof v === "object" ? "…" : v}`).join(", ") + ")" : "()"); });
      thinking.innerHTML = md(ans);
    } catch (e) {
      thinking.innerHTML = e.message === "NO_KEY" ? "Add a Gemini API key in AI settings first." : `<span style="color:var(--rd)">AI error: ${esc(e.message)}</span>`;
    }
    $("#msgs").scrollTop = 1e9; busy = false;
  }
  $("#send").onclick = send;
  $("#q").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
  $("#btnClear").onclick = () => { window.Copilot.reset(); welcome(); };
  function openSettings() {
    modal(`<h2>AI settings</h2><p class="small muted">The copilot uses Google Gemini with function calling over this app's data. The key is stored only in this browser (localStorage).</p><div class="fg"><label>Gemini API key</label><input id="gk" type="password" value="${esc(localStorage.getItem("sgc_gemini_key") || "")}" placeholder="AIza…"><label>Model</label><input id="gm" value="${esc(window.Copilot.getModel())}"></div><p class="small">Free key: <b>aistudio.google.com/apikey</b>. Default model: gemini-3.1-flash-lite.</p><div class="flex" style="margin-top:10px"><button class="btn" id="gsv">Save</button><button class="btn o" onclick="document.getElementById('modal').classList.remove('on')">Cancel</button></div>`, (b) => {
      $("#gsv", b).onclick = () => { localStorage.setItem("sgc_gemini_key", $("#gk", b).value.trim()); localStorage.setItem("sgc_gemini_model", $("#gm", b).value.trim() || "gemini-3.1-flash-lite"); closeModal(); welcome(); toast("AI settings saved"); };
    });
  }
  $("#btnSettings").onclick = openSettings;

  window.App = { get state() { return state; }, get asOf() { return asOf; }, queueProposal, save, render };
  setAsOf(asOf);
  welcome();
})();
