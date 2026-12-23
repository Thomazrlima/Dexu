import {generationLabels,type UiGame} from './ui-games'
import {useEffect,useRef,useState,type ReactNode} from 'react'
export interface FilterOption {value:string;label:string;icon?:ReactNode;detail?:string}
export function FilterMenu({label,value,options,onChange,searchable=false}:{label:string;value:string;options:FilterOption[];onChange:(value:string)=>void;searchable?:boolean}){
 const [open,setOpen]=useState(false)
 const [query,setQuery]=useState('')
 const search=useRef<HTMLInputElement>(null)
 const visible=searchable&&query.trim()?options.filter(option=>(option.label+' '+(option.detail??'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase())):options
 const close=()=>{setOpen(false);setQuery('')}
 const root=useRef<HTMLDivElement>(null)
 const trigger=useRef<HTMLButtonElement>(null)
 const menu=useRef<HTMLDivElement>(null)
 const selected=options.find(item=>item.value===value)??options[0]
 useEffect(()=>{
  if(!open)return
  const click=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))close()}
  document.addEventListener('pointerdown',click)
  return()=>document.removeEventListener('pointerdown',click)
 },[open])
 function keyboard(event:React.KeyboardEvent){
  if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();close();trigger.current?.focus()}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
   event.preventDefault()
   if(!open){setOpen(true);requestAnimationFrame(()=>menu.current?.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus());return}
   const items=Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button')??[])
   const i=items.indexOf(document.activeElement as HTMLButtonElement)
   const next=event.key==='ArrowDown'?Math.min(items.length-1,i+1):Math.max(0,i-1)
   items[next]?.focus()
  }
 }
 return <div className="filter-menu" ref={root} onKeyDown={keyboard} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
  <button type="button" className={'filter-trigger'+(value!==options[0]?.value?' has-filter':'')} aria-label={label+': '+selected?.label} ref={trigger} aria-haspopup="listbox" aria-expanded={open} onClick={()=>{if(open){close();return}setOpen(true);if(searchable)requestAnimationFrame(()=>search.current?.focus())}}>{selected?.icon}<span><small>{label}</small><b>{selected?.label}</b></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="m6 9 6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
  {open&&<div ref={menu} className="filter-popover">{searchable&&<label className="filter-search"><SearchIcon/><input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={'Buscar '+label.toLowerCase()} placeholder={'Buscar '+label.toLowerCase()}/></label>}<div role="listbox" aria-label={label}>{!visible.length&&<p className="filter-empty">Nenhum resultado</p>}{visible.map(option=><button key={option.value} type="button" role="option" aria-selected={option.value===value} onClick={()=>{onChange(option.value);close();trigger.current?.focus()}}>{option.icon}<span><b>{option.label}</b>{option.detail&&<small>{option.detail}</small>}</span>{option.value===value&&<i aria-hidden="true">✓</i>}</button>)}</div></div>}
 </div>
}
export function SearchIcon(){return <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>}
export function GenerationTabs({value,onChange,generations=[1,2,3,4]}:{value:string;onChange:(v:string)=>void;generations?:readonly number[]}){return <div className="generation-segments" role="group" aria-label="Geração"><span>Geração</span>{['',...generations.map(String)].map(v=><button key={v} type="button" aria-pressed={value===v} onClick={()=>onChange(v)} aria-label={v?'Geração '+v:'Todas as gerações'}>{v?generationLabels[Number(v)-1]:'Todas'}</button>)}</div>}

// Original illustrative motifs; these are not logos or official version assets.
const emblems:Record<string,string>={
 red:'M32 5c5 15-3 16 7 24 3-8 6-10 8-11 13 17 7 36-15 38C12 56 6 37 20 22c-1 9 2 12 5 13 3-7 1-16 7-30Z',
 blue:'M8 35c9-16 22-20 31-7 8 13 14 9 18 1-1 19-18 27-31 18C17 41 12 41 8 45Z M14 23c12-8 20-5 25 3',
 yellow:'M35 5 12 35h17l-4 24 28-34H36Z',
 gold:'M32 6a26 26 0 1 0 0 52 26 26 0 1 0 0-52Z M32 14a18 18 0 1 0 0 36 18 18 0 1 0 0-36Z M32 20l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z',
 silver:'M55 8C35 5 15 14 12 32c-3 18 9 21 23 14C49 38 54 22 55 8Z M8 56 47 15M20 43l-3-13m12 4 18-3M38 25l-1-10',
 crystal:'M32 3 53 18 48 47 32 61 16 47 11 18Z M11 18l21 11 21-11M32 29v32M32 3l-12 20m12-20 12 20M16 47l16-18 16 18',
 ruby:'M15 12h34l10 17-27 29L5 29Z M15 12l8 17 9 29 9-29 8-17M5 29h54M23 29l9-17 9 17',
 sapphire:'M32 4 56 20v25L32 60 8 45V20Z M32 4v19L8 20m24 3 24-3M32 23v37M8 45l24-22 24 22',
 emerald:'M20 4h24l13 13v30L44 60H20L7 47V17Z M24 15h16l6 6v22l-6 6H24l-6-6V21Z M7 17l11 4m28 0 11-4M7 47l11-4m28 0 11 4',
 firered:'M32 5c5 15-3 16 7 24 3-8 6-10 8-11 13 17 7 36-15 38C12 56 6 37 20 22c-1 9 2 12 5 13 3-7 1-16 7-30Z M32 34c8 8 9 13 0 18-9-5-8-10 0-18Z',
 leafgreen:'M55 8C33 4 11 14 10 35c-1 18 23 23 36 8C58 31 54 18 55 8Z M9 56l36-37M23 41l-1-16m14 3 16 1',
 diamond:'M32 4 59 32 32 60 5 32Z M32 4l-9 28 9 28 9-28Z M5 32h54',
 pearl:'M32 7a25 25 0 1 0 0 50 25 25 0 1 0 0-50Z M17 25c0-7 6-12 13-12M22 48c6 4 15 4 21-2',
 platinum:'M32 4 56 16v31L32 60 8 47V16Z M32 8v48M17 17l15 9 15-9M17 47l15-9 15 9',
 heartgold:'M32 54 9 32C-1 13 19 3 32 19 45 3 65 13 55 32Z M32 19v28m-12-13h24',
 soulsilver:'M49 9C24-1 2 18 10 40c9 25 41 20 48-2-16 10-36-2-35-20 9 5 15 2 26-9Z M13 48l-5 8m40-7 7 5',
 black:'M32 5 57 18v28L32 59 7 46V18Z M32 15 47 24v16L32 49 17 40V24Z M32 15v34',
 white:'M32 5 57 18v28L32 59 7 46V18Z M32 15 47 24v16L32 49 17 40V24Z M17 24l15 25 15-25',
 'black-2':'M32 5 57 18v28L32 59 7 46V18Z M21 24c2-11 23-10 23 0 0 6-17 12-21 18h23',
 'white-2':'M32 5 57 18v28L32 59 7 46V18Z M20 22c2-10 24-11 24 1 0 5-17 11-22 19h25M18 48h28',
 x:'M10 7 54 57M54 7 10 57M10 7h12m20 0h12M10 57h12m20 0h12',
 y:'M8 8 32 34 56 8M32 34v24M8 8h9m30 0h9',
 'omega-ruby':'M7 54h15v-9C3 30 12 6 32 6s29 24 10 39v9h15 M12 54v-6m40 6v-6',
 'alpha-sapphire':'M6 55 31 7l27 48M15 41h33M31 7l-9 34',
 sun:'M32 18a14 14 0 1 0 0 28 14 14 0 1 0 0-28Z M32 4v9m0 38v9M4 32h9m38 0h9M11 11l7 7m28 28 7 7m0-42-7 7M18 46l-7 7',
 moon:'M43 6A27 27 0 1 0 58 46 24 24 0 0 1 43 6Z',
 'ultra-sun':'M32 2 38 17 52 7 47 24 63 32 47 40 52 57 38 47 32 62 26 47 12 57 17 40 1 32 17 24 12 7 26 17Z M32 20a12 12 0 1 0 0 24 12 12 0 1 0 0-24Z',
 'ultra-moon':'M44 6A27 27 0 1 0 58 46 24 24 0 0 1 44 6Z M45 9l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z M12 21l-7-5m5 25-7 4',
 'lets-go-pikachu':'M14 24 7 5 25 17 32 15 39 17 57 5 50 24c14 20 1 31-18 31S0 44 14 24Z M20 38h.2m23.6 0h.2M27 46q5 4 10 0M8 44h7m34 0h7',
 'lets-go-eevee':'M17 24 8 3 28 18h8L56 3 47 24c14 15 3 27-15 27S3 39 17 24Z M22 36h.2m19.6 0h.2M27 43q5 4 10 0M15 51l8-4 9 10 9-10 8 4',
 sword:'M12 55 47 7 58 5 55 17 20 58M10 39l15 13m-15 3 7 5',
 shield:'M32 5 56 14v22c0 10-10 21-24 25C18 57 8 46 8 36V14Z M32 15v34M19 28h26',
 'brilliant-diamond':'M32 4 59 32 32 60 5 32Z M32 4l-9 28 9 28 9-28Z M5 32h54M53 6v12m-6-6h12',
 'shining-pearl':'M32 8a24 24 0 1 0 0 48 24 24 0 1 0 0-48Z M17 25c0-7 6-12 13-12M49 3v16m-8-8h16',
 'legends-arceus':'M32 4c-8 15-18 17-18 28s8 18 18 18 18-7 18-18S40 19 32 4Z M4 31h17m22 0h17M32 50v10m-14-4 14-10 14 10',
 scarlet:'M5 48 15 18l10 21 7-30 7 30 10-21 10 30Z M5 48h54M15 56h34',
 violet:'M32 4 58 18 48 49 32 60 16 49 6 18Z M20 21l12 25 12-25M32 4v12',
 'legends-za':'M8 9h48L10 55h46 M8 55 32 9 56 55M19 36h26'
}
export function GameEmblem({game}:{game:UiGame}){return <svg className="game-emblem" viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d={emblems[game.id]??'M12 12h40v40H12Z'}/></svg>}
const collections=[['1','Kanto · Geração I · Game Boy'],['2','Johto · Geração II · Game Boy Color'],['3','Hoenn e Kanto · Geração III · Game Boy Advance'],['4','Sinnoh e Johto · Geração IV · Nintendo DS'],['5','Unova · Geração V · Nintendo DS'],['6','Kalos e Hoenn · Geração VI · Nintendo 3DS'],['7','Alola e Kanto · Geração VII · 3DS / Switch'],['8','Galar, Sinnoh e Hisui · Geração VIII · Switch'],['9','Paldea e Kalos · Geração IX · Switch']]
export function GameCollectionSelect({value,onChange}:{value:string;onChange:(v:string)=>void}){return <label className="game-collection-select"><span>Explorar por coleção</span><select aria-label="Filtrar jogos por geração" value={value} onChange={e=>onChange(e.target.value)}><option value="">Todos os jogos</option>{collections.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
