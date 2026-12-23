#!/usr/bin/env python3
"""Build conservative Gen VIII campaign snapshots from pinned CSVs and source facts.
No National Dex blanket expansion; proof rows retain game edition and source.
"""
import argparse,csv,json,re,collections,hashlib
from pathlib import Path
PIN='acf7a9d3a061c6865648e8dc6ce970ae664962fc'
POKE='https://github.com/PokeAPI/pokeapi/tree/'+PIN+'/data/v2/csv'
GUIDE='https://github.com/Altissimo1/altissimo1.github.io/blob/f6cfe6dd9ab1508a03fbd4ec4325f66f0daccd2d/'
BD='Main-Series/BDSP/Pokedex/'
PLA='Supplementary-Series/Legends/Legends-Arceus/'
SWSH='https://www.pokemon.com/us/pokemon-video-games/pokemon-sword-and-pokemon-shield'
PLA_OFF='https://legends.arceus.pokemon.com/en-us/gameplay/'
BD_OFF='https://diamondpearl.pokemon.com/en-us/trainersguide/grandunderground/'
WEATHER='https://www.serebii.net/swordshield/weather.shtml'
RAID='https://www.serebii.net/swordshield/maxraidbattles.shtml'
BREED='https://www.serebii.net/swordshield/breeding.shtml'
GAMES={'sword':(33,20,'sword-shield',27),'shield':(34,20,'sword-shield',27),'brilliant-diamond':(37,23,'brilliant-diamond-shining-pearl',5),'shining-pearl':(38,23,'brilliant-diamond-shining-pearl',5),'legends-arceus':(39,24,'legends-arceus',30)}
def norm(x):return re.sub('[^a-z0-9]','',x.lower().replace('♀','f').replace('♂','m').replace('é','e').replace('’',"'"))
def load(p,n):return list(csv.DictReader((p/(n+'.csv')).open()))
def ii(r,k):return int(r[k]) if r.get(k,'') else None
def txt(x):return x.replace('-',' ').title()
def stage_label(x):
 if x.startswith('Pre-Badge'):return 'Antes da 1ª insígnia'
 if x.startswith('Pre-Noble'):return 'Antes do nobre '+re.search(r'\d+',x).group()
 if x.startswith('Before Completing Mission'):return 'Missões 17–18, antes dos créditos'
 nums=re.findall(r'\b\d+\b',x.split('(')[0])
 if x.startswith('Badge 8'):return 'Após 8 insígnias, antes da primeira Liga'
 if x.startswith('Badge') and len(nums)>=2:return 'Entre as insígnias '+nums[0]+' e '+nums[1]
 if x.startswith('Badge 8'):return 'Após 8 insígnias, antes da primeira Liga'
 return x.split(' - ')[0]
def extract_names(raw):
 tail=raw.split(':',1)[-1];tail=re.split(r'\s*\(\d+ total',tail)[0]
 tail=re.split(r':\s*Trade your',tail,flags=re.I)[0]
 return [x.strip() for x in tail.split(',') if x.strip()]
def localized_path(prefix):
 # Retain proper location names and objective gates, not copied prose.
 prefix=re.sub(r'^(Walking (on|in|at)( the)?|Wild in|Water in|Air in|Shaking trees in|Special encounter in|Static encounter (at|in)( the)?|Fishing \([^)]*\) (on|in)|Surfing (on|in)|Gift (\(Egg\) )?(at|in)|In.game Trade in)\s+','',prefix,flags=re.I)
 return prefix
def direct_method(prefix):
 low=prefix.lower()
 if 'gift' in low:return 'Presente'
 if 'trade' in low:return 'Troca NPC'
 if 'revive' in low:return 'Fóssil'
 if 'fishing' in low:return 'Pesca'
 if 'surfing' in low or low.startswith('water'):return 'Água'
 if 'honey tree' in low or 'shaking trees' in low:return 'Árvore'
 if 'distortion' in low:return 'Distorção espaço-temporal'
 if 'static' in low or 'special encounter' in low or 'roaming' in low:return 'Encontro especial'
 return 'Captura'
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--csv',type=Path,required=True);ap.add_argument('--facts',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 out=a.out;out.mkdir(parents=True,exist_ok=True)
 facts=json.loads(a.facts.read_text());csvp=a.csv
 names={int(x['pokemon_species_id']):x['name'] for x in load(csvp,'pokemon_species_names') if x['local_language_id']=='9'}
 species={int(x['id']):x for x in load(csvp,'pokemon_species')}
 pokemon={int(x['id']):x for x in load(csvp,'pokemon')};by_slug={x['identifier']:int(x['id']) for x in pokemon.values()};by_name={norm(name):id for id,name in names.items()}
 types={int(r['id']):r['identifier'] for r in load(csvp,'types')}
 ptypes=collections.defaultdict(list)
 for r in load(csvp,'pokemon_types'):ptypes[int(r['pokemon_id'])].append((int(r['slot']),types[int(r['type_id'])]))
 ability={int(x['id']):x['identifier'] for x in load(csvp,'abilities')};a_by=collections.defaultdict(list)
 for r in load(csvp,'pokemon_abilities'):
  if r['is_hidden']=='0':a_by[int(r['pokemon_id'])].append((int(r['slot']),int(r['ability_id'])))
 # Ability records changed after VIII: past rows apply through recorded generation.
 past=collections.defaultdict(list)
 for r in load(csvp,'pokemon_abilities_past'):
  if int(r['generation_id'])>=8:past[int(r['pokemon_id'])].append(r)
 for pid,rs in past.items():
  slots={slot:val for slot,val in a_by[pid]}
  for r in sorted(rs,key=lambda x:int(x['generation_id']),reverse=True):
   slot=int(r['slot'])
   if r['is_hidden']=='1':continue
   if r['ability_id']:slots[slot]=int(r['ability_id'])
   else:slots.pop(slot,None)
  a_by[pid]=sorted(slots.items())
 moves={int(x['id']):x for x in load(csvp,'moves')};changes=collections.defaultdict(list)
 for r in load(csvp,'move_changelog'):changes[int(r['move_id'])].append(r)
 vg_order={int(r['id']):int(r['order']) for r in load(csvp,'version_groups')}
 learn=collections.defaultdict(lambda:collections.defaultdict(list))
 for r in load(csvp,'pokemon_moves'):
  group=int(r['version_group_id'])
  if group in (20,23,24):learn[group][int(r['pokemon_id'])].append((int(r['move_id']),int(r['pokemon_move_method_id']),int(r['level'])))
 machines=collections.defaultdict(dict)
 for r in load(csvp,'machines'):
  g=int(r['version_group_id'])
  if g in (20,23):machines[g][int(r['move_id'])]=int(r['machine_number'])
 evolution=load(csvp,'pokemon_evolution')
 ev_indexes=collections.defaultdict(list)
 for r in evolution:ev_indexes[int(r['evolved_species_id'])].append(r)
 dex=collections.defaultdict(list)
 for r in load(csvp,'pokemon_dex_numbers'):dex[int(r['pokedex_id'])].append((int(r['pokedex_number']),int(r['species_id'])))
 def base_id(pid):return int(pokemon[pid]['species_id'])
 def display(pid):
  n=names[base_id(pid)]
  slug=pokemon[pid]['identifier']
  if pid>10000:
   suffix=slug[len(species[base_id(pid)]['identifier']):].strip('-')
   if suffix:n+=' ('+txt(suffix)+')'
  return n
 def resolve(s,pla=False):
  x=re.sub(r'\s*\([^)]*\)\s*$','',s).strip();p=by_name.get(norm(x))
  if not p:return None
  if pla:
   regionals={724:'decidueye-hisui',157:'typhlosion-hisui',503:'samurott-hisui',58:'growlithe-hisui',59:'arcanine-hisui',100:'voltorb-hisui',101:'electrode-hisui',211:'qwilfish-hisui',215:'sneasel-hisui',549:'lilligant-hisui',570:'zorua-hisui',571:'zoroark-hisui',628:'braviary-hisui',705:'sliggoo-hisui',706:'goodra-hisui',713:'avalugg-hisui',550:'basculin-white-striped'}
   if p==215 and 'Johtonian' in s:return 215
   if p==413 and 'Sandy' in s:return by_slug.get('wormadam-sandy')
   if p==413 and 'Trash' in s:return by_slug.get('wormadam-trash')
   if p==902 and 'Female' in s:return by_slug.get('basculegion-female')
   if p in (37,38) and 'Alolan' in s:return by_slug.get(species[p]['identifier']+'-alola')
   if p in regionals:return by_slug.get(regionals[p])
  return p
 def evo_row(parent,target,g):
  # The newest applicable compatible rule; no inference across altered forms.
  parent_sp=base_id(parent);target_sp=base_id(target)
  if ii(species[target_sp],'evolves_from_species_id')!=parent_sp:return None
  candidates=[]
  for r in ev_indexes[target_sp]:
   vg=ii(r,'version_group_id')
   if vg not in vg_order or vg_order[vg]>vg_order[g]:continue
   # Rules from other games in same generation do not carry across.
   if vg in (19,21,22,23,24) and vg!=g:continue
   req=ii(r,'required_pokemon_form_id');targetform=ii(r,'evolved_pokemon_form_id')
   if req and req!=parent:continue
   if targetform and targetform!=target:continue
   if not req and parent>10000:continue
   if not targetform and target>10000:continue
   candidates.append(r)
  return max(candidates,key=lambda r:(vg_order[int(r['version_group_id'])],int(r['is_default']))) if candidates else None
 # Collect encounter tables once.
 locations={r['id']:r['identifier'] for r in load(csvp,'locations')};areas={r['id']:r for r in load(csvp,'location_areas')}
 slots={r['id']:r for r in load(csvp,'encounter_slots')};methods={r['id']:r['identifier'] for r in load(csvp,'encounter_methods')}
 cv={r['id']:r['identifier'] for r in load(csvp,'encounter_condition_values')};cond=collections.defaultdict(list)
 for r in load(csvp,'encounter_condition_value_map'):cond[r['encounter_id']].append(cv[r['encounter_condition_value_id']])
 encounters=collections.defaultdict(list)
 for r in load(csvp,'encounters'):
  if r['version_id'] in ('33','34','35','36','50','51'):encounters[int(r['version_id'])].append(r)
 for game,(version,group,vg,did) in GAMES.items():
  roster={};evidence={};rejected=collections.Counter();unresolved=[];breeding={};form_map={}
  def add(pid,method,conditions,locator,source,parent=None,min_level=None):
   if pid not in pokemon or not ptypes[pid] or not learn[group].get(pid):rejected['sem-compatibilidade-pinada']+=1;return False
   if pid in roster:return False
   if pid>10000:form_map[str(pid)]=base_id(pid)
   path=[method,conditions,locator]+([parent] if parent else [])
   roster[pid]={'path':path,'level':min_level}
   evidence[str(pid)]={'source':source,'locator':locator,'conditions':conditions}
   return True
  def add_evolution(pid,parent,source,locator,conditions=None):
   row=evo_row(parent,pid,group)
   if not row and not conditions:return False
   lv=ii(row,'minimum_level') if row else None
   description=conditions or ('Evoluir '+display(parent)+(f' no nível {lv} ou superior' if lv else ' pela condição registrada'))
   return add(pid,'Evolução',description,locator,source,parent,lv)
  if group==20:
   # Reject Hall of Fame, event raid, hidden fog, imported gifts, base-less GMax battle forms.
   candidates=collections.defaultdict(list);trades=[]
   for r in encounters[version]:
    pid=int(r['pokemon_id']);slug=pokemon[pid]['identifier'];where=locations[areas[r['location_area_id']]['location_id']];area=areas[r['location_area_id']]['identifier'];m=methods[slots[r['encounter_slot_id']]['encounter_method_id']];cs=cond[r['id']]
    if 'story-progress-hall-of-fame' in cs or where=='galar-battle-tower' or slug in ('zacian','zamazenta','type-null'):rejected['pós-campeão']+=1;continue
    if any(c.startswith('save-data-') for c in cs):rejected['save-externo']+=1;continue
    if 'weather-fog' in cs or 'max-den-rarity-special' in cs:rejected['clima-pós-campeão-ou-raid-promocional']+=1;continue
    if slug.endswith('-gmax'):rejected['forma-apenas-batalha']+=1;continue
    if m=='npc-trade':trades.append((r,where,area,cs));continue
    if m=='max-raid' and not any(c.startswith('max-den-rating-') for c in cs):rejected['raid-condição-ausente']+=1;continue
    if m=='max-raid' and where in ('lake-of-outrage','axews-eye') and any(c in ('max-den-rating-1-star','max-den-rating-2-star') for c in cs):rejected['raid-antes-da-bicicleta-aquática']+=1;continue
    if m=='gift' and any(c.startswith('item-fossilized') for c in cs):rejected['fóssil-pendente-por-item']+=1;continue
    candidates[pid].append((r,where,area,m,cs))
   for pid,rows in candidates.items():
    # Non-raid direct paths before raids, then lowest obtainable level.
    r,where,area,m,cs=min(rows,key=lambda row:(row[3]=='max-raid',int(row[0]['min_level']),len(row[4])))
    level=int(r['min_level']);method={'gift':'Presente','max-raid':'Max Raid','static':'Encontro especial','bubbling-spots':'Pesca','berry-trees':'Árvore','overworld-water':'Água','wanderer-water':'Água'}.get(m,'Captura')
    detail=f'{txt(where)}'+(' — '+txt(area) if area else '')+f'; nível {level}'
    if cs:detail+='; '+', '.join(cs)
    if m=='gift' and pid in (810,813,816):detail+='; escolher um único inicial.'
    if m=='max-raid':
     stars=next(int(c.split('-')[3]) for c in cs if c.startswith('max-den-rating-'))
     badges={1:0,2:1,3:3,4:6,5:8}[stars]
     detail+=f'; {stars} estrelas, a partir de {badges} insígnias, toca nativa da edição; excluir eventos promocionais.'
    if where in ('lake-of-outrage','axews-eye'):detail+='; bicicleta aquática após Route 9.'
    add(pid,method,detail,'encounters.csv id='+r['id']+'; version_id='+str(version),POKE+'/encounters.csv',min_level=level)
   # NPC trades must surrender a natively available Pokémon; do not treat trade conditions as met by default.
   for r,where,area,cs in trades:
    donor=next((by_slug.get(c.removeprefix('trade-')) for c in cs if c.startswith('trade-')),None)
    if donor in roster:
     add(int(r['pokemon_id']),'Troca NPC',txt(where)+'; entregar '+display(donor),'encounters.csv id='+r['id']+'; version_id='+str(version),POKE+'/encounters.csv',min_level=int(r['min_level']))
   # Fossils are a direct source independently of trading via Digging Duo, all four parts available albeit probabilities differ.
   for r in encounters[version]:
    pid=int(r['pokemon_id']);cs=cond[r['encounter_id']] if 'encounter_id' in r else cond[r['id']]
    if any(c.startswith('item-fossilized') for c in cs):
     add(pid,'Fóssil','Reviver na Route 6; dois componentes obtíveis com Digging Duo em Bridge Field, custos/probabilidades variam por edição.','encounters.csv id='+r['id']+'; version_id='+str(version),'https://www.serebii.net/swordshield/diggingduo.shtml',min_level=int(r['min_level']))
   if 6 in roster and 132 in roster and 4 not in roster:
    if add(4,'Reprodução','Charizard nativo e Ditto nativo no Nursery; chocar ovo; sem importação.','cadeia Charizard + Ditto',BREED,6):
     breeding['4']={'nativeParent':6,'nativeDitto':132,'sourceRow':'Charizard + Ditto','incense':None}
   for pid,parent,partner in ((617,616,588),(589,588,616)):
    if parent in roster and partner in roster:
     add(pid,'Evolução','Troca dos exemplares nativos Shelmet e Karrablast; receber evolução de volta, sem transferência externa.','troca Shelmet + Karrablast',POKE+'/pokemon_evolution.csv',parent)
   # Only straightforward level-up paths, all other evolution conditions explicitly pending.
   eligible_form_pool=set(learn[group]);added=True
   while added:
    added=False
    for pid in sorted(eligible_form_pool):
     if pid in roster or pokemon[pid]['identifier'].endswith('-gmax'):continue
     ps=base_id(pid);parent_sp=ii(species[ps],'evolves_from_species_id')
     if not parent_sp:continue
     for parent in list(roster):
      if base_id(parent)!=parent_sp:continue
      r=evo_row(parent,pid,group)
      if not r or r['evolution_trigger_id']!='1' or not r['minimum_level']:continue
      complex_fields=['gender_id','location_id','held_item_id','time_of_day','known_move_id','known_move_type_id','minimum_happiness','minimum_beauty','minimum_affection','relative_physical_stats','party_species_id','party_type_id','trade_species_id','condition_expression','used_move_id','minimum_move_count']
      if any(r.get(k) not in ('',None) for k in complex_fields) or any(r.get(k)=='1' for k in ('needs_overworld_rain','turn_upside_down','needs_multiplayer','near_special_rock')):continue
      # Never allow species outside the base regional dex by inferred evolution, even if compatible.
      if ps not in {i for _,i in dex[did]}:continue
      if add_evolution(pid,parent,POKE+'/pokemon_evolution.csv','pokemon_evolution.csv id='+r['id']):added=True;break
  elif group==23:
   for i,item in enumerate(facts['lists'][game+'-evoless']):
    stage,raw=item['stage'],item['raw'];prefix=raw.split(':',1)[0]
    if stage.startswith('Post-') or (stage.startswith('Badge 8') and 'TM99 Waterfall' not in raw):continue
    if 'data)' in raw or any(s in raw for s in ['Dome Fossil','Helix Fossil','Old Amber','Root Fossil','Claw Fossil']):rejected['national-dex-ou-save-externo']+=1;continue
    ns=extract_names(raw)
    if 'One starter' in raw:ns=['Turtwig','Chimchar','Piplup']
    if 'Trade your' in raw:
     donor=resolve(raw.split('Trade your ',1)[1].split(' (')[0])
     if donor not in roster:rejected['troca-doador-não-provado']+=1;continue
    for name in ns:
     pid=resolve(name)
     if not pid:unresolved.append([i,name]);continue
     where=localized_path(prefix)
     conditions=where+'; '+stage_label(stage)
     if 'One starter' in raw:conditions+='; escolha de um inicial, mutuamente exclusiva.'
     if pid==442:conditions+='; Hallowed Tower, Odd Keystone e conversar com 32 NPCs distintos no Grand Underground.'
     if pid==446:conditions+='; árvore rara dependente do Trainer ID; não pressupor antes de Gardenia.'
     if 'Trade your' in raw:conditions+='; entregar '+display(donor)
     if 'Fossil' in raw:conditions=('Oreburgh Museum; '+('Skull Fossil' if game=='brilliant-diamond' else 'Armor Fossil')+'; Grand Underground, versão específica')
     add(pid,direct_method(prefix),conditions,'guia de progressão por captura #'+str(i+1),GUIDE+BD+game+'-evoless.html')
   # Guide including evolution supplies explicit before-champion family paths. All rows post-National excluded;
   # Weavile is the sole pre-League row before National Dex gates at badge 8.
   for i,item in enumerate(facts['lists'][game+'-only']):
    stage,raw=item['stage'],item['raw']
    if stage.startswith('Post-') or (stage.startswith('Badge 8') and 'Evolve Sneasel' not in raw and 'TM99 Waterfall' not in raw):continue
    if 'data)' in raw or any(s in raw for s in ['Dome Fossil','Helix Fossil','Old Amber','Root Fossil','Claw Fossil']):continue
    prefix=raw.split(':',1)[0]
    ns=extract_names(raw)
    if 'One starter' in raw:ns=['Turtwig','Grotle','Torterra','Chimchar','Monferno','Infernape','Piplup','Prinplup','Empoleon']
    if ns and 'Evolve ' in ns[0]:
     ns=[]  # explicit target via known item, handled below
     # Parse named precursor after Evolve, then candidate from its species family if unambiguous.
     target=raw.split('Evolve ',1)[1].split(' (')[0].split(':')[0]
     if ' into ' in target:
      ns=[target.split(' into ',1)[1].strip()]
     elif target in ('Clefairy','Pikachu','Roselia','Misdreavus','Kirlia','Togetic','Sneasel'):
      ns=[{'Clefairy':'Clefable','Pikachu':'Raichu','Roselia':'Roserade','Misdreavus':'Mismagius','Kirlia':'Gallade','Togetic':'Togekiss','Sneasel':'Weavile'}[target]]
    for name in ns:
     pid=resolve(name)
     if not pid or pid in roster:continue
     parent_sp=ii(species[base_id(pid)],'evolves_from_species_id')
     # Directly named family path only; no unknown item or outside save assumptions.
     if parent_sp and parent_sp in roster:
      r=evo_row(parent_sp,pid,group)
      if r:
       add_evolution(pid,parent_sp,GUIDE+BD+game+'-only.html','guia de progressão por evolução #'+str(i+1),'Evoluir '+display(parent_sp)+'; '+stage_label(stage)+'; '+('nível '+r['minimum_level'] if r['minimum_level'] else 'condição documentada na linha do guia')+'.')
     elif 'Breed ' in raw:
      rejected['reprodução-cadeia-pendente']+=1
   # Simple trade evolutions of native Pokémon, with return, not imported origin.
   for pid,parent in [(65,64),(68,67),(76,75),(94,93)]:
    if parent in roster:add(pid,'Evolução','Trocar exemplar nativo '+display(parent)+' com outro jogador e receber de volta; sem origem externa.','pokemon_evolution.csv; evolução por troca',POKE+'/pokemon_evolution.csv',parent)
  else:
   loc_by_name={norm(x['name']):x for x in facts['plaLocations']}
   stage_species={}
   for i,item in enumerate(facts['lists']['pla-only']):
    stage,raw=item['stage'],item['raw']
    if stage.startswith('After'):continue
    ns=extract_names(raw)
    if 'One starter' in raw:ns=['Rowlet','Dartrix','Decidueye','Cyndaquil','Quilava','Typhlosion','Oshawott','Dewott','Samurott']
    for name in ns:
     pid=resolve(name,True)
     if pid:stage_species[pid]=(i,stage,raw,name)
     elif name:unresolved.append([i,name])
   # Native forms with same species number are not additional dex entries.
   for pname,stage,idx in [
    ('Burmy (Plant)','Pre-Noble 1 (Kleavor)',20),('Wormadam (Plant)','Pre-Noble 1 (Kleavor)',51),
    ('Wormadam (Sandy)','Pre-Noble 3 (Arcanine)',51),('Wormadam (Trash)','Pre-Noble 4 (Electrode)',51),
    ('Shellos (West)','Pre-Noble 1 (Kleavor)',57),('Gastrodon (West)','Pre-Noble 1 (Kleavor)',57),
    ('Sneasel','Pre-Noble 4 (Electrode)',125),('Vulpix (Alolan)','Pre-Noble 5 (Avalugg)',140),
    ('Ninetales (Alolan)','Pre-Noble 5 (Avalugg)',140)]:
    pid=resolve(pname,True)
    if pid:stage_species[pid]=(idx,stage,'specific form',pname)
   # Distinguish direct capture from guide's family shorthand via actual base location table.
   for pid,(i,stage,raw,name) in stage_species.items():
    if pid in (489,490):continue
    loc=loc_by_name.get(norm(name)) or loc_by_name.get(norm(re.sub(r'\s*\([^)]*\)$','',name)))
    if not loc:unresolved.append([i,name,'localização não encontrada']);continue
    parts=loc['base'].split(' | ')
    direct=[x for x in parts if not x.startswith('Evolve') and x!='N/A' and ':' in x]
    if not direct and 'Space-time distortion' in loc['extra'] and 'credits' not in loc['notes'].lower():
     direct=[x for x in loc['extra'].split(' | ') if x.startswith('Space-time distortion')]
    if not direct:continue
    # Prefer non-postgame and non-evolution path from the game-specific location table.
    path=direct[0];method=direct_method(path);where=path.split(':',1)[-1].strip()
    conditions=where+'; '+stage_label(stage)
    if pid in (722,155,501):conditions+='; escolher somente um inicial.'
    if pid==442:conditions+='; concluir Request 22 com 107 wisps.'
    if pid==10103:conditions+='; Request 83, Snow-White Vulpix in the Snow.'
    if pid==412:conditions+='; outros mantos nas árvores de Crimson Mirelands e Cobalt Coastlands.'
    if pid in (422,423):conditions+='; forma West em Obsidian Fieldlands, East em Cobalt Coastlands; mesmo ID de espécie.'
    add(pid,method,conditions,'tabela de localização PLA; '+name,GUIDE+PLA+'locations.html')
   changed=True
   while changed:
    changed=False
    for pid,(i,stage,raw,name) in stage_species.items():
     if pid in roster or pid in (489,490):continue
     psp=ii(species[base_id(pid)],'evolves_from_species_id')
     if not psp:continue
     loc=loc_by_name.get(norm(name))
     if not loc or not any(x.startswith('Evolve') for x in loc['base'].split(' | ')):continue
     possible=[parent for parent in roster if base_id(parent)==psp]
     for parent in possible:
      # Hisuian and Johtonian Sneasel do not share evolutions.
      if pid==903 and pokemon[parent]['identifier']!='sneasel-hisui':continue
      if pid==461 and parent!=215:continue
      if add_evolution(pid,parent,GUIDE+PLA+'Pokedex/pla-only.html','guia de história PLA #'+str(i+1),'Evoluir '+display(parent)+' conforme requisito específico de PLA; '+stage_label(stage)+'.'):changed=True;break
   if all(p in roster for p in (418,904,458)):
    for pid,name in ((489,'Phione'),(490,'Manaphy')):
     add(pid,'Encontro especial','Request 66 após Mission 10 e Survey Rank 5; Buizel, Overqwil e Mantyke no time; atravessar arco Sand’s Reach ao anoitecer, capturar na Seaside Hollow.','Request 66: The Sea’s Legend; '+name,GUIDE+PLA+'requests.html')
   if 902 in roster and 10247 in roster and 10248 in pokemon and learn[group].get(10248):
    add(10248,'Evolução','Evoluir Basculin white-striped fêmea; requisito próprio da evolução PLA, sem transferência.','tabela de localização e forma de Basculegion',GUIDE+PLA+'locations.html',10247)
  # Source-gated move access, separate machine identity from the legacy encoded number.
  tm_swsh={0:'Wyndon',1:'Wyndon',2:'Motostoke',3:'Wyndon',4:'Wyndon',5:'Wyndon',6:'Stow-on-Side',7:'Route 4',8:'Wyndon',9:'Motostoke',43:'Route 8',45:'Route 9',46:'Hammerlocke',47:'Circhester',48:'Circhester',49:'Galar Mine 2',50:'Hammerlocke',51:'Circhester',53:'Galar Mine 2',54:'Route 3',55:'Hammerlocke',56:'Glimwood Tangle',57:'Route 2',80:'Wild Area',81:'Giant’s Seat',82:'Hulbury',84:'Rolling Fields',85:'Spikemuth',86:'Slumbering Weald',87:'Ballonlea',88:'Hammerlocke',89:'Hammerlocke',90:'Hammerlocke',91:'Hammerlocke',93:'Wyndon',98:'Route 10',99:'Hammerlocke'}
  tm_bd={1:'Oreburgh Gate',2:'Mt. Coronet',3:'Ravaged Path',5:'Route 213',7:'Route 217',25:'Lake Valor',26:'Wayward Cave',27:'Lost Tower',28:'Maniac Cave',29:'Route 211',30:'Route 210',31:'Oreburgh Gate',32:'Wayward Cave',34:'Route 215',35:'Fuego Ironworks',36:'Galactic HQ',37:'Route 212',51:'Route 210',55:'Pastoria',56:'Route 222',57:'Sunyshore',59:'Victory Road',60:'Veilstone',77:'Route 211',78:'Route 204',79:'Victory Road',80:'Mt. Coronet',81:'Route 221',82:'Eterna',84:'Route 212',85:'Hotel Grand Lake',86:'Eterna',94:'Galactic Warehouse',97:'Great Marsh',98:'Oreburgh Gate',99:'Sunyshore',100:'Route 217'}
  machine_proof={};verified_numbers=[]
  for mid,num in machines[group].items():
   kind='tr' if group==20 and num>=100 else 'tm'
   location=tm_swsh.get(num) if group==20 else tm_bd.get(num)
   if kind=='tr' and 100<=num<=199:
    source='https://bulbapedia.bulbagarden.net/wiki/Watt_Trader'
    cond_text='Watt Traders na Wild Area base; estoque rotativo diário e Watts; antes do Champion, sem DLC.'
   elif location:
    source='https://www.serebii.net/swordshield/tm.shtml' if group==20 else 'https://www.serebii.net/brilliantdiamondshiningpearl/tms.shtml'
    cond_text=location+'; alcançar o local na história antes do Champion.'
   else:continue
   machine_proof[str(mid)]={'kind':kind,'number':num-100 if kind=='tr' else num,'acquisition':{'source':source,'locator':f'{kind.upper()}{num-100 if kind=="tr" else num:02d}','conditions':cond_text}}
   if group==23:verified_numbers.append(num)
  pla_ranks={1:'false-swipe fire-fang thunder-fang ice-fang ice-ball rock-smash spikes bulldoze aerial-ace stealth-rock swift tri-attack magical-leaf ominous-wind power-shift focus-energy bulk-up calm-mind rest baby-doll-eyes',3:'fire-punch thunder-punch ice-punch drain-punch poison-jab psycho-cut zen-headbutt leech-life x-scissor rock-slide shadow-claw iron-head iron-tail mystical-fire water-pulse charge-beam energy-ball icy-wind sludge-bomb earth-power shadow-ball snarl flash-cannon dazzling-gleam',6:'giga-impact aqua-tail wild-charge high-horsepower megahorn stone-edge outrage play-rough hyper-beam flamethrower thunderbolt ice-beam psychic dark-pulse draco-meteor steel-beam volt-tackle'}
  tutor_proof={}
  if group==24:
   for rank,names_ in pla_ranks.items():
    for slug in names_.split():
     mid=next((i for i,r in moves.items() if r['identifier']==slug),None)
     if mid:tutor_proof[str(mid)]={'status':'campaign','conditions':f'Zisu, Training Grounds; Mission 5 iniciada, Survey Rank {rank}, pagar treino; Seed of Mastery separado para estilos.','source':GUIDE+PLA+'jubilife-village-shops.html'}
  egg_proof={}
  if group!=24:
   egggroups=collections.defaultdict(set)
   for e in load(csvp,'pokemon_egg_groups'):
    if e['egg_group_id'] not in ('13','15'):egggroups[int(e['species_id'])].add(e['egg_group_id'])
   # Direct male level-up donors and female native base species only: no assumptions about chained moves,
   # incense, regional form inheritance, genderless transfer, alternative starter or split hatch species.
   starter_chains={species[x]['evolution_chain_id'] for x in ([810,813,816] if group==20 else [387,390,393])}
   donors=collections.defaultdict(list)
   for father in roster:
    if father>10000 or int(species[base_id(father)]['gender_rate']) not in range(0,8) or species[base_id(father)]['evolution_chain_id'] in starter_chains:continue
    if not egggroups[base_id(father)]:continue
    for mid,method,level in learn[group][father]:
     if method==1 and level>0:donors[mid].append((father,level))
   for target in roster:
    if target>10000 or base_id(target)!=target or species[target]['evolves_from_species_id'] or species[target]['is_baby']=='1' or target in (29,32,313,314,876):continue
    if int(species[target]['gender_rate']) not in range(1,9) or not egggroups[target]:continue
    for mid,method,level in learn[group][target]:
     if method!=2:continue
     for father,lv in sorted(donors[mid],key=lambda x:x[1]):
      shared=egggroups[target]&egggroups[base_id(father)]
      if father==target or not shared:continue
      source='https://www.serebii.net/swordshield/breedingmechanics.shtml' if group==20 else 'https://diamondpearl.pokemon.com/en-us/trainersguide/fundamentals/raising/'
      egg_proof[f'{target}:{mid}']={'targetSpeciesId':target,'moveId':mid,'motherSpeciesId':target,'fatherSpeciesId':father,'sharedEggGroups':sorted(shared),'conditions':f'Fêmea nativa {display(target)}, macho nativo {display(father)} aprende por nível {lv}; cruzar no Nursery, chocar ovo; somente relação do grupo compatível, sem transferência.','source':source}
      break
  # Eligible level-up relationships only: modern Move Reminder in SwSh / original learning in PLA; BDSP retains Heart Scale caveat.
  used_moves=set();used_abilities=set();entries=[];eligible={}
  by_move_method=collections.defaultdict(set)
  for pid,proof in sorted(roster.items()):
   rel=sorted(set(x for x in learn[group][pid] if x[1] in (1,2,3,4)))
   # Never treat raw compatibility as eligibility. PLA can select learned moves freely but tutor locked separately.
   elig=[x for x in rel if x[1]==1] if group in (20,24) else [x for x in rel if x[1]==1 and x[2]>0]
   elig+= [x for x in rel if x[1]==4 and str(x[0]) in machine_proof and x not in elig]
   elig+= [x for x in rel if x[1]==3 and str(x[0]) in tutor_proof and x not in elig]
   elig+= [x for x in rel if x[1]==2 and f'{pid}:{x[0]}' in egg_proof and x not in elig]
   eligible[str(pid)]=sorted(elig);used_moves.update(x[0] for x in rel)
   ab=[] if group==24 else sorted(set(y for _,y in a_by[pid]));used_abilities.update(ab)
   entries.append([pid,pokemon[pid]['identifier'],display(pid),[t for _,t in sorted(ptypes[pid])],proof['path'],ab,rel])
  def move_row(mid):
   r=moves[mid];ty=types[int(r['type_id'])] if r['type_id'] else None
   for change in sorted(changes[mid],key=lambda x:vg_order.get(int(x['changed_in_version_group_id']),999),reverse=True):
    if vg_order.get(int(change['changed_in_version_group_id']),999)>vg_order[group] and change['type_id']:ty=types[int(change['type_id'])]
   return [mid,r['identifier'],ty,{'1':'status','2':'physical','3':'special'}[r['damage_class_id']],machines[group].get(mid,0)]
  cutoff='before-first-story-finale' if group==24 else 'before-first-champion'
  method_source='https://www.nintendo.com/au/news-and-articles/prepare-for-your-pokemon-legends-arceus-adventure-with-these-newcomer-tips/' if group==24 else ('https://www.serebii.net/swordshield/movetutors.shtml' if group==20 else 'https://diamondpearl.pokemon.com/en-au/trainersguide/fundamentals/raising/')
  data={'source':PIN,'gameVersion':game,'versionId':version,'versionGroupId':group,'versionGroup':vg,'generation':8,'cutoff':cutoff,'platform':'nintendo-switch','entries':entries,'moves':[move_row(x) for x in sorted(used_moves)],'abilities':[[x,ability[x]] for x in sorted(used_abilities)],'hmLoc':{},'rules':{'abilitySystem':'none' if group==24 else 'normal-slots-only','fieldSystem':'poketch' if group==23 else ('legends-arceus' if group==24 else 'none'),'excludedMachineNumbers':[],'hasAbilities':group!=24,'hasBreeding':group!=24,'hasHeldItems':group!=24,'hasConventionalTurns':group!=24,'fieldMovesRequireMoveSlot':False},'sources':{'pokeapi':POKE,'official':PLA_OFF if group==24 else BD_OFF if group==23 else SWSH,'acquisitionGuide':GUIDE+(PLA+'locations.html' if group==24 else BD+game+'-only.html') if group!=20 else POKE+'/encounters.csv','weather':WEATHER if group==20 else None,'breeding':BREED if breeding else None,'machines':None},'versionDex':{'scope':'regional','speciesIds':[i for _,i in sorted(dex[did])],'source':POKE+'/pokemon_dex_numbers.csv','pokedexIds':[did]},'formSpeciesIds':form_map,'acquisitionEvidence':evidence,'eligibleMoveRelations':eligible,'methodEvidence':{'level-up':{'status':'campaign','source':method_source,'conditions':'Aprendizado por nível exclusivamente; não implica acesso via tutor ou máquina. Verificar requisitos específicos de rememoração, treinamento e evolução.'}},'machineAccess':{'verifiedNumbers':[],'source':POKE+'/machines.csv','scope':cutoff},'contentScope':{'includedDlc':[],'excludeNationalDexRequired':group==23,'excludeExternalSave':True,'excludeTransfers':True,'excludeEvents':True,'excludePostgame':True,'partial':True},'tutorAccess':{'scope':cutoff,'source':None,'verifiedMoveIds':[],'evidence':{}}}
  if machine_proof:
   data['moveMachines']=machine_proof
   data['machineAccess']={'verifiedNumbers':sorted(verified_numbers),'source':'https://www.serebii.net/brilliantdiamondshiningpearl/tms.shtml' if group==23 else 'https://www.serebii.net/swordshield/tm.shtml','scope':cutoff,'evidence':{str(v['number']):{'status':'campaign','source':v['acquisition']['source'],'conditions':v['acquisition']['conditions']} for v in machine_proof.values() if v['kind']=='tm'}}
   data['sources']['machines']=data['machineAccess']['source']
  if tutor_proof:data['tutorAccess']={'scope':cutoff,'source':GUIDE+PLA+'jubilife-village-shops.html','verifiedMoveIds':sorted(map(int,tutor_proof)),'evidence':tutor_proof}
  if egg_proof:
   data['eggAccess']={'scope':cutoff,'source':next(iter(egg_proof.values()))['source'],'status':'partial','evidence':egg_proof}
   data['sources']['breeding']=data['eggAccess']['source']
  if breeding:data['breedingProofs']=breeding
  if group==24:
   data['adapterKind']='legends-arceus'
   data['specialAdapterProof']={'source':PLA_OFF,'locator':'Gameplay — battle styles and research','conditions':'Antes dos créditos da Mission 18; Agile/Strong styles, ordem de ação variável, sem habilidades, criação ou itens equipados. Adaptador especial sujeito à revisão; não ativar como batalha convencional.'}
  (out/(game+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
  audit={'game':game,'versionId':version,'versionGroupId':group,'pokedexId':did,'regionalCount':len(dex[did]),'variants':len(entries),'species':len({base_id(x[0]) for x in entries}),'eligibility':'partial','rawEncounters':len(encounters[version]),'excludedFacts':dict(rejected),'unresolvedGuideRows':unresolved,'eligibleMoveRelations':sum(map(len,eligible.values())),'missingRegionalSpecies':sorted(set(i for _,i in dex[did])-set(base_id(x[0]) for x in entries)),'sourcePins':{'pokeapi':PIN,'guide':'f6cfe6dd9ab1508a03fbd4ec4325f66f0daccd2d'},'knownGaps':['unverified machine/tutor subsets remain compatibility-only','indirect egg chains and hidden abilities pending','form and evolution item conditional edges pending','no blanket regional eligibility','DLC and postgame excluded; not audited'] }
  (out/(game+'-audit.json')).write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n');print(game,audit['species'],audit['variants'],audit['eligibleMoveRelations'],len(unresolved))
 # Separate base-vs-DLC table counts; not activate DLC.
 (out/'swsh-dlc-audit.json').write_text(json.dumps({'source':POKE+'/encounters.csv','excludedFromBase':{str(v):{'rows':len(encounters[v]),'pokemonIds':len(set(r['pokemon_id'] for r in encounters[v]))} for v in [35,36,50,51]},'status':'not-activated; separate scopes required'},indent=2)+'\n')
if __name__=='__main__':main()
