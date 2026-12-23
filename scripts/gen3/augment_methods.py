import json,re,collections,hashlib
from pathlib import Path
import build_gen3 as b
ROOT=b.ROOT; O=b.OUT
def tutors(game,repo):
 if repo=='pokeruby':return {}
 root=ROOT/repo; f=root/'data/scripts/move_tutors.inc';txt=f.read_text(); labels={}
 for m in re.finditer(r'^(\w+)::?\s*\n((?:[\t ].*\n)+)',txt,re.M):
  hit=re.search(r'setvar VAR_0x8005, (?:MOVETUTOR|TUTOR_MOVE)_(\w+)',m[2])
  if hit:labels[m[1]]=(hit[1],txt.count('\n',0,m.start())+1)
 out={}
 for p in (root/'data/maps').glob('*/map.json'):
  data=json.loads(p.read_text());scriptfile=p.parent/'scripts.inc';mt=scriptfile.read_text(errors='replace') if scriptfile.exists() else ''
  for obj in data.get('object_events',[]):
   label=obj.get('script','');target=label
   if label not in labels:
    x=re.search(r'^'+re.escape(label)+r'::?\s*\n((?:[\t ].*\n)+)',mt,re.M)
    if x:
     refs=[s for s in labels if s in x[1]]
     if refs:target=refs[0]
   if target not in labels:continue
   move,line=labels[target];mid=b.mvnames[b.norm(move)]
   st=b.stage_map(game,p.parent.name)
   out[str(mid)]={'status':st,'map':p.parent.name,'conditions':'Tutor único por cartucho (flag de ensino); compatibilidade histórica necessária'+('; levar Poké Doll para Copycat' if move=='MIMIC' and 'Copycats' in p.parent.name else ''),'source':'data/scripts/move_tutors.inc:'+str(line),'objectSource':str(p.relative_to(root))+':'+label}
 if repo=='pokefirered':
  # Copycat script condition jumps into the global tutor from an object script.
  q=root/'data/maps/SaffronCity_CopycatsHouse_2F/scripts.inc'
  assert 'checkitem ITEM_POKE_DOLL' in q.read_text() and 'EventScript_MimicTutor' in q.read_text()
  out[str(b.mvnames['mimic'])]={'status':'campaign','map':'SaffronCity_CopycatsHouse_2F','conditions':'Levar Poké Doll; ensina uma vez.','source':'data/maps/SaffronCity_CopycatsHouse_2F/scripts.inc:20–26 + data/scripts/move_tutors.inc:EventScript_MimicTutor'}
  # Cape Brink special function was separately read at the pinned same commit.
  for n,sp in (('frenzyplant',3),('blastburn',6),('hydrocannon',9)):
   out[str(b.mvnames[n])]={'status':'campaign','map':'TwoIsland_CapeBrink_House','conditions':'Somente '+b.title(b.species[sp]['identifier'])+' à frente da equipe, amizade exatamente 255; uma vez. Two Island acessível após o convite de Bill em Cinnabar.','speciesId':sp,'source':'data/scripts/move_tutors.inc:402; src/field_specials.c:CapeBrinkGetMoveToTeachLeadPokemon'}
 return out
def exclusive(game,entries):
 # Each group has multiple options but only one can come from the native campaign save.
 groups={'starter-hoenn':[[252,253,254],[255,256,257],[258,259,260]],'fossil-hoenn':[[345,346],[347,348]],'scanner-clamperl':[[367],[368]]} if game in ('ruby','sapphire','emerald') else {'starter-kanto':[[1,2,3],[4,5,6],[7,8,9]],'fossil-kanto':[[138,139],[140,141]],'fighting-dojo':[[106],[107]]}
 ids=set(entries)
 return {k:[[n for n in opt if n in ids] for opt in opts] for k,opts in groups.items()}
def family_root(i):
 while b.species[i]['evolves_from_species_id'] and int(b.species[i]['evolves_from_species_id']) in b.species:i=int(b.species[i]['evolves_from_species_id'])
 return i
def conflicts(a,c,choices):
 for opts in choices.values():
  aa=next((i for i,ids in enumerate(opts) if a in ids),None);cc=next((i for i,ids in enumerate(opts) if c in ids),None)
  if aa is not None and cc is not None and aa!=cc:return True
 return False
def augment(game):
 p=O/(game+'.json');d=json.loads(p.read_text());a=json.loads((O/(game+'-audit.json')).read_text());repo=b.GAMES[game][3];stats=b.labels(repo)
 spells={str(x[0]):x for x in d['moves']};entries={x[0]:x for x in d['entries']};choices=exclusive(game,entries)
 t=tutors(game,repo);te=[int(k) for k,v in t.items() if v['status']=='campaign']
 eligible=d['eligibleMoveRelations']
 tutor_count=0
 for i,e in entries.items():
  for r in e[6]:
   if r[1]==3 and r[0] in te and t[str(r[0])].get('speciesId',i)==i and r not in eligible[str(i)]:
    eligible[str(i)].append(r);tutor_count+=1
 # Direct one-generation breeding proof, not inferred chains.
 egg={}
 if game in ('ruby','sapphire','emerald'):
  # Father is a male-capable native species, with a non-egg proven move.
  fathers=collections.defaultdict(list)
  for i,e in entries.items():
   if not 0<=int(b.species[i]['gender_rate'])<8:continue
   if any(x in stats[i]['eggGroups'] for x in ('UNDISCOVERED','NO_EGGS_DISCOVERED','DITTO')):continue
   for m,met,lv in eligible[str(i)]:fathers[m].append((i,met,lv))
  for i,e in entries.items():
   if i in (313,314) or family_root(i)!=i:continue # special paired breeding requires separate proof
   mothers=[j for j in entries if family_root(j)==i and int(b.species[j]['gender_rate'])>0 and not any(x in stats[j]['eggGroups'] for x in ('UNDISCOVERED','NO_EGGS_DISCOVERED','DITTO'))]
   for r in e[6]:
    m,met,lv=r
    if met!=2:continue
    candidates=[]
    for f,method,level in fathers[m]:
     for mo in mothers:
      shared=set(stats[f]['eggGroups'])&set(stats[mo]['eggGroups'])
      if not shared or conflicts(f,mo,choices):continue
      candidates.append((method!=1,f,mo,method,level,sorted(shared)))
    if not candidates:continue
    _,f,mo,method,level,shared=min(candidates)
    # Expanded chains requiring a traded/incompatible origin are not claimed.
    incense={298:'mãe Marill/Azumarill com Sea Incense (Mt Pyre)',360:'mãe Wobbuffet com Lax Incense (Mt Pyre)'}.get(i)
    key=str(i)+':'+str(m)
    egg[key]={'targetSpeciesId':i,'moveId':m,'motherSpeciesId':mo,'fatherSpeciesId':f,'sharedEggGroups':shared,'fatherMethodId':method,'fatherLevel':level,'motherNativeEvidence':entries[mo][4][2],'fatherNativeEvidence':entries[f][4][2],'dayCare':'Route 117, Hoenn','conditions':'Pai compatível conhece o golpe; mãe nativa da linha; chocar o ovo'+('; '+incense if incense else '')+('; tutor ou TM pode ser consumível/único' if method!=1 else ''),'source':b.url(repo,'src/data/pokemon/egg_moves.h')}
    if r not in eligible[str(i)]:eligible[str(i)].append(r)
 for x in eligible.values():x.sort()
 d['exclusiveChoiceGroups']=choices
 d['tutorAccess']={'verifiedMoveIds':sorted(te),'scope':'before-first-champion','source':b.url(repo,'data/scripts/move_tutors.inc') if t else None,'evidence':t}
 d['eggAccess']={'scope':'before-first-champion','status':'partial' if egg else 'postgame-only' if repo=='pokefirered' else 'pending','source':b.url(repo,'src/data/pokemon/egg_moves.h'),'evidence':egg}
 d['methodEvidence']['tutor']={'status':'partial' if t else 'unverified','conditions':'Somente IDs com prova script/map pré-Liga; tutor único, condição Cape Brink estrita. Battle Frontier é pós-game.','evidence':t}
 d['methodEvidence']['egg']={'status':'partial' if egg else 'postgame-only' if repo=='pokefirered' else 'pending','conditions':'Cadeia direta com pai/mãe nativos e grupo de ovo em comum; outras relações permanecem pendentes. FRLG Day Care com reprodução é pós-Liga (Four Island).','evidence':egg}
 d['rules']['tutorPolicy']={'conditions':'Elegibilidade individual apenas em tutor de campanha comprovado; vários usos simultâneos de um tutor único não garantidos.','verifiedMoveIds':sorted(te)}
 d['rules']['choicePolicy']='Alternativas de iniciais, fósseis, Scanner e dojo são individuais; não presumir todas no mesmo save. TM e tutor podem ser consumíveis/únicos.'
 a['eligibleRelationCount']=sum(map(len,eligible.values()));a['verifiedTutorRelations']=tutor_count;a['verifiedEggRelations']=len(egg);a['tutorProofs']=t;a['eggProofs']=egg
 for f,x in [(p,d),(O/(game+'-audit.json'),a)]:
  raw=json.dumps(x,ensure_ascii=False,separators=(',',':')).encode();f.write_bytes(raw);print(f.name,len(raw),hashlib.sha256(raw).hexdigest())
 print(game,'tutors',len(te),'relations',tutor_count,'egg',len(egg),'eligible total',a['eligibleRelationCount'])
if __name__=='__main__':
 for g in b.GAMES:augment(g)
