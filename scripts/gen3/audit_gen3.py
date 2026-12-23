import json,hashlib,re,collections,os
from pathlib import Path
from PIL import Image
ROOT=Path(os.environ.get('DEXU_GEN3_ROOT','/tmp/dexu-gen3')); O=ROOT/'output'; S=ROOT/'sprites'
games={'ruby':('pokeruby','ruby-sapphire',7,5,187,5),'sapphire':('pokeruby','ruby-sapphire',8,5,187,5),'emerald':('pokeemerald','emerald',9,6,186,40),'firered':('pokefirered','firered-leafgreen',10,7,136,66),'leafgreen':('pokefirered','firered-leafgreen',11,7,136,67)}
rev='d7b009d97244ac1454f6ef44ed808ad5b9f8edab'
prefix=f'https://raw.githubusercontent.com/PokeAPI/sprites/{rev}/sprites/pokemon/versions/generation-iii/'
def tree(f):
 a=json.loads((S/f).read_text())
 if not isinstance(a,list):return {}
 return {int(m[1]):x['sha'] for x in a if (m:=re.fullmatch(r'(\d+)\.png',x['name']))}
def digest(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def sha256(p):return hashlib.sha256(p.read_bytes()).hexdigest()
catalogs={}; out={'revision':rev,'games':{},'animationEvidence':{'mode':'original-emerald-apng','samples':[],'testedMissing':['ruby-sapphire/animated','ruby-sapphire/animated/shiny','firered-leafgreen/animated','firered-leafgreen/animated/shiny']}};report={}
for g,(repo,folder,vid,vg,n,postn) in games.items():
 d=json.loads((O/(g+'.json')).read_text());a=json.loads((O/(g+'-audit.json')).read_text());catalogs[g]=d
 assert d['gameVersion']==g and d['versionId']==vid and d['versionGroupId']==vg and d['generation']==3
 assert len(d['entries'])==n and len(d['postgameEntries'])==postn
 ids={x[0] for x in d['entries']};pids={x[0] for x in d['postgameEntries']};assert not ids&pids
 assert len(ids)==n and len(pids)==postn
 assert all(0<i<=386 for i in ids|pids)
 mm={m[0]:m for m in d['moves']};mms={m[1]:m for m in d['moves']}; ab={x[0] for x in d['abilities']}
 assert len(d['moves'])==354,len(d['moves'])
 assert mms['bite'][3]=='special' and mms['shadow-ball'][3]=='physical' and mms['fire-punch'][3]=='special' and mms['mud-shot'][3]=='physical'
 assert mms['hidden-power'][3]=='variable' and mms['weather-ball'][3]=='variable'
 for x in d['entries']+d['postgameEntries']:
  i,sl,name,types,path,abs,ls=x
  assert 1<=len(types)<=2 and 'fairy' not in types and len(abs) in (1,2) and all(y in ab for y in abs)
  assert len(path)>=3 and path[2] and (len(path)==3 or path[3] in ids|pids)
  if i in ids and len(path)>3:assert path[3] in ids
  assert all(m in mm and method in (1,2,3,4) and level>=0 for m,method,level in ls)
  assert all(1<=v<=255 for v in d['speciesStats'][str(i)]['baseStats'])
  assert all(0<=v<=3 for v in d['speciesStats'][str(i)]['evYield'])
  eligible=d['eligibleMoveRelations'].get(str(i),[])
  assert i in ids or not eligible
  assert all(y in ls for y in eligible)
  assert all(method==1 or (method==4 and d['methodEvidence']['machines'][str(mm[m][4])]['status']=='campaign') or (method==3 and str(m) in d['tutorAccess']['evidence'] and d['tutorAccess']['evidence'][str(m)]['status']=='campaign') or (method==2 and str(i)+':'+str(m) in d['eggAccess']['evidence']) for m,method,lv in eligible)
  if i in ids:assert all([m,method,lv] in eligible for m,method,lv in ls if method==1)
 assert d['rules']['learnsetsAreCompatibilityOnly'] and d['rules']['damageCategory']=='type'
 missing=d['rules']['excludedMachineNumbers'];assert missing==([49] if vid<=9 else [36,42,107,108]),(g,missing)
 slug={x[1] for x in d['entries']};pslug={x[1] for x in d['postgameEntries']}
 assert not (slug|pslug)&{'mew','celebi','jirachi','deoxys'}
 if vid<=9:
  assert {'treecko','torchic','mudkip','milotic','shedinja','regirock','regice','registeel'}<=slug
  assert 'beldum' in pslug and not ('beldum' in slug)
 else:
  assert all(x<=151 for x in ids) and {'mewtwo','crobat'}<=pslug and not {'espeon','umbreon'}&(slug|pslug)
  assert {'bulbasaur','charmander','squirtle','moltres','articuno','zapdos','mr-mime','alakazam','golem','gengar','machamp'}<=slug
 if g=='ruby':assert 'groudon'in slug and 'kyogre' not in slug|pslug and 'latios'in pslug and 'latias'not in slug|pslug and 'rayquaza'in pslug
 if g=='sapphire':assert 'kyogre'in slug and 'groudon' not in slug|pslug and 'latias'in pslug and 'latios'not in slug|pslug and 'rayquaza'in pslug
 if g=='emerald':
  assert 'rayquaza'in slug and {'groudon','kyogre','latias','latios','ditto','smeargle'}<=pslug
  assert not {'chikorita','cyndaquil','totodile','surskit','masquerain','meditite','medicham','roselia','zangoose','lunatone'}&(slug|pslug)
 if g=='firered':assert {'growlithe','scyther','electabuzz'}<=slug and not {'vulpix','pinsir','magmar'}&slug
 if g=='leafgreen':assert {'vulpix','pinsir','magmar'}<=slug and not {'growlithe','scyther','electabuzz'}&slug
 # Every wild species in frozen PokéAPI has a matching species in exact cartridge encounter tables; compare independently.
 p=json.loads((ROOT/repo/'src/data/wild_encounters.json').read_text());wr=[x for x in p['wild_encounter_groups'][0]['encounters'] if g in x['base_label'].lower() or g=='emerald']
 original={x['species'].removeprefix('SPECIES_').lower().replace('_','-') for e in wr for o in e.values() if isinstance(o,dict) and 'mons' in o for x in o['mons']}
 names={x[0]:x[1] for x in d['entries']+d['postgameEntries']}
 csvset={names[x['id']] for x in a['directPaths'] if x['id'] in names and x['method'] in ('walk','surf','old-rod','good-rod','super-rod','rock-smash','seaweed') and x['stage'] in ('campaign','postgame')}
 assert original==csvset,(g,original-csvset,csvset-original)
 front=tree(folder+'-.json');shiny=tree(folder+'-shiny.json');animated=tree(folder+'-animated.json');shinyAnimated=tree(folder+'-animated-shiny.json')
 assert ids|pids<=front.keys() and ids|pids<=shiny.keys()
 if g=='emerald':assert ids|pids<=animated.keys() and ids|pids<=shinyAnimated.keys()
 else: assert not animated and not shinyAnimated
 pick=lambda src,keys:{str(i):src[i] for i in sorted(keys) if i in src}
 item={'directory':'generation-iii/'+folder,'frontTemplate':prefix+folder+'/{id}.png','shinyTemplate':prefix+folder+'/shiny/{id}.png','femaleTemplate':None,'front':pick(front,ids),'shiny':pick(shiny,ids),'female':{},'shinyFemale':{},'animated':pick(animated,ids),'shinyAnimated':pick(shinyAnimated,ids),'postgame':{'front':pick(front,pids),'shiny':pick(shiny,pids),'animated':pick(animated,pids),'shinyAnimated':pick(shinyAnimated,pids)},'animationPolicy':{'mode':'original-emerald-apng' if g=='emerald' else 'static-original','reducedMotion':'static-original','fallback':'same-version-static-or-placeholder','reason':'APNG front/shiny presentes; amostras multi-frame confirmadas' if g=='emerald' else 'Diretório animated ausente na revisão fixada; sem síntese ou sprite de outra geração.'}}
 if g=='emerald':
  item['animatedTemplate']=prefix+folder+'/animated/{id}.png';item['shinyAnimatedTemplate']=prefix+folder+'/animated/shiny/{id}.png'
 out['games'][g]=item
 report[g]={'species':n,'postgameOnly':postn,'wildSpeciesCrosscheck':len(original),'wildMaps':len(wr),'matrixMoves':len(mm),'compatibleRelations':a['compatibleRelationCount'],'eligibleRelations':a['eligibleRelationCount'],'verifiedTutorRelations':a.get('verifiedTutorRelations',0),'verifiedEggRelations':a.get('verifiedEggRelations',0),'preLeagueMachines':58-len(missing),'spritesNormalAndShiny':2*n,'animationsNormalAndShiny':2*n if g=='emerald' else 0,'postgameSprites':2*postn,'snapshotSha256':sha256(O/(g+'.json')),'snapshotBytes':(O/(g+'.json')).stat().st_size}
 print(g,report[g])
for i in (1,25,384):
 for shine in (False,True):
  p=S/f'emerald-{"shiny-" if shine else ""}{i}.png';im=Image.open(p);actual=digest(p);expected=tree('emerald-animated-shiny.json' if shine else 'emerald-animated.json')[i]
  assert im.format=='PNG' and im.n_frames>1 and actual==expected
  out['animationEvidence']['samples'].append({'species':i,'shiny':shine,'frames':im.n_frames,'size':im.size,'gitBlobSha1':actual})
# R/S share original art family, FR/LG share another; verify distinct examples vs Hoenn and never fallback.
for i in ('25','129'):
 assert out['games']['ruby']['front'][i]==out['games']['sapphire']['front'][i]
 assert out['games']['firered']['front'][i]==out['games']['leafgreen']['front'][i]
 if i=='129':assert out['games']['ruby']['front'][i]!=out['games']['firered']['front'][i]
for name,obj in [('sprites-audit-gen3',out),('gen3-qa',report)]:
 p=O/(name+'.json');p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')));print(name,p.stat().st_size,sha256(p))
print('PASS all five games; exact wild species sets, pre/post exclusivities, native origins, mechanics, relation and sprite hashes.')
