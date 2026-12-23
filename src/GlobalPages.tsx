import {PokemonDescription} from './PokemonDescription'
import {FilterMenu,SearchIcon,GenerationTabs} from './Filters'
import {isGameId,typesForGame} from './domain/games'
import {useEffect,useState} from 'react'
import { uiGames, spriteUrl, hasAnimatedSprite, fallbackSprite, type UiGame } from './ui-games'
import { type Team } from './domain/team'
import { listAllTeams } from './storage/teams'
import { auditDataset, type PokemonType } from './domain/dataset'
import { variantOptions } from './domain/team'

type Species = [number,string,number,PokemonType[]]
const typeNames:Record<PokemonType,string> = {normal:'Normal',fighting:'Lutador',flying:'Voador',poison:'Venenoso',ground:'Terrestre',rock:'Pedra',bug:'Inseto',ghost:'Fantasma',steel:'Aço',fire:'Fogo',water:'Água',grass:'Planta',electric:'Elétrico',psychic:'Psíquico',ice:'Gelo',dragon:'Dragão',dark:'Sombrio'}
const byId=(id:string)=>uiGames.find(g=>g.id===id)!
const defaultGame=(gen:number)=>byId((['','red','crystal','emerald','platinum'])[gen])
function GameSelect({ids,value,onChange,label='Jogo'}:{ids:readonly string[];value:string;onChange:(id:string)=>void;label?:string}){
 return <FilterMenu label={label} value={value} onChange={onChange} options={[{value:'',label:'Todos os jogos'},...uiGames.filter(game=>ids.includes(game.id)).map(game=>({value:game.id,label:game.name,detail:'Geração '+game.generation,icon:<i className="filter-dot" style={{background:game.accent}}/>}))]}/>
}
function GameImage({game,id,name,animate=false}:{game:UiGame;id:number;name:string;animate?:boolean}){
 return <span className="global-sprite" data-game={game.id}><picture key={game.id+':'+id+':'+animate}>{animate&&hasAnimatedSprite(game)&&<source media="(prefers-reduced-motion: no-preference)" srcSet={spriteUrl(game,id,true)}/>}<img src={spriteUrl(game,id)} alt={name} loading={animate?'eager':'lazy'} onError={event=>{fallbackSprite(event.currentTarget)}}/></picture></span>
}
export function GlobalTeams({available}:{available:readonly string[]}){
 const [teams,setTeams]=useState<Team[]|null>(null)
 const [error,setError]=useState('')
 const [game,setGame]=useState('')
 const [create,setCreate]=useState(false)
 useEffect(()=>{let active=true;listAllTeams().then(values=>{if(active)setTeams(values.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)))}).catch(()=>{if(active)setError('Não foi possível consultar os times locais.')});return()=>{active=false}},[])
 const visible=teams?.filter(team=>!game||team.gameVersion===game)
 return <section className="global-workspace"><header className="global-heading"><div><h1>Meus times</h1><p>Todos os seus times, de qualquer jogo.</p></div><button type="button" className="game-feature__cta" onClick={()=>setCreate(!create)} aria-expanded={create}>+ Novo time</button></header>
 {create&&<section className="global-create"><h2>Escolha o jogo</h2><div className="global-game-links">{uiGames.filter(item=>available.includes(item.id)).map(item=><a key={item.id} href={'/'+item.id} style={{background:item.background}}><GameImage game={item} id={item.spriteId} name=""/>{item.name}</a>)}</div></section>}
 <div className="global-toolbar"><span>{visible?.length??'—'} times</span><GameSelect ids={available} value={game} onChange={setGame}/></div>
 {error?<p role="alert">{error}</p>:!teams?<p role="status">Carregando times…</p>:visible?.length===0?<div className="saved-empty"><h2>Nenhum time salvo</h2><p>Crie um time para começar sua jornada.</p></div>:<ul className="global-team-list">{visible?.map(team=>{const version=byId(team.gameVersion);return <li key={team.gameVersion+team.id}><a href={'/'+team.gameVersion+'/times/'+team.id}><GameImage game={version} id={version.spriteId} name=""/><div><strong>{team.name}</strong><small>{version.name} · {team.members.length} de 6 membros · {new Date(team.updatedAt).toLocaleDateString('pt-BR')}</small></div><b aria-hidden="true">→</b></a></li>})}</ul>}
 </section>
}
export function GlobalPokedex({available}:{available:readonly string[]}){
 const [species,setSpecies]=useState<Species[]|null>(null)
 const [historical,setHistorical]=useState<Record<string,Record<string,PokemonType[]>>|null>(null)
 const [campaignOnly,setCampaignOnly]=useState(false)
 const [error,setError]=useState('')
 const [query,setQuery]=useState('')
 const [generation,setGeneration]=useState('')
 const [game,setGame]=useState('')
 const [type,setType]=useState('')
 const [eligible,setEligible]=useState<Map<number,PokemonType[]>|null>(null)
 const [filterError,setFilterError]=useState('')
 const [selectedId,setSelectedId]=useState(0)
 useEffect(()=>{let active=true;const controller=new AbortController();Promise.all([fetch('/datasets/national-dex.json',{signal:controller.signal}),fetch('/datasets/national-types-historical.json',{signal:controller.signal})]).then(async responses=>{if(responses.some(res=>!res.ok))throw Error('Índices indisponíveis');const [value,history]=await Promise.all(responses.map(res=>res.json()));const rows=Array.isArray(value)?value:value.entries;if(!Array.isArray(rows)||rows.length!==493||rows.some((row:Species,i:number)=>!Array.isArray(row)||row.length!==4||row[0]!==i+1||typeof row[1]!=='string'||!row[1]||![1,2,3,4].includes(row[2])||!Array.isArray(row[3])||row[3].some(t=>!Object.hasOwn(typeNames,t)))||history.sourceRevision!==value.source||![1,2,3,4].every(gen=>history.byGeneration&&typeof history.byGeneration[String(gen)]==='object'))throw Error('Índice incompleto');return {rows:rows as Species[],history:history.byGeneration as Record<string,Record<string,PokemonType[]>>}}).then(({rows,history})=>{if(active){setSpecies(rows);setHistorical(history)}}).catch(()=>{if(active)setError('Pokédex geral indisponível. Tente novamente mais tarde.')});return()=>{active=false;controller.abort()}},[])
 useEffect(()=>{let active=true;const controller=new AbortController();setEligible(null);setFilterError('');if(game&&campaignOnly){fetch('/datasets/'+game+'-sample.json',{signal:controller.signal}).then(async res=>{if(!res.ok)throw Error('HTTP '+res.status);const raw=await res.json();if(controller.signal.aborted)throw new DOMException('Carga cancelada','AbortError');return auditDataset(raw,isGameId(game)?game:undefined)}).then(data=>{if(active){const types=new Map<number,PokemonType[]>();for(const {variant} of variantOptions(data)){types.set(variant.speciesId,Array.from(new Set([...(types.get(variant.speciesId)??[]),...variant.types])))}setEligible(types)}}).catch(()=>{if(active)setFilterError('Não foi possível verificar os candidatos desta versão.')})}return()=>{active=false;controller.abort()}},[game,campaignOnly])
 const releaseGen=game?['I','II','III','IV'].indexOf(byId(game).generation)+1:4
 const speciesTypes=(row:Species)=>game&&campaignOnly?eligible?.get(row[0])??row[3]:game?historical?.[String(releaseGen)]?.[String(row[0])]??row[3]:row[3]
 const filtered=(species??[]).filter(row=>(!game||row[2]<=releaseGen)&&(!game||!campaignOnly||eligible?.has(row[0]))&&(!generation||Number(generation)===row[2])&&(!type||speciesTypes(row).includes(type as PokemonType))&&(!query||row[1].toLowerCase().includes(query.toLowerCase().trim())||String(row[0]).padStart(3,'0').includes(query.trim().replace('#',''))))
 const selected=filtered.find(row=>row[0]===selectedId)??filtered[0]
 return <section className="global-workspace"><header className="global-heading"><div><h1>Pokédex</h1><p>Pokémon das quatro primeiras gerações.</p></div><span className="catalog-count">{filtered.length} Pokémon</span></header>
 <div className="dex-filter-bar"><label className="dex-search"><SearchIcon/><input type="search" aria-label="Buscar Pokémon" placeholder="Nome ou número" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Limpar busca" onClick={()=>setQuery('')}>×</button>}</label><div className="dex-filter-controls"><GenerationTabs value={generation} onChange={setGeneration}/><div className="dex-filter-menus"><GameSelect ids={available} value={game} onChange={id=>{setGame(id);if(!id)setCampaignOnly(false);if(isGameId(id)&&type&&!typesForGame(id).includes(type as PokemonType))setType('')}}/><FilterMenu label="Tipo" value={type} onChange={setType} options={[{value:'',label:'Todos os tipos'},...Object.entries(typeNames).filter(([id])=>!isGameId(game)||typesForGame(game).includes(id as PokemonType)).map(([id,label])=>({value:id,label,icon:<i className={'filter-dot type-badge--'+id}/> }))]}/>{(game||type||generation)&&<button type="button" className="clear-filters" onClick={()=>{setGame('');setCampaignOnly(false);setType('');setGeneration('')}}>Limpar</button>}</div></div></div>
 {game&&<div className="dex-edition-scope"><label><input type="checkbox" checked={campaignOnly} onChange={e=>setCampaignOnly(e.target.checked)}/> Só obtíveis na campanha</label><p className="scope-note">{campaignOnly?<>Mostrando candidatos verificados para {byId(game).name}.</>:<>Pokédex Nacional de {byId(game).name}, incluindo espécies não obtíveis durante a campanha.</>} <a href={'/'+game+'/pokedex'}>Ver campanha →</a></p></div>}
 {error||filterError?<p role="alert">{error||filterError}</p>:!species||!historical||(game&&campaignOnly&&!eligible)?<p role="status">Carregando catálogo…</p>:filtered.length===0?<p>Nenhum Pokémon encontrado.</p>:<div className="collection-workspace"><div className="collection-box" id="global-collection"><div className="collection-grid" role="region" aria-label="Pokédex Nacional">{filtered.map(row=><button type="button" key={row[0]} aria-pressed={selected?.[0]===row[0]} onClick={()=>{setSelectedId(row[0]);if(window.matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>document.getElementById('global-detail')?.scrollIntoView({block:'start'}))}} aria-label={row[1]}><span className="dex-number">#{String(row[0]).padStart(3,'0')}</span><GameImage game={game?byId(game):defaultGame(row[2])} id={row[0]} name=""/><strong>{row[1]}</strong></button>)}</div></div>{selected&&<article className="collection-detail" id="global-detail" aria-label={selected[1]}><div className="collection-detail__hero"><a className="collection-back" href="#global-collection">← Voltar à coleção</a><small>#{String(selected[0]).padStart(3,'0')}</small><div className="catalog-portrait"><GameImage game={game?byId(game):defaultGame(selected[2])} id={selected[0]} name="" animate/></div><h2>{selected[1]}</h2><div className="type-tags">{speciesTypes(selected).map(t=><span key={t} className={'type-badge type-badge--'+t}>{typeNames[t]}</span>)}</div></div><div className="collection-detail__content"><PokemonDescription id={selected[0]} game={game?byId(game):defaultGame(selected[2])}/><div className="dex-detail-facts"><span>Geração de estreia</span><b>{selected[2]}</b></div><p>{game?(campaignOnly?'Tipos das variantes elegíveis na versão selecionada.':'Tipos históricos da versão selecionada.'):'Tipos conforme a Geração IV. A disponibilidade na campanha depende da versão.'}</p>{game&&<a href={'/'+game+'/pokedex'}>Detalhes em {byId(game).name} →</a>}</div></article>}</div>}
 </section>
}
