# Builds the 3-slide RISA Growth APM deck (deck.html) from model.json and app/plan.js.
import json, os, math
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
M = json.load(open(os.path.join(ROOT, "model.json")))
P = json.loads(open(os.path.join(ROOT, "app", "plan.js"), encoding="utf-8").read().split("window.PLAN = ", 1)[1].rstrip().rstrip(";"))
CH = {c["key"]: c for c in M["channels"]}
EV = M["evidence"]; Y = M["y2025"]; TOT = M["totals"]

INK = "#0B1F3A"; BL = "#2B579A"; BL2 = "#DCE7F7"; BL3 = "#7397CF"; OR = "#E8833A"; ORL = "#FDEBDD"; GR = "#15803D"; GRL = "#DCFCE7"; RD = "#B91C1C"; RDL = "#FEE2E2"
AM = "#B45309"; AML = "#FEF3C7"; GY = "#F3F5F8"; LN = "#D6DCE5"; TX = "#111827"; SUB = "#4B5563"; ST = "#94A3B8"
L = lambda v: f"₹{v/1e5:.1f} L"
def Lc(v):
    return f"₹{v/1e7:.2f} Cr" if v >= 1e7 else f"₹{v/1e5:.1f} L"

ICONS = {
 "city": '<path d="M3 21h18M5 21V9l5-3v15M10 21V4l7 3v14M14 9h1M14 12h1M14 15h1M6.5 12h1M6.5 15h1"/>',
 "store": '<path d="M3 9l2-5h14l2 5M5 12v9h14v-9M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/>',
 "users": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-5.8 6.5-5.8s6.5 2.2 6.5 5.8"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14.3c3 .2 5 2 5 5"/>',
 "x": '<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>',
 "check": '<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>',
 "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 "rupee": '<path d="M7 4h10M7 8.5h10M8 4c6.5 0 6.5 9 0 9h-1l8.5 8"/>',
 "box": '<path d="M3 7.5l9-4.5 9 4.5-9 4.5z"/><path d="M3 7.5V17l9 4.5 9-4.5V7.5M12 12v9.5"/>',
 "cal": '<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 "bot": '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>',
 "chart": '<path d="M3 21h18M6 17v-5M11 17V7M16 17v-8M21 17V4"/>',
 "target": '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 "warn": '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
 "flag": '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 "link": '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
 "mega": '<path d="M3 10v4h4l8 5V5l-8 5z"/><path d="M18.5 9a4 4 0 010 6"/>',
 "repeat": '<path d="M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5"/>',
 "spark": '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
 "handshake": '<path d="M2 11.5l4.5-4.5 4 2.5 3-2 4 .5 4.5 4.5-6.5 6.5-3.5-2.5-2.5 2-3-3z"/>',
 "eye": '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
}
SPRITE = '<svg width="0" height="0" style="position:absolute"><defs>' + "".join(f'<symbol id="i-{k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{v}</symbol>' for k, v in ICONS.items()) + "</defs></svg>"
def ico(n, s=20, c=INK): return f'<svg width="{s}" height="{s}" style="color:{c};flex-shrink:0"><use href="#i-{n}"/></svg>'

def top(i, name="Vikram Rajendraprasad Kanaujiya"):
    steps = ["1 · How high can we aim?", "2 · Where we place our bets", "3 · How we'll know it's working"]
    tr = "".join(f'<span class="{"on" if k == i else ("done" if k < i else "")}">{s}</span>' for k, s in enumerate(steps))
    return f'<div class="top"><div class="lg"><b>RISA</b><span>Growth APM Assignment · Challenge B: Sponsorship Growth · CampusFest, Mumbai</span></div><div class="track">{tr}</div><div class="nm">{name}</div></div>'
def box(title, inner, style="", h="", bs=""):
    return f'<div class="bx" style="{style}"><div class="bh {h}">{title}</div><div class="bb" style="{bs}">{inner}</div></div>'
def foot(t, n): return f'<div class="foot"><span>{t}</span><b>{n} / 3</b></div>'

# ====================== SLIDE 1 ======================
def ev_chart():
    rows = [("Warm Partner Introductions", "Warm intros", GR), ("Creator Network Referrals", "Creator referrals", GR), ("Partner Interest Form", "Inbound form", GR),
            ("Brand Discovery Email", "Cold email", RD), ("Brand Leader LinkedIn", "LinkedIn", RD), ("Past Conversation Revival", "Revival email", RD)]
    W, H = 500, 190; X0 = 108; sc = 3.4
    o = f'<svg width="{W}" height="{H}">'
    o += f'<text x="{X0}" y="10" font-size="10.5" fill="{SUB}">brands targeted</text><text x="{X0+330}" y="10" font-size="10.5" fill="{SUB}" text-anchor="end">deals won · value</text>'
    for i, (k, lab, c) in enumerate(rows):
        e = EV[k]; y = 20 + i * 28 + (8 if i >= 3 else 0)
        o += f'<text x="{X0-8}" y="{y+14}" text-anchor="end" font-size="12" font-weight="700" fill="{TX}">{lab}</text>'
        o += f'<rect x="{X0}" y="{y+2}" width="{e["brands"]*sc:.0f}" height="9" fill="#CBD5E1"/><text x="{X0+e["brands"]*sc+4:.0f}" y="{y+10}" font-size="10.5" fill="{SUB}">{e["brands"]}</text>'
        wv = e["won"] * 12
        o += f'<rect x="{X0}" y="{y+13}" width="{max(wv,2)}" height="9" fill="{c}"/><text x="{X0+max(wv,2)+4}" y="{y+21}" font-size="11" font-weight="800" fill="{c}">{e["won"]} of {e["proposals"]} proposals won{" · " + L(e["value"]) if e["value"] else " · " + L(e["open_value"]) + " stuck"}</text>'
    o += f'<line x1="4" y1="{20+3*28+2}" x2="{W-4}" y2="{20+3*28+2}" stroke="{LN}" stroke-dasharray="4 3"/>'
    return o + "</svg>"

def bridge():
    W, H = 600, 300; base = 252; sc = 1.65  # px per lakh
    keys = [("renew", "Renewals", INK), ("warm", "Warm intros", BL), ("creator", "Creator", BL3), ("inbound", "Inbound", ST), ("consortium", "Consortium", OR)]
    o = f'<svg width="{W}" height="{H}"><line x1="40" y1="{base}" x2="{W-10}" y2="{base}" stroke="#9CA3AF"/>'
    for v in (0, 25, 50, 75, 100, 125):
        y = base - v * sc
        o += f'<line x1="40" y1="{y}" x2="{W-10}" y2="{y}" stroke="#EEF1F5"/><text x="34" y="{y+4}" text-anchor="end" font-size="10" fill="{SUB}">{v}</text>'
    o += f'<text x="10" y="14" font-size="10" fill="{SUB}">₹ L</text>'
    cols = [("2025 actual", [("warm", EV["Warm Partner Introductions"]["value"]), ("creator", EV["Creator Network Referrals"]["value"]), ("inbound", EV["Partner Interest Form"]["value"])], "confirmed", Y["value"]),
            ("2026 base", [(k, CH[k]["calc"]["base"]["cash"]) for k, _, _ in keys], "cash collected", TOT["base"]["cash"]),
            ("2026 stretch", [(k, CH[k]["calc"]["stretch"]["cash"]) for k, _, _ in keys], "cash collected", TOT["stretch"]["cash"])]
    col = {k: c for k, _, c in keys}
    for i, (lab, parts, sub, tot) in enumerate(cols):
        x = 70 + i * 150; y = base
        for k, v in parts:
            h = v / 1e5 * sc
            o += f'<rect x="{x}" y="{y-h:.1f}" width="86" height="{h:.1f}" fill="{col[k]}" stroke="#fff" stroke-width="1"/>'
            if h > 14: o += f'<text x="{x+43}" y="{y-h/2+4:.1f}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">{v/1e5:.1f}</text>'
            y -= h
        o += f'<text x="{x+43}" y="{y-20:.0f}" text-anchor="middle" font-size="15" font-weight="800" fill="{INK}">{Lc(tot)}</text><text x="{x+43}" y="{y-6:.0f}" text-anchor="middle" font-size="10.5" fill="{SUB}">{sub}</text>'
        o += f'<text x="{x+43}" y="{base+16}" text-anchor="middle" font-size="12" font-weight="700" fill="{TX}">{lab}</text>'
        if i: o += f'<text x="{x+43}" y="{base+30}" text-anchor="middle" font-size="11" font-weight="800" fill="{OR}">{tot/Y["value"]:.1f}× 2025</text>'
    lx = 520
    for j, (k, n, c) in enumerate(keys):
        o += f'<rect x="{lx-62}" y="{60+j*20}" width="11" height="11" fill="{c}"/><text x="{lx-47}" y="{70+j*20}" font-size="11" fill="{TX}">{n}</text>'
    o += f'<text x="{lx-62}" y="{60+5*20+12}" font-size="10.5" fill="{SUB}">Cold channels: ₹0</text>'
    return o + "</svg>"

def tornado():
    rows = [("Prospects ±20%", 36.7, 55.1), ("Win rate ±15%", 39.0, 52.8), ("Avg deal size ±15%", 39.0, 52.8), ("Proposal rate ±15%", 39.0, 52.8), ("Collection ±5 pts", 43.4, 48.5)]
    W, H = 600, 86; X0 = 175; base = TOT["base"]["cash"] / 1e5; sc = 13
    cx = X0 + (base - 30) * sc
    o = f'<svg width="{W}" height="{H}">'
    rows = [("Prospects ±20%", 36.7, 55.1), ("Win, deal or prop. ±15%", 39.0, 52.8), ("Collection ±5 pts", 43.4, 48.5)]
    for i, (n, lo, hi) in enumerate(rows):
        y = 2 + i * 22
        o += f'<text x="{X0-8}" y="{y+13}" text-anchor="end" font-size="12" font-weight="700" fill="{TX}">{n}</text>'
        o += f'<rect x="{X0+(lo-30)*sc:.0f}" y="{y+2}" width="{(base-lo)*sc:.0f}" height="15" fill="{RD}" opacity=".8"/><rect x="{cx:.0f}" y="{y+2}" width="{(hi-base)*sc:.0f}" height="15" fill="{GR}" opacity=".85"/>'
        o += f'<text x="{X0+(lo-30)*sc-4:.0f}" y="{y+14}" text-anchor="end" font-size="11" fill="{RD}" font-weight="700">{lo}</text><text x="{X0+(hi-30)*sc+4:.0f}" y="{y+14}" font-size="11" fill="{GR}" font-weight="700">{hi}</text>'
    o += f'<line x1="{cx:.0f}" y1="0" x2="{cx:.0f}" y2="68" stroke="{INK}" stroke-width="2"/><text x="{cx:.0f}" y="80" text-anchor="middle" font-size="11" font-weight="800" fill="{INK}">base ₹{base:.1f} L · each factor moved alone</text>'
    return o + "</svg>"

seg = [("Food &amp; beverage / FMCG", "Sampling and trial at scale; new launches", "₹0.8–2 L", 6, 5.5, 4.4),
       ("Mobility / EV / two-wheelers", "Test rides; first-vehicle buyers", "₹1–3 L", 5, 4.9, 4.3),
       ("Consumer &amp; D2C / personal care", "Creator content, sampling, reviews", "₹0.5–2 L", 6, 6.5, 4.2),
       ("Media / OTT / music", "Subscriptions, IP launches, artists", "₹1–4 L", 4, 2.85, 3.9),
       ("Edtech / upskilling", "Lead generation before placement season", "₹0.5–1.5 L", 3, 2.65, 3.6),
       ("Fintech / BFSI (new)", "Student accounts, UPI, first cards; title-capable", "₹2–8 L", 0, 0, 4.0)]
def seg_table():
    o = '<table class="tb"><tr><th>Segment</th><th>Why they pay</th><th>Ticket</th><th class="n">2025 deals</th><th class="n">Fit score</th></tr>'
    for n, w, t, d, v, s in seg:
        o += f'<tr><td><b>{n}</b></td><td>{w}</td><td>{t}</td><td class="n">{d}{" · ₹" + str(v) + " L" if v else " (new)"}</td><td class="n"><span class="sc" style="background:{BL if s >= 4.2 else BL3}">{s}</span></td></tr>'
    return o + '</table><div class="cap">Fit score (1–5) = 30% youth-audience fit + 25% warm path exists + 20% Mumbai decision-maker + 15% budget timing (FY-end in March) + 10% past fest spend. 2025 deals/₹ from the dataset (one personal-care deal folded into D2C).</div>'

def funnel_table():
    o = '<table class="tb ft"><tr><th>Channel (2026)</th><th>Evidence (2025 data)</th><th class="n">Prospects</th><th class="n">→Conv.</th><th class="n">→Proposal</th><th class="n">→Win</th><th class="n">Deals</th><th class="n">Avg deal</th><th class="n">Base cash</th><th class="n">Stretch cash</th></tr>'
    for c in M["channels"]:
        b, s = c["base"], c["stretch"]; cb, cs = c["calc"]["base"], c["calc"]["stretch"]
        cold = c["key"] == "cold"
        evs = {"renew": "24 partners signed in 2025", "warm": "8/9 proposals won", "creator": "9/19 brands → deal; 9/9 won", "inbound": "7/17 → deal; 7/7 won", "consortium": "New: 4 Mumbai fests bundled", "cold": "0 of 33 opps closed"}
        o += f'<tr class="{"cold" if cold else ""}"><td><b>{c["name"]}</b></td><td class="ev">{evs[c["key"]]}</td>'
        if cold:
            o += '<td class="n" colspan="6" style="text-align:center;color:#B91C1C;font-weight:700">Excluded: used only to ask for warm introductions</td><td class="n"><b>₹0</b></td><td class="n">₹0</td></tr>'
            continue
        o += f'<td class="n">{b["prospects"]} <span class="s">/ {s["prospects"]}</span></td><td class="n">{b["conv"]:.0%}</td><td class="n">{b["prop"]:.0%}</td><td class="n">{b["win"]:.0%}</td><td class="n">{cb["deals"]:.1f} <span class="s">/ {cs["deals"]:.1f}</span></td><td class="n">₹{b["deal"]/1e3:.0f}k <span class="s">/ {s["deal"]/1e3:.0f}k</span></td><td class="n"><b>{L(cb["cash"])}</b></td><td class="n">{L(cs["cash"])}</td></tr>'
    tb, ts = TOT["base"], TOT["stretch"]
    o += f'<tr class="tot"><td colspan="2"><b>Total</b> · collection {M["collect"]["base"]:.0%} base / {M["collect"]["stretch"]:.0%} stretch (50% advance on signing, balance due T-7)</td><td class="n">{tb["prospects"]:.0f} <span class="s">/ {ts["prospects"]:.0f}</span></td><td class="n">{tb["conversations"]:.0f}</td><td class="n">{tb["proposals"]:.0f}</td><td class="n"></td><td class="n">{tb["deals"]:.0f} <span class="s">/ {ts["deals"]:.0f}</span></td><td class="n">₹{tb["signed"]/tb["deals"]/1e3:.0f}k</td><td class="n">{L(tb["cash"])}</td><td class="n">{Lc(ts["cash"])}</td></tr></table>'
    o += '<div class="cap">Cash = prospects × conv. × proposal × win × avg deal × collection rate. Win rates are Laplace-smoothed from 2025, (won+1)/(proposals+2), then ×0.8 for scale in the base case. Small values after "/" are the stretch case.</div>'
    return o

constraints = [("users", "Team capacity", "3 closers × 8 proposals/week × 10 weeks = 240 proposal slots, against 72 (base) and 117 (stretch) needed."),
               ("box", "Inventory", "107 sellable slots: 1 title, 4 associate, 12 category, 60 stall/activation, 30 digital. Stretch uses 91%."),
               ("clock", "Time", "Median first touch → signed is 16 days (2025), so the last new prospect is W8 for a W10 close."),
               ("rupee", "Budget", f"₹3 L sales budget. Cost per ₹ raised: {300000/TOT['base']['cash']*100:.1f}% base, {300000/TOT['stretch']['cash']*100:.1f}% stretch.")]

s1 = f'''<section class="slide">{top(0)}
<div class="head"><h1>How high can we aim? <span>{L(TOT["base"]["cash"])} base · {Lc(TOT["stretch"]["cash"])} stretch ({TOT["base"]["cash"]/Y["value"]:.1f}–{TOT["stretch"]["cash"]/Y["value"]:.1f}× of 2025)</span></h1>
<p>Every conversion rate comes from last year's sponsor data. The ambition comes from scaling the channels that closed <b>100% of deals</b> and dropping the ones that closed <b>none</b>.</p></div>
<div class="body" style="grid-template-columns:340px 520px 1fr;grid-template-rows:282px 1fr 118px">
  {box("A · City: Mumbai, and why", f'''<div class="cy">{ico("city",22,BL)}<div><b>Brand decision-makers are here.</b> India's advertising capital: the marketing HQs of most FMCG, media and BFSI brands, plus the big media agencies. One city covers most of our sponsor list.</div></div>
    <div class="cy">{ico("users",22,BL)}<div><b>Proven fest economics.</b> IIT Bombay's Mood Indigo has been reported at <b>1.5 L+ footfall</b> (2022) and <b>&gt;₹1 Cr</b> in corporate sponsorship.</div></div>
    <div class="cy">{ico("link",22,BL)}<div><b>Room for a consortium.</b> A dense college-fest calendar lets us sell multi-fest reach (bet B5).</div></div>
    <div class="cap" style="margin-top:4px">Not Bengaluru (startup marketing budgets are volatile) or Delhi (HQs scattered across Gurugram and Noida).</div>''', bs="padding:6px 10px")}
  {box("B · 2025 evidence: relationship channels won every deal", ev_chart() + f'<div class="kp"><div><b>{Y["confirmed"]}</b>deals · {L(Y["value"])}</div><div><b>₹{Y["avg_deal"]/1e3:.0f}k</b>avg deal</div><div><b>{Y["median_cycle_days"]:.0f} days</b>first touch → close</div><div style="color:{RD}"><b>70%</b>of brands sat with an owner who closed 0</div></div>', bs="padding:4px 10px")}
  {box("C · Sponsor universe, motivations and selection criteria", seg_table(), bs="padding:6px 10px")}
  {box("D · Funnel model: prospects → conversations → proposals → signed → cash collected", funnel_table(), "grid-column:span 2", bs="padding:6px 10px")}
  {box("E · Where the cash comes from (₹ L)", bridge(), h="or", bs="padding:4px 8px")}
  {box("F · Constraints the model respects", "".join(f'<div class="cn">{ico(i,22,INK)}<div><b>{t}</b><span>{d}</span></div></div>' for i, t, d in constraints), "grid-column:span 2", bs="padding:6px 10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px")}
  {box("G · Sensitivity of the base case (₹ L)", tornado(), bs="padding:4px 8px")}
</div>
{foot("Sources: RISA CampusFest 2025 sponsor dataset (deduplicated; latest version per entity), computed in model.py · Mood Indigo: Wikipedia (2022 attendance), DNA India (sponsorship) · EY-Parthenon × BookMyShow 2026: India's live-events market is about ₹13,000 Cr. 2026 figures are model outputs.", 1)}
</section>'''

# ====================== SLIDE 2 ======================
bets = P["bets"]
def bubble():
    W, H = 400, 380; Lx, T, R, B = 44, 12, 392, 330
    o = f'<svg width="{W}" height="{H}"><rect x="{Lx}" y="{T}" width="{R-Lx}" height="{B-T}" fill="{GY}"/>'
    o += f'<rect x="{Lx}" y="{T}" width="{(R-Lx)/2}" height="{(B-T)/2}" fill="{GRL}"/><text x="{Lx+8}" y="{T+16}" font-size="11" font-weight="800" fill="{GR}">DOUBLE DOWN</text><text x="{R-8}" y="{B-8}" text-anchor="end" font-size="11" font-weight="800" fill="#9CA3AF">TIME-BOX / AVOID</text>'
    for v in range(0, 8):
        x = Lx + v / 7 * (R - Lx)
        o += f'<text x="{x:.0f}" y="{B+14}" text-anchor="middle" font-size="10" fill="{SUB}">{v}</text>'
    for v in (0, 4, 8, 12, 16):
        y = B - v / 16 * (B - T); o += f'<text x="{Lx-6}" y="{y+4:.0f}" text-anchor="end" font-size="10" fill="{SUB}">{v}</text>'
    o += f'<text x="{(Lx+R)/2}" y="{B+30}" text-anchor="middle" font-size="11" fill="{SUB}">effort (team-weeks)</text><text transform="translate(14,{(T+B)/2}) rotate(-90)" text-anchor="middle" font-size="11" fill="{SUB}">expected base cash (₹ L)</text>'
    for i, b in enumerate(bets):
        x = Lx + b["effort"] / 7 * (R - Lx); y = B - b["base"] / 1e5 / 16 * (B - T); r = 8 + 22 * b["confidence"]
        c = [INK, BL3, BL, ST, OR][i]
        o += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{c}" fill-opacity=".85"/><text x="{x:.0f}" y="{y+4:.0f}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">B{i+1}</text>'
        lx = x - r - 4 if b["key"] == "creator" else x + r + 4
        o += f'<text x="{lx:.0f}" y="{y+4:.0f}" text-anchor="{"end" if b["key"]=="creator" else "start"}" font-size="10.5" fill="{TX}" font-weight="700">{b["score"]}</text>'
    return o + "</svg>"

def gantt():
    W, H = 600, 168; X0 = 168; wk = (W - X0 - 8) / 10
    o = f'<svg width="{W}" height="{H}">'
    for w in range(10):
        o += f'<rect x="{X0+w*wk:.0f}" y="0" width="{wk-1:.0f}" height="16" fill="{INK if w%2==0 else BL}"/><text x="{X0+w*wk+wk/2:.0f}" y="12" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">W{w+1}</text>'
    spans = [(1, 4, None), (2, 9, None), (1, 8, None), (1, 10, None), (1, 3, 10)]
    for i, (b, (a, z, z2)) in enumerate(zip(bets, spans)):
        y = 24 + i * 25; c = [INK, BL3, BL, ST, OR][i]
        o += f'<text x="{X0-8}" y="{y+13}" text-anchor="end" font-size="11.5" font-weight="700" fill="{TX}">B{i+1} {["Renewals","Creator referrals","Warm intros","Inbound engine","Consortium"][i]}</text>'
        o += f'<rect x="{X0+(a-1)*wk:.0f}" y="{y+2}" width="{(z-a+1)*wk-2:.0f}" height="15" fill="{c}"/>'
        if z2: o += f'<rect x="{X0+z*wk:.0f}" y="{y+2}" width="{(z2-z)*wk-2:.0f}" height="15" fill="{c}" opacity=".35"/><text x="{X0+z*wk+4:.0f}" y="{y+13}" font-size="10" font-weight="700" fill="{AM}">run only if ≥3 MoUs</text>'
        o += f'<path d="M{X0+min(z,2)*wk-wk/2:.0f},{y+1} l6,8 -6,8 -6,-8z" fill="{OR}" stroke="#fff"/>'
    o += f'<text x="{X0}" y="{H-6}" font-size="10.5" fill="{SUB}">◆ = first go / change / stop checkpoint. Every bet reports weekly on the dashboard.</text>'
    return o + "</svg>"

def budget_bar():
    W = 330; tot = P["budget"]; x = 0; o = f'<svg width="{W}" height="64">'
    parts = [(f"B{i+1}", b["budget"], [INK, BL3, BL, ST, OR][i]) for i, b in enumerate(bets)] + [("Reserve", 40000, "#CBD5E1")]
    for n, v, c in parts:
        w = v / tot * W
        o += f'<rect x="{x:.1f}" y="4" width="{w:.1f}" height="28" fill="{c}" stroke="#fff"/><text x="{x+w/2:.1f}" y="22" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff">{n}</text><text x="{x+w/2:.1f}" y="48" text-anchor="middle" font-size="10.5" fill="{SUB}">₹{v//1000}k</text>'
        x += w
    return o + "</svg>"

concepts = {
 "renew": ("Send last year's 24 partners a results report (reach, leads, content) plus a one-tier upgrade offer before anyone else pitches them.", "3 team-weeks · Riya (top closer) · ₹30k (report design, partner breakfast)", "W1: report to all 24 → KPI: renewal meetings booked by W2", "Needs 2025 activation proof; partners may ask for footfall data we don't hold."),
 "creator": ("Creators and community leads who introduce a brand earn a 10% finder's fee, paid only from collected cash.", "4 team-weeks · Nisha · ₹40k + fee from cash", "W2: onboard 10 creators → KPI: referred brands/week, referred → proposal %", "Overlaps with B3 sourcing: dedupe by brand ID in the CRM."),
 "warm": ("Every partner and alumnus is asked for two named introductions. Introducers get bonus branding inventory, not cash.", "6 team-weeks · Meera + Kabir (moved from cold outbound) · ₹60k (alumni mixer)", "W1: ask 24 partners + 50 alumni → KPI: intros/week, proposal → win %", "Partner goodwill; cap at 2 asks per person."),
 "inbound": ("A sponsor page with a rate card, case studies and the partner form, plus listings on fest aggregators and boosted LinkedIn posts.", "4 team-weeks · Nisha · ₹70k (page, content, listings)", "W1: page live → KPI: qualified form fills/week, inbound → proposal %", "Lead quality; filter with a ₹50k minimum on the form."),
 "consortium": ("Sign 4 Mumbai fests to a joint MoU and sell one title package with multi-fest youth reach to national brands at ₹6–8 L.", "5 team-weeks · lead + 1 · ₹60k (joint deck, research)", "W1–W3: MoUs from ≥3 fests, else stop → KPI: title meetings by W5", "Depends on other fests; the riskiest bet, so it's time-boxed."),
}
def bets_table():
    o = '<table class="tb bt" style="table-layout:fixed"><col style="width:28px"><col style="width:170px"><col><col style="width:96px"><col style="width:165px"><col style="width:175px"><col style="width:160px"><tr><th>#</th><th>Bet</th><th>Concept and why it works</th><th class="n">Base / stretch</th><th>Budget, team</th><th>Test → KPI</th><th>Risk, dependency, overlap</th></tr>'
    for i, b in enumerate(bets):
        c = concepts[b["key"]]; col = [INK, BL3, BL, ST, OR][i]
        o += f'<tr><td><span class="rk" style="background:{col}">{i+1}</span></td><td><b>{b["name"].split(" ",1)[1]}</b><div class="s">{b["timeline"]} · score {b["score"]}</div></td><td>{c[0]} <i>{b["why"].split(". ")[0].rstrip(".")}.</i></td><td class="n"><b>{L(b["base"])}</b><div class="s">{L(b["stretch"])}</div></td><td>{c[1]}</td><td>{c[2]}</td><td class="s2">{c[3]}</td></tr>'
    return o + "</table>"

rejects = [("Cold email blasts", f"0 deals from 91 brands; {L(EV['Brand Discovery Email']['open_value'])} stuck; 7.7% opt-outs"),
           ("Mass LinkedIn outreach", f"30 replies but 0 of 8 proposals won"),
           ("Reviving dormant conversations", "0 of 6 proposals won; dormant brands stay dormant"),
           ("In-kind / barter deals", "Doesn't count as cash; uses inventory we can sell"),
           ("Pay-after-fest performance deals", "Cash lands after the fest, outside our goal"),
           ("Celebrity headliner to lure sponsors", "₹10 L+ upfront, cash-negative before the fest")]

s2 = f'''<section class="slide">{top(1)}
<div class="head"><h1>Where we place our bets: <span>5 ranked bets: 3 doubled down, 1 time-boxed, 6 rejected</span></h1>
<p>Priority score = expected base cash (₹ L) × confidence ÷ team-weeks. <b>B1–B3 deliver {sum(b["base"] for b in bets[:3])/TOT["base"]["cash"]:.0%} of base cash</b> for 52% of the effort.</p></div>
<div class="body" style="grid-template-columns:420px 1fr;grid-template-rows:1fr 210px">
  {box("Prioritisation: value vs effort (bubble size = confidence)", bubble() + f'<div class="cap">Confidence: B1 0.85 (known partners), B3 0.80 and B2 0.75 (8/9 and 9/9 wins in 2025, with a scale haircut), B4 0.70, B5 0.30 (no precedent).</div>', bs="padding:4px 10px")}
  {box("Ranked bets: concept, contribution, resources, timeline and test", bets_table(), bs="padding:4px 8px")}
  <div style="display:grid;grid-template-columns:620px 360px 1fr;gap:12px;grid-column:span 2">
    {box("Execution timeline (10-week sales window)", gantt(), bs="padding:6px 8px")}
    {box("₹3 L budget allocation", budget_bar() + f'<div class="dd"><b style="color:{GR}">DOUBLE DOWN:</b> B1 renewals (cheapest cash) and B2 + B3 referral flywheels (best 2025 win rates).</div><div class="dd"><b style="color:{AM}">TIME-BOX:</b> B5 consortium. ₹60k test, stop at W3 without 3 MoUs.</div>', h="or", bs="padding:6px 10px")}
    {box("Rejected or deprioritised, and why", "".join(f'<div class="rj">{ico("x",16,RD)}<div><b>{n}:</b> {w}</div></div>' for n, w in rejects), h="rd", bs="padding:6px 10px")}
  </div>
</div>
{foot("Base/stretch contributions are cash collected per bet from the slide 1 model. Effort in team-weeks is an estimate. B2 and B3 can surface the same brand: the CRM dedupes by brand ID so it isn't counted twice. Kabir Shah moves from cold outbound into intro sourcing (B3).", 2)}
</section>'''

# ====================== SLIDE 3 ======================
TH = [("B1 Renewals", "Renewal rate × upgrade uptake", "Partners see weak ROI", "Renewal meetings booked by W2", "≥ 60%", "30–60%: founder call + results report", "< 30% → move Riya to B3"),
      ("B2 Creator referrals", "Fit of referred brands", "Low-fit brands; fee leakage", "Referred brands/week; referred → proposal", "≥ 4/wk and ≥ 40%", "2–4/wk: tighten creator brief", "< 2/wk by W4"),
      ("B3 Warm intros", "Intro volume", "Alumni fatigue", "Intros/week; proposal → win", "≥ 4/wk and ≥ 60% win", "30–60% win: re-qualify", "< 30% win after 5 proposals"),
      ("B4 Inbound engine", "Form-fill quality", "Spam, low tickets", "Qualified fills/week", "≥ 3/wk", "1–3: change aggregator mix", "< 1/wk by W4"),
      ("B5 Consortium", "Fest alignment", "Coordination delays", "Fest MoUs signed by W3", "≥ 3 MoUs", "2: sell title solo + 1 partner fest", "< 2 → stop, keep ₹30k")]
def th_table():
    o = '<table class="tb th"><tr><th>Bet</th><th>Critical variable</th><th>Biggest risk</th><th>Leading signal</th><th class="gr">SCALE if</th><th class="am">CHANGE if</th><th class="rd">STOP if</th></tr>'
    for r in TH:
        o += f'<tr><td><b>{r[0]}</b></td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td class="gr2">{r[4]}</td><td class="am2">{r[5]}</td><td class="rd2">{r[6]}</td></tr>'
    return o + "</table>"

def lead_chart():
    W, H = 300, 176; o = f'<svg width="{W}" height="{H}"><line x1="20" y1="140" x2="{W-10}" y2="140" stroke="#9CA3AF"/>'
    data = [("Meeting within 7 days", 24, 42, GR), ("No meeting within 7 days", 0, 15, RD)]
    for i, (n, w, t, c) in enumerate(data):
        x = 50 + i * 130; h = w / t * 110 if t else 0
        o += f'<rect x="{x}" y="{140-max(h,3):.0f}" width="80" height="{max(h,3):.0f}" fill="{c}"/><text x="{x+40}" y="{140-max(h,3)-8:.0f}" text-anchor="middle" font-size="18" font-weight="800" fill="{c}">{w/t:.0%}</text>'
        o += f'<text x="{x+40}" y="156" text-anchor="middle" font-size="10.5" font-weight="700" fill="{TX}">{n}</text><text x="{x+40}" y="169" text-anchor="middle" font-size="10" fill="{SUB}">{w} of {t} brands signed</text>'
    return o + "</svg>"

guards = [("Pipeline coverage", "Weighted pipeline ≥ 1.5× the remaining target from W4 to W8"), ("Speed to meeting", "≥ 70% of new conversations hold a meeting within 7 days"),
          ("Stale deals", "< 20% of open deals unchanged for 14+ days"), ("Cash discipline", "≥ 50% of signed value collected by T-14; 100% by T-7")]
loop = [("eye", "Measure", "As-of snapshot: funnel, targets vs actuals, forecast, cash"), ("warn", "Diagnose", "Auto-flags stalled channels, owner overload, stale deals, cash gaps"),
        ("target", "Decide", "Thresholds turn each bet scale / change / stop automatically"), ("check", "Act", "One click (or the copilot) creates an owned, dated task; analytics update")]
copilot = ['"Why are we behind the partnership goal?"', 'calls get_kpis, get_funnel(by campaign) and calculate', 'Evidence: 3 cold channels, 0 of 21 proposals won. Assumption: forecast method', 'propose_task("Move stalled cold-channel deals to Riya and Nisha", due W+1)', 'User confirms, the task lands in the tracker, the dashboard updates']

s3 = f'''<section class="slide">{top(2)}
<div class="head"><h1>How we'll know it's working: <span>leading signals, hard thresholds, a command center</span></h1>
<p>Monday review. <b>A bet below its stop line is cut that week</b>; its people and budget move to the best performer.</p></div>
<div class="body" style="grid-template-columns:1fr 320px;grid-template-rows:auto 1fr">
  {box("Scale / change / stop thresholds, per bet", th_table(), bs="padding:4px 8px")}
  {box("Proof the leading signal works (2025 data)", lead_chart() + '<div class="cap">Brands with an opportunity in 2025. A meeting within 7 days of first touch is the earliest reliable signal of a deal.</div>', h="or", bs="padding:4px 10px")}
  <div style="display:grid;grid-template-columns:740px 1fr;gap:12px;grid-column:span 2;min-height:0">
    {box("The Growth Center (working product): dashboard + management + AI copilot", f'<div class="shot"><img src="img/app_overview.png"><span class="cl" style="left:27%;top:2%">① as-of slider: no future data leaks into past snapshots</span><span class="cl" style="left:20%;top:6.5%">② targets vs actuals + projection</span><span class="cl" style="left:52%;top:53.5%">③ diagnosis → "+ Task"</span><span class="cl" style="left:77%;top:30%;white-space:nowrap">④ AI copilot, 16 data tools</span></div>', bs="padding:0")}
    <div style="display:grid;grid-template-rows:auto auto 1fr;gap:10px;min-height:0">
      {box("Weekly operating loop", '<div class="loop">' + "".join(f'<div class="lp">{ico(i,22,"#fff")}<b>{a}</b><span>{d}</span></div>' for i, a, d in loop) + "</div>", bs="padding:6px 8px")}
      {box("Portfolio guardrails (watched daily)", "".join(f'<div class="gd">{ico("flag",16,BL)}<div><b>{a}:</b> {b}</div></div>' for a, b in guards), bs="padding:4px 10px;display:grid;grid-template-columns:1fr 1fr;gap:2px 12px")}
      {box("AI copilot: from question to action, grounded in live data", '<div class="cp">' + "".join(f'<div class="cs"><span>{k+1}</span>{t}</div>' for k, t in enumerate(copilot)) + '</div><div class="cap">It says so when the data can\'t answer, for example: "Did activations raise attendance?" The sponsor data links activations to campaigns but cannot show uplift.</div>', h="or", bs="padding:6px 10px")}
    </div>
  </div>
</div>
{foot("Thresholds are pre-committed before launch to avoid sunk-cost bias. The threshold engine runs live in the product (2026 plan tab) on the 2025 data: B2–B4 proxies read SCALE and cold outbound reads STOP.", 3)}
</section>'''

CSS = '''
*{box-sizing:border-box;margin:0;padding:0}
@page{size:1600px 900px;margin:0}
body{font-family:"Open Sans",Arial,sans-serif;color:#111827;background:#888;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.slide{width:1600px;height:900px;position:relative;overflow:hidden;background:#fff;page-break-after:always;display:flex;flex-direction:column}
.top{height:44px;background:#0B1F3A;color:#fff;display:flex;align-items:center;padding:0 0 0 22px;flex-shrink:0}
.lg{display:flex;align-items:center;gap:12px}.lg b{font-size:19px;letter-spacing:1px}.lg span{font-size:12px;color:#AFC0D8}
.track{display:flex;margin-left:auto;height:44px}
.track span{display:flex;align-items:center;font-size:11.5px;font-weight:700;color:#8FA5C4;padding:0 24px 0 28px;background:#132B4F;clip-path:polygon(0 0,calc(100% - 13px) 0,100% 50%,calc(100% - 13px) 100%,0 100%,13px 50%);margin-left:-7px}
.track span.on{background:#E8833A;color:#fff}.track span.done{background:#1F3F6E;color:#D7E1EE}
.nm{background:#fff;color:#0B1F3A;font-weight:800;font-size:13px;height:44px;display:flex;align-items:center;padding:0 18px;margin-left:6px}
.head{display:flex;align-items:flex-end;gap:22px;padding:10px 22px 8px;border-bottom:3px solid #E8833A;flex-shrink:0}
.head h1{white-space:nowrap;font-size:22px;font-weight:800;color:#0B1F3A;line-height:1.2;flex:1.55}.head h1 span{color:#2B579A}
.head p{flex:1;font-size:12.5px;color:#374151;line-height:1.4}.head p b{color:#0B1F3A}
.body{flex:1;display:grid;gap:10px;padding:10px 22px 6px;min-height:0}
.foot{height:24px;flex-shrink:0;display:flex;align-items:center;padding:0 22px;font-size:9.5px;color:#6B7280;border-top:1px solid #D6DCE5;gap:16px}
.foot b{margin-left:auto;color:#0B1F3A;font-size:11px;white-space:nowrap}
.bx{border:1.5px solid #0B1F3A;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.bh{background:#0B1F3A;color:#fff;font-size:11.5px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;padding:5px 10px;flex-shrink:0}
.bh.or{background:#E8833A}.bh.rd{background:#B91C1C}
.bb{flex:1;min-height:0}
.tb{width:100%;border-collapse:collapse;font-size:11.5px}
.tb th{background:#F3F5F8;color:#374151;font-size:10.5px;text-align:left;padding:4px 6px;border-bottom:2px solid #0B1F3A;line-height:1.25}
.tb td{padding:3px 6px;border-bottom:1px solid #E5E7EB;vertical-align:top;line-height:1.3}
.tb .n{text-align:right;white-space:nowrap}
.tb .s{color:#6B7280;font-size:10.5px}
.ft td.ev{color:#374151;font-size:10.5px;max-width:250px}
.ft tr.cold td{background:#FEF2F2}
.ft tr.tot td{background:#0B1F3A;color:#fff;font-weight:700}.ft tr.tot .s{color:#AFC0D8}
.sc{display:inline-block;color:#fff;font-weight:800;padding:1px 7px;border-radius:3px}
.cap{font-size:10.5px;color:#4B5563;line-height:1.35;margin-top:4px}
.cy{display:flex;gap:8px;font-size:11.5px;line-height:1.33;padding:4px 0;border-bottom:1px dashed #E5E7EB}
.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:2px}
.kp div{background:#F3F5F8;padding:4px 6px;font-size:10.5px;color:#4B5563;line-height:1.25}.kp b{display:block;font-size:15px;color:#0B1F3A}
.cn{display:flex;gap:8px;align-items:flex-start;font-size:11px;line-height:1.32;background:#F3F5F8;padding:6px 8px}.cn b{display:block;color:#0B1F3A;font-size:12.5px}
.bt td{font-size:12.6px;padding:7px 6px;line-height:1.38}.bt td i{color:#1F3F6E}
.rk{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;color:#fff;font-weight:800;font-size:12px}
.s2{font-size:10.8px;color:#374151}
.dd{font-size:11.5px;line-height:1.35;margin-top:4px}
.rj{display:flex;gap:7px;font-size:11.3px;line-height:1.3;padding:3px 0;border-bottom:1px solid #F1F1F1}
.th th.gr{background:#DCFCE7;color:#15803D}.th th.am{background:#FEF3C7;color:#B45309}.th th.rd{background:#FEE2E2;color:#B91C1C}
.th td.gr2{color:#15803D;font-weight:700}.th td.am2{color:#92400E}.th td.rd2{color:#B91C1C;font-weight:700}
.th td{font-size:11.5px}
.shot{position:relative;height:100%;overflow:hidden;background:#0B1F3A}
.shot img{width:100%;display:block}
.cl{position:absolute;background:#E8833A;color:#fff;font-size:11px;font-weight:800;padding:3px 7px;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.loop{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.lp{background:#2B579A;color:#fff;padding:7px 8px 8px 14px;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,0 100%,10px 50%);display:flex;flex-direction:column;gap:2px;font-size:10.5px;line-height:1.3}
.lp:first-child{clip-path:polygon(0 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,0 100%);padding-left:8px;background:#0B1F3A}.lp:nth-child(4){background:#E8833A}
.lp b{font-size:12.5px}
.gd{display:flex;gap:6px;font-size:11.2px;line-height:1.3;padding:4px 0;border-bottom:1px solid #F1F1F1}
.cp{display:flex;flex-direction:column;gap:3px}
.cs{display:flex;gap:7px;align-items:center;font-size:11.3px;background:#F3F5F8;padding:4px 7px;font-family:Consolas,monospace}
.cs span{background:#E8833A;color:#fff;font-weight:800;min-width:18px;height:18px;display:grid;place-items:center;border-radius:50%;font-family:"Open Sans";font-size:10.5px}
'''
html = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><title>Vikram Rajendraprasad Kanaujiya · RISA Growth APM · Sponsorship</title>
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap" rel="stylesheet"><style>{CSS}</style></head><body>{SPRITE}{s1}{s2}{s3}</body></html>'''
open(os.path.join(HERE, "deck.html"), "w", encoding="utf-8").write(html)
print("ok")
