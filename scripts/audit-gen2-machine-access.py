#!/usr/bin/env python3
"""Verify 49 Gen II native TMs (all but Psych Up) before Red using original maps."""
import argparse,json,pathlib,re
a=argparse.ArgumentParser();a.add_argument('--rom-dir',required=True);a.add_argument('--catalog-dir',required=True);x=a.parse_args()
root=pathlib.Path(x.rom_dir);out=pathlib.Path(x.catalog_dir)
versions={'gold':('pokegold','c44dc94067075f80e4d890cb06687440c9f34ce0'),'silver':('pokegold','c44dc94067075f80e4d890cb06687440c9f34ce0'),'crystal':('pokecrystal','d3fbbe803e2f899c4edb16090cee2b746ccbf42c')}
for game,(repo,rev) in versions.items():
 p=root/f'{repo}-{rev}'; names=re.findall(r'^\s*add_tm\s+(\w+)',(p/'constants/item_constants.asm').read_text(),re.M)[:50]; assert len(names)==50
 sources={}
 files=[*p.glob('maps/*.asm'),p/'data/items/marts.asm']
 for n,move in enumerate(names,1):
  if n==9:continue
  refs=[]
  for f in files:
   rel=f.relative_to(p)
   for line,s in enumerate(f.read_text().splitlines(),1):
    if not re.search(r'\bTM_'+move+r'\b',s):continue
    if not re.search(r'^\s*(?:verbosegiveitem|giveitem|itemball|getitemname|db)\s',s):continue
    refs.append({'path':str(rel),'line':line,'evidence':s.strip()})
  assert refs,(game,n,move)
  sources[str(n)]=refs
 dpath=out/(game+'.json');d=json.loads(dpath.read_text());base=f'https://github.com/pret/{repo}/tree/{rev}'
 d['machineAccess']={'verifiedNumbers':[n for n in range(1,51) if n!=9],'source':base,'scope':'before-first-red','evidence':sources}
 dpath.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
 print(game,len(sources),'native TM numbers verified; TM09 excluded')
