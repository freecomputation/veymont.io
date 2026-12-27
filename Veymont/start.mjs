import {createServer} from 'node:http'
import {Readable} from 'node:stream'
import {respond} from './portable.mjs'

const port=Number(process.env.PORT||8080)
if (!Number.isInteger(port)||port<1||port>65535) throw Error('Invalid port')
const host='127.0.0.1:'+port
const origin='http://'+host
createServer(async (req,res)=>{
  try {
    if(req.headers.host!==host||!req.url.startsWith('/')||req.url.startsWith('//')) return res.writeHead(403).end()
    const url=new URL(req.url,origin)
    if(url.origin!==origin)return res.writeHead(403).end()
    if(!['GET','HEAD','POST'].includes(req.method)) return res.writeHead(405).end()
    let body
    if(req.method==='POST') {
      if(req.headers.origin!==origin)return res.writeHead(403).end()
      const chunks=[]
      let size=0
      for await(const chunk of req) {
        if((size+=chunk.length)>512)return res.writeHead(413).end()
        chunks.push(chunk)
      }
      body=Buffer.concat(chunks)
    }
    const response=await respond(new Request(url,{method:req.method,headers:req.headers,body}),req.socket.remoteAddress)
    res.writeHead(response.status,Object.fromEntries(response.headers))
    if(!response.body)return res.end()
    Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res)
  } catch(error) {
    console.error(error.message)
    if(!res.headersSent)res.writeHead(500)
    res.end('Unable to open this page.')
  }
}).listen(port,'127.0.0.1',()=>console.log('Open '+origin+'/ in your browser. Press Ctrl+C to stop.'))
