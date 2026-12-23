#!/usr/bin/env python3
"""Reproducible Gen I campaign data + global National Pokédex; pinned CSV input."""
import argparse, csv, json, collections, pathlib
P=argparse.ArgumentParser(); P.add_argument('--csv',required=True); P.add_argument('--out',required=True); args=P.parse_args()
p=pathlib.Path(args.csv); out=pathlib.Path(args.out); out.mkdir(parents=True,exist_ok=True)
def rows(x):
 with open(p/(x+'.csv'),newline='',encoding='utf8') as f:return list(csv.DictReader(f))
def idx(x):return {int(r['id']):r for r in rows(x)}
def write(x,v): (out/x).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n')
source='acf7a9d3a061c6865648e8dc6ce970ae664962fc'; sprite_revision='d7b009d97244ac1454f6ef44ed808ad5b9f8edab'
poke_source=f'https://github.com/PokeAPI/pokeapi/tree/{source}/data/v2/csv'
pret_sources={'red':'https://github.com/pret/pokered/blob/1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7/data/events/trades.asm','blue':'https://github.com/pret/pokered/blob/1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7/data/events/trades.asm','yellow':'https://github.com/pret/pokeyellow/blob/b452f2ab07185075140061c5084ab866d5e4a794/data/events/trades.asm'}
type_names=dict(enumerate('normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy stellar'.split(),1))
special={'fire','water','grass','electric','psychic','ice','dragon'}
species=idx('pokemon_species'); mons=idx('pokemon'); moves=idx('moves'); slots=idx('encounter_slots'); methods=idx('encounter_methods'); loc=idx('locations'); areas=idx('location_areas'); evo=rows('pokemon_evolution'); items=idx('items')
def nice(s):return s.replace('-',' ').title()
def mon_name(i):
 s=species[i]['identifier']
 return {'nidoran-f':'Nidoran♀','nidoran-m':'Nidoran♂','mr-mime':'Mr. Mime','farfetchd':"Farfetch’d",'ho-oh':'Ho-Oh','mime-jr':'Mime Jr.','porygon-z':'Porygon-Z'}.get(s,nice(s))
present=collections.defaultdict(list); past=collections.defaultdict(lambda:collections.defaultdict(list)); change=collections.defaultdict(list)
for r in rows('pokemon_types'):present[int(r['pokemon_id'])].append((int(r['slot']),int(r['type_id'])))
for r in rows('pokemon_types_past'):past[int(r['pokemon_id'])][int(r['generation_id'])].append((int(r['slot']),int(r['type_id'])))
def types(i,gen):
 hist=[g for g in past[i] if g>=gen]
 vals=past[i][min(hist)] if hist else present[i]
 return [type_names[t] for _,t in sorted(vals)]
for r in rows('move_changelog'):change[int(r['move_id'])].append(r)
def move_type(i,group):
 hist=sorted([r for r in change[i] if int(r['changed_in_version_group_id'])>group and r['type_id']],key=lambda r:int(r['changed_in_version_group_id']))
 return type_names[int(hist[0]['type_id'] if hist else moves[i]['type_id'])]
machine=collections.defaultdict(dict)
for r in rows('machines'):
 g=int(r['version_group_id'])
 if g in (1,2):machine[g][int(r['move_id'])]=int(r['machine_number'])
learn=collections.defaultdict(lambda:collections.defaultdict(list))
for r in rows('pokemon_moves'):
 g=int(r['version_group_id']); i=int(r['pokemon_id'])
 if g in (1,2) and 1<=i<=151:
  learn[g][i].append([int(r['move_id']),int(r['pokemon_move_method_id']),int(r['level'])])
enc=collections.defaultdict(list)
for r in rows('encounters'):
 if r['version_id'] in ('1','2','3'):enc[int(r['version_id'])].append(r)
rbtrade={30:33,122:63,86:77,83:21,108:80,124:61,101:26,114:48,29:32}
ytrade={51:108,122:35,89:115,47:114,112:55,87:58,67:104}
# mutually exclusive acquisition flags preserve per-species options rather than claiming simultaneous ownership.
fossils={138:'Helix Fossil (escolha exclusiva com Dome Fossil)',140:'Dome Fossil (escolha exclusiva com Helix Fossil)',142:'Old Amber (independente da escolha de fóssil em Mt. Moon)'}
hm={'101':'S.S. Anne, captain','102':'Route 16, secret house','103':'Safari Zone, Secret House','104':'Fuchsia, Warden após Gold Teeth','105':'Route 2, aide após 10 espécies registradas'}
rules={'abilitySystem':'none','natureSystem':'none','statSystem':'dv-stat-exp-special-unified','damageCategory':'type','moveReminder':False,'fieldMoves':['cut','fly','surf','strength','flash'],'excludedMachineNumbers':[], 'moveEligibility':'compatibility-only; level-up requires actual attainable level, no reminder. Gen I TMs single-use; HM reusable; shared TM resources per team not audited.'}
for v,g,name in ((1,1,'red'),(2,1,'blue'),(3,2,'yellow')):
 best={}; candidates={}; deferred=[]; sourcesBy=collections.defaultdict(list)
 def add(i,method,conditions,ref,lv,priority, parent=None):
  row=[method,conditions,ref]+([parent] if parent else [])
  sourcesBy[i].append([row,lv])
  score=(priority,lv,int(ref) if str(ref).isdigit() else 0)
  if i not in candidates or score<candidates[i]:candidates[i]=score;best[i]=row
 for r in enc[v]:
  i=int(r['pokemon_id']); a=areas[int(r['location_area_id'])]; l=loc[int(a['location_id'])]['identifier']
  m=methods[int(slots[int(r['encounter_slot_id'])]['encounter_method_id'])]['identifier']
  if i>151 or i in (150,151) or l=='cerulean-cave':continue
  lv=int(r['min_level']); detail=nice(l)+(' · '+nice(a['identifier']) if a['identifier'] else '')+f' · nível {lv}'+(f'–{r["max_level"]}' if r['max_level']!=r['min_level'] else '')
  if m=='npc-trade' or int(slots[int(r['encounter_slot_id'])]['encounter_method_id'])==36:
   deferred.append((i,detail,r['id'],lv));continue
  priority=0
  kind=nice(m)
  if i in fossils:detail+=' · '+fossils[i];kind='Fossil'
  if l=='pallet-town' and i in (1,4,7,25) and m=='gift':detail+=' · '+('Inicial Pikachu (não evolui nesta versão)' if v==3 else 'Escolha exclusiva de inicial')
  if v==3 and i==1 and l=='cerulean-city':detail+=' · felicidade de Pikachu'
  if v==3 and i==7 and l=='vermilion-city':detail+=' · após Thunder Badge'
  if i in (106,107) and 'fighting-dojo' in a['identifier']:detail+=' · escolha exclusiva de um dos dois'
  if i==133:detail+=' · Eevee único; escolher uma evolução'
  if i==143:detail+=' · Poké Flute'
  if 'prize-corner' in a['identifier']:detail+=' · prêmio de moedas'
  if m=='gift':priority=1
  add(i,kind,detail,r['id'],lv,priority)
 # iterative evolutions and NPC trades requiring attainable donor; exact era evolution table.
 evos={int(r['evolved_species_id']):r for r in evo if r['version_group_id']==str(g) and int(r['evolved_species_id'])<=151}
 # Yellow entries may carry unchanged prior-group rows; use group 1 if absent.
 if g==2:
  for r in evo:
   if r['version_group_id']=='1' and int(r['evolved_species_id'])<=151:evos.setdefault(int(r['evolved_species_id']),r)
 changed=True
 while changed:
  changed=False
  for i,detail,ref,lv in deferred:
   donor=(ytrade if v==3 else rbtrade).get(i)
   if donor in best and i not in best:
    add(i,'NPC trade',detail+' · entregar '+mon_name(donor)+' (nativo nesta versão)',ref,lv,2,donor);changed=True
  for i,e in evos.items():
   parent=int(species[i]['evolves_from_species_id'] or 0)
   if parent not in best or i in best or (v==3 and i==26):continue
   t=int(e['evolution_trigger_id']); lv=int(e['minimum_level'] or 0)
   if t==1 and lv: cond=f'{mon_name(parent)} · evoluir no nível {lv}'; kind='Evolution'
   elif t==3 and e['trigger_item_id']:cond=f'{mon_name(parent)} · {nice(items[int(e["trigger_item_id"])]["identifier"])}';kind='Evolution'
   elif t==2:cond=f'{mon_name(parent)} · troca de ida e volta do exemplar nativo (não importar Pokémon)';kind='Trade evolution'
   else:continue
   add(i,kind,cond,'pokemon_evolution:'+e['id'],lv,3,parent);changed=True
 # Track all compatible legal-era methods (not exact per-build move eligibility).
 move_ids=set(); entries=[]
 for i in sorted(best):
  ll=sorted({tuple(x) for x in learn[g][i] if x[0]<=165 and x[1] in (1,4)})
  move_ids.update(x[0] for x in ll)
  entries.append([i,species[i]['identifier'],mon_name(i),types(i,1),best[i],[],ll])
 mm=[]
 for i in sorted(move_ids):
  typ=move_type(i,g); cat='status' if int(moves[i]['damage_class_id'])==1 else 'special' if typ in special else 'physical'
  # Fixed damage/OHKO/conditional effects are not ordinary type damage.
  if i in (12,32,49,68,69,82,90,101,117,149,162):cat='variable'
  mm.append([i,moves[i]['identifier'],typ,cat,machine[g].get(i,0)])
 post=sorted({int(r['pokemon_id']) for r in enc[v] if loc[int(areas[int(r['location_area_id'])]['location_id'])]['identifier']=='cerulean-cave'}-set(best))
 doc={'source':source,'gameVersion':name,'versionId':v,'versionGroupId':g,'versionGroup':'yellow' if g==2 else 'red-blue','generation':1,'cutoff':'before-first-champion','platform':'game-boy-original-international','entries':entries,'moves':mm,'abilities':[],'hmLoc':hm,'rules':rules,'releaseJapan':{1:'1996-02-27',2:'1996-10-15',3:'1998-09-12'}[v],'sources':{'pokeapi':poke_source,'npcTrades':pret_sources[name],'mechanics':pret_sources[name].split('/blob/')[0],'sprites':f'https://github.com/PokeAPI/sprites/tree/{sprite_revision}/sprites/pokemon/versions/generation-i/'+('yellow' if v==3 else 'red-blue')},'availabilityNotes':{'postgameOnlyObservedSpecies':post,'excludedEvents':[151],'excludedStarterEvolution':[26] if v==3 else [],'mutuallyExclusiveChoices':['inicial Red/Blue (1 de 3)','fóssil Mt Moon (1 de 2)','Hitmonlee/Hitmonchan (1 de 2)','Eevee (uma evolução)'],'compatibilityOnly':True}}
 write(name+'.json',doc); print(name,len(entries),len(mm),sum(len(e[-1]) for e in entries),post)
national=[]
for i in range(1,494):
 gen=int(species[i]['generation_id']); national.append([i,mon_name(i),gen,types(i,4)])
write('national-dex.json',{'source':source,'sources':{'pokeapi':poke_source},'typeReferenceGeneration':4,'entries':national})
