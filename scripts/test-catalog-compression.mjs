import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {writeCatalogOutputs} from './write-build-catalogs.mjs'
const root=mkdtempSync(join(tmpdir(),'dexu-catalog-compression-'))
const id='red',filename=join(root,'dist','datasets',id+'-sample.json')
const original={name:'Pokémon',values:[0,1,2],notes:['fogo','água']}
const previous=process.env.VITE_DEXU_GZIP_CATALOGS
try {
 delete process.env.VITE_DEXU_GZIP_CATALOGS
 writeCatalogOutputs(root,'dist',[id],()=>original)
 const plain=readFileSync(filename)
 process.env.VITE_DEXU_GZIP_CATALOGS='1'
 writeCatalogOutputs(root,'dist',[id],()=>original)
 assert(!existsSync(filename))
 assert(gunzipSync(readFileSync(filename+'.gz')).equals(plain))
 assert.deepEqual(JSON.parse(readFileSync(join(root,'dist','datasets','available-games.json'),'utf8')),[id])
 delete process.env.VITE_DEXU_GZIP_CATALOGS
 writeCatalogOutputs(root,'dist',[id],()=>original)
 assert(!existsSync(filename+'.gz'))
 assert(readFileSync(filename).equals(plain))
 console.log('Compactação por edição preserva os bytes e alterna os formatos corretamente.')
}finally{
 if(previous===undefined)delete process.env.VITE_DEXU_GZIP_CATALOGS;else process.env.VITE_DEXU_GZIP_CATALOGS=previous
 rmSync(root,{recursive:true,force:true})
}
