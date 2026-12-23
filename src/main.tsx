import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import lightLogoUrl from '../assets/visuals/dexu-logo-cutout.png'
import darkLogoUrl from '../assets/visuals/dexu-logo-cutout-to-dark.png'
import iconUrl from '../assets/visuals/dexu-icon-cutout.png'
import { CampaignPokedexPage, SavedTeamsPage, SoulSilverArea, TeamBuilderPage } from './SoulSilver'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'

const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
if (favicon) favicon.href = iconUrl
document.title = window.location.pathname.startsWith('/soulsilver') ? 'SoulSilver | Dexu' : 'Jogos | Dexu'

const isBuilder = /^\/soulsilver\/times\/[a-f0-9-]+$/.test(window.location.pathname)
const isCatalog = window.location.pathname === '/soulsilver/pokedex'
const editorialShell = isBuilder || isCatalog
if (editorialShell) document.documentElement.classList.add('team-builder-page')
if (isCatalog) document.documentElement.classList.add('catalogue-page')

const upcomingGames = ['HeartGold', 'Emerald', 'Platinum'] as const

type Theme = 'light' | 'dark'

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const isDark = theme === 'dark'
  return <button className='theme-toggle' type='button' onClick={onToggle} aria-label={isDark?'Modo claro':'Modo escuro'} title={isDark?'Modo claro':'Modo escuro'}>{editorialShell?<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{isDark?<><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>:<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>}</svg>:isDark?'Modo claro':'Modo escuro'}</button>
}

function NavIcon({href}:{href:string}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{href==='/'?<><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M7 12h5m-2.5-2.5v5M16 11h.01M18 14h.01"/></>:href==='/soulsilver/pokedex'?<><rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/></>:href==='/soulsilver/times'?<><circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-6a5 5 0 0 1 5 5v1"/></>:<><circle cx="12" cy="12" r="8"/><path d="M4 12h5m6 0h5"/><circle cx="12" cy="12" r="3"/></>}</svg>
}

function SiteHeader({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const logoUrl = editorialShell || theme === 'dark' ? darkLogoUrl : lightLogoUrl
  const path = window.location.pathname
  const links = [{href:'/',text:'Jogos'},{href:'/soulsilver',text:'SoulSilver'},{href:'/soulsilver/times',text:'Meus times'},{href:'/soulsilver/pokedex',text:'Pokédex'}]
  const active = (href:string) => href === '/soulsilver/times' ? path.startsWith(href) : href === path
  return <header className="site-header">
    <a className="brand" href="/" aria-label="Dexu — Jogos"><img className="brand__logo" src={logoUrl} alt="Dexu. Monte, explore, conecte."/></a>
    <nav className="primary-nav" aria-label="Navegação principal">{links.map(link=><a href={link.href} key={link.href} aria-current={active(link.href)?'page':undefined}>{editorialShell && <NavIcon href={link.href}/>}<span>{link.text}</span></a>)}</nav>
    <div className="header-tools">{!editorialShell && <span className="header-context">Protótipo privado</span>}<ThemeToggle theme={theme} onToggle={onToggleTheme}/></div>
  </header>
}

function EntryPage({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  return <>
    <SiteHeader theme={theme} onToggleTheme={onToggleTheme}/>
    <main id="conteudo" className="page-shell home-page">
      <section className="entry-heading" aria-labelledby="entry-title"><span className="builder-context"><i aria-hidden="true"/> Monte · Explore · Conecte</span><h1 id="entry-title">Escolha seu jogo</h1><p>Planeje sua próxima jornada, com os Pokémon e golpes disponíveis na campanha.</p></section>
      <div className="game-feature">
        <div className="game-feature__copy"><div className="game-feature__meta"><span>01</span><span>Único jogo disponível</span></div><h2>Soul<span>Silver</span></h2><p>Johto e Kanto · Geração IV<br/>Até antes do primeiro confronto com Red.</p><a className="game-feature__cta" href="/soulsilver" aria-label="Entrar em SoulSilver">Entrar em SoulSilver <span aria-hidden="true">→</span></a></div>
        <div className="game-feature__art" aria-hidden="true"><img src={iconUrl} alt=""/><span>DEXU / 004</span></div>
      </div>
      <div className="home-shortcuts" aria-label="Acessos rápidos"><a href="/soulsilver/times"><strong>Meus times</strong><span>Retome onde parou</span><b aria-hidden="true">↗</b></a><a href="/soulsilver/pokedex"><strong>Pokédex</strong><span>Explore o catálogo</span><b aria-hidden="true">↗</b></a></div>
      <section className="other-games" aria-labelledby="other-games-title"><div className="section-heading"><h2 id="other-games-title">Outros jogos</h2><p>Próximos capítulos, sem previsão de suporte.</p></div><ul className="other-games__list">{upcomingGames.map((game,index)=><li key={game}><span className="game-index">0{index+2}</span><span className="other-games__name">{game}</span><span className="other-games__status">Em estudo, sem previsão</span></li>)}</ul></section>
    </main>
  </>
}

function SoulSilverPage({ path, theme, onToggleTheme }: { path: string; theme: Theme; onToggleTheme: () => void }) {
  const builderId = path.match(/^\/soulsilver\/times\/([a-f0-9-]+)$/)?.[1]
  return (
    <>
      <SiteHeader theme={theme} onToggleTheme={onToggleTheme} />
      <main id="conteudo" className="page-shell page-shell--game">
        <nav className='breadcrumbs' aria-label='Navegação contextual'><a className='back-link' aria-label={builderId?'Voltar aos times':path === '/soulsilver' ? 'Voltar aos jogos' : 'Voltar a SoulSilver'} href={builderId?'/soulsilver/times':path === '/soulsilver' ? '/' : '/soulsilver'}><span aria-hidden='true'>←</span><span>{builderId?'Voltar aos times':path === '/soulsilver' ? 'Jogos' : 'SoulSilver'}</span></a>{builderId&&<span className="builder-game-crumb">SoulSilver</span>}</nav>
        {path === '/soulsilver' ? <SoulSilverArea /> : path === '/soulsilver/pokedex' ? <CampaignPokedexPage /> : path === '/soulsilver/times' ? <SavedTeamsPage /> : builderId ? <TeamBuilderPage id={builderId} /> : <p>Área não encontrada.</p>}
      </main>
    </>
  )
}

function App() {
  const [theme, setTheme] = useState<Theme>(() => (window.localStorage.getItem('dexu-theme') === 'dark' ? 'dark' : 'light'))

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('dexu-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))

  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      {window.location.pathname.startsWith('/soulsilver') ? <SoulSilverPage path={window.location.pathname} theme={theme} onToggleTheme={toggleTheme} /> : <EntryPage theme={theme} onToggleTheme={toggleTheme} />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
