import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
// Usage: bundle src/data/game-datasets.ts with esbuild --platform=node --format=cjs; then pass file.
const registry=require(process.argv[2]);const required=process.argv.includes('--all')
const gameIds=['red','blue','yellow','gold','silver','crystal','ruby','sapphire','emerald','firered','leafgreen','diamond','pearl','platinum','heartgold','soulsilver']
const cases={red:['ekans','!sandshrew','!mewtwo','!mew'],blue:['sandshrew','!ekans','!mewtwo','!mew'],yellow:['pikachu','!raichu','!mewtwo','!mew'],gold:['spinarak','!ledyba'],silver:['ledyba','!spinarak'],crystal:['lugia','ho-oh','!mewtwo'],ruby:['groudon','!kyogre','!rayquaza'],sapphire:['kyogre','!groudon','!rayquaza'],emerald:['rayquaza','!groudon','!kyogre'],firered:['ekans','!sandshrew','!mewtwo'],leafgreen:['sandshrew','!ekans','!mewtwo'],diamond:['dialga','!palkia','!arceus'],pearl:['palkia','!dialga','!arceus'],platinum:['giratina-altered','!arceus'],heartgold:['ho-oh','mewtwo'],soulsilver:['lugia']}
const out=[]
for(const id of gameIds){
 const ds=registry.datasetForGame(id)
 if(!ds){assert(!required,`${id} ausente do registry final`);out.push({id,status:'inactive'});continue}
 assert.equal(ds.manifest.gameVersion,id)
 const gen=ds.manifest.generation??4, limit=[0,151,251,386,493][gen],types=Object.keys(ds.typeChart)
 assert.equal(types.length,gen===1?15:17);assert(!types.includes('fairy'));assert.equal(ds.typeChart.ghost.psychic,gen===1?0:2)
 if(gen===1)assert(!types.includes('steel')&&!types.includes('dark'));else assert.equal(ds.typeChart.ghost.steel,.5)
 assert.equal(ds.manifest.cutoff,['gold','silver','crystal','heartgold','soulsilver'].includes(id)?'before-first-red':'before-first-champion')
 assert(ds.species.every(s=>s.id<=limit));assert(ds.variants.every(v=>v.types.every(t=>types.includes(t))))
 if(gen<3)assert.equal(ds.abilities.length+ds.abilityDecisions.length+ds.abilityEffects.length,0)
 const selected=new Set(ds.variantDecisions.filter(v=>v.status==='eligible').map(v=>v.variantId)), evidence=new Set(ds.evidence.map(e=>e.id))
 const acquisition=new Map(ds.acquisitions.map(a=>[a.id,a])),relations=new Map(ds.learnset.map(r=>[r.id,r])),moves=new Map(ds.moves.map(m=>[m.id,m]))
 for(const v of ds.variantDecisions.filter(v=>v.status==='eligible')){assert(v.acquisitionIds.length>0&&v.evidenceIds.length>0);assert(v.evidenceIds.every(e=>evidence.has(e)));assert(v.acquisitionIds.every(a=>acquisition.get(a)?.variantId===v.variantId))}
 const eligible=ds.moveDecisions.filter(m=>m.status==='eligible')
 for(const m of eligible){assert(selected.has(m.variantId));assert(m.evidenceIds.every(e=>evidence.has(e)));assert(m.learnsetIds.some(i=>{const r=relations.get(i);return (r?.variantId===m.variantId||r?.retainedForVariantId===m.variantId)&&r.moveId===m.moveId&&(r.availableBeforeCutoff===true||r.availableBeforeRed===true)&&r.methodEvidenceIds.length>0}));assert(moves.has(m.moveId))}
 for(const check of cases[id]??[]){if(check.startsWith('!'))assert(!selected.has(check.slice(1)),id+' should exclude '+check.slice(1));else assert(selected.has(check),id+' missing '+check)}
 for(const m of ds.moves){if(m.type)assert(types.includes(m.type));if(m.id==='bite')assert.deepEqual([m.type,m.category],gen===1?['normal','physical']:gen<4?['dark','special']:['dark','physical']);if(m.id==='shadow-ball')assert.equal(m.category,gen<4?'physical':'special');if(gen===4&&['hidden-power','weather-ball','judgment'].includes(m.id))assert.equal(m.category,'special',id+' '+m.id);if(gen===4&&m.id==='natural-gift')assert.equal(m.category,'physical')}
 out.push({id,status:'pass',generation:gen,species:ds.species.length,variants:ds.variants.length,eligibleVariants:selected.size,eligibleMovePairs:eligible.length,abilityCount:ds.abilities.length,cutoff:ds.manifest.cutoff})
}
console.log(JSON.stringify(out,null,2))
