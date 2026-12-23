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
