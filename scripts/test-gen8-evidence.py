#!/usr/bin/env python3
import argparse,csv,json,collections,hashlib
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('--csv',type=Path,required=True);parser.add_argument('--out',type=Path,default=Path('src/data/pending'));args=parser.parse_args()
ROOT=args.out
CSV=args.csv
data={g:json.loads((ROOT/f'{g}.json').read_text()) for g in ('sword','shield','brilliant-diamond','shining-pearl','legends-arceus')}
pokemon={int(r['id']):r for r in csv.DictReader((CSV/'pokemon.csv').open())}
moves=collections.defaultdict(set)
for r in csv.DictReader((CSV/'pokemon_moves.csv').open()):
 if int(r['version_group_id']) in (20,23,24):moves[(int(r['version_group_id']),int(r['pokemon_id']))].add((int(r['move_id']),int(r['pokemon_move_method_id']),int(r['level'])))
eggs=collections.defaultdict(set)
for r in csv.DictReader((CSV/'pokemon_egg_groups.csv').open()):eggs[int(r['species_id'])].add(r['egg_group_id'])
for game,d in data.items():
 entries={x[0]:x for x in d['entries']};group=d['versionGroupId'];species={int(pokemon[p]['species_id']) for p in entries};known=set(x[0] for x in d['moves'])
 assert len(entries)==len(d['entries'])
 assert set(d['acquisitionEvidence'])==set(map(str,entries))
 assert len(d['versionDex']['speciesIds'])=={20:400,23:151,24:242}[group]
 assert d['rules']['abilitySystem']==('none' if group==24 else 'normal-slots-only')
 assert d['contentScope']['partial'] and d['contentScope']['excludeTransfers'] and d['contentScope']['includedDlc']==[]
 assert len(d['eligibleMoveRelations'])==len(entries)
 for pid,row in entries.items():
  raw={tuple(x) for x in row[-1]};eligible={tuple(x) for x in d['eligibleMoveRelations'][str(pid)]}
  assert raw<=moves[group,pid] and eligible<=raw
  assert {x[0] for x in raw}<=known
  proof=d['acquisitionEvidence'][str(pid)]
  assert proof['source'].startswith('https://') and proof['conditions'] and proof['locator']
  if len(row[4])==4:assert row[4][-1] in entries
  assert not row[1].endswith('-gmax')
  if 'bicicleta aquática' in proof['conditions'] and row[4][0]=='Max Raid':assert 'rating-1-star' not in proof['conditions'] and 'rating-2-star' not in proof['conditions']
  if pid>10000:assert d['formSpeciesIds'][str(pid)]==int(pokemon[pid]['species_id'])
  for mid,method,level in eligible:
   if method==4:assert str(mid) in d['moveMachines'] and d['moveMachines'][str(mid)]['acquisition']['source'].startswith('https://')
   if method==3:assert str(mid) in d['tutorAccess']['evidence']
   if method==2:
    e=d['eggAccess']['evidence'][f'{pid}:{mid}'];f=e['fatherSpeciesId'];m=e['motherSpeciesId']
    assert f in entries and m in entries and set(e['sharedEggGroups'])<=eggs[f]&eggs[m]
    assert any(a==mid and b==1 and c>0 for a,b,c in moves[group,f])
  if group==24:assert not row[5]
 if group==20:
  assert not ({772,773,888,889}&species) and 890 in species
  assert len({v['number'] for v in d['moveMachines'].values() if v['kind']=='tr'})==100
  assert {588,589,616,617}<=species
 if group==23:
  assert not ({151,385,490}&species)
  assert d['rules']['fieldSystem']=='poketch' and d['contentScope']['excludeNationalDexRequired']
 if group==24:
  assert {489,490,483,484,902,903,904,899,900,901}<=species and not ({493,491,492,905}&species)
  assert len(d['tutorAccess']['verifiedMoveIds'])==61
  assert not d['abilities'] and not d['rules']['hasConventionalTurns']
  assert not d.get('eggAccess') and not d.get('moveMachines')
 print(game,len(species),len(entries),sum(map(len,d['eligibleMoveRelations'].values())),len(d.get('eggAccess',{}).get('evidence',{})),hashlib.sha256((ROOT/f'{game}.json').read_bytes()).hexdigest())
assert 408 in {x[0] for x in data['brilliant-diamond']['entries']} and 410 not in {x[0] for x in data['brilliant-diamond']['entries']}
assert 410 in {x[0] for x in data['shining-pearl']['entries']} and 408 not in {x[0] for x in data['shining-pearl']['entries']}
