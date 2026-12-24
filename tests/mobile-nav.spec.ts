import {expect,test} from '@playwright/test'
test('navegação do celular permanece acessível com três áreas amplas',async({page})=>{
 for(const width of [320,390,540,768]){
 await page.setViewportSize({width,height:844});await page.goto('/')
 const nav=page.getByRole('navigation',{name:'Navegação principal'})
 await expect(nav.getByRole('link')).toHaveCount(3)
 const geometry=await nav.evaluate(e=>({box:e.getBoundingClientRect().toJSON(),height:innerHeight,links:[...e.querySelectorAll('a')].map(a=>({w:a.clientWidth,h:a.clientHeight}))}))
 expect(geometry.box.bottom).toBeCloseTo(geometry.height,0)
 expect(geometry.links.every(a=>a.w>=44&&a.h>=44)).toBeTruthy()
 await page.getByRole('button',{name:'Todas as gerações',exact:true}).click()
 await page.locator('.generation-group').last().scrollIntoViewIfNeeded()
 await expect(nav).toBeVisible()
 await nav.getByRole('link',{name:'Meus times',exact:true}).click()
 await expect(page).toHaveURL(/\/times$/)
 await nav.getByRole('link',{name:'Pokédex',exact:true}).click()
 await expect(page).toHaveURL(/\/pokedex$/)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
 await page.setViewportSize({width:1365,height:900});await page.goto('/'); const desktop=page.getByRole('navigation',{name:'Navegação principal'});expect(await desktop.evaluate(e=>getComputedStyle(e).position)).not.toBe('fixed')
})
