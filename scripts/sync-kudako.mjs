// Run from the Uraga project root after generating north-land and north-detail.
// MLIT N03-2025 (JGD2011, simplified in west-coast.json), CC BY 4.0.
// https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html
// https://creativecommons.org/licenses/by/4.0/
// One outline only. Keep GSHHG (LGPL v3+) and the height grids separate.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {decodeLand}=await import(pathToFileURL(resolve('src/north-land.js')))
export const tile=33*360+132, lamp=[132.5642,33.9692]
export const decode=raw=>decodeLand('jp',raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
export const unpack=r=>Array.from({length:r.xy.length/2},(_,i)=>[r.xy[2*i],r.xy[2*i+1]])
export function inside(pts,[u,v]=lamp){
 let hit=false
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i],[a,b]=pts.at(i-1)
  if((v>y)!==(v>b)&&u<x+(v-y)*(a-x)/(b-y))hit=!hit
 }
 return hit
}
export function select(pts){
 const hits=pts.flatMap((r,i)=>inside(r)?[i]:[])
 assert.equal(hits.length,1,'The lamp must identify exactly one ring')
 const index=hits[0],ring=pts[index]
 assert(ring.every(([x,y])=>x>132.561&&x<132.567&&y>33.966&&y<33.973),'Unexpected island bounds')
 return {index,ring}
}
function encode(ring){
 const blob=Buffer.alloc(2+ring.length*4)
 blob.writeUInt16LE(ring.length)
 let k=2
 for(const dim of [0,1]){
  let previous=0
  for(const p of ring){
   const n=Math.round((p[dim]-(dim?33:132))*65535)
   assert(n>0&&n<65535)
   blob.writeUInt16LE((n-previous)&65535,k);k+=2
   previous=n
  }
 }
 return blob
}
export function syncKudako(input=readFileSync('assets/north/jp.gz'),coast=JSON.parse(readFileSync('data/west-coast.json'))){
 const before=gunzipSync(input),data=decode(before)
 const old=select(data.tiles.get(tile).rings.map(unpack)),source=select(coast.polygons)
 assert.equal(source.ring.length,18)
 assert(coast.credits.license==='https://creativecommons.org/licenses/by/4.0/')
 const from=encode(old.ring),to=encode(source.ring)
 const offset=before.indexOf(from)
 assert(offset>=0&&offset===before.lastIndexOf(from),'Ring bytes must be unique')
 const changed=!to.equals(from)
 if(changed)assert.equal(old.ring.length,11,'Unexpected prior ring')
 const raw=changed?Buffer.concat([before.subarray(0,offset),to,before.subarray(offset+from.length)]):before
 const after=changed?gzipSync(raw,{level:9}):input
 const next=select(decode(raw).tiles.get(tile).rings.map(unpack))
 assert.equal(next.index,old.index)
 assert(encode(next.ring).equals(to))
 return {input,before,old,source,next,raw,after,offset,changed}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const {after,old,next,changed}=syncKudako()
 writeFileSync(resolve('assets/north/jp.gz'),after)
 console.log({changed,from:old.ring.length,to:next.ring.length,bytes:after.length})
}
