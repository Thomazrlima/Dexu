from pathlib import Path
import struct,csv,json,re,collections,hashlib
D=Path(__file__).parent;S=D/'sources';p=(S/'personal_sv').read_bytes();b=(S/'lvlmove_sv.pkl').read_bytes();n=struct.unpack_from('<H',b,2)[0];off=struct.unpack_from('<'+'H'*(n+1),b,4);assert n==len(p)//80 and off[-1]==len(b)
F={int(x['pokemon_id']):x for x in csv.DictReader(open('/tmp/dexu-gen7/csv/pokemon_forms.csv')) if int(x['pokemon_id'])>1025 and x['is_battle_only']=='0'}
M=list(map(int,re.findall(r'\d+',(S/'PersonalInfo9SV.cs').read_text().split('MachineMoves =>')[1].split('];')[0])));assert len(M)==230
report={'sourceRevision':'64cacb530903be80f5048c866e042cd58bc814ba','sourceFiles':{n:hashlib.sha256((S/n).read_bytes()).hexdigest() for n in ['personal_sv','lvlmove_sv.pkl','PersonalInfo9SV.cs','LearnSource9SV.cs','PersonalTable9SV.cs']},'formIndexNote':'Maushold family3 is form0, family4 form1; PokeAPI default is family4. TM000 unused Mega Punch placeholder means TM number equals machine bit index.','versions':{}}
for g in ['scarlet','violet']:
 file=D/'output'/(g+'.json');d=json.loads(file.read_text());mo={x[0]:x for x in d['moves']};cnt=collections.Counter()
 for e in d['entries']:
  i=e[0];s=d['formSpeciesIds'].get(str(i),i);j=s
  if i!=s:j=struct.unpack_from('<H',p,s*80+24)[0]+int(F[i]['form_order'])-2
  if i==10257:j=925
  if i==925:j=struct.unpack_from('<H',p,s*80+24)[0]
  z=b[off[j]:off[j+1]];k=len(z)//3;exact=set(zip(struct.unpack_from('<'+'H'*k,z,0),z[k*2:]));
  for m,me,lv in d['eligibleMoveRelations'][str(i)]:
   cnt[me]+=1
   if me==1:assert (m,lv) in exact,(g,i,m,lv)
   elif me==4:
    num=mo[m][4];assert M[num]==m and p[j*80+44+num//8]&(1<<(num%8)),(g,i,m,num)
   else:raise AssertionError(me)
 report['versions'][g]={'variantCount':len(d['entries']),'levelRelationsExact':cnt[1],'tmRelationsExact':cnt[4],'discrepancies':0,'catalogSHA256':hashlib.sha256(file.read_bytes()).hexdigest(),'status':'pass'}
(D/'output/sv-rom-qa.json').write_text(json.dumps(report,separators=(',',':'))+'\n');print(report)
