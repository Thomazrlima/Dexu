import fs from 'node:fs'
import assert from 'node:assert/strict'
const national=JSON.parse(fs.readFileSync(new URL('../public/datasets/national-dex.json',import.meta.url)))
const history=JSON.parse(fs.readFileSync(new URL('../public/datasets/national-types-historical.json',import.meta.url)))
assert.equal(national.source,history.sourceRevision)
assert.deepEqual(history.coveredSpeciesByGeneration,{'1':151,'2':251,'3':386,'4':493})
assert.deepEqual(history.byGeneration,{'1':{'81':['electric'],'82':['electric']},'2':{},'3':{},'4':{}})
for(const id of [81,82]) assert.deepEqual(national.entries[id-1][3],['electric','steel'])
assert.ok(Object.values(history.sourceCsvSha256).every(value=>/^[a-f0-9]{64}$/.test(value)))
console.log('Historical national Pokédex types, 493 species scope and Red/Blue/Yellow Magnemite/Magneton regression: PASS')
