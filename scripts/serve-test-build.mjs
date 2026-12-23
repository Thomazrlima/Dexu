import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
// Test server serves the compiled production files, not Vite's in-memory catalogs.
// Listen only on loopback. No writes, directory browsing or network proxy.
const root=fileURLToPath(new URL('../dist/',import.meta.url))
const base=resolve(root)
const index=resolve(base,'index.html')
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon','.jpg':'image/jpeg'}
if(!statSync(index).isFile())throw Error('Build de teste indisponível. Execute npm run build.')
function file(path){try{return statSync(path).isFile()}catch{return false}}
createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method??'')){res.writeHead(405);res.end();return}
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{res.writeHead(400);res.end();return}
 const target=resolve(base,'.'+pathname)
 if(target!==base&&!target.startsWith(base+sep)){res.writeHead(403);res.end();return}
 const chosen=file(target)?target:(!extname(pathname)&&!pathname.startsWith('/datasets/')&&!pathname.startsWith('/sprites/')?index:null)
 if(!chosen){res.writeHead(404);res.end();return}
 const st=statSync(chosen);res.writeHead(200,{'Content-Type':mime[extname(chosen)]??'application/octet-stream','Content-Length':st.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
 if(req.method==='HEAD'){res.end();return}
 const stream=createReadStream(chosen);stream.on('error',()=>res.destroy());stream.pipe(res)
}).listen(4181,'127.0.0.1',()=>console.log('Dexu test build: http://127.0.0.1:4181'))
