import {expect,test} from '@playwright/test'
import {games,gameIds,gameRules,typesForGame,damageCategory,deriveHpDV,validateMemberMechanics,hasConventionalTypeCoverage,type GameId} from '../src/domain/games'
import {historicalTypeChartFor} from '../src/domain/historical-types'
import {compactToAuditDataset,parseCompactCatalog} from '../src/domain/compact-catalog'
import {auditDataset} from '../src/domain/dataset'
import {createTeam,changeTeam,analyzeTeam,variantOptions,moveOptions} from '../src/domain/team'
import {availableGameIds,datasetForGame} from '../src/data/game-datasets'
import {soulSilverDataset} from '../src/data/soulsilver'

function sample(id:GameId) {
 const g=games[id]
 return {source:'fixture-not-a-production-source',gameVersion:id,versionId:g.versionId,versionGroupId:g.versionGroupId,versionGroup:g.versionGroup,generation:g.generation,cutoff:g.cutoff,
  entries:[[1,'bulbasaur','Bulbasaur',['grass','poison'],['Gift','Pallet Town · nível 5','1'],[],[[1,1,1],[14,1,7],[15,4,0],[33,4,0],[34,4,0]]]],
  moves:[[1,'pound','normal','physical',0],[14,'swords-dance','normal','status',0],[15,'cut','normal','physical',101],[33,'tackle','normal','physical',1],[34,'body-slam','normal','physical',2]],
  abilities:[],hmLoc:{'101':'Vermilion'},rules:{excludedMachineNumbers:[2]},sources:{pokeapi:'https://example.test/fixture',machines:'https://example.test/fixture'},machineAccess:{verifiedNumbers:[1,2],scope:g.cutoff,source:'https://example.test/fixture'}}
}
test('16 registros, grupos e limites de geração; nenhum jogo pendente é habilitado por engano',()=>{
 const legacy=gameIds.filter(id=>games[id].generation<=4)
 expect(legacy).toHaveLength(16);expect(new Set(legacy.map(x=>games[x].versionId)).size).toBe(16)
 for(const id of legacy){const rules=gameRules(id);expect(rules.hasAbilities).toBe(rules.generation>=3);expect(rules.hasGender).toBe(rules.generation>=2);expect(rules.hasHeldItems).toBe(rules.generation>=2);expect(rules.hasNatures).toBe(rules.generation>=3);expect(rules.statKeys).toHaveLength(rules.generation===1?5:6);expect(rules.types).toHaveLength(rules.generation===1?15:17)}
 expect(games.red.versionGroup).toBe(games.blue.versionGroup);expect(games.red.versionId).not.toBe(games.blue.versionId)
 expect(games.gold.cutoff).toBe('before-first-red');expect(games.platinum.cutoff).toBe('before-first-champion')
 expect(availableGameIds).toContain('soulsilver')
 for(const id of gameIds)if(!availableGameIds.includes(id))expect(datasetForGame(id)).toBeUndefined()
})
test('HMs versionados e Rock Smash TM08 em GSC',()=>{
 expect(games.red.fieldMoves.map(x=>x.moveId)).toEqual(['cut','fly','surf','strength','flash'])
 expect(games.gold.fieldMoves.find(x=>x.moveId==='rock-smash')?.machine).toBe('TM08')
 expect(games.gold.fieldMoves.filter(x=>x.machine.startsWith('HM'))).toHaveLength(7)
 expect(games.ruby.fieldMoves.some(x=>x.moveId==='dive')).toBe(true)
 expect(games.firered.fieldMoves.some(x=>x.moveId==='dive')).toBe(false)
 expect(games.diamond.fieldMoves.find(x=>x.machine==='HM05')?.moveId).toBe('defog')
 expect(games.heartgold.fieldMoves.find(x=>x.machine==='HM05')?.moveId).toBe('whirlpool')
})
test('categorias e matriz RBY reais, Steel/Dark antes de Gen VI, sem tipagem Fairy',()=>{
 const i=historicalTypeChartFor(1),ii=historicalTypeChartFor(2),iv=historicalTypeChartFor(4)
 expect(Object.keys(i)).toHaveLength(15);expect(Object.keys(ii)).toHaveLength(17)
 expect(i.ghost.psychic).toBe(0);expect(i.bug.poison).toBe(2);expect(i.poison.bug).toBe(2);expect(i.ice.fire).toBe(1)
 expect(ii.ghost.psychic).toBe(2);expect(ii.bug.poison).toBe(.5);expect(ii.poison.bug).toBe(1);expect(ii.ice.fire).toBe(.5)
 expect(iv.ghost.steel).toBe(.5);expect(iv.dark.steel).toBe(.5);expect(typesForGame('soulsilver')).not.toContain('fairy')
 expect(damageCategory('red','fire','physical')).toBe('special')
 expect(damageCategory('emerald','dark','physical')).toBe('special')
 expect(damageCategory('diamond','dark','physical')).toBe('physical')
 expect(damageCategory('red','normal','status')).toBe('status')
 expect(()=>damageCategory('red','steel','physical')).toThrow(/geração/)
 expect(hasConventionalTypeCoverage('red',{id:'dragon-rage',type:'dragon',category:'special'})).toBe(false)
})
test('DV/Stat Exp antigos e IV/EV 0–255, total 510; gênero, itens e natureza conforme jogo',()=>{
 expect(deriveHpDV({attack:15,defense:14,speed:15,special:13})).toBe(11)
 validateMemberMechanics('red',{dvs:{attack:15},statExperience:{special:65535}})
 expect(()=>validateMemberMechanics('red',{gender:'male'})).toThrow(/gênero/)
 expect(()=>validateMemberMechanics('red',{heldItemId:'berry'})).toThrow(/itens/)
 expect(()=>validateMemberMechanics('gold',{abilityId:'overgrow'})).toThrow(/habilidades/)
 expect(()=>validateMemberMechanics('crystal',{nature:'jolly'})).toThrow(/naturezas/)
 expect(()=>validateMemberMechanics('gold',{dvs:{special:16}})).toThrow(/DV/)
 expect(()=>validateMemberMechanics('gold',{ivs:{hp:31}})).toThrow(/DV/)
 validateMemberMechanics('emerald',{ivs:{hp:31},evs:{attack:255,speed:255},nature:'jolly'})
 expect(()=>validateMemberMechanics('emerald',{evs:{attack:255,speed:255,hp:1}})).toThrow(/510/)
 expect(()=>validateMemberMechanics('diamond',{ivs:{hp:32}})).toThrow(/IV/)
})
test('compatibilidade compacta não habilita jogo, acesso explícito vs level-up',()=>{
 const raw=sample('red')
 const candidate=compactToAuditDataset(raw,'red');expect(variantOptions(candidate)).toHaveLength(0)
 const reviewed=compactToAuditDataset(raw,'red',{auditSnapshot:true,reviewedAt:'2026-12-23'})
 const options=moveOptions(reviewed,'bulbasaur').map(x=>x.move.id)
 expect(options).toContain('cut');expect(options).toContain('swords-dance');expect(options).toContain('tackle')
 expect(options).not.toContain('pound');expect(options).not.toContain('body-slam')
 expect(()=>auditDataset(reviewed,'blue')).toThrow(/versão/)
 expect(()=>parseCompactCatalog(raw,'blue')).toThrow(/incompatível/)
})
test('time de Gen I não fica incompleto pela ausência da habilidade; proíbe cruzar catálogo',()=>{
 const ds=compactToAuditDataset(sample('red'),'red',{auditSnapshot:true,reviewedAt:'2026-12-23'})
 let team=createTeam('Red',ds)
 for(let i=0;i<6;i++){team=changeTeam(team,ds,{type:'add-member',variantId:'bulbasaur'});team=changeTeam(team,ds,{type:'toggle-move',memberId:team.members[i].id,moveId:'tackle'})}
 const analysis=analyzeTeam(team,ds)
 expect(team.gameVersion).toBe('red');expect(analysis.members[0].ability.status).toBe('not-applicable');expect(analysis.partial).toBe(false);expect(analysis.defense).toHaveLength(15)
 expect(()=>changeTeam(team,ds,{type:'choose-ability',memberId:team.members[0].id,abilityId:'overgrow'})).toThrow(/habilidades/)
 expect(()=>analyzeTeam(team,soulSilverDataset)).toThrow(/diferentes/)
})
test('auditoria recusa matriz Gen I moderna e habilidade inexistente',()=>{
 const ds=compactToAuditDataset(sample('red'),'red',{auditSnapshot:true,reviewedAt:'2026-12-23'})
 const wrong=structuredClone(ds);wrong.typeChart.ghost.psychic=2
 expect(()=>auditDataset(wrong,'red')).toThrow(/matriz/)
 const ab=structuredClone(ds);ab.abilities.push({id:'overgrow',name:'Overgrow'})
 expect(()=>auditDataset(ab,'red')).toThrow(/habilidades/)
})
test('IndexedDB isolado por versão, biblioteca global agrega sem converter',async({page})=>{
 await page.goto('/')
 // Seed a deliberate UUID collision in two real game databases, then exercise the
 // compiled application. No dev-only source import or test API in production.
 const id=await page.evaluate(async()=>{
  const now=new Date().toISOString(),id=crypto.randomUUID()
  for(const [gameVersion,name] of [['red','Vermelho'],['blue','Azul']]){
   const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('dexu-'+gameVersion,1);req.onupgradeneeded=()=>req.result.createObjectStore('teams',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
   await new Promise<void>((resolve,reject)=>{const tx=db.transaction('teams','readwrite');tx.objectStore('teams').put({id,name,gameVersion,createdAt:now,updatedAt:now,revision:1,datasetVersion:'fixture',members:[]});tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)})
  }return id
 })
 await page.goto('/times');await expect(page.locator('.global-team-list li')).toHaveCount(2)
 await page.locator(`a[href="/red/times/${id}"]`).click();await expect(page.getByRole('heading',{name:'Vermelho',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Editar nome do time'}).click();await page.getByRole('textbox',{name:'Nome do time'}).fill('Vermelho revisado');await page.getByRole('button',{name:'Salvar nome'}).click();await expect(page.getByText('Salvo neste navegador')).toBeVisible()
 await page.goto('/times');await expect(page.locator('.global-team-list li')).toHaveCount(2);await expect(page.locator(`a[href="/red/times/${id}"]`)).toContainText('Vermelho revisado');await expect(page.locator(`a[href="/blue/times/${id}"]`)).toContainText('Azul')
 await page.locator(`a[href="/blue/times/${id}"]`).click();await expect(page.getByRole('heading',{name:'Azul',exact:true})).toBeVisible()
 await page.goto('/soulsilver/times/'+id);await expect(page.getByText('Time não encontrado neste navegador.')).toBeVisible()
})

test('um registro inválido não impede consultar ou abrir os times válidos',async({page})=>{
 await page.goto('/')
 const ids=await page.evaluate(async()=>{
  const now=new Date().toISOString(),good=crypto.randomUUID(),bad=crypto.randomUUID()
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('dexu-red',1);req.onupgradeneeded=()=>req.result.createObjectStore('teams',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('teams','readwrite');const store=tx.objectStore('teams');const base={gameVersion:'red',createdAt:now,updatedAt:now,revision:1,datasetVersion:'fixture',members:[]};store.put({...base,id:good,name:'Time íntegro'});store.put({...base,id:bad,name:'Time inválido',members:null,updatedAt:42});tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)})
  return {good,bad}
 })
 await page.goto('/times')
 await expect(page.locator('.global-team-list li')).toHaveCount(1)
 await expect(page.getByText('Time íntegro',{exact:true})).toBeVisible()
 await page.locator('a[href="/red/times/'+ids.good+'"]').click()
 await expect(page.getByRole('heading',{name:'Time íntegro',exact:true})).toBeVisible()
 await page.goto('/red/times/'+ids.bad)
 await expect(page.getByRole('alert')).toContainText('dados originais foram preservados')
 const original=await page.evaluate(async id=>{const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('dexu-red',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return new Promise((resolve,reject)=>{const tx=db.transaction('teams','readonly'),req=tx.objectStore('teams').get(id);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close()})},ids.bad)
 expect(original).toMatchObject({id:ids.bad,members:null,updatedAt:42})
})

test('times SoulSilver do formato original permanecem disponíveis e editáveis',async({page})=>{
 await page.goto('/')
 const team=await page.evaluate(async()=>{
  const now='2026-09-26T12:00:00.000Z',id=crypto.randomUUID()
  // Fields and datasetVersion from the original SoulSilver v1 schema; no contentScope.
  const value={id,name:'Time de 2026',gameVersion:'soulsilver',createdAt:now,updatedAt:now,revision:5,datasetVersion:'soulsilver-sample-2026.09.26-1',members:[{id:crypto.randomUUID(),variantId:'chikorita',abilityId:null,moveIds:['vine-whip']}]}
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('dexu-soulsilver',1);req.onupgradeneeded=()=>req.result.createObjectStore('teams',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('teams','readwrite');tx.objectStore('teams').put(value);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)})
  return value
 })
 await page.goto('/times')
 await expect(page.locator('.global-team-list li')).toContainText('Time de 2026')
 await page.locator('a[href="/soulsilver/times/'+team.id+'"]').click()
 await expect(page.getByRole('heading',{name:'Time de 2026',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Editar nome do time'}).click()
 await page.getByRole('textbox',{name:'Nome do time'}).fill('Time legado revisado')
 await page.getByRole('button',{name:'Salvar nome'}).click()
 await expect(page.getByText('Salvo neste navegador')).toBeVisible()
 const stored=await page.evaluate(async id=>{const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('dexu-soulsilver',1);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});return new Promise((resolve,reject)=>{const tx=db.transaction('teams','readonly'),req=tx.objectStore('teams').get(id);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close()})},team.id)
 expect(stored).toMatchObject({id:team.id,name:'Time legado revisado',createdAt:team.createdAt,revision:6,members:team.members})
})
