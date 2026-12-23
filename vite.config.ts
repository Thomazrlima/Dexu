import { defineConfig } from 'vite'
import { auditDataset } from './src/domain/dataset'
import { availableGameIds,datasetForGame,datasetPath } from './src/data/game-datasets'

export default defineConfig({
 server:{host:'127.0.0.1'}, // Development only; never publish this server.
 plugins:[{
  name:'audited-game-catalogs',
  buildStart(){for(const id of availableGameIds) auditDataset(datasetForGame(id),id)},
  configureServer(server){
   server.middlewares.use('/datasets/available-games.json',(_request,response)=>{response.setHeader('Content-Type','application/json');response.end(JSON.stringify(availableGameIds))})
   for(const id of availableGameIds) server.middlewares.use(datasetPath(id),(_request,response)=>{
    response.setHeader('Content-Type','application/json; charset=utf-8')
    response.setHeader('Cache-Control','no-store')
    response.end(JSON.stringify(datasetForGame(id)))
   })
  },
  generateBundle(){this.emitFile({type:'asset',fileName:'datasets/available-games.json',source:JSON.stringify(availableGameIds)});for(const id of availableGameIds)this.emitFile({type:'asset',fileName:datasetPath(id).slice(1),source:JSON.stringify(datasetForGame(id))})},
 }]
})
