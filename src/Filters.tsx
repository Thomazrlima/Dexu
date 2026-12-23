import {generationLabels} from './ui-games'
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
