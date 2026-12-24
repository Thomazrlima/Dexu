import {expect,test} from '@playwright/test'
import {availableGameIds} from '../src/data/game-datasets'
import {games,gameRules,campaignLabel} from '../src/domain/games'
import {variantOptions,moveOptions,abilityOptions} from '../src/domain/team'
import {datasetForGame} from '../src/data/game-datasets'
// Functional journeys remain deterministic offline; sprite bytes and animation are audited separately.
test.beforeEach(async({page})=>{await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',route=>route.abort())})
for(const id of availableGameIds){
 test(`${games[id].name}: entrada, criar, escolher, editar e preservar versão`,async({page})=>{
  await page.goto('/'+id)
  await expect(page.getByRole('heading',{name:games[id].name,exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Criar time'}).click()
  await expect(page).toHaveURL(new RegExp('/'+id+'/times/[a-f0-9-]+$'))
  const teamURL=page.url()
  await expect(page.locator('.team-strip__footer')).toContainText(games[id].region,{timeout:15000})
  await expect(page.locator('.team-strip__footer')).toContainText(campaignLabel(id))
  await page.getByRole('button',{name:'Selecionar slot vazio 1'}).click()
  const dialog=page.getByRole('dialog',{name:'Escolha um Pokémon'})
  await expect(dialog).toBeVisible()
  const dataset=datasetForGame(id)!
  const candidate=(variantOptions(dataset).find(({variant})=>moveOptions(dataset,variant.id).length>0)??variantOptions(dataset)[0]).variant
  await dialog.getByRole('searchbox').fill(String(candidate.speciesId))
  await dialog.getByRole('button',{name:'Escolher #'+String(candidate.speciesId).padStart(3,'0')+' '+candidate.name,exact:true}).click()
  await expect(page.locator('.member-card')).toBeVisible()
  await expect(page.getByText('Salvo neste navegador')).toBeVisible()
  const availableMoves=moveOptions(dataset,candidate.id)
  if(availableMoves.length){
    const move=availableMoves[0].move
    await page.getByRole('button',{name:'Escolher golpe 1'}).click()
    const moves=page.getByRole('dialog',{name:'Escolher golpe 1'})
    await moves.getByRole('searchbox',{name:'Buscar golpe'}).fill(move.name)
    await moves.locator('button[aria-label]').filter({hasText:move.name}).first().click()
    await expect(page.getByRole('button',{name:'Trocar golpe '+move.name})).toBeVisible()
    await expect(page.getByText('Salvo neste navegador')).toBeVisible()
  }
  const abilities=abilityOptions(dataset,candidate.id)
  if(abilities.length>1){await page.getByRole('button',{name:abilities[1].ability.name,exact:true}).click();await expect(page.getByText('Salvo neste navegador')).toBeVisible()}
  if(!gameRules(id).hasAbilities)await expect(page.locator('.ability-editor')).toHaveCount(0)
  else await expect(page.locator('.ability-editor')).toHaveCount(1)
  await expect(page.locator('.coverage-summary-row')).toHaveCount(gameRules(id).types.length)
  await page.getByRole('button',{name:'Ver matriz detalhada'}).click()
  await expect(page.locator('.coverage-table tbody tr')).toHaveCount(gameRules(id).types.length)
  await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name:'Meus times'}).click()
  await expect(page.locator('.global-team-list li')).toHaveCount(1)
  await expect(page.locator('.global-team-list li')).toContainText(games[id].name)
  await page.locator('.global-team-list li a').click()
  await expect(page).toHaveURL(teamURL)
  await expect(page.locator('.member-card')).toBeVisible()
  await page.evaluate(()=>{window.print=()=>{document.body.dataset.printInvoked='true'}})
  await page.getByRole('button',{name:'Imprimir / salvar PDF'}).click()
  await expect(page.locator('body')).toHaveAttribute('data-print-invoked','true')
  await page.emulateMedia({media:'print'})
  await expect(page.locator('.print-team')).toBeVisible()
  await expect(page.locator('.print-team')).toContainText(games[id].name)
  if(!gameRules(id).hasAbilities)await expect(page.locator('.print-team')).not.toContainText('Habilidade:')
 })
}
test('sprites dos jogos animados são originais e respeitam movimento reduzido',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/')
 await page.getByRole('button',{name:'Todas as gerações'}).click()
 for(const id of ['soulsilver','heartgold','diamond','pearl','platinum','emerald','crystal','black','white','black-2','white-2']){
  const selector=id==='soulsilver'?'.hero-lugia img':'.game-'+id+' .game-art img'
  await page.locator(selector).scrollIntoViewIfNeeded()
  await expect.poll(()=>page.locator(selector).evaluate((img:HTMLImageElement)=>img.currentSrc)).toMatch(/((?:animated|loop)\.png|(?:crystal|black|white|black-2|white-2)\.gif)$/)
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect.poll(()=>page.locator('.game-crystal .game-art img').evaluate((img:HTMLImageElement)=>img.currentSrc)).toMatch(/crystal\.png$/)
 await expect.poll(()=>page.locator('.hero-lugia img').evaluate((img:HTMLImageElement)=>img.currentSrc)).toMatch(/soulsilver\.png$/)
})
