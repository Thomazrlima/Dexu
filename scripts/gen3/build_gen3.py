from pathlib import Path
from collections import defaultdict, Counter
import csv,json,re,hashlib,os
ROOT=Path(os.environ.get('DEXU_GEN3_ROOT','/tmp/dexu-gen3')); CSV=Path(os.environ.get('DEXU_CSV_ROOT','/tmp/dexu-sinnoh/csv')); OUT=ROOT/'output'
REV='acf7a9d3a061c6865648e8dc6ce970ae664962fc'
PRET={'pokeruby':'5784633ce4ef7ade1a7f2d2d0c288e3d5e6cdd7f','pokeemerald':'6794a61d4d2d1efdc5a8002bd0fd05ac2a06f516','pokefirered':'ce6406d8c2eaf46d543c8a2606de0c3cb1951982'}
GAMES={'ruby':(7,5,'ruby-sapphire','pokeruby','2002-11-21'),'sapphire':(8,5,'ruby-sapphire','pokeruby','2002-11-21'),'emerald':(9,6,'emerald','pokeemerald','2004-09-16'),'firered':(10,7,'firered-leafgreen','pokefirered','2004-01-29'),'leafgreen':(11,7,'firered-leafgreen','pokefirered','2004-01-29')}
TYPE={i+1:s for i,s in enumerate('normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark'.split())}
SPECIAL=set('fire water grass electric psychic ice dragon dark'.split())
def rows(name):return list(csv.DictReader((CSV/(name+'.csv')).open()))
def index(name):return {int(x['id']):x for x in rows(name)}
def slug(s):return s.lower().replace('_','-')
def norm(s):return re.sub(r'[^a-z0-9]','',s.lower())
def title(s):return s.replace('-',' ').title()
species={i:r for i,r in index('pokemon_species').items() if i<=386}
pmon={i:r for i,r in index('pokemon').items() if i<=386}
names={norm(r['identifier']):i for i,r in species.items()}
abilities={i:r for i,r in index('abilities').items() if int(r['generation_id'])<=3}
abnames={norm(r['identifier']):i for i,r in abilities.items()}
moves={i:r for i,r in index('moves').items() if i<=354 and int(r['generation_id'])<=3}
mvnames={norm(r['identifier']):i for i,r in moves.items()}
areas=index('location_areas'); locations=index('locations'); slots=index('encounter_slots'); methods=index('encounter_methods'); cvals=index('encounter_condition_values')
cond=defaultdict(list)
for r in rows('encounter_condition_value_map'):cond[int(r['encounter_id'])].append(cvals[int(r['encounter_condition_value_id'])]['identifier'])
enc=defaultdict(list)
for r in rows('encounters'):
 v=int(r['version_id'])
 if 7<=v<=11:enc[v].append(r)
learn=defaultdict(lambda:defaultdict(set))
for r in rows('pokemon_moves'):
 vg=int(r['version_group_id']); i=int(r['pokemon_id']);move=int(r['move_id']);method=int(r['pokemon_move_method_id'])
 if vg in (5,6,7) and i in species and move in moves and method in (1,2,3,4):learn[vg][i].add((move,method,int(r['level'] or 0)))
machines=defaultdict(dict)
for r in rows('machines'):
 vg=int(r['version_group_id'])
 if vg in (5,6,7):machines[vg][int(r['machine_number'])]=int(r['move_id'])
changes=defaultdict(list)
for r in rows('move_changelog'):
 if r['type_id']:changes[int(r['move_id'])].append(r)
def mvtype(i,vg):
 future=sorted((r for r in changes[i] if int(r['changed_in_version_group_id'])>vg),key=lambda r:int(r['changed_in_version_group_id']))
 return TYPE.get(int(future[0]['type_id'] if future else moves[i]['type_id']))
def url(repo,file):return f'https://github.com/pret/{repo}/blob/{PRET[repo]}/{file}'
def labels(repo):
 p=ROOT/repo/'src/data/pokemon'
 f=p/('base_stats.h' if repo=='pokeruby' else 'species_info.h')
 content=f.read_text(errors='replace')
 parts=re.split(r'\[SPECIES_([A-Z0-9_]+)\]\s*=\s*',content)
 result={}
 for key,body in zip(parts[1::2],parts[2::2]):
  i=names.get(norm(key))
  if not i:continue
  types=re.findall(r'TYPE_([A-Z0-9_]+)',re.search(r'\.types\s*=\s*\{[^}]+\}|\.type1\s*=\s*TYPE_\w+\s*,\s*\.type2\s*=\s*TYPE_\w+',body).group(0))
  ab=re.findall(r'ABILITY_([A-Z0-9_]+)',re.search(r'\.abilities\s*=\s*\{[^}]+\}|\.ability1\s*=\s*ABILITY_\w+\s*,\s*\.ability2\s*=\s*ABILITY_\w+',body).group(0))
  stats=[int(re.search(r'\.base'+k+r'\s*=\s*(\d+)',body).group(1)) for k in ['HP','Attack','Defense','SpAttack','SpDefense','Speed']]
  evs=[int(re.search(r'\.evYield_'+k+r'\s*=\s*(\d+)',body).group(1)) for k in ['HP','Attack','Defense','SpAttack','SpDefense','Speed']]
  held=re.findall(r'ITEM_([A-Z0-9_]+)', ''.join(re.findall(r'\.(?:item1|item2|itemCommon|itemRare)\s*=\s*ITEM_\w+',body)))
  eg=re.findall(r'EGG_GROUP_([A-Z0-9_]+)',re.search(r'\.eggGroups\s*=\s*\{[^}]+\}|\.eggGroup1\s*=\s*EGG_GROUP_\w+\s*,\s*\.eggGroup2\s*=\s*EGG_GROUP_\w+',body).group(0))
  result[i]={'types':list(dict.fromkeys(map(slug,types))),'abilities':list(dict.fromkeys(abnames[norm(x)] for x in ab if x!='NONE')),'stats':stats,'evYield':evs,'held':held,'eggGroups':eg}
 assert len(result)==386,(repo,len(result),[species[i]['identifier'] for i in species if i not in result])
 return result
def edges(repo):
 f=ROOT/repo/'src/data/pokemon/evolution.h'; data=f.read_text(errors='replace')
 parts=re.split(r'\[SPECIES_([A-Z0-9_]+)\]\s*=\s*',data);result=[]
 for key,body in zip(parts[1::2],parts[2::2]):
  a=names.get(norm(key))
  if not a:continue
  for met,param,b in re.findall(r'\{\s*(EVO_\w+)\s*,\s*([A-Z0-9_]+)\s*,\s*SPECIES_([A-Z0-9_]+)\s*\}',body):
   assert norm(b) in names,b
   result.append((a,names[norm(b)],met,param))
 return result
POSTLOC=set('artisan-cave desert-underpass hoenn-altering-cave hoenn-battle-frontier marine-cave terra-cave cerulean-cave canyon-entrance dilford-chamber five-island five-isle-meadow four-island green-path icefall-cave kanto-altering-cave liptoo-chamber lost-cave memorial-pillar monean-chamber outcast-island pattern-bush resort-gorgeous rixy-chamber ruin-valley scufib-chamber sevault-canyon tanoby-ruins trainer-tower viapos-chamber water-labyrinth water-path weepth-chamber roaming-kanto roaming-hoenn'.split())
EVENTLOC=set('southern-island navel-rock birth-island faraway-island'.split())
NOTMETHOD=set('colosseum-bonus-disc-jpn colosseum-bonus-disc-us pokemon-channel-pal'.split())
def stage(game,i,loc,area,method,co):
 if loc in EVENTLOC or method in NOTMETHOD:return 'excluded'
 if game=='emerald' and loc=='hoenn-safari-zone' and any(x in area for x in ('northeast','southeast','north-east','south-east','area-5','area-6','expansion-south','expansion-north')):return 'postgame'
 if loc in POSTLOC or any('hall-of-fame' in x or 'elite-four-round-two' in x for x in co):return 'postgame'
 if game in ('ruby','sapphire') and loc=='sky-pillar':return 'postgame'
 if game in ('ruby','sapphire','emerald') and i==374 and method=='gift':return 'postgame'
 if game=='emerald' and i in (152,155,158) and method=='gift':return 'excluded'
 if game in ('firered','leafgreen') and (i>151 or (loc=='mt-ember' and ('ruby' in area or 'team-rocket' in area or area in ('b1f','b2f','b3f')))):return 'postgame'
 return 'campaign'
def stage_map(game,map):
 s=map.lower()
 if any(x in s for x in ('sstidal','battlefrontier','desertunderpass','artisancave','alteringcave','marinecave','terracave','ceruleancave','fourisland','fiveisland','sixisland','sevenisland','trainer tower','trainertower','navelrock','birthisland','farawayisland','southernisland','rocketwarehouse','mt ember ruby','mtember_ruby')):return 'postgame'
 if 'skypillar' in s and game in ('ruby','sapphire'):return 'postgame'
 return 'campaign'
def route_rank(loc,method):
 # Early encounter preferences only; NOT a claimed badge-by-badge route chronology.
 if method=='gift':return -100
 if method=='gift-egg':return -90
 m=re.search(r'route-(\d+)',loc);n=int(m[1]) if m else 1000
 methodrank={'walk':0,'static':10,'surf':500,'old-rod':300,'good-rod':400,'super-rod':800,'npc-trade':1000,'roaming-water':900,'roaming-grass':900}.get(method,10)
 return n+methodrank
def encounter_candidates(game,vid):
 direct=[]
 for r in enc[vid]:
  i=int(r['pokemon_id'])
  if i not in species:continue
  a=areas[int(r['location_area_id'])];l=locations[int(a['location_id'])]['identifier'];area=a['identifier'];meth=methods[int(slots[int(r['encounter_slot_id'])]['encounter_method_id'])]['identifier'];co=cond[int(r['id'])]
  gate=stage(game,i,l,area,meth,co)
  dep=next((names.get(norm(c[6:])) for c in co if c.startswith('trade-')),None)
  # Conditional event-only locations and out-of-game origins never eligible.
  if meth=='npc-trade' and not dep:gate='pending'
  if i in (151,251,385,386):gate='excluded'
  # Duplicated PokéAPI Magikarp gift routes; actual Pokémon Center before Mt Moon (Route 4).
  if game in ('firered','leafgreen') and i==129 and meth=='gift' and l=='kanto-route-3':gate='pending'
  mtext={'walk':'Encontro selvagem','static':'Encontro estático','gift':'Presente','gift-egg':'Ovo de presente','npc-trade':'Troca com NPC','surf':'Surf','old-rod':'Old Rod','good-rod':'Good Rod','super-rod':'Super Rod','rock-smash':'Rock Smash','seaweed':'Mergulho / Dive','devon-scope':'Devon Scope','feebas-tile-fishing':'Pesca em quadrados específicos','pokeflute':'Poké Flute','roaming-grass':'Encontro errante','roaming-water':'Encontro errante','wailmer-pail':'Wailmer Pail'}.get(meth,meth)
  locstr=title(l)+((' / '+title(area)) if area else '')
  lv=r['min_level']+('–'+r['max_level'] if r['max_level']!=r['min_level'] else '')
  extras=[]
  if i in ((252,255,258) if vid<=9 else (1,4,7)) and meth=='gift':extras.append('escolha exclusiva de um dos três iniciais')
  if i in (138,140,345,347) and meth=='gift':extras.append('fóssil escolhido; alternativas exclusivas no percurso inicial; Emerald recupera o outro no pós-game')
  if i in (106,107) and meth=='gift':extras.append('escolher um dos dois no Fighting Dojo')
  if i in (374,) and meth=='gift':extras.append('casa do Steven, depois do Hall of Fame')
  if game=='emerald' and i in (152,155,158) and meth=='gift':extras.append('concluir Pokédex de Hoenn exige espécies de outras versões (excluído pela regra de origem nativa); escolher um inicial de Johto')
  if game=='emerald' and i in (380,381) and gate=='postgame':extras.append('escolha da cor da TV após a Liga (vermelho Latias; azul Latios)')
  if locstr.startswith('Mirage Island'):extras.append('condição rara de personalidade da equipe')
  if meth=='feebas-tile-fishing':extras.append('seis quadrados de pesca ativos na rota')
  if i in (377,378,379):extras.append('resolver Sealed Chamber com Relicanth e Wailord e abrir ruína')
  path=[mtext, f'{locstr} · nível {lv}; '+('antes da primeira Liga' if gate=='campaign' else 'pós-game' if gate=='postgame' else gate)+(' · '+', '.join(co+extras) if co or extras else ''),r['id']]
  if dep:path.append(dep)
  direct.append(dict(id=i,stage=gate,method=meth,path=path,dep=dep,loc=l,area=area,rank=route_rank(l,meth),conditions=co))
 return sorted(direct,key=lambda x:(x['rank'],int(x['path'][2])))
def item_path(game,item,pre,post,stats):
 # Item effects and use are in ROM evolution table. Explicit native locations or wild held item proof.
 common={'ITEM_WATER_STONE':'Water Stone: troca de Blue Shard em Route 124 (Dive) ou Abandoned Ship; FRLG Celadon Dept Store','ITEM_LEAF_STONE':'Leaf Stone: Route 119 ou Green Shard (Route 124); FRLG Celadon Dept Store','ITEM_FIRE_STONE':'Fire Stone: Fiery Path ou Red Shard (Route 124); FRLG Celadon Dept Store','ITEM_THUNDER_STONE':'Thunder Stone: New Mauville ou Yellow Shard; FRLG Celadon Dept Store','ITEM_MOON_STONE':'Moon Stone: Meteor Falls; FRLG Mt Moon','ITEM_SUN_STONE':'Sun Stone: Mossdeep Space Center; FRLG Ruin Valley (pós-game)','ITEM_DEEP_SEA_TOOTH':'Deep Sea Tooth: entregar Scanner (Abandoned Ship) ao Captain Stern, escolha exclusiva','ITEM_DEEP_SEA_SCALE':'Deep Sea Scale: entregar Scanner (Abandoned Ship) ao Captain Stern, escolha exclusiva'}
 if item in common:
  if game in ('firered','leafgreen') and item in ('ITEM_DEEP_SEA_TOOTH','ITEM_DEEP_SEA_SCALE'):return None
  return ('postgame' if game in ('firered','leafgreen') and item=='ITEM_SUN_STONE' else 'campaign',common[item])
 symbol=item.removeprefix('ITEM_')
 for avail,st in ((pre,'campaign'),(post,'postgame')):
  for i in avail:
   if symbol in stats[i]['held']:return st,'item '+title(slug(symbol))+' segurado por '+title(species[i]['identifier'])+' em encontro selvagem nativo (ver tabela de espécie)'
 # Specific NPC/map sources documented if no accessible wild holder.
 if game in ('ruby','sapphire','emerald') and item=='ITEM_KINGS_ROCK':return 'campaign','King’s Rock: NPC em Mossdeep City'
 if game in ('firered','leafgreen') and item in ('ITEM_KINGS_ROCK','ITEM_METAL_COAT','ITEM_DRAGON_SCALE','ITEM_UP_GRADE'):return 'postgame','item de evolução em Sevii Islands / missões pós-National Dex'
 return None
def make_acquisitions(game,vid,repo,stats):
 candidates=encounter_candidates(game,vid); pre={};post={}; pending=[]; allacq=defaultdict(list)
 def put(i,path,st):
  if st=='campaign':
   if i in pre:return False
   pre[i]=path;post.pop(i,None);return True
  if st=='postgame' and i not in pre and i not in post:post[i]=path;return True
  return False
 # First all direct no dependencies.
 for c in candidates:
  allacq[c['id']].append({'stage':c['stage'],'method':c['method'],'path':c['path']})
  if c['stage'] in ('campaign','postgame') and not c['dep']:put(c['id'],c['path'],c['stage'])
 e=edges(repo)
 for _ in range(25):
  changed=False
  for c in candidates:
   if c['dep'] and c['stage'] in ('campaign','postgame'):
    if c['dep'] not in pre and c['dep'] not in post:continue
    st='postgame' if c['stage']=='postgame' or c['dep'] in post else 'campaign'
    changed|=put(c['id'],c['path'],st)
  for par,i,met,param in e:
   if par not in pre and par not in post:continue
   if i in pre:continue
   st='postgame' if par in post else 'campaign';desc='';method='Evolução'
   if game in ('firered','leafgreen') and i>151:st='postgame'
   if met in ('EVO_FRIENDSHIP_DAY','EVO_FRIENDSHIP_NIGHT') and game in ('firered','leafgreen'):
    pending.append((i,par,met,'FRLG sem relógio: evolução Espeon/Umbreon exige outro jogo'));continue
   if met=='EVO_LEVEL':desc=f'nível {param}'
   elif met=='EVO_LEVEL_ATK_GT_DEF':desc=f'nível {param}, Ataque > Defesa'
   elif met=='EVO_LEVEL_ATK_LT_DEF':desc=f'nível {param}, Ataque < Defesa'
   elif met=='EVO_LEVEL_ATK_EQ_DEF':desc=f'nível {param}, Ataque = Defesa'
   elif met in ('EVO_LEVEL_SILCOON','EVO_LEVEL_CASCOON'):desc=f'nível {param}, resultado condicionado pela personalidade do Wurmple'
   elif met=='EVO_LEVEL_NINJASK':desc=f'nível {param}'
   elif met=='EVO_LEVEL_SHEDINJA':desc=f'evoluir Nincada no nível {param}, com espaço livre na equipe'
   elif met.startswith('EVO_FRIENDSHIP'):desc='amizade alta (220 no Gen III) e subir nível'+(' de dia' if met.endswith('DAY') else ' à noite' if met.endswith('NIGHT') else '')
   elif met=='EVO_BEAUTY':desc=f'beleza ≥ {param} com Pokéblocks e subir nível'
   elif met=='EVO_TRADE':desc='trocar e receber de volta o exemplar originário desta versão';method='Evolução por troca'
   elif met in ('EVO_ITEM','EVO_TRADE_ITEM'):
    wild={'walk','surf','old-rod','good-rod','super-rod','rock-smash','seaweed','feebas-tile-fishing','static','devon-scope'}
    wildpre={c['id'] for c in candidates if c['stage']=='campaign' and c['method'] in wild};wildpost={c['id'] for c in candidates if c['stage']=='postgame' and c['method'] in wild}
    item=item_path(game,param,wildpre,wildpost,stats)
    if item is None:pending.append((i,par,met,param));continue
    ist,idesc=item
    if ist=='postgame':st='postgame'
    desc=('trocar e receber de volta segurando ' if met=='EVO_TRADE_ITEM' else 'usar ')+idesc
    if met=='EVO_TRADE_ITEM':method='Evolução por troca'
   else:pending.append((i,par,met,param));continue
   path=[method,title(species[par]['identifier'])+' → '+title(species[i]['identifier'])+'; '+desc+'; '+('antes da primeira Liga' if st=='campaign' else 'pós-game'),f'pret:{repo}:evolution.h:{species[par]["identifier"]}:{met}:{param}',par]
   changed|=put(i,path,st)
  # Eggs: use a native available female or, with Ditto, other breedable parents.
  for par in sorted(set(pre)|set(post)):
   if any(x in stats[par]['eggGroups'] for x in ('UNDISCOVERED','NO_EGGS_DISCOVERED','DITTO')):continue
   base=par
   while species[base]['evolves_from_species_id'] and int(species[base]['evolves_from_species_id']) in species:base=int(species[base]['evolves_from_species_id'])
   if base==par:continue
   if base in pre:continue
   st='postgame' if par in post or game in ('firered','leafgreen') else 'campaign'
   if int(species[par]['gender_rate'])<=0:
    if 132 not in pre and 132 not in post:continue
    if 132 in post:st='postgame'
   if game in ('firered','leafgreen') and base in (196,197):continue
   incense={298:'Sea Incense (Mt Pyre)',360:'Lax Incense (Mt Pyre)'}.get(base)
   if incense and game in ('firered','leafgreen'):incense=incense.split(' (')[0]+' (Sevii Islands pós-game)'
   day='Four Island' if game in ('firered','leafgreen') else 'Route 117'
   path=['Ovo / criação','Criar '+title(species[par]['identifier'])+' originário da versão com parceiro compatível'+('; Ditto nativo' if int(species[par]['gender_rate'])<=0 else '')+('; segurar '+incense if incense else '')+' no Day Care '+day+'; '+('antes da primeira Liga' if st=='campaign' else 'pós-game'),f'pret:{repo}:species_info/eggGroups:{species[par]["identifier"]}:day-care',par]
   changed|=put(base,path,st)
  if not changed:break
 return pre,post,candidates,sorted(set(pending)),allacq
def machine_loc(game,repo,vg):
 base=ROOT/repo; maps=base/'data/maps'; machineMap={norm(moves[mid]['identifier']):no for no,mid in machines[vg].items()}; found=defaultdict(list)
 def add(no,mapname,source):
  if no in machines[vg] and no not in (0,):found[no].append({'map':mapname,'stage':stage_map(game,mapname),'source':source})
 def parse_token(tok,kind=None):
  m=re.match(r'(TM|HM)(\d\d)(?:_|$)',tok)
  if m:return int(m[2])+(100 if m[1]=='HM' else 0)
  m=re.match(r'(TM|HM)_?([A-Z0-9_]+)$',tok)
  if m:return machineMap.get(norm(m[2]))
  return None
 for d in maps.iterdir():
  if not d.is_dir():continue
  f=d/'scripts.inc'
  if f.exists():
   for lin,line in enumerate(f.read_text(errors='replace').splitlines(),1):
    # Proof of distribution, not just mention in dialogue or item check.
    if not re.search(r'\b(?:giveitem(?:_msg)?|additem|finditem|itemball|martitem)\b|\.2byte\s+ITEM_',line,re.I) and not (d.name in ('CeladonCity_DepartmentStore_Roof','CeladonCity_GameCorner_PrizeRoom') and 'setvar' in line):continue
    for tok in re.findall(r'ITEM_((?:TM|HM)[A-Z0-9_]+)',line):
     n=parse_token(tok)
     if n:add(n,d.name,f'data/maps/{d.name}/scripts.inc:{lin}')
  f=d/'map.json'
  if f.exists():
   try:j=json.loads(f.read_text())
   except:continue
   for o in j.get('object_events',[]):
    if 'ITEM_BALL' not in str(o.get('graphics_id')):continue
    script=str(o.get('script',''));flag=str(o.get('flag',''))
    for tok in re.findall(r'(?:ITEM_)?((?:TM|HM)\d\d)(?!\d)',script+' '+flag,re.I):
     n=parse_token(tok.upper())
     if n:add(n,d.name,'data/maps/'+d.name+'/map.json:'+script)
    for tok in re.findall(r'Item((?:TM|HM)[A-Za-z0-9]+)',script):
     n=parse_token(tok.upper())
     if n:add(n,d.name,'data/maps/'+d.name+'/map.json:'+script)
    # Ruby's numerical script labels resolve in global item_ball_scripts.
    if repo=='pokeruby' and script:
     for sf in list((base/'data/scripts').glob('*item*'))+[base/'data/item_ball_scripts.inc']:
      if not sf.exists():continue
      tx=sf.read_text(errors='replace')
      m=re.search(r'^'+re.escape(script)+r'::?[^\n]*\n((?:[\t ].*\n){1,6})',tx,re.M)
      if m:
       for tok in re.findall(r'ITEM_((?:TM|HM)[A-Z0-9_]+)',m.group(1)):
        n=parse_token(tok)
        if n:add(n,d.name,str(sf.relative_to(base))+':'+script)
 # Explicit postgame/no-item restrictions in FRLG.
 if game in ('firered','leafgreen'):
  add(10,'Pickup de Meowth nativo (após batalha)', 'src/battle_script_commands.c:781 sPickupItems')
  for n in (107,108,36,42):
   for r in found[n]:r['stage']='postgame' if n!=108 else 'unavailable'
 if game in ('ruby','sapphire','emerald'):
  for r in found[49]:r['stage']='postgame'
 # Dedupe and evidence records with line or symbol.
 return {str(n):{'status':'campaign' if any(x['stage']=='campaign' for x in found[n]) else 'postgame' if any(x['stage']=='postgame' for x in found[n]) else 'unavailable' if game in ('firered','leafgreen') and n==108 else 'pending','locations':list({(x['map'],x['stage'],x['source']):x for x in found[n]}.values())} for n in sorted(machines[vg])}
def build(game):
 vid,vg,group,repo,date=GAMES[game];stats=labels(repo)
 pre,post,candidates,pending,allacq=make_acquisitions(game,vid,repo,stats)
 mach=machine_loc(game,repo,vg)
 mt={mid:n for n,mid in machines[vg].items()}
 move_entries=[]
 for i in sorted(moves):
  t=mvtype(i,vg);cat='status' if moves[i]['damage_class_id']=='1' else 'variable' if moves[i]['identifier'] in ('hidden-power','weather-ball') else 'special' if t in SPECIAL else 'physical'
  move_entries.append([i,moves[i]['identifier'],t,cat,mt.get(i,0)])
 def entries(paths):
  return [[i,species[i]['identifier'],title(species[i]['identifier']),stats[i]['types'],paths[i],stats[i]['abilities'],[list(x) for x in sorted(learn[vg][i])]] for i in sorted(paths)]
 gamepath='ruby-sapphire' if game in ('ruby','sapphire') else 'emerald' if game=='emerald' else 'firered-leafgreen'
 hs={str(n):', '.join(sorted({x['map'] for x in mach[str(n)]['locations']})) for n in sorted(machines[vg]) if n>=101 and mach[str(n)]['locations']}
 excluded=[n for n in sorted(machines[vg]) if mach[str(n)]['status']!='campaign']
 eligible={}
 for i,path in pre.items():
  # Level-up access is guaranteed in same version via training or level reminder; no invented egg/tutor access.
  eligible[str(i)]=sorted([list(x) for x in learn[vg][i] if x[1]==1 or x[1]==4 and mt.get(x[0]) and mach[str(mt[x[0]])]['status']=='campaign'])
 stat={str(i):{'baseStats':stats[i]['stats'],'evYield':stats[i]['evYield']} for i in sorted(set(pre)|set(post))}
 sources={'pokeapi':f'https://github.com/PokeAPI/pokeapi/tree/{REV}/data/v2/csv','encounters':url(repo,'src/data/wild_encounters.json'),'evolution':url(repo,'src/data/pokemon/evolution.h'),'stats':url(repo,'src/data/pokemon/'+('base_stats.h' if repo=='pokeruby' else 'species_info.h')),'learnsets':url(repo,'src/data/pokemon/level_up_learnsets.h'),'machines':url(repo,'data/maps'),'tutors':url(repo,'src/data/pokemon/tutor_learnsets.h') if repo!='pokeruby' else None}
 data={'source':REV,'gameVersion':game,'versionId':vid,'versionGroupId':vg,'versionGroup':group,'generation':3,'cutoff':'before-first-champion','platform':'game-boy-advance','entries':entries(pre),'moves':move_entries,'abilities':[[i,abilities[i]['identifier']] for i in sorted(abilities)],'hmLoc':hs,'releaseJapan':date,'rules':{'abilitySystem':'normal-slots-only','natureSystem':'modern-natures','statSystem':'iv-ev','damageCategory':'type','moveReminder':True,'fieldMoves':[moves[mid]['identifier'] for no,mid in sorted(machines[vg].items()) if no>=101 and mach[str(no)]['status']=='campaign'],'excludedMachineNumbers':excluded,'excludedMachineReasons':{str(n):mach[str(n)]['status']+' — acesso antes da Liga não certificado' for n in excluded},'tutorPolicy':{'conditions':'Relações compatíveis; tutor somente fica elegível após prova individual de local/custo/marco.'},'learnsetsAreCompatibilityOnly':True},'sources':sources,'postgameEntries':entries(post),'methodEvidence':{'level-up':{'status':'campaign','source':sources['learnsets'],'conditions':'Treinar; quando necessário reaprender golpes de nível no Move Reminder de Fallarbor (Heart Scale) ou Two Island (Tiny Mushrooms/Big Mushroom), ambos acessíveis antes da Liga.'},'machines':mach,'egg':{'status':'pending','conditions':'Compatibilidade apenas; exige cadeia de pai/mãe, grupo e acesso ao Day Care.'},'tutor':{'status':'pending','conditions':'Compatibilidade apenas; exige prova do tutor antes da Liga.'}},'eligibleMoveRelations':eligible,'speciesStats':stat,'spriteDirectory':'generation-iii/'+gamepath,'machineAccess':{'verifiedNumbers':[n for n in sorted(machines[vg]) if mach[str(n)]['status']=='campaign'],'source':sources['machines'],'scope':'before-first-champion','evidence':mach}}
 audit={'game':game,'campaign':len(pre),'postgameOnly':len(post),'unverifiedOrExcludedSpecies':sorted(set(species)-set(pre)-set(post)),'directPaths':candidates,'pendingEvolutionPaths':[list(x) for x in pending],'machineProofs':mach,'eligibleRelationCount':sum(map(len,eligible.values())),'compatibleRelationCount':sum(len(x[6]) for x in data['entries']),'baseStatsSource':sources['stats']}
 for name,d in ((game,data),(game+'-audit',audit)):
  p=OUT/(name+'.json');raw=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode();p.write_bytes(raw);print(name,len(raw),hashlib.sha256(raw).hexdigest())
 print(game,'pre',len(pre),'post',len(post),'TMs verified',sum(x['status']=='campaign' for x in mach.values()),'moves verified',audit['eligibleRelationCount'])
 return data,audit
if __name__=='__main__':
 OUT.mkdir(exist_ok=True)
 for game in GAMES:build(game)
