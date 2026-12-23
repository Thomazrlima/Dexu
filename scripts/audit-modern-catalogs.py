#!/usr/bin/env python3
"""Independent source audit; requires pinned CSV files. No network, no writes to input snapshots."""
import argparse,csv,collections,json,pathlib,hashlib,re
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--csv',required=True);P.add_argument('--manifest',required=True);a=P.parse_args()
root=pathlib.Path(a.root);src=pathlib.Path(a.csv);manifest=pathlib.Path(a.manifest)
PIN='acf7a9d3a061c6865648e8dc6ce970ae664962fc';SPR='d7b009d97244ac1454f6ef44ed808ad5b9f8edab'
def read(n):return csv.DictReader(open(src/(n+'.csv'),encoding='utf8',newline=''))
def idx(n):return {int(r['id']):r for r in read(n)}
def load(p):return json.load(open(p))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pk=idx('pokemon');sp=idx('pokemon_species');ty={i:r['identifier']for i,r in idx('types').items()};moves=idx('moves');versions=idx('versions');vg=idx('version_groups');enc=idx('encounters')
raw=collections.defaultdict(set);tp=collections.defaultdict(list);th=collections.defaultdict(lambda:collections.defaultdict(list));ap=collections.defaultdict(dict);ah=collections.defaultdict(lambda:collections.defaultdict(dict));ch=collections.defaultdict(list);ma=collections.defaultdict(set);dx=collections.defaultdict(set)
for r in read('pokemon_moves'):raw[int(r['version_group_id']),int(r['pokemon_id'])].add(tuple(int(r[k])for k in ['move_id','pokemon_move_method_id','level']))
for r in read('pokemon_types'):tp[int(r['pokemon_id'])].append((int(r['slot']),ty[int(r['type_id'])]))
for r in read('pokemon_types_past'):th[int(r['pokemon_id'])][int(r['generation_id'])].append((int(r['slot']),ty[int(r['type_id'])]))
for r in read('pokemon_abilities'):ap[int(r['pokemon_id'])][int(r['slot'])]=int(r['ability_id'])if r['ability_id']else 0
for r in read('pokemon_abilities_past'):ah[int(r['pokemon_id'])][int(r['slot'])][int(r['generation_id'])]=int(r['ability_id'])if r['ability_id']else 0
for r in read('move_changelog'):
 if r['type_id']:ch[int(r['move_id'])].append((int(vg[int(r['changed_in_version_group_id'])]['order']),int(r['type_id'])))
for r in read('machines'):ma[int(r['version_group_id']),int(r['move_id'])].add(int(r['machine_number']))
for r in read('pokemon_dex_numbers'):dx[int(r['pokedex_id'])].add(int(r['species_id']))
names='black white black-2 white-2 x y omega-ruby alpha-sapphire sun moon ultra-sun ultra-moon lets-go-pikachu lets-go-eevee sword shield brilliant-diamond shining-pearl legends-arceus scarlet violet legends-za'.split()
special_forms={('omega-ruby',10085),('alpha-sapphire',10085),('lets-go-pikachu',10158),('lets-go-eevee',10159)}
def historical_types(i,g):
 prior=[x for x in th[i]if x>=g];return [t for _,t in sorted(th[i][min(prior)]if prior else tp[i])]
def abilities(i,g):
 out={}
 for s in (1,2,3):
  prior=[x for x in ah[i][s]if x>=g];out[s]=ah[i][s][min(prior)]if prior else ap[i].get(s)
 return out
def path_for(game):
 return root/'src/data'/('soulsilver-catalog.json' if game=='soulsilver'else 'pending/'+game+'.json')
def sprite_asset(game,d,ids):
 p=root/'src/data/pending';g=d['generation'];N=len(ids);out={'sourceRevision':SPR,'variantCount':N}
 if g==5:
  j=load(p/'sprites-audit-gen5.json');assert j['revision']==SPR;x=j['games'][game]['variants']
  for i in ids:
   for key in ('front','shiny','animated','shinyAnimated'):assert re.fullmatch('[0-9a-f]{40}',x[str(i)][key]['blobSha'])
  out.update({'manifest':'sprites-audit-gen5.json','static':N,'shiny':N,'animated':N,'kind':'original-gen5-gif','noCrossVersionFallback':True})
 elif g==6:
  j=load(p/'sprites-audit-gen6.json');assert j['revision']==SPR;x=j['games'][game]
  assert set(map(str,ids))<=set(x['front'])&set(x['shiny']);assert not x['animated']
  out.update({'manifest':'sprites-audit-gen6.json','static':N,'shiny':N,'animated':0,'kind':'static-game-model-render','noCrossVersionFallback':True})
 elif g==7:
  j=load(p/'gen7-sprites-audit.json');assert j['revision']==SPR;x=j['games'][game];e=x['entries'];assert set(map(str,ids))<=set(e)
  assert all(e[str(i)].get('static') for i in ids)
  ac=sum(bool(e[str(i)].get('animated',{}).get('url'))for i in ids)
  if game in ('sun','moon'):assert x['mode']=='cross-edition-visual-reference'
  out.update({'manifest':'gen7-sprites-audit.json','static':N,'shiny':x['counts'].get('shinyAnimated',0),'animated':ac,'kind':x['mode'],'nativeAnimationConfirmed':game not in ('sun','moon'),'missingAnimation':sorted(i for i in ids if not e[str(i)].get('animated',{}).get('url')),'noStaticShinyModel':x.get('noStaticShinyModel'),'fallback':x.get('fallback')})
 elif g==8:
  j=load(p/'gen8-sprite-manifest.json');assert j['sourceCommit']==SPR;x=j['editionCoverage'][game]
  assert not x['campaignNormalMissingVariantIds'] and not x['campaignShinyMissingVariantIds'] and not x['campaignIconMissingVariantIds']
  z=j['groups'][x['directory']];assert not z['truncated'];assert ids<=set(z['normalIds'])&set(z['shinyIds'])&set(z['iconIds'])
  out.update({'manifest':'gen8-sprite-manifest.json','staticIcons':N,'modelWebP':N,'shinyWebP':N,'kind':'version-group-native-model-webp','animationPolicy':'sample binary verified only; do not claim every WebP animated','noCrossVersionFallback':True})
 elif game in ('scarlet','violet'):
  j=load(p/'sv-sprites-audit.json');assert j['revision']==SPR;x=j['games'][game];assert set(map(str,ids))<=set(x['entries'])
  for i in ids:assert all(x['entries'][str(i)].get(k,{}).get('url') and x['entries'][str(i)][k].get('status')=='path-verified' for k in ('front','shiny','icon'))
  out.update({'manifest':'sv-sprites-audit.json','staticIcons':N,'modelWebP':N,'shinyWebP':N,'kind':'version-group-native-model-webp','animationPolicy':'decode before labeling animated','noCrossVersionFallback':True})
 else:
  j=load(p/'sprites-audit-za.json');assert j['revision']==SPR;x=j['games'][game]
  assert set(map(str,ids))<=set(x['front'])&set(x['shiny'])&set(x['icons'])
  out.update({'manifest':'sprites-audit-za.json','staticIcons':N,'modelWebP':N,'shinyWebP':N,'kind':'version-group-native-model-webp','animationPolicy':'sample binary verified only; decode before labeling animated','noCrossVersionFallback':True})
 out['manifestSha256']=digest(p/out['manifest']);return out
old=load(root/'docs/research/16-catalogs-audit.json')
out={'schemaVersion':1,'sourceRevision':PIN,'spriteRevision':SPR,'totalGames':38,'nationalSpecies':1025,'scope':'Partial audited native-before-cutoff candidate catalogs, not an assertion of exhaustive individual or joint legality; all 38 game-specific data files mechanically checked; historical 16 use previous source-audit evidence. Modern 22 rechecked against pinned CSVs.','sourceCsvSha256':{n:digest(src/(n+'.csv'))for n in ['versions','version_groups','pokemon','pokemon_species','pokemon_types','pokemon_types_past','pokemon_abilities','pokemon_abilities_past','pokemon_moves','moves','move_changelog','machines','encounters','pokemon_dex_numbers']},'games':[]}
for row in old['games']:
 game=row['game'];p=path_for(game);d=load(p);ids={e[0]for e in d['entries']};sids={int(pk[i]['species_id'])for i in ids};assert len(ids)==len(d['entries'])
 out['games'].append({'game':game,'generation':row['generation'],'versionId':row['versionId'],'versionGroupId':row['versionGroupId'],'cutoff':row['cutoff'],'catalogSha256':digest(p),'speciesCount':len(sids),'variantCount':len(ids),'compatibilityRows':sum(len(e[6])for e in d['entries']),'eligibleRows':sum(len(x)for x in d.get('eligibleMoveRelations',{}).values()),'legacyAudit':'docs/research/16-catalogs-audit.json','animation':row['animation'],'mascot':row['mascot']})
for game in names:
 p=path_for(game);d=load(p);g=d['generation'];v=d['versionId'];group=d['versionGroupId'];o=int(vg[group]['order']);assert d['source']==PIN and versions[v]['identifier']==game and int(versions[v]['version_group_id'])==group and int(vg[group]['generation_id'])==g
 ids={e[0]for e in d['entries']};sids={int(pk[i]['species_id'])for i in ids};assert len(ids)==len(d['entries'])
 forms=d.get('formSpeciesIds',{});assert all(int(pk[int(i)]['species_id'])==j for i,j in forms.items())
 m={x[0]:x for x in d['moves']};aset={x[0]for x in d['abilities']};h={tuple(z)for z in d.get('hiddenAbilitySlots',[])};alt={tuple(z)for z in d.get('alternateAbilitySlots',[])}
 eligible=d['eligibleMoveRelations'];learn={};methodcount=collections.Counter();numeric=0;numericbase=0;stringproof=0
 for mid,x in m.items():
  r=moves[mid];prior=sorted((a,b)for a,b in ch[mid]if a>o);t=ty[prior[0][1]if prior else int(r['type_id'])]
  c={1:'status',2:'physical',3:'special'}[int(r['damage_class_id'])]
  assert int(r['generation_id'])<=g and x[2] in (t,None) and x[3] in (c,'variable'),(game,mid,x,t,c)
 for e in d['entries']:
  i,slug,name,t,proof,ab,rows=e;sid=int(pk[i]['species_id']);assert slug==pk[i]['identifier'] and name and int(sp[sid]['generation_id'])<=g
  assert t==historical_types(i,g) and (i<=1025 or forms[str(i)]==sid)
  assert set(ab)<=aset and set(ab)<=set(abilities(i,g).values())|({69,120}if i==10016 else set())
  assert len(set(ab))==len(ab) and (not ab if d['rules']['abilitySystem']=='none'else bool(ab))
  assert sum((i,b) not in h|alt for b in ab)<=2
  assert len(proof)>=3 and proof[0] and proof[1] and (proof[2] or len(proof)>3);assert len(proof)<4 or proof[3] in ids
  if str(proof[2]).isdigit():
   r=enc[int(proof[2])];assert int(r['version_id'])==v
   if int(r['pokemon_id'])!=i:
    assert (game,i) in special_forms and int(pk[int(r['pokemon_id'])]['species_id'])==sid,(game,i,proof)
    numericbase+=1
   else:numeric+=1
  else:stringproof+=1
  learn[i]={tuple(z)for z in rows};assert len(learn[i])==len(rows) and learn[i]<=raw[group,i],(game,i,'raw learnset')
  assert all(z[0] in m for z in rows)
 # Gen VIII acquisitionEvidence is a separate source locator, not a raw row ID.
 directLocators=0
 for key,proof in d.get('acquisitionEvidence',{}).items():
  hit=re.search(r'encounters\.csv id=(\d+); version_id=(\d+)',proof.get('locator',''))
  if hit:
   r=enc[int(hit.group(1))];assert int(r['version_id'])==v and int(r['pokemon_id'])==int(key);directLocators+=1
 for i,aid in h:
  assert i in ids and aid in next(e[5]for e in d['entries']if e[0]==i) and f'{i}:{aid}' in d['hiddenAbilityProofs']
  assert abilities(i,g)[3]==aid,(game,i,aid,'hidden slot')
 for i,aid in alt:assert (game,i,aid)==('white',10016,69)and f'{i}:{aid}' in d['alternateAbilityProofs']
 for k,rows in eligible.items():
  i=int(k);assert i in ids and len(rows)==len({tuple(z)for z in rows})
  for mid,method,level in rows:
   assert (mid,method,level) in learn[i];methodcount[method]+=1
   if method==4:
    if d.get('moveMachines'):
     x=d['moveMachines'][str(mid)];n=x['number']+(100 if x['kind']=='tr'else 0);assert x.get('acquisition')
    else:n=m[mid][4];assert n in d['machineAccess']['verifiedNumbers']
    assert n in ma[group,mid],(game,i,mid,n)
   elif method==3:assert mid in d['tutorAccess']['verifiedMoveIds']
   elif method==2:
    q=d['eggAccess']['evidence'][f'{i}:{mid}']
    if q.get('type')=='DexNav':
     loc=q['source']
     if str(loc).isdigit():
      r=enc[int(loc)];assert int(r['version_id'])==v and int(r['pokemon_id'])==i
     else:assert str(loc).startswith('pkhex:')
    else:
     fa=q.get('fatherVariantId',q.get('fatherSpeciesId'));mo=q.get('motherVariantId',q.get('motherSpeciesId'));assert fa in ids|sids and mo in ids|sids
     assert any(r[0]==mid and r[1] in (1,3,4)for j in ids if j==fa or forms.get(str(j))==fa for r in eligible.get(str(j),[])),(game,i,mid,fa)
   else:assert method==1
 reg=d['versionDex'];expected=set().union(*(dx[x]for x in reg['pokedexIds']));assert set(reg['speciesIds'])==expected
 vf=root/'public/datasets/version-dex'/(game+'.json');disp=load(vf)
 assert disp['versionId']==v and set(disp['regionalSpeciesIds'])==expected and disp.get('sourceRevision')==PIN
 outside=sids-set(disp['speciesIds']);assert outside<=({863}if game in ('scarlet','violet') else set())
 if game in ('lets-go-pikachu','lets-go-eevee','legends-arceus','legends-za'):assert d['rules']['abilitySystem']=='none' and not methodcount[2]
 if game in ('legends-arceus','legends-za'):assert d['specialAdapterProof'] and d['cutoff']=='before-first-story-finale'
 assert d.get('contentScope',{}).get('includedDlc',[])==[]
 stats=d.get('speciesStats',{})
 if stats:
  assert ids<=set(map(int,stats)),(game,'missing native stat evidence')
  for i,st in stats.items():
   assert len(st['baseStats'])==6 and all(isinstance(n,int) and 1<=n<=255 for n in st['baseStats']),(game,i,'base stats')
   if game=='legends-arceus':assert 'evYield' not in st,(game,i,'no conventional EV yield')
   else:assert len(st['evYield'])==6 and all(isinstance(n,int) and 0<=n<=3 for n in st['evYield']),(game,i,'EV yield')
   if game in ('lets-go-pikachu','lets-go-eevee'):assert st['evYield']==[0]*6
 asset=sprite_asset(game,d,ids)
 out['games'].append({'game':game,'generation':g,'versionId':v,'versionGroupId':group,'cutoff':d['cutoff'],'catalogSha256':digest(p),'speciesCount':len(sids),'variantCount':len(ids),'compatibilityRows':sum(len(e[6])for e in d['entries']),'eligibleRows':sum(methodcount.values()),'eligibleUniquePairs':len({(int(i),r[0])for i,rs in eligible.items()for r in rs}),'eligibleMethodRows':dict(methodcount),'normalAbilityPolicy':d['rules']['abilitySystem'],'provenHiddenChoices':len(h),'alternateAbilityChoices':len(alt),'exactRawEncounterRows':numeric,'baseSpeciesGiftExceptionRows':numericbase,'additionalRawEncounterLocators':directLocators,'nonNumericSourceProofs':stringproof,'regionalDexCount':len(expected),'displayRosterCount':len(set(disp['speciesIds'])),'displayRosterScope':disp['scope'],'nativeOutsideDisplayRoster':sorted(outside),'versionDexSha256':digest(vf),'formCount':sum(i>1025 for i in ids),'hasSpeciesStats':bool(stats),'statsRows':len(stats),'nativeStatsRows':sum(str(i) in stats for i in ids),'specialMechanicProof':bool(d.get('specialAdapterProof')),'sprite':asset,'coverageLimit':'Source-backed candidate subset; opaque external ROM/guide locators not independently re-decoded here, individual relation proof is not simultaneous move/team legality.'})
 print(game,'PASS',len(sids),len(ids),sum(methodcount.values()))
out['limitations']=['Original Sun/Moon GIF assets not confirmed: USUM references explicitly cross-edition, prefer exact-generation static icons or clear label. USUM Poipole/Naganadel animated unavailable.','Gen VIII/IX WebP model paths are source-group exact; only decoded sample frames qualify as animated, static icons for lists/reduced motion.','Regional Pokédex, displayed compatibility roster, National reference and native campaign are separate; SV Perrserker #863 is verified native outside regional Dex.','PLA and ZA use special mechanics, no abilities/breeding/conventional turn-based claims; special adapter gate. LGPE no abilities, held items or breeding.','Stat metadata is separate from validated battle formula. LGPE has no EV system; PLA/ZA special formulas remain separately gated. Gen VI personal-table EV exceptions and ZA Meditite/Medicham attack values are ROM-specific rather than generic current PokeAPI stats.','DLC, transfer/event, postgame, unproved hidden abilities and complex breeding/moveset combinations remain excluded or explicitly separate.']
manifest.parent.mkdir(parents=True,exist_ok=True);manifest.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('PASS 22 modern source checks; previous 16 catalog audit references, current exact hashes.')
