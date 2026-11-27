# Exports the original sponsor dataset (all rows, duplicates kept) to app/data.js for the web app.
import json, os, datetime as dt
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
SHEETS = {"Event": "event", "Targets": "targets", "Brands": "brands", "Sponsor contacts": "contacts", "Sponsor campaigns": "campaigns",
          "Sponsor interactions": "interactions", "Brand qualification": "qualification", "Partner opportunities": "opportunities",
          "Opportunity history": "opp_history", "Sponsor activations": "activations", "Field guide": "field_guide", "Read me": "readme"}

def iso(v):
    if isinstance(v, dt.datetime):
        return v.strftime("%Y-%m-%dT%H:%M:%S") + "+05:30"
    if isinstance(v, float) and v.is_integer():
        return int(v)
    return v

wb = openpyxl.load_workbook(os.path.join(HERE, "data", "Sponsor_Dataset.xlsx"), read_only=True, data_only=True)
out = {}
for ws in wb.worksheets:
    rows = [r for r in ws.iter_rows(values_only=True) if any(v not in (None, "") for v in r)]
    hdr = [h for h in rows[0]]
    out[SHEETS[ws.title]] = [{h: iso(v) for h, v in zip(hdr, r) if h} for r in rows[1:]]
os.makedirs(os.path.join(HERE, "app"), exist_ok=True)
with open(os.path.join(HERE, "app", "data.js"), "w", encoding="utf-8") as f:
    f.write("// Original CampusFest 2025 sponsor acquisition dataset (synthetic, supplied by RISA). Duplicates from import retries are kept on purpose.\n")
    f.write("window.SEED = " + json.dumps(out, ensure_ascii=False).replace("</", "<\\/") + ";\n")
print({k: len(v) for k, v in out.items()})
