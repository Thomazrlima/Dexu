import {fetchCatalogFile} from './data/catalog-fetch'
import {useEffect,useMemo,useRef,useState} from 'react'
import {games,isGameId,isSpeciesAllowedByGame,campaignLabel,type GameId} from './domain/games'
import {auditDataset,type AuditDataset,type PokemonType} from './domain/dataset'
import {uiGames,generationNumber,orderedGenerations,spriteUrl,fallbackSprite,markSpriteLoaded} from './ui-games'
import {listCaptures,setCapture,supportsShiny,type CaptureRecord,type CapturePatch} from './storage/captures'
import {SearchIcon} from './Filters'
import './pokedex-tracker.css'

type Candidate={id:number;name:string;types:PokemonType[];forms:AuditDataset['variants']}
const typeNames:Record<string,string>={normal:'Normal',fire:'Fogo',water:'Água',electric:'Elétrico',grass:'Planta',ice:'Gelo',fighting:'Lutador',poison:'Venenoso',ground:'Terrestre',flying:'Voador',psychic:'Psíquico',bug:'Inseto',rock:'Pedra',ghost:'Fantasma',dragon:'Dragão',dark:'Sombrio',steel:'Aço',fairy:'Fada'}
const initialSelection=(available:readonly string[])=>{
 const requested=new URLSearchParams(location.search).get('game')
 return uiGames.find(g=>g.id===requested&&available.includes(g.id))??uiGames.find(g=>available.includes(g.id))
}
function candidates(dataset:AuditDataset):Candidate[]{
 const map=new Map<number,Candidate>()
 const names=new Map(dataset.species.map(s=>[s.id,s.name]))
 const eligible=new Set(dataset.variantDecisions.filter(v=>v.status==='eligible').map(v=>v.variantId))
 for(const variant of dataset.variants){
  if(!eligible.has(variant.id))continue
  const entry=map.get(variant.speciesId)
  if(entry)entry.forms.push(variant)
  else map.set(variant.speciesId,{id:variant.speciesId,name:names.get(variant.speciesId)??variant.name,types:variant.types,forms:[variant]})
 }
 return [...map.values()].sort((a,b)=>a.id-b.id)
}
function CaptureIcon({shiny=false}:{shiny?:boolean}){
 return shiny?<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m12 2 2.7 6.8L22 12l-7.3 3.2L12 22l-2.7-6.8L2 12l7.3-3.2z"/></svg>:<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h6m6 0h6"/><circle cx="12" cy="12" r="3"/></svg>
}
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
type Status='all'|'owned'|'missing'|'shiny'
type Scope='campaign'|'compatible'|'regional'
type ScopeRows={campaign:Candidate[];compatible:Candidate[];regional:Candidate[]|null}
async function loadScopes(game:GameId,signal:AbortSignal):Promise<ScopeRows>{
 const json=async(path:string)=>{const r=await fetchCatalogFile(path,{signal});if(!r.ok)throw Error('Catálogo indisponível.');return r.json()}
 const generation=games[game].generation
 const [raw,national,version,historical]=await Promise.all([json('/datasets/'+game+'-sample.json'),json('/datasets/national-dex'+(generation<=4?'':'-gen'+generation)+'.json'),generation>4?json('/datasets/version-dex/'+game+'.json'):null,json('/datasets/national-types-historical'+(generation<=4?'':'-gen'+generation)+'.json')])
 const campaign=candidates(auditDataset(raw,game))
 const bySpecies=new Map(campaign.map(row=>[row.id,row]))
 if(!national||!Array.isArray(national.entries))throw Error('Pokédex nacional inválida.')
 const names=new Map<number,string>(),types=new Map<number,PokemonType[]>()
 for(const row of national.entries){if(!Array.isArray(row)||typeof row[0]!=='number'||typeof row[1]!=='string'||!row[1])throw Error('Espécie inválida.');if(isSpeciesAllowedByGame(game,row[0])){names.set(row[0],row[1]);types.set(row[0],historical?.byGeneration?.[String(generation)]?.[String(row[0])]??row[3]??[])}}
 const validIds=(ids:unknown):ids is number[]=>Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>names.has(id))
 if(version!==null&&(version.game!==game||!validIds(version.speciesIds)||version.regionalSpeciesIds!==undefined&&(!validIds(version.regionalSpeciesIds)||version.regionalSpeciesIds.some((id:number)=>!version.speciesIds.includes(id)))))throw Error('Pokédex da edição inválida.')
 const makeRows=(ids:number[])=>ids.map(id=>bySpecies.get(id)??{id,name:names.get(id)!,types:types.get(id)??[],forms:[]}).sort((a,b)=>a.id-b.id)
 return {campaign,compatible:makeRows(version?.speciesIds??[...names.keys()]),regional:version?.regionalSpeciesIds?makeRows(version.regionalSpeciesIds):null}
}
export function PokedexTracker({available}:{available:readonly string[]}){
 const gamesAvailable=uiGames.filter(g=>available.includes(g.id))
 const first=initialSelection(available)
 const [generation,setGeneration]=useState(first?.generation??'')
 const [gameId,setGameId]=useState<GameId|''>(first?.id??'')
 const [state,setState]=useState<{game:GameId;scopes:ScopeRows;records:CaptureRecord[]}|null>(null)
 const [scope,setScope]=useState<Scope>('campaign')
 const [error,setError]=useState('')
 const [query,setQuery]=useState('')
 const [status,setStatus]=useState<Status>('all')
 const [typeFilter,setTypeFilter]=useState('')
 const [sort,setSort]=useState('number')
 const [page,setPage]=useState(1)
 const [pending,setPending]=useState(false)
 const [change,setChange]=useState(0)
 const inflight=useRef(false)
 const currentGame=uiGames.find(g=>g.id===gameId)
 const selected=useMemo(()=>state?.game===gameId?{...state,rows:state.scopes[scope]??state.scopes.campaign}:null,[state,gameId,scope])
 const canShiny=gameId!==''&&supportsShiny(gameId)
 useEffect(()=>{
  if(!isGameId(gameId))return
  const controller=new AbortController();let active=true
  setError('');setState(null)
  Promise.all([loadScopes(gameId,controller.signal),listCaptures(gameId)]).then(([scopes,records])=>{if(active)setState({game:gameId,scopes,records})}).catch(()=>{if(active)setError('Não foi possível abrir a coleção deste jogo. Os dados locais não foram apagados.')})
  return()=>{active=false;controller.abort()}
 },[gameId,change])
 useEffect(()=>{const guard=(event:BeforeUnloadEvent)=>{if(inflight.current){event.preventDefault();event.returnValue=''}};window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard)},[])
 const recordsBySpecies=useMemo(()=>{
  const map=new Map<number,{regular:boolean;shiny:boolean}>()
  for(const record of selected?.records??[]){const prior=map.get(record.speciesId);map.set(record.speciesId,{regular:!!(prior?.regular||record.regular),shiny:!!(prior?.shiny||record.shiny)})}
  return map
 },[selected])
 const baseRecords=useMemo(()=>new Map((selected?.records??[]).filter(r=>!r.formId).map(r=>[r.speciesId,r])),[selected])
 const count=selected?.rows.filter(r=>{const owned=recordsBySpecies.get(r.id);return owned?.regular||owned?.shiny}).length??0
 const shinyCount=selected?.rows.filter(r=>recordsBySpecies.get(r.id)?.shiny).length??0
 // A game whose audit changes can retain old captures; the denominator remains explicit.
 const outOfScope=selected?.records.filter(r=>!selected.rows.some(row=>row.id===r.speciesId)).length??0
 const filtered=useMemo(()=>(selected?.rows??[]).filter(row=>{
  const owned=recordsBySpecies.get(row.id),has=!!(owned?.regular||owned?.shiny)
  return (!typeFilter||row.types.includes(typeFilter as PokemonType))&&(!query.trim()||normalize(row.name).includes(normalize(query.trim()))||String(row.id).padStart(4,'0').includes(query.trim()))&&(status==='all'||status==='owned'&&has||status==='missing'&&!has||status==='shiny'&&owned?.shiny)
 }).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'pt-BR'):a.id-b.id),[query,status,selected,recordsBySpecies,typeFilter,sort])
 const pageSize=48,totalPages=Math.max(1,Math.ceil(filtered.length/pageSize)),currentPage=Math.min(page,totalPages)
 function selectGame(id:string){if(!isGameId(id)||!available.includes(id)||pending)return;setGameId(id);setScope('campaign');setQuery('');setStatus('all');setTypeFilter('');setPage(1);const next=new URL(location.href);next.searchParams.set('game',id);history.replaceState(history.state,'',next)}
 function selectGeneration(value:string){
  if(pending)return
  setGeneration(value)
  const matching=gamesAvailable.filter(g=>!value||g.generation===value)
  if(!matching.some(g=>g.id===gameId)&&matching[0])selectGame(matching[0].id)
 }
 async function toggle(row:Candidate,patch:CapturePatch,formId?:string){
  if(!isGameId(gameId)||!selected||inflight.current||!selected.rows.some(candidate=>candidate.id===row.id)||formId&&!row.forms.some(f=>f.id===formId))return
  const validGame=gameId;inflight.current=true;setPending(true);setError('')
  try{const record=await setCapture(validGame,row.id,patch,formId)
   setState(old=>old?.game===validGame?{...old,records:[...old.records.filter(r=>!(r.speciesId===record.speciesId&&(r.formId??'')===(record.formId??''))),...(record.regular||record.shiny?[record]:[])]}:old)
  }catch{setError('Não foi possível salvar esta alteração. A marcação anterior foi mantida.')}
  finally{inflight.current=false;setPending(false)}
 }
 return <section className="capture-workspace">
  <header className="capture-heading"><div><p className="capture-eyebrow">Sua jornada</p><h1>Completude</h1><p>Marque as espécies que você obteve em cada edição. Sua coleção fica neste navegador.</p></div></header>
  <div className="capture-controls">
   <label><span>Geração</span><select aria-label="Geração da coleção" value={generation} onChange={e=>selectGeneration(e.target.value)} disabled={pending}><option value="">Todas</option>{orderedGenerations(gamesAvailable).map(g=><option key={g} value={g}>Geração {g}</option>)}</select></label>
   <label><span>Jogo</span><select aria-label="Jogo da coleção" value={gameId} onChange={e=>selectGame(e.target.value)} disabled={pending}>{gamesAvailable.filter(g=>!generation||g.generation===generation).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
   <label><span>Recorte</span><select aria-label="Recorte da coleção" value={scope} disabled={!selected||pending} onChange={e=>{setScope(e.target.value as Scope);setPage(1)}}><option value="campaign">Campanha auditada</option><option value="compatible">Pokédex compatível</option>{selected?.scopes.regional&&<option value="regional">Pokédex regional</option>}</select></label><label className="capture-search"><span>Buscar Pokémon</span><div><SearchIcon/><input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="Nome ou número" aria-label="Buscar na coleção"/></div></label>
  </div>
  {selected&&currentGame&&<section className="capture-progress" aria-label="Progresso da coleção">
   <div className="capture-progress-title"><div><span>{scope==='campaign'?'Espécies obtíveis na campanha':scope==='regional'?'Espécies da Pokédex regional':'Espécies compatíveis com a edição'}</span><b>{games[currentGame.id].name}</b></div><strong>{count} <small>/ {selected.rows.length}</small></strong></div>
   <progress max={selected.rows.length||1} value={count} aria-label="Espécies obtidas"/>
   <div className="capture-progress-notes"><span>{new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(count/(selected.rows.length||1)*100)}% concluído · {selected.rows.length-count} faltantes{canShiny?' · '+shinyCount+(shinyCount===1?' espécie shiny':' espécies shiny'):''}</span><span>{scope==='campaign'?campaignLabel(currentGame.id):'Registro pessoal de posse'}</span></div>
   <p>{scope==='campaign'?'Obtenção auditada na campanha; evolução e presentes contam.':'A compatibilidade não significa que toda espécie seja obtível sem trocas ou transferências.'}</p><details className="capture-scope-help"><summary>Como funciona este recorte?</summary><p>O catálogo de campanha exclui métodos sem prova, transferências, pós-jogo e DLC não auditados. Marque apenas os Pokémon que você realmente possui. A marcação shiny é pessoal e não comprova disponibilidade de shiny em cada espécie.</p></details>
   {!canShiny&&<p>Shiny não é exibido nem marcado nativamente na geração I.</p>}
   {!!outOfScope&&<p>{outOfScope} marcações de outro recorte foram preservadas, mas não entram no progresso atual.</p>}
  </section>}
  <div className="capture-toolbar"><div className="capture-list-filters"><select aria-label="Ordenar coleção" value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="number">Número</option><option value="name">Nome</option></select><select aria-label="Tipo de Pokémon" value={typeFilter} onChange={e=>{setTypeFilter(e.target.value);setPage(1)}}><option value="">Todos os tipos</option>{[...new Set(selected?.rows.flatMap(r=>r.types)??[])].map(t=><option key={t} value={t}>{typeNames[t]??t}</option>)}</select></div><div className="capture-status" role="group" aria-label="Estado da captura">{([{id:'all',label:'Todos'},{id:'owned',label:'Obtidos'},{id:'missing',label:'Faltantes'},...(canShiny?[{id:'shiny',label:'Shiny'}]:[])] as Array<{id:Status;label:string}>).map(v=><button type="button" key={v.id} aria-pressed={status===v.id} onClick={()=>{setStatus(v.id);setPage(1)}}>{v.label}</button>)}</div><span aria-live="polite">{selected?filtered.length+(filtered.length===1?' espécie':' espécies'):'—'}</span></div>
  {error&&<div role="alert" className="capture-error">{error} <button type="button" disabled={pending} onClick={()=>setChange(v=>v+1)}>Tentar novamente</button></div>}
  {!selected&&!error?<p role="status">Carregando catálogo e coleção local…</p>:selected&&currentGame?<>{filtered.length===0?<p className="capture-empty">Nenhum Pokémon corresponde a estes filtros.</p>:<ul className="capture-grid">{filtered.slice((currentPage-1)*pageSize,currentPage*pageSize).map(row=>{
   const captured=baseRecords.get(row.id),overall=recordsBySpecies.get(row.id)
   const sprite=row.forms.find(f=>f.pokemonId===row.id)??row.forms[0]
   const forms=row.forms.length>1?row.forms:[]
   return <li key={row.id} className={overall?.regular||overall?.shiny?'capture-card is-owned':'capture-card'} data-type={row.types[0]??'normal'} data-secondary={row.types[1]??row.types[0]??'normal'}>
    <div className="capture-card-main"><span className={'capture-sprite gen-'+generationNumber(currentGame.generation)}><img loading="lazy" decoding="async" src={spriteUrl(currentGame,sprite?.pokemonId??row.id)} alt="" crossOrigin="anonymous" onLoad={e=>markSpriteLoaded(e.currentTarget)} onError={e=>fallbackSprite(e.currentTarget)}/></span><div className="capture-name"><small>#{String(row.id).padStart(4,'0')}</small><strong>{row.name}</strong><div className="capture-types">{row.types.map(t=><span key={t} className={'type-badge type-badge--'+t}>{typeNames[t]??t}</span>)}</div></div><div className="capture-actions"><button type="button" aria-label={'Normal de '+row.name} aria-pressed={!!captured?.regular} disabled={pending} title="Marcação normal" onClick={()=>void toggle(row,{regular:!captured?.regular})}><CaptureIcon/><span>Normal</span></button>{canShiny&&<button type="button" aria-label={'Shiny de '+row.name} aria-pressed={!!captured?.shiny} disabled={pending} title="Marcação shiny" onClick={()=>void toggle(row,{shiny:!captured?.shiny})}><CaptureIcon shiny/><span>Shiny</span></button>}</div></div>
    {forms.length>0&&<details className="capture-forms"><summary>{forms.length} formas auditadas</summary>{forms.map(form=>{const r=selected.records.find(record=>record.speciesId===row.id&&record.formId===form.id);return <div key={form.id}><span>{form.name}</span><button type="button" aria-label={'Normal '+form.name} aria-pressed={!!r?.regular} disabled={pending} onClick={()=>void toggle(row,{regular:!r?.regular},form.id)}>Normal</button>{canShiny&&<button type="button" aria-label={'Shiny '+form.name} aria-pressed={!!r?.shiny} disabled={pending} onClick={()=>void toggle(row,{shiny:!r?.shiny},form.id)}>Shiny</button>}</div>})}</details>}
   </li>
  })}</ul>}
  {totalPages>1&&<nav className="capture-pagination" aria-label="Paginação da coleção"><button type="button" onClick={()=>setPage(currentPage-1)} disabled={currentPage===1}>Anterior</button><span>Página {currentPage} de {totalPages}</span><button type="button" onClick={()=>setPage(currentPage+1)} disabled={currentPage===totalPages}>Próxima</button></nav>}</>:null}
 </section>
}
