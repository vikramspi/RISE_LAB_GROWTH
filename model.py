# Sponsorship growth model for the 2026 Mumbai edition, calibrated on the CampusFest 2025 sponsor dataset.
# Outputs model.json (used by the deck and README) and prints every intermediate number.
import json, os, collections, statistics, datetime as dt
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))

def load():
    wb = openpyxl.load_workbook(os.path.join(HERE, "data", "Sponsor_Dataset.xlsx"), read_only=True, data_only=True)
    out = {}
    for ws in wb.worksheets:
        rows = [r for r in ws.iter_rows(values_only=True) if any(v not in (None, "") for v in r)]
        out[ws.title] = [dict(zip(rows[0], r)) for r in rows[1:]]
    return out

S = load()
def dedup(rows, k):
    d = {}
    for r in rows: d[r[k]] = r
    return list(d.values())

I = dedup(S["Sponsor interactions"], "interaction_id")
OH = dedup(S["Opportunity history"], "history_id")
OPP = {o["opportunity_id"]: o for o in S["Partner opportunities"]}
latest = {}
reached = collections.defaultdict(set)
for r in OH:
    reached[r["opportunity_id"]].add(r["stage"])
    if r["opportunity_id"] not in latest or r["effective_at"] > latest[r["opportunity_id"]]["effective_at"]:
        latest[r["opportunity_id"]] = r

CH = ["Warm Partner Introductions", "Creator Network Referrals", "Partner Interest Form", "Brand Discovery Email", "Brand Leader LinkedIn", "Past Conversation Revival"]
ev = {}
for c in CH:
    ii = [i for i in I if i["campaign_name"] == c]
    brands = {i["brand_id"] for i in ii}
    conv = {i["brand_id"] for i in ii if i["event_type"] in ("replied", "introduction_received", "web_inbound", "meeting_held")}
    ops = [o for o in latest if OPP[o]["originating_campaign_name"] == c]
    prop = [o for o in ops if reached[o] & {"proposal_sent", "negotiating", "partner_confirmed"} or latest[o]["stage"] in ("proposal_sent", "negotiating", "partner_confirmed")]
    won = [o for o in ops if latest[o]["stage"] == "partner_confirmed"]
    val = sum(latest[o]["confirmed_value_inr"] for o in won)
    ev[c] = dict(brands=len(brands), conversations=len(conv), opps=len(ops), proposals=len(prop), won=len(won), value=val,
                 open_value=sum(latest[o]["proposed_value_inr"] for o in ops if latest[o]["stage"] not in ("partner_confirmed", "lost", "withdrawn")))
    print(f"{c:28s} {ev[c]}")

won_all = [latest[o] for o in latest if latest[o]["stage"] == "partner_confirmed"]
base_cash = sum(r["confirmed_value_inr"] for r in won_all)
avg_deal = statistics.mean(r["confirmed_value_inr"] for r in won_all)
first_touch = {}
for i in I: first_touch[i["brand_id"]] = min(first_touch.get(i["brand_id"], i["occurred_at"]), i["occurred_at"])
cycle = sorted((r["effective_at"] - first_touch[r["brand_id"]]).days for r in won_all)
owners = collections.Counter(b["owner_name"] for b in S["Brands"])
won_owner = collections.Counter(r["owner_name"] for r in won_all)
print("2025 confirmed", len(won_all), base_cash, "avg", round(avg_deal), "median cycle", statistics.median(cycle), "owners", owners, won_owner)

def laplace(w, n): return (w + 1) / (n + 2)

# ---------------- 2026 plan: channel funnel ----------------
# rates: prospect->conversation, conversation->proposal, proposal->signed; deal = avg signed value (INR); evidence string
warm = ev["Warm Partner Introductions"]; cre = ev["Creator Network Referrals"]; inb = ev["Partner Interest Form"]
HAIR = 0.80  # scale haircut on small-sample 2025 win rates
channels = [
  dict(key="renew", name="Renewals + upgrades (2025 partners)", evidence=f"{len(won_all)} partners signed in 2025; they already know the ROI",
       base=dict(prospects=len(won_all), conv=0.90, prop=0.85, win=0.70, deal=110000),
       stretch=dict(prospects=len(won_all), conv=0.95, prop=0.90, win=0.80, deal=130000)),
  dict(key="warm", name="Warm intros (alumni + partner referrals)", evidence=f"2025: {warm['won']}/{warm['proposals']} proposals won from {warm['brands']} brands",
       base=dict(prospects=35, conv=0.85, prop=0.70, win=round(laplace(warm['won'], warm['proposals']) * HAIR, 2), deal=95000),
       stretch=dict(prospects=50, conv=0.90, prop=0.85, win=round(laplace(warm['won'], warm['proposals']), 2), deal=105000)),
  dict(key="creator", name="Creator & community referrals", evidence=f"2025: {cre['opps']}/{cre['brands']} brands became deals-in-play, {cre['won']}/{cre['proposals']} won",
       base=dict(prospects=40, conv=0.85, prop=round(cre['opps'] / cre['brands'], 2), win=round(laplace(cre['won'], cre['proposals']) * HAIR, 2), deal=85000),
       stretch=dict(prospects=60, conv=0.90, prop=0.50, win=round(laplace(cre['won'], cre['proposals']), 2), deal=95000)),
  dict(key="inbound", name="Inbound (sponsor page + fest aggregators)", evidence=f"2025: {inb['opps']}/{inb['brands']} inbound brands reached proposal, {inb['won']}/{inb['proposals']} won",
       base=dict(prospects=35, conv=0.95, prop=round(inb['opps'] / inb['brands'], 2), win=round(laplace(inb['won'], inb['proposals']) * HAIR, 2), deal=90000),
       stretch=dict(prospects=55, conv=1.00, prop=0.45, win=round(laplace(inb['won'], inb['proposals']), 2), deal=100000)),
  dict(key="consortium", name="Mumbai Fest Consortium (title + associate)", evidence="New: bundled reach of 4 Mumbai fests for national brands",
       base=dict(prospects=12, conv=0.50, prop=0.50, win=0.30, deal=600000),
       stretch=dict(prospects=18, conv=0.60, prop=0.60, win=0.40, deal=800000)),
  dict(key="cold", name="Cold email / LinkedIn / revival", evidence="2025: 0 of 33 cold opportunities closed (148 brands touched)",
       base=dict(prospects=0, conv=0, prop=0, win=0, deal=0),
       stretch=dict(prospects=0, conv=0, prop=0, win=0, deal=0)),
]
COLLECT = {"base": 0.90, "stretch": 0.95}

out = {"evidence": ev, "y2025": dict(confirmed=len(won_all), value=base_cash, avg_deal=round(avg_deal), median_cycle_days=statistics.median(cycle),
       cycle_days=cycle, owners=dict(owners), won_by_owner=dict(won_owner), targets=[{k: (str(v) if isinstance(v, dt.datetime) else v) for k, v in t.items()} for t in S["Targets"]]
       ), "channels": [], "totals": {}}
for sc in ("base", "stretch"):
    tot = dict(prospects=0, conversations=0, proposals=0, deals=0, signed=0, cash=0)
    for ch in channels:
        p = ch[sc]
        conv = p["prospects"] * p["conv"]; prop = conv * p["prop"]; deals = prop * p["win"]; signed = deals * p["deal"]; cash = signed * COLLECT[sc]
        ch.setdefault("calc", {})[sc] = dict(conversations=round(conv, 1), proposals=round(prop, 1), deals=round(deals, 1), signed=round(signed), cash=round(cash))
        for k, v in (("prospects", p["prospects"]), ("conversations", conv), ("proposals", prop), ("deals", deals), ("signed", signed), ("cash", cash)):
            tot[k] += v
    out["totals"][sc] = {k: round(v, 1) for k, v in tot.items()}
    print(sc.upper(), {k: round(v, 1) for k, v in tot.items()})
    for ch in channels: print("   ", ch["key"], ch[sc], ch["calc"][sc])
out["channels"] = channels
out["collect"] = COLLECT
open(os.path.join(HERE, "model.json"), "w").write(json.dumps(out, indent=1, default=str))
