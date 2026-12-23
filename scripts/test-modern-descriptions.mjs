import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const dir=process.argv[2]??'public/datasets/descriptions'
const manifestName=process.argv[3]??'index-modern.json'
const idx=JSON.parse(fs.readFileSync(path.join(dir,manifestName)))
const expected={black:[17,649],white:[18,649],'black-2':[21,649],'white-2':[22,649],x:[23,721],y:[24,721],'omega-ruby':[25,721],'alpha-sapphire':[26,721],sun:[27,302],moon:[28,302],'ultra-sun':[29,403],'ultra-moon':[30,403],'lets-go-pikachu':[31,153],'lets-go-eevee':[32,153],sword:[33,609],shield:[34,609],'brilliant-diamond':[37,493],'shining-pearl':[38,493],'legends-arceus':[39,241],scarlet:[40,664],violet:[41,664],'legends-za':[47,232]}
assert.equal(idx.sourceRevision,'acf7a9d3a061c6865648e8dc6ce970ae664962fc')
assert.equal(idx.officialPtBrRows,0)
let total=0,pending=0,reviewed=0,sourceRows=0
for(const [game,c] of Object.entries(idx.games)){
 const [v,n]=expected[game];assert.deepEqual([c.versionId,c.sourceCount],[v,n])
 const raw=fs.readFileSync(path.join(dir,game+'.json')), d=JSON.parse(raw)
 assert.deepEqual([d.sourceRevision,d.game,d.versionId,d.language,d.official,d.sourceLanguageId],[idx.sourceRevision,game,v,'pt-br',false,9])
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),c.sha256)
 const ids=Object.keys(d.entries).map(Number), skip=d.unavailable, source=Object.keys(d.sourceHashes).map(Number)
 assert.equal(source.length,n);assert.equal(ids.length,c.adaptedCount);assert.equal(skip.length,c.rejectedOrPendingCount)
 assert.equal(new Set([...ids,...skip]).size,n)
 assert.ok([...ids,...skip].every(i=>source.includes(i)))
 assert.ok(Object.values(d.sourceHashes).every(h=>/^[a-f0-9]{64}$/.test(h)))
 assert.ok(d.aiReviewedIds.every(id=>ids.includes(id)));assert.equal(d.aiReviewedIds.length,c.aiReviewedCount)
 assert.ok(d.missingSourceIds.every(i=>!source.includes(i)))
 assert.ok(!('englishEntries'in d)&&!('originalTexts'in d))
 for(const t of Object.values(d.entries)){assert.equal(typeof t,'string');assert.ok(t.length>=8&&t.length<=320);assert.ok(!/>>|⁇|<unk>|\ufffd/.test(t))}
 assert.ok(raw.length<350000,game+' exceeds lazy slice cap')
 total+=ids.length;pending+=skip.length;reviewed+=d.aiReviewedIds.length;sourceRows+=source.length
 console.log(game,ids.length+'/'+n,'adaptations;',skip.length,'pending; AI spot corrections',d.aiReviewedIds.length)
}
assert.deepEqual([total,pending,reviewed,sourceRows],[idx.adaptedEntries,idx.pendingOrRejectedEntries,idx.aiReviewedEntries,idx.totalSourceRows])
console.log('PASS: edition-scoped PT-BR slices, exact source hashes, explicit missing source rows/QA gates; not human language review.')
