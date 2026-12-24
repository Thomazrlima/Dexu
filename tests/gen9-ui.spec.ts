import {expect,test} from '@playwright/test'
import {availableGameIds,datasetForGame} from '../src/data/game-datasets'
import {gameRules} from '../src/domain/games'
import {variantOptions} from '../src/domain/team'
test.beforeEach(async({page})=>{await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',r=>r.abort())})
test('IX titles, native roster outside region and special real-time rules',()=>{
 expect(availableGameIds).toHaveLength(38)
 for(const id of ['scarlet','violet','legends-za'] as const)expect(availableGameIds).toContain(id)
 for(const id of ['scarlet','violet'] as const)expect(variantOptions(datasetForGame(id)!).some(x=>x.variant.speciesId===863)).toBeTruthy()
 const za=gameRules('legends-za');expect(za.battleSystem).toBe('real-time');expect(za.hasAbilities).toBeFalsy();expect(za.hasHMs).toBeFalsy()
 expect(variantOptions(datasetForGame('legends-za')!).some(x=>/(^|[-:])(mega|primal|gigantamax)([-:]|$)/i.test(x.variant.id))).toBeFalsy()
})
test('IX Pokédex global, campaign and limited source scopes on mobile',async({page})=>{
 await page.setViewportSize({width:393,height:852});await page.goto('/pokedex');await expect(page.locator('.collection-grid button')).toHaveCount(1025)
 const choose=async(name:string)=>{await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('searchbox',{name:'Buscar jogo'}).fill(name);await page.getByRole('option',{name:new RegExp('^'+name+' Geração IX$')}).click()}
 await choose('Scarlet');await expect(page.locator('.collection-grid button')).toHaveCount(401);await expect(page.getByText(/Elenco regional e nativo comprovado/)).toBeVisible()
 await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).check();await expect(page.locator('.collection-grid button')).toHaveCount(369)
 await page.getByRole('searchbox',{name:'Buscar Pokémon'}).fill('Perrserker');await expect(page.locator('.collection-grid button')).toHaveCount(1)
 await page.getByRole('searchbox',{name:'Buscar Pokémon'}).clear();await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).uncheck()
 await choose('Legends: Z-A');await expect(page.locator('.collection-grid button')).toHaveCount(232);await expect(page.getByText(/outras espécies compatíveis ainda não auditadas/)).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(393)
})
test('Z-A native formation ready without ability or HM panels',async({page})=>{
 await page.goto('/legends-za');await page.getByRole('button',{name:'Criar time'}).click();await page.getByRole('button',{name:'Selecionar slot vazio 1'}).click();const selector=page.getByRole('dialog',{name:'Escolha um Pokémon'});await selector.getByRole('searchbox').fill('Pikachu');await selector.getByRole('button',{name:'Escolher #025 Pikachu',exact:true}).click();await expect(page.getByRole('button',{name:'Escolher golpe 1'})).toBeVisible();await expect(page.getByText('Habilidades disponíveis')).toHaveCount(0)
})
test('IX exact large animation only requested on tile intent',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');await page.getByRole('button',{name:'Todas as gerações'}).click();const tile=page.getByRole('link',{name:'Entrar em Scarlet',exact:true});await tile.waitFor();await page.mouse.move(1,1);await tile.scrollIntoViewIfNeeded();await expect(tile.locator('picture source')).toHaveCount(0);const r=page.waitForRequest(req=>req.url().endsWith('/generation-ix/scarlet-violet/1007.webp'));await tile.hover();await r;await expect.poll(()=>tile.locator('.game-art img').evaluate((im:HTMLImageElement)=>im.currentSrc)).toMatch(/scarlet\.card\.png$/)
})
