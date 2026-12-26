import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('./docs/index.html',import.meta.url));
const port=Number(process.env.PORT||4173);
createServer((req,res)=>{
  const route=req.url.split('?')[0];
  if(!['/','/index.html','/uraga-simulator/','/uraga-simulator/index.html'].includes(route))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(page);
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/uraga-simulator/'));
