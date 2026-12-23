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

const upcomingGames = ['HeartGold', 'Emerald', 'Platinum'] as const

type Theme = 'light' | 'dark'

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const isDark = theme === 'dark'
  return <button className='theme-toggle' type='button' onClick={onToggle}>{isDark ? 'Modo claro' : 'Modo escuro'}</button>
}

function SiteHeader({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const logoUrl = theme === 'dark' ? darkLogoUrl : lightLogoUrl
  const path = window.location.pathname
  const links = [{href:'/',text:'Jogos'},{href:'/soulsilver',text:'SoulSilver'},{href:'/soulsilver/times',text:'Meus times'},{href:'/soulsilver/pokedex',text:'Pokédex'}]
  const active = (href:string) => href === '/soulsilver/times' ? path.startsWith(href) : href === path
  return <header className="site-header">
    <a className="brand" href="/" aria-label="Dexu — Jogos"><img className="brand__logo" src={logoUrl} alt="Dexu. Monte, explore, conecte."/></a>
    <nav className="primary-nav" aria-label="Navegação principal">{links.map(link=><a href={link.href} key={link.href} aria-current={active(link.href)?'page':undefined}>{link.text}</a>)}</nav>
    <div className="header-tools"><span className="header-context">Protótipo privado</span><ThemeToggle theme={theme} onToggle={onToggleTheme}/></div>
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
      <div className="home-shortcuts" aria-label="Acessos rápidos"><a href="/soulsilver/times"><strong>Meus times</strong><span>Retome onde parou</span><b aria-hidden="true">↗</b></a><a href="/soulsilver/pokedex"><strong>Pokédex</strong><span>Explore a amostra</span><b aria-hidden="true">↗</b></a></div>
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
        <nav className='breadcrumbs' aria-label='Navegação contextual'><a className='back-link' aria-label={path === '/soulsilver' ? 'Voltar aos jogos' : 'Voltar a SoulSilver'} href={path === '/soulsilver' ? '/' : '/soulsilver'}><span aria-hidden='true'>←</span><span>{path === '/soulsilver' ? 'Jogos' : 'SoulSilver'}</span></a></nav>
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
