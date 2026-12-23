#!/usr/bin/env python3
"""Verify all RBY TM numbers against acquisition rows in pinned disassembly."""
import argparse,json,pathlib,re
a=argparse.ArgumentParser();a.add_argument('--rom-dir',required=True);a.add_argument('--catalog-dir',required=True);x=a.parse_args()
root=pathlib.Path(x.rom_dir);out=pathlib.Path(x.catalog_dir)
versions={'red':('pokered','1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7'),'blue':('pokered','1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7'),'yellow':('pokeyellow','b452f2ab07185075140061c5084ab866d5e4a794')}
for game,(repo,rev) in versions.items():
 p=root/f'{repo}-{rev}'; names=re.findall(r'^\s*add_tm\s+(\w+)',(p/'constants/item_constants.asm').read_text(),re.M)[:50]; assert len(names)==50
 sources={}
 files=[*p.glob('data/maps/objects/*.asm'),*p.glob('scripts/*.asm'),p/'data/items/marts.asm',p/'data/events/prizes.asm']
 for n,move in enumerate(names,1):
  refs=[]
  for f in files:
   rel=f.relative_to(p)
   if 'CeruleanCave' in str(rel):continue
   for line,s in enumerate(f.read_text().splitlines(),1):
    if not re.search(r'\bTM_'+move+r'\b',s):continue
    # Accept object item, shop list, prize item and actual NPC grant instruction.
    if not re.search(r'^\s*(?:object_event|script_mart|db|lb bc),?\s',s):continue
    refs.append({'path':str(rel),'line':line,'evidence':s.strip()})
  assert refs,(game,n,move)
  sources[str(n)]=refs
 dpath=out/(game+'.json');d=json.loads(dpath.read_text());base=f'https://github.com/pret/{repo}/tree/{rev}'
 d['sources']['machines']=base
 d['machineAccess']={'verifiedNumbers':list(range(1,51)),'source':base,'scope':'before-first-champion','evidence':sources}
 dpath.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
 print(game,len(sources),'TM numbers verified')
