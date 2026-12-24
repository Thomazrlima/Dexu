import { Boxes } from './Boxes'
import { BreedingPage } from './BreedingPage'
import { PokedexToolsNav } from './PokedexToolsNav'
import {isGameId} from './domain/games'
import { GenerationTabs, GameEmblem, SearchIcon } from './Filters'
import { GlobalTeams, GlobalPokedex } from './GlobalPages'
import { uiGames, routeGame, activeGame, gamePath, spriteUrl, hasAnimatedSprite, fallbackSprite, markSpriteLoaded, generationNumber, orderedGenerations, teamRoutePattern, pokedexRoutePattern, type UiGame } from './ui-games'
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
const selectedGame = routeGame()
const originalPath=window.location.pathname
const normalized=originalPath.replace(/\/+$/,'')||'/'
const validNormalized=normalized==='/'||normalized==='/times'||normalized==='/pokedex'||normalized==='/boxes'||normalized==='/breeding'||(selectedGame&&[gamePath(),gamePath('/times'),gamePath('/pokedex')].includes(normalized))||(selectedGame&&teamRoutePattern.test(normalized))
const page=validNormalized?normalized:originalPath
if(page!==originalPath)history.replaceState(history.state,'',page+location.search+location.hash)
let availableGameIds:readonly string[] = ['soulsilver']
document.title = selectedGame ? selectedGame.name + ' | Dexu' : ({'/pokedex':'Pokédex','/times':'Meus times','/boxes':'Boxes','/breeding':'Breeding'}[page]??'Jogos')+' | Dexu'
const isCatalog = page==='/pokedex'||pokedexRoutePattern.test(page)
const editorialShell = true
document.documentElement.classList.add('team-builder-page')
if (isCatalog) document.documentElement.classList.add('catalogue-page')
if (!selectedGame) document.documentElement.classList.add('new-home-page')
type Theme = 'light' | 'dark'

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const isDark = theme === 'dark'
  return <button className='theme-toggle' type='button' onClick={onToggle} aria-label={isDark?'Modo claro':'Modo escuro'} title={isDark?'Modo claro':'Modo escuro'}>{editorialShell?<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">{isDark?<><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>:<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>}</svg>:isDark?'Modo claro':'Modo escuro'}</button>
}

function NavIcon({href}:{href:string}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{href==='/'?<><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M7 12h5m-2.5-2.5v5M16 11h.01M18 14h.01"/></>:href.endsWith('/pokedex')?<><rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/></>:href.endsWith('/times')?<><circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-6a5 5 0 0 1 5 5v1"/></>:<><circle cx="12" cy="12" r="8"/><path d="M4 12h5m6 0h5"/><circle cx="12" cy="12" r="3"/></>}</svg>
}

function SiteHeader({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const logoUrl = editorialShell || theme === 'dark' ? darkLogoUrl : lightLogoUrl
  const path = window.location.pathname
  const links = [{href:'/',text:'Jogos'},{href:'/times',text:'Meus times'},{href:'/pokedex',text:'Pokédex'}]
  const active = (href:string) => href==='/times' ? /(?:^|\/)times(?:\/|$)/.test(path) : href==='/pokedex' ? (path.endsWith('/pokedex')||path==='/boxes'||path==='/breeding') : (href===path||(href==='/'&&Boolean(selectedGame)&&!path.includes('/times')&&!path.endsWith('/pokedex')))
  return <header className="site-header">
    <a className="brand" href="/" aria-label="Dexu — Jogos"><img className="brand__logo" src={logoUrl} alt="Dexu. Monte, explore, conecte."/></a>
    <nav className="primary-nav" aria-label="Navegação principal">{links.map(link=><a href={link.href} key={link.href} aria-current={active(link.href)?'page':undefined}>{editorialShell && <NavIcon href={link.href}/>}<span>{link.text}</span></a>)}</nav>
    <div className="header-tools">{!editorialShell && <span className="header-context">Protótipo privado</span>}<ThemeToggle theme={theme} onToggle={onToggleTheme}/></div>
  </header>
}

function GameArt({game,hero=false,animate=true}:{game:UiGame;hero?:boolean;animate?:boolean}) {
  const modern=generationNumber(game.generation)>=7
  const src=modern?'/sprites/versions/'+game.id+'.card.png':spriteUrl(game,game.spriteId)
  return <div className={hero?'hero-lugia':'game-art'} aria-hidden="true" data-art-source={game.id==='sun'||game.id==='moon'?'home-reference':'edition'} style={hero?{'--hero-bg':game.background,'--hero-accent':game.accent} as React.CSSProperties:undefined}>{hero?<><span className="disc"/><span className="hero-emblem" aria-hidden="true"><GameEmblem game={game}/></span></>:null}<picture>{animate&&hasAnimatedSprite(game,game.spriteId)&&<source media="(prefers-reduced-motion: no-preference)" srcSet={spriteUrl(game,game.spriteId,true)}/>}<img src={src} alt="" loading={hero?'eager':'lazy'} decoding="async" onLoad={e=>markSpriteLoaded(e.currentTarget)} onError={event=>fallbackSprite(event.currentTarget)}/></picture></div>
}
function PlatformLogos({game}:{game:UiGame}){
 const ids=game.id==='legends-za'?['switch','switch2']:[game.platform.toLowerCase()]
 const labels:Record<string,string>={gb:'Game Boy',gbc:'Game Boy Color',gba:'Game Boy Advance',ds:'Nintendo DS','3ds':'Nintendo 3DS',switch:'Nintendo Switch',switch2:'Nintendo Switch 2'}
 return <span className={'platform-logos'+(ids.length>1?' platform-logos--dual':'')} title={ids.map(id=>labels[id]).join(' / ')}>{ids.map(id=><img key={id} className={'platform-logo platform-logo--'+id} src={'/platforms/'+id+'.svg'} alt={labels[id]??id} loading='lazy'/>)}</span>
}
function GameTile({game,section=''}:{game:UiGame;section?:string}) {
  const available=availableGameIds.includes(game.id)
  const [intent,setIntent]=useState(false)
  const heavy=generationNumber(game.generation)>=7
  const content=<><span className="game-bg" aria-hidden="true"><span className="game-watermark"><GameEmblem game={game}/></span></span><GameArt game={game} animate={!heavy||intent}/><div><strong>{game.name}</strong><small>{available?'Disponível':'Em preparação'}</small></div><PlatformLogos game={game}/></>
  const props={className:'upcoming-game game-'+game.id,style:{'--game-bg':game.background,'--game-accent':game.accent} as React.CSSProperties}
  return available ? <a {...props} onPointerEnter={e=>{if(e.pointerType==='mouse')setIntent(true)}} onPointerLeave={()=>setIntent(false)} onFocus={()=>setIntent(true)} onBlur={()=>setIntent(false)} onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){try{sessionStorage.setItem('dexu-last-game',game.id)}catch{/* unavailable */}}}} href={'/'+game.id+section} aria-label={(section==='/times'?'Times de ':section==='/pokedex'?'Pokédex de ':'Entrar em ')+game.name}>{content}</a> : <div {...props} aria-label={game.name+' · Em preparação'}>{content}</div>
}
function EntryPage({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const readLastGame=()=>{try{return sessionStorage.getItem('dexu-last-game')}catch{return null}}
  const [lastGame,setLastGame]=useState(readLastGame)
  useEffect(()=>{const refresh=()=>setLastGame(readLastGame());window.addEventListener('pageshow',refresh);return()=>window.removeEventListener('pageshow',refresh)},[])
  const feature=uiGames.find(game=>game.id===lastGame&&availableGameIds.includes(game.id))??uiGames.find(game=>game.id==='soulsilver')!
  const initial=new URLSearchParams(location.search)
  const [generation,setGeneration]=useState(()=>{let prior=initial.get('geracao');if(prior===null){try{prior=sessionStorage.getItem('dexu-game-generation')}catch{/* session storage unavailable */}}return prior!==null&&['','1','2','3','4','5','6','7','8','9'].includes(prior)?prior:'4'})
  const [query,setQuery]=useState(initial.get('jogo')??'')
  const norm=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').toLowerCase().trim()
  const filtered=uiGames.filter(game=>game.id!==feature.id&&(!generation||generationNumber(game.generation)===Number(generation))&&(!query.trim()||norm(game.name+' '+game.region+' '+game.platform).includes(norm(query))))
  useEffect(()=>{const url=new URL(location.href);if(generation==='4')url.searchParams.delete('geracao');else url.searchParams.set('geracao',generation);if(query.trim())url.searchParams.set('jogo',query);else url.searchParams.delete('jogo');history.replaceState(history.state,'',url);try{if(!query.trim())sessionStorage.setItem('dexu-game-generation',generation)}catch{/* session storage unavailable */}},[generation,query])
  return <><SiteHeader theme={theme} onToggleTheme={onToggleTheme}/>
    <main id="conteudo" className="page-shell home-page home-new">
      <h1 className="home-title">Escolha seu jogo</h1>
      <section className={"home-feature feature-game-"+feature.id}><div className="feature-text"><div className="availability"><i/>{lastGame?'Último jogo':'Em destaque'} · {feature.platform}</div><h2>Pokémon<span>{feature.name}</span></h2><p>{feature.region}</p><a className="game-feature__cta" href={'/'+feature.id} aria-label={"Entrar em "+feature.name}>Entrar em {feature.name} <span aria-hidden="true">→</span></a><div className="quick-links"><a href={'/'+feature.id+'/times'}><NavIcon href="/times"/> Meus times</a><a href={'/'+feature.id+'/pokedex'}><NavIcon href="/pokedex"/> Pokédex</a></div></div><GameArt game={feature} hero/><div className="feature-note"><span>Campanha</span><b>{feature.id==='soulsilver'?'Até Red':feature.cutoff}</b><hr/><span>Catálogo</span><b>{feature.id==='soulsilver'?'388 opções':'Auditado'}</b></div></section>
      <section className="home-versions" aria-labelledby="other-games-title"><div className="upcoming-title"><h2 id="other-games-title">Outros jogos</h2><span aria-live="polite">{filtered.length} de {uiGames.length-1} outras · 1 destaque</span></div>
       <div className="game-library-controls"><label className="dex-search"><SearchIcon/><input type="search" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Buscar jogo" placeholder="Nome, região ou console" value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value.trim())setGeneration('')}}/>{query&&<button type="button" aria-label="Limpar busca de jogos" onClick={()=>setQuery('')}>×</button>}</label><GenerationTabs value={generation} onChange={setGeneration} generations={[1,2,3,4,5,6,7,8,9]}/></div>
       {filtered.length===0?<p className="game-library-empty">Nenhum jogo corresponde à busca. <button type="button" onClick={()=>{setQuery('');setGeneration('')}}>Limpar filtros</button></p>:orderedGenerations(filtered).reverse().map(gen=><div className="generation-group" key={gen}><h3>Geração {gen}</h3><div className="upcoming">{filtered.filter(game=>game.generation===gen).map(game=><GameTile key={game.id} game={game}/>)}</div></div>)}</section>
    </main></>
}
function VersionPortal({section,theme,onToggleTheme}:{section:'/times'|'/pokedex'|'/boxes'|'/breeding';theme:Theme;onToggleTheme:()=>void}) {
  return <><SiteHeader theme={theme} onToggleTheme={onToggleTheme}/><main id="conteudo" className="page-shell home-page home-new">{section==='/times'?<GlobalTeams available={availableGameIds}/>:section==='/boxes'?<Boxes available={availableGameIds}/>:section==='/breeding'?<><PokedexToolsNav active='breeding' boxes breeding/><BreedingPage available={availableGameIds}/></>:<GlobalPokedex available={availableGameIds}/>}</main></>
}
function SoulSilverPage({ path, theme, onToggleTheme }: { path: string; theme: Theme; onToggleTheme: () => void }) {
  const builderId = path.match(teamRoutePattern)?.[1]
  const available = availableGameIds.includes(activeGame.id)
  return <><SiteHeader theme={theme} onToggleTheme={onToggleTheme}/><main id="conteudo" className="page-shell page-shell--game"><nav className="breadcrumbs" aria-label="Navegação contextual"><a className="back-link" aria-label={builderId?'Voltar aos times':path===gamePath()?'Voltar aos jogos':'Voltar a '+activeGame.name} href={builderId?gamePath('/times'):path===gamePath()?'/':gamePath()}><span aria-hidden="true">←</span><span>{builderId?'Voltar aos times':path===gamePath()?'Jogos':activeGame.name}</span></a>{builderId&&<span className="builder-game-crumb">{activeGame.name}</span>}</nav>
  {!available ? <section className="game-not-ready"><h1>{activeGame.name}</h1><p>Catálogo em preparação. Este jogo ainda não está disponível.</p><GameArt game={activeGame}/><a href="/">Voltar aos jogos</a></section>:path===gamePath()?<SoulSilverArea/>:path===gamePath('/pokedex')?<CampaignPokedexPage/>:path===gamePath('/times')?<SavedTeamsPage/>:builderId?<TeamBuilderPage id={builderId}/>:<p>Área não encontrada.</p>}</main></>
}
function App() {
  useEffect(()=>{
    const viewport=window.visualViewport
    const root=document.documentElement
    let baseline=window.innerHeight
    let timer=0
    const sync=()=>{
      const h=viewport?.height??window.innerHeight
      const offset=viewport?.offsetTop??0
      const active=document.activeElement
      const typing=active instanceof HTMLInputElement&&['text','search','number','email','tel','url','password'].includes(active.type)||active instanceof HTMLTextAreaElement
      if(!typing)baseline=window.innerHeight
      const keyboard=Boolean(typing&&Math.max(baseline,window.innerHeight)-h>80)
      root.style.setProperty('--dexu-viewport-height',h+'px')
      root.style.setProperty('--dexu-viewport-top',offset+'px')
      root.toggleAttribute('data-keyboard-open',keyboard)
      if(keyboard&&active instanceof HTMLElement){const rect=active.getBoundingClientRect();if(rect.bottom>offset+h-12||rect.top<offset)active.scrollIntoView({block:'nearest',behavior:'instant'})}
    }
    const schedule=()=>{window.clearTimeout(timer);timer=window.setTimeout(sync,60)}
    viewport?.addEventListener('resize',schedule);viewport?.addEventListener('scroll',schedule);window.addEventListener('resize',schedule);document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);sync()
    return()=>{window.clearTimeout(timer);viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);document.removeEventListener('focusin',schedule);document.removeEventListener('focusout',schedule)}
  },[])

  const [availabilityReady,setAvailabilityReady]=useState(false)
  useEffect(()=>{let active=true;fetch('/datasets/available-games.json').then(async response=>{if(!response.ok)throw Error('manifesto indisponível');const ids=await response.json();if(!Array.isArray(ids)||ids.some(id=>!isGameId(id)))throw Error('manifesto inválido');if(active){availableGameIds=ids;if(selectedGame&&ids.includes(selectedGame.id)){try{sessionStorage.setItem('dexu-last-game',selectedGame.id)}catch{/* unavailable */}}setAvailabilityReady(true)}}).catch(()=>{if(active)setAvailabilityReady(true)});return()=>{active=false}},[])
  const [theme, setTheme] = useState<Theme>(() => {try{return window.localStorage.getItem('dexu-theme')==='dark'?'dark':'light'}catch{return 'light'}})

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {window.localStorage.setItem('dexu-theme', theme)}catch{/* Local storage unavailable: keep theme for this session. */}
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))

  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      {!availabilityReady?<main id='conteudo' className='page-shell'><p role='status'>Verificando o catálogo…</p></main>:selectedGame ? <SoulSilverPage path={window.location.pathname} theme={theme} onToggleTheme={toggleTheme} /> : page==='/times'||page==='/pokedex'||page==='/boxes'||page==='/breeding'?<VersionPortal section={page} theme={theme} onToggleTheme={toggleTheme}/>:page==='/' ? <EntryPage theme={theme} onToggleTheme={toggleTheme}/> : <><SiteHeader theme={theme} onToggleTheme={toggleTheme}/><main id='conteudo' className='page-shell'><h1>Área não encontrada</h1><a href='/'>Voltar aos jogos</a></main></>}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
