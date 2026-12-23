"""Inspect raw version-specific PokéAPI CSVs; source revision is pinned in the audit.
Usage: python scripts/audit_hgss_encounters.py /path/to/pokeapi/data/v2/csv --version soulsilver
This is an audit helper, not a claim that all direct rows are obtainable before Red.
"""
import argparse
import csv
import json
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument("csv_dir",type=Path)
p.add_argument("--version",choices=("heartgold","soulsilver"),required=True)
args=p.parse_args()
def rows(name):
    with (args.csv_dir/name).open(encoding="utf-8-sig",newline="") as f:
        return list(csv.DictReader(f))
versions={r["identifier"]:r["id"] for r in rows("versions.csv")}
version=versions[args.version]
assert version in ("15","16")
encounters=[r for r in rows("encounters.csv") if r["version_id"]==version]
conditions={r["id"]:r["identifier"] for r in rows("encounter_condition_values.csv")}
mapped={}
for r in rows("encounter_condition_value_map.csv"):
    mapped.setdefault(r["encounter_id"],[]).append(conditions[r["encounter_condition_value_id"]])
areas={r["id"]:r for r in rows("location_areas.csv")}
locations={r["id"]:r["identifier"] for r in rows("locations.csv")}
methods={r["id"]:r["identifier"] for r in rows("encounter_methods.csv")}
slots={r["id"]:r["encounter_method_id"] for r in rows("encounter_slots.csv")}
pokemon={r["id"]:r["identifier"] for r in rows("pokemon.csv")}
excluded={"story-progress-beat-red","other-received-kanto-starter","other-event-arceus-in-party","item-skull-fossil","item-armor-fossil"}
excluded.update(("item-dome-fossil","item-root-fossil") if args.version=="heartgold" else ("item-helix-fossil","item-claw-fossil"))
eligible=[]
for r in encounters:
    location=locations[areas[r["location_area_id"]]["location_id"]]
    method=methods[slots[r["encounter_slot_id"]]]
    c=mapped.get(r["id"],[])
    if location.startswith("unknown") or location in ("embedded-tower","sinjoh-ruins") or method=="pokemon-ranger" or any(x in excluded for x in c):
        continue
    if method=="npc-trade" and r["pokemon_id"] in ("374","208") and location in ("saffron-city","olivine-city"):
        continue
    eligible.append({"encounter":r,"location":location,"method":method,"conditions":c})
print(json.dumps({"game":args.version,"version_id":version,"raw_rows":len(encounters),"raw_species":len(set(r["pokemon_id"] for r in encounters)),"direct_rows":len(eligible),"direct_species":sorted(set(pokemon[r["encounter"]["pokemon_id"]] for r in eligible))},indent=2))
