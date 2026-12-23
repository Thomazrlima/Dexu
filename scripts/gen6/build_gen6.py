from pathlib import Path
from collections import defaultdict,Counter
from lxml import html
import csv,json,struct,re,hashlib,os
ROOT=Path(os.environ.get('DEXU_GEN6_ROOT','/tmp/dexu-gen6'));CSV=Path(os.environ.get('DEXU_CSV_ROOT','/tmp/dexu-sinnoh/csv'));EXTRA=ROOT/'csv';RES=ROOT/'pkhex/PKHeX.Core/Resources';OUT=ROOT/'output';WEB=ROOT/'web'
REV='acf7a9d3a061c6865648e8dc6ce970ae664962fc'; PKREV='64cacb530903be80f5048c866e042cd58bc814ba';PROOT='https://github.com/kwsch/PKHeX/blob/'+PKREV+'/'
POKE='https://github.com/PokeAPI/pokeapi/tree/'+REV+'/data/v2/csv'
GAMES={'x':(23,15,'x-y','xy','x','2013-10-12',[12,13,14]),'y':(24,15,'x-y','xy','y','2013-10-12',[12,13,14]),'omega-ruby':(25,16,'omega-ruby-alpha-sapphire','ao','or','2014-11-21',[15]),'alpha-sapphire':(26,16,'omega-ruby-alpha-sapphire','ao','as','2014-11-21',[15])}
TYPE='normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split()
def rows(n):
 p=EXTRA/(n+'.csv') if (EXTRA/(n+'.csv')).exists() else CSV/(n+'.csv');return list(csv.DictReader(p.open()))
def idx(n):return {int(x['id']):x for x in rows(n)}
def norm(x):return re.sub(r'[^a-z0-9]','',x.lower())
def title(x):return x.replace('-',' ').title()
species={i:x for i,x in idx('pokemon_species').items() if i<=721};pokemon={i:x for i,x in idx('pokemon').items() if int(x['species_id'])<=721}
pnames={int(r['pokemon_species_id']):r['name'] for r in rows('pokemon_species_names') if r['local_language_id']=='9' and int(r['pokemon_species_id'])<=721}
abilities={i:x for i,x in idx('abilities').items() if int(x['generation_id'])<=6 and i<=191};moves={i:x for i,x in idx('moves').items() if i<=621 and int(x['generation_id'])<=6}
items=idx('items');areas=idx('location_areas');loc=idx('locations');slots=idx('encounter_slots');methods=idx('encounter_methods');cv=idx('encounter_condition_values')
types=idx('types');trig=idx('evolution_triggers');conds=defaultdict(list)
for r in rows('encounter_condition_value_map'):conds[int(r['encounter_id'])].append(cv[int(r['encounter_condition_value_id'])]['identifier'])
enc=defaultdict(list)
for r in rows('encounters'):
 vid=int(r['version_id'])
 if 23<=vid<=26:enc[vid].append(r)
forms=idx('pokemon_forms'); gen6forms={int(r['pokemon_form_id']) for r in rows('pokemon_form_generations') if r['generation_id']=='6'}
fbysp=defaultdict(list);fbyid={}
for i in gen6forms:
 f=forms[i];pid=int(f['pokemon_id'])
 if pid not in pokemon:continue
 sp=int(pokemon[pid]['species_id'])
 if f['introduced_in_version_group_id'] and int(f['introduced_in_version_group_id'])>16 and pid>721:continue
 fbysp[sp].append(f);fbyid[pid]=f
# Stats forms order corresponds to ROM's form index except Pikachu costumes and cosmetic-only forms.
def form_idx(pid):
 if pid<=721:return 0
 f=fbyid[pid]
 if int(pokemon[pid]['species_id'])==25:
  return {10080:1,10081:2,10082:3,10083:4,10084:5,10085:6}.get(pid,int(f['form_order'])-1)
 return int(f['form_order'])-1
def form_pid(sp,form,vg):
 if form in (0,30,31):return sp
 if sp==25 and vg==16:return {1:10080,2:10081,3:10082,4:10083,5:10084,6:10085}.get(form,sp)
 fs=[f for f in fbysp[sp] if int(f['pokemon_id'])!=sp and form_idx(int(f['pokemon_id']))==form and int(f['introduced_in_version_group_id'] or 0)<=vg]
 return int(fs[0]['pokemon_id']) if len(fs)==1 else sp
poked=defaultdict(list)
for r in rows('pokemon_dex_numbers'):
 if int(r['species_id'])<=721:poked[int(r['pokedex_id'])].append((int(r['pokedex_number']),int(r['species_id'])))
learn=defaultdict(lambda:defaultdict(set))
for r in rows('pokemon_moves'):
 vg=int(r['version_group_id']);pid=int(r['pokemon_id']);mid=int(r['move_id']);m=int(r['pokemon_move_method_id'])
 if vg in (15,16) and pid in pokemon and mid in moves and m in (1,2,3,4):learn[vg][pid].add((mid,m,int(r['level'] or 0)))
machines=defaultdict(dict)
for r in rows('machines'):
 if int(r['version_group_id']) in (15,16):machines[int(r['version_group_id'])][int(r['machine_number'])]=int(r['move_id'])
evo=defaultdict(list)
for r in rows('pokemon_evolution'):
 try:i=int(r['evolved_species_id']);v=int(r['version_group_id'] or 999)
 except:continue
 if i<=721 and v<=16 and v not in (12,13):evo[i].append(r)
change=defaultdict(list)
for r in rows('move_changelog'):
 if r['type_id']:change[int(r['move_id'])].append(r)
locnames=(RES/'text/locations/gen6/text_xy_00000_en.txt').read_text(encoding='utf-8-sig').splitlines()
itemnames=(RES/'text/items/text_Items_en.txt').read_text(encoding='utf-8-sig').splitlines()
def u16(d,o):return struct.unpack_from('<H',d,o)[0]
def personal(family,vg,pid):
 sp=int(pokemon[pid]['species_id']);data=(RES/f'byte/personal/personal_{family}').read_bytes();size=0x40 if family=='xy' else 0x50
 b=data[sp*size:(sp+1)*size];form=form_idx(pid)
 if form:
  offs=u16(b,0x1c);cnt=b[0x20]
  if not offs or form>=cnt:return None
  b=data[(offs+form-1)*size:(offs+form)*size]
 ev=u16(b,0x0a)
 result={'types':list(dict.fromkeys((TYPE[b[6]],TYPE[b[7]]))),'stats':[b[i] for i in (0,1,2,4,5,3)],'evYield':[(ev>>(2*i))&3 for i in (0,1,2,4,5,3)],'normal':list(dict.fromkeys(i for i in (b[0x18],b[0x19]) if i in abilities)),'hidden':b[0x1a] if b[0x1a] in abilities else None,'gender':b[0x12],'eggGroups':[b[0x16],b[0x17]],'items':[itemnames[u16(b,o)] if u16(b,o)<len(itemnames) else '' for o in (0x0c,0x0e)],'formIndex':form}
 return result
def pslug(pid):return pokemon[pid]['identifier']
def pname(pid):
 sp=int(pokemon[pid]['species_id']);return pnames.get(sp,title(species[sp]['identifier'])) if pid<=721 else pnames.get(sp,title(species[sp]['identifier']))+' ('+title(fbyid[pid]['form_identifier'] or pslug(pid)) +')'
def parent_sp(pid):return int(pokemon[pid]['species_id'])
def stage_map(family,code,name):
 if family=='xy' and code in (148,146,168):return 'postgame'
 if family=='ao' and code in (316,318):return 'postgame'
 return 'campaign'
def slots6(g,family,file,vd):
 b=(RES/f'legality/wild/Gen6/encounter_{file}.pkl').read_bytes();n=u16(b,2);off=struct.unpack_from('<'+'I'*(n+1),b,4);out=[]
 for j in range(n):
  d=b[off[j]:off[j+1]];l=u16(d,0);typ=d[2];name=locnames[l] if l<len(locnames) else f'Map {l}'
  if (g=='omega-ruby' and l==292) or (g=='alpha-sapphire' and l==314):continue
  for k in range(4,len(d),4):
   raw,mi,ma=struct.unpack_from('<HBB',d,k);sp=raw&1023;form=raw>>11
   if sp not in species:continue
   pid=form_pid(sp,form,15 if family=='xy' else 16);st=stage_map(family,l,name);how={0:'Encontro selvagem (slot padrão)',1:'Grama',2:'Surf',3:'Old Rod',4:'Good Rod',5:'Super Rod',6:'Rock Smash',7:'Horda',8:'Friend Safari'}.get(typ,'Encontro selvagem')
   gate=('; DexNav / National Dex após enfrentar o lendário da capa, antes da Liga' if family=='ao' and sp not in vd and l not in (316,318,326,328,330,332) else '; Mirage Spot diário via Eon Flute após evento da capa' if family=='ao' and l in (326,328,330,332) else '')
   desc=f'{name} · nível {mi}'+(f'–{ma}' if mi!=ma else '')+gate+'; '+('antes da primeira Liga' if st=='campaign' else 'pós-game')
   out.append(dict(id=pid,sp=sp,form=form,stage=st,method=how,path=[how,desc,f'pkhex:{file}:area{j}:slot{(k-4)//4}:loc{l}:type{typ}'],loc=name,locId=l,typ=typ,rank=(0 if typ==0 else 100 if typ==7 else 200)+l,ha=(typ==7 if family=='xy' else typ!=6),dexnav=(family=='ao' and typ!=6),wild=True))
 return out
def candidates(g,vid,family,vg,slotsdata):
 out=[]
 # Prefer typed PokéAPI path only if species has a real matching slot, or explicit static/gift.
 native={(r['sp'],norm(r['loc'])) for r in slotsdata}
 def csvloc(l):
  return norm(l.removeprefix('kalos-').removeprefix('hoenn-').replace('-',' '))
 for r in enc[vid]:
  pid=int(r['pokemon_id']);sp=parent_sp(pid);a=areas[int(r['location_area_id'])];l=loc[int(a['location_id'])]['identifier'];m=methods[int(slots[int(r['encounter_slot_id'])]['encounter_method_id'])]['identifier'];co=conds[int(r['id'])];st='campaign';extra=[]
  if sp in (151,251,385,489,490,491,492,493,494,647,648,649,719,720,721):st='excluded'
  if family=='xy':
   if l in ('friend-safari','roaming-kalos','sea-spirits-den','unknown-dungeon') or sp==718:st='postgame'
   if l=='friend-safari':extra.append('Friend Code / console de outro jogador; só pós-Liga')
   if m=='gift' and sp in (650,653,656,1,4,7):extra.append('escolha exclusiva do inicial desta região')
   if m=='gift' and sp in (696,698):extra.append('escolher Jaw ou Sail Fossil em Glittering Cave e reviver em Ambrette Town')
  else:
   if l in ('battle-resort','sky-pillar') or sp==374 or m=='gift' and sp in (152,155,158,387,390,393,495,498,501):st='postgame'
   if l=='southern-island' and ((g=='omega-ruby' and sp==380) or (g=='alpha-sapphire' and sp==381)):st='excluded';extra.append('Eon Ticket / outra versão')
   if sp in (487,645,646):st='excluded';extra.append('exige dois lendários de versões opostas')
   if m=='gift' and sp==25:pid=10085;extra.append('Cosplay Pikachu após primeiro concurso; fêmea, habilidade oculta, não evolui nem cruza')
   if m=='gift' and sp in (252,255,258):extra.append('escolher 1 inicial de Hoenn')
   if sp==175 and m=='gift-egg':extra.append('após enfrentar lendário da capa')
   if l in ('soaring-in-the-sky','crescent-isle','fabled-cave','nameless-cavern','pathless-plain','trackless-forest','mirage-spot-cave','mirage-spot-forest','mirage-spot-island','mirage-spot-mountain'):extra.append('Eon Flute após evento do lendário da capa')
   if sp in (243,244,245):extra.append('Ho-Oh (OR) ou Lugia (AS) na equipe; encontro por minutos do relógio')
   if sp in (480,481,482):extra.append('3 Pokémon com amizade máxima; encontro depende de horário')
   if sp in (483,484):extra.append('Uxie, Mesprit e Azelf na equipe')
   if sp in (638,639,640):extra.append('3 Pokémon com EVs completos; dia da semana')
   if sp in (641,642):extra.append('Castform na equipe')
   if sp in (643,644):extra.append('Pokémon nível 100 na equipe')
   if sp==486:extra.append('três Regis nativos; Regice apelidado e segurando item gelado; durante o dia após evento da capa')
   if sp in (377,378,379):extra.append('Sealed Chamber: Relicanth, Wailord, Dig/Dive/Surf; abrir ruínas')
  if any('hall-of-fame' in c or 'beat-elite' in c for c in co):st='postgame' if st!='excluded' else st
  if m.startswith('colosseum') or 'event'==m:st='excluded'
  wild=m not in ('gift','gift-egg','static','npc-trade','devon-scope','trash-can-ambush')
  # PKHeX wild table is authority; exact CSV location matching for normal path; for Friend Safari source explicit.
  if wild and l!='friend-safari' and (sp,csvloc(l)) not in native:
   # Some labels differ between sources, never let unmatched row certify origin on its own.
   if sp not in {x['sp'] for x in slotsdata}:st='pending' if st=='campaign' else st
  if family=='xy' and m=='trash-can-ambush' and sp==479:extra.append('terça-feira, lixeira agitada')
  how={'gift':'Presente','gift-egg':'Ovo de presente','static':'Encontro estático','npc-trade':'Troca com NPC','walk':'Encontro selvagem','horde':'Horda','surf':'Surf','old-rod':'Old Rod','good-rod':'Good Rod','super-rod':'Super Rod','rock-smash':'Rock Smash','seaweed':'Dive','trash-can-ambush':'Lixeira agitada'}.get(m,m)
  desc=title(l)+(' / '+title(a['identifier']) if a['identifier'] else '')+' · nível '+r['min_level']+('–'+r['max_level'] if r['max_level']!=r['min_level'] else '')+('; '+', '.join(co+extra) if co or extra else '')+'; '+('antes da primeira Liga' if st=='campaign' else st)
  out.append(dict(id=pid,sp=sp,stage=st,method=how,path=[how,desc,r['id']],loc=title(l),rank=-100 if m.startswith('gift') else 10 if m=='static' else 50,wild=wild,ha=(family=='xy' and m=='horde' or family=='ao' and wild and m!='rock-smash' or pid==10085),dexnav=(family=='ao' and wild and m!='rock-smash'),form=0))
 # Missing fossil evidence: PKHeX static revival + item-location guide condition.
 def add(i,st,path,proof,ha=False):
  out.append(dict(id=i,sp=parent_sp(i),stage=st,method=path[0],path=path+[proof],loc=path[1],rank=-40,wild=False,ha=ha,dexnav=False,form=form_idx(i)))
 if family=='xy':
  add(142,'campaign',['Fóssil','Old Amber via Rock Smash em Glittering Cave; reviver no laboratório de Ambrette Town'],'pkhex:Encounters6XY:142; serebii:glitteringcave')
  for i in ([345,347] if g=='x' else [138,140])+[408,410,564,566]:
   add(i,'postgame',['Fóssil','Fóssil encontrado em Glittering Cave com Rock Smash depois do Hall of Fame; reviver em Ambrette Town'],'pkhex:Encounters6XY:fossils; serebii:glitteringcave-postgame')
 else:
  for i in (345,347):add(i,'campaign',['Fóssil','Route 111 deserto, escolher Root ou Claw Fossil após Go-Goggles; reviver em Devon Corp., Rustboro'],'pkhex:Encounters6AO:fossils; guide:fossil-choice')
  for i in ([140,410,566] if g=='omega-ruby' else [138,408,564])+[142]:
   add(i,'campaign',['Fóssil','Mirage Spot diário via Eon Flute; Rock Smash após evento da capa, reviver em Rustboro'],'pkhex:Encounters6AO:fossils; guide:mirage-fossils')
  # Cosplay costume is a change of one gift; sources exact form and move.
  for i in range(10080,10085):add(i,'campaign',['Forma de Cosplay','Trocar traje da Pikachu presenteada em Contest Hall; uma única Pikachu Cosplay; não evolui nem cruza'],'pkhex:Encounters6AO:BaseCosplay',True)
 return out
def table_rows(path):
 return [[' '.join(x.text_content().split()) for x in r.xpath('./td|./th')] for r in html.parse(str(path)).xpath('//tr')]
def machine_proof(family,vg):
 g='xy' if family=='xy' else 'omegarubyalphasapphire';file=WEB/('www_serebii_net_'+g+'_tmhm_shtml.html');res={}
 for x in table_rows(file):
  if x and re.fullmatch(r'(TM|HM)\d{2,3}',x[0]):
   no=int(x[0][2:])+(100 if x[0].startswith('HM') else 0)
   if no not in machines[vg]:continue
   place=x[-1];st='postgame' if any(s in place.lower() for s in ['battle maison','kiloude','battle resort','ss tidal','sky pillar']) else 'campaign'
   assert norm(x[1])==norm(moves[machines[vg][no]]['identifier']),(vg,no,x[1],moves[machines[vg][no]]['identifier'])
   res[str(no)]={'status':st,'location':place,'source':f'https://www.serebii.net/{g}/tmhm.shtml#{x[0]}','condition':'Mirage Spot diário após lendário da capa' if 'Mirage' in place else 'campanha até primeiro Campeão' if st=='campaign' else 'após Hall of Fame'}
 for no in machines[vg]:
  if str(no) not in res:res[str(no)]={'status':'pending','location':None,'source':None}
 return res
def items_proof(family):
 g='xy' if family=='xy' else 'omegarubyalphasapphire';source=f'https://www.serebii.net/{g}/items.shtml';out=defaultdict(list)
 for x in table_rows(WEB/(g+'-items.html')):
  if len(x)==4 and x[1] and x[3]:
   out[norm(x[1])].append(x[3])
 return out,source
def native_item(item,family,pre,post,stat,cands,itemtable,src):
 slug=items[int(item)]['identifier'];name=norm(slug)
 if slug=='thunder-stone':name='thunderstone'
 # Check exact held item data in native wild populations (including standard slot).
 for st,avail in [('campaign',pre),('postgame',post)]:
  for pid in avail:
   if pid in stat and name in [norm(x) for x in stat[pid]['items']] and any(x['id']==pid and x['wild'] and x['stage']==st for x in cands):
    return st,f'{title(slug)} segurado por {pname(pid)} selvagem (tabela personal)'
 locations=itemtable.get(name) or itemtable.get(name.replace('stone','stone'))
 if not locations:return None
 for l in locations:
  preloc=l
  for x in ['ShopBattle Maison','ShopBattle Resort','Battle Maison','Battle Resort','Sky Pillar','Kiloude City','From Secret Pal in Secret Base']:preloc=preloc.replace(x,'')
  if re.search(r'[A-Za-z]{3}',preloc):return 'campaign',f'{title(slug)}: {l} ({src})'
 return 'postgame',f'{title(slug)}: {locations[0]} ({src})'
def build(g):
 vid,vg,group,family,file,date,dexids=GAMES[g]
 vd={sp for no in dexids for _,sp in poked[no]}
 stat={i:personal(family,vg,i) for i in range(1,722)}
 for i in fbyid:
  if i>721 and int(fbyid[i]['introduced_in_version_group_id'] or 0)<=vg:
   d=personal(family,vg,i)
   if d:stat[i]=d
 slotsdata=slots6(g,family,file,vd); cands=slotsdata+candidates(g,vid,family,vg,slotsdata)
 # Remove duplicate ordinary gift Pikachu (instead mapped cosplay), illegal form variants and unverified encounter rows.
 cands=[x for x in cands if x['id'] in stat]
 pre={};post={};ha={};pending=[];allpaths=defaultdict(list)
 def put(i,path,st):
  if i<=0 or i not in stat:return False
  if st=='campaign' and i not in pre:pre[i]=path;post.pop(i,None);return True
  if st=='postgame' and i not in pre and i not in post:post[i]=path;return True
  return False
 for x in sorted(cands,key=lambda a:(a['rank'],a['path'][2])):
  allpaths[x['id']].append({'stage':x['stage'],'path':x['path'],'ha':x['ha'],'form':x['form']})
  if x['stage'] in ('campaign','postgame'):
   put(x['id'],x['path'],x['stage'])
   if x['stage']=='campaign' and x['ha'] and x['id'] not in ha:ha[x['id']]=x['path'][2]
 # Native forms with reliable acquisition path. Correlate direct forms and evolution by sex/size/cloak.
 def form_add(base,alt,desc,source):
  if base in pre or base in post:put(alt,['Mudança de forma',desc,source,base],'campaign' if base in pre else 'postgame')
 if family=='xy' and 479 in pre:
  for i in range(10008,10013):form_add(479,i,'Rotom nativo; caixas de eletrodomésticos no Sycamore Lab em Lumiose City.','serebii:xy/forms; pkhex:personal_xy')
 # Form variants that require proving a particular native source are NOT created from a generic species alone.
 itemtable,isrc=items_proof(family)
 mach=machine_proof(family,vg); mt={m:n for n,m in machines[vg].items()}
 def family_root(i):
  while species[i]['evolves_from_species_id'] and int(species[i]['evolves_from_species_id']) in species:i=int(species[i]['evolves_from_species_id'])
  return i
 # This closure uses only native acquisition paths and historical evolution records.
 for iteration in range(30):
  changed=False
  for sp,info in species.items():
   parent=info['evolves_from_species_id']
   if not parent:continue
   par=int(parent)
   if sp in pre and sp not in (413,678,711):continue
   parents=[i for i in set(pre)|set(post) if parent_sp(i)==par and i not in range(10080,10086)]
   if not parents:continue
   rules=evo[sp]
   if not rules:continue
   best=max(int(r['version_group_id']) for r in rules)
   for r in [x for x in rules if int(x['version_group_id'])==best]:
    formreq=int(r['required_pokemon_form_id'] or 0);formtarget=int(r['evolved_pokemon_form_id'] or 0)
    tp=sp
    if formtarget and formtarget in forms:tp=int(forms[formtarget]['pokemon_id'])
    if tp not in stat:continue
    for pi in parents:
     if formreq and formreq in forms and int(forms[formreq]['pokemon_id'])!=pi:continue
     if tp in pre:continue
     st='postgame' if pi in post else 'campaign'; pieces=[];t=int(r['evolution_trigger_id']);method='Evolução'
     if t not in (1,2,3,4):pending.append((sp,pi,r['id'],'gatilho não comprovado'));continue
     if r['minimum_level']:pieces.append('nível '+r['minimum_level'])
     if t==2:
      method='Evolução por troca';pieces.append('trocar e receber de volta o exemplar nativo')
     if t==4:pieces.append('evoluir Nincada no nível 20 com espaço na equipe e Poké Ball')
     if r['gender_id']:pieces.append('fêmea' if r['gender_id']=='1' else 'macho')
     if r['minimum_happiness']:pieces.append('amizade ≥220')
     if r['minimum_affection']:pieces.append('Pokémon-Amie, afeição ≥2 corações')
     if r['minimum_beauty']:pieces.append('beleza ≥170 (Pokéblocks)')
     if r['time_of_day']:pieces.append('de dia' if r['time_of_day']=='day' else 'à noite')
     if r['relative_physical_stats']:pieces.append({'0':'Ataque = Defesa','1':'Ataque > Defesa','-1':'Ataque < Defesa'}.get(r['relative_physical_stats'],'comparar Ataque/Defesa'))
     if r['location_id']:
      locn=loc[int(r['location_id'])]['identifier'];pieces.append('subir nível em '+title(locn))
     if r['known_move_type_id']:pieces.append('conhecer golpe do tipo '+types[int(r['known_move_type_id'])]['identifier'])
     if r['known_move_id']:
      m=int(r['known_move_id']);valid=[x for x in learn[vg][pi] if x[0]==m and (x[1]==1 or x[1]==4 and str(mt.get(m)) in mach and mach[str(mt[m])]['status']=='campaign')]
      if not valid:pending.append((sp,pi,r['id'],'golpe exigido não comprovado'));continue
      pieces.append('conhecer '+moves[m]['identifier'])
     if r['party_species_id'] or r['trade_species_id']:
      dep=int(r['party_species_id'] or r['trade_species_id'])
      if dep not in pre and dep not in post:pending.append((sp,pi,r['id'],'parceiro nativo não comprovado'));continue
      if dep in post:st='postgame'
      pieces.append(('equipe com ' if r['party_species_id'] else 'troca com ')+pname(dep))
     if r['party_type_id']:pieces.append('Pokémon '+types[int(r['party_type_id'])]['identifier']+' na equipe')
     if r['needs_overworld_rain']=='1':pieces.append('chuva no mapa')
     if r['turn_upside_down']=='1':pieces.append('virar Nintendo 3DS de cabeça para baixo')
     if r['condition_expression']:pieces.append('condição de personalidade')
     it=r['trigger_item_id'] or r['held_item_id']
     if it:
      proof=native_item(it,family,pre,post,stat,cands,itemtable,isrc)
      if proof is None:pending.append((sp,pi,r['id'],'item '+items[int(it)]['identifier']+' não comprovado'));continue
      if proof[0]=='postgame':st='postgame'
      pieces.append(('segurando ' if r['held_item_id'] else 'usar ')+proof[1])
     if not pieces:pending.append((sp,pi,r['id'],'condição não resolvida'));continue
     path=[method,pname(pi)+' → '+pname(tp)+'; '+', '.join(pieces)+'; '+('antes da primeira Liga' if st=='campaign' else 'pós-game'),'evolution:'+r['id'],pi]
     changed|=put(tp,path,st)
     if pi in ha and st=='campaign' and tp in pre:ha.setdefault(tp,'evolution:'+r['id']+' ← '+ha[pi])
  # Meowstic female and Gourgeist variants exact; Burmy cloak form depends native environment.
  for par,alt,desc in [(677,10025,'Espurr fêmea no nível 25'),(412,10004,'Burmy fêmea com Sandy Cloak; nível 20'),(412,10005,'Burmy fêmea com Trash Cloak; nível 20')]+[(10027,10030,'Pumpkaboo pequeno; troca e devolução'),(10028,10031,'Pumpkaboo grande; troca e devolução'),(10029,10032,'Pumpkaboo super; troca e devolução')]:
   if par in pre or par in post:
    st='campaign' if par in pre else 'postgame';changed|=put(alt,['Evolução com forma',desc,'pkhex:personal6; pokeapi:pokemon_forms/evolution',par],st)
    if par in ha and st=='campaign':ha.setdefault(alt,'form-evolution:'+ha[par])
  # Native eggs for earlier members of a line (incense where required).
  incense={298:'Sea Incense',360:'Lax Incense',406:'Rose Incense',433:'Pure Incense',438:'Rock Incense',439:'Odd Incense',440:'Luck Incense',446:'Full Incense',458:'Wave Incense'}
  for pi in sorted(set(pre)|set(post)):
   if pi in range(10080,10086) or 15 in stat[pi]['eggGroups'] or 13 in stat[pi]['eggGroups']:continue
   sp=parent_sp(pi);base=family_root(sp)
   if base==sp or base in pre:continue
   st='postgame' if pi in post else 'campaign'
   if stat[pi]['gender'] in (0,255):
    if 132 not in pre and 132 not in post:continue
    if 132 in post:st='postgame'
   inc=incense.get(base);desc=pname(pi)+' nativo + parceiro de grupo de ovos compatível'+('; Ditto' if stat[pi]['gender'] in (0,255) else '')
   if inc:desc+='; '+inc+' da loja de incensos em '+('Coumarine City' if family=='xy' else 'Slateport Market')
   desc+='; Day Care '+('Route 7' if family=='xy' else 'Route 117')
   changed|=put(base,['Ovo / criação',desc,'pkhex:personal6:eggGroups; pokeapi:species-chain',pi],st)
   if pi in ha and st=='campaign':ha.setdefault(base,'breed:'+ha[pi])
  if not changed:break
 # Friend Safari conditional post-game (not automatically campaign).
 if family=='xy':
  txt=(ROOT/'pkhex/PKHeX.Core/Legality/Encounters/Templates/Gen6/EncounterArea6XY.cs').read_text();m=re.search(r'AllFriendSafariSpecies\s*=>\s*\[([^\]]+)\]',txt,re.S)
  if m:
   for sp in set(map(int,re.findall(r'\d+',m[1]))):put(sp,['Friend Safari','Kiloude City após primeira Liga; requer Friend Code e tipo correspondente; terceiro slot exige progresso do amigo','pkhex:EncounterArea6XY:FriendSafari'],'postgame')
 # Correct battle-only forms are never entries. No default HA unless actual path proven.
 def entries(paths,stage):
  out=[]
  for i in sorted(paths):
   d=stat[i];ab=d['normal'][:]
   if stage=='campaign' and i in ha and d['hidden'] and d['hidden'] not in ab:ab.append(d['hidden'])
   if i in range(10080,10086):ab=[d['hidden']] if d['hidden'] else ab
   out.append([i,pslug(i),pname(i),d['types'],paths[i],ab,[list(x) for x in sorted(learn[vg][i])]])
  return out
 # Move types and classification from pinned historical move change table.
 mm=[]
 for m,d in sorted(moves.items()):
  future=sorted((x for x in change[m] if int(x['changed_in_version_group_id'])>vg),key=lambda x:int(x['changed_in_version_group_id']))
  ti=int(future[0]['type_id']) if future else int(d['type_id']);t=types[ti]['identifier'] if ti in types and types[ti]['identifier'] in TYPE else None
  category={1:'status',2:'physical',3:'special'}.get(int(d['damage_class_id']),'status')
  mm.append([m,d['identifier'],t,category,mt.get(m,0)])
 tmverified=[n for n in sorted(machines[vg]) if mach[str(n)]['status']=='campaign']
 tnames=['grass-pledge','fire-pledge','water-pledge','frenzy-plant','blast-burn','hydro-cannon','draco-meteor']
 tv={str(m):{'status':'campaign','location':('Laverre City' if family=='xy' else 'Mauville City') if 'pledge' in moves[m]['identifier'] else ('Route 21' if family=='xy' else 'Sootopolis City') if moves[m]['identifier']=='draco-meteor' else ('Snowbelle City' if family=='xy' else 'Mauville City'),'conditions':'Draco Meteor: Dragon-type, amizade alta; Pledge: iniciais; demais: iniciais em forma final. Compatibilidade específica da versão.','source':f'https://www.serebii.net/{"xy" if family=="xy" else "omegarubyalphasapphire"}/movetutor.shtml'} for m in moves if moves[m]['identifier'] in tnames}
 eligible={str(i):sorted([list(x) for x in learn[vg][i] if x[1]==1 or x[1]==4 and mt.get(x[0]) in tmverified or x[1]==3 and str(x[0]) in tv]) for i in pre}
 # Native DexNav egg move: primary legality table expressly permits egg move bonus for slot except Rock Smash.
 egg={}
 if family=='ao':
  nav={x['id']:x['path'][2] for x in cands if x['stage']=='campaign' and x['dexnav']}
  for i in pre:
   if i not in nav:continue
   for r in learn[vg][i]:
    if r[1]==2:
     key=f'{i}:{r[0]}';egg[key]={'type':'DexNav','source':nav[i]}
     if list(r) not in eligible[str(i)]:eligible[str(i)].append(list(r))
 # Direct same-version breeding chains, no implied multi-generation transfers.
 choices={'starter-kalos':[[650,651,652],[653,654,655],[656,657,658]],'starter-kanto':[[1,2,3],[4,5,6],[7,8,9]],'fossil-kalos':[[696,697],[698,699]]} if family=='xy' else {'starter-hoenn':[[252,253,254],[255,256,257],[258,259,260]],'fossil-hoenn':[[345,346],[347,348]],'cosplay-pikachu':[[i] for i in range(10080,10086)]}
 def conflicts(a,b):
  for opts in choices.values():
   aa=next((n for n,v in enumerate(opts) if parent_sp(a) in v or a in v),None);bb=next((n for n,v in enumerate(opts) if parent_sp(b) in v or b in v),None)
   if aa is not None and bb is not None and aa!=bb:return True
  return False
 fathers=defaultdict(list)
 for i in pre:
  if stat[i]['gender']>=254 or 15 in stat[i]['eggGroups'] or 13 in stat[i]['eggGroups'] or i in range(10080,10086):continue
  for m,me,l in eligible[str(i)]:
   if me!=2:fathers[m].append((i,me,l))
 for i in pre:
  if i in range(10080,10086) or i in (313,314) or family_root(parent_sp(i))!=parent_sp(i):continue
  mothers=[j for j in pre if family_root(parent_sp(j))==parent_sp(i) and stat[j]['gender'] not in (0,255) and 15 not in stat[j]['eggGroups'] and 13 not in stat[j]['eggGroups'] and j not in range(10080,10086)]
  for r in learn[vg][i]:
   if r[1]!=2 or str(i)+':'+str(r[0]) in egg:continue
   m=r[0];options=[]
   for fa,me,lv in fathers[m]:
    for mo in mothers:
     groups=set(stat[fa]['eggGroups'])&set(stat[mo]['eggGroups'])
     if groups and not conflicts(fa,mo):options.append((me!=1,fa,mo,me,lv,min(groups)))
   if options:
    _,fa,mo,me,lv,gr=min(options);egg[f'{i}:{m}']={'type':'breeding','fatherSpeciesId':fa,'motherSpeciesId':mo,'fatherMethod':me,'fatherLevel':lv,'sharedEggGroup':gr}
    if list(r) not in eligible[str(i)]:eligible[str(i)].append(list(r))
 for r in eligible.values():r.sort()
 # Battle transformations: item availability from version-specific guide and exact stats from personal table.
 mega={}
 gweb='xy' if family=='xy' else 'omegarubyalphasapphire'
 megafile=WEB/('www_serebii_net_'+gweb+'_megaevolutions_shtml.html')
 bysp=defaultdict(list)
 for x in table_rows(megafile):
  if len(x)>10 and re.fullmatch(r'#\d+',x[0]):bysp[int(x[0][1:])].append(x[-1])
 for i,d in stat.items():
  if i<=721 or i not in fbyid:continue
  f=fbyid[i];sp=parent_sp(i)
  if f['is_mega']!='1' and 'primal' not in f['identifier'] and f['is_battle_only']!='1':continue
  if f['is_mega']=='1':
   ls=bysp.get(sp,[]);place=ls[min(form_idx(i)-1,len(ls)-1)] if ls else ''
   st='campaign' if sp in pre and place else 'postgame' if sp in post and place else 'unavailable'
   if family=='xy':
    if 'Postgame' in place or sp in (150,282):st='postgame' if sp in pre or sp in post else 'unavailable'
    if sp in (257,380,381) or 'Event' in place:st='unavailable'
    if sp==6 and ((g=='x' and pslug(i).endswith('-y')) or (g=='y' and pslug(i).endswith('-x'))):st='unavailable'
    if sp==150 and ((g=='x' and pslug(i).endswith('-y')) or (g=='y' and pslug(i).endswith('-x'))):st='unavailable'
   else:
    if any(z in place.lower() for z in ('delta episode','delta','battle resort','after rematch','ss tidal')) and sp not in (380,381):st='postgame' if sp in pre or sp in post else 'unavailable'
    if sp==380:st='campaign' if g=='alpha-sapphire' and 380 in pre else 'unavailable';place='Latias presenteada em Southern Island já segura Latiasite (AS)'
    if sp==381:st='campaign' if g=='omega-ruby' and 381 in pre else 'unavailable';place='Latios presenteado em Southern Island já segura Latiosite (OR)'
    if sp==384:st='postgame';place='Delta Episode, Rayquaza conhece Dragon Ascent'
    if sp==445:st='pending';place+='; Platinum Rank de Secret Base requer flags de bases externas; não certificado como nativo solo'
    if sp==719:st='unavailable'
   kind='mega';condition='Mega Ring/Bracelet após Korrina (XY) / Southern Island (ORAS); uma Mega por batalha; pedra correspondente (não adiciona novo Pokémon).'
  elif 'primal' in f['identifier']:
   kind='primal';st='campaign' if family=='ao' and sp in pre and ((g=='omega-ruby' and sp==383) or (g=='alpha-sapphire' and sp==382)) else 'unavailable';place='Red/Blue Orb recebido após encontro da Cave of Origin (respectiva capa)';condition='Reversão Primal automática em batalha, diferente de Mega Evolution.'
  else:
   kind='battle-only';st='campaign' if sp in pre else 'postgame' if sp in post else 'unavailable';place='Forma temporária de batalha, não seleção permanente';condition='Condição própria da espécie (habilidade/movimento/clima); não presumir acesso permanente.'
   if sp==555 and sp not in ha:st='pending'
  mega[str(i)]={'baseSpeciesId':sp,'variantId':i,'kind':kind,'status':st,'location':place,'conditions':condition,'types':d['types'],'baseStats':d['stats'],'abilities':d['normal'],'source':f'https://www.serebii.net/{gweb}/megaevolutions.shtml' if kind=='mega' else PROOT+'PKHeX.Core/PersonalInfo/Info/PersonalInfo6'+('XY' if family=='xy' else 'AO')+'.cs'}
 # Record cosmetic / native form evidence separate from permanent variants and regional/national Dex.
 cosmetics={}
 for sp in sorted({x['sp'] for x in slotsdata if x['form'] and x['stage']=='campaign'}):
  fs=sorted({x['form'] for x in slotsdata if x['sp']==sp and x['stage']=='campaign'})
  cosmetics[str(sp)]={'formIndexes':fs,'source':f'pkhex:encounter_{file}.pkl','status':'regional-choice' if sp in (664,665) else 'all-random-native' if sp==201 else 'native-slots'}
 dexordered=[]
 for dex in dexids:
  for no,sp in sorted(poked[dex]):
   if sp not in dexordered:dexordered.append(sp)
 statsout={str(i):{'baseStats':stat[i]['stats'],'evYield':stat[i]['evYield']} for i in sorted(set(pre)|set(post))}
 d={'source':REV,'sourceRevision':REV,'gameVersion':g,'versionId':vid,'versionGroupId':vg,'versionGroup':group,'generation':6,'cutoff':'before-first-champion','platform':'nintendo-3ds','releaseJapan':date,'entries':entries(pre,'campaign'),'postgameEntries':entries(post,'postgame'),'moves':mm,'abilities':[[i,x['identifier']] for i,x in sorted(abilities.items())],'hmLoc':{str(n):mach[str(n)]['location'] for n in machines[vg] if n>=101},'versionDex':{'scope':'regional','speciesIds':dexordered,'source':POKE+'/pokemon_dex_numbers.csv','pokedexIds':dexids},'nationalDex':{'scope':'national','maxSpeciesId':721,'speciesIds':list(range(1,722)),'source':POKE+'/pokemon_species.csv'},'rules':{'abilitySystem':'normal-and-proven-hidden','natureSystem':'modern-natures','statSystem':'iv-ev','damageCategory':'move','moveReminder':True,'fieldMoves':[moves[mid]['identifier'] for n,mid in machines[vg].items() if n>=101 and n in tmverified],'excludedMachineNumbers':sorted(n for n in machines[vg] if n not in tmverified),'excludedMachineReasons':{str(n):mach[str(n)]['status'] for n in machines[vg] if n not in tmverified},'tutorPolicy':{'verifiedMoveIds':sorted(map(int,tv)),'conditions':'Campanha: Pledges, finais de iniciais, Draco Meteor. Battle Maison/Resort é pós.'},'learnsetsAreCompatibilityOnly':True,'reusableTMs':True,'evCapPerStat':252,'evCapTotal':510,'megaEvolution':'battle-only','primalReversion':'battle-only'},'machineAccess':{'verifiedNumbers':tmverified,'scope':'before-first-champion','source':f'https://www.serebii.net/{gweb}/tmhm.shtml','evidence':mach},'tutorAccess':{'verifiedMoveIds':sorted(map(int,tv)),'scope':'before-first-champion','source':f'https://www.serebii.net/{gweb}/movetutor.shtml','evidence':tv},'eggAccess':{'status':'partial','scope':'before-first-champion','source':POKE+'/pokemon_moves.csv; '+PROOT+'PKHeX.Core/Legality/Encounters/Templates/Gen6/EncounterSlot6AO.cs','evidence':egg},'eligibleMoveRelations':eligible,'hiddenAbilityEvidence':{str(i):{'source':ha[i],'condition':'Horda XY / DexNav ORAS / Cosplay gift; ou evolução/criação de exemplar nativo com HA'} for i in ha if i in pre and stat[i]['hidden']},'speciesStats':statsout,'battleTransformations':mega,'cosmeticForms':cosmetics,'exclusiveChoiceGroups':choices,'sources':{'pokeapi':POKE,'pkhexRevision':PKREV,'encounters':PROOT+f'PKHeX.Core/Resources/legality/wild/Gen6/encounter_{file}.pkl','personal':PROOT+f'PKHeX.Core/Resources/byte/personal/personal_{family}','evolution':POKE+'/pokemon_evolution.csv','stages':f'https://www.serebii.net/{gweb}/items.shtml','fossils':'https://bulbapedia.bulbagarden.net/wiki/Fossil','legendary':'https://www.serebii.net/omegarubyalphasapphire/legendary.shtml'},'spriteDirectory':'generation-vi/'+group}
 d['contentScope']={'includedDlc':[]}
 d['formSpeciesIds']={str(i):parent_sp(i) for i in sorted(set(pre)|set(post)) if i>721}
 d['hiddenAbilitySlots']=[[i,stat[i]['hidden']] for i in sorted(pre) if i in ha and stat[i]['hidden'] and (stat[i]['hidden'] not in stat[i]['normal'] or i in range(10080,10086))]
 d['hiddenAbilityProofs']={f"{i}:{stat[i]['hidden']}":{'source':PROOT+'PKHeX.Core/Legality/Encounters/Templates/Gen6/EncounterSlot6'+('XY' if family=='xy' else 'AO')+'.cs','locator':ha[i],'conditions':'Horda XY; DexNav ORAS; Cosplay ou evolução/criação nativa conforme a prova.'} for i in pre if i in ha and stat[i]['hidden'] and (stat[i]['hidden'] not in stat[i]['normal'] or i in range(10080,10086))}
 d['eggAccess']['proofConvention']='Chave speciesId:moveId. Breeding: os pais e método/nível correspondem às entradas nativas e eligibleMoveRelations; Day Care Route 7 (XY) ou Route 117 (ORAS). DexNav: slot nativo permite bônus egg move.'
 audit={'game':g,'wildSpecies':len({x['sp'] for x in slotsdata}),'campaignSpecies':len({parent_sp(i) for i in pre}),'campaignVariants':len(pre),'postgameVariants':len(post),'regionalDex':len(dexordered),'nativeHAs':len(d['hiddenAbilityEvidence']),'eligibleRelations':sum(map(len,eligible.values())),'compatibleRelations':sum(len(x[6]) for x in d['entries']),'verifiedMachines':len(tmverified),'verifiedEggRelations':len(egg),'campaignMegas':sum(x['kind']=='mega' and x['status']=='campaign' for x in mega.values()),'campaignPrimal':sum(x['kind']=='primal' and x['status']=='campaign' for x in mega.values()),'pendingEvolutions':sorted(set(pending)), 'excludedOrPendingPaths':[x for x in cands if x['stage'] in ('excluded','pending')],'sourceWildSlots':len(slotsdata),'notCertifiedSpecies':sorted(set(species)-{parent_sp(i) for i in pre|post})}
 for name,data in [(g,d),(g+'-audit',audit)]:
  p=OUT/(name+'.json');raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode();p.write_bytes(raw);print(name,len(raw),hashlib.sha256(raw).hexdigest())
 print({k:v for k,v in audit.items() if k not in ('pendingEvolutions','excludedOrPendingPaths','notCertifiedSpecies')})
 return d,audit
if __name__=='__main__':
 OUT.mkdir(exist_ok=True)
 for g in GAMES:build(g)
