import {useEffect,useState} from 'react'
import type {UiGame} from './ui-games'
interface Descriptions {sourceRevision:string;game:string;versionId:number;language:string;official:false;method:string;entries:Record<string,string>;sourceHashes?:Record<string,string>;unavailable?:number[]}
const cache=new Map<string,Descriptions>()
export function PokemonDescription({id,game}:{id:number;game:UiGame}){
 const [state,setState]=useState<{game:string;data:Descriptions|null;error:boolean}>({game:'',data:null,error:false})
 useEffect(()=>{const cached=cache.get(game.id);if(cached){setState({game:game.id,data:cached,error:false});return}const controller=new AbortController();setState({game:game.id,data:null,error:false})
  fetch('/datasets/descriptions/'+game.id+'.json',{signal:controller.signal}).then(async res=>{if(!res.ok)throw Error('Descrição indisponível');const data=await res.json() as Descriptions;if(data.game!==game.id||data.official!==false||data.language!=='pt-br'||!data.entries||typeof data.entries!=='object'||Array.isArray(data.entries)||Object.values(data.entries).some(entry=>typeof entry!=='string')||typeof data.sourceRevision!=='string'||!(/^[0-9a-f]{40}$/.test(data.sourceRevision))||(data.unavailable!==undefined&&(!Array.isArray(data.unavailable)||data.unavailable.some(id=>!Number.isInteger(id)))))throw Error('Registro inválido');return data}).then(data=>{if(!controller.signal.aborted){cache.set(game.id,data);setState({game:game.id,data,error:false})}}).catch(()=>{if(!controller.signal.aborted)setState({game:game.id,data:null,error:true})})
  return()=>controller.abort()
 },[game.id])
 const current=state.game===game.id?state:null
 const description=current?.data?.entries[String(id)]
 const sourceRevision=current?.data?.sourceRevision
 const sourceLink=sourceRevision?'https://github.com/PokeAPI/pokeapi/blob/'+sourceRevision+'/data/v2/csv/pokemon_species_flavor_text.csv':null
 const pending=current?.data?.unavailable?.includes(id)
 return <section className="pokemon-description"><header><h3>Descrição</h3><span>{game.name}</span></header>{description?<><p>{description}</p><small>Resumo adaptado automaticamente, não oficial.</small><a href={sourceLink!} target="_blank" rel="noreferrer">Fonte da versão ↗</a></>:current?.error||current?.data?<><p className="description-missing">{pending?'Resumo em preparação nesta versão.':'Descrição indisponível nesta versão.'}</p>{sourceLink&&<a href={sourceLink} target="_blank" rel="noreferrer">Fonte da versão ↗</a>}</>:<p role="status" className="description-missing">Carregando descrição…</p>}</section>
}
