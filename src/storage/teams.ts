import type { Team } from '../domain/team'

import { gameIds, requireGameId, type GameId } from '../domain/games'

export const teamDatabaseName=(game:GameId)=>'dexu-'+requireGameId(game)
const storeName = 'teams'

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
    request.onsuccess = () => {const team=request.result as Team|undefined; if(team&&team.gameVersion!==game){reject(new Error('Time pertence a outro jogo.'));return}resolve(team)}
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
    request.onsuccess = () => resolve((request.result as Team[]).filter(t=>t.gameVersion===game).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    request.onerror = () => reject(request.error ?? new Error('Não foi possível listar os Times.'))
    tx.oncomplete = () => db.close()
    tx.onabort = () => db.close()
  })
}

export async function saveTeam(team: Team): Promise<Team> {
  const game=requireGameId(team.gameVersion)
  const db = await openDatabase(game)
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite')
    const store = tx.objectStore(storeName)
    let saved: Team | undefined
    let conflict = false
    const request = store.get(team.id)
    request.onsuccess = () => {
      const existing = request.result as Team | undefined
      if ((existing&&existing.gameVersion!==game)||(existing?.revision ?? 0) !== team.revision) {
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
