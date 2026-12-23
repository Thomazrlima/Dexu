from pathlib import Path
from collections import defaultdict,Counter
import csv,json,struct,re,hashlib
from lxml import html
R=Path('/tmp/dexu-za');S=R/'source';C=Path('/tmp/dexu-sinnoh/csv');OUT=R/'output';OUT.mkdir(exist_ok=True)
REV='acf7a9d3a061c6865648e8dc6ce970ae664962fc';PK='64cacb530903be80f5048c866e042cd58bc814ba';P='https://github.com/PokeAPI/pokeapi/tree/'+REV+'/data/v2/csv';H='https://github.com/kwsch/PKHeX/blob/'+PK+'/PKHeX.Core/';G='https://www.serebii.net/legendsz-a/';O='https://legends.pokemon.com/en-us/gameplay';B='https://bulbapedia.bulbagarden.net/wiki/Research_request';T='normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split()
def rows(n):
 return list(csv.DictReader((C/(n+'.csv')).open()))
def idx(n):return {int(x['id']):x for x in rows(n)}
sp=idx('pokemon_species');pk=idx('pokemon');moves=idx('moves');items=idx('items');types=idx('types')
forms={int(x['id']):x for x in csv.DictReader(open('/tmp/dexu-gen6/csv/pokemon_forms.csv'))}
names={int(x['pokemon_species_id']):x['name'] for x in rows('pokemon_species_names') if x['local_language_id']=='9'}
dex=sorted((int(x['pokedex_number']),int(x['species_id'])) for x in rows('pokemon_dex_numbers') if x['pokedex_id']=='34');vd={i for n,i in dex};fmap=defaultdict(list)
for f in forms.values():
 pid=int(f['pokemon_id'])
 if pid in pk and int(pk[pid]['species_id']) in vd and int(f['introduced_in_version_group_id'] or 999)<=30:fmap[int(pk[pid]['species_id'])].append(f)
def base(i):return int(pk[i]['species_id'])
def pname(i):return names[base(i)] if i==base(i) else names[base(i)]+' ('+pk[i]['identifier'].removeprefix(sp[base(i)]['identifier']+'-').replace('-',' ').title()+')'
def fp(spid,fi):
 if not fi:return spid
 # Cosmetic species forms have same pokemon ID; exact count retained separately.
 matches=[int(f['pokemon_id']) for f in fmap[spid] if int(f['form_order'])-1==fi and f['is_battle_only']=='0']
 return matches[0] if len(set(matches))==1 else spid
dat=(S/'personal_za').read_bytes()
def info(i):
 s=base(i);b=dat[s*80:(s+1)*80];f=0
 if i!=s:
  fs=[x for x in fmap[s] if int(x['pokemon_id'])==i]
  if not fs:return None
  f=int(fs[0]['form_order'])-1;offs=struct.unpack_from('<H',b,24)[0];cnt=b[26]
  if not offs or f>=cnt:return None
  b=dat[(offs+f-1)*80:(offs+f)*80]
 if not b[28] or not 0<struct.unpack_from('<H',b,30)[0]<=232:return None
 ev=struct.unpack_from('<H',b,10)[0]
 return dict(types=list(dict.fromkeys([T[b[6]],T[b[7]]])),baseStats=[b[k] for k in (0,1,2,4,5,3)],evYield=[(ev>>(k*2))&3 for k in (0,1,2,4,5,3)],gender=b[12],dex=struct.unpack_from('<H',b,30)[0],tm=[n for n in range(1,108) if b[44+(n-1)//8]&(1<<((n-1)%8))])
# Base forms, permanent variants only; every form present in local Dex checked against personal table.
stats={}
for i,p in pk.items():
 if base(i) not in vd:continue
 if i!=base(i) and i not in {10025,10027,10028,10029,10030,10031,10032,10061,10100,10164,10165,10172,10180}:continue
 if i!=base(i) and not any(int(f['pokemon_id'])==i and f['is_battle_only']=='0' and f['is_mega']=='0' for f in fmap[base(i)]):continue
 a=info(i)
 if a:stats[i]=a
# Raw exact native slot evidence and mission gates.
def trs(p):
 return [[' '.join(t.text_content().split()) for t in r.xpath('./td')] for r in html.parse(str(p)).xpath('//tr')]
zones={int(re.search(r'\d+',x[1])[0]):int(re.search(r'\d+',x[2])[0]) for x in trs(S/'wildzones.html') if len(x)>2 and re.fullmatch(r'Wild Zone \d+',x[1]) and 'Begin Main Mission' in x[2]}
namesloc=(S/'text_za_00000_en.txt').read_text(encoding='utf-8-sig').splitlines();b=(S/'encounter_za.pkl').read_bytes();n=struct.unpack_from('<H',b,2)[0];offs=struct.unpack_from('<'+'H'*(n+1),b,4)
pre={};post={};proof={};pathall=defaultdict(list);cosmetics=defaultdict(set);exclude=[]
def put(i,method,desc,locator,src,stage='campaign',parent=None):
 if i not in stats:return False
 dst=pre if stage=='campaign' else post
 if i in pre or i in dst:return False
 if stage=='campaign':post.pop(i,None)
 dst[i]=[method,desc,locator]+([parent] if parent is not None else [])
 proof[str(i)]={'source':src,'locator':locator,'conditions':desc}
 return True
for j in range(n):
 d=b[offs[j]:offs[j+1]];l=struct.unpack_from('<H',d)[0];loc=namesloc[l]
 for k in range(4,len(d),8):
  s,f,g,lo,hi,a,sh=struct.unpack_from('<H6B',d,k)
  i=fp(s,f) if s in vd else s
  locid=f'area{j}:slot{(k-4)//8}:loc{l}:form{f}'
  if s not in vd or i not in stats:exclude.append([s,f,l,'not base Lumiose Dex / unverified form']);continue
  m=re.fullmatch(r'Wild Zone (\d+)',loc);stage='postgame' if l==212 else 'campaign';gate=('Main Mission '+str(zones[int(m[1])])) if m else 'progressão de acesso de Lumiose / distrito; Labs/Sewers durante história'
  desc=f'{loc}, nível {lo}–{hi}; {gate}; '+('Alpha possível' if a else 'selvagem')+'; '+('após final' if stage=='postgame' else 'antes do final da história')
  pathall[i].append({'source':H+'Resources/legality/wild/Gen9/encounter_za.pkl','locator':locid,'stage':stage,'conditions':desc,'species':s,'form':f,'alpha':bool(a),'shinyRule':sh})
  cosmetics[s].add(f)
# Prefer explicit zone gate to city where exact gate not encoded.
for i,ps in pathall.items():
 for a in sorted(ps,key=lambda x:(x['stage']!='campaign',not x['conditions'].startswith('Wild Zone'),x['conditions'])):
  put(i,'Encontro selvagem',a['conditions'],a['locator'],a['source'],a['stage'])
# Starter and gifts are explicit PKHeX encounter table, stage from gift guide.
gift=[
 (152,'Main Mission 1: escolha de um inicial', 'Z-A Starters'),(158,'Main Mission 1: escolha de um inicial','Z-A Starters'),(498,'Main Mission 1: escolha de um inicial','Z-A Starters'),
 (1,'Side Mission 22, após missão 8: escolha exclusiva de Kantō','Kanto Starters'),(4,'Side Mission 22, após missão 8: escolha exclusiva de Kantō','Kanto Starters'),(7,'Side Mission 22, após missão 8: escolha exclusiva de Kantō','Kanto Starters'),
 (650,'Side Mission 7: A Feisty Chespin, presente de Kalos','Kalos Starters'),(653,'Side Mission 8: Get Well, Fennekin','Kalos Starters'),(656,'Side Mission 9: A Challenge from Froakie, presente de Kalos','Kalos Starters'),
 (10180,'Side Mission 72: encontrar Galarian Stunfisk em Wild Zone 11; desbloqueia missão 24','Side Missions: Stunfisk-1'),
 (359,'Main Mission: Rogue Mega Absol, presente ao obter Mega Ring','Rogue Mega Absol'),
 (142,'Fossil restoration: Old Amber, Side Mission 27 (Main Mission 10), laboratório, pode repetir','Fossils'),(696,'Fossil restoration: Jaw Fossil, Side Mission 27 (Main Mission 10), laboratório','Fossils'),(698,'Fossil restoration: Sail Fossil, Side Mission 27 (Main Mission 10), laboratório','Fossils'),
 (10164,'NPC trade Side Mission 39: Slowpoke for Slowpoke; missão 14; entregar Slowpoke nativo','Trades: Slowpoke-1')]
for i,desc,loc in gift:put(i,'Troca NPC' if i==10164 else 'Fóssil' if i in (142,696,698) else 'Presente',desc,loc,H+'Legality/Encounters/Data/Gen9/Encounters9a.cs')
# Postgame-only base-game quests; no events or external-origin trades.
for i,desc in [(716,'Main Mission 40; Xerneas'),(717,'Main Mission 41; Yveltal'),(718,'Main Mission 42; Zygarde'),(10061,'Hotel Z: presente após final da história; Eternal Flower Floette'),(10100,'Side Mission 108: início missão 38 após confronto final; Raichu de Alola via troca nativa')]:
 put(i,'Pós-game',desc,'PKHeX:Encounters9a static/gift/trade',H+'Legality/Encounters/Data/Gen9/Encounters9a.cs','postgame')
# Sources of evolutionary items individually documented in base game; tradeback permitted.
itloc={'moon-stone':'Wild Zone 16 / Stone Emporium Vernal Avenue','sun-stone':'Bleu Sector 4 / Vernal Avenue','fire-stone':'Jaune Sector 5 / Vernal Avenue','water-stone':'Bleu Sector 4 / Vernal Avenue','thunder-stone':'Stone Emporium Vernal Avenue','leaf-stone':'Wild Zone 5 / Vernal Avenue','ice-stone':'Wild Zone 12 / Vernal Avenue','dawn-stone':'Bleu Sector 5 / Vernal Avenue','dusk-stone':'Jaune Sector 2 / Vernal Avenue','shiny-stone':'Jaune Sector 7 / Vernal Avenue','kings-rock':'Quasartico Inc. / Racine Construction shop','metal-coat':'Quasartico Inc. / Racine Construction shop','sachet':'Side Mission 10 Skiddo\'s Fragrant Leaves','whipped-dream':'Side Mission 14 Slurpuff\'s Café Visit','galarica-cuff':'Side Mission 75 Some Unusual Pokémon (mission 26)','galarica-wreath':'Side Mission 75 Some Unusual Pokémon (mission 26)'}
# Current-version exact compatibility raw, no DLC group 31, no egg/ability/tutor; mastery sidecar.
learn=defaultdict(set);plus=defaultdict(list)
for x in rows('pokemon_moves'):
 if x['version_group_id']!='30':continue
 i=int(x['pokemon_id']);mid=int(x['move_id']);me=int(x['pokemon_move_method_id']);lv=int(x['level'] or 0)
 if i not in stats:continue
 if me in (1,4):learn[i].add((mid,me,lv))
 if me==1 and x.get('enhancement_level'):plus[i].append([mid,int(x['enhancement_level'])])
# Standard evolutions; latest valid ordinary rule but avoid region/other-game or unsupported items.
evo=defaultdict(list)
for x in rows('pokemon_evolution'):
 s=int(x['evolved_species_id']);v=int(x['version_group_id'])
 if s in vd and v<=30 and x['is_default']=='1':evo[s].append(x)
def validform(r,par,child):
 for col,i in [('required_pokemon_form_id',par),('evolved_pokemon_form_id',child)]:
  f=r[col]
  if f and (int(f) not in forms or int(forms[int(f)]['pokemon_id'])!=i):return False
 return True
pending=[]
for repeat in range(20):
 change=False
 for i in sorted(stats):
  s=base(i);parent=int(sp[s]['evolves_from_species_id'] or 0)
  if not parent or i in (10061,10100):continue
  for par in list(pre)+list(post):
   if base(par)!=parent:continue
   stage='campaign' if par in pre else 'postgame'
   if i in pre or i in post and stage=='postgame':continue
   # Galarian Slowpoke branch is verified separately.
   if par==10164 and i in (10165,10172):
    desc='Galarian Slowpoke + '+('Galarica Cuff' if i==10165 else 'Galarica Wreath')+' from Side Mission 75, unlock Main Mission 26'
    change|=put(i,'Evolução por item',desc,'Galarian Slowpoke; Side Mission 75',G+'items.shtml',stage,par);continue
   for r in sorted(evo[s],key=lambda x:int(x['version_group_id']),reverse=True):
    if not validform(r,par,i):continue
    if (par>1025 or i>1025) and not (r['required_pokemon_form_id'] or r['evolved_pokemon_form_id']):continue
    t=int(r['evolution_trigger_id']);parts=[];src=P+'/pokemon_evolution.csv'
    if r['minimum_level']:parts.append('nível '+r['minimum_level'])
    if r['gender_id']:parts.append('macho' if r['gender_id']=='2' else 'fêmea')
    if r['minimum_happiness']:parts.append('amizade alta')
    if r['time_of_day']:parts.append(r['time_of_day'])
    if r['relative_physical_stats']:parts.append({'0':'Ataque = Defesa','1':'Ataque > Defesa','-1':'Ataque < Defesa'}[r['relative_physical_stats']])
    if r['turn_upside_down']=='1':parts.append('virar Nintendo Switch de cabeça para baixo')
    if r['needs_overworld_rain']=='1':parts.append('chuva natural em Lumiose')
    if r['party_type_id']:parts.append('equipe inclui Pokémon de tipo '+types[int(r['party_type_id'])]['identifier'])
    if r['known_move_type_id']:
     ty=types[int(r['known_move_type_id'])]['identifier']
     if not any(types.get(int(moves[m]['type_id']),{}).get('identifier')==ty and me==1 for m,me,l in learn[par]):continue
     parts.append('conhecer golpe '+ty)
    if r['known_move_id']:
     m=int(r['known_move_id'])
     if not any(mid==m and me==1 for mid,me,l in learn[par]):continue
     parts.append('conhecer '+moves[m]['identifier'])
    item=r['trigger_item_id'] or r['held_item_id']
    if item:
     it=items[int(item)]['identifier']
     if it not in itloc:continue
     parts.append(it+' de '+itloc[it]);src=G+'items.shtml'
    if t==2:parts.append('troca e devolução do exemplar nativo (Link Trade)');src=G+'mablesresearch.shtml'
    if t not in (1,2,3) or r['location_id'] or r['party_species_id'] or r['trade_species_id'] or r['minimum_beauty'] or r['condition_expression'] or not parts:continue
    change|=put(i,'Evolução por troca' if t==2 else 'Evolução',pname(par)+' → '+pname(i)+'; '+', '.join(parts)+'; método histórico compatível com Z-A',f"pokemon_evolution:{r['id']}",src,stage,par)
    if i in pre or i in post:break
 # Pumpkaboo size and Meowstic female are known form-preserving evolutions.
 for a,z,desc in [(677,10025,'Espurr fêmea, nível 25')]+[(10027,10030,'Pumpkaboo pequeno via troca nativa'),(10028,10031,'Pumpkaboo grande via troca nativa'),(10029,10032,'Pumpkaboo super via troca nativa')]:
  if a in pre or a in post:change|=put(z,'Evolução de forma',desc,'PKHeX:personal_za form index; PokeAPI evolution',H+'Resources/byte/personal/personal_za','campaign' if a in pre else 'postgame',a)
 if not change:break
# Research TM point proof: all 18 types have a before-finale wild encounter; repeat catches 50/type at 1500 points; register 150 wild species yields 100+18*300+10*400+500=10000; 19 zone surveys 19000; no postgame/DLC tasks. 56000 points, upper bound not claimed.
wildtypes={t for i,p in pathall.items() if any(a['stage']=='campaign' for a in p) for t in stats[i]['types']};assert wildtypes==set(T)
wildcount=len({base(i) for i,p in pathall.items() if any(a['stage']=='campaign' for a in p)});assert wildcount>=150
researchPoints=27000+19000+10000
threshold={2:100,3:600,4:1400,5:2400,6:3400,7:4400,8:5400,9:6400,11:8400,12:9900,13:11400,14:12900,15:14400,16:15900,17:17400,18:18900,19:20400,20:21900,21:23400,22:25400,23:27400,24:29400,26:33400,27:35400,28:37400,29:39400,30:41400,31:43400,32:45900,33:48400,34:50900,35:53400,37:58400,38:60900,39:63400,40:65900,41:68400,42:70900,44:75900,45:78400,46:80900}
research={int(x[2][2:]):int(x[0].split()[-1]) for x in trs(S/'mablesresearch.html') if len(x)==4 and x[0].startswith('Level ') and re.fullmatch(r'TM\d+',x[2])}
sideproof={26:6,29:10,34:10,41:15,43:15,46:15,60:20,79:26,88:30,94:30,96:30} # later replaced by observed unlock pages, not assumption.
# Only direct side mission page with verified unlock text gets admitted; missing evidence stays pending.
for n in list(sideproof):
 p=S/f'side-{n}.html'
 if not p.exists():sideproof.pop(n);continue
 body=' '.join(html.parse(str(p)).getroot().text_content().split());loc=body.find('Unlock Criteria:');chunk=body[loc:loc+500] if loc>=0 else ''
 m=re.search(r'Main Mission (\d+)',chunk)
 if m and int(m[1])<=37:sideproof[n]=int(m[1])
 else:sideproof.pop(n)
tmrows={int(x[0][2:]):x[-1].removeprefix('Location: ') for x in trs(Path('/tmp/dexu-gen9/sources/legendsz-a-tm.html')) if x and re.fullmatch(r'TM\d+',x[0]) and int(x[0][2:])<=107}
machines={int(x['machine_number']):int(x['move_id']) for x in rows('machines') if x['version_group_id']=='30' and int(x['machine_number'])<=107}
tm={}
for k,v in sorted(tmrows.items()):
 st='campaign';proofloc=v;source=G+'tm.shtml'
 if k==54:st='postgame'
 elif k in research:
  level=research[k];st='campaign' if threshold[level]<=researchPoints else 'pending';proofloc+=f'; Mable Research Level {level}, {threshold[level]} cumulative points; proven attainable lower bound {researchPoints}'
  source=B
 elif v.startswith('Side Mission'):
  m=int(re.search(r'Side Mission (\d+)',v)[1]);st='campaign' if m in sideproof else 'pending';proofloc+='; explicit unlock gate '+str(sideproof.get(m,'unverified'))
 elif v.startswith('Wild Zone'):
  z=int(re.search(r'\d+',v)[0]);st='campaign' if zones[z]<38 else 'postgame';proofloc+='; Main Mission '+str(zones[z])
 elif v.startswith('The Sewers') or 'Lysandre Labs' in v:proofloc+='; story dungeon reached before finale'
 else:proofloc+='; city location reached before finale'
 tm[str(k)]={'status':st,'location':v,'conditions':proofloc,'source':source}
verified=sorted(int(k) for k,v in tm.items() if v['status']=='campaign');mt={mid:n for n,mid in machines.items()}
# Exclude compatibility entries sourced only from DLC TMs, even if nominal VG30 lists them.
for i in learn:
 learn[i]={r for r in learn[i] if r[1]!=4 or mt.get(r[0]) in machines and mt[r[0]] in stats[i]['tm']}
eligible={}
for i in pre:
 eligible[str(i)]=[list(x) for x in sorted(learn[i]) if x[1]==1 or x[1]==4 and mt.get(x[0]) in verified and mt[x[0]] in stats[i]['tm']]
def compact(paths):
 return [[i,pk[i]['identifier'],pname(i),stats[i]['types'],paths[i],[],[list(x) for x in sorted(learn[i])]] for i in sorted(paths)]
usemoves={m for i in set(pre)|set(post) for m,me,l in learn[i]};mm=[]
for i in sorted(usemoves|set(machines.values())):
 x=moves[i];t=types.get(int(x['type_id']),{}).get('identifier');mm.append([i,x['identifier'],t if t in T else None,{1:'status',2:'physical',3:'special'}[int(x['damage_class_id'])],mt.get(i,0)])
# Mega stones verified in base-game item guide; transformations remain separate.
mega={}
stones=defaultdict(list)
for x in trs(S/'megastones.html'):
 if len(x)>=4 and 'Mega Evolve during battle' in x[2]:
  m=re.search(r'(?:An?|The) (.+?) holding this stone',x[2])
  if m:stones[m[1].lower()].append((x[1],x[3]))
for f in forms.values():
 i=int(f['pokemon_id'])
 if i not in pk or f['is_mega']!='1' or base(i) not in vd:continue
 spid=base(i);slug=f['identifier'];fi=int(f['form_order'])-1
 raw=dat[spid*80:(spid+1)*80];idx=struct.unpack_from('<H',raw,24)[0]
 if not idx or fi>=raw[26]:continue
 q=dat[(idx+fi-1)*80:(idx+fi)*80]
 if not q[28]:continue
 choices=stones.get(names[spid].lower(),[])
 if slug.endswith('-x'):choices=[x for x in choices if x[0].endswith(' X')]
 elif slug.endswith('-y'):choices=[x for x in choices if x[0].endswith(' Y')]
 elif slug.endswith('-z'):choices=[x for x in choices if x[0].endswith(' Z')]
 else:choices=[x for x in choices if not x[0].endswith((' X',' Y',' Z'))]
 if not choices:continue
 stone,loc=choices[0];low=loc.lower();kind='campaign'
 if 'hyperspace' in low or 'ranked' in low or 'battle club' in low or re.search(r'side mission (?:1[2-9][0-9]|2[0-9][0-9])',low):kind='excluded-dlc-or-online'
 elif 'infinite' in low or spid in (716,717,718) or 'side mission 1' in low:kind='postgame-or-pending'
 elif spid not in pre:kind='postgame' if spid in post else 'unavailable'
 elif 'shop' in low or 'district' in low or 'avenue' in low or 'quasartico' in low:kind='campaign'
 else:kind='pending'
 if spid in (154,160,500) and kind=='campaign':loc+='; story gift matching chosen starter, other stones shop'
 mega[str(i)]={'variantId':i,'baseSpeciesId':spid,'kind':'mega','status':kind,'stone':stone,'location':loc,'types':list(dict.fromkeys([T[q[6]],T[q[7]]])),'baseStats':[q[k] for k in (0,1,2,4,5,3)],'abilities':[],'source':G+'megastones.shtml','conditions':'Mega Ring after Rogue Absol, base game only; native species and evidence-acquired stone; no Ranked Battle or Hyperspace source.'}
data={'source':REV,'sourceRevision':REV,'gameVersion':'legends-za','versionId':47,'versionGroupId':30,'versionGroup':'legends-za','generation':9,'cutoff':'before-first-story-finale','contentScope':{'includedDlc':[]},'platform':'nintendo-switch','entries':compact(pre),'postgameEntries':compact(post),'moves':mm,'abilities':[],'hmLoc':{},'formSpeciesIds':{str(i):base(i) for i in sorted(set(pre)|set(post)) if i!=base(i)},'versionDex':{'scope':'regional','speciesIds':[i for n,i in dex],'source':P+'/pokemon_dex_numbers.csv','pokedexIds':[34]},'rules':{'abilitySystem':'none','damageCategory':'move','natureSystem':'special-unverified','statSystem':'special-unverified','breeding':False,'battleSystem':'real-time','excludedMachineNumbers':sorted(set(machines)-set(verified)),'reusableTMs':True,'learnsetsAreCompatibilityOnly':True},'machineAccess':{'verifiedNumbers':verified,'scope':'before-first-story-finale','source':G+'tm.shtml','evidence':tm},'tutorAccess':{'scope':'before-first-story-finale','source':H+'Legality/LearnSource/Sources/LearnSource9ZA.cs','verifiedMoveIds':[],'evidence':{}},'eggAccess':{'scope':'before-first-story-finale','source':H+'PersonalInfo/Info/PersonalInfo9ZA.cs','status':'not-available','evidence':{}},'eligibleMoveRelations':eligible,'methodEvidence':{'level-up':{'status':'campaign','source':'https://www.nintendo.com/en-ca/whatsnew/12-tips-and-tricks-for-pokemon-legends-z-a/','conditions':'Menu Change moves selects learned moves at will; exact version-group 30 level-up learnsets only, no pre-evolution-only move inferred; PKHeX LearnSource9ZA validates move level.'}},'acquisitionEvidence':{str(i):proof[str(i)] for i in pre},'speciesStats':{str(i):{k:v for k,v in stats[i].items() if k in ('baseStats','evYield')} for i in set(pre)|set(post)},'specialAdapterProof':{'source':O,'locator':'Z-A Royale Rank Z→A and real-time battles; separate campaign finale before mission 38','conditions':'Base game only, no Mega Dimension, no abilities or breeding; exact source-proven level-up and reusable TM relation; mastery, battle stat timings and transformation legality not asserted.'},'sources':{'pokeapi':P,'pkhex':H,'wild':H+'Resources/legality/wild/Gen9/encounter_za.pkl','personal':H+'Resources/byte/personal/personal_za','story':G+'mainmissions.shtml','zones':G+'wildzones.shtml','items':G+'items.shtml','gift':G+'giftpokemon.shtml','trades':G+'ingametrades.shtml','research':B,'official':O,'dlc':'https://legends.pokemon.com/en-us/dlc'},'cosmeticForms':{str(s):{'formIndexes':sorted(f),'source':H+'Resources/legality/wild/Gen9/encounter_za.pkl'} for s,f in cosmetics.items() if f!={0}},'exclusiveChoiceGroups':{'za-starter':[[152,153,154],[158,159,160],[498,499,500]],'kanto-starter':[[1,2,3],[4,5,6],[7,8,9]]},'masteryCompatibility':{str(i):plus[i] for i in pre},'battleTransformations':mega}
audit={'sourceRevision':REV,'pkhexRevision':PK,'campaignMegas':sum(v['status']=='campaign' for v in mega.values()),'campaignVariants':len(pre),'campaignSpecies':len({base(i) for i in pre}),'postgameVariants':len(post),'regionalCount':len(vd),'nativeWildSpecies':wildcount,'verifiedTMCount':len(verified),'excludedOrPendingTM':[n for n in machines if n not in verified],'eligibleRelationCount':sum(map(len,eligible.values())),'pendingRegionalSpecies':sorted(vd-{base(i) for i in set(pre)|set(post)}),'researchPointProof':{'knownWildTypes':sorted(wildtypes),'50 captures per type':27000,'zone survey 1–19':19000,'register 150 distinct native wild species':10000,'conservative attainable points':researchPoints,'source':B},'excludedWildRows':exclude,'rawSlotCount':sum(map(len,pathall.values()))}
for n,d in [('legends-za',data),('legends-za-audit',audit),('legends-za-native-slot-proof',pathall)]:
 p=OUT/(n+'.json');raw=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode();p.write_bytes(raw);print(n,len(raw),hashlib.sha256(raw).hexdigest())
print(audit)
