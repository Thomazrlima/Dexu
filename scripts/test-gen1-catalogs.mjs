import fs from 'node:fs'
import assert from 'node:assert/strict'
const load = n => JSON.parse(fs.readFileSync(new URL('../src/data/pending/'+n+'.json',import.meta.url)))
const get=(d,id)=>d.entries.find(e=>e[0]===id)
const move=(d,id)=>d.moves.find(m=>m[0]===id)
const national=load('national-dex'), sprite=load('sprites-gen1-audit')
assert.equal(national.entries.length,493)
assert.deepEqual(national.entries.map(e=>e[0]),Array.from({length:493},(_,i)=>i+1))
assert.deepEqual(get(national,81)[3],['electric','steel'])
assert.deepEqual(get(national,35)[3],['normal'])
assert.equal(get(national,493)[2],4)
for(const [name,count] of [['red',138],['blue',138],['yellow',135]]) {
 const d=load(name); assert.equal(d.entries.length,count)
 assert.equal(d.cutoff,'before-first-champion');assert.deepEqual(d.abilities,[])
 assert.equal(d.rules.moveReminder,false);assert.equal(d.rules.abilitySystem,'none')
 assert.ok(!get(d,150)&&!get(d,151));assert.ok(d.availabilityNotes.postgameOnlyObservedSpecies.includes(150))
 assert.deepEqual(get(d,81)[3],['electric']);assert.deepEqual(get(d,35)[3],['normal'])
 for(const [id,typ] of [[2,'normal'],[16,'normal'],[28,'normal'],[44,'normal']])assert.equal(move(d,id)[2],typ)
 assert.equal(move(d,162)[3],'variable')
 assert.deepEqual(Object.keys(d.hmLoc),['101','102','103','104','105'])
 assert.equal(Object.keys(sprite.games[name].front).length,151)
 assert.equal(sprite.games[name].shinyTemplate,null); assert.equal(sprite.games[name].animatedTemplate,null)
 for(const e of d.entries) {
  assert.equal(e[5].length,0);assert.ok(e[0]<=151&&e[3].length>=1)
  assert.ok(e[3].every(t=>!['dark','steel','fairy'].includes(t)));assert.ok(e[4][2])
  for(const [m,method,lvl] of e[6]) {assert.ok(move(d,m));assert.ok([1,4].includes(method));assert.ok(lvl>=0)}
 }
}
const red=load('red'),blue=load('blue'),yellow=load('yellow')
assert.ok(get(red,23)&&!get(blue,23));assert.ok(get(blue,27)&&!get(red,27))
assert.ok(get(red,123)&&!get(blue,123));assert.ok(get(blue,127)&&!get(red,127))
assert.ok(get(yellow,25)&&!get(yellow,26)&&!get(yellow,108))
assert.deepEqual(sprite.games.red.front,sprite.games.blue.front)
assert.notEqual(sprite.games.red.front['25'],sprite.games.yellow.front['25'])
console.log('Gen I 138/138/135 campaign candidates, version exclusives, original sprites 151 each, national 493: PASS')
