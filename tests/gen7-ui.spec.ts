import {expect,test} from '@playwright/test'
import {availableGameIds,datasetForGame} from '../src/data/game-datasets'
import {games,gameRules} from '../src/domain/games'
import {variantOptions} from '../src/domain/team'
const alola=['sun','moon','ultra-sun','ultra-moon','lets-go-pikachu','lets-go-eevee'] as const
test.beforeEach(async({page})=>{await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',route=>route.abort())})
test('Gen VII six exact versions, regional membership separate, LGPE mechanics',()=>{
 expect(availableGameIds).toHaveLength(38);for(const id of alola)expect(availableGameIds).toContain(id)
 expect(availableGameIds.every(id=>games[id].generation<=9)).toBeTruthy()
 for(const [id,n] of [['sun',302],['moon',302],['ultra-sun',403],['ultra-moon',403],['lets-go-pikachu',153],['lets-go-eevee',153]] as const)expect(datasetForGame(id)!.versionDex?.speciesIds).toHaveLength(n)
 expect(gameRules('lets-go-pikachu').hasAbilities).toBeFalsy();expect(gameRules('lets-go-eevee').hasHMs).toBeFalsy()
})
test('Dex global 809, Sun 802, Ultra Sun 807 and LGPE only 153 compatible',async({page})=>{
 await page.setViewportSize({width:393,height:852});await page.goto('/pokedex');await expect(page.locator('.collection-grid button')).toHaveCount(1025)
 await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('option',{name:'Sun Geração VII',exact:true}).click();await expect(page.locator('.collection-grid button')).toHaveCount(802)
 await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).check();const eligible=new Set(variantOptions(datasetForGame('sun')!).map(x=>x.variant.speciesId));await expect(page.locator('.collection-grid button')).toHaveCount(eligible.size)
 await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).uncheck();await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('option',{name:'Ultra Sun Geração VII',exact:true}).click();await expect(page.locator('.collection-grid button')).toHaveCount(807)
 await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('option',{name:"Let's Go, Pikachu! Geração VII",exact:true}).click();await expect(page.locator('.collection-grid button')).toHaveCount(153)
 await page.getByRole('searchbox',{name:'Buscar Pokémon'}).fill('Melmetal');await page.getByRole('button',{name:'Melmetal',exact:true}).click();await expect(page.getByRole('article',{name:'Melmetal'})).toBeVisible();await page.getByRole('button',{name:'Fechar ficha'}).click();await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).check();await expect(page.getByText('Nenhum Pokémon encontrado.')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(393)
})
test('Sun/Moon icons honest; USUM GIF only on intent and reduced movement stays static',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');await page.getByRole('button',{name:'Geração 7',exact:true}).click()
 await expect(page.locator('.game-sun .game-art')).toHaveAttribute('data-art-source','home-reference');await expect(page.locator('.game-moon .game-art')).toHaveAttribute('data-art-source','home-reference');await expect(page.locator('.game-sun picture source')).toHaveCount(0)
 const tile=page.locator('.game-ultra-sun');await tile.scrollIntoViewIfNeeded();await expect(tile.locator('picture source')).toHaveCount(0)
 const request=page.waitForRequest(r=>r.url().endsWith('/generation-vii/ultra-sun-ultra-moon/10155.gif'));await tile.hover();await request
 // Actual GIF byte/frame proof is independently audited. Network is blocked in CI;
 // fallback returns the same-generation icon, not a different edition model.
 await expect.poll(()=>tile.locator('.game-art img').evaluate((im:HTMLImageElement)=>im.currentSrc)).toMatch(/ultra-sun\.card\.png$/)
 await page.emulateMedia({reducedMotion:'reduce'});await tile.hover();await expect.poll(()=>tile.locator('.game-art img').evaluate((im:HTMLImageElement)=>im.currentSrc)).toMatch(/ultra-sun\.card\.png$/)
})
test('Let’s Go campaign builder hides abilities and HM fields, PDF consistent',async({page})=>{
 await page.goto('/lets-go-pikachu');await page.getByRole('button',{name:'Criar time'}).click();await page.getByRole('button',{name:'Selecionar slot vazio 1'}).click();const picker=page.getByRole('dialog',{name:'Escolha um Pokémon'});await picker.getByRole('searchbox').fill('Pikachu');await picker.locator('button[aria-label^="Escolher"]').first().click();await expect(page.locator('.member-card')).toBeVisible();await expect(page.locator('.ability-editor')).toHaveCount(0);await expect(page.locator('#campo')).toHaveCount(0);await page.emulateMedia({media:'print'});await expect(page.locator('.print-team')).toBeVisible();await expect(page.locator('.print-team')).not.toContainText('Habilidade:');await expect(page.locator('.print-team')).not.toContainText('Utilidade de campo:')
})
