import {useEffect,useRef,useState,type ReactNode} from 'react'

export function useMobileDetail(){
 const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width:760px)').matches)
 const [open,setOpen]=useState(false)
 useEffect(()=>{const query=window.matchMedia('(max-width:760px)');const update=()=>{setMobile(query.matches);setOpen(false)};query.addEventListener('change',update);return()=>query.removeEventListener('change',update)},[])
 return {mobile,open,show:()=>{if(mobile)setOpen(true)},close:()=>setOpen(false)}
}
export function PokemonDetailSurface({mobile,open,onClose,children}:{mobile:boolean;open:boolean;onClose:()=>void;children:ReactNode}){
 if(!mobile)return <>{children}</>
 if(!open)return null
 return <MobileDialog onClose={onClose}>{children}</MobileDialog>
}
function MobileDialog({onClose,children}:{onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const dialog=ref.current!;const origin=document.activeElement as HTMLElement|null;dialog.showModal();return()=>{dialog.close();origin?.focus({preventScroll:true})}},[])
 return <dialog className="pokemon-detail-dialog" ref={ref} aria-label="Ficha do Pokémon" onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.currentTarget===e.target)onClose()}}><div className="pokemon-detail-dialog-body"><button type="button" className="pokemon-detail-close" onClick={onClose} aria-label="Fechar ficha" autoFocus>×</button>{children}</div></dialog>
}
