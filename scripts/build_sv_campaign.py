#!/usr/bin/env python3
"""Scarlet/Violet base first-story-finale. PKHeX binary legality slots + version/progression crosschecks; fail closed."""
import csv,json,collections,struct,pathlib,re,hashlib,lxml.html
D=pathlib.Path(__file__).parent;S=D/'sources';O=D/'output';C=pathlib.Path('/tmp/dexu-sinnoh/csv');C7=pathlib.Path('/tmp/dexu-gen7/csv')
PIN='acf7a9d3a061c6865648e8dc6ce970ae664962fc'; KPIN='64cacb530903be80f5048c866e042cd58bc814ba'
BASE=f'https://github.com/PokeAPI/pokeapi/tree/{PIN}/data/v2/csv'; KBASE=f'https://github.com/kwsch/PKHeX/blob/{KPIN}/PKHeX.Core'
WILD=KBASE+'/Resources/legality/wild/Gen9/encounter_wild_paldea.pkl'
STATIC=KBASE+'/Legality/Encounters/Data/Gen9/Encounters9.cs'
EXCL='https://www.serebii.net/scarletviolet/exclusives.shtml';TRADE='https://www.serebii.net/scarletviolet/ingametrades.shtml';GIFT='https://www.serebii.net/scarletviolet/giftpokemon.shtml';FORM='https://www.serebii.net/scarletviolet/formchange.shtml';TMURL='https://www.serebii.net/scarletviolet/tm.shtml';ITEMS='https://www.serebii.net/scarletviolet/items.shtml'
def read(n):
 f=C/f'{n}.csv'
 return list(csv.DictReader(open(f if f.exists() else C7/f'{n}.csv')))
def ix(n):return {r['id']:r for r in read(n)}
def save(n,x): (O/n).write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n')
pk=ix('pokemon');sp=ix('pokemon_species');fo=ix('pokemon_forms');mv=ix('moves');it=ix('items');ty=ix('types');ab=ix('abilities');cat=ix('move_damage_classes');loc=ix('locations')
names={r['pokemon_species_id']:r['name'] for r in read('pokemon_species_names') if r['local_language_id']=='9'}
def bp(p):return int(pk[str(p)]['species_id'])
def label(s):return s.replace('-',' ').title()
ls=collections.defaultdict(set)
for r in read('pokemon_moves'):
 if r['version_group_id']=='25' and int(mv[r['move_id']]['generation_id'])<=9:ls[int(r['pokemon_id'])].add((int(r['move_id']),int(r['pokemon_move_method_id']),int(r['level'])))
curT=collections.defaultdict(dict);curA=collections.defaultdict(dict);curS=collections.defaultdict(dict)
for r in read('pokemon_types'):curT[int(r['pokemon_id'])][int(r['slot'])]=ty[r['type_id']]['identifier']
for r in read('pokemon_abilities'):
 if r['ability_id']:curA[int(r['pokemon_id'])][int(r['slot'])]=(int(r['ability_id']),r['is_hidden']=='1')
for r in read('pokemon_stats'):curS[int(r['pokemon_id'])][int(r['stat_id'])]=(int(r['base_stat']),int(r['effort']))
regional=sorted((int(r['pokedex_number']),int(r['species_id'])) for r in read('pokemon_dex_numbers') if r['pokedex_id']=='31')
R={i for _,i in regional}
eg=collections.defaultdict(set)
for r in read('pokemon_egg_groups'):eg[int(r['species_id'])].add(r['egg_group_id'])
machine={int(r['move_id']):int(r['machine_number']) for r in read('machines') if r['version_group_id']=='25' and int(r['machine_number'])<=171}
ev=collections.defaultdict(list)
for r in read('pokemon_evolution'):
 if int(r['version_group_id'])<=25 and r['version_group_id'] not in ('28','29'):ev[int(r['evolved_species_id'])].append(r)
# Version exclusive base species, from version-specific list (not DLC additions).
SL={246,247,248,425,426,434,435,633,634,635,690,691,765,874,936,984,985,986,987,988,989,1005,1007}
VL={200,429,316,317,371,372,373,692,693,885,886,887,766,875,937,990,991,992,993,994,995,1006,1008}
# PKHeX game form indices, verified against PokeAPI species/form identities.
F={(128,1):10250,(128,2):10251,(128,3):10252,(194,1):10253,(550,1):10016,(741,1):10123,(741,2):10124,(741,3):10125,(744,1):10151,(745,1):10126,(745,2):10152,(849,1):10184,(876,1):10186,(916,1):10254,(931,1):10260,(931,2):10261,(931,3):10262,(978,1):10258,(978,2):10259}
COSMETIC={585,586,669,670,671,664,665,666,854,855,422,423}
def mapped(s,f):
 if not f:return s
 if (s,f) in F:return F[s,f]
 if s in COSMETIC:return s  # same stats/types, label cosmetic form evidence, not separate variant
 return None
# Localities from PKHeX localized table. 110+ Area Zero/DLC excluded unless proven specific.
locations=(S/'text_sv_00000_en.txt').read_text().splitlines()
z=(S/'encounter_wild_paldea.pkl').read_bytes(); count=struct.unpack_from('<H',z,2)[0]
assert z[:2]==b'sv';offs=struct.unpack_from('<'+'I'*(count+1),z,4)
assert offs[-1]==len(z)
raw=[]
for j in range(count):
 d=z[offs[j]:offs[j+1]]
 assert (len(d)-4)%8==0
 place=d[0];actual=d[2] or place
 for i in range(4,len(d),8):
  s,f,gender,lo,hi,time,weather=struct.unpack_from('<H6B',d,i)
  raw.append({'species':s,'form':f,'gender':gender,'min':lo,'max':hi,'timeFlags':time,'weatherFlags':weather,'location':place,'actualLocation':actual,'group':j,'slot':(i-4)//8,'offset':offs[j]+i})
# Positive physical-copy Paldea locations. Other regions removed; no crafting recipe-only promotion.
html=(S/'scarletviolet-tm.html').read_text(encoding='latin1');tm={}
mm=list(re.finditer(r'\bTM(\d{3})\s*</td>',html))
for i,x in enumerate(mm):
 n=int(x.group(1))
 if n>171:continue
 b=html[x.end():mm[i+1].start() if i+1<len(mm) else len(html)]
 q=b.split('Location:')[-1].split('</td>')[0]
 doc=lxml.html.fragment_fromstring(q,create_parent=True)
 places=[a.text_content().strip() for a in doc.xpath('.//a') if '/pokearth/paldea/' in a.get('href','') and 'areazero' not in a.get('href','')]
 if places:tm[n]=places
# Physical gift Tera Blast after fifth Gym also documented; one-use, may craft extras separately.
tm[171]=['Geeta após 5 insígnias e batalha com Nemona']+tm.get(171,[])
# Proof items known positively, not all evolutionary items.
ITEMOK={x:'Delibird Presents / Paldea' for x in ['fire-stone','water-stone','thunder-stone','leaf-stone','sweet-apple','tart-apple','metal-coat','kings-rock']}
ITEMOK.update({'ice-stone':'Glaseado Mountain','moon-stone':'South Province Area Three','sun-stone':'Artazon Gym challenge','shiny-stone':'South Province Area Six','dusk-stone':'Montenevera','dawn-stone':'West Province Area Three','oval-stone':'Levincia','razor-claw':'Delibird Presents / Mesagoza after badges'})
# direct static starters, treasures, Gimmighoul, former Titans, accepted native gift/transfer-free trade.
ST=[(906,5,80,'Escolha exclusiva de inicial'),(909,5,80,'Escolha exclusiva de inicial'),(912,5,80,'Escolha exclusiva de inicial'),(1001,60,6,'Wo-Chien: remover 8 stakes roxas e abrir Grasswither Shrine'),(1002,60,22,'Chien-Pao: remover 8 stakes amarelas e abrir Icerend Shrine'),(1003,60,109,'Ting-Lu: remover 8 stakes verdes e abrir Groundblight Shrine'),(1004,60,48,'Chi-Yu: remover 8 stakes azuis e abrir Firescourge Shrine'),(999,5,6,'Gimmighoul Chest Form, encontro fixo'),(950,16,20,'Após derrotar o Titan Klawf'),(962,20,22,'Após derrotar o Titan Bombirdier'),(968,29,32,'Após derrotar o Titan Orthworm'),(978,57,40,'Após derrotar o Titan False Dragon')]
def build(game,vid):
 scar=game=='scarlet';forbid=VL if scar else SL
 native={};proofs=collections.defaultdict(list);pending=collections.Counter();excluded=collections.defaultdict(list)
 def allowed(s,p):
  return s not in forbid and not (p==10251 and not scar) and not(p==10252 and scar)
 def admit(p,method,cond,source,row,parent=None,detail=None):
  s=bp(p)
  if p not in ls or not ls[p] or not allowed(s,p):return False
  if s not in R and p not in (10161,863):return False
  proof={'source':source,'locator':row,'method':method,'conditions':cond,'parentId':parent}
  if detail:proof['raw']=detail
  proofs[str(p)].append(proof)
  if p in native:return False
  native[p]=[method,cond,row]+([parent] if parent else [])
  return True
 for r in raw:
  s=r['species'];f=r['form'];p=mapped(s,f);l=r['location'];a=r['actualLocation']
  reason=None
  if l>109 or a>109 or l in (50,52,54) or a in (50,52,54):reason='Area Zero/DLC/stage unresolved'
  elif s not in R:reason='outside base Paldea Dex'
  elif not p:reason='form unresolved'
  elif not allowed(s,p):reason='counterpart exclusive'
  elif s==128 and f==0:reason='Kanto Tauros not native'
  elif s==194 and f==0:reason='Johto Wooper only via NPC'
  elif s in (664,665,666) and f not in (0,30):reason='external postcard cosmetic form'
  if reason:pending[reason]+=1;excluded[str(s)].append([r['group'],r['slot'],reason]);continue
  cond=f'{locations[a]}; nível {r["min"]}–{r["max"]}; encontros visíveis de Paldea, acesso conforme progresso/ride; flags tempo={r["timeFlags"]}, clima={r["weatherFlags"]}'
  if s in (664,665,666):cond+='; padrão Fancy local; não usar postal de Pokémon GO'
  if p in (10251,10252):cond+='; variante exclusiva desta versão'
  admit(p,'Encontro selvagem',cond,WILD,f'area:{r["group"]}:slot:{r["slot"]}:byte:{r["offset"]}',detail=r)
 for p,l,a,c in ST+([(984,45,24,'Após derrotar o Great Tusk Titan')] if scar else [(990,45,24,'Após derrotar o Iron Treads Titan')]):
  if p in forbid:continue
  admit(p,'Presente' if p in (906,909,912) else 'Encontro fixo',f'{locations[a]}; nível {l}; {c}',STATIC,f'Encounters9.cs:species={p}:level={l}:location={a}')
 # Galarian Meowth native teacher gift and two in-game trades. Parent is donor, not evolution.
 admit(10161,'Presente','Academia; concluir aulas de idiomas e amizade com Salvatore, antes da conclusão da história',GIFT,'Encounters9.cs:StaticSL/VL:Meowth-2')
 if 10253 in native:admit(194,'Troca NPC','Cascarrafa: entregar Wooper de Paldea nativo, receber Wooper de Johto',TRADE,'Encounters9.cs:TradeGift_SV:index0',10253)
 if 871 in native:admit(94,'Troca NPC','Levincia: entregar Pincurchin nativo; Haunter recebido evolui na troca, sem Everstone',TRADE,'Encounters9.cs:TradeGift_SV:index1',871)
 # Evolutions; explicit condition and compatible historical form, never automatically promote new DLC evolutions.
 targetby=collections.defaultdict(list)
 for p in ls:
  s=bp(p)
  if s in R or p==863:targetby[s].append(p)
 ALTERNATES={10254,10126,10152,10184,10257,10255,10253,10161,10016,10186,10250,10251,10252,10123,10124,10125,10258,10259,10260,10261,10262}
 def evo_desc(p,t,r):
  ps=bp(p);ts=bp(t);tr=int(r['evolution_trigger_id']);conds=[]
  if not allowed(ts,t) or t in (1007,1008,1017,1024,1025) or ts in (245,243,244):return None
  if t!=ts and t not in ALTERNATES:return None
  if r.get('required_pokemon_form_id') and int(fo.get(r['required_pokemon_form_id'],{}).get('pokemon_id',p))!=p:return None
  if r.get('evolved_pokemon_form_id') and int(fo.get(r['evolved_pokemon_form_id'],{}).get('pokemon_id',t))!=t:return None
  if ps==194 and ((p==194 and ts!=195) or (p==10253 and ts!=980)):return None
  if ps==52 and ((p==10161 and ts!=863) or (p==52 and ts!=53)):return None
  if ts in (936,937):
   if (scar and ts!=936) or (not scar and ts!=937):return None
   return ('Trocar 10 Bronzor Fragments por Auspicious Armor em Zapapico, usar em Charcadet' if scar else 'Trocar 10 Sinistea Chips por Malicious Armor em Zapapico, usar em Charcadet')
  if ts==1000:return 'Coletar 999 Gimmighoul Coins nativas, subir um nível'
  if ts==979:return 'Usar Rage Fist 20 vezes em batalha e subir um nível (Primeape)'
  if ts==983:return "Derrotar 3 Bisharp líderes segurando Leader's Crest, subir um nível com Bisharp"
  if ts in (923,947,954):return "Caminhar 1000 passos em Let's Go mode com o exemplar fora da Poké Ball, depois subir um nível"
  if ts==964:return 'Subir Finizen a partir do nível 38 em Union Circle; evoluir o mesmo exemplar nativo, não capturar espécies do outro jogo'
  if ts==982:return 'Subir nível conhecendo Hyper Drill; forma de três segmentos é rara e depende do exemplar'
  if ts==925:return 'Tandemaus evolui a partir do nível 25; família de três rara, depende do exemplar'
  if ts in (842,841):return ('Sweet Apple' if ts==842 else 'Tart Apple')+' de Delibird Presents após 3 insígnias'
  if ts==745:
   if t==10152 and p!=10151:return None
   if p==10151 and t!=10152:return None
   if t==10152:return 'Rockruff Own Tempo, nível 25 no crepúsculo'
   return 'Rockruff nível 25 de dia' if t==745 else 'Rockruff nível 25 à noite'
  if ts==916:
   return 'Nível 18; sexo fêmea' if t==10254 else 'Nível 18; sexo macho'
  if ts==849:return 'Nível 30; natureza determina forma Amped/Low Key'
  if tr not in (1,2,3,4) or r.get('trade_species_id') or r.get('location_id') or r.get('minimum_beauty') or r.get('minimum_affection') or r.get('condition_expression') or r.get('needs_multiplayer')=='1' or r.get('party_type_id'):return None
  if r.get('trigger_item_id') or r.get('held_item_id'):
   item=it[r['trigger_item_id'] or r['held_item_id']]['identifier'];where=ITEMOK.get(item)
   if not where:return None
   conds.append(label(item)+' — '+where)
  if r['minimum_level']:conds.append('nível '+r['minimum_level'])
  if r['minimum_happiness']:conds.append('amizade mínima '+r['minimum_happiness'])
  if r['time_of_day']:conds.append(r['time_of_day'])
  if r['gender_id']:conds.append('fêmea' if r['gender_id']=='1' else 'macho')
  if r['known_move_id']:
   if not any(m==int(r['known_move_id']) and k==1 for m,k,l in ls[p]):return None
   conds.append('conhecer '+label(mv[r['known_move_id']]['identifier']))
  if r['known_move_type_id']:
   if not any(mv[str(m)]['type_id']==r['known_move_type_id'] and k==1 for m,k,l in ls[p]):return None
   conds.append('golpe do tipo '+ty[r['known_move_type_id']]['identifier'])
  if r['relative_physical_stats']:conds.append('Ataque '+{'1':'>','0':'=','-1':'<'}[r['relative_physical_stats']]+' Defesa')
  if r.get('party_species_id'):
   if not any(bp(q)==int(r['party_species_id']) for q in native):return None
   conds.append('ter '+names[r['party_species_id']]+' nativo na equipe')
  if r.get('needs_overworld_rain')=='1':conds.append('chuva no mapa')
  if r.get('turn_upside_down')=='1':conds.append('inverter console ao subir nível')
  if tr==2:conds.append('trocar e receber o mesmo exemplar nativo de volta')
  if tr==4:conds.append('espaço livre e Poké Ball ao evoluir Nincada')
  if tr==3 and not r['trigger_item_id']:return None
  return '; '.join(conds) or ('subir nível' if tr==1 else None)
 for _ in range(15):
  n=len(native)
  for p in list(native):
   ps=bp(p)
   for ts,rr in ev.items():
    if int(sp[str(ts)]['evolves_from_species_id'] or 0)!=ps:continue
    for t in targetby[ts]:
     if t in native or (t!=ts and t not in ALTERNATES):continue
     for r in sorted(rr,key=lambda r:int(r['version_group_id']),reverse=True):
      c=evo_desc(p,t,r)
      if c:
       admit(t,'Evolução',c,BASE+'/pokemon_evolution.csv','evolution:'+r['id'],p);break
  if len(native)==n:break
 # Repeat only where evolution source shows actual pregame conditional path not inferred from regional membership.
 entries=[];stats={};moveset=set();abset=set();proofmoves={};hidden={};eggproof={}
 for p in sorted(native,key=lambda x:(bp(x),x)):
  b=bp(p);r=pk[str(p)];name=names[str(b)]+(' · '+label(r['identifier'][len(pk[str(b)]['identifier']):].strip('-')) if p!=b and r['identifier'].startswith(pk[str(b)]['identifier']+'-') else '')
  t=[v for _,v in sorted(curT[p].items())]
  abilities=sorted(set(k for k,h in curA[p].values() if not h and int(ab[str(k)]['generation_id'])<=9))
  hidden[str(p)]=sorted(set(k for k,h in curA[p].values() if h))
  stats[str(p)]={'baseStats':[curS[p][k][0] for k in range(1,7)],'evYield':[curS[p][k][1] for k in range(1,7)]}
  rel=sorted(ls[p]);eligible=[]
  for m,k,l in rel:
   moveset.add(m)
   if k==1 or (k==4 and machine.get(m) in tm):eligible.append([m,k,l])
  proofmoves[str(p)]=eligible;abset.update(abilities)
  entries.append([p,r['identifier'],name,t,native[p],abilities,[list(x) for x in rel]])
 # For individual egg moves, Mirror Herb transfer does not require breeding or compatibility.
 # Source of Mirror Herb and donor's direct source, empty move slot at picnic; not transfer/save import.
 mirror='https://bulbapedia.bulbagarden.net/wiki/Mirror_Herb'
 for e in entries:
  p=e[0]
  for m,k,l in e[6]:
   if k!=2:continue
   donor=next((q for q in native if q!=p and any(a[0]==m and a[1] in (1,4) for a in proofmoves[str(q)])),None)
   if donor is None:continue
   # preserve separate proof; current adapter expects egg mother/father, Mirror Herb not breeding.
   eggproof[str(p)+':'+str(m)]={'targetVariantId':p,'donorVariantId':donor,'moveId':m,'method':'mirror-herb-picnic','source':mirror,'conditions':'Mirror Herb comprado em Cascarrafa Delibird Presents; alvo com slot vazio, picnic com doador nativo que conhece golpe, sem exigência de sexo/grupo'}
 mrows=[]
 for m in sorted(moveset):
  r=mv[str(m)];slug=r['identifier'];typ=ty[r['type_id']]['identifier']
  if typ in ('unknown','shadow') or slug in ['tera-blast','revelation-dance','weather-ball','judgment','multi-attack','terrain-pulse','nature-power','metronome','copycat','mimic']:typ=None
  mrows.append([m,slug,typ,cat[r['damage_class_id']]['identifier'],machine.get(m,0)])
 cutoff='before-first-story-finale'
 source={'pokeapi':BASE,'machines':TMURL,'gift':GIFT,'npcTrades':TRADE,'items':ITEMS,'encounters':WILD,'versionExclusives':EXCL,'static':STATIC,'forms':FORM,'breeding':'https://www.serebii.net/scarletviolet/picnic.shtml','stats':BASE+'/pokemon_stats.csv'}
 p={'source':PIN,'gameVersion':game,'versionId':vid,'versionGroupId':25,'versionGroup':'scarlet-violet','generation':9,'cutoff':cutoff,'platform':'Nintendo Switch','releaseJapan':'2022-11-18','entries':entries,'moves':mrows,'abilities':[[i,ab[str(i)]['identifier']] for i in sorted(abset)],'hmLoc':{},'rules':{'abilitySystem':'normal-slots-only','hasHeldItems':True,'hasBreeding':True,'hasAbilities':True,'statSystem':'IV/EV','damageCategory':'per-move','fieldSystem':'Koraidon/Miraidon ride traversal (not battle/hm slots)','excludedMachineNumbers':sorted(set(range(1,172))-set(tm)),'learnsetsAreCompatibilityOnly':True,'coverageStatus':'partial-audited'},'sources':source,'contentScope':{'includedDlc':[]},'formSpeciesIds':{str(e[0]):bp(e[0]) for e in entries if e[0]>10000},'versionDex':{'scope':'regional','speciesIds':[i for _,i in regional],'pokedexIds':[31],'source':BASE+'/pokemon_dex_numbers.csv'},'nationalDex':{'scope':'national-reference','speciesIds':list(range(1,1026)),'notNativeAvailability':True,'source':BASE+'/pokemon_dex_numbers.csv'},'speciesStats':stats,'eligibleMoveRelations':proofmoves,'methodEvidence':{'level-up':{'status':'campaign','source':BASE+'/pokemon_moves.csv','conditions':'Treinar ou reaprender pelo menu de movimentos sem custo; relações do grupo 25 base.'}},'machineAccess':{'verifiedNumbers':sorted(tm),'source':TMURL,'scope':cutoff,'evidence':{str(k):v for k,v in tm.items()}},'eggAccess':{'scope':cutoff,'source':mirror,'status':'pending-adapter','evidence':{}},'tutorAccess':{'scope':cutoff,'source':None,'verifiedMoveIds':[],'evidence':{}},'mechanicsEvidence':{'tera':{'supported':True,'source':'https://scarletviolet.pokemon.com/en-us/news/terastal_phenomenon/','orb':'Tera Orb from Nemona at Mesagoza','notSeparateSpecies':True,'activation':'Tera type and Tera Blast effective type conditional; no Stellar DLC'},'ride':'Koraidon/Miraidon initially mount only; battle unlocked during final story encounter, no team before cutoff','picnic':'Mirror Herb direct transfer proof sidecar; not promoted through egg adapter'},'exclusiveChoiceGroups':[[906,909,912]],'acquisitionEvidence':{str(e[0]):proofs[str(e[0])][0] for e in entries}}
 a={'version':game,'cutoff':cutoff,'pkhexRevision':KPIN,'rawWildRows':len(raw),'nativeVariants':len(entries),'nativeSpecies':len(set(bp(e[0]) for e in entries)),'regionalSpecies':len(regional),'rawRejected':dict(pending),'excludedRaw':excluded,'chosenProofs':{str(e[0]):proofs[str(e[0])][0] for e in entries},'mirrorHerbProofsPendingAdapter':eggproof,'hiddenAbilitiesNotEnabled':hidden,'remaining':'Area Zero story encounters not individually stage verified; no Paradox (except former Titans), raids/fixed Tera not fully decoded, item evolution conditions not reviewed excluded; hidden abilities and special Mirror Herb method need adapter; no DLC'}
 save(game+'.json',p);save(game+'-audit.json',a);print(game,len(entries),a['nativeSpecies'],len(tm),sum(map(len,proofmoves.values())),len(eggproof),flush=True)
for g,v in [('scarlet',40),('violet',41)]:build(g,v)
