// One upstream request. The job publishes only the derived, anonymous civil
// records, or an explicit no-data marker. Never log the upstream payload.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {civilFixes,airUrl} from '../src/civil-adsb.js';
import {tokyoPoint,originCredit,odbl,refreshMs,usableTokyoFix} from '../src/tokyo-air.js';

const api=airUrl(tokyoPoint.lat,tokyoPoint.lon);
export async function collectAir({previous,clock=Date.now,request=globalThis.fetch}={}){
  const now=clock();
  if(previous?.schema==='tokyo-air-1'&&(previous.retryAt>now||
    Math.floor(previous.checkedAt/refreshMs)>=Math.floor(now/refreshMs)))return null;
  const result={schema:'tokyo-air-1',checkedAt:now,status:'unavailable',credit:originCredit,
    source:'https://www.adsb.lol/docs/open-data/api',license:odbl,modifications:'Tokyo Bay civil subset, identifiers removed, measurements rounded',civil:[]};
  const summary={received:0,admitted:0};
  try{
    const response=await request(api,{redirect:'error',signal:AbortSignal.timeout(12000)});
    summary.http=response.status;
    if(response.status===429){
      const header=response.headers.get('Retry-After')??'';
      const until=/^\d+$/.test(header)?now+Number(header)*1000:Date.parse(header);
      result.retryAt=Number.isFinite(until)&&until>now?until:now+86400000;
    }
    if(!response.ok)return {result,summary};
    const raw=await response.json();
    if(!Array.isArray(raw?.ac)||!Number.isFinite(raw.now))return {result,summary};
    const observedAt=Math.round(raw.now<1e11?raw.now*1000:raw.now);
    summary.received=raw.ac.length;
    summary.ageSeconds=Math.round((clock()-observedAt)/1000);
    if(summary.ageSeconds< -30||summary.ageSeconds>120)return {result,summary};
    const civil=civilFixes(raw,true).filter(usableTokyoFix).map(f=>({
      type:f.type,code:f.code,lat:+f.lat.toFixed(3),lon:+f.lon.toFixed(3),feet:Math.round(f.feet),
      knots:Math.round(f.knots),heading:Math.round(f.heading)%360,track:Math.round(f.track)%360,
      fpm:Math.round(f.fpm),age:f.age
    }));
    summary.admitted=civil.length;
    Object.assign(result,{observedAt,civil,status:civil.length?'ok':'empty'});
  }catch(error){
    summary.error=error?.name==='TimeoutError'?'timeout':'fetch failed';
  }
  return {result,summary};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [destination,path]=process.argv.slice(2);
  if(!destination)throw Error('Expected output path');
  const previous=path?JSON.parse(await readFile(path,'utf8')):undefined;
  const response=await collectAir({previous});
  if(!response)console.log('No request due in this interval');
  else{
    const {result,summary}=response;
    await writeFile(destination,JSON.stringify(result)+'\n',{flag:'wx'});
    console.log(JSON.stringify({status:result.status,...summary}));
  }
}

