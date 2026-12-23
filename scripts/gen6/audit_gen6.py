from pathlib import Path
import json,hashlib
ROOT=Path('/tmp/dexu-gen6'); OUT=ROOT/'output'
REV='d7b009d97244ac1454f6ef44ed808ad5b9f8edab'
BASE='https://raw.githubusercontent.com/PokeAPI/sprites/'+REV+'/sprites/pokemon/versions/'
games={}
for game,group,own,other,reg,tm in [('x','x-y',716,717,457,86),('y','x-y',717,716,457,86),('omega-ruby','omega-ruby-alpha-sapphire',383,382,211,104),('alpha-sapphire','omega-ruby-alpha-sapphire',382,383,211,104)]:
 d=json.loads((OUT/(game+'.json')).read_text())
 ent={e[0]:e for e in d['entries']};post={e[0]:e for e in d['postgameEntries']};mv={m[0]:m for m in d['moves']};allids=set(ent)|set(post)
 assert not set(ent)&set(post),game
 assert d['generation']==6 and d['cutoff']=='before-first-champion'
 assert own in ent and other not in ent
 assert len(d['versionDex']['speciesIds'])==reg
 assert d['nationalDex']['maxSpeciesId']==721
 assert 282 in ent and 'fairy' in ent[282][3]
 assert mv[247][3]=='special' and mv[7][3]=='physical'
 assert not set(ent)&{151,251,385,489,490,491,492,493,494,647,648,649,719,720,721}
 assert 100 in d['machineAccess']['verifiedNumbers']
 assert len(d['machineAccess']['verifiedNumbers'])==tm,(game,len(d['machineAccess']['verifiedNumbers']))
 assert set(d['speciesStats'])==set(map(str,allids))
 hp=d['hiddenAbilityProofs']; slots={tuple(x) for x in d['hiddenAbilitySlots']}; assert all(tuple(map(int,k.split(':'))) in slots for k in hp)
 for i,e in ent.items():
  for a in e[5]:
   if (i,a) in slots: assert f'{i}:{a}' in hp,(game,i,a)
  for rel in d['eligibleMoveRelations'][str(i)]:
   assert rel in e[6],(game,i,rel)
   if rel[1]==2:assert f'{i}:{rel[0]}' in d['eggAccess']['evidence']
   if rel[1]==3:assert rel[0] in d['tutorAccess']['verifiedMoveIds']
   if rel[1]==4:assert mv[rel[0]][4] in d['machineAccess']['verifiedNumbers']
 assert not set(map(int,d['battleTransformations']))&allids
 assert set(map(int,d['formSpeciesIds']))=={i for i in allids if i>721}
 if group=='x-y':
  assert 150 not in ent and 718 not in ent 
 else:
  assert not {384,386,374}&set(ent)
  assert sum(x['kind']=='primal' and x['status']=='campaign' for x in d['battleTransformations'].values())==1
 def files(k):
  l=json.loads((ROOT/'sprites'/f'{group}-{k}.json').read_text());return {x['name'].removesuffix('.png'):x['sha'] for x in l if x['type']=='file' and x['name'].endswith('.png')}
 front=files('');shiny=files('shiny');female=files('female');sf=files('shiny-female');directory='generation-vi/'+group;base=BASE+directory+'/'
 ids={str(i) for i in ent};all_asset_ids=ids|set(map(str,d['battleTransformations']))
 games[game]={'directory':directory,'frontTemplate':base+'{id}.png','shinyTemplate':base+'shiny/{id}.png','femaleTemplate':base+'female/{id}.png','shinyFemaleTemplate':base+'shiny/female/{id}.png','front':{i:front[i] for i in sorted(all_asset_ids) if i in front},'shiny':{i:shiny[i] for i in sorted(all_asset_ids) if i in shiny},'female':{i:female[i] for i in sorted(ids) if i in female},'shinyFemale':{i:sf[i] for i in sorted(ids) if i in sf},'animated':{},'animatedShiny':{},'animationPolicy':'No original animation directory verified; static Gen VI model-render PNGs only. Missing entries must display unavailable; no cross-generation substitution.','missingFront':sorted(ids-set(front),key=int),'missingShiny':sorted(ids-set(shiny),key=int)}
 print(game,'PASS',len(ent),len(post),tm,len(hp),'sprite missing',games[game]['missingFront'],games[game]['missingShiny'])
p=OUT/'sprites-audit-gen6.json';p.write_text(json.dumps({'revision':REV,'games':games,'animationEvidence':{'mode':'static-model-render-only','testedMissing':['x-y/animated','x-y/animated/shiny','omega-ruby-alpha-sapphire/animated','omega-ruby-alpha-sapphire/animated/shiny']}},separators=(',',':')))
print('Sprite audit',p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
