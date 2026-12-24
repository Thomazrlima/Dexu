import {expect,test} from '@playwright/test'

test('mini Pokédex centraliza o sprite no disco em desktop e celular',async({page})=>{
 // A local, real sprite fixture keeps the geometry test independent of external networking.
 await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',route=>route.fulfill({path:'public/sprites/versions/soulsilver.png',headers:{'access-control-allow-origin':'*'}}))
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const width of [390,1365]){
  await page.setViewportSize({width,height:844});await page.goto('/soulsilver')
  await page.getByRole('button',{name:'Criar time'}).click()
  await page.getByRole('button',{name:'Selecionar slot vazio 1'}).click()
  const dialog=page.getByRole('dialog',{name:'Escolha um Pokémon'})
  await dialog.getByRole('searchbox').fill('Pikachu')
  const img=dialog.locator('.sprite-frame img');await expect.poll(()=>img.evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const geometry=await img.evaluate(e=>{
   const frame=e.parentElement!.parentElement!,style=getComputedStyle(e),disc=getComputedStyle(frame,'::before')
   return {imgWidth:parseFloat(style.width),imgHeight:parseFloat(style.height),discWidth:parseFloat(disc.width),discHeight:parseFloat(disc.height),left:parseFloat(style.left),top:parseFloat(style.top),frameWidth:frame.clientWidth,frameHeight:frame.clientHeight}
  })
  expect(geometry.imgWidth).toBe(geometry.discWidth);expect(geometry.imgHeight).toBe(geometry.discHeight)
  expect(geometry.left).toBeCloseTo(geometry.frameWidth/2,0);expect(geometry.top).toBeCloseTo(geometry.frameHeight/2,0)
  await dialog.getByRole('button',{name:'Escolher #025 Pikachu'}).click()
  const portrait=page.locator('.member-portrait__stage .sprite-frame')
  await expect(portrait).toBeVisible()
  expect(await portrait.evaluate(el=>[getComputedStyle(el,'::before').zIndex,getComputedStyle(el,'::after').zIndex,getComputedStyle(el.querySelector('picture')!).zIndex])).toEqual(['3','2','1'])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
})
