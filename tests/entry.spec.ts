import { expect, test } from '@playwright/test'

for (const viewport of [{ width: 375, height: 812 }, { width: 1365, height: 900 }]) {
  test(`entrada por teclado em ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')

    await expect(page.getByRole('heading', { name: /escolha seu jogo/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /entrar em soulsilver/i })).toBeVisible()
    for (const game of ['HeartGold', 'Emerald', 'Platinum']) {
      const row = page.getByRole('listitem').filter({ hasText: game })
      await expect(row).toContainText('Em estudo, sem previsão')
      await expect(row.getByRole('link')).toHaveCount(0)
    }

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Dexu — Jogos' })).toBeFocused()
    const target = page.getByRole('link', { name: /entrar em soulsilver/i })
    for (let index=0; index<10 && !(await target.evaluate(el=>el===document.activeElement)); index++) await page.keyboard.press('Tab')
    await expect(target).toBeFocused()
    expect(await page.getByRole('link', { name: /entrar em soulsilver/i }).evaluate((link) =>
      getComputedStyle(link).outlineStyle,
    )).not.toBe('none')
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(/\/soulsilver$/)
    await expect(page.getByRole('heading', { name: 'SoulSilver', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Criar time' })).toBeVisible()
    await expect(page.getByRole('link', { name: /ver times salvos/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Pokédex' })).toBeVisible()
    await expect(page.getByRole('link', { name: /explorar catálogo/i })).toBeVisible()
    await expect(page.getByText('Johto e Kanto', { exact: true })).toBeVisible()
    await expect(page.getByText('Antes do primeiro confronto com Red', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)

    await page.getByRole('link', { name: 'Voltar aos jogos' }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { name: /escolha seu jogo/i })).toBeVisible()
  })
}

test('navegação principal, catálogo pesquisável e criação direta em Meus times', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  const nav=page.getByRole('navigation',{name:'Navegação principal'})
  await nav.getByRole('link',{name:'Pokédex'}).click()
  await expect(page).toHaveURL(/\/soulsilver\/pokedex$/)
  await expect(page.locator('.collection-grid button')).toHaveCount(10)
  await page.getByRole('searchbox',{name:'Buscar Pokémon no catálogo'}).fill('Wooper')
  await expect(page.locator('.collection-grid button')).toHaveCount(1)
  await expect(page.getByRole('article',{name:'Wooper'})).toBeVisible()
  await expect(page.locator('.collection-detail .acquisition')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await nav.getByRole('link',{name:'Meus times'}).click()
  await expect(page.getByRole('heading',{name:'Nenhum time salvo'})).toBeVisible()
  await page.getByRole('button',{name:'Novo time'}).click()
  await expect(page).toHaveURL(/\/soulsilver\/times\/[a-f0-9-]+$/)
  await page.getByRole('button',{name:'Selecionar slot vazio 1'}).click()
  await page.getByRole('button',{name:'Escolher #152 Chikorita'}).click()
  await expect(page.getByText('Salvo neste navegador')).toBeVisible()
  await nav.getByRole('link',{name:'Meus times',exact:true}).click()
  await expect(page.locator('.saved-list li')).toHaveCount(1)
  await expect(page.locator('.saved-list li')).toContainText('1 de 6 membros')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.locator('.saved-list li a').click()
  await expect(page.getByRole('button',{name:'Editar Chikorita, posição 1'})).toBeVisible()
})

test('HOME-style collection: selected detail follows the selected candidate and search', async ({page})=>{
  await page.setViewportSize({width:1365,height:900})
  await page.goto('/soulsilver/pokedex')
  const collection=page.locator('.collection-grid')
  await expect(collection.getByRole('button',{name:'Vulpix'})).toHaveAttribute('aria-pressed','true')
  await collection.getByRole('button',{name:'Chikorita'}).click()
  await expect(page.getByRole('article',{name:'Chikorita'})).toContainText('Professor Elm')
  await expect(collection.getByRole('button',{name:'Chikorita'})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('searchbox',{name:'Buscar Pokémon no catálogo'}).fill('194')
  await expect(collection.getByRole('button',{name:'Wooper'})).toHaveAttribute('aria-pressed','true')
  await expect(page.getByRole('article',{name:'Wooper'})).toBeVisible()
  await page.getByRole('searchbox',{name:'Buscar Pokémon no catálogo'}).fill('???')
  await expect(page.getByText('Nenhum candidato encontrado.')).toBeVisible()
  await expect(page.locator('.collection-detail')).toHaveCount(0)
})
