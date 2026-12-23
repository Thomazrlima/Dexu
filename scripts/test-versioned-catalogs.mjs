import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const games = [['gold',4,3,2,222,222],['silver',5,3,2,222,222],['crystal',6,4,2,222,222],['heartgold',15,10,4,388,390]]
const snapshots = new Map(games.map(([game]) => [game, JSON.parse(readFileSync(new URL('../src/data/pending/'+game+'.json', import.meta.url), 'utf8'))]))
const types = new Set('normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark'.split(' '))
const special = new Set('fire water grass electric psychic ice dragon dark'.split(' '))
for (const [game,versionId,versionGroupId,generation,speciesCount,variantCount] of games) {
  const s = snapshots.get(game)
  assert.equal(s.gameVersion,game)
  assert.equal(s.versionId,versionId)
  assert.equal(s.versionGroupId,versionGroupId)
  assert.equal(s.generation,generation)
  assert.equal(s.cutoff,'before-first-red')
  assert.equal(s.source,'acf7a9d3a061c6865648e8dc6ce970ae664962fc')
  assert.equal(new Set(s.entries.map(e=>e[0])).size,variantCount)
  assert.equal(new Set(s.entries.map(e=>e[0]>10000?413:e[0])).size,speciesCount)
  const ids=new Set(s.entries.map(e=>e[0]))
  const moveIds=new Set(s.moves.map(m=>m[0]))
  const abilityIds=new Set(s.abilities.map(a=>a[0]))
  const entries=new Map(s.entries.map(e=>[e[1],e]))
  const moves=new Map(s.moves.map(m=>[m[1],m]))
  for(const [id,slug,name,pokemonTypes,path,abilities,learnset] of s.entries) {
    assert.ok(slug&&name&&pokemonTypes.length&&pokemonTypes.every(t=>types.has(t)),game+': invalid species '+id)
    assert.ok(path[0]&&path[1]&&typeof path[2]==='string',game+': missing proof '+id)
    assert.ok(!path[3]||ids.has(path[3]),game+': orphan acquisition '+id)
    assert.ok(abilities.every(a=>abilityIds.has(a)))
    assert.ok(learnset.every(([move,method,level])=>moveIds.has(move)&&[1,2,3,4].includes(method)&&Number.isInteger(level)&&level>=0),game+': invalid move relation '+id)
    if(generation===2) {
      assert.ok(id<=251)
      assert.equal(abilities.length,0)
    }
  }
  assert.equal(s.rules.learnsetsAreCompatibilityOnly,true)
  assert.equal(entries.has('celebi'),false)
  assert.equal(entries.has('bulbasaur'),false)
  assert.equal(entries.get('clefairy')[3].join('/'),'normal')
  assert.equal(entries.get('magnemite')[3].join('/'),'electric/steel')
  if(generation===2) {
    assert.equal(s.rules.abilitySystem,'none')
    assert.equal(s.rules.natureSystem,'none')
    assert.equal(s.rules.moveReminder,false)
    assert.equal(s.abilities.length,0)
    assert.equal(s.moves.filter(m=>m[4]>0).length,57)
    assert.equal(s.hmLoc[105],'Sprout Tower')
    assert.equal(moves.get('flash')[4],105)
    assert.equal(moves.get('whirlpool')[4],106)
    assert.equal(moves.get('rock-smash')[4],8)
    assert.equal(moves.get('psych-up')[4],9)
    assert.deepEqual(s.rules.excludedMachineNumbers,[9])
    assert.equal(moves.get('fire-punch')[3],'special')
    assert.equal(moves.get('bite')[3],'special')
    assert.equal(moves.get('shadow-ball')[3],'physical')
    assert.equal(moves.get('hidden-power')[3],'variable')
    for(const m of s.moves) if(m[2]&&m[3]!=='status'&&m[3]!=='variable')assert.equal(m[3],special.has(m[2])?'special':'physical',game+': '+m[1])
    for(const slug of ['caterpie','weedle','scyther','pinsir','scizor'])assert.ok(entries.has(slug),game+': missing Bug-Catching Contest species '+slug)
    assert.equal(entries.has('mewtwo'),false)
    assert.ok(entries.get('scizor')[4][1].includes('metal-coat'))
  } else {
    assert.equal(s.moves.filter(m=>m[4]>0).length,100)
    assert.equal(moves.get('rock-smash')[4],106)
    assert.equal(moves.get('fire-punch')[3],'physical')
    assert.equal(moves.get('shadow-ball')[3],'special')
    assert.ok(entries.has('growlithe')&&entries.has('latias')&&entries.has('mewtwo')&&entries.has('wormadam-sandy')&&entries.has('wormadam-trash'))
    assert.ok(!entries.has('vulpix')&&!entries.has('latios')&&!entries.has('kyogre')&&!entries.has('rayquaza'))
    assert.ok(entries.has('omanyte')&&entries.has('anorith')&&!entries.has('kabuto')&&!entries.has('lileep'))
  }
  if(game==='gold') {assert.ok(entries.has('growlithe')&&entries.has('spinarak'));assert.ok(!entries.has('vulpix')&&!entries.has('ledyba'))}
  if(game==='silver') {assert.ok(entries.has('vulpix')&&entries.has('ledyba'));assert.ok(!entries.has('growlithe')&&!entries.has('spinarak'))}
  if(game==='crystal') {assert.ok(!entries.has('mareep'));assert.deepEqual(s.rules.tutorPolicy.moves,['ice-beam','thunderbolt','flamethrower']);assert.ok(entries.get('ho-oh')[4][1].includes('Raikou, Entei e Suicune'))}
  const magnetonMoves=entries.get('magneton')[6].filter(r=>r[1]===1&&r[2]===35).map(r=>r[0])
  if(game==='gold'||game==='silver')assert.ok(magnetonMoves.includes(moves.get('swift')[0]))
  if(game==='crystal')assert.ok(magnetonMoves.includes(moves.get('tri-attack')[0]))
  console.log(game+': '+speciesCount+' espécies / '+variantCount+' variantes; '+s.entries.reduce((n,e)=>n+e[6].length,0)+' relações de compatibilidade históricas')
}
console.log('Todos os quatro snapshots passaram a auditoria estrutural e os controles cruzados.')

const sprites=JSON.parse(readFileSync(new URL('../src/data/pending/sprites-audit.json',import.meta.url),'utf8'))
assert.equal(sprites.revision,'d7b009d97244ac1454f6ef44ed808ad5b9f8edab')
const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s)
for(const [game,, ,generation,,variantCount] of games) {
  const data=sprites.games[game], ids=snapshots.get(game).entries.map(e=>e[0])
  assert.equal(Object.keys(data.front).length,variantCount)
  assert.ok(ids.every(id=>sha(data.front[id])&&sha(data.shiny[id])))
  if(generation===2) {
    assert.ok(data.frontTemplate.includes('generation-ii/'+game+'/transparent/'))
    assert.equal(data.femaleTemplate,null)
    assert.equal(Object.keys(data.female).length,0)
  } else {
    assert.equal(data.directory,'generation-iv/heartgold-soulsilver')
    assert.ok(sha(data.front[10004])&&sha(data.front[10005]))
    assert.ok(sha(data.female[25])&&sha(data.shinyFemale[25]))
    assert.equal(data.female[133],undefined)
  }
}
for(const id of [249,250]) {
  const gbc=['gold','silver','crystal'].map(game=>sprites.games[game].front[id])
  assert.equal(new Set(gbc).size,3,'Lugia/Ho-Oh têm artes distintas por cartucho')
  assert.ok(!gbc.includes(sprites.games.heartgold.front[id]))
  assert.equal(sprites.games.heartgold.front[id],sprites.games.soulsilver.front[id])
}
assert.equal(Object.keys(sprites.games.soulsilver.front).length,388)
assert.ok(Object.values(sprites.games.soulsilver.front).every(sha))
assert.ok(Object.values(sprites.games.crystal.animated).every(sha))
assert.equal(Object.keys(sprites.games.crystal.animated).length,222)
assert.equal(Object.keys(sprites.games.crystal.shinyAnimated).length,222)
assert.ok(Object.values(sprites.games.crystal.shinyAnimated).every(sha))
console.log('Sprites: 1.444 variantes com 2.888 PNGs front e shiny validados, 444 GIFs Crystal e variantes femininas disponíveis; Ho-Oh/Lugia distintos em GBC.')

for (const game of ['gold','silver']) {
  assert.equal(sprites.games[game].animationPolicy.mode,'static-original')
  assert.equal(sprites.games[game].animatedTemplate,undefined)
}
assert.equal(sprites.games.crystal.animationPolicy.mode,'original-crystal-gif')
for (const data of Object.values(sprites.games))assert.equal(data.animationPolicy.reducedMotion,'static-original')

for(const game of ['heartgold','soulsilver']) {
 const v=sprites.games[game]; assert.equal(v.animationPolicy.mode,'original-hgss-apng');
 assert.equal(Object.keys(v.animated).length,Object.keys(v.front).length);
 assert.equal(Object.keys(v.shinyAnimated).length,Object.keys(v.shiny).length);
 assert.equal(Object.keys(v.femaleAnimated).length,Object.keys(v.female).length);
 assert.equal(Object.keys(v.shinyFemaleAnimated).length,Object.keys(v.shinyFemale).length);
 assert.equal(v.animatedTemplate,'generation-iv/heartgold-soulsilver/animated/{id}.png');
}
assert.equal(sprites.hgssAnimatedVerification.samples['249'].frames,51);
