import type { Team } from '../domain/team'

import { gameIds, requireGameId, type GameId } from '../domain/games'

export const teamDatabaseName=(game:GameId)=>'dexu-'+requireGameId(game)
const storeName = 'teams'

// Read persisted data as untrusted: an interrupted migration or invalid record must
// never stop the other saved teams from opening. Preserve the raw record in IndexedDB.
function isStoredTeam(value: unknown, game: GameId): value is Team {
  if (!value || typeof value !== 'object') return false
  const t = value as Partial<Team>
  const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v))
  const nonempty = (v: unknown) => typeof v === 'string' && v.trim().length > 0
  return t.gameVersion === game && typeof t.id === 'string' && /^[a-f0-9-]+$/.test(t.id)
    && nonempty(t.name) && date(t.createdAt) && date(t.updatedAt)
    && Number.isSafeInteger(t.revision) && (t.revision ?? -1) >= 0
    && nonempty(t.datasetVersion) && Array.isArray(t.members) && t.members.length <= 6
    && t.members.every(m => !!m && typeof m === 'object' && nonempty(m.id) && nonempty(m.variantId)
      && (m.abilityId === null || nonempty(m.abilityId))
      && Array.isArray(m.moveIds) && m.moveIds.length <= 4 && m.moveIds.every(nonempty))
}


export class TeamConflictError extends Error {
  constructor() {
    super('Este time foi alterado em outra aba. Sua edição local foi preservada.')
    this.name = 'TeamConflictError'
  }
}

function openDatabase(game:GameId): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(teamDatabaseName(game), 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB indisponível'))
    request.onblocked = () => reject(new Error('Banco local bloqueado por outra aba.'))
  })
}

export async function getTeam(id: string, game:GameId='soulsilver'): Promise<Team | undefined> {
  const db = await openDatabase(game)
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly')
    const request = tx.objectStore(storeName).get(id)
    request.onsuccess = () => {const team: unknown=request.result; if(team!==undefined&&!isStoredTeam(team,game)){reject(new Error('Registro de time inválido ou de outro jogo; os dados originais foram preservados.'));return}resolve(team as Team|undefined)}
    request.onerror = () => reject(request.error ?? new Error('Não foi possível abrir o Time.'))
    tx.oncomplete = () => db.close()
    tx.onabort = () => db.close()
  })
}

export async function listTeams(game:GameId='soulsilver'): Promise<Team[]> {
  const db = await openDatabase(game)
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly')
    const request = tx.objectStore(storeName).getAll()
    request.onsuccess = () => resolve((request.result as unknown[]).filter((t):t is Team=>isStoredTeam(t,game)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    request.onerror = () => reject(request.error ?? new Error('Não foi possível listar os Times.'))
    tx.oncomplete = () => db.close()
    tx.onabort = () => db.close()
  })
}

export async function saveTeam(team: Team): Promise<Team> {
  const game=requireGameId(team.gameVersion)
  if(!isStoredTeam(team,game))throw new Error('Registro de time inválido; nada foi gravado.')
  const db = await openDatabase(game)
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite')
    const store = tx.objectStore(storeName)
    let saved: Team | undefined
    let conflict = false
    const request = store.get(team.id)
    request.onsuccess = () => {
      const existing = request.result as Team | undefined
      if ((existing!==undefined&&!isStoredTeam(existing,game))||(existing?.revision ?? 0) !== team.revision) {
        conflict = true
        tx.abort()
        return
      }
      saved = { ...team, revision: team.revision + 1 }
      store.put(saved)
    }
    tx.oncomplete = () => {
      db.close()
      resolve(saved!)
    }
    tx.onabort = () => {
      db.close()
      reject(conflict ? new TeamConflictError() : new Error('A gravação falhou. Sua edição continua nesta aba.'))
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error ?? new Error('Não foi possível salvar o Time.'))
    }
  })
}

/** Global library aggregates records, never converts a team to another game. */
export async function listAllTeams():Promise<Team[]>{
 // Avoid opening empty databases for every newly registered, inactive title.
 let known:Set<string|undefined>|undefined
 if(typeof indexedDB.databases==='function'){try{known=new Set((await indexedDB.databases()).map(db=>db.name))}catch{/* browser blocks enumeration; preserve legacy traversal */}}
 const groups=await Promise.all(gameIds.filter(id=>!known||known.has(teamDatabaseName(id))).map(id=>listTeams(id)))
 return groups.flat().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))
}
