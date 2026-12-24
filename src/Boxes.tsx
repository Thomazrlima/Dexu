import {fetchCatalogFile} from './data/catalog-fetch'
import {useEffect,useMemo,useState} from 'react'
import {games,isGameId,type GameId} from './domain/games'
import {boxLayout,boxPages,planSpecies,type BoxMode,type BoxSort,type BoxSpecies} from './domain/boxes'
import {uiGames,spriteUrl,fallbackSprite,generationNumber,type UiGame} from './ui-games'
import {listCaptures,type CaptureRecord} from './storage/captures'
import {auditDataset} from './domain/dataset'
import {variantOptions} from './domain/team'
import {FilterMenu} from './Filters'
import {PokedexToolsNav} from './PokedexToolsNav'
import './boxes.css'
type Scope='compatible'|'regional'|'campaign'
type Pref={game:GameId;mode:BoxMode;sort:BoxSort;scope:Scope}
const initial:Pref={game:'soulsilver',mode:'living',sort:'number',scope:'campaign'}
function readPref():Pref{
 try{const p=JSON.parse(localStorage.getItem('dexu-boxes-pref')??'null');return {game:isGameId(p?.game)?p.game:initial.game,mode:p?.mode==='terminal'?'terminal':'living',sort:p?.sort==='alphabetical'?'alphabetical':'number',scope:['compatible','regional','campaign'].includes(p?.scope)?p.scope:'campaign'}}catch{return initial}
}
type Row=[number,string,number,string[]]
type Roster={species:BoxSpecies[];regional:boolean;note:string}
async function loadRoster(game:GameId,scope:Scope,signal:AbortSignal):Promise<Roster>{
 const gen=games[game].generation
 const get=async(path:string)=>{const r=await fetchCatalogFile(path,{signal});if(!r.ok)throw Error('Catálogo indisponível');return r.json()}
 const data=await get('/datasets/national-dex-gen9.json')
 const rows=(Array.isArray(data)?data:data.entries) as Row[]
 if(!Array.isArray(rows)||rows.some((r,i)=>!Array.isArray(r)||r[0]!==i+1||typeof r[1]!=='string'||!Number.isInteger(r[2])))throw Error('Índice nacional inválido')
 let ids:Set<number>|undefined,regional=false,note=''
 if(gen>4){
  const d=await get('/datasets/version-dex/'+game+'.json')
  if(d.game!==game||!Array.isArray(d.speciesIds)||d.speciesIds.some((id:unknown)=>typeof id!=='number'||!Number.isInteger(id)||id<1||id>rows.length))throw Error('Elenco indisponível')
  regional=Array.isArray(d.regionalSpeciesIds)&&d.regionalSpeciesIds.length>0
  if(scope==='compatible'||scope==='regional'){
   if(scope==='regional'&&!regional)throw Error('Pokédex regional não disponível; escolha outro escopo.')
   ids=new Set(scope==='regional'?d.regionalSpeciesIds:d.speciesIds)
   note=scope==='regional'?'Pokédex regional auditada.':d.limitedScope?'Elenco comprovado limitado; outras espécies compatíveis podem existir.':'Elenco compatível; podem ser necessárias trocas, pós-jogo ou transferências.'
  }
 } else if(scope==='regional')throw Error('Pokédex regional não auditada nesta edição; escolha outro escopo.')
 if(scope==='campaign'){
  const d=auditDataset(await get('/datasets/'+game+'-sample.json'),game)
  ids=new Set(variantOptions(d).map(({variant})=>variant.speciesId))
  note='Espécies com obtenção comprovada na campanha auditada.'
 }
 if(!ids){note='Pokédex Nacional até esta geração; pode exigir trocas, pós-jogo ou transferências.'}
 return {species:rows.filter(row=>ids?ids.has(row[0]):row[2]<=gen).map(row=>({id:row[0],name:row[1]})),regional,note}
}
const iconRoot='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions/'
function boxIconUrl(ui:UiGame,id:number){
 const g=generationNumber(ui.generation)
 if(g<=2)return spriteUrl(ui,id)
 if(g<=7&&ui.id!=='lets-go-pikachu'&&ui.id!=='lets-go-eevee')return iconRoot+'generation-'+ui.generation.toLowerCase()+'/icons/'+id+'.png'
 return iconRoot+ui.spriteFolder.replace(/\/icons$/,'')+'/icons/'+id+'.png'
}
function BoxIcon({ui,id}:{ui:UiGame;id:number}){
 return <img key={ui.id+':'+id} src={boxIconUrl(ui,id)} alt="" loading="lazy" onError={e=>{const img=e.currentTarget;if(!img.dataset.fallback){img.dataset.fallback='1';img.src=spriteUrl(ui,id)}else fallbackSprite(img)}}/>
}
export function Boxes({available}:{available:readonly string[]}){
 const [pref,setPref]=useState(readPref),[page,setPage]=useState(0),[roster,setRoster]=useState<Roster|null>(null),[captures,setCaptures]=useState<CaptureRecord[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[filter,setFilter]=useState('all'),[selected,setSelected]=useState(0)
 const game=available.includes(pref.game)?pref.game:(available.find(isGameId)??'soulsilver')
 const ui=uiGames.find(g=>g.id===game)!,layout=boxLayout(game)
 useEffect(()=>{try{localStorage.setItem('dexu-boxes-pref',JSON.stringify(pref))}catch{}},[pref])
 useEffect(()=>{let active=true;const ctrl=new AbortController();setLoading(true);setRoster(null);setCaptures([]);setError('')
 Promise.all([loadRoster(game,pref.scope,ctrl.signal),listCaptures(game)]).then(([r,c])=>{if(active){setRoster(r);setCaptures(c);setLoading(false)}}).catch((e:unknown)=>{if(active){setError(e instanceof Error?e.message:'Não foi possível abrir a box');setLoading(false)}})
 return()=>{active=false;ctrl.abort()}
 },[game,pref.scope])
 const planned=useMemo(()=>planSpecies(roster?.species??[],pref.mode,pref.sort),[roster,pref.mode,pref.sort])
 const status=useMemo(()=>{const out=new Map<number,{regular:boolean;shiny:boolean}>();for(const c of captures){const prev=out.get(c.speciesId);out.set(c.speciesId,{regular:!!(prev?.regular||c.regular),shiny:!!(prev?.shiny||c.shiny)})}return out},[captures])
 const has=(id:number)=>!!(status.get(id)?.regular||status.get(id)?.shiny)
 const {pages,overflow}=useMemo(()=>boxPages(planned,layout),[planned,game])
 const current=Math.min(page,pages.length-1)
 const caught=planned.filter(s=>has(s.id)).length
 const change=(p:Partial<Pref>)=>{setPref(prev=>({...prev,...p}));setPage(0);setSelected(0)}
 const active=pages[current][selected]??null
 const gen=games[game].generation
 const theme=gen<=2?'retro':gen===3?'gba':game==='legends-arceus'?'pasture':gen===4||gen===5?'ds':'modern'
 const turnPage=(p:number)=>{setPage(p);setSelected(0)}
 const regional=roster?.regional||pref.scope==='regional'
 return <section className="global-workspace boxes-workspace"><PokedexToolsNav active="boxes" boxes breeding/><header className="global-heading"><div><h1>Organizador de boxes</h1><p>Reserve uma posição para cada Pokémon da sua coleção.</p></div></header>
 <div className="box-options"><FilterMenu searchable label="Jogo" value={game} onChange={id=>{if(isGameId(id))change({game:id,scope:pref.scope==='regional'?'compatible':pref.scope})}} options={uiGames.filter(g=>available.includes(g.id)).map(g=>({value:g.id,label:g.name,detail:'Geração '+g.generation,icon:<i className="filter-dot" style={{background:g.accent}}/>}))}/>
 <FilterMenu label="Escopo" value={pref.scope} onChange={v=>change({scope:v as Scope})} options={[{value:'campaign',label:'Campanha comprovada'},{value:'compatible',label:'Pokédex compatível'},...(regional?[{value:'regional',label:'Pokédex regional'}]:[])]}/>
 <FilterMenu label="Ordenar" value={pref.sort} onChange={v=>change({sort:v as BoxSort})} options={[{value:'number',label:'Número da Pokédex'},{value:'alphabetical',label:'Ordem alfabética'}]}/>
 </div><div className="box-mode" role="group" aria-label="Tipo de coleção"><button type="button" aria-pressed={pref.mode==='living'} onClick={()=>change({mode:'living'})}>Living Dex <small>Uma vaga por espécie</small></button><button type="button" aria-pressed={pref.mode==='terminal'} onClick={()=>change({mode:'terminal'})}>Últimas evoluções <small>Inclui ramificações</small></button></div>
 {loading?<p role="status">Preparando box…</p>:error?<p role="alert">{error}</p>:<><section className={'box-board box-theme-'+theme} style={{'--box-accent':ui.accent} as React.CSSProperties}><header className="box-top"><div><small>{ui.name} · coleção local</small><h2>{caught}/{planned.length} espécies marcadas</h2><progress value={caught} max={Math.max(1,planned.length)} aria-label="Progresso da coleção"/></div><div className="box-page-nav"><button type="button" aria-label={layout.label+' anterior'} disabled={current===0} onClick={()=>turnPage(current-1)}>‹</button><select aria-label={'Selecionar '+layout.label.toLowerCase()} value={current} onChange={e=>turnPage(Number(e.target.value))}>{pages.map((_,i)=><option key={i} value={i}>{layout.label} {i+1}</option>)}</select><button type="button" aria-label={layout.label+' seguinte'} disabled={current===pages.length-1} onClick={()=>turnPage(current+1)}>›</button></div></header>
 <div className="box-console"><aside className="box-inspector" aria-live="polite"><div className="box-inspector-label">{layout.label} {current+1} · POS. {String(selected+1).padStart(2,'0')}</div><div className="box-preview">{active?<img key={ui.id+':'+active.id} src={spriteUrl(ui,active.id)} alt="" onError={e=>fallbackSprite(e.currentTarget)}/>:<span className="box-blank-mark">—</span>}</div>{active?<div><span className="box-detail-number">Nº {String(active.id).padStart(3,'0')}</span><h3>{active.name}</h3><span className={'box-detail-state '+(has(active.id)?'box-detail-caught':'')}>{has(active.id)?'Capturado':'Vaga reservada'}</span>{status.get(active.id)?.shiny&&<span className="box-detail-shiny">✦ Shiny registrado</span>}</div>:<div><h3>Vaga livre</h3><span>Sem espécie planejada</span></div>}<div className="box-inspector-count">{pages[current].filter(s=>s&&has(s.id)).length}/{layout.slots} registrados</div></aside>
 <div className="box-wallpaper"><div className="box-grid-header"><strong>{layout.label.toUpperCase()} {String(current+1).padStart(2,'0')}</strong><span>{current+1} / {pages.length}</span></div>
 <div className="box-grid" style={{'--box-cols':layout.columns} as React.CSSProperties} aria-label={layout.label+' '+(current+1)}>{pages[current].map((s,i)=>{const got=s&&has(s.id),shiny=s&&status.get(s.id)?.shiny,dim=s&&((filter==='missing'&&got)||(filter==='caught'&&!got)||(filter==='shiny'&&!shiny));return <button type="button" key={i} className={'box-slot '+(s?(got?'box-slot-caught':'box-slot-missing'):'box-slot-empty')+(dim?' box-slot-muted':'')} aria-pressed={i===selected} onClick={()=>setSelected(i)} title={s?s.name:'Vaga livre'} aria-label={s?s.name+', '+(got?'capturado':'vaga reservada')+(shiny?', shiny':''):'Vaga livre'}>{s?<><BoxIcon ui={ui} id={s.id}/>{shiny&&<span className="box-shiny" title="Shiny registrado">✦</span>}</>:<span className="box-empty-mark" aria-hidden="true">·</span>}</button>})}</div></div></div>
 <div className="box-legend"><span><i className="box-dot caught"/> Capturado</span><span><i className="box-dot missing"/> Reservado</span><span>✦ Shiny</span><label>Realçar <select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Realçar vagas"><option value="all">Todas</option><option value="missing">Faltantes</option><option value="shiny">Shinies</option><option value="caught">Capturados</option></select></label></div><footer className="box-footer"><span>{layout.containers} × {layout.slots} · {layout.containers*layout.slots} vagas máximas</span><span>{pages[current].filter(Boolean).length}/{layout.slots} vagas planejadas nesta {layout.label.toLowerCase()}</span></footer></section>
 {overflow.length>0&&<div role="status"><strong>{overflow.length} espécies excedem a capacidade máxima.</strong><details><summary>Ver espécies que não cabem</summary>{overflow.map(s=>s.name).join(', ')}</details></div>}
 <p className="scope-note">{roster?.note} {layout.note} {pref.mode==='terminal'?'Considera as espécies terminais no escopo selecionado; não comprova o método de evolução.':''} O registro de captura indica progresso, não prova posse simultânea. Nenhum save real é alterado.</p><a href="/pokedex?view=collection" className="box-tracker-link">Editar capturas na Pokédex →</a></>}
 </section>
}
