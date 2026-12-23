import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root=process.argv[2]??path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p)))
const data=n=>read('src/data/pending/'+n+'.json')
const m=read('docs/research/16-catalogs-audit.json')
const dex=data('national-dex')
assert.equal(dex.source,m.sourceRevision);assert.equal(dex.entries.length,493)
const species=new Map(dex.entries.map(e=>[e[0],e]))
assert.deepEqual([...species.keys()],Array.from({length:493},(_,i)=>i+1))
const sprites={}
for(const n of ['sprites-gen1-audit','sprites-audit','sprites-audit-gen3','sinnoh-sprites-audit']){
 const s=data(n);assert.equal(s.revision,m.spriteRevision);Object.assign(sprites,s.games)
}
assert.equal(Object.keys(sprites).length,16)
const sha=b=>crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex')
const hash=/^[0-9a-f]{40}$/
const reports=[]
for(const row of m.games){
 const {game,versionId,generation,versionGroupId,cutoff,speciesCount,variantCount,mascot,animation}=row
 const d=game==='soulsilver'?read('src/data/soulsilver-catalog.json'):data(game)
 assert.equal(d.source,m.sourceRevision,game);assert.equal(d.entries.length,variantCount,game)
 if(game!=='soulsilver')assert.deepEqual([d.gameVersion,d.versionId,d.generation,d.versionGroupId,d.cutoff],[game,versionId,generation,versionGroupId,cutoff])
 const ids=new Set(d.entries.map(e=>e[0])),speciesIds=new Set(d.entries.map(e=>e[0]>10000?413:e[0]))
 assert.equal(ids.size,variantCount);assert.equal(speciesIds.size,speciesCount)
 const moves=new Map(d.moves.map(e=>[e[0],e])),abilities=new Set(d.abilities.map(e=>e[0]))
 const maxMove=[0,165,251,354,467][generation]
 const used=new Set(d.entries.flatMap(e=>e[6].map(r=>r[0])))
 assert.ok([...moves.keys()].every(i=>i>0&&(i<=maxMove||(game==='soulsilver'&&!used.has(i)))),game+' non-mainline move')
 const types=['normal','fighting','flying','poison','ground','rock','bug','ghost','fire','water','grass','electric','psychic','ice','dragon',...(generation===1?[]:['dark','steel'])]
 for(const e of d.entries){
  const [id,slug,name,t,proof,a,learn]=e
  assert.ok(slug&&name&&species.get(id>10000?413:id)[2]<=generation)
  assert.ok(Array.isArray(t)&&t.length&&t.length<=2&&t.every(x=>types.includes(x)),game+' type '+id)
  assert.ok(proof[0]&&proof[1]&&(proof[2]||(game==='soulsilver'&&proof[3])),game+' source '+id)
  assert.ok(proof.length<4||ids.has(proof[3]),game+' absent native ancestor '+id)
  assert.ok(generation<=2?a.length===0:a.length>0&&a.length<=2&&a.every(v=>abilities.has(v)),game+' ability '+id)
  for(const [mid,method,level] of learn){assert.ok(mid<=maxMove&&moves.has(mid)&&[1,2,3,4,6].includes(method)&&Number.isInteger(level)&&level>=0&&level<=100,game+' learnset '+id)}
 }
 const compatibility=d.entries.reduce((s,e)=>s+e[6].length,0)
 if(d.postgameEntries){assert.ok(d.postgameEntries.every(e=>!ids.has(e[0])),game+' postgame leaked')}
 if(d.machineAccess){
  assert.equal(d.machineAccess.scope,cutoff);assert.ok(d.machineAccess.source)
  assert.ok(d.machineAccess.verifiedNumbers.every(n=>!d.rules.excludedMachineNumbers?.includes(n)))
 }
 let approvedRows=0
 if(d.eligibleMoveRelations){
  const native=new Map(d.entries.map(e=>[e[0],new Set(e[6].map(r=>r.join(':')))]))
  const machines=new Set(d.machineAccess?.verifiedNumbers??[])
  const tutors=new Set(d.tutorAccess?.verifiedMoveIds??[])
  for(const [id,rows] of Object.entries(d.eligibleMoveRelations)){
   assert.ok(ids.has(+id));approvedRows+=rows.length
   for(const [mid,method,level] of rows){
    assert.ok(native.get(+id).has([mid,method,level].join(':')),game+' eligibility lacks direct compatibility')
    if(method===4){
     const machineNo=moves.get(mid)[4]
     const hgHms={101:'cut',102:'fly',103:'surf',104:'strength',105:'whirlpool',106:'rock-smash',107:'waterfall',108:'rock-climb'}
     const provenHgHm=game==='heartgold'&&hgHms[machineNo]===moves.get(mid)[1]&&typeof d.hmLoc?.[String(machineNo)]==='string'&&d.hmLoc[String(machineNo)].length>0&&typeof d.sources?.machines==='string'&&d.sources.machines.startsWith('https://')&&!d.rules.excludedMachineNumbers?.includes(machineNo)
     assert.ok(machines.has(machineNo)||provenHgHm,game+' machine access')
    }
    else if(method===3)assert.ok(tutors.has(mid),game+' tutor access')
    else if(method===2)assert.ok(d.eggAccess?.evidence?.[id+':'+mid],game+' egg donor proof')
    else assert.equal(method,1,game+' unknown proof method')
   }
  }
  assert.ok(approvedRows>0)
 }
 const asset=sprites[game];assert.ok(asset.directory.startsWith('generation-'+['','i','ii','iii','iv'][generation]+'/'))
 assert.ok([...ids].every(i=>hash.test(asset.front[i]??'')),game+' front miss')
 if(generation>1)assert.ok([...ids].every(i=>hash.test(asset.shiny[i]??'')),game+' shiny miss')
 if(animation!=='static'){
  assert.ok([...ids].every(i=>hash.test(asset.animated[i]??'')&&hash.test(asset.shinyAnimated[i]??'')),game+' animated miss')
  assert.ok(asset.animatedTemplate.endsWith(animation==='GIF'?'.gif':'.png'))
 }else assert.ok(!asset.animated||Object.keys(asset.animated).length===0,game+' misleading animation')
 // Original hero animations exact pinned Git blob; cropped static heroes retain separately audited local hashes.
 const staticFile=fs.readFileSync(path.join(root,'public/sprites/versions',game+'.png'))
 assert.equal(sha(staticFile),row.staticHero.localGitBlob,game+' static hero digest')
 assert.equal(asset.front[mascot],row.staticHero.sourceGitBlob,game+' source asset digest')
 assert.equal(staticFile.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 if(animation!=='static'){
  const ext=animation==='GIF'?'.gif':'.animated.png'
  const file=fs.readFileSync(path.join(root,'public/sprites/versions',game+ext))
  assert.equal(sha(file),asset.animated[mascot],game+' animation bytes changed')
  if(animation==='APNG'){const p=file.indexOf(Buffer.from('acTL'));assert.ok(p>0&&file.readUInt32BE(p+4)>1)}
  else assert.ok(file.subarray(0,3).toString()==='GIF')
 }
 reports.push([game,speciesIds.size,ids.size,compatibility,approvedRows,animation].join(' | '))
}
assert.deepEqual(m.games.map(e=>e.versionId),Array.from({length:16},(_,i)=>i+1))
assert.equal(sprites.red.front['25'],sprites.blue.front['25']);assert.notEqual(sprites.red.front['25'],sprites.yellow.front['25'])
assert.notEqual(sprites.gold.front['250'],sprites.silver.front['250'])
assert.notEqual(sprites.silver.front['249'],sprites.crystal.front['249'])
assert.equal(sprites.heartgold.front['249'],sprites.soulsilver.front['249'])
console.log(reports.join('\n'));console.log('16 versioned catalogs, 493 National Dex, acquisition/learnset/proof references, original sprite manifests and hero assets: PASS')
