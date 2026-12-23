import {test,expect} from '@playwright/test'
import raw from '../src/data/pending/heartgold.json' with {type:'json'}
import {compactToAuditDataset,parseCompactCatalog} from '../src/domain/compact-catalog'
import {analyzeTeam,changeTeam,createTeam,moveOptions} from '../src/domain/team'
const opts={auditSnapshot:true,reviewedAt:'2026-12-23'} as const
const baseline=()=>{const {eligibleMoveRelations,catalogReviewRevision,...unchanged}=raw;return compactToAuditDataset(unchanged,'heartgold',opts)}
const upgraded=()=>compactToAuditDataset(raw,'heartgold',opts)
const eligible=(ds:ReturnType<typeof upgraded>)=>new Set(ds.moveDecisions.filter(x=>x.status==='eligible').map(x=>`${x.variantId}:${x.moveId}`))
test('HeartGold native review gains confirmed methods without losing existing options',()=>{
 const before=baseline(),after=upgraded(),b=eligible(before),a=eligible(after)
 expect(b.size).toBe(15085);expect(a.size).toBe(20713);expect([...b].every(x=>a.has(x))).toBeTruthy()
 expect(after.variants).toEqual(before.variants);expect(after.abilities).toEqual(before.abilities)
 expect(after.variantDecisions.filter(v=>v.status==='eligible')).toHaveLength(390)
 expect(after.manifest.datasetVersion).toContain('hg-native-method-v2');expect(after.manifest.gameVersion).toBe('heartgold');expect(after.manifest.cutoff).toBe('before-first-red')
})
test('native egg route, reminder and tutors require explicit proof; raw compatibility alone remains insufficient',()=>{
 let ds=upgraded();expect(moveOptions(ds,'hoothoot').map(x=>x.move.id)).toContain('wing-attack');expect(moveOptions(ds,'meganium').map(x=>x.move.id)).toContain('frenzy-plant')
 expect(ds.learnset.filter(r=>r.availableBeforeCutoff&&r.method==='egg')).toHaveLength(1)
 const proof=structuredClone(raw);delete (proof.eggAccess.evidence as Partial<typeof proof.eggAccess.evidence>)['163:17'];ds=compactToAuditDataset(proof,'heartgold',opts)
 expect(ds.learnset.some(r=>r.variantId==='hoothoot'&&r.moveId==='wing-attack'&&r.method==='egg'&&r.availableBeforeCutoff)).toBeFalsy()
 expect(()=>parseCompactCatalog({...raw,catalogReviewRevision:'bad / path'},'heartgold')).toThrow(/Revisão/)
 expect(()=>parseCompactCatalog(raw,'soulsilver')).toThrow(/incompatível/)
})
test('existing local HG team keeps game and options across dataset review',()=>{
 const before=baseline(),after=upgraded();let team=createTeam('HG',before);team=changeTeam(team,before,{type:'add-member',variantId:'pikachu'});team=changeTeam(team,before,{type:'toggle-move',memberId:team.members[0].id,moveId:'thunderbolt'});const reviewed=analyzeTeam(team,after);expect(reviewed.members[0].variantValid).toBeTruthy();expect(reviewed.members[0].moves[0].status).toBe('valid');expect(team.gameVersion).toBe('heartgold')
})
