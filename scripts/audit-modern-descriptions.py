#!/usr/bin/env python3
"""Verify exact source hashes and scope; this cannot judge semantic fluency."""
import argparse,csv,json,hashlib,collections,pathlib,re
p=argparse.ArgumentParser();p.add_argument('--csv',required=True);p.add_argument('--out',required=True);a=p.parse_args()
src=pathlib.Path(a.csv);out=pathlib.Path(a.out)
index=json.load(open(out/'index.json'));raw=collections.defaultdict(dict);official=collections.Counter()
for r in csv.DictReader(open(src/'pokemon_species_flavor_text.csv')):
 v=int(r['version_id']);i=int(r['species_id']);lang=int(r['language_id'])
 if lang==9:raw[v][i]=r['flavor_text']
 if lang==13:official[v]+=1
assert index['sourceRevision']=='acf7a9d3a061c6865648e8dc6ce970ae664962fc'
assert index['officialPtBrRows']==0
assert hashlib.sha256((src/'pokemon_species_flavor_text.csv').read_bytes()).hexdigest()==index['sourceCsvSha256']
rows=adapted=reviewed=pending=0
for g,c in index['games'].items():
 f=out/(g+'.json');x=json.load(open(f));v=c['versionId']
 assert x['game']==g and x['versionId']==v and x['language']=='pt-br' and x['official'] is False
 assert x['sourceLanguageId']==9 and official[v]==0
 assert x['sourceHashes']=={str(i):hashlib.sha256(t.encode()).hexdigest() for i,t in raw[v].items()},g
 assert set(x['entries'])|set(map(str,x['unavailable']))==set(x['sourceHashes']) and not(set(x['entries'])&set(map(str,x['unavailable'])))
 assert set(map(str,x['aiReviewedIds']))<=set(x['entries'])
 assert all(isinstance(t,str) and 8<=len(t)<=320 and not re.search(r'⁇|<unk>|\ufffd|>>',t) for t in x['entries'].values())
 assert len(x['entries'])==c['adaptedCount'] and len(x['sourceHashes'])==c['sourceCount']
 assert hashlib.sha256(f.read_bytes()).hexdigest()==c['sha256']
 rows+=c['sourceCount'];adapted+=c['adaptedCount'];reviewed+=c['aiReviewedCount'];pending+=c['rejectedOrPendingCount']
 print(f"{g}: {c['adaptedCount']}/{c['sourceCount']} source rows; individually AI-corrected {c['aiReviewedCount']}; unvalidated {c['rejectedOrPendingCount']}")
assert (rows,adapted,reviewed,pending)==(index['totalSourceRows'],index['adaptedEntries'],index['aiReviewedEntries'],index['pendingOrRejectedEntries'])
print(f'PASS exact game/scope/source SHA256, {adapted}/{rows} source rows, {reviewed} individually AI-corrected, {pending} pending. This is mechanical validation, not human review.')
