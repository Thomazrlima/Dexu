import {expect,test} from '@playwright/test'
import {availableGameIds,datasetForGame} from '../src/data/game-datasets'
import {gameRules,games} from '../src/domain/games'
import {variantOptions,moveOptions} from '../src/domain/team'
const eight=['sword','shield','brilliant-diamond','shining-pearl','legends-arceus'] as const
test.beforeEach(async({page})=>{await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',r=>r.abort())})
test('Gen VIII native rules and exact stats, no EV yield or ability in PLA',()=>{
 expect(availableGameIds).toHaveLength(38);for(const id of eight){expect(availableGameIds).toContain(id);const d=datasetForGame(id)!;expect(d.variants.every(v=>v.stats?.baseStats.length===6&&v.stats.evidenceIds.length>0)).toBeTruthy()}
 expect(availableGameIds.every(id=>games[id].generation<=9)).toBeTruthy();expect(gameRules('legends-arceus').battleSystem).toBe('action-order');expect(gameRules('legends-arceus').hasAbilities).toBeFalsy();expect(datasetForGame('legends-arceus')!.variants.every(v=>!v.stats?.evYield)).toBeTruthy();expect(gameRules('brilliant-diamond').hasHMs).toBeFalsy()
 const sword=datasetForGame('sword')!;expect(sword.learnset.some(r=>r.method==='tr'&&r.availableBeforeCutoff)).toBeTruthy()
})
test('1025 global, version roster separate and searchable game selector on mobile',async({page})=>{
 await page.setViewportSize({width:393,height:852});await page.goto('/pokedex');await expect(page.locator('.collection-grid button')).toHaveCount(1025)
 const choose=async(name:string)=>{await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('searchbox',{name:'Buscar jogo'}).fill(name);await page.getByRole('option',{name:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+' Geração VIII$')}).click()}
 await choose('Sword');await expect(page.locator('.collection-grid button')).toHaveCount(664);await expect(page.getByText(/DLC e transferências/)).toBeVisible();await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).check();await expect(page.locator('.collection-grid button')).toHaveCount(new Set(variantOptions(datasetForGame('sword')!).map(x=>x.variant.speciesId)).size)
 await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).uncheck();await choose('Brilliant Diamond');await expect(page.locator('.collection-grid button')).toHaveCount(493);await choose('Legends: Arceus');await expect(page.locator('.collection-grid button')).toHaveCount(242);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(393)
})
test('Sword shows TR as distinct selectable method; Legends base stats visible but no simulator',async({page})=>{
 const d=datasetForGame('sword')!,c=variantOptions(d).find(({variant})=>moveOptions(d,variant.id).some(o=>o.relations[0]?.method==='tr'))!.variant;const tr=moveOptions(d,c.id).find(o=>o.relations[0]?.method==='tr')!
 await page.goto('/sword');await page.getByRole('button',{name:'Criar time'}).click();await page.getByRole('button',{name:'Selecionar slot vazio 1'}).click();const select=page.getByRole('dialog',{name:'Escolha um Pokémon'});await select.getByRole('searchbox').fill(String(c.speciesId));await select.getByRole('button',{name:'Escolher #'+String(c.speciesId).padStart(3,'0')+' '+c.name,exact:true}).click();await page.getByRole('button',{name:'Escolher golpe 1'}).click();const move=page.getByRole('dialog',{name:'Escolher golpe 1'});await move.getByRole('searchbox',{name:'Buscar golpe'}).fill(tr.move.name);const row=move.locator('button[aria-label]').filter({hasText:tr.move.name}).first();await expect(row).toContainText('TR');await row.click();await expect(page.getByRole('button',{name:'Trocar golpe '+tr.move.name})).toBeVisible()
 await page.goto('/legends-arceus/pokedex');await expect(page.getByRole('region',{name:'Atributos base'})).toBeVisible();await expect(page.getByRole('region',{name:'Atributos base'})).toContainText('não atributos calculados');await expect(page.getByText('Habilidades disponíveis')).toHaveCount(0)
})
test('heavy game model requests only while intending to open with normal motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');await page.getByRole('button',{name:'Todas as gerações'}).click();const tile=page.getByRole('link',{name:'Entrar em Sword',exact:true});await tile.waitFor();await tile.scrollIntoViewIfNeeded();await expect(tile.locator('picture source')).toHaveCount(0);const r=page.waitForRequest(req=>req.url().endsWith('/generation-viii/sword-shield/888.webp'));await tile.hover();await r;await expect.poll(()=>tile.locator('.game-art img').evaluate((im:HTMLImageElement)=>im.currentSrc)).toMatch(/sword\.card\.png$/)
})
test('mobile first selection loads only current title dataset, not other expanded catalogs',async({page})=>{
 await page.setViewportSize({width:393,height:852});const requests:string[]=[];page.on('request',r=>{if(/\/datasets\/[^/?]+-sample\.json(?:\?|$)/.test(r.url()))requests.push(new URL(r.url()).pathname)});await page.goto('/');await page.getByRole('button',{name:'Geração 7',exact:true}).click();await page.getByRole('link',{name:'Entrar em Ultra Sun',exact:true}).click();await page.getByRole('button',{name:'Criar time'}).click();await page.getByRole('button',{name:'Selecionar slot vazio 1'}).waitFor({timeout:15000});expect([...new Set(requests)]).toEqual(['/datasets/ultra-sun-sample.json']);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(393)
})
