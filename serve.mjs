import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('./docs/index.html',import.meta.url));
const history=readFileSync(new URL('./docs/changelog.html',import.meta.url));
const port=Number(process.env.PORT||4173);
createServer((req,res)=>{
  const route=req.url.split('?')[0];
  const asset=route.match(/^\/(?:uraga-simulator\/)?areas\/([a-z][a-z0-9-]*-[a-f0-9]{16}\.js)$/);
  if(asset){
    let payload;
    try{payload=readFileSync(new URL('./docs/areas/'+asset[1],import.meta.url));}
    catch{return res.writeHead(404).end();}
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public, max-age=31536000, immutable'});
    return res.end(payload);
  }
  const changelog=['/changelog.html','/uraga-simulator/changelog.html'].includes(route);
  if(!changelog&&!['/','/index.html','/uraga-simulator/','/uraga-simulator/index.html'].includes(route))return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(changelog?history:page);
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/uraga-simulator/'));
