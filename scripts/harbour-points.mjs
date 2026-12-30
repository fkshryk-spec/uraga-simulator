import {portNames,portAreas} from '../src/ports.js';
import {etajimaPorts} from '../src/etajima-ports.js';
import {bisanPorts} from '../src/bisan-ports.js';
import {unproject} from '../src/coordinates.js';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=id=>JSON.parse(fs.readFileSync('data/'+id+'.json'));
const rows=[];
function add(id,name,lon,lat,source,en=''){
 rows.push([id,name,+lon.toFixed(6),+lat.toFixed(6),source,en]);
}
for(const id of portNames){
 const d=read(id);
 const p=d.ports[0];
 add(id,portAreas[id].label[0].split('（')[0],p.lon,p.lat,'data/'+id+'.json',portAreas[id].label[1]);
}
for(const [key,ids] of Object.entries({blackFree:'odesa chornomorsk pivdennyi mykolaiv kherson izmail sevastopol yalta feodosiya kerch berdyansk mariupol constanta varna burgas istanbul samsun trabzon batumi poti novorossiysk sochi',cuba:'- - everglades mariel',cubaLoop:'- - cienfuegos santiago gerona',maizuru:'- maizuruEast',irago:'toba iragoPort morozaki kamishima',tsugaru:'- - oma wakinosawa kanita',tsushimaRun:'izuhara hitakatsu hakata',sadoRun:'ryotsu ogi',izuRun:'motomachi okada miike mikura',ogasawara:'futami',suez:'portsaid ismailia suezPort',blacksea:'- agigea - tomis',bosporus:'galata besiktas uskudar kadikoy',dardanelles:'canakkale eceabat lapseki gelibolu',aden:'adenPort - doraleh djiboutiOld',malacca:'- melaka pelepas tuas pasir',sunda:'merak bakauheni anyer bojonegara',hormuz:'khasab khorfakkan fujairah dibba saqr',dover:'doverPort calais',chaophraya:'prasamut bangkok',panama:'colon balboa',gibraltar:'algeciras tangermed',magellan:'arenas delgada azul chilota'})){
 const ps=read(key).ports;
 ids.split(' ').forEach((id,i)=>{if(id==='-')return;let {name,en,lon,lat}=ps[i];add(id,name.replace(/湾$|沖$/,'')+(/港|岸|突堤|桟橋|埠頭|ターミナル|ポート/.test(name)?'':'港'),lon,lat,'data/'+key+'.json',en)});
}
for(const [i,p] of etajimaPorts.entries()){const {lon,lat}=unproject(p);add('jetty'+i,['切串港・西沖','切串港・吹越','小用港','高田港','中町港','天応港','広島港・宇品','呉港・中央桟橋'][i],lon,lat,'src/etajima-ports.js',p.en)}
for(const [id,r] of Object.entries(bisanPorts))add(id,({mizushima:'水島港',tamashima:'水島港・玉島地区',okayama:'岡山港',uno:'宇野港',takamatsu:'高松港'})[id],...r.points.at(-1),'src/bisan-ports.js',id);
for(const p of read('places').filter(p=>p.ja.includes('港')))add(p.ja==='久里浜港'?'kurihama':'kanaya',p.ja,p.lon,p.lat,'data/places.json',p.en);
// A reference on the model shoreline in front of the cargo office.
// No assignment of a particular berth or Tokyo-wide WPI figures.
add('tatsumi','東京港・辰巳ふ頭',139.811883,35.640812,'data/coast.json','Tokyo · Tatsumi');
console.log(JSON.stringify(rows));
