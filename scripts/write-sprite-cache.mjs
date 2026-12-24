import {readFileSync,readdirSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {resolve,dirname,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

/** Same-origin cache of exact, pinned static sprite bytes; runtime continues to
 * use the original edition's upstream assets for uncached images. */
export function writeSpriteCache(root,outDir,write=process.env.VITE_DEXU_LOCAL_SPRITES==='1'){
 const base=resolve(root,'assets/sprite-cache'),index=JSON.parse(readFileSync(resolve(root,'src/data/local-sprite-cache.json'),'utf8'))
 const manifest=JSON.parse(readFileSync(join(base,'manifest.json'),'utf8'));const expected=new Set(index),seen=new Set();let total=0
 assert.equal(expected.size,index.length);assert.deepEqual([...expected].sort(),Object.keys(manifest.files).sort());assert.match(manifest.revision,/^[0-9a-f]{40}$/);for(const rec of Object.values(manifest.files)){assert.match(rec.sha256,/^[0-9a-f]{64}$/);assert(Number.isSafeInteger(rec.bytes)&&rec.bytes>0)}
 const dest=resolve(root,outDir,'sprites/fast',manifest.revision)
 if(write)rmSync(dest,{recursive:true,force:true})
 const packs=readdirSync(base).filter(n=>/^pack-\d+\.json$/.test(n)).sort();if(!packs.length){if(write)throw Error('Prepare sprite cache: python scripts/prepare-sprite-cache.py');console.log('Sprite cache manifest verified (packs not generated).');return}
 for(const file of packs){
  for(const [asset,record] of Object.entries(JSON.parse(readFileSync(join(base,file),'utf8')))){
   assert.match(asset,/^(?:versions\/generation-[ivx]+\/[a-z0-9-]+(?:\/(?:transparent|icons))?|other\/home)\/\d+\.png$/)
   assert(expected.has(asset)&&!seen.has(asset),asset);seen.add(asset)
   const bytes=Buffer.from(record.base64,'base64')
   assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256,asset);assert.equal(record.sha256,manifest.files[asset].sha256,asset);assert.equal(bytes.length,manifest.files[asset].bytes,asset)
   assert.deepEqual(bytes.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]))
   total+=bytes.length
   if(write){const path=resolve(dest,asset);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,bytes)}
  }
 }
 assert.deepEqual([...seen].sort(),[...expected].sort())
 console.log(`Sprite cache: ${seen.size} imagens originais, ${(total/1024/1024).toFixed(2)} MiB${write?' publicadas':' verificadas'}.`)
}
if(process.argv[1]?.endsWith('write-sprite-cache.mjs'))writeSpriteCache(process.cwd(),'dist',false)
