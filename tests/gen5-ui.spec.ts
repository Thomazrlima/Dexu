import {expect,test} from '@playwright/test'
import {availableGameIds,datasetForGame} from '../src/data/game-datasets'
import {variantOptions} from '../src/domain/team'
import {games} from '../src/domain/games'
const unova=['black','white','black-2','white-2'] as const
test.beforeEach(async({page})=>{await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',route=>route.abort())})
test('Unova v1/v2 todos registrados, dados distintos, sem ativar jogos seguintes',()=>{
 expect(availableGameIds).toHaveLength(38);for(const id of unova)expect(availableGameIds).toContain(id)
 expect(availableGameIds.every(id=>games[id].generation<=9)).toBeTruthy()
 expect(datasetForGame('black')!.versionDex?.speciesIds).toHaveLength(156)
 expect(datasetForGame('white')!.versionDex?.speciesIds).toHaveLength(156)
 expect(datasetForGame('black-2')!.versionDex?.speciesIds).toHaveLength(301)
 expect(datasetForGame('white-2')!.versionDex?.speciesIds).toHaveLength(301)
})
test('Gen V mobile: Pokédex Nacional, filtro versão, campanha e tipos sem Fada',async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto('/pokedex')
 await expect(page.locator('.collection-grid button')).toHaveCount(1025)
 await page.getByRole('button',{name:'Geração 5',exact:true}).click();await expect(page.locator('.collection-grid button')).toHaveCount(156)
 await page.getByRole('button',{name:'Todas as gerações'}).click()
 await page.getByRole('button',{name:/^Jogo:/}).click();await page.getByRole('option',{name:'Black 2 Geração V',exact:true}).click()
 await expect(page.locator('.collection-grid button')).toHaveCount(649)
 await page.getByRole('searchbox',{name:'Buscar Pokémon'}).fill('Victini');await page.getByRole('button',{name:'Victini',exact:true}).click();await expect(page.getByRole('article',{name:'Victini'})).toBeVisible()
 await page.getByRole('button',{name:'Fechar ficha'}).click();await page.getByRole('checkbox',{name:'Só obtíveis na campanha'}).check();await expect(page.getByText('Nenhum Pokémon encontrado.')).toBeVisible()
 await page.getByRole('searchbox',{name:'Buscar Pokémon'}).fill('');const eligible=new Set(variantOptions(datasetForGame('black-2')!).map(x=>x.variant.speciesId));await expect(page.locator('.collection-grid button')).toHaveCount(eligible.size)
 await page.getByRole('button',{name:/^Tipo:/}).click();await expect(page.getByRole('option',{name:'Fada',exact:true})).toHaveCount(0)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
test('rota Black 2 normaliza barra final e mantém contexto',async({page})=>{
 await page.goto('/black-2/?ref=unova#conteudo');await expect(page).toHaveURL(/\/black-2\?ref=unova#conteudo$/)
 await expect(page.getByRole('heading',{name:'Black 2',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Criar time'}).click();await expect(page).toHaveURL(/\/black-2\/times\/[a-f0-9-]+$/)
 const url=page.url();await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name:'Meus times'}).click();await expect(page.locator('.global-team-list li')).toContainText('Black 2');await page.locator('.global-team-list li a').click();await expect(page).toHaveURL(url)
})
