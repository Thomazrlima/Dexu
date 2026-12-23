from pathlib import Path
from collections import defaultdict
import csv,json,hashlib
ROOT=Path('/tmp/dexu-gen6'); C=Path('/tmp/dexu-sinnoh/csv'); PUB=ROOT/'public/datasets'; REV='acf7a9d3a061c6865648e8dc6ce970ae664962fc'; PK='64cacb530903be80f5048c866e042cd58bc814ba'; SRC='https://github.com/PokeAPI/pokeapi/tree/'+REV+'/data/v2/csv'; P='https://github.com/kwsch/PKHeX/blob/'+PK+'/PKHeX.Core/Resources/byte/personal/personal_xy'; T='normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split()
def rows(n):return csv.DictReader((C/(n+'.csv')).open())
spec={int(x['id']):int(x['generation_id']) for x in rows('pokemon_species') if int(x['id'])<=721}
names={int(x['pokemon_species_id']):x['name'] for x in rows('pokemon_species_names') if x['local_language_id']=='9' and int(x['pokemon_species_id'])<=721}
types={int(x['id']):x['identifier'] for x in rows('types')}
past=defaultdict(lambda:defaultdict(list))
for x in rows('pokemon_types_past'):
 i=int(x['pokemon_id']);g=int(x['generation_id'])
 if i in spec:past[i][g].append((int(x['slot']),types[int(x['type_id'])]))
data=(ROOT/'pkhex/PKHeX.Core/Resources/byte/personal/personal_xy').read_bytes()
current={i:list(dict.fromkeys([T[data[i*64+6]],T[data[i*64+7]]])) for i in spec}
def write(n,d):
 p=PUB/n;p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')));print(p,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
write('national-dex-gen6.json',{'source':REV,'sources':{'pokeapi':SRC,'pkhex':P},'typeReferenceGeneration':6,'entries':[[i,names[i],spec[i],current[i]] for i in sorted(spec)]})
bygen={}
for g in range(1,7):
 variants={}
 for i in sorted(spec):
  if spec[i]>g:continue
  historical=[g0 for g0 in past[i] if g0>=g and g0<6]
  old=[t for _,t in sorted(past[i][min(historical)])] if historical else current[i]
  if old!=current[i]:variants[str(i)]=old
 bygen[str(g)]=variants
assert bygen['5']['35']==['normal'] and bygen['1']['81']==['electric'] and current[35]==['fairy'] and current[81]==['electric','steel']
write('national-types-historical-gen6.json',{'sourceRevision':REV,'source':SRC,'typeReferenceGeneration':6,'byGeneration':bygen,'coveredSpeciesByGeneration':{str(g):sum(v<=g for v in spec.values()) for g in range(1,7)}})
for game in ('x','y','omega-ruby','alpha-sapphire'):
 d=json.load((ROOT/'output'/f'{game}.json').open())
 write('version-dex/'+game+'.json',{'game':game,'sourceRevision':REV,'versionId':d['versionId'],'speciesIds':list(range(1,722)),'scope':'national','regionalSpeciesIds':d['versionDex']['speciesIds'],'regionalPokedexIds':d['versionDex']['pokedexIds'],'regionalScope':'kalos-central-coastal-mountain' if game in ('x','y') else 'hoenn-updated','source':SRC+'/pokemon_dex_numbers.csv','note':'National Dex reference, separate from the conditional native campaign catalog.'})
