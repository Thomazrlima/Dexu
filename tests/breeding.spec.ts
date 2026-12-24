import {expect,test} from '@playwright/test'
import dataJson from '../public/datasets/breeding.json' with {type:'json'}
import {compatible,eggGroups,eggMovesFor,inheritedEggMoves,ivInheritanceCount,ivTargetProbability,natureHint,supportsBreeding,type BreedingData,type Parent} from '../src/domain/breeding'
const data=dataJson as unknown as BreedingData
const p=(id:number,sex:Parent['sex'],values:(number|null)[]=Array(6).fill(null)):Parent=>({id,sex,values,item:'none',moves:[]})
test('breed availability and exact historical egg groups',()=>{
 for(const g of ['red','blue','yellow','lets-go-pikachu','lets-go-eevee','legends-arceus','legends-za'] as const)expect(supportsBreeding(g)).toBe(false)
 expect(eggGroups(data,330,7)).toEqual([3]);expect(eggGroups(data,330,8)).toContain(14)
 expect(eggGroups(data,475,7)).toEqual([11]);expect(eggGroups(data,475,8)).toContain(8)
 expect(Object.keys(data.species)).toHaveLength(1025)
})
test('compatibility and normal descendants, Ditto, babies and same sexes',()=>{
 expect(compatible(data,'soulsilver',p(25,'female'),p(132,'unknown'))).toMatchObject({status:'compatible',children:[172]})
 expect(compatible(data,'soulsilver',p(25,'female'),p(25,'male'))).toMatchObject({status:'compatible',children:[172]})
 expect(compatible(data,'soulsilver',p(25,'female'),p(25,'female')).status).toBe('incompatible')
 expect(compatible(data,'soulsilver',p(172,'female'),p(132,'unknown')).status).toBe('incompatible')
 expect(compatible(data,'sapphire',p(183,'female'),p(132,'unknown'))).toMatchObject({status:'compatible',children:[183]})
 expect(compatible(data,'sapphire',{...p(183,'female'),item:'incense'},p(132,'unknown'))).toMatchObject({status:'conditional',children:[298]})
 expect(compatible(data,'scarlet',p(183,'female'),p(132,'unknown'))).toMatchObject({status:'compatible',children:[298]})
 expect(compatible(data,'platinum',p(490,'unknown'),p(132,'unknown'))).toMatchObject({status:'compatible',children:[489]})
})
test('generation II requires confirmed DVs and prevents related parents',()=>{
 expect(compatible(data,'gold',p(25,'female'),p(132,'unknown')).status).toBe('conditional')
 expect(compatible(data,'gold',p(25,'female',[1,8,8,0]),p(132,'unknown',[0,8,0,0])).status).toBe('incompatible')
 expect(compatible(data,'gold',p(25,'female',[1,8,8,0]),p(132,'unknown',[0,9,0,0])).status).toBe('compatible')
})
test('version-specific egg moves only and parent transmission rule',()=>{
 const egg=eggMovesFor(data,'soulsilver',172);expect(egg.length).toBeGreaterThan(0)
 const m=egg[0];expect(inheritedEggMoves(data,'soulsilver',172,{...p(25,'female'),moves:[m]},p(25,'male'))).toEqual([])
 expect(inheritedEggMoves(data,'soulsilver',172,p(25,'female'),{...p(25,'male'),moves:[m]})).toEqual([m])
 const modern=eggMovesFor(data,'scarlet',172);expect(modern.length).toBeGreaterThan(0)
 expect(inheritedEggMoves(data,'scarlet',172,{...p(25,'female'),moves:[modern[0]]},p(25,'male'))).toEqual([modern[0]])
})
test('exact IV model for modern generation only',()=>{
 expect(ivInheritanceCount('soulsilver',true)).toBe(3)
 expect(ivInheritanceCount('platinum',false)).toBeNull()
 expect(ivInheritanceCount('black',false)).toBe(3)
 expect(natureHint('scarlet',{...p(25,'female'),item:'everstone',nature:'Adamant'},p(132,'unknown'))).toContain('Adamant')
 expect(ivInheritanceCount('scarlet',true)).toBe(5)
 expect(ivInheritanceCount('scarlet',false)).toBe(3)
 const perfect=Array(6).fill(31)
 expect(ivTargetProbability(perfect,perfect,Array(6).fill(true),5)).toBeCloseTo(1/32,12)
 expect(ivTargetProbability(perfect,perfect,Array(6).fill(true),3)).toBeCloseTo(1/32768,12)
 expect(ivTargetProbability(perfect,Array(6).fill(null),Array(6).fill(true),5)).toBeNull()
})
