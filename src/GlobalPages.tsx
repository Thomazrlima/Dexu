import {fetchCatalogFile} from './data/catalog-fetch'
import {PokedexTracker} from './PokedexTracker'
import {PokedexToolsNav} from './PokedexToolsNav'
import {PokemonDescription} from './PokemonDescription'
import {FilterMenu,SearchIcon,GenerationTabs,GameEmblem} from './Filters'
import {games,isGameId,typesForGame} from './domain/games'
import {useEffect,useState} from 'react'
import { uiGames, spriteUrl, hasAnimatedSprite, fallbackSprite, markSpriteLoaded, spriteLabel, generationNumber, type UiGame } from './ui-games'
import { type Team } from './domain/team'
import { listAllTeams } from './storage/teams'
import { auditDataset, type PokemonType } from './domain/dataset'
import { variantOptions } from './domain/team'

type Species = [number,string,number,PokemonType[]]
const typeNames:Record<PokemonType,string> = {normal:'Normal',fighting:'Lutador',flying:'Voador',poison:'Venenoso',ground:'Terrestre',rock:'Pedra',bug:'Inseto',ghost:'Fantasma',steel:'Aço',fire:'Fogo',water:'Água',grass:'Planta',electric:'Elétrico',psychic:'Psíquico',ice:'Gelo',dragon:'Dragão',dark:'Sombrio',fairy:'Fada'}
const byId=(id:string)=>uiGames.find(g=>g.id===id)!
const defaultGame=(gen:number,id:number)=>byId(gen===7&&id>=808?'lets-go-pikachu':gen===7&&id>=803?'ultra-sun':gen===8&&id>=899?'legends-arceus':(['','red','crystal','emerald','platinum','black','x','sun','sword','scarlet'])[gen])
const generationSpeciesCounts=[0,151,251,386,493,649,721,809,905,1025]
type VersionDex={game:string;sourceRevision:string;speciesIds:number[];scope:'national'|'version-roster';regionalSpeciesIds?:number[];dlcRequiresSeparateScope?:boolean;limitedScope?:'regional-base-only'|'regional-plus-native'}
function readVersionDex(value:unknown,game:string,knownSpecies:ReadonlySet<number>):VersionDex {
 if(typeof value!=='object'||!value)throw Error('Pokédex de versão inválida')
 const row=value as VersionDex
 if(row.game!==game||!['national','version-roster'].includes(row.scope)||typeof row.sourceRevision!=='string'||!Array.isArray(row.speciesIds)||row.speciesIds.length===0||new Set(row.speciesIds).size!==row.speciesIds.length||row.speciesIds.some(id=>!knownSpecies.has(id)))throw Error('Pokédex de versão inválida')
 if(row.regionalSpeciesIds&&(!Array.isArray(row.regionalSpeciesIds)||new Set(row.regionalSpeciesIds).size!==row.regionalSpeciesIds.length||row.regionalSpeciesIds.some(id=>!row.speciesIds.includes(id))))throw Error('Pokédex regional inválida')
 return row
}
function GameSelect({ids,value,onChange,label='Jogo'}:{ids:readonly string[];value:string;onChange:(id:string)=>void;label?:string}){
 return <FilterMenu label={label} value={value} onChange={onChange} searchable options={[{value:'',label:'Todos os jogos'},...uiGames.filter(game=>ids.includes(game.id)).map(game=>({value:game.id,label:game.name,detail:'Geração '+game.generation,icon:<i className="filter-dot" style={{background:game.accent}}/>}))]}/>
}
function GameImage({game,id,name,animate=false}:{game:UiGame;id:number;name:string;animate?:boolean}){
 return <span className="global-sprite" data-game={game.id} title={spriteLabel(game)}><picture key={game.id+':'+id+':'+animate}>{animate&&hasAnimatedSprite(game,id)&&<source media="(prefers-reduced-motion: no-preference)" srcSet={spriteUrl(game,id,true)}/>}<img src={spriteUrl(game,id)} alt={name} loading={animate?'eager':'lazy'} crossOrigin="anonymous" onLoad={e=>markSpriteLoaded(e.currentTarget)} onError={event=>{fallbackSprite(event.currentTarget)}}/></picture></span>
}
export function GlobalTeams({available}:{available:readonly string[]}){
 const [teams,setTeams]=useState<Team[]|null>(null)
 const [error,setError]=useState('')
 const [game,setGame]=useState('')
 const [create,setCreate]=useState(false)
 const [createGen,setCreateGen]=useState('4')
 const [createQuery,setCreateQuery]=useState('')
 const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').trim().toLowerCase()
 const createGames=uiGames.filter(item=>available.includes(item.id)&&(!createGen||generationNumber(item.generation)===Number(createGen))&&(!createQuery.trim()||normalize(item.name+' '+item.region+' '+item.platform).includes(normalize(createQuery))))
 useEffect(()=>{let active=true;listAllTeams().then(values=>{if(active)setTeams(values.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)))}).catch(()=>{if(active)setError('Não foi possível consultar os times locais.')});return()=>{active=false}},[])
 const visible=teams?.filter(team=>!game||team.gameVersion===game)
 return <section className="global-workspace"><header className="global-heading"><div><h1>Meus times</h1><p>Todos os seus times, de qualquer jogo.</p></div><button type="button" className="game-feature__cta" onClick={()=>setCreate(!create)} aria-expanded={create}>+ Novo time</button></header>
 {create&&<section className="global-create"><h2>Escolha o jogo</h2><div className="game-library-controls"><label className="dex-search"><SearchIcon/><input type="search" aria-label="Buscar jogo para novo time" placeholder="Nome, região ou console" value={createQuery} onChange={e=>{setCreateQuery(e.target.value);if(e.target.value.trim())setCreateGen('')}}/></label><GenerationTabs value={createGen} onChange={setCreateGen} generations={[1,2,3,4,5,6,7,8,9]}/></div>{!createGames.length&&<p>Nenhum jogo encontrado.</p>}<div className="global-game-links">{createGames.map(item=><a key={item.id} href={'/'+item.id} style={{background:item.background}}><span className="game-watermark" aria-hidden="true"><GameEmblem game={item}/></span><GameImage game={item} id={item.spriteId} name=""/><span>{item.name}</span></a>)}</div></section>}
 <div className="global-toolbar"><span>{visible?.length??'—'} times</span><GameSelect ids={available} value={game} onChange={setGame}/></div>
 {error?<p role="alert">{error}</p>:!teams?<p role="status">Carregando times…</p>:visible?.length===0?<div className="saved-empty"><h2>Nenhum time salvo</h2><p>Crie um time para começar sua jornada.</p></div>:<ul className="global-team-list">{visible?.map(team=>{const version=uiGames.find(g=>g.id===team.gameVersion),name=version?.name??games[team.gameVersion].name,canOpen=Boolean(version&&available.includes(team.gameVersion));const content=<>{version?<GameImage game={version} id={version.spriteId} name=""/>:<span className="global-sprite" aria-hidden="true">{name.slice(0,2)}</span>}<div><strong>{team.name}</strong><small>{name} · {team.members.length} de 6 membros · {new Date(team.updatedAt).toLocaleDateString('pt-BR')}{!canOpen?' · Catálogo indisponível nesta versão':''}</small></div><b aria-hidden="true">{canOpen?'→':'—'}</b></>;return <li key={team.gameVersion+team.id}>{canOpen?<a href={'/'+team.gameVersion+'/times/'+team.id}>{content}</a>:<div className="global-team-unavailable">{content}</div>}</li>})}</ul>}
 </section>
}
function GlobalPokedexCatalog({available}:{available:readonly string[]}){
 const [species,setSpecies]=useState<Species[]|null>(null)
 const [historical,setHistorical]=useState<Record<string,Record<string,PokemonType[]>>|null>(null)
 const [campaignOnly,setCampaignOnly]=useState(false)
 const [versionDexes,setVersionDexes]=useState<Record<string,VersionDex|null>>({})
 const maxGen=Math.max(4,...uiGames.filter(g=>available.includes(g.id)).map(g=>generationNumber(g.generation)))
 const [error,setError]=useState('')
 const [query,setQuery]=useState('')
 const [generation,setGeneration]=useState('')
 const [game,setGame]=useState('')
 const [type,setType]=useState('')
 const [eligible,setEligible]=useState<Map<number,PokemonType[]>|null>(null)
 const [filterError,setFilterError]=useState('')
 const [selectedId,setSelectedId]=useState(0)
 useEffect(()=>{let active=true;const controller=new AbortController();setSpecies(null);setHistorical(null);setError('');Promise.all([fetch('/datasets/national-dex'+(maxGen===4?'':'-gen'+maxGen)+'.json',{signal:controller.signal}),fetch('/datasets/national-types-historical'+(maxGen===4?'':'-gen'+maxGen)+'.json',{signal:controller.signal})]).then(async responses=>{if(responses.some(res=>!res.ok))throw Error('Índices indisponíveis');const [value,history]=await Promise.all(responses.map(res=>res.json()));const rows=Array.isArray(value)?value:value.entries;if(!Array.isArray(rows)||rows.length!==generationSpeciesCounts[maxGen]||rows.some((row:Species,i:number)=>!Array.isArray(row)||row.length!==4||row[0]!==i+1||typeof row[1]!=='string'||!row[1]||!(Number.isInteger(row[2])&&row[2]>=1&&row[2]<=maxGen)||!Array.isArray(row[3])||row[3].some(t=>!Object.hasOwn(typeNames,t)))||history.sourceRevision!==value.source||!Array.from({length:maxGen},(_,i)=>i+1).every(gen=>history.byGeneration&&typeof history.byGeneration[String(gen)]==='object'))throw Error('Índice incompleto');return {rows:rows as Species[],history:history.byGeneration as Record<string,Record<string,PokemonType[]>>}}).then(({rows,history})=>{if(active){setSpecies(rows);setHistorical(history)}}).catch(()=>{if(active)setError('Pokédex geral indisponível. Tente novamente mais tarde.')});return()=>{active=false;controller.abort()}},[maxGen])
 useEffect(()=>{let active=true;const controller=new AbortController();setEligible(null);setFilterError('');if(game&&campaignOnly){fetchCatalogFile('/datasets/'+game+'-sample.json',{signal:controller.signal}).then(async res=>{if(!res.ok)throw Error('HTTP '+res.status);const raw=await res.json();if(controller.signal.aborted)throw new DOMException('Carga cancelada','AbortError');return auditDataset(raw,isGameId(game)?game:undefined)}).then(data=>{if(active){const types=new Map<number,PokemonType[]>();for(const {variant} of variantOptions(data)){types.set(variant.speciesId,Array.from(new Set([...(types.get(variant.speciesId)??[]),...variant.types])))}setEligible(types)}}).catch(()=>{if(active)setFilterError('Não foi possível verificar os candidatos desta versão.')})}return()=>{active=false;controller.abort()}},[game,campaignOnly])
 const releaseGen=game?generationNumber(byId(game).generation):maxGen
 const scopedGames=uiGames.filter(g=>available.includes(g.id)&&generationNumber(g.generation)>4).map(g=>g.id).join(',')
 useEffect(()=>{let active=true;const controller=new AbortController();setVersionDexes({});if(species){const known=new Set(species.map(row=>row[0]));for(const id of scopedGames.split(',').filter(Boolean)){fetch('/datasets/version-dex/'+id+'.json',{signal:controller.signal}).then(async res=>{if(!res.ok)throw Error('Elenco indisponível');return readVersionDex(await res.json(),id,known)}).then(value=>{if(active)setVersionDexes(prev=>({...prev,[id]:value}))}).catch(()=>{if(active)setVersionDexes(prev=>({...prev,[id]:null}))})}}return()=>{active=false;controller.abort()}},[species,scopedGames])
 const versionDex=versionDexes[game]
 const versionDexError=game&&releaseGen>4&&versionDex===null?'Não foi possível verificar a Pokédex desta versão.':''
 const versionIds=versionDex?.game===game?new Set(versionDex.speciesIds):null
 const speciesTypes=(row:Species)=>game&&campaignOnly?eligible?.get(row[0])??row[3]:game?historical?.[String(releaseGen)]?.[String(row[0])]??row[3]:row[3]
 const filtered=(species??[]).filter(row=>(!game||(campaignOnly?eligible?.has(row[0]):releaseGen<=4?row[2]<=releaseGen:versionIds?.has(row[0])))&&(!generation||Number(generation)===row[2])&&(!type||speciesTypes(row).includes(type as PokemonType))&&(!query||row[1].toLowerCase().includes(query.toLowerCase().trim())||String(row[0]).padStart(3,'0').includes(query.trim().replace('#',''))))
 const selected=filtered.find(row=>row[0]===selectedId)??filtered[0]
 return <section className="global-workspace"><header className="global-heading"><div><h1>Pokédex</h1><p>{maxGen===4?'Pokémon das quatro primeiras gerações.':`Pokémon das ${maxGen} gerações disponíveis.`}</p></div><span className="catalog-count">{filtered.length} Pokémon</span></header>
 <div className="dex-filter-bar"><label className="dex-search"><SearchIcon/><input type="search" aria-label="Buscar Pokémon" placeholder="Nome ou número" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Limpar busca" onClick={()=>setQuery('')}>×</button>}</label><div className="dex-filter-controls"><GenerationTabs value={generation} onChange={setGeneration} generations={Array.from({length:maxGen},(_,i)=>i+1)}/><div className="dex-filter-menus"><GameSelect ids={available} value={game} onChange={id=>{setGame(id);if(!id)setCampaignOnly(false);if(isGameId(id)&&type&&!typesForGame(id).includes(type as PokemonType))setType('')}}/><FilterMenu label="Tipo" value={type} onChange={setType} options={[{value:'',label:'Todos os tipos'},...Object.entries(typeNames).filter(([id])=>isGameId(game)?typesForGame(game).includes(id as PokemonType):id!=='fairy'||maxGen>=6).map(([id,label])=>({value:id,label,icon:<i className={'filter-dot type-badge--'+id}/> }))]}/>{(game||type||generation)&&<button type="button" className="clear-filters" onClick={()=>{setGame('');setCampaignOnly(false);setType('');setGeneration('')}}>Limpar</button>}</div></div></div>
 {game&&<div className="dex-edition-scope"><label><input type="checkbox" checked={campaignOnly} onChange={e=>setCampaignOnly(e.target.checked)}/> Só obtíveis na campanha</label><p className="scope-note">{campaignOnly?<>Mostrando candidatos verificados para {byId(game).name}.</>:<>{(versionDex?.limitedScope==='regional-base-only'||game==='legends-za')?`Pokédex regional verificada de ${byId(game).name}; outras espécies compatíveis ainda não auditadas.`:versionDex?.limitedScope==='regional-plus-native'?`Elenco regional e nativo comprovado de ${byId(game).name}; outras espécies compatíveis ainda não auditadas.`:<>{versionDex?.scope==='version-roster'?'Elenco compatível de':'Pokédex Nacional de'} {byId(game).name}, incluindo espécies que podem não ser obtíveis durante a campanha.{versionDex?.dlcRequiresSeparateScope?' DLC e transferências não fazem parte da campanha base.':''}</>}</>} <a href={'/'+game+'/pokedex'}>Ver campanha →</a></p></div>}
 {error||filterError||(!campaignOnly&&versionDexError)?<p role="alert">{error||filterError||versionDexError}</p>:!species||!historical||(game&&!campaignOnly&&releaseGen>4&&!versionIds)||(game&&campaignOnly&&!eligible)?<p role="status">Carregando catálogo…</p>:filtered.length===0?<p>Nenhum Pokémon encontrado.</p>:<div className="collection-workspace"><div className="collection-box" id="global-collection"><div className="collection-grid" role="region" aria-label="Pokédex Nacional">{filtered.map(row=><button type="button" key={row[0]} aria-pressed={selected?.[0]===row[0]} onClick={()=>{setSelectedId(row[0]);if(window.matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>document.getElementById('global-detail')?.scrollIntoView({block:'start'}))}} aria-label={row[1]}><span className="dex-number">#{String(row[0]).padStart(3,'0')}</span><GameImage game={game?byId(game):defaultGame(row[2],row[0])} id={row[0]} name=""/><strong>{row[1]}</strong></button>)}</div></div>{selected&&<article className="collection-detail" id="global-detail" aria-label={selected[1]}><div className="collection-detail__hero"><a className="collection-back" href="#global-collection">← Voltar à coleção</a><small>#{String(selected[0]).padStart(3,'0')}</small><div className="catalog-portrait"><GameImage game={game?byId(game):defaultGame(selected[2],selected[0])} id={selected[0]} name="" animate/></div><h2>{selected[1]}</h2><div className="type-tags">{speciesTypes(selected).map(t=><span key={t} className={'type-badge type-badge--'+t}>{typeNames[t]}</span>)}</div></div><div className="collection-detail__content"><PokemonDescription id={selected[0]} game={game?byId(game):defaultGame(selected[2],selected[0])}/><div className="dex-profile-facts"><div><span>Estreia</span><b>Geração {['I','II','III','IV','V','VI','VII','VIII','IX'][selected[2]-1]}</b></div><div><span>Edição da ficha</span><b>{(game?byId(game):defaultGame(selected[2],selected[0])).name}</b></div></div><details className="dex-detail-source"><summary>Sobre os dados desta ficha</summary><p>{game?(campaignOnly?'Tipos das variantes elegíveis na versão selecionada.':'Tipos históricos da versão selecionada.'):'Tipos conforme a Geração '+maxGen+'. A disponibilidade na campanha depende da versão.'}</p></details>{game&&<a href={'/'+game+'/pokedex'}>Detalhes em {byId(game).name} →</a>}</div></article>}</div>}
 </section>
}

export function GlobalPokedex({available}:{available:readonly string[]}){
 const collection=new URLSearchParams(location.search).get('view')==='collection'
 return <><PokedexToolsNav active={collection?'collection':'pokedex'} boxes breeding/>{collection?<PokedexTracker available={available}/>:<GlobalPokedexCatalog available={available}/>}</>
}
