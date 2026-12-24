"""Reconstruct the optional same-origin cache from exact, pinned source assets."""
import base64,concurrent.futures,hashlib,json,os,pathlib,time,urllib.request
root=pathlib.Path(__file__).resolve().parent.parent
assets=root/'assets/sprite-cache'
manifest=json.loads((assets/'manifest.json').read_text())
base='https://raw.githubusercontent.com/PokeAPI/sprites/'+manifest['revision']+'/sprites/pokemon/'
cache=pathlib.Path(os.environ.get('DEXU_SPRITE_SOURCE_CACHE','/tmp/dexu-sprite-cache'));cache.mkdir(parents=True,exist_ok=True)
def get_asset(item):
 key,record=item;url=base+key;path=cache/(hashlib.sha256(url.encode()).hexdigest()+'.png')
 for _ in range(3):
  try:
   data=path.read_bytes() if path.exists() else urllib.request.urlopen(url,timeout=20).read()
   if len(data)!=record['bytes'] or hashlib.sha256(data).hexdigest()!=record['sha256']:raise ValueError('source digest mismatch: '+key)
   path.write_bytes(data)
   return key,{'sha256':record['sha256'],'base64':base64.b64encode(data).decode('ascii')}
  except Exception:
   if path.exists():path.unlink()
   time.sleep(1)
 raise RuntimeError('Source unavailable or digest changed: '+key)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:rows=list(pool.map(get_asset,manifest['files'].items()))
packs=[];pack={};size=0
for key,record in rows:
 length=len(record['base64'])+len(key)+100
 if size+length>220000 and pack:packs.append(pack);pack={};size=0
 pack[key]=record;size+=length
if pack:packs.append(pack)
for old in assets.glob('pack-*.json'):old.unlink()
for i,pack in enumerate(packs):(assets/f'pack-{i:02d}.json').write_text(json.dumps(pack,separators=(',',':'))+'\n')
print(f'Reconstructed {len(rows)} exact sprite assets in {len(packs)} packs.')
