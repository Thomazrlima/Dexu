import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=process.argv[2]??path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const dir=path.join(root,'public/datasets/descriptions')
const load=n=>JSON.parse(fs.readFileSync(path.join(dir,n+'.json')))
const idx=load('index')
const names='red blue yellow gold silver crystal ruby sapphire emerald firered leafgreen diamond pearl platinum heartgold soulsilver'.split(' ')
const expected=[151,151,151,251,251,251,386,386,386,386,386,493,493,493,493,493]
assert.equal(idx.totalSourceRows,5601)
assert.equal(idx.officialPtBrRows,0)
assert.equal(idx.sourceRevision,'acf7a9d3a061c6865648e8dc6ce970ae664962fc')
assert.deepEqual(Object.keys(idx.games),names)
let total=0,pending=0
for(const [i,game] of names.entries()){
 const raw=fs.readFileSync(path.join(dir,game+'.json')),d=JSON.parse(raw)
 assert.deepEqual([d.sourceRevision,d.game,d.versionId,d.language,d.official,d.method,d.sourceLanguageId],[idx.sourceRevision,game,i+1,'pt-br',false,'resumo-adaptado',9])
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),idx.games[game].sha256)
 assert.equal(raw.length,idx.games[game].bytes)
 const ids=Object.keys(d.entries).map(Number),skip=d.unavailable
 assert.equal(ids.length,idx.games[game].adaptedCount)
 assert.equal(skip.length,idx.games[game].rejectedOrPendingCount)
 assert.equal(d.aiReviewedIds.length,idx.games[game].aiReviewedCount)
 assert.ok(d.aiReviewedIds.every(id=>ids.includes(id)))
 assert.equal(ids.length+skip.length,expected[i])
 assert.ok(new Set([...ids,...skip]).size===expected[i]&&[...ids,...skip].every(n=>Number.isInteger(n)&&n>=1&&n<=expected[i]))
 assert.deepEqual(d.notInRelease,expected[i]===493?null:{from:expected[i]+1,to:493})
 assert.equal(Object.keys(d.sourceHashes).length,expected[i])
 assert.ok(Object.values(d.sourceHashes).every(x=>/^[a-f0-9]{64}$/.test(x)))
 assert.ok([...ids,...skip].every(id=>d.sourceHashes[id]))
 for(const id of ids){
  const text=d.entries[id]
  assert.equal(typeof text,'string')
  assert.ok(text.length>=8&&text.length<=320)
  assert.ok(!/>>|⁇|<unk>|\ufffd/.test(text))
  assert.ok(/^[a-f0-9]{64}$/.test(d.sourceHashes[id]))
 }
 assert.ok(!('englishEntries' in d)&&!('originalTexts' in d),'Do not distribute original game prose in public summaries')
 assert.ok(raw.length<150000,game+' lazy slice too large')
 total+=ids.length;pending+=skip.length
 console.log(game+' '+ids.length+'/'+expected[i]+' adaptations, '+skip.length+' pending/rejected')
}
assert.equal(total,idx.adaptedEntries);assert.equal(pending,idx.pendingOrRejectedEntries)
assert.equal(total+pending,5601)
assert.notEqual(load('red').sourceHashes[25],load('yellow').sourceHashes[25],'Pikachu version source must not collapse')
console.log('16 version-specific lazy PT-BR description slices, complete source coverage, explicit missing/QA gates, original source hashes: PASS')
