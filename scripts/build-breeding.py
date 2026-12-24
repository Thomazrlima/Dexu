import csv,json,pathlib,hashlib
from collections import defaultdict
import sys
root=pathlib.Path(sys.argv[1])
def rows(n):
 return list(csv.DictReader(open(root/(n+'.csv'))))
species=rows('pokemon_species'); groups=defaultdict(list)
for r in rows('pokemon_egg_groups'):groups[int(r['species_id'])].append(int(r['egg_group_id']))
moves={int(r['id']):r['identifier'] for r in rows('moves')}
vgset={3,4,5,6,7,8,9,10,11,14,15,16,17,18,20,23,25}
egg=defaultdict(lambda:defaultdict(set))
for r in rows('pokemon_moves'):
 vg=int(r['version_group_id']);p=int(r['pokemon_id'])
 if vg in vgset and int(r['pokemon_move_method_id'])==2 and p<=1025:egg[vg][p].add(int(r['move_id']))
data={'source':'acf7a9d3a061c6865648e8dc6ce970ae664962fc','hashes':{f:hashlib.sha256((root/(f+'.csv')).read_bytes()).hexdigest() for f in ['pokemon_species','pokemon_egg_groups','moves','pokemon_moves']},'species':{r['id']:[r['identifier'],int(r['generation_id']),int(r['evolves_from_species_id'] or 0),int(r['gender_rate']),groups[int(r['id'])],int(r['hatch_counter'] or 0)] for r in species if int(r['id'])<=1025},'eggMoves':{g:{p:sorted(v) for p,v in d.items()} for g,d in egg.items()},'moves':{i:n for i,n in moves.items() if any(i in v for d in egg.values() for v in d.values())}}
pathlib.Path(sys.argv[2]).write_text(json.dumps(data,separators=(',',':')))
print('species',len(data['species']),'egg groups',len(data['eggMoves']),'bytes',pathlib.Path(sys.argv[2]).stat().st_size)
