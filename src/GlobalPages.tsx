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
function GameSelect({ids,value,onChange,label='Filtrar por jogo'}:{ids:readonly string[];value:string;onChange:(id:string)=>void;label?:string}){
 return <label className="global-filter"><span>Jogo</span><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}><option value="">Todos</option>{uiGames.filter(game=>ids.includes(game.id)).map(game=><option key={game.id} value={game.id}>{game.name}</option>)}</select></label>
}
function GameImage({game,id,name,animate=false}:{game:UiGame;id:number;name:string;animate?:boolean}){
 return <span className="global-sprite"><picture>{animate&&hasAnimatedSprite(game)&&<source media="(prefers-reduced-motion: no-preference)" srcSet={spriteUrl(game,id,true)}/>}<img src={spriteUrl(game,id)} alt={name} loading={animate?'eager':'lazy'} onError={event=>{fallbackSprite(event.currentTarget)}}/></picture></span>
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
 const [error,setError]=useState('')
 const [query,setQuery]=useState('')
 const [generation,setGeneration]=useState('')
 const [game,setGame]=useState('')
 const [type,setType]=useState('')
 const [eligible,setEligible]=useState<Map<number,PokemonType[]>|null>(null)
 const [filterError,setFilterError]=useState('')
 const [selectedId,setSelectedId]=useState(0)
 useEffect(()=>{let active=true;fetch('/datasets/national-dex.json').then(async res=>{if(!res.ok)throw Error('HTTP '+res.status);const value=await res.json();const rows=Array.isArray(value)?value:value.entries;if(!Array.isArray(rows)||rows.length!==493||rows.some((row:Species,i:number)=>!Array.isArray(row)||row.length!==4||row[0]!==i+1||typeof row[1]!=='string'||!row[1]||![1,2,3,4].includes(row[2])||!Array.isArray(row[3])||row[3].some(t=>!Object.hasOwn(typeNames,t))))throw Error('Índice incompleto');return rows as Species[]}).then(rows=>{if(active)setSpecies(rows)}).catch(()=>{if(active)setError('Pokédex geral indisponível. Tente novamente mais tarde.')});return()=>{active=false}},[])
 useEffect(()=>{let active=true;const controller=new AbortController();setEligible(null);setFilterError('');if(game){fetch('/datasets/'+game+'-sample.json',{signal:controller.signal}).then(async res=>{if(!res.ok)throw Error('HTTP '+res.status);const raw=await res.json();if(controller.signal.aborted)throw new DOMException('Carga cancelada','AbortError');return auditDataset(raw,isGameId(game)?game:undefined)}).then(data=>{if(active){const types=new Map<number,PokemonType[]>();for(const {variant} of variantOptions(data)){types.set(variant.speciesId,Array.from(new Set([...(types.get(variant.speciesId)??[]),...variant.types])))}setEligible(types)}}).catch(()=>{if(active)setFilterError('Não foi possível verificar os candidatos desta versão.')})}return()=>{active=false;controller.abort()}},[game])
 const filtered=(species??[]).filter(row=>(!game||eligible?.has(row[0]))&&(!generation||Number(generation)===row[2])&&(!type||(game?eligible?.get(row[0]):row[3])?.includes(type as PokemonType))&&(!query||row[1].toLowerCase().includes(query.toLowerCase().trim())||String(row[0]).padStart(3,'0').includes(query.trim().replace('#',''))))
 const selected=filtered.find(row=>row[0]===selectedId)??filtered[0]
 return <section className="global-workspace"><header className="global-heading"><div><h1>Pokédex</h1><p>Pokémon das quatro primeiras gerações.</p></div><span className="catalog-count">{filtered.length} Pokémon</span></header>
 <div className="global-toolbar"><input type="search" aria-label="Buscar Pokémon" placeholder="Nome ou número" value={query} onChange={e=>setQuery(e.target.value)}/><GameSelect ids={available} value={game} onChange={id=>{setGame(id);if(isGameId(id)&&type&&!typesForGame(id).includes(type as PokemonType))setType('')}}/><label className="global-filter"><span>Geração</span><select aria-label="Filtrar por geração" value={generation} onChange={e=>setGeneration(e.target.value)}><option value="">Todas</option>{[1,2,3,4].map(n=><option key={n} value={n}>{n}</option>)}</select></label><label className="global-filter"><span>Tipo</span><select aria-label="Filtrar por tipo" value={type} onChange={e=>setType(e.target.value)}><option value="">Todos</option>{Object.entries(typeNames).filter(([id])=>!isGameId(game)||typesForGame(game).includes(id as PokemonType)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
 {game&&<p className="scope-note">Mostrando candidatos verificados para {byId(game).name}; abra a Pokédex da versão para obter detalhes de campanha. <a href={'/'+game+'/pokedex'}>Ver campanha →</a></p>}
 {error||filterError?<p role="alert">{error||filterError}</p>:!species||(game&&!eligible)?<p role="status">Carregando catálogo…</p>:filtered.length===0?<p>Nenhum Pokémon encontrado.</p>:<div className="collection-workspace"><div className="collection-box" id="global-collection"><div className="collection-grid" role="region" aria-label="Pokédex Nacional">{filtered.map(row=><button type="button" key={row[0]} aria-pressed={selected?.[0]===row[0]} onClick={()=>{setSelectedId(row[0]);if(window.matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>document.getElementById('global-detail')?.scrollIntoView({block:'start'}))}} aria-label={row[1]}><span className="dex-number">#{String(row[0]).padStart(3,'0')}</span><GameImage game={game?byId(game):defaultGame(row[2])} id={row[0]} name=""/><strong>{row[1]}</strong></button>)}</div></div>{selected&&<article className="collection-detail" id="global-detail" aria-label={selected[1]}><div className="collection-detail__hero"><a className="collection-back" href="#global-collection">← Voltar à coleção</a><small>#{String(selected[0]).padStart(3,'0')}</small><div className="catalog-portrait"><GameImage game={game?byId(game):defaultGame(selected[2])} id={selected[0]} name="" animate/></div><h2>{selected[1]}</h2><div className="type-tags">{(game?eligible?.get(selected[0])??selected[3]:selected[3]).map(t=><span key={t} className={'type-badge type-badge--'+t}>{typeNames[t]}</span>)}</div></div><div className="collection-detail__content"><h3>Geração de estreia</h3><p>{selected[2]}</p><p>{game?'Tipos das variantes elegíveis na versão selecionada.':'Tipos conforme a Geração IV. A disponibilidade na campanha depende da versão.'}</p>{game&&<a href={'/'+game+'/pokedex'}>Detalhes em {byId(game).name} →</a>}</div></article>}</div>}
 </section>
}
