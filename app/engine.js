// Sponsor Growth Center: analytics engine. Pure functions over the current state (source data + user edits).
// Every dashboard number and every chatbot tool goes through this file, so the UI and the AI always agree.
(function () {
  const STAGES = ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed"];
  const CLOSED = ["partner_confirmed", "lost", "withdrawn"];
  const STAGE_FACTOR = { prospecting: 0.4, contacted: 0.55, proposal_sent: 0.75, negotiating: 0.9, partner_confirmed: 1, lost: 0, withdrawn: 0 };
  const RESPONSE_EVENTS = ["replied", "introduction_received", "web_inbound", "meeting_booked", "meeting_held"];
  const TOUCH_EVENTS = ["outreach_sent", "introduction_received", "web_inbound"];
  const DAY = 86400000;

  const t = (s) => (s ? Date.parse(s) : NaN);
  const endOfDayIST = (d) => Date.parse(d + "T23:59:59.999+05:30");
  const istDate = (ms) => new Date(ms + 5.5 * 3600000).toISOString().slice(0, 10);
  const round = (x, n = 1) => (x == null || isNaN(x) ? null : Math.round(x * 10 ** n) / 10 ** n);
  const pct = (a, b) => (b ? round((100 * a) / b, 1) : null);

  function dedupe(rows, idField) {
    const seen = new Map();
    for (const r of rows || []) seen.set(idField ? r[idField] : JSON.stringify(r), r);
    return [...seen.values()];
  }

  // Snapshot of the state as of the end of a selected IST day. Later records never leak into earlier snapshots.
  function snapshot(state, asOfDate) {
    const asOf = endOfDayIST(asOfDate);
    const T = state.tables;
    const brands = dedupe(T.brands, "brand_id").filter((b) => !(t(b.created_at) > asOf));
    const brandById = Object.fromEntries(brands.map((b) => [b.brand_id, b]));
    const contacts = dedupe(T.contacts, "contact_id").filter((c) => !(t(c.created_at) > asOf));
    const campaigns = dedupe(T.campaigns, "sponsor_campaign_id");
    const interactionsRaw = T.interactions || [];
    const interactions = dedupe(interactionsRaw, "interaction_id").filter((i) => t(i.occurred_at) <= asOf);
    const qualHist = dedupe(T.qualification, "history_id").filter((q) => t(q.effective_at) <= asOf);
    const qual = latestBy(qualHist, "brand_id", "effective_at");
    const opps = dedupe(T.opportunities, "opportunity_id").filter((o) => t(o.created_at) <= asOf);
    const ohHist = dedupe(T.opp_history, "history_id").filter((h) => t(h.effective_at) <= asOf);
    const oppLatest = latestBy(ohHist, "opportunity_id", "effective_at");
    const reached = {};
    for (const h of ohHist) (reached[h.opportunity_id] = reached[h.opportunity_id] || new Set()).add(h.stage);
    const oppRows = opps.map((o) => {
      const h = oppLatest[o.opportunity_id] || {};
      const stage = h.stage || "prospecting";
      const hist = ohHist.filter((x) => x.opportunity_id === o.opportunity_id).sort((a, b) => t(a.effective_at) - t(b.effective_at));
      const lastChange = hist.length ? t(hist[hist.length - 1].effective_at) : t(o.created_at);
      const r = reached[o.opportunity_id] || new Set([stage]);
      return {
        opportunity_id: o.opportunity_id, opportunity_name: o.opportunity_name, brand_id: o.brand_id, brand_name: o.brand_name,
        industry: (brandById[o.brand_id] || {}).industry || null, campaign: o.originating_campaign_name, sponsor_campaign_id: o.sponsor_campaign_id,
        support_type: o.support_type, owner: h.owner_name || null, stage, proposed_value_inr: Number(h.proposed_value_inr || 0),
        confirmed_value_inr: Number(h.confirmed_value_inr || 0), created_at: o.created_at, stage_since: istDate(lastChange),
        days_in_stage: Math.floor((asOf - lastChange) / DAY), reached_proposal: ["proposal_sent", "negotiating", "partner_confirmed"].some((s) => r.has(s)) || ["proposal_sent", "negotiating", "partner_confirmed"].includes(stage),
        primary_contact: o.primary_contact_name,
      };
    });
    const targetsAll = (T.targets || []).filter((x) => t(x.effective_at) <= asOf).sort((a, b) => t(a.effective_at) - t(b.effective_at));
    const target = targetsAll[targetsAll.length - 1] || null;
    const payments = (state.ext.payments || []).filter((p) => t(p.received_at) <= asOf);
    const event = (T.event || [])[0] || {};
    return { asOfDate, asOf, brands, brandById, contacts, campaigns, interactions, interactionsRawCount: interactionsRaw.length, qualHist, qual, opps: oppRows, ohHist, target, targetsAll, payments, event, state };
  }

  function latestBy(rows, key, timeField) {
    const out = {};
    for (const r of rows) {
      const k = r[key];
      if (!out[k] || t(r[timeField]) > t(out[k][timeField]) || (t(r[timeField]) === t(out[k][timeField]) && String(r.history_id) > String(out[k].history_id))) out[k] = r;
    }
    return out;
  }

  // Historical win probability per campaign (Laplace-smoothed over closed opportunities) x stage progress factor.
  function winRates(snap) {
    const byC = {};
    for (const o of snap.opps) {
      const c = (byC[o.campaign] = byC[o.campaign] || { won: 0, closed: 0 });
      if (CLOSED.includes(o.stage)) { c.closed++; if (o.stage === "partner_confirmed") c.won++; }
    }
    const out = {};
    for (const [k, v] of Object.entries(byC)) out[k] = { won: v.won, closed: v.closed, win_rate: round((v.won + 1) / (v.closed + 2), 3) };
    return out;
  }

  function groupKey(o, by, snap) {
    if (by === "campaign") return o.campaign || "(none)";
    if (by === "owner") return o.owner || "(unassigned)";
    if (by === "industry") return o.industry || "(unknown)";
    if (by === "channel") { const c = snap.campaigns.find((x) => x.campaign_name === o.campaign); return c ? c.channel : "(unknown)"; }
    return "All";
  }

  function brandAttr(snap, brandId, by, campaignName) {
    if (by === "campaign") return campaignName;
    if (by === "industry") return (snap.brandById[brandId] || {}).industry || "(unknown)";
    if (by === "owner") return (snap.brandById[brandId] || {}).owner_name || "(unassigned)";
    if (by === "channel") { const c = snap.campaigns.find((x) => x.campaign_name === campaignName); return c ? c.channel : "(unknown)"; }
    return "All";
  }

  // Full sponsor funnel: targeted brands -> responded -> meeting held -> qualified -> opportunity -> proposal -> confirmed -> value -> cash.
  function funnel(snap, by = "none", filter = {}) {
    const groups = {};
    const g = (k) => (groups[k] = groups[k] || { group: k, targeted: new Set(), responded: new Set(), positive: new Set(), meetings: new Set(), opted_out: new Set(), qualified: new Set(), outreach_sent: 0, opportunities: 0, proposals: 0, confirmed: 0, lost: 0, confirmed_value_inr: 0, open_pipeline_inr: 0, cash_received_inr: 0 });
    const keep = (row) => Object.entries(filter).every(([k, v]) => !v || String(row[k] || "").toLowerCase() === String(v).toLowerCase());
    for (const i of snap.interactions) {
      const row = { campaign: i.campaign_name, owner: (snap.brandById[i.brand_id] || {}).owner_name, industry: (snap.brandById[i.brand_id] || {}).industry };
      if (!keep(row)) continue;
      const G = g(brandAttr(snap, i.brand_id, by, i.campaign_name));
      if (TOUCH_EVENTS.includes(i.event_type)) G.targeted.add(i.brand_id);
      if (i.event_type === "outreach_sent") G.outreach_sent++;
      if (RESPONSE_EVENTS.includes(i.event_type)) G.responded.add(i.brand_id);
      if (i.outcome === "positive" || i.outcome === "interest_submitted" || i.outcome === "introduced") G.positive.add(i.brand_id);
      if (i.event_type === "meeting_held") G.meetings.add(i.brand_id);
      if (i.event_type === "opt_out") G.opted_out.add(i.brand_id);
    }
    for (const q of Object.values(snap.qual)) {
      if (q.qualification_status !== "qualified") continue;
      const camp = q.source_campaign_name || null;
      const row = { campaign: camp, owner: (snap.brandById[q.brand_id] || {}).owner_name, industry: (snap.brandById[q.brand_id] || {}).industry };
      if (!keep(row)) continue;
      g(brandAttr(snap, q.brand_id, by, camp || "(no campaign)")).qualified.add(q.brand_id);
    }
    const paidByOpp = {};
    for (const p of snap.payments) paidByOpp[p.opportunity_id] = (paidByOpp[p.opportunity_id] || 0) + Number(p.amount_inr || 0);
    for (const o of snap.opps) {
      if (!keep({ campaign: o.campaign, owner: o.owner, industry: o.industry })) continue;
      const G = g(groupKey(o, by, snap));
      G.opportunities++;
      if (o.reached_proposal) G.proposals++;
      if (o.stage === "partner_confirmed") { G.confirmed++; G.confirmed_value_inr += o.confirmed_value_inr; }
      if (o.stage === "lost" || o.stage === "withdrawn") G.lost++;
      if (!CLOSED.includes(o.stage)) G.open_pipeline_inr += o.proposed_value_inr;
      G.cash_received_inr += paidByOpp[o.opportunity_id] || 0;
    }
    return Object.values(groups).map((G) => {
      const n = (s) => s.size;
      return {
        group: G.group, brands_targeted: n(G.targeted), outreach_sent: G.outreach_sent, brands_responded: n(G.responded), brands_positive: n(G.positive),
        brands_meeting_held: n(G.meetings), brands_opted_out: n(G.opted_out), brands_qualified: n(G.qualified), opportunities: G.opportunities,
        proposals: G.proposals, confirmed: G.confirmed, lost_or_withdrawn: G.lost, confirmed_value_inr: G.confirmed_value_inr,
        open_pipeline_inr: G.open_pipeline_inr, cash_received_inr: G.cash_received_inr,
        response_rate_pct: pct(n(G.responded), n(G.targeted)), meeting_rate_pct: pct(n(G.meetings), n(G.responded)),
        proposal_to_win_pct: pct(G.confirmed, G.proposals), opp_to_win_pct: pct(G.confirmed, G.opportunities),
        avg_deal_inr: G.confirmed ? Math.round(G.confirmed_value_inr / G.confirmed) : null,
      };
    }).sort((a, b) => b.confirmed_value_inr - a.confirmed_value_inr || b.brands_targeted - a.brands_targeted);
  }

  function campaignTable(snap) {
    const f = Object.fromEntries(funnel(snap, "campaign").map((r) => [r.group, r]));
    const wr = winRates(snap);
    const ext = snap.state.ext.campaigns || {};
    return snap.campaigns.map((c) => {
      const r = f[c.campaign_name] || {};
      const e = ext[c.sponsor_campaign_id] || {};
      const spend = Number(e.spend_inr || 0);
      const opps = snap.opps.filter((o) => o.campaign === c.campaign_name);
      const wins = opps.filter((o) => o.stage === "partner_confirmed");
      const cyc = wins.map((o) => Math.round((t(snap.ohHist.filter((h) => h.opportunity_id === o.opportunity_id && h.stage === "partner_confirmed").map((h) => h.effective_at).sort()[0]) - t(o.created_at)) / DAY)).filter((x) => !isNaN(x));
      return {
        campaign: c.campaign_name, id: c.sponsor_campaign_id, channel: c.channel, owner: c.owner_name, objective: c.objective, audience: c.audience,
        status: e.status || "active", budget_inr: Number(e.budget_inr || 0), spend_inr: spend, note: e.note || "",
        ...r, win_probability: (wr[c.campaign_name] || {}).win_rate ?? null,
        median_days_to_close: cyc.length ? cyc.sort((a, b) => a - b)[Math.floor(cyc.length / 2)] : null,
        cost_per_partnership_inr: r.confirmed ? Math.round(spend / r.confirmed) : null,
        return_on_spend: spend ? round((r.confirmed_value_inr || 0) / spend, 1) : null,
      };
    });
  }

  function forecast(snap) {
    const wr = winRates(snap);
    let expDeals = 0, expValue = 0;
    const open = snap.opps.filter((o) => !CLOSED.includes(o.stage));
    const eventPassed = snap.asOf >= t(snap.event.event_starts_at);
    for (const o of eventPassed ? [] : open) {
      const p = ((wr[o.campaign] || {}).win_rate ?? 0.3) * (STAGE_FACTOR[o.stage] ?? 0.5);
      expDeals += p; expValue += p * o.proposed_value_inr;
    }
    const conf = snap.opps.filter((o) => o.stage === "partner_confirmed");
    const confValue = conf.reduce((s, o) => s + o.confirmed_value_inr, 0);
    const eventStart = t(snap.event.event_starts_at);
    const daysLeft = Math.max(0, Math.ceil((eventStart - snap.asOf) / DAY));
    const last14 = snap.ohHist.filter((h) => h.stage === "partner_confirmed" && t(h.effective_at) > snap.asOf - 14 * DAY);
    const pace = new Set(last14.map((h) => h.opportunity_id)).size / 14;
    return {
      confirmed_partnerships: conf.length, confirmed_value_inr: confValue, open_opportunities: open.length,
      open_pipeline_inr: open.reduce((s, o) => s + o.proposed_value_inr, 0),
      expected_additional_partnerships: round(expDeals, 1), expected_additional_value_inr: Math.round(expValue),
      projected_partnerships: round(conf.length + expDeals, 1), projected_value_inr: Math.round(confValue + expValue),
      days_to_event: daysLeft, recent_close_pace_per_week: round(pace * 7, 1),
      event_started: eventPassed,
      method: (eventPassed ? "Event has started, so no further pre-event closes are projected. " : "") + "Open opportunity value x Laplace-smoothed historical win rate of its originating campaign (won+1)/(closed+2) x stage factor (prospecting 0.4, contacted 0.55, proposal_sent 0.75, negotiating 0.9). Assumption-based, not a guarantee.",
    };
  }

  function kpis(snap) {
    const f = funnel(snap)[0] || {};
    const fc = forecast(snap);
    const tg = snap.target || {};
    const qualified = Object.values(snap.qual).filter((q) => q.qualification_status === "qualified").length;
    const cash = snap.payments.reduce((s, p) => s + Number(p.amount_inr || 0), 0);
    const simulatedCash = snap.payments.filter((p) => p.simulated).reduce((s, p) => s + Number(p.amount_inr || 0), 0);
    return {
      as_of: snap.asOfDate, event: snap.event.event_name, event_starts_at: snap.event.event_starts_at, days_to_event: fc.days_to_event,
      target_version: tg.target_version || null, qualified_brands: qualified, qualified_brands_goal: tg.qualified_brands_goal ?? null,
      confirmed_partnerships: fc.confirmed_partnerships, confirmed_partnerships_goal: tg.confirmed_partnerships_goal ?? null,
      confirmed_value_inr: fc.confirmed_value_inr, open_pipeline_inr: fc.open_pipeline_inr, projected_partnerships: fc.projected_partnerships,
      projected_value_inr: fc.projected_value_inr, brands_targeted: f.brands_targeted, brands_responded: f.brands_responded,
      opportunities: f.opportunities, proposals: f.proposals, cash_received_inr: cash, cash_received_simulated_inr: simulatedCash,
      cash_gap_inr: fc.confirmed_value_inr - cash, partnership_gap_to_goal: tg.confirmed_partnerships_goal != null ? tg.confirmed_partnerships_goal - fc.confirmed_partnerships : null,
      avg_deal_inr: fc.confirmed_partnerships ? Math.round(fc.confirmed_value_inr / fc.confirmed_partnerships) : null,
      data_note: "Confirmed value is a reported amount, not proof of bank receipt. Cash received comes only from the Collections ledger" + (simulatedCash ? ", which currently contains simulated entries." : "."),
    };
  }

  function weekly(snap) {
    const start = t(snap.event.history_start) || t("2025-01-15T00:00:00+05:30");
    const weeks = [];
    for (let w = start; w <= snap.asOf; w += 7 * DAY) weeks.push({ week_start: istDate(w), from: w, to: w + 7 * DAY });
    let prevN = 0;
    return weeks.map((w) => {
      const inW = (x) => x >= w.from && x < w.to;
      const ints = snap.interactions.filter((i) => inW(t(i.occurred_at)));
      const end = Math.min(w.to - 1, snap.asOf);
      const lat = latestBy(snap.ohHist.filter((h) => t(h.effective_at) <= end), "opportunity_id", "effective_at");
      const conf = Object.values(lat).filter((h) => h.stage === "partner_confirmed");
      const cumN = conf.length, cumV = conf.reduce((s, h) => s + Number(h.confirmed_value_inr || 0), 0);
      const row = { week_start: w.week_start, outreach_sent: ints.filter((i) => i.event_type === "outreach_sent").length, replies: ints.filter((i) => i.event_type === "replied").length,
        meetings_held: ints.filter((i) => i.event_type === "meeting_held").length, net_new_partnerships: cumN - prevN, cumulative_partnerships: cumN, cumulative_value_inr: cumV };
      prevN = cumN;
      return row;
    });
  }

  function diagnostics(snap) {
    const out = [];
    const ct = campaignTable(snap);
    for (const c of ct) {
      if ((c.proposals || 0) >= 5 && (c.confirmed || 0) === 0)
        out.push({ severity: "high", area: "Campaign", subject: c.campaign, title: `${c.campaign}: ${c.proposals} proposals, 0 wins`,
          evidence: `${c.brands_targeted} brands targeted, ${c.opportunities} opportunities, ₹${fmt(c.open_pipeline_inr)} still open. Win probability ${(100 * (c.win_probability || 0)).toFixed(0)}%.`,
          action: `Stop new cold volume on ${c.campaign}; ask each engaged brand for a warm introduction or close it out.`, owner: c.owner });
      if ((c.outreach_sent || 0) >= 30 && c.brands_opted_out / Math.max(1, c.brands_targeted) > 0.05)
        out.push({ severity: "medium", area: "Campaign", subject: c.campaign, title: `${c.campaign}: opt-outs ${pct(c.brands_opted_out, c.brands_targeted)}% of brands`,
          evidence: `${c.brands_opted_out} brands opted out of ${c.brands_targeted} targeted.`, action: "Cut list size and personalise; protect the domain's sender reputation.", owner: c.owner });
    }
    const brandOwners = {};
    for (const b of snap.brands) brandOwners[b.owner_name] = (brandOwners[b.owner_name] || 0) + 1;
    const wonOwners = {};
    for (const o of snap.opps) if (o.stage === "partner_confirmed") wonOwners[o.owner] = (wonOwners[o.owner] || 0) + 1;
    const totalB = snap.brands.length;
    for (const [ow, n] of Object.entries(brandOwners))
      if (n / totalB > 0.4 && !(wonOwners[ow] > 0))
        out.push({ severity: "high", area: "Team", subject: ow, title: `${ow} owns ${n} of ${totalB} brands (${pct(n, totalB)}%) with 0 confirmed partnerships`,
          evidence: `Confirmed partnerships by opportunity owner: ${Object.entries(wonOwners).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}.`,
          action: `Rebalance: move ${ow}'s engaged brands to the owners who are closing, and give ${ow} the warm-intro sourcing role.`, owner: ow });
    const stale = snap.opps.filter((o) => !CLOSED.includes(o.stage) && o.days_in_stage > 14);
    if (stale.length)
      out.push({ severity: "medium", area: "Pipeline", subject: "Stale opportunities", title: `${stale.length} open opportunities unchanged for 14+ days`,
        evidence: `₹${fmt(stale.reduce((s, o) => s + o.proposed_value_inr, 0))} proposed value. Oldest: ${stale.sort((a, b) => b.days_in_stage - a.days_in_stage).slice(0, 3).map((o) => `${o.brand_name} (${o.days_in_stage}d, ${o.stage})`).join(", ")}.`,
        action: "Book a decision call this week or mark lost; stale deals distort the forecast.", owner: null });
    const k = kpis(snap);
    if (k.confirmed_partnerships_goal && k.projected_partnerships < k.confirmed_partnerships_goal)
      out.push({ severity: "high", area: "Target", subject: "Partnership goal", title: `Projected ${k.projected_partnerships} partnerships vs goal ${k.confirmed_partnerships_goal}`,
        evidence: `${k.confirmed_partnerships} confirmed + ${round(k.projected_partnerships - k.confirmed_partnerships)} expected from open pipeline; ${k.days_to_event} days to event.`,
        action: "Shift effort to channels with the highest win probability (warm intros, creator referrals, inbound) until the gap closes.", owner: null });
    if (k.cash_gap_inr > 0)
      out.push({ severity: k.days_to_event < 14 ? "high" : "medium", area: "Cash", subject: "Collections", title: `₹${fmt(k.cash_gap_inr)} confirmed but not yet recorded as received`,
        evidence: `Confirmed ₹${fmt(k.confirmed_value_inr)}; received ₹${fmt(k.cash_received_inr)}${k.cash_received_simulated_inr ? " (includes simulated entries)" : ""}.`,
        action: "Send invoices with a 50% advance on signing and the balance due 7 days before the event.", owner: null });
    const lost = snap.opps.filter((o) => o.stage === "lost" || o.stage === "withdrawn");
    const won = snap.opps.filter((o) => o.stage === "partner_confirmed");
    if (lost.length >= 3 && won.length) {
      const al = lost.reduce((s, o) => s + o.proposed_value_inr, 0) / lost.length, aw = won.reduce((s, o) => s + o.confirmed_value_inr, 0) / won.length;
      if (al > aw * 1.15)
        out.push({ severity: "medium", area: "Pricing", subject: "Lost deals", title: `Lost proposals average ₹${fmt(al)} vs ₹${fmt(aw)} for won deals`,
          evidence: `${lost.length} lost/withdrawn vs ${won.length} won. This is a correlation: lost deals also came from colder channels.`,
          action: "Offer an entry tier (₹50–75k) to cold-channel brands instead of the standard package.", owner: null });
    }
    const order = { high: 0, medium: 1, low: 2 };
    return out.sort((a, b) => order[a.severity] - order[b.severity]);
  }

  // Bets from the 2026 plan, evaluated against live data with explicit scale / change / stop thresholds.
  function thresholds(snap) {
    const ct = Object.fromEntries(campaignTable(snap).map((c) => [c.campaign, c]));
    const rule = (name, proxy, metric, value, n, scaleAt, stopAt, minN) => {
      let status = "watch";
      if (value == null || n < minN) status = "not enough data";
      else if (value >= scaleAt) status = "scale";
      else if (value < stopAt) status = "stop";
      else status = "change";
      return { bet: name, proxy_campaign: proxy, metric, value, sample_size: n, scale_if_at_least: scaleAt, stop_if_below: stopAt, min_sample: minN, status };
    };
    const w = ct["Warm Partner Introductions"] || {}, c = ct["Creator Network Referrals"] || {}, i = ct["Partner Interest Form"] || {};
    const cold = ["Brand Discovery Email", "Brand Leader LinkedIn", "Past Conversation Revival"].map((k) => ct[k] || {});
    const coldProps = cold.reduce((s, x) => s + (x.proposals || 0), 0), coldWins = cold.reduce((s, x) => s + (x.confirmed || 0), 0);
    return [
      rule("B3 Warm-intro flywheel", "Warm Partner Introductions", "proposal → win %", w.proposal_to_win_pct, w.proposals || 0, 60, 30, 5),
      rule("B2 Creator & community referrals", "Creator Network Referrals", "proposal → win %", c.proposal_to_win_pct, c.proposals || 0, 60, 30, 5),
      rule("B4 Inbound engine", "Partner Interest Form", "proposal → win %", i.proposal_to_win_pct, i.proposals || 0, 60, 30, 5),
      rule("Rejected: cold outbound", "Email + LinkedIn + Revival", "proposal → win %", coldProps ? pct(coldWins, coldProps) : null, coldProps, 60, 30, 5),
      { bet: "B1 Renewals + upgrades", proxy_campaign: "2026 renewal list", metric: "renewal meetings booked % by week 2", value: null, sample_size: 0, scale_if_at_least: 60, stop_if_below: 30, min_sample: 10, status: "awaiting 2026 data" },
      { bet: "B5 Mumbai Fest Consortium", proxy_campaign: "2026 consortium pitch", metric: "fests signed the MoU by week 3", value: null, sample_size: 0, scale_if_at_least: 3, stop_if_below: 2, min_sample: 1, status: "awaiting 2026 data" },
    ];
  }

  function fmt(n) {
    if (n == null || isNaN(n)) return "–";
    const a = Math.abs(n);
    if (a >= 1e7) return (n / 1e7).toFixed(2) + " Cr";
    if (a >= 1e5) return (n / 1e5).toFixed(2) + " L";
    return Math.round(n).toLocaleString("en-IN");
  }

  // Generic, safe query tool for unfamiliar questions (used by the AI copilot).
  const TABLES = {
    brands: { id: "brand_id", time: "created_at" }, contacts: { id: "contact_id", time: "created_at" }, campaigns: { id: "sponsor_campaign_id", time: null },
    interactions: { id: "interaction_id", time: "occurred_at" }, qualification: { id: "history_id", time: "effective_at" },
    opportunities: { id: "opportunity_id", time: "created_at" }, opp_history: { id: "history_id", time: "effective_at" },
    activations: { id: "activation_id", time: "linked_at" }, targets: { id: "target_version", time: "effective_at" },
    tasks: { id: "id", time: null }, payments: { id: "id", time: "received_at" },
  };
  function tableRows(state, snap, name, opts = {}) {
    if (name === "opportunities_current") return snap.opps;
    if (name === "qualification_current") return Object.values(snap.qual);
    if (name === "tasks") return state.ext.tasks || [];
    if (name === "payments") return snap.payments;
    const meta = TABLES[name];
    if (!meta) throw new Error(`Unknown table '${name}'. Available: ${Object.keys(TABLES).concat(["opportunities_current", "qualification_current"]).join(", ")}`);
    let rows = state.tables[name] || [];
    if (opts.dedupe !== false) rows = dedupe(rows, meta.id);
    if (meta.time && opts.respect_as_of !== false) rows = rows.filter((r) => !(t(r[meta.time]) > snap.asOf));
    return rows;
  }
  function query(state, snap, q) {
    let rows = tableRows(state, snap, q.table, q);
    const raw = state.tables[q.table] ? state.tables[q.table].length : rows.length;
    const fields = new Set(rows.flatMap((r) => Object.keys(r)).concat(Object.keys((state.tables[q.table] || [])[0] || {})));
    const used = [q.field, q.group_by, ...(q.filters || []).map((f) => f.field)].filter(Boolean);
    const bad = used.filter((f) => fields.size && !fields.has(f));
    if (bad.length) throw new Error(`Unknown field(s) ${bad.join(", ")} in table ${q.table}. Valid fields: ${[...fields].join(", ")}`);
    for (const f of q.filters || []) {
      const v = f.value;
      rows = rows.filter((r) => {
        const x = r[f.field];
        switch (f.op) {
          case "=": case "==": return String(x).toLowerCase() === String(v).toLowerCase();
          case "!=": return String(x).toLowerCase() !== String(v).toLowerCase();
          case ">": return isNaN(+x) ? t(x) > t(v) : +x > +v;
          case ">=": return isNaN(+x) ? t(x) >= t(v) : +x >= +v;
          case "<": return isNaN(+x) ? t(x) < t(v) : +x < +v;
          case "<=": return isNaN(+x) ? t(x) <= t(v) : +x <= +v;
          case "contains": return String(x || "").toLowerCase().includes(String(v).toLowerCase());
          case "in": return (Array.isArray(v) ? v : String(v).split(",")).map((s) => String(s).trim().toLowerCase()).includes(String(x).toLowerCase());
          default: throw new Error(`Unsupported operator ${f.op}`);
        }
      });
    }
    const agg = q.metric || "count";
    const val = (rows) => {
      if (agg === "count") return rows.length;
      if (agg === "count_distinct") return new Set(rows.map((r) => r[q.field])).size;
      const xs = rows.map((r) => Number(r[q.field])).filter((x) => !isNaN(x));
      if (!xs.length) return null;
      if (agg === "sum") return xs.reduce((a, b) => a + b, 0);
      if (agg === "avg") return round(xs.reduce((a, b) => a + b, 0) / xs.length, 2);
      if (agg === "min") return Math.min(...xs);
      if (agg === "max") return Math.max(...xs);
      if (agg === "median") { xs.sort((a, b) => a - b); const m = Math.floor(xs.length / 2); return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2; }
      throw new Error(`Unsupported metric ${agg}`);
    };
    const res = { table: q.table, rows_after_filters: rows.length, raw_rows_in_table: raw, deduplicated: q.dedupe !== false, as_of: snap.asOfDate };
    if (q.group_by) {
      const groups = {};
      for (const r of rows) (groups[r[q.group_by] ?? "(blank)"] = groups[r[q.group_by] ?? "(blank)"] || []).push(r);
      res.groups = Object.entries(groups).map(([k, rs]) => ({ [q.group_by]: k, value: val(rs), rows: rs.length })).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, q.limit || 50);
    } else res.value = val(rows);
    if (q.return_rows) res.sample_rows = rows.slice(0, Math.min(q.limit || 15, 40));
    return res;
  }

  window.Engine = { snapshot, funnel, campaignTable, forecast, kpis, weekly, diagnostics, thresholds, query, winRates, dedupe, fmt, pct, round, istDate, endOfDayIST, STAGES, CLOSED, TABLES };
})();
