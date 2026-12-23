from pathlib import Path
import json,struct,csv,hashlib
R=Path('/tmp/dexu-za');S=R/'source';O=R/'output'
d=json.load((O/'legends-za.json').open());a=json.load((O/'legends-za-audit.json').open());e={x[0]:x for x in d['entries']};post={x[0]:x for x in d['postgameEntries']};mv={m[0]:m for m in d['moves']}
assert len(e)==238 and len(post)==5 and not set(e)&set(post)
assert set(post)=={716,717,718,10061,10100} and not {150,719,349,10241,10242,10243,10100,10061}&set(e)
assert d['contentScope']=={'includedDlc':[]} and d['abilities']==[] and d['rules']['abilitySystem']=='none'
assert set(d['formSpeciesIds'])=={str(i) for i in set(e)|set(post) if i>1025}
assert len(d['versionDex']['speciesIds'])==232 and len(d['machineAccess']['verifiedNumbers'])==97 and 54 not in d['machineAccess']['verifiedNumbers']
assert not set(map(int,d['battleTransformations']))&set(e)
b=(S/'lvlmove_za.pkl').read_bytes();n=struct.unpack_from('<H',b,2)[0];off=struct.unpack_from('<'+'H'*(n+1),b,4);p=(S/'personal_za').read_bytes()
f={int(x['pokemon_id']):x for x in csv.DictReader(open('/tmp/dexu-gen6/csv/pokemon_forms.csv')) if int(x['pokemon_id'])>1025 and x['is_battle_only']=='0'}
rawextra=[];level=0;tm=0
for i,x in e.items():
 assert x[5]==[] and d['acquisitionEvidence'][str(i)]['source'].startswith('https://')
 s=d['formSpeciesIds'].get(str(i),i);j=s
 if i!=s:j=struct.unpack_from('<H',p,s*80+24)[0]+int(f[i]['form_order'])-2
 z=b[off[j]:off[j+1]];k=len(z)//3;exact=set(zip(struct.unpack_from('<'+'H'*k,z,0),z[k*2:]));lr={(m,lv) for m,me,lv in x[6] if me==1}
 assert lr<=exact,(i,lr-exact)
 rawextra += [[i,m,l] for m,l in sorted(exact-lr)]
 for m,me,lv in x[6]:
  if me==4:assert 1<=mv[m][4]<=107 and p[j*80+44+(mv[m][4]-1)//8]&(1<<((mv[m][4]-1)%8))
 for m,me,lv in d['eligibleMoveRelations'][str(i)]:
  assert [m,me,lv] in x[6] and me in (1,4)
  if me==4:tm+=1;assert mv[m][4] in d['machineAccess']['verifiedNumbers']
  else:level+=1
assert (level,tm)==(3033,5289)
r={'campaignVariants':len(e),'postgameVariants':len(post),'romLevelRelationsExact':level,'romTMRelsExact':tm,'extraROMLevel0NotInRaw':rawextra,'sourceRevision':d['sourceRevision'],'pkhexRevision':a['pkhexRevision'],'catalogSHA256':hashlib.sha256((O/'legends-za.json').read_bytes()).hexdigest(),'status':'pass'}
(O/'legends-za-rom-qa.json').write_text(json.dumps(r,separators=(',',':')))
print('ZA PASS',level,tm,'additional held',len(rawextra),r['catalogSHA256'])
