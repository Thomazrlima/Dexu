import fs from 'node:fs'
import assert from 'node:assert/strict'
const load = n => JSON.parse(fs.readFileSync(new URL('../src/data/pending/'+n+'.json',import.meta.url)))
for(const [game, count, machines] of [['red',138,50],['blue',138,50],['yellow',135,50],['gold',222,49],['silver',222,49],['crystal',222,49],['heartgold',390,92]]) {
 const d=load(game)
 assert.equal(d.entries.length,count)
 assert.equal(d.machineAccess.verifiedNumbers.length,machines)
 assert.equal(d.machineAccess.scope,d.cutoff)
 assert.ok(d.machineAccess.source.startsWith('https://'))
 const ids=new Set(d.entries.map(e=>e[0]))
 for(const e of d.entries) {
  assert.ok(e[4][2],game+' missing acquisition provenance for '+e[1])
  if(e[4][0]==='Reprodução') {
   const p=d.breedingProofs?.[e[0]]
   assert.ok(p,game+' missing breeding proof for '+e[1])
   assert.equal(p.nativeParent,e[4][3])
   assert.ok(ids.has(p.nativeParent)&&ids.has(p.nativeDitto))
   assert.ok(d.sources.breeding)
   if(p.incense) assert.ok(d.sources.incense)
  }
 }
 if(game!=='heartgold') for(const n of d.machineAccess.verifiedNumbers) {
  assert.ok(d.machineAccess.evidence[n].length>0,game+' missing acquisition proof '+n)
  assert.ok(d.machineAccess.evidence[n].every(x=>x.path&&x.line>0&&x.evidence))
 }
}
console.log('7 catalogs campaign source, machine access, native breeding proofs: PASS')
