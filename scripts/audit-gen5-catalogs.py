#!/usr/bin/env python3
"""Offline cross-check of version-specific Gen V snapshots against pinned source rows."""
import argparse,csv,json,hashlib,collections,pathlib
p=argparse.ArgumentParser();p.add_argument('--csv',required=True);p.add_argument('--out',required=True);p.add_argument('--public',required=True);p.add_argument('--sprites-tree',required=True);p.add_argument('--hero',required=True);a=p.parse_args()
src=pathlib.Path(a.csv);out=pathlib.Path(a.out);pub=pathlib.Path(a.public)
def read(f):return csv.DictReader(open(src/(f+'.csv'),encoding='utf8',newline=''))
def load(f):return json.load(open(f))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def blob(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
raw=collections.defaultdict(set)
for x in read('pokemon_moves'):
 g=int(x['version_group_id']);i=int(x['pokemon_id'])
 if g in (11,14) and int(x['move_id'])<=559:raw[g,i].add(tuple(int(x[k]) for k in ('move_id','pokemon_move_method_id','level')))
enc={int(r['id']):r for r in read('encounters') if int(r['version_id']) in (17,18,21,22)}
pk={int(r['id']):r for r in read('pokemon')};sp={int(r['id']):r for r in read('pokemon_species')}
sprite=load(a.sprites_tree);assert not sprite['truncated'];tree={r['path']:r['sha'] for r in sprite['tree'] if r['type']=='blob'}
base='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/generation-v/black-white/'
audit={'sourceRevision':'acf7a9d3a061c6865648e8dc6ce970ae664962fc','scope':'Native campaign candidate evidence; raw compatibility is not legality; independent validation is structural, not exhaustive manual verification.','games':{}}
sprites={'revision':'d7b009d97244ac1454f6ef44ed808ad5b9f8edab','directory':'generation-v/black-white','treeSha':'291eade958cd62a0a74630ab2fc7923efb85fd2a','frontTemplate':base+'{id}.png','shinyTemplate':base+'shiny/{id}.png','animatedTemplate':base+'animated/{id}.gif','shinyAnimatedTemplate':base+'animated/shiny/{id}.gif','animationPolicy':{'mode':'original-gen5-gif','reducedMotion':'same-version-static','fallback':'same-version-static-or-placeholder'},'games':{},'heroes':{},'nationalSpriteCount':649,'nationalSpritePaths':{}}
for i in range(1,650):
 sprites['nationalSpritePaths'][str(i)]={k:p.format(id=i) for k,p in [('front','{id}.png'),('shiny','shiny/{id}.png'),('animated','animated/{id}.gif'),('shinyAnimated','animated/shiny/{id}.gif')]}
 for path in sprites['nationalSpritePaths'][str(i)].values():assert path in tree,(i,path)
for slug,v,g,count,regional,hero in [('black',17,11,141,156,643),('white',18,11,141,156,644),('black-2',21,14,229,301,10022),('white-2',22,14,229,301,10023)]:
 f=out/(slug+'.json');d=load(f);assert (d['versionId'],d['versionGroupId'],d['generation'])==(v,g,5)
 assert d['cutoff']==('before-first-story-finale' if g==11 else 'before-first-champion')
 ids={e[0] for e in d['entries']};assert len(ids)==len(d['entries'])==count+1
 sid={int(pk[i]['species_id']) for i in ids};assert len(sid)==count and 494 not in sid and all(int(sp[i]['generation_id'])<=5 for i in sid)
 assert len(d['versionDex']['speciesIds'])==regional
 assert set(d['versionDex']['speciesIds'])-sid==set(d['sourceLimits']['missingRegionalSpeciesIds'])
 assert set(d['formSpeciesIds'].items())=={('10016',550)}
 assert set(d['acquisitionEvidence'])==set(map(str,ids))
 eproof=d['eligibleMoveRelations'];m={r[0]:r for r in d['moves']};hm=d['machineAccess']['verifiedNumbers'];tu=d['tutorAccess']['verifiedMoveIds']
 assert set(m)==set(range(1,560));assert len(set(hm))==len(hm)
 pairs=0
 for e in d['entries']:
  i=e[0];learn={tuple(x) for x in e[6]};assert learn==raw[g,i],(slug,i,'learnset mismatch')
  assert all(x in m for x,_,_ in learn) and all(x!='fairy' for x in e[3])
  if str(e[4][2]).isdigit():
   r=enc[int(e[4][2])];assert int(r['version_id'])==v and int(r['pokemon_id'])==i,(slug,i,e[4])
  relations=eproof.get(str(i),[])
  for t in relations:
   if isinstance(t,dict):raise AssertionError((slug,'unexpected relation representation',t))
   q=tuple(t[:3]);assert q in learn,(slug,i,q)
   mid,method,level=q
   if method==4:assert m[mid][4] in hm,(slug,i,q,'machine unproven')
   if method==3:assert mid in tu,(slug,i,q,'tutor unproven')
   if method==2:assert g==11,(slug,i,q,'egg postgame')
   pairs+=1
  assert i in [550,10016] or len(e[3])<=2
 for i,aid in d.get('hiddenAbilitySlots',[]):assert i in ids and f'{i}:{aid}' in d['hiddenAbilityProofs']
 for i,aid in d.get('alternateAbilitySlots',[]):assert (slug,i,aid)==('white',10016,69) and f'{i}:{aid}' in d['alternateAbilityProofs']
 assert (d.get('alternateAbilitySlots',[])==[[10016,69]])==(slug=='white')
 vd=load(pub/'version-dex'/(slug+'.json'));assert vd['speciesIds']==list(range(1,650)) and vd['regionalSpeciesIds']==d['versionDex']['speciesIds']
 paths={}
 for i in sorted(ids|{hero}):
  q={k:p.format(id=i) for k,p in [('front','{id}.png'),('shiny','shiny/{id}.png'),('animated','animated/{id}.gif'),('shinyAnimated','animated/shiny/{id}.gif')]}
  q.update({k:t.format(id=i) for k,t in [('female','female/{id}.png'),('femaleShiny','shiny/female/{id}.png'),('femaleAnimated','animated/female/{id}.gif'),('femaleShinyAnimated','animated/shiny/female/{id}.gif')] if t.format(id=i) in tree})
  assert all(path in tree for path in q.values())
  paths[str(i)]={k:{'path':path,'blobSha':tree[path]}for k,path in q.items()}
 sprites['games'][slug]={'variantCount':len(ids),'variants':paths}
 from PIL import Image
 h={}
 for ext,key in [('png','front'),('gif','animated')]:
  file=pathlib.Path(a.hero)/(slug+'.'+ext);expected=paths[str(hero)][key]['blobSha'];assert blob(file)==expected
  im=Image.open(file);assert im.n_frames>1 if ext=='gif' else im.n_frames==1
  h[key]={'source':base+paths[str(hero)][key]['path'],'blobSha':expected,'frameCount':im.n_frames,'width':im.width,'height':im.height}
 sprites['heroes'][slug]={'pokemonId':hero,**h}
 audit['games'][slug]={'species':count,'variants':len(ids),'regional':regional,'national':649,'eligibleRelations':pairs,'eligibleMoveRecords':sum(len(x)for x in eproof.values()),'machineCount':len(hm),'tutorCount':len(tu),'hiddenAbilitySlots':len(d['hiddenAbilitySlots']),'alternateAbilitySlots':len(d.get('alternateAbilitySlots',[])),'sha256':sha(f),'gitBlob':blob(f),'catalogueLimits':d['sourceLimits']}
 print(slug,'PASS',count,'species',len(ids),'variants',pairs,'eligible rows')
national=load(pub/'national-dex-gen5.json');assert len(national['entries'])==649 and [r[0]for r in national['entries']]==list(range(1,650)) and all('fairy' not in r[3] for r in national['entries'])
assert load(pub/'national-types-historical-gen5.json')['byGeneration']['1']=={'81':['electric'],'82':['electric']}
(out/'sprites-audit-gen5.json').write_text(json.dumps(sprites,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'gen5-audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n')
print('National/Regional distinction, source row bijection, learnsets, machine/tutor/egg cutoff, ability proof and sprite bytes PASS')
