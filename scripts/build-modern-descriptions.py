#!/usr/bin/env python3
"""Build version-specific, non-official short PT-BR adaptations, never bulk raw game prose."""
import argparse, csv, json, re, pathlib, hashlib, collections, unicodedata, random, time, difflib
P=argparse.ArgumentParser()
P.add_argument('--csv',required=True);P.add_argument('--national',required=True);P.add_argument('--model-dir',required=True);P.add_argument('--out',required=True);P.add_argument('--cache',required=True);P.add_argument('--batch',type=int,default=64);P.add_argument('--threads',type=int,default=3);P.add_argument('--limit',type=int);P.add_argument('--overrides');P.add_argument('--games',choices=['v','vi','vii','viii','ix','all'],default='all');P.add_argument('--prior');a=P.parse_args()
csvdir=pathlib.Path(a.csv);out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True);cache=pathlib.Path(a.cache)
sourceRevision='acf7a9d3a061c6865648e8dc6ce970ae664962fc'
modelRevision='884d2305736eb9c15e297bd2cb7fc95727283b32'
all_versions={17:('black',649,'v'),18:('white',649,'v'),21:('black-2',649,'v'),22:('white-2',649,'v'),23:('x',721,'vi'),24:('y',721,'vi'),25:('omega-ruby',721,'vi'),26:('alpha-sapphire',721,'vi'),27:('sun',809,'vii'),28:('moon',809,'vii'),29:('ultra-sun',809,'vii'),30:('ultra-moon',809,'vii'),31:('lets-go-pikachu',809,'vii'),32:('lets-go-eevee',809,'vii'),33:('sword',905,'viii'),34:('shield',905,'viii'),37:('brilliant-diamond',905,'viii'),38:('shining-pearl',905,'viii'),39:('legends-arceus',905,'viii'),40:('scarlet',1025,'ix'),41:('violet',1025,'ix'),47:('legends-za',1025,'ix')}
versions={v:g for v,(g,n,w) in all_versions.items() if a.games in ('all',w)}
max_species={v:all_versions[v][1] for v in versions}
prior={}
if a.prior:
 for file in pathlib.Path(a.prior).glob('*.json'):
  d=json.loads(file.read_text())
  if 'entries' not in d:continue
  for i,t in d['entries'].items():
   h=d.get('sourceHashes',{}).get(i)
   if h:prior[(int(i),h)]=(t,int(i) in d.get('aiReviewedIds',[]))
official=13;english=9
def normalize(s):return re.sub(r'\s+',' ',s.replace('\u00ad','').replace('POKéMON','Pokémon').replace('POKÉMON','Pokémon').replace('POKEMON','Pokémon')).strip()
def sha(s):return hashlib.sha256(s.encode('utf8')).hexdigest()
def filehash(f):return hashlib.sha256(f.read_bytes()).hexdigest()
names={i:n for i,n,*_ in json.load(open(a.national))['entries']}
# Old cartridge uppercase names are spelling/lexical markers, not emphasis.
canonical={n.casefold():n for n in names.values()}
# Keep known proper name casing; old names with straight and curly apostrophe both supported.
rare_names=[n for n in names.values() if len(n)>3 and n not in ('Mew','Muk','Onix','Ditto','Seel','Golem','Persian','Primeape','Machop')]
name_re=re.compile(r'(?<![\w])('+'|'.join(re.escape(n) for n in sorted(names.values(),key=len,reverse=True))+r')(?![\w])',re.I)
def case_names(s):
 return name_re.sub(lambda m:canonical.get(m.group(0).casefold(),m.group(0)) if m.group(0).isupper() else m.group(0),s)
def split(s):
 # Do not split a name such as Mr. Mime or an abbreviation.
 s=s.replace('Mr. Mime','Mr§ Mime').replace('MR. MIME','Mr§ Mime').replace('No. ','No§ ')
 parts=[x.replace('§','.').strip() for x in re.split(r'(?<=[.!?])\s+',s) if x.strip()]
 return parts or [s]
raw=collections.defaultdict(dict);official_count=0
with open(csvdir/'pokemon_species_flavor_text.csv',newline='',encoding='utf8') as f:
 for r in csv.DictReader(f):
  i,v,l=map(int,(r['species_id'],r['version_id'],r['language_id']))
  if v not in versions or i>max_species[v]:continue
  if l==official:official_count+=1
  if l==english:
   assert i not in raw[v],(v,i)
   raw[v][i]=r['flavor_text']
assert official_count==0
assert all(raw[v] for v in versions)
# Choose one distinctive meaningful sentence per source text, preserving per-version differences.
selected={};seen_by_species=collections.defaultdict(dict)
for v in versions:
 for i,text in raw[v].items():
  norm=case_names(normalize(text));parts=split(norm)
  key=(i,norm)
  if key not in seen_by_species[i]:
   seen_by_species[i][key]=parts
for i,versions_for_species in seen_by_species.items():
 first=collections.Counter(parts[0] for parts in versions_for_species.values())
 for key,parts in versions_for_species.items():
  s=parts[0]
  if first[s]>1 and len(parts)>1:
   # If two descriptions share a first sentence but differ otherwise, keep a distinctive line when possible.
   distinct=[p for p in parts[1:] if sum(p in other for other in versions_for_species.values())==1]
   if distinct:s=distinct[0]
  if len(s.split())<4 and len(parts)>1:
   s=' '.join(parts[:2]) if s==parts[0] else s
  # Replace reference to the entry's own species by generic subject only where exact and grammatically safe.
  # Keep English source text for model inference only; never save raw text in public dataset.
  selected[key]=s
tasks=sorted(set(selected.values()))
# Reuse previously adapted texts only when identical full source-row hash and species prove correspondence.
exact_reuse={(v,i):prior[(i,sha(t))] for v,rs in raw.items() for i,t in rs.items() if (i,sha(t)) in prior}
needed={selected[(i,case_names(normalize(t)))] for v,rs in raw.items() for i,t in rs.items() if (v,i) not in exact_reuse}
# Game cartridge soft hyphens are explicit; join only those verified across a line break.
# Keep the original summary hash stable as the source locator, never change source row hashes.
input_for={sha(x):x for x in tasks}
for v,rs in raw.items():
 for i,text in rs.items():
  old=selected[(i,case_names(normalize(text)))];h=sha(old);new=old
  for pair in re.finditer(r'(\w+)\u00ad\s+(\w+)',text):
   x,y=pair.groups();new=re.sub(r'(?<!\w)'+re.escape(x)+r'\s+'+re.escape(y)+r'(?!\w)',x+y,new,flags=re.I)
  new=re.sub(r'(?<=[\w])-\s+(?=[\w])','-',new)
  new=re.sub(r'POKé\s+MON','Pokémon',new,flags=re.I)
  if new!=old:input_for[h]=new

overrides=json.loads(pathlib.Path(a.overrides).read_text()) if a.overrides else {}
if cache.exists(): translations=json.loads(cache.read_text())
else:translations={}
pending=[s for s in tasks if s in needed and sha(s) not in translations and sha(s) not in overrides]
if a.limit is not None:pending=pending[:a.limit]
print(sum(len(raw[v]) for v in versions),'entries, unique full text',len({normalize(t) for v in raw.values() for t in v.values()}),'unique summary inputs',len(tasks),'pending',len(pending),flush=True)
if pending:
 import ctranslate2,sentencepiece as spm
 model=pathlib.Path(a.model_dir);trans=ctranslate2.Translator(str(model),device='cpu',compute_type='int8',intra_threads=a.threads,inter_threads=1)
 src=spm.SentencePieceProcessor(model_file=str(model/'source.spm'));dst=spm.SentencePieceProcessor(model_file=str(model/'target.spm'))
 t0=time.time()
 for start in range(0,len(pending),a.batch):
  batch=pending[start:start+a.batch]
  inp=[['>>pob<<']+src.encode(input_for[sha(x)],out_type=str)+['</s>'] for x in batch]
  result=trans.translate_batch(inp,beam_size=2,max_decoding_length=112,no_repeat_ngram_size=3,repetition_penalty=1.05)
  for text,r in zip(batch,result):translations[sha(text)]=dst.decode(r.hypotheses[0]).strip()
  temp=cache.with_suffix('.tmp');temp.write_text(json.dumps(translations,ensure_ascii=False,separators=(',',':')));temp.replace(cache)
  print(f'{min(start+a.batch,len(pending))}/{len(pending)} {time.time()-t0:.1f}s',flush=True)
# Quality screening is intentionally conservative: mechanical checks, never a claim of human review.
pt_stops=set('a o as os de da do das dos e em com para por que se um uma uns umas no na nos nas ao aos à às é são seu sua seus suas ele ela quando como mais muito pode pelo pela esse essa este esta mesmo não sem até tem têm'.split())
en_stops=set('the and is are it its this that with in on for to of from as by be has have will when which can not'.split())
def clean_output(s,text):
 s=re.sub(r'\s+',' ',s).strip();s=re.sub(r'\bPok[eé]mon\b','Pokémon',s,flags=re.I)
 s=case_names(s)
 # Domain glossary and common wrapping residues: preserve exact proper names and translate terms in context.
 for old,new in {'handstand':'parada de mãos','BERRIES':'frutos','Berry':'fruto','STONEs':'pedras elementais','STONES':'pedras elementais','elemento pedras elementais':'pedras elementais','saco de flotação':'bolsa de flutuação','TREINADOR':'treinador','TELEPORTS':'teletransportes','TELEPORT':'teletransporte','POKéDEX':'Pokédex','POKÉDEX':'Pokédex','Pokebola':'Poké Bola','Pokéball':'Poké Bola','en vironment':'ambiente','environ ment':'ambiente','arredondamentos':'arredores','a posição do seu corpo':'a composição do seu corpo'}.items():
  if old=='a posição do seu corpo' and 'com position' not in text:continue
  s=s.replace(old,new)
 type_pt={'BUG':'Inseto','FIRE':'Fogo','WATER':'Água','GRASS':'Planta','ROCK':'Pedra','GROUND':'Terrestre','ELECTRIC':'Elétrico','PSYCHIC':'Psíquico','ICE':'Gelo','FIGHTING':'Lutador','POISON':'Venenoso','GHOST':'Fantasma','DRAGON':'Dragão','DARK':'Sombrio','STEEL':'Aço','FLYING':'Voador','NORMAL':'Normal'}
 for old,new in type_pt.items():
  s=re.sub(r'Pokémon\s+'+old+r'\b','Pokémon do tipo '+new,s)
  s=re.sub(r'\b'+old+r'\s+Pokémon','Pokémon do tipo '+new,s)
  s=re.sub(r'\btipo\s+'+old+r'\b','tipo '+new,s)
 if 'bulb' in text.lower() and re.search(r'back|plant|nutrient',text,re.I):
  s=re.sub(r'\bA lâmpada\b','O bulbo',s,flags=re.I);s=re.sub(r'\blâmpada\b','bulbo',s,flags=re.I)
 # Brazilian Portuguese surface cleanup only; no semantic invention.
 s=s.replace('Pensa-se que','Acredita-se que').replace('Diz-se que','Dizem que').replace('É dito que','Dizem que')
 s=re.sub(r'^Ele (?=[a-záéíóúâêôç])','',s);s=re.sub(r'^Ela (?=[a-záéíóúâêôç])','',s)
 if s:s=s[0].upper()+s[1:]
 if s and s[-1] not in '.!?':s+='.'
 return s
def num(s):return collections.Counter(re.sub(r'[.,]','',n) for n in re.findall(r'(?<!\w)\d+(?:[.,]\d+)*(?!\w)',s))
units=[(r'\bmiles?\b',r'\bmilhas?\b'),(r'\bfeet\b|\bfoot\b',r'\bp[eé]s?\b'),(r'\binches?\b',r'\bpolegadas?\b'),(r'\bpounds?\b|\blbs?\b',r'\blibras?\b|\blbs?\b'),(r'\b(?:kilometers?|kilometres?)\b',r'\bquil[oô]metros?\b|\bkm\b'),(r'\b(?:meters?|metres?)\b',r'\bmetros?\b'),(r'\b(?:centimeters?|centimetres?)\b',r'\bcent[ií]metros?\b|\bcm\b'),(r'\bkilograms?\b',r'\bquilos?\b|\bquilogramas?\b|\bkg\b'),(r'\bFahrenheit\b|°F',r'\bFahrenheit\b|°\s*F'),(r'\bCelsius\b|°C',r'\bCelsius\b|°\s*C')]
def normalized_token(s):return re.sub(r'[^0-9a-z]','',unicodedata.normalize('NFKD',s.casefold()).encode('ascii','ignore').decode())
def check(text,translation):
 y=clean_output(translation,text)
 if len(y)<12 or len(y)>320 or len(y.split())<3:return None,'length'
 if '⁇' in y or '>>' in y or '<unk>' in y or '\ufffd' in y:return None,'unknown-token'
 words=re.findall(r'\b[\wÀ-ÿ]+\b',y.casefold())
 if not (set(words)&pt_stops) and not re.search(r'[ãõçáéíóúâêô]',y):return None,'pt-heuristic'
 if len(set(words)&en_stops)>max(2,len(set(words)&pt_stops)):return None,'english-residue'
 if num(text)!=num(y):return None,'numeric-mismatch'
 for english_unit,pt_unit in units:
  if re.search(english_unit,text,re.I) and not re.search(pt_unit,y,re.I):return None,'unit-mismatch'
 sentences=re.split(r'(?<=[.!?])\s+',y)
 if len(sentences)!=len(set(x.casefold() for x in sentences)):return None,'repetition'
 # Exact Pokemon names if mentioned. Allow simple token spelling repair only when one clear near-match exists.
 proper=[m.group(0) for m in name_re.finditer(text) if m.group(0)[0].isupper()]
 for n in proper:
  if re.search(r'(?<!\w)'+re.escape(n)+r'(?!\w)',y,re.I):continue
  nt=normalized_token(n)
  if len(nt)<5: return None,'name-mismatch'
  candidates=[w for w in re.findall(r'\b[\wÀ-ÿ]+\b',y) if (normalized_token(w)[:3]==nt[:3] and difflib.SequenceMatcher(None,normalized_token(w),nt).ratio()>=.84)]
  if len(set(candidates))==1:
   y=re.sub(r'(?<!\w)'+re.escape(candidates[0])+r'(?!\w)',n,y,count=1)
  else:return None,'name-mismatch'
 if len(set(re.findall(r'\w+',y)))<4 and len(words)>10:return None,'repetition'
 return y,None
fail=collections.Counter();checks={};coverage={};by_version={};rejected_unique={}
for v,g in versions.items():
 entries={};hashes={};selected_hashes={};rejected={};reviewed_ids=[];reused_ids=[]
 for i,text in raw[v].items():
  s=selected[(i,case_names(normalize(text)))];h=sha(s)
  hashes[str(i)]=sha(text)
  if (v,i) in exact_reuse:
   result,reviewed=exact_reuse[(v,i)];why=None;reused_ids.append(i)
   if reviewed:reviewed_ids.append(i)
  elif sha(text) in overrides or h in overrides:
   result=normalize(overrides.get(sha(text),overrides.get(h)));why=None
   assert 8<=len(result)<=320 and not re.search(r'>>|⁇|<unk>|\ufffd',result),(h,result)
   reviewed_ids.append(i)
   checks[h]=(result,None)
  else:
   if h not in translations:rejected[str(i)]='translation-pending';continue
   if h not in checks:checks[h]=check(s,translations[h])
   result,why=checks[h]
  if result is None:
   rejected[str(i)]=why;fail[why]+=1;rejected_unique.setdefault(h,{'sourceSelected':s,'machineOutput':translations[h],'reason':why,'references':[]})['references'].append([v,i]);continue
  entries[str(i)]=result
  if (v,i) not in exact_reuse:selected_hashes[str(i)]=h
 summary={'sourceRevision':sourceRevision,'game':g,'versionId':v,'language':'pt-br','official':False,'method':'resumo-adaptado','review':'automatic-screened-with-ai-spot-corrections-not-human-reviewed','source':'https://github.com/PokeAPI/pokeapi/blob/'+sourceRevision+'/data/v2/csv/pokemon_species_flavor_text.csv','sourceLanguage':'en','sourceLanguageId':9,'sourceHashes':hashes,'selectedSourceHashes':selected_hashes,'entries':entries,'aiReviewedIds':sorted(reviewed_ids),'unavailable':sorted(map(int,rejected)),'notInRelease':{'from':max_species[v]+1,'to':1025} if max_species[v]<1025 else None,'missingSourceIds':sorted(set(range(1,max_species[v]+1))-set(raw[v])),'exactSourceReuseIds':sorted(reused_ids)}
 fn=out/(g+'.json');fn.write_text(json.dumps(summary,ensure_ascii=False,separators=(',',':'))+'\n')
 coverage[g]={'versionId':v,'sourceCount':len(raw[v]),'adaptedCount':len(entries),'aiReviewedCount':len(reviewed_ids),'automaticallyScreenedCount':len(entries)-len(reviewed_ids),'rejectedOrPendingCount':len(rejected),'reasons':dict(collections.Counter(rejected.values())),'sha256':filehash(fn),'bytes':fn.stat().st_size}
 by_version[g]=rejected
index={'sourceRevision':sourceRevision,'sourceCsvSha256':filehash(csvdir/'pokemon_species_flavor_text.csv'),'sourceLanguage':'en','sourceLanguageId':9,'officialPtBrRows':0,'translationModel':{'repository':'gow-solucoes/opus-mt-en-pt-ct2','revision':modelRevision,'original':'Helsinki-NLP/opus-mt-tc-big-en-pt','license':'CC-BY-4.0','targetLanguageTag':'>>pob<<','inference':'CTranslate2 4.8.0, int8, beam2'},'totalSourceRows':sum(len(raw[v]) for v in versions),'uniqueEnglishRows':len({normalize(t) for v in raw.values() for t in v.values()}),'uniqueSummaryInputs':len(tasks),'adaptedEntries':sum(d['adaptedCount'] for d in coverage.values()),'pendingOrRejectedEntries':sum(d['rejectedOrPendingCount'] for d in coverage.values()),'aiReviewedEntries':sum(d['aiReviewedCount'] for d in coverage.values()),'reviewedDistinctInputs':len(overrides),'sourceSoftHyphenCorrections':sum(input_for[sha(x)]!=x for x in tasks if sha(x) not in overrides),'quality':'Unofficial short automatic PT-BR adaptations with mechanical screening and AI spot corrections (not human or native-speaker reviewed). The game-specific source hash is retained for every description. No bulk original EN text distributed. Unknown source or rejected summary is not silently substituted.','games':coverage}
(out/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n')
# Local-only quality audit and rejected rows, not public source prose.
audit={'failures':dict(fail),'rejectedByVersion':by_version,'rejectedUnique':rejected_unique,'samples':[]}
sample_candidates=[(v,i,text) for v,items in raw.items() for i,text in items.items()]
random.Random(42).shuffle(sample_candidates)
for v,i,text in sample_candidates[:128]:
 s=selected[(i,case_names(normalize(text)))];h=sha(s)
 audit['samples'].append({'versionId':v,'speciesId':i,'sourceSelected':s,'output':checks.get(h)})
cache.with_name('qa-local.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(index,ensure_ascii=False),flush=True)
