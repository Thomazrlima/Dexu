import { defineConfig } from 'vite'
import {writeCatalogOutputs} from './scripts/write-build-catalogs.mjs'
import {writeSpriteCache} from './scripts/write-sprite-cache.mjs'
let outputRoot='.',outputDir='dist'
import { auditDataset } from './src/domain/dataset'
import { availableGameIds,datasetForGame,datasetPath } from './src/data/game-datasets'

export default defineConfig({
 server:{host:'127.0.0.1'}, // Development only; never publish this server.
 plugins:[{
  name:'audited-game-catalogs',
  configResolved(config){outputRoot=config.root;outputDir=config.build.outDir},
  configureServer(server){
   server.middlewares.use('/datasets/available-games.json',(_request,response)=>{response.setHeader('Content-Type','application/json');response.end(JSON.stringify(availableGameIds))})
   for(const id of availableGameIds) server.middlewares.use(datasetPath(id),(_request,response)=>{
    response.setHeader('Content-Type','application/json; charset=utf-8')
    response.setHeader('Cache-Control','no-store')
    response.end(JSON.stringify(datasetForGame(id)))
   })
  },
  writeBundle(){writeCatalogOutputs(outputRoot,outputDir,availableGameIds,id=>auditDataset(datasetForGame(id),id));writeSpriteCache(outputRoot,outputDir)},
 }]
})
