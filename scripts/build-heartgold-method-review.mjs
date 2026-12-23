import {createRequire} from 'node:module';import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto'
const require=createRequire(import.meta.url)
const [rawPath,registryPath,adapterPath,outPath]=process.argv.slice(2)
const raw=JSON.parse(fs.readFileSync(rawPath,'utf8')),reg=require(registryPath),adapter=require(adapterPath)
const hg=adapter.compactToAuditDataset(raw,'heartgold',{auditSnapshot:true,reviewedAt:'2026-12-23'}),ss=reg.datasetForGame('soulsilver')
assert.equal(raw.gameVersion,'heartgold');assert.equal(raw.versionGroupId,10);assert.equal(ss.manifest.versionGroup,'heartgold-soulsilver');assert.equal(raw.cutoff,'before-first-red')
const baseline=new Set(hg.learnset.filter(x=>x.availableBeforeCutoff).map(x=>x.id)),native=new Set(hg.variantDecisions.filter(x=>x.status==='eligible').map(x=>x.variantId))
const ssNative=new Set(ss.variantDecisions.filter(x=>x.status==='eligible').map(x=>x.variantId)),ssRel=new Map(ss.learnset.filter(x=>x.availableBeforeRed&&['level-up','tutor'].includes(x.method)&&!x.retainedForVariantId&&x.id.startsWith('catalog-')).map(x=>[x.id,x]))
const ssProof=new Map(ss.evidence.map(x=>[x.id,x])),move=new Map(raw.moves.map(x=>[x[0],x])),bySlug=new Map(raw.entries.map(x=>[x[1],x]))
const reminder=ssProof.get('reminder'),tutor=ssProof.get('catalog-tutor'),levelProof=ssProof.get('catalog-levelup')
assert(reminder.reference.includes('blackthorncity'));assert(tutor.reference.includes('heartgoldsoulsilver'));assert(levelProof.reference.includes(raw.source))
raw.eligibleMoveRelations={};raw.methodEvidence={...(raw.methodEvidence??{}),'level-up':{status:'campaign',source:reminder.reference,conditions:'Treinar o próprio Pokémon nativo ou reaprender seus golpes de nível no Move Reminder de Blackthorn City com Heart Scale, antes de Red. Compatibilidade VG10 confirmada no CSV pinado.'}}
raw.sources={...raw.sources,moveReminder:reminder.reference,learnsets:levelProof.reference,tutors:tutor.reference}
raw.tutorAccess={scope:raw.cutoff,source:tutor.reference,verifiedMoveIds:[],evidence:{}}
raw.eggAccess={scope:raw.cutoff,source:'https://www.serebii.net/heartgoldsoulsilver/breeding.shtml',status:'partial',evidence:{}}
const stats={baseline:0,level:0,tutor:0,egg:0},newProof=[]
for(const r of raw.entries){const [pid,slug,,,,,relations]=r;if(!native.has(slug))continue;const accepted=[]
 for(const [mid,method,lvl] of relations){const m=move.get(mid),name=m[1],machine=m[4],kind=method===1?'level-up':method===2?'egg':method===3?'tutor':method===4?(machine>100?'hm':'tm'):null
  const base=baseline.has(`compact-${slug}:${name}:${kind}:${lvl}`)||(method===4&&baseline.has(`compact-${slug}:${name}:tm:${lvl}`))
  const exact=ssNative.has(slug)?ssRel.get(`catalog-${slug}:${name}:${kind}:${lvl}`):null
  if(base){accepted.push([mid,method,lvl]);stats.baseline++;continue}
  if(exact&&method===1&&exact.methodEvidenceIds.includes('catalog-levelup')){accepted.push([mid,method,lvl]);stats.level++;newProof.push([pid,mid,method,lvl,exact.id]);continue}
  if(exact&&method===3&&exact.methodEvidenceIds.includes('catalog-tutor')){const map=/Ilex/i.test(exact.conditions)?'Ilex Forest':/Blackthorn/i.test(exact.conditions)?'Blackthorn City':/Frontier/i.test(exact.conditions)?'Frontier Front':null;if(!map)continue;accepted.push([mid,method,lvl]);stats.tutor++;raw.tutorAccess.evidence[mid]={status:'campaign',map,conditions:exact.conditions,source:exact.id+' · catálogo auditado VG10; '+tutor.locator};newProof.push([pid,mid,method,lvl,exact.id]);continue}
  if(slug==='hoothoot'&&name==='wing-attack'&&method===2){let p=bySlug.get('pidgey');if(p&&native.has(p[1])&&/Route 29/i.test(r[4][1])&&/Route 29/i.test(p[4][1])&&p[6].some(x=>x[0]===mid&&x[1]===1&&x[2]===33)){accepted.push([mid,method,lvl]);stats.egg++;raw.eggAccess.evidence[pid+':'+mid]={targetSpeciesId:pid,moveId:mid,motherSpeciesId:pid,fatherSpeciesId:p[0],sharedEggGroups:['Flying'],conditions:'Mãe Hoothoot nativa Route 29 à noite; pai Pidgey nativo Route 29 pela manhã aprende Wing Attack no nível 33, sem evoluir; reproduzir no Day Care Route 34.',source:'https://www.serebii.net/pokedex-dp/egg/163.shtml'};newProof.push([pid,mid,method,lvl,'hoothoot-wing-attack; HG encounters '+r[4][2]+' / '+p[4][2]]);continue}}
 }
 raw.eligibleMoveRelations[pid]=accepted
}
raw.tutorAccess.verifiedMoveIds=Object.keys(raw.tutorAccess.evidence).map(Number).sort((a,b)=>a-b)
raw.catalogReviewRevision='hg-native-method-v2'
raw.reviewProvenance={baseSha256:crypto.createHash('sha256').update(fs.readFileSync(rawPath)).digest('hex'),sharedReference:ss.manifest.datasetVersion,gate:'native HG exact raw relation + SS same-version-group method proof, no retained-transfer inference',sources:[reminder.reference,tutor.reference,levelProof.reference],newProofs:newProof,counts:stats}
fs.writeFileSync(outPath,JSON.stringify(raw))
console.log(JSON.stringify(stats));const d=adapter.compactToAuditDataset(raw,'heartgold',{auditSnapshot:true,reviewedAt:'2026-12-23'}),pair=x=>x.variantId+':'+x.moveId,after=new Set(d.moveDecisions.filter(x=>x.status==='eligible').map(pair)),before=hg.moveDecisions.filter(x=>x.status==='eligible').map(pair)
assert(before.every(x=>after.has(x)),'Existing legal pair was lost');assert.equal(d.variantDecisions.filter(x=>x.status==='eligible').length,hg.variantDecisions.filter(x=>x.status==='eligible').length)
console.log('baseline pairs',before.length,'enriched pairs',after.size,'increase',after.size-before.length,'exact tutor access count',raw.tutorAccess.verifiedMoveIds.length)
