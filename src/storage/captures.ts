import {games,isSpeciesAllowedByGame,requireGameId,type GameId} from '../domain/games'

/** Local-only progress; not a virtual Pokémon or an exported game save. */
export interface CaptureRecord {
  game:GameId
  speciesId:number
  formId?:string
  regular:boolean
  shiny:boolean
  updatedAt:string
}
export type CapturePatch={regular?:boolean;shiny?:boolean}
const DB='dexu-collection'
const STORE='captures'
interface StoredCapture extends CaptureRecord {formKey:string}
export function supportsShiny(game:GameId){return games[requireGameId(game)].generation>=2}
function validForm(formId:unknown):formId is string {return typeof formId==='string'&&/^[a-z0-9-]{1,80}$/.test(formId)}
function validRecord(value:unknown,game:GameId):value is StoredCapture {
 if(!value||typeof value!=='object')return false
 const v=value as Partial<StoredCapture>
 return v.game===game&&isSpeciesAllowedByGame(game,v.speciesId??0)&&typeof v.regular==='boolean'&&typeof v.shiny==='boolean'&&(!v.shiny||supportsShiny(game))&&typeof v.updatedAt==='string'&&Number.isFinite(Date.parse(v.updatedAt))&&v.formKey===(v.formId??'')&&(v.formId===undefined||validForm(v.formId))
}
function open():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB,1)
  r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains(STORE)){const s=db.createObjectStore(STORE,{keyPath:['game','speciesId','formKey']});s.createIndex('by-game','game')}}
  let settled=false
  r.onsuccess=()=>{if(settled){r.result.close();return}settled=true;r.result.onversionchange=()=>r.result.close();resolve(r.result)}
  r.onerror=()=>{settled=true;reject(r.error??new Error('Coleção local indisponível.'))}
  r.onblocked=()=>{settled=true;reject(new Error('Feche as outras abas que usam a coleção.'))}
 })
}
function publicRecord(value:StoredCapture):CaptureRecord{
 const {formKey:_,...record}=value;return record
}
export async function listCaptures(game:GameId):Promise<CaptureRecord[]>{
 requireGameId(game);const db=await open()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readonly')
  const req=tx.objectStore(STORE).index('by-game').getAll(game)
  let records:CaptureRecord[]=[]
  req.onsuccess=()=>{records=(req.result as unknown[]).filter((v):v is StoredCapture=>validRecord(v,game)).map(publicRecord)}
  tx.oncomplete=()=>{db.close();resolve(records)}
  tx.onabort=()=>{db.close();reject(tx.error??new Error('Não foi possível consultar a coleção.'))}
 })
}
export async function setCapture(game:GameId,speciesId:number,patch:CapturePatch,formId?:string):Promise<CaptureRecord>{
 requireGameId(game)
 if(!isSpeciesAllowedByGame(game,speciesId)||formId!==undefined&&!validForm(formId))throw new Error('Espécie ou forma inválida para este jogo.')
 if(!patch||typeof patch!=='object'||(patch.regular!==undefined&&typeof patch.regular!=='boolean')||(patch.shiny!==undefined&&typeof patch.shiny!=='boolean')||patch.shiny===true&&!supportsShiny(game))throw new Error('Marcação incompatível com este jogo.')
 const db=await open()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite'),s=tx.objectStore(STORE),formKey=formId??''
  const key:[GameId,number,string]=[game,speciesId,formKey]
  const req=s.get(key)
  let outcome:StoredCapture|undefined
  req.onsuccess=()=>{
   const prior=validRecord(req.result,game)?req.result as StoredCapture:null
   outcome={game,speciesId,...(formId?{formId}:{}),formKey,regular:patch.regular??prior?.regular??false,shiny:patch.shiny??prior?.shiny??false,updatedAt:new Date().toISOString()}
   if(outcome.regular||outcome.shiny)s.put(outcome)
   else s.delete(key)
  }
  tx.oncomplete=()=>{db.close();if(outcome)resolve(publicRecord(outcome));else reject(new Error('Marcação não gravada.'))}
  tx.onabort=()=>{db.close();reject(tx.error??new Error('Não foi possível gravar a coleção.'))}
 })
}
