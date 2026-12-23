import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=process.argv[2]??path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const read=p=>JSON.parse(fs.readFileSync(path.resolve(root,p)))
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(root,p))).digest('hex')
const m=read('docs/research/38-catalogs-audit.json')
assert.equal(m.totalGames,38);assert.equal(m.games.length,38);assert.equal(new Set(m.games.map(x=>x.game)).size,38)
assert.equal(m.nationalSpecies,1025)
assert.equal(m.sourceRevision,'acf7a9d3a061c6865648e8dc6ce970ae664962fc')
assert.equal(m.spriteRevision,'d7b009d97244ac1454f6ef44ed808ad5b9f8edab')
let variants=0,modern=0
for(const a of m.games){
 const g=a.game,p=g==='soulsilver'?'src/data/soulsilver-catalog.json':'src/data/pending/'+g+'.json'
 const d=read(p);assert.equal(d.source,m.sourceRevision,g+' pinned source')
 assert.equal(sha(p),a.catalogSha256,g+' catalogue changed without audit')
 const ids=new Set(d.entries.map(e=>e[0]));assert.equal(ids.size,d.entries.length);assert.equal(ids.size,a.variantCount)
 assert.equal(d.entries.reduce((s,e)=>s+e[6].length,0),a.compatibilityRows)
 variants+=ids.size
 if(a.generation<=4)continue // Previous legacy source audit is a separate CI test; exact bytes covered above.
 modern++
 assert.deepEqual([d.versionId,d.versionGroupId,d.generation,d.cutoff],[a.versionId,a.versionGroupId,a.generation,a.cutoff],g+' release identity')
 const forms=d.formSpeciesIds??{},species=new Set([...ids].map(id=>forms[id]??id));assert.equal(species.size,a.speciesCount)
 assert.equal([...ids].filter(x=>x>1025).length,a.formCount)
 const mvs=new Map(d.moves.map(x=>[x[0],x])),abs=new Set(d.abilities.map(x=>x[0]))
 const hidden=new Set((d.hiddenAbilitySlots??[]).map(x=>x.join(':'))),alternate=new Set((d.alternateAbilitySlots??[]).map(x=>x.join(':')))
 assert.equal(hidden.size,a.provenHiddenChoices);assert.equal(alternate.size,a.alternateAbilityChoices);assert.equal(d.rules.abilitySystem,a.normalAbilityPolicy)
 const raw=new Map()
 for(const [id,slug,name,types,proof,abilities,learnsets] of d.entries){
  assert.ok(slug&&name&&types.length>0&&types.length<=2)
  assert.ok(proof[0]&&proof[1]&&(proof[2]||proof[3]),g+' native evidence '+id)
  assert.ok(proof.length<4||ids.has(proof[3]),g+' native parent '+id)
  assert.ok(abilities.every(i=>abs.has(i)));assert.ok(d.rules.abilitySystem==='none'?abilities.length===0:abilities.length>0)
  assert.ok(abilities.filter(i=>!hidden.has(id+':'+i)&&!alternate.has(id+':'+i)).length<=2)
  for(const aid of abilities){
   if(hidden.has(id+':'+aid))assert.ok(d.hiddenAbilityProofs[id+':'+aid]?.source)
   if(alternate.has(id+':'+aid))assert.ok(d.alternateAbilityProofs[id+':'+aid]?.source)
  }
  assert.ok(id<=1025||forms[id]>0)
  const set=new Set(learnsets.map(r=>r.join(':')));assert.equal(set.size,learnsets.length);assert.ok(learnsets.every(r=>mvs.has(r[0])));raw.set(id,set)
 }
 if(d.postgameEntries)assert.ok(d.postgameEntries.every(e=>!ids.has(e[0])),g+' postgame leakage')
 assert.deepEqual(d.contentScope?.includedDlc??[],[],g+' base scope excludes DLC')
 const stats=d.speciesStats??{}
 assert.equal(Object.keys(stats).length,a.statsRows);assert.equal([...ids].filter(id=>Object.hasOwn(stats,String(id))).length,a.nativeStatsRows)
 if(a.hasSpeciesStats)assert.ok([...ids].every(id=>Object.hasOwn(stats,String(id))))
 for(const st of Object.values(stats)){
  assert.equal(st.baseStats.length,6);assert.ok(st.baseStats.every(n=>Number.isInteger(n)&&n>=1&&n<=255))
  if(g==='legends-arceus')assert.ok(!Object.hasOwn(st,'evYield'))
  else{assert.equal(st.evYield.length,6);assert.ok(st.evYield.every(n=>Number.isInteger(n)&&n>=0&&n<=3))}
  if(g==='lets-go-pikachu'||g==='lets-go-eevee')assert.ok(st.evYield.every(n=>n===0))
 }
 const relations=d.eligibleMoveRelations,methodCounts={},pairs=new Set()
 for(const [id,rows] of Object.entries(relations)){
  assert.ok(ids.has(Number(id)))
  assert.equal(rows.length,new Set(rows.map(r=>r.join(':'))).size)
  for(const [mid,method,level] of rows){
   assert.ok(raw.get(Number(id)).has([mid,method,level].join(':')),g+' eligibility not raw-compatible')
   pairs.add(id+':'+mid);methodCounts[method]=(methodCounts[method]??0)+1
   if(method===4){
    if(d.moveMachines) assert.ok(d.moveMachines[mid]?.acquisition,g+' TM/TR proof')
    else assert.ok(d.machineAccess.verifiedNumbers.includes(mvs.get(mid)[4]),g+' machine proof')
   }else if(method===3)assert.ok(d.tutorAccess.verifiedMoveIds.includes(mid),g+' tutor proof')
   else if(method===2)assert.ok(d.eggAccess.evidence[id+':'+mid],g+' egg/DexNav proof')
   else assert.equal(method,1,g+' unknown eligibility method')
  }
 }
 assert.deepEqual(methodCounts,a.eligibleMethodRows);assert.equal(pairs.size,a.eligibleUniquePairs)
 if(['lets-go-pikachu','lets-go-eevee','legends-arceus','legends-za'].includes(g)){
  assert.equal(d.rules.abilitySystem,'none');assert.equal(methodCounts[2]??0,0)
 }
 if(['legends-arceus','legends-za'].includes(g)){assert.ok(d.specialAdapterProof);assert.equal(d.cutoff,'before-first-story-finale')}
 const vp='public/datasets/version-dex/'+g+'.json',v=read(vp)
 assert.equal(v.versionId,a.versionId)
 assert.equal(new Set(v.regionalSpeciesIds).size,a.regionalDexCount)
 assert.deepEqual(new Set(v.regionalSpeciesIds),new Set(d.versionDex.speciesIds))
 // Display roster is distinct from native eligibility. A display update may add a separately labelled, proven native outsider.
 const display=new Set(v.speciesIds),outside=[...species].filter(i=>!display.has(i)).sort((x,y)=>x-y)
 if((g==='scarlet'||g==='violet')&&a.nativeOutsideDisplayRoster.includes(863)){
  assert.ok(outside.every(i=>i===863));assert.ok(species.has(863));assert.ok(!d.versionDex.speciesIds.includes(863))
 }else assert.deepEqual(outside,a.nativeOutsideDisplayRoster)
 // Keep exact-byte check for reviewed manifests unless intentional version-roster patch above.
 if(!(g==='scarlet'||g==='violet'))assert.equal(sha(vp),a.versionDexSha256,g+' roster provenance changed')
 const sp='src/data/pending/'+a.sprite.manifest;assert.equal(sha(sp),a.sprite.manifestSha256,g+' asset inventory changed without audit')
 if(g==='sun'||g==='moon')assert.equal(a.sprite.kind,'cross-edition-visual-reference')
 if(g==='ultra-sun'||g==='ultra-moon')assert.equal(a.sprite.animated,a.variantCount-2)
 console.log(g,a.speciesCount+' species',a.variantCount+' variants',a.eligibleUniquePairs+' snapshot proof-declared move pairs','PASS')
}
assert.equal(modern,22)
console.log('PASS: 38 versioned exact-byte snapshots ('+variants+' candidate variants), 22 modern structural/method/roster/asset proof audits; legacy source audit separate. No claim of exhaustive joint legality.')
