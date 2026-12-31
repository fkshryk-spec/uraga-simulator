import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {airUrl,civilFixes} from './src/civil-adsb.js';
import {createIceCache} from './scripts/update-polar-weather.mjs';
const page=readFileSync(new URL('./docs/index.html',import.meta.url));
const history=readFileSync(new URL('./docs/changelog.html',import.meta.url));
const port=Number(process.env.PORT||4173);
const polarIce=createIceCache();
createServer((req,res)=>{
  const route=req.url.split('?')[0];
  const reading=route.match(/^\/(?:uraga-simulator\/)?(reading-extra\.json|atlas\/[a-zA-Z0-9-]+\.webp)$/);
  if(reading){
    const file=reading[1];
    let payload;
    try{payload=readFileSync(new URL('./docs/'+file,import.meta.url));}
    catch{return res.writeHead(404).end();}
    res.writeHead(200,{'Content-Type':file.endsWith('.json')?'application/json':'image/webp'});
    return res.end(payload);
  }
  if(route==='/api/polar-ice'){
    if(req.method!=='GET'||req.url!==route||req.headers['sec-fetch-site']!=='same-origin'||
       !['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return res.writeHead(403).end();
    polarIce().then(data=>{
      if(!data)return res.writeHead(503).end();
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    });
    return;
  }
  // Local development only. Static hosting has no server endpoint. The
  // request is constrained to the civil snapshot and never returns raw ADS-B.
  if(route==='/api/civil-flights'){
    if(req.method!=='GET'||req.headers['sec-fetch-site']!=='same-origin'||
      req.headers.host!=='127.0.0.1:'+port)return res.writeHead(403).end();
    const query=new URL(req.url,'http://127.0.0.1').searchParams;
    const lat=parseFloat(query.get('lat')),lon=parseFloat(query.get('lon'));
    if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180))return res.writeHead(400).end();
    fetch(airUrl(lat,lon),{signal:AbortSignal.timeout(7000),redirect:'error'})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(data=>{
        res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
        res.end(JSON.stringify({civil:civilFixes(data)}));
      }).catch(()=>res.writeHead(503).end());
    return;
  }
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
