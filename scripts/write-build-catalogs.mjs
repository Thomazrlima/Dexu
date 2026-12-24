import {mkdirSync,writeFileSync,renameSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
/** Write audited JSON one title at a time, outside Rollup's retained asset graph.
 * Availability is published last, so an interrupted build cannot advertise a
 * missing dataset. A fresh build never requires a network service. */
export function writeCatalogOutputs(root,outDir,ids,load) {
 const directory=resolve(root,outDir,'datasets');mkdirSync(directory,{recursive:true});const manifest=join(directory,'available-games.json');rmSync(manifest,{force:true})
 for(const id of ids){
  if(!/^[a-z0-9-]+$/.test(id))throw Error('Invalid game output ID')
  const compressed=process.env.VITE_DEXU_GZIP_CATALOGS==='1';const plain=join(directory,id+'-sample.json');const file=compressed?plain+'.gz':plain,tmp=file+'.tmp';const dataset=load(id);const json=JSON.stringify(dataset);const original=Buffer.from(json,'utf8');const payload=compressed?gzipSync(original,{level:9}):original;if(compressed&&!gunzipSync(payload).equals(original))throw Error('Catalog compression mismatch: '+id);rmSync(compressed?plain:plain+'.gz',{force:true});writeFileSync(tmp,payload);renameSync(tmp,file)
  console.log(`audited catalog ${id}: ${(Buffer.byteLength(json)/1024/1024).toFixed(2)} MiB`)
 }
 writeFileSync(manifest+'.tmp',JSON.stringify(ids));renameSync(manifest+'.tmp',manifest)
}
