import {test,expect} from '@playwright/test'
import {boxLayout,boxPages,planSpecies} from '../src/domain/boxes'
import {gameIds} from '../src/domain/games'
test('capacidades de armazenamento internacionais para todas as edições',()=>{
 expect(gameIds).toHaveLength(38)
 expect(boxLayout('red')).toMatchObject({containers:12,slots:20})
 expect(boxLayout('crystal')).toMatchObject({containers:14,slots:20})
 expect(boxLayout('emerald')).toMatchObject({containers:14,slots:30})
 expect(boxLayout('soulsilver')).toMatchObject({containers:18,slots:30})
 expect(boxLayout('black')).toMatchObject({containers:24,slots:30})
 expect(boxLayout('x')).toMatchObject({containers:31,slots:30})
 expect(boxLayout('ultra-sun')).toMatchObject({containers:32,slots:30})
 expect(boxLayout('lets-go-pikachu')).toMatchObject({containers:40,slots:25})
 expect(boxLayout('brilliant-diamond')).toMatchObject({containers:40,slots:30})
 expect(boxLayout('legends-arceus')).toMatchObject({containers:32,slots:30,label:'Pastagem'})
 for(const game of gameIds)expect(boxLayout(game).containers*boxLayout(game).slots).toBeGreaterThan(0)
})
test('living e terminais consideram ramificações e descendentes dentro do escopo',()=>{
 const rows=[{id:133,name:'Eevee'},{id:134,name:'Vaporeon'},{id:135,name:'Jolteon'},{id:25,name:'Pikachu'},{id:172,name:'Pichu'},{id:1,name:'Bulbasaur'},{id:3,name:'Venusaur'},{id:133,name:'Eevee'}]
 expect(planSpecies(rows,'living','number').map(s=>s.id)).toEqual([1,3,25,133,134,135,172])
 expect(planSpecies(rows,'terminal','number').map(s=>s.id)).toEqual([3,25,134,135])
 expect(planSpecies(rows,'terminal','alphabetical').map(s=>s.name)).toEqual(['Jolteon','Pikachu','Vaporeon','Venusaur'])
})
test('vagas e excedente permanecem estáveis',()=>{
 const rows=Array.from({length:25},(_,i)=>({id:i+1,name:String(i+1)}))
 const {pages,overflow}=boxPages(rows,{containers:1,slots:20,columns:5,label:'Box',note:''})
 expect(pages[0].map(s=>s?.id)).toEqual(Array.from({length:20},(_,i)=>i+1))
 expect(overflow).toHaveLength(5)
 expect(boxPages(rows.slice(0,2),boxLayout('red')).pages[0].slice(2).every(s=>s===null)).toBe(true)
})

test('box mostra capturas sem deslocar lacunas, e guarda preferências locais',async({page})=>{
 await page.goto('/boxes')
 await expect(page.getByRole('heading',{name:'Organizador de boxes'})).toBeVisible()
 await expect(page.locator('.box-grid')).toBeVisible()
 await expect(page.locator('.box-slot')).toHaveCount(30)
 await page.evaluate(async()=>{
  const db=await new Promise<IDBDatabase>((res,rej)=>{const r=indexedDB.open('dexu-collection',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})
  await new Promise<void>((res,rej)=>{const tx=db.transaction('captures','readwrite');tx.objectStore('captures').put({game:'soulsilver',speciesId:16,formKey:'',regular:true,shiny:true,updatedAt:new Date().toISOString()});tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})
  db.close()
 })
 await page.reload()
 await expect(page.locator('.box-slot-caught')).toHaveCount(1)
 await expect(page.locator('.box-shiny')).toHaveCount(1)
 await expect(page.locator('.box-slot')).toHaveCount(30)
 await page.getByRole('button',{name:/Últimas evoluções/}).click()
 await expect(page.getByRole('button',{name:/Últimas evoluções/})).toHaveAttribute('aria-pressed','true')
 await page.reload()
 await expect(page.getByRole('button',{name:/Últimas evoluções/})).toHaveAttribute('aria-pressed','true')
 await page.setViewportSize({width:390,height:844})
 await expect(page.locator('.box-grid')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
