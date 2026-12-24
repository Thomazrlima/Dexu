import {expect,test} from '@playwright/test'
import {availableGameIds,datasetForGame} from '../src/data/game-datasets'
import {games,typesForGame} from '../src/domain/games'
const kalos=['x','y','omega-ruby','alpha-sapphire'] as const
test.beforeEach(async({page})=>{await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',route=>route.abort())})
test('Gen VI versão roster real, Fairy e marco individual; não habilita VIII',()=>{
 expect(availableGameIds).toHaveLength(38);for(const id of kalos){expect(availableGameIds).toContain(id);expect(typesForGame(id)).toHaveLength(18);expect(games[id].generation).toBe(6)}
 expect(availableGameIds.every(id=>games[id].generation<=9)).toBeTruthy()
 expect(datasetForGame('x')!.versionDex?.speciesIds).toHaveLength(457);expect(datasetForGame('y')!.versionDex?.speciesIds).toHaveLength(457)
 expect(datasetForGame('omega-ruby')!.versionDex?.speciesIds).toHaveLength(211);expect(datasetForGame('alpha-sapphire')!.versionDex?.speciesIds).toHaveLength(211)
})
test('Pokédex mobile mantém tipo histórico Clefairy normal em V, Fada em VI',async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto('/pokedex');await expect(page.locator('.collection-grid button')).toHaveCount(1025)
 await page.getByRole('searchbox',{name:'Buscar Pokémon'}).fill('Clefairy');await page.getByRole('button',{name:'Clefairy',exact:true}).click();const detail=page.getByRole('article',{name:'Clefairy'});await expect(detail.locator('.type-badge')).toHaveText('Fada')
 await page.getByRole('button',{name:'Fechar ficha'}).click();await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('option',{name:'Black Geração V',exact:true}).click();await page.getByRole('button',{name:'Clefairy',exact:true}).click();await expect(detail.locator('.type-badge')).toHaveText('Normal')
 await page.getByRole('button',{name:'Fechar ficha'}).click();await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('option',{name:'X Geração VI',exact:true}).click();await page.getByRole('button',{name:'Clefairy',exact:true}).click();await expect(detail.locator('.type-badge')).toHaveText('Fada');await page.getByRole('button',{name:'Fechar ficha'}).click()
 await page.getByRole('button',{name:/^Tipo:/}).click();await expect(page.getByRole('option',{name:'Fada',exact:true})).toBeVisible();await page.keyboard.press('Escape')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
test('mascotes VI estáticos autênticos não simulam animação',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Geração 6',exact:true}).click();for(const id of kalos){const img=page.locator('.game-'+id+' .game-art img');await img.scrollIntoViewIfNeeded();await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBeTruthy();await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.currentSrc)).toMatch(new RegExp('/'+id+'\\.png$'));await expect(page.locator('.game-'+id+' picture source')).toHaveCount(0)}
})
