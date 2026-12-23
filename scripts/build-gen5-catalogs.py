#!/usr/bin/env python3
import argparse,csv,json,collections,pathlib,re,hashlib
from lxml import html
P=argparse.ArgumentParser();P.add_argument('--csv',required=True);P.add_argument('--extra-csv',required=True);P.add_argument('--sources',required=True);P.add_argument('--out',required=True);P.add_argument('--public',required=True);a=P.parse_args()
p=pathlib.Path(a.csv);extra=pathlib.Path(a.extra_csv);src=pathlib.Path(a.sources);out=pathlib.Path(a.out);pub=pathlib.Path(a.public);out.mkdir(parents=True,exist_ok=True);pub.mkdir(parents=True,exist_ok=True)
def R(x):
 f=(extra/(x+'.csv')) if (extra/(x+'.csv')).exists() else (p/(x+'.csv'))
 return list(csv.DictReader(open(f,newline='',encoding='utf8')))
def idx(x):return {int(r['id']):r for r in R(x)}
def write(path,d):path.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
revision='acf7a9d3a061c6865648e8dc6ce970ae664962fc';source=f'https://github.com/PokeAPI/pokeapi/tree/{revision}/data/v2/csv';sprite_rev='d7b009d97244ac1454f6ef44ed808ad5b9f8edab'
species=idx('pokemon_species');pokemon=idx('pokemon');types=idx('types');abilities=idx('abilities');moves=idx('moves');items=idx('items');locations=idx('locations');areas=idx('location_areas');slots=idx('encounter_slots');methods=idx('encounter_methods');condv=idx('encounter_condition_values')
def name(s):return s.replace('-',' ').title()
def spname(i):
 slug=species[i]['identifier']
 return {'nidoran-f':'Nidoran♀','nidoran-m':'Nidoran♂','mr-mime':'Mr. Mime','farfetchd':"Farfetch’d",'mime-jr':'Mime Jr.','ho-oh':'Ho-Oh','porygon-z':'Porygon-Z','basculin':'Basculin','tornadus':'Tornadus','thundurus':'Thundurus','landorus':'Landorus'}.get(slug,name(slug))
def variant_name(i):
 if i==550:return 'Basculin (Red-Striped)'
 if i==10016:return 'Basculin (Blue-Striped)'
 if i in (641,642):return spname(i)+' (Incarnate)'
 return spname(int(pokemon[i]['species_id']))
default_id={int(r['species_id']):int(r['id']) for r in pokemon.values() if r['is_default']=='1'}
# Historic types and ability slots; each past row applies through its generation.
tp=collections.defaultdict(list);tpast=collections.defaultdict(lambda:collections.defaultdict(list))
for r in R('pokemon_types'):tp[int(r['pokemon_id'])].append((int(r['slot']),types[int(r['type_id'])]['identifier']))
for r in R('pokemon_types_past'):tpast[int(r['pokemon_id'])][int(r['generation_id'])].append((int(r['slot']),types[int(r['type_id'])]['identifier']))
def typ(i,g):
 prior=sorted(x for x in tpast[i] if x>=g)
 return [t for _,t in sorted(tpast[i][prior[0]] if prior else tp[i])]
ap=collections.defaultdict(dict);apast=collections.defaultdict(lambda:collections.defaultdict(dict))
for r in R('pokemon_abilities'):ap[int(r['pokemon_id'])][int(r['slot'])]=int(r['ability_id']) if r['ability_id'] else None
for r in R('pokemon_abilities_past'):apast[int(r['pokemon_id'])][int(r['slot'])][int(r['generation_id'])]=int(r['ability_id']) if r['ability_id'] else None
def slots_at(i,g=5):
 result={}
 for slot in (1,2,3):
  valid=[x for x in apast[i][slot] if x>=g]
  n=apast[i][slot][min(valid)] if valid else ap[i].get(slot)
  if n:result[slot]=n
 return result
ability_number={r['identifier']:i for i,r in abilities.items()}
move_number={r['identifier']:i for i,r in moves.items()}
cond=collections.defaultdict(list)
for r in R('encounter_condition_value_map'):cond[int(r['encounter_id'])].append(condv[int(r['encounter_condition_value_id'])]['identifier'])
enc=collections.defaultdict(list)
for r in R('encounters'):
 if r['version_id'] in ('17','18','21','22'):enc[int(r['version_id'])].append(r)
learn=collections.defaultdict(lambda:collections.defaultdict(set))
for r in R('pokemon_moves'):
 g=int(r['version_group_id'])
 if g in (11,14) and int(r['move_id'])<=559:learn[g][int(r['pokemon_id'])].add((int(r['move_id']),int(r['pokemon_move_method_id']),int(r['level'])))
machine=collections.defaultdict(dict)
for r in R('machines'):
 if r['version_group_id'] in ('11','14'):machine[int(r['version_group_id'])][int(r['move_id'])]=int(r['machine_number'])
history=collections.defaultdict(list)
for r in R('move_changelog'):history[int(r['move_id'])].append(r)
# Use version group chronology (not sequential IDs alone) for historical change data.
vg_order={int(r['id']):int(r['order']) for r in R('version_groups')}
def historical_type(i,g):
 h=sorted([x for x in history[i] if x['type_id'] and vg_order[int(x['changed_in_version_group_id'])]>vg_order[g]],key=lambda x:vg_order[int(x['changed_in_version_group_id'])])
 return types[int(h[0]['type_id'] if h else moves[i]['type_id'])]['identifier']
def canonical_slug(s):return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
stats=collections.defaultdict(dict);stats_past=collections.defaultdict(lambda:collections.defaultdict(dict))
for r in R('pokemon_stats'):stats[int(r['pokemon_id'])][int(r['stat_id'])]=(int(r['base_stat']),int(r['effort']))
for r in R('pokemon_stats_past'):stats_past[int(r['pokemon_id'])][int(r['stat_id'])][int(r['generation_id'])]=(int(r['base_stat']),int(r['effort']))
def stats_at(i,g=5):
 b=[];e=[]
 for n in range(1,7):
  old=sorted(x for x in stats_past[i][n] if x>=g)
  z=stats_past[i][n][old[0]] if old else stats[i][n];b.append(z[0]);e.append(z[1])
 return {'baseStats':b,'evYield':e}
held=collections.defaultdict(list)
for r in R('pokemon_items'):
 if r['version_id'] in ('17','18','21','22') and int(r['rarity'])>0:held[(int(r['version_id']),int(r['item_id']))].append((int(r['pokemon_id']),int(r['rarity'])))
eggs=collections.defaultdict(set)
for r in R('pokemon_egg_groups'):eggs[int(r['species_id'])].add(int(r['egg_group_id']))
dex={}
for r in R('pokemon_dex_numbers'):
 if r['pokedex_id'] in ('8','9'):dex.setdefault(int(r['pokedex_id']),[]).append((int(r['pokedex_number']),int(r['species_id'])))
dex={i:[sid for n,sid in sorted(rows)]for i,rows in dex.items()}
evo=collections.defaultdict(list)
for r in R('pokemon_evolution'):
 i=int(r['evolved_species_id']);vg=int(r['version_group_id'] or 0)
 if i<=649 and vg in vg_order and vg_order[vg]<=vg_order[14]:evo[i].append(r)
def evorows(i,g):
 cand=[r for r in evo[i] if vg_order[int(r['version_group_id'])]<=vg_order[g]]
 if not cand:return []
 maxorder=max(vg_order[int(r['version_group_id'])] for r in cand)
 return [r for r in cand if vg_order[int(r['version_group_id'])]==maxorder]
# Campaign gates (before first ending). Unova 1 excludes every prior-generation Pokémon; source guides confirm that design.
BW_PRE=set('castelia-city celestial-tower chargestone-cave cold-storage desert-resort dragonspiral-tower dreamyard driftveil-city driftveil-drawbridge guidance-chamber icirrus-city lostlorn-forest mistralton-cave moor-of-icirrus nacrene-city ns-castle nuvema-town p2-laboratory pinwheel-forest relic-castle striaton-city trial-chamber twist-mountain unova-route-1 unova-route-2 unova-route-3 unova-route-4 unova-route-5 unova-route-6 unova-route-7 unova-route-8 unova-route-9 unova-route-10 unova-route-16 unova-route-17 unova-route-18 unova-victory-road wellspring-cave'.split())
BW2_PRE=set('aspertia-city castelia-city castelia-sewers celestial-tower chargestone-cave desert-resort driftveil-city driftveil-drawbridge floccesy-ranch floccesy-town giant-chasm guidance-chamber humilau-city lostlorn-forest relic-castle relic-passage reversal-mountain seaside-cave strange-house undella-bay undella-town unova-route-11 unova-route-12 unova-route-13 unova-route-16 unova-route-19 unova-route-20 unova-route-21 unova-route-22 unova-route-23 unova-route-4 unova-route-5 unova-route-6 unova-route-7 unova-route-9 unova-victory-road unova-victory-road-2 village-bridge virbank-city virbank-complex'.split())
BW_EX={494,570,571,645,646,647,648,649}
BW2_EX={494,647,648,649,643,644,645,646,641,642,377,378,379,380,381,480,481,482,485,486,488}
BW_POST_TM={1,3,4,8,9,13,26,29,32,35,50,53,69,71,75,85,89,92,95,106}
BW2_POST_TM={2,4,8,19,22,26,36,43,47,50,52,71,84,85,86,90,91,92,106}
BW_TM_SRC='https://www.serebii.net/blackwhite/tmhm.shtml';BW2_TM_SRC='https://www.serebii.net/black2white2/tmhm.shtml'
BW_ITEM_SRC='https://www.serebii.net/blackwhite/items.shtml';BW2_ITEM_SRC='https://www.serebii.net/black2white2/items.shtml'
BWT='https://www.serebii.net/blackwhite/movetutor.shtml';BW2T='https://www.serebii.net/black2white2/movetutor.shtml'
BW_TRADE='https://www.serebii.net/blackwhite/trade.shtml';BW2_TRADE='https://www.serebii.net/black2white2/ingametrade.shtml'
GROTTO='https://www.serebii.net/black2white2/hiddengrotto.shtml';B2_INTERACT='https://www.serebii.net/black2white2/interact.shtml';B2_GIFT='https://www.serebii.net/black2white2/gift.shtml'
ALOC='https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Black_2_and_White_2';BWLEG='https://www.serebii.net/blackwhite/legendary.shtml'
BWDAY='https://bulbapedia.bulbagarden.net/wiki/Unova_Route_3';B2DAY='https://www.serebii.net/black2white2/breed.shtml'
# Evolution items with explicitly known native campaign locations; also check held items on native species.
stones={'fire-stone':'Desert Resort','water-stone':'Driftveil City / Route 19','thunder-stone':'Chargestone Cave','leaf-stone':'Castelia City / Route 7 or cave dust clouds','moon-stone':'Pinwheel Forest (BW) / Route 6 (B2W2)','sun-stone':'Nimbasa City / Relic Castle','shiny-stone':'Route 6','dusk-stone':'Mistralton Cave (BW) / Strange House (B2W2)','dawn-stone':'Route 10 (BW) / Victory Road dust clouds (B2W2)'}
bw_items={**stones,'dragon-scale':'Route 18','dubious-disc':'P2 Laboratory','razor-claw':'Battle Subway BP','razor-fang':'Battle Subway BP'}
b2_items={**stones,'electirizer':'Plasma Frigate','magmarizer':'Plasma Frigate','razor-claw':'Giant Chasm / PWT BP','razor-fang':'Route 11 / PWT BP','dragon-scale':'Victory Road','prism-scale':'Undella Town','metal-coat':'Chargestone Cave / wild Magnemite (held item)','oval-stone':'native held item if verified'}
def parse_tm(bw):
 file=src/('bw-tm.html' if bw else 'bw2-tm.html');tree=html.parse(str(file));d={}
 for tr in tree.xpath('//tr'):
  c=[' '.join(x.text_content().split()) for x in tr.xpath('./td')]
  if c and re.fullmatch(r'[TH]M\d\d',c[0]):
   n=int(c[0][2:])+(100 if c[0].startswith('HM') else 0)
   d[n]={'name':c[1],'location':c[-1]}
 assert len(d)==101
 return d
def parse_tutor(bw):
 if bw:
  groups=[('Driftveil City; amizade de inicial',['grass-pledge','fire-pledge','water-pledge']),('Opelucid City; Pokémon Dragão',['draco-meteor'])]
 else:
  groups=[('PWT após Clay; inicial/amizade',['grass-pledge','fire-pledge','water-pledge','frenzy-plant','blast-burn','hydro-cannon']),('Opelucid City; Pokémon Dragão',['draco-meteor']),('Driftveil City; Red Shards','covet bug-bite drill-run bounce signal-beam iron-head super-fang uproar seed-bomb dual-chop low-kick gunk-shot thunder-punch fire-punch ice-punch'.split()),('Lentimas Town; Blue Shards','last-resort iron-defense magnet-rise magic-coat block hyper-voice electroweb icy-wind iron-tail aqua-tail earth-power zen-headbutt foul-play superpower gravity dragon-pulse dark-pulse'.split()),('Humilau City; Yellow Shards','bind snore heal-bell knock-off synthesis roost sky-attack role-play heat-wave giga-drain drain-punch pain-split tailwind'.split())]
 return {move_number[s]:{'status':'campaign','conditions':loc,'source':BWT if bw else BW2T} for loc,ms in groups for s in ms}
def evolution_proof(i,parent,g,v,native,ordinary_direct,bw):
 for r in evorows(i,g):
  trig=int(r['evolution_trigger_id'] or 0);l=int(r['minimum_level'] or 0);trigger=int(r['trigger_item_id'] or 0);helditem=int(r['held_item_id'] or 0);required_move=int(r['known_move_id'] or 0);location=int(r['location_id'] or 0);trade=int(r['trade_species_id'] or 0);party=int(r['party_species_id'] or 0)
  if r['minimum_beauty'] or r['minimum_affection'] or r['needs_overworld_rain']=='1' or r['turn_upside_down']=='1':continue
  if party and default_id.get(party) not in native:continue
  if trade and default_id.get(trade) not in native:continue
  conds=[variant_name(parent)];item=trigger or helditem
  if item:
   slug=items[item]['identifier'];loc=(bw_items if bw else b2_items).get(slug)
   if loc=='native held item if verified':loc=None
   holder=next(((pi,rar)for pi,rar in held[(v,item)] if pi in ordinary_direct),None)
   if not loc and not holder:continue
   conds.append(name(slug)+' · '+(loc or f'held by {variant_name(holder[0])}, rarity {holder[1]}%'))
  if location:
   loc=locations[location]['identifier']
   if loc=='chargestone-cave':conds.append('Chargestone Cave')
   elif loc in BW_PRE and bw:conds.append(name(loc))
   else:continue
  if required_move:
   # Level-up move or verified Reminder on the parent (same species) only.
   if not any(mid==required_move and m==1 and lev>=1 for mid,m,lev in learn[g][parent]):continue
   conds.append('conhecer '+name(moves[required_move]['identifier']))
  if r['gender_id']:conds.append('fêmea' if r['gender_id']=='1' else 'macho')
  if r['time_of_day']:conds.append(r['time_of_day'])
  if r['minimum_happiness']:conds.append('amizade suficiente')
  if party:conds.append('ter '+spname(party)+' no time')
  if l:conds.append(f'nível {l}')
  if trig==2:conds.append('troca de ida e volta do exemplar nativo'+(' por '+spname(trade) if trade else ''))
  elif trig not in (1,3):continue
  if trig==1 and not any((l,item,location,required_move,r['minimum_happiness'],party,r['relative_physical_stats'])):continue
  return r,' · '.join(conds),'Trade evolution' if trig==2 else 'Evolution'
 return None
# Core catalog construction
for v,g,slug in [(17,11,'black'),(18,11,'white'),(21,14,'black-2'),(22,14,'white-2')]:
 bw=g==11;pre=BW_PRE if bw else BW2_PRE;cut='before-first-story-finale' if bw else 'before-first-champion';regional=8 if bw else 9
 choices=collections.defaultdict(list);rejected=collections.Counter();normal=collections.defaultdict(set);hidden={};ordinary_direct=set();deferred=[]
 def add(i,path,priority,lv,proof,normal_slots=(),hidden_proof=None):
  choices[i].append((priority,lv,path,proof));normal[i].update(normal_slots)
  if hidden_proof and slots_at(i).get(3):hidden[i]=hidden_proof
 def nslots(i):return [q for slot,q in slots_at(i).items() if slot in (1,2)]
 def reject(reason):rejected[reason]+=1
 for r in enc[v]:
  i=int(r['pokemon_id']);sid=int(pokemon[i]['species_id']);area=areas[int(r['location_area_id'])];l=locations[int(area['location_id'])]['identifier'];a0=area['identifier'];m=methods[int(slots[int(r['encounter_slot_id'])]['encounter_method_id'])]['identifier'];rid=int(r['id']);lv=int(r['min_level']);conditions=cond[rid]
  if sid>649 or i not in (default_id.get(sid),10016):reject('unsupported-form');continue
  if bw and sid<494:reject('prior-generation-only-after-ending');continue
  if sid in (BW_EX if bw else BW2_EX):reject('event/external/postgame-legendary');continue
  # The PokeAPI BW roamer row incorrectly uses a Kalos location; correct it from verified roaming guide.
  if bw and sid in (641,642) and m=='static' and l=='team-flare-secret-hq':
   if (v==17 and sid==641) or (v==18 and sid==642):
    path=['Roamer','Route 7 e rotas de Unova, após 8 insígnias; antes de N/Ghetsis; nível 40',str(rid)]
    proof={'source':BWLEG,'locator':f'PokéAPI encounter {rid} location mislabelled Team Flare HQ; verified native roaming Unova Route7','conditions':path[1]}
    add(i,path,1,lv,proof,nslots(i));ordinary_direct.add(i)
   continue
  if l not in pre:reject('location-postgame');continue
  if m.startswith('super-rod'):reject('Super Rod after first ending');continue
  if any('defeated-ghetsis' in c or 'couldnt-capture-before' in c or 'story-progress-juniper-cave-of-being' in c or 'item-ice-key' in c or 'item-iron-key' in c for c in conditions):reject('story-condition-postgame');continue
  if bw and ((l=='dreamyard' and a0=='b1f') or (l=='dragonspiral-tower' and m=='static') or (l=='relic-castle' and m=='static')):reject('postgame-room/static');continue
  if not bw and m=='gift' and (sid in (133,443,147,129) or l=='nacrene-city'):reject('postgame-gift');continue
  if not bw and m=='static' and lv>=65:reject('postgame-static/legendary');continue
  if not bw and l=='unova-victory-road' and a0=='7f':reject('old Victory Road postgame access');continue
  if m=='npc-trade':deferred.append((r,i,lv,l,a0));continue
  if m not in {'walk','dark-grass','grass-spots','cave-spots','surf','surf-spots','bridge-spots','static','gift','gift-egg','hidden-grotto'}:reject('unverified-method');continue
  detail=name(l)+(' · '+name(a0) if a0 else '')+f' · nível {lv}'+(f'–{r["max_level"]}' if r['max_level']!=r['min_level'] else '')
  if conditions:detail+=' · '+', '.join(conditions)
  hp=None;ns=nslots(i);kind=name(m);priority=0 if m in ('walk','dark-grass','grass-spots','cave-spots','surf','surf-spots','bridge-spots') else 1
  if m=='gift' and sid in (495,498,501):detail+=' · escolha exclusiva de inicial'
  if m=='gift' and sid in (511,513,515):detail+=' · presente Pansage/Pansear/Panpour depende do inicial; também há outros caminhos selvagens'
  if m=='gift' and sid in (564,566):detail+=' · escolha exclusiva de fóssil em Relic Castle; reviver em Nacrene Museum'
  if m=='static' and bw and sid in (643,644):detail+=' · N’s Castle após Elite Four, antes da batalha de história final; dragão da versão'
  if m=='static' and not bw and sid in (628,630,593):
   detail+=' · Hidden Ability; '+('Route4 semanal, Mandibuzz quinta-feira (B2) / Braviary segunda-feira (W2)' if sid in (628,630) else ('Jellicent macho segunda-feira' if v==21 else 'Jellicent fêmea quinta-feira'))
   hp={'source':B2_INTERACT,'locator':f'{sid} static weekly encounter #{rid}','conditions':detail};ns=[]
  if m=='gift' and not bw and sid==585:
   detail+=' · Deerling presente Hidden Ability Serene Grace';hp={'source':B2_GIFT,'locator':f'Deerling gift #{rid}','conditions':detail};ns=[]
  if m=='hidden-grotto':
   detail+=' · Hidden Grotto nativa, conteúdo regenerável; Hidden Ability, não shiny'
   hp={'source':GROTTO,'locator':f'encounter #{rid} · {l}/{a0}','conditions':detail};ns=[]
  path=[kind,detail,str(rid)]
  proof={'source':source+'/encounters.csv','locator':f'encounter_id={rid},version_id={v}','conditions':detail,'method':m}
  if hp:proof['extraSource']=hp['source']
  if ns and m in ('walk','dark-grass','grass-spots','cave-spots','surf','surf-spots','bridge-spots','static'):ordinary_direct.add(i)
  add(i,path,priority,lv,proof,ns,hp)
 # Explicit NPC trade donor paths. BW breedability is handled by direct native origin, B2W2 has no pre-League Day Care.
 donors_bw={548:546,546:548,550:572,10016:572,587:525}
 donors_b2={548:546,546:548,526:587,465:458+0} # Mantine National 226 (correct below)
 donors_b2[465]=226
 fixed={548:'own-tempo',546:'prankster',526:'sturdy',465:'chlorophyll',587:'static'}
 for r,i,lv,l,a0 in deferred:
  donor=(donors_bw if bw else donors_b2).get(i);donor_id=default_id.get(donor,donor)
  if donor_id not in choices:reject('npc-trade-donor-unproved');continue
  detail=name(l)+f' · troca NPC: entregar {variant_name(donor_id)} nativo; nível {lv}'
  ns=nslots(i)
  if not bw and i in fixed:ns=[ability_number[fixed[i]]]
  if bw and i==10016 and v==18:ns=list(set(ns+[ability_number['rock-head']]))
  rid=r['id'];path=['NPC trade',detail,str(rid),donor_id]
  add(i,path,2,lv,{'source':BW_TRADE if bw else BW2_TRADE,'locator':f'NPC trade encounter #{rid}','conditions':detail},ns)
 # Evolution closure. Normal slots follow a possible native normal parent, and hidden slots require a reviewed parent-proof.
 changed=True
 while changed:
  changed=False
  current=set(choices)
  for sid in sorted(species):
   if sid>649 or int(species[sid]['generation_id'])>5 or (bw and sid<494):continue
   i=default_id.get(sid)
   parsid=int(species[sid]['evolves_from_species_id'] or 0);parent=default_id.get(parsid)
   if not i or not parent or parent not in current:continue
   if sid in (BW_EX if bw else BW2_EX):continue
   res=evolution_proof(sid,parent,g,v,current,ordinary_direct,bw)
   if not res:continue
   r,detail,kind=res
   parent_slots=slots_at(parent);child_slots=slots_at(i)
   # For shared ability slot, inherit only paths that actually exist; ordinary parent with one slot can evolve to either normal if applicable.
   ns=[]
   for slot in (1,2):
    if child_slots.get(slot) and parent_slots.get(slot) in normal[parent]:ns.append(child_slots[slot])
   if normal[parent] and len([x for x in parent_slots if x in (1,2)])==1:
    ns=list(dict.fromkeys(ns+nslots(i)))
   hp=None
   if parent in hidden and child_slots.get(3):
    hp={'source':hidden[parent]['source'],'locator':f'native hidden parent {parent}; pokemon_evolution row {r["id"]}','conditions':detail+' · herda slot Hidden Ability na evolução'}
   prev_n=set(normal[i]);prev_h=i in hidden;new=i not in current
   if new or set(ns)-prev_n or (hp and not prev_h):
    add(i,[kind,detail,'pokemon_evolution:'+r['id'],parent],3,int(r['minimum_level'] or 0),{'source':source+'/pokemon_evolution.csv','locator':f'row {r["id"]}, native parent {parent}','conditions':detail,'itemSource':BW_ITEM_SRC if bw else BW2_ITEM_SRC},ns,hp)
    changed=True
 # Exact documented Basculin game-version ability exception, not generation-level guess.
 if 10016 in choices:
  if bw:
   normal[10016].discard(ability_number['rock-head']);normal[10016].add(ability_number['reckless'])
   if v==18:normal[10016].add(ability_number['rock-head'])
  else:
   normal[10016].discard(ability_number['reckless']);normal[10016].add(ability_number['rock-head'])
 # Machine and tutor proof.
 tm=parse_tm(bw);exclude=BW_POST_TM if bw else BW2_POST_TM; verified=sorted(set(tm)-exclude)
 tutor=parse_tutor(bw);maccess={n:dict(tm[n],status='campaign',source=BW_TM_SRC if bw else BW2_TM_SRC)for n in verified}
 mm={i:[i,moves[i]['identifier'],historical_type(i,g),{1:'status',2:'physical',3:'special'}[int(moves[i]['damage_class_id'])],machine[g].get(i,0)] for i in sorted(moves) if 1<=i<=559}
 variable={12,32,49,68,69,82,90,101,117,149,162,237,243,283,311,368,363,449,486,515,546}
 for i in variable:
  if i in mm:mm[i][3]='variable'
 # Selected source and native learnset entries.
 entries=[];ab=set();acq={};forms={};hidden_slots=[];hidden_proofs={};alternate_slots=[];alternate_proofs={};avail={}
 for i in sorted(choices):
  sid=int(pokemon[i]['species_id']);best=min(choices[i],key=lambda x:(x[0],x[1],str(x[2][2])));paths=[z[3] for z in choices[i]]
  if i>649:forms[str(i)]=sid
  az=set(normal[i])
  if i in hidden and slots_at(i).get(3):
   hid=slots_at(i)[3]
   if hid not in az:
    az.add(hid);hidden_slots.append([i,hid]);hidden_proofs[f'{i}:{hid}']=hidden[i]
  if not az:
   raise ValueError((slug,i,'no native ability path',best))
  if i==10016 and v==18:
   aid=ability_number['rock-head'];alternate_slots.append([i,aid]);alternate_proofs[f'{i}:{aid}']={'source':'https://bulbapedia.bulbagarden.net/wiki/Rock_Head_(ability)','locator':'White in-game trade of Minccino for Blue-Striped Basculin in Driftveil City','conditions':'NPC specimen has Rock Head; wild counterparts have Reckless or Adaptability, not a third ordinary ability.'}
  if i==10016:
   paths.append({'source':'https://bulbapedia.bulbagarden.net/wiki/Rock_Head_(ability)','locator':'Gen V version-specific Blue-Striped Basculin Reckless/Rock Head exception','conditions':'BW wild Reckless; White NPC Rock Head, B2W2 wild Rock Head'})
  ab|=az
  acq[str(i)]=best[3];avail[str(i)]=paths
  entries.append([i,pokemon[i]['identifier'],variant_name(i),typ(i,5),best[2],sorted(az),sorted(learn[g][i])])
 ids={e[0] for e in entries}
 # Direct historic eligible relations only. Same-species level-up/Reminder, accessible TM/HM and tutors.
 eligible={};by_move=collections.defaultdict(list)
 for e in entries:
  i=e[0];q=[]
  for mid,method,lv in e[6]:
   if method==1 and lv>=1 or method==4 and mm[mid][4] in verified or method==3 and mid in tutor:
    q.append([mid,method,lv]);by_move[mid].append((i,method,lv))
  eligible[str(i)]=q
 # Gen V original BW has Day Care after bicycle; B2W2 Day Care postgame, no breeding approvals.
 eggproof={}
 if bw:
  egg_groups=lambda i:eggs[int(pokemon[i]['species_id'])]-{13,15} # Ditto, Undiscovered
  exclusive=[{495,496,497},{498,499,500},{501,502,503},{564,565},{566,567}]
  def choice_index(i):
   sid=int(pokemon[i]['species_id']);return next((n for n,gp in enumerate(exclusive) if sid in gp),-1)
  def conflicts(a,b):
   x,y=choice_index(a),choice_index(b);return x!=y and (0<=x<=2 and 0<=y<=2 or 3<=x<=4 and 3<=y<=4)
  for e in entries:
   i=e[0];sid=int(pokemon[i]['species_id']);gender=int(species[sid]['gender_rate'])
   if gender<=0 or not egg_groups(i):continue # needs female native target
   for mid,method,lv in e[6]:
    if method!=2:continue
    for father,ma,flv in by_move[mid]:
     fsp=int(pokemon[father]['species_id']);fg=int(species[fsp]['gender_rate'])
     if father not in ids or fg<0 or fg==8 or conflicts(i,father) or not egg_groups(i)&egg_groups(father):continue
     # Both native species; direct same-move proof in father, no chained egg donor guess.
     eggproof[f'{i}:{mid}']={'targetSpeciesId':sid,'motherVariantId':i,'fatherVariantId':father,'fatherMethodId':ma,'fatherLevel':flv,'sharedEggGroups':sorted(egg_groups(i)&egg_groups(father)),'source':BWDAY,'conditions':'Route 3 Day Care after Bicycle (Nimbasa), native female and compatible native male, direct father move; not proof of joint four moves or starter/fossil coexistence.'}
     eligible[str(i)].append([mid,method,lv]);break
 # Record scope and sources; no postgame eligible display.
 regional_ids=dex[regional];sidset={int(pokemon[i]['species_id']) for i in ids}
 rules={'abilitySystem':'normal-and-proven-hidden' if hidden_slots else 'normal-slots-only','natureSystem':'modern-natures','statSystem':'iv-ev','damageCategory':'move','moveReminder':True,'machineReusable':True,'fieldMoves':['cut','fly','surf','strength','waterfall','dive'],'excludedMachineNumbers':sorted(exclude),'learnsetsAreCompatibilityOnly':True,'tutorPolicy':{'conditions':'Only tutors in campaign with documented location and payment/requirements. No event tutor.'},'breeding':bool(bw),'campaignNotes':'Before first N/Ghetsis ending; Reshiram/Zekrom caught immediately before finale.' if bw else 'Before first Iris Champion victory. Day Care, National Dex and postgame routes excluded.'}
 sources={'pokeapi':source,'encounters':source+'/encounters.csv','evolution':source+'/pokemon_evolution.csv','machines':BW_TM_SRC if bw else BW2_TM_SRC,'tutors':BWT if bw else BW2T,'items':BW_ITEM_SRC if bw else BW2_ITEM_SRC,'breeding':BWDAY if bw else B2DAY,'trades':BW_TRADE if bw else BW2_TRADE,'campaign':BWLEG if bw else ALOC,'hiddenAbilities':GROTTO if not bw else 'https://bulbapedia.bulbagarden.net/wiki/Hidden_Ability','basculin':'https://bulbapedia.bulbagarden.net/wiki/Rock_Head_(ability)','sprites':f'https://github.com/PokeAPI/sprites/tree/{sprite_rev}/sprites/pokemon/versions/generation-v/black-white'}
 if not bw:sources.update({'interactable':B2_INTERACT,'gifts':B2_GIFT})
 d={'source':revision,'gameVersion':slug,'versionId':v,'versionGroupId':g,'versionGroup':'black-white' if bw else 'black-2-white-2','generation':5,'cutoff':cut,'platform':'nintendo-ds-international','entries':entries,'moves':list(mm.values()),'abilities':[[i,abilities[i]['identifier']]for i in sorted(ab)],'hmLoc':{str(n):tm[n]['location'] for n in range(101,107) if n in verified},'rules':rules,'sources':sources,'versionDex':{'scope':'regional','speciesIds':regional_ids,'pokedexIds':[regional],'source':source+'/pokemon_dex_numbers.csv'},'contentScope':{'includedDlc':[]},'formSpeciesIds':forms,'acquisitionEvidence':acq,'acquisitionProofs':avail,'hiddenAbilitySlots':hidden_slots,'hiddenAbilityProofs':hidden_proofs,'alternateAbilitySlots':alternate_slots,'alternateAbilityProofs':alternate_proofs,'machineAccess':{'verifiedNumbers':verified,'source':BW_TM_SRC if bw else BW2_TM_SRC,'scope':cut,'evidence':{str(k):v for k,v in maccess.items()}},'tutorAccess':{'verifiedMoveIds':sorted(tutor),'scope':cut,'source':BWT if bw else BW2T,'evidence':{str(k):v for k,v in tutor.items()}},'eggAccess':{'scope':cut,'status':'partial-native-direct' if bw else 'postgame-only','source':BWDAY if bw else B2DAY,'evidence':eggproof},'eligibleMoveRelations':eligible,'speciesStats':{str(i):stats_at(i) for i in sorted(ids)},'exclusiveChoiceGroups':[[495,498,501]]+([[564,566]] if bw else []),'sourceLimits':{'rawEncounterRows':len(enc[v]),'rejectedRowsByReason':dict(rejected),'missingRegionalSpeciesIds':sorted(set(regional_ids)-sidset),'notClaimed':'Postgame paths, imports, events, Dream Radar/World, breeding in B2W2, temporary battle forms, complex move chains and joint legality remain excluded or unverified.'}}
 write(out/(slug+'.json'),d)
 write(pub/(slug+'.json'),{'game':slug,'sourceRevision':revision,'versionId':v,'speciesIds':list(range(1,650)),'scope':'national','regionalSpeciesIds':regional_ids,'regionalPokedexId':regional,'regionalScope':'original-unova' if bw else 'updated-unova','source':source+'/pokemon_dex_numbers.csv','note':'National Dex reference after first story ending; does not imply native campaign availability.'})
 print(slug,len(sidset),'species',len(entries),'variants','raw',len(enc[v]),'eligible',sum(len(x)for x in eligible.values()),'egg',len(eggproof),'hidden',len(hidden_slots),'machine',len(verified),'tutor',len(tutor),'missing regional',len(set(regional_ids)-sidset),flush=True)
 print('missing',','.join(spname(i) for i in sorted(set(regional_ids)-sidset)),flush=True)
# National release reference and historical type deltas independent of version/campaign.
national=[[i,spname(i),int(species[i]['generation_id']),typ(default_id[i],5)] for i in range(1,650)]
write(pub.parent/'national-dex-gen5.json',{'source':revision,'sources':{'pokeapi':source},'typeReferenceGeneration':5,'entries':national})
deltas={}
for gen in range(1,6):
 deltas[str(gen)]={str(i):typ(default_id[i],gen) for i,n,g,t in national if g<=gen and typ(default_id[i],gen)!=t}
write(pub.parent/'national-types-historical-gen5.json',{'sourceRevision':revision,'source':source,'typeReferenceGeneration':5,'byGeneration':deltas,'coveredSpeciesByGeneration':{'1':151,'2':251,'3':386,'4':493,'5':649}})
