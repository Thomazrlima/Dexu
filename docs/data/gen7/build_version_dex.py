import csv,json,pathlib,collections
D=pathlib.Path(__file__).parent;C=pathlib.Path('/tmp/dexu-sinnoh/csv');O=D/'output'
def read(n):return list(csv.DictReader(open(C/f'{n}.csv')))
sp={r['id']:r for r in read('pokemon_species')}; pk={r['id']:r for r in read('pokemon')}
names={r['pokemon_species_id']:r['name'] for r in read('pokemon_species_names') if r['local_language_id']=='9'}
types={r['id']:r['identifier'] for r in read('types')};curr=collections.defaultdict(dict);past=collections.defaultdict(lambda:collections.defaultdict(dict))
for r in read('pokemon_types'):curr[r['pokemon_id']][r['slot']]=r['type_id']
for r in read('pokemon_types_past'):
 if int(r['generation_id'])>=7:past[r['pokemon_id']][int(r['generation_id'])][r['slot']]=r['type_id']
def historical(pid):
 d=past[pid][min(past[pid])] if past[pid] else curr[pid]
 return [types[d[k]] for k in sorted(d)]
numbers=collections.defaultdict(dict)
for r in read('pokemon_dex_numbers'):numbers[int(r['pokedex_id'])][int(r['species_id'])]=int(r['pokedex_number'])
# All pre-GenVII and GenVII national references through Melmetal; no availability implication.
national=[[i,names[str(i)],int(sp[str(i)]['generation_id']),historical(str(i))] for i in range(1,810)]
out={'schemaVersion':1,'referenceGeneration':7,'source':'https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv','nationalReference':national,'descriptionStatus':'PT-BR descriptions pending; do not substitute another edition','versions':{}}
for g in ['sun','moon','ultra-sun','ultra-moon','lets-go-pikachu','lets-go-eevee']:
 p=json.load(open(O/(g+'.json')));vd=p['versionDex'];idx=vd['pokedexIds'][0]
 natives=collections.defaultdict(list)
 for e in p['entries']:natives[p['formSpeciesIds'].get(str(e[0]),e[0])].append({'variantId':e[0],'slug':e[1],'types':e[3]})
 entries=[]
 for i in vd['speciesIds']:
  # use version local forms for native types without silently assigning native status to non-verified
  b=national[i-1];entries.append({'speciesId':i,'name':b[1],'generation':b[2],'regionalNumber':numbers[idx][i],'historicalDefaultTypes':b[3],'verifiedCampaignVariants':natives[i],'campaignStatus':'verified' if natives[i] else 'not-verified'})
 assert len(entries)==len(numbers[idx])
 out['versions'][g]={'scope':'regional','pokedexId':idx,'nationalReferenceIds':p['nationalDex']['speciesIds'],'entries':entries}
(O/'gen7-version-dex.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print([(g,len(v['entries'])) for g,v in out['versions'].items()])
