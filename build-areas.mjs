import {createHash} from 'node:crypto';
import {roofManifest} from './build-roofs.mjs';
import {worldNames} from './src/world.js';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync,unlinkSync,rmdirSync} from 'node:fs';

const load=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'));
function separate(rows,western){
  const local=[],other=[];
  for(const row of rows)(western(row)?other:local).push(row);
  return [local,other];
}

// All western passages share a continuous collision coastline and a common
// bathymetric grid. Port imagery and detailed meshes are independent.
export function splitAreas(){
  const {bounds,...westCoast}=load('west-coast');
  const {grids,...depth}=load('depth'),{stations,...tide}=load('tide');
  const [tokyoGrid,westGrid]=separate(grids,g=>g.name==='west');
  const byLongitude=rows=>separate(rows,p=>p.lon<136);
  const [tokyoStations,westStations]=byLongitude(stations);
  const [hourly,westHourly]=byLongitude(load('weather-day'));
  const [anchorages,westAnchors]=byLongitude(load('anchorages'));
  const initial={
    depth:{...depth,grids:tokyoGrid},tide:{...tide,stations:tokyoStations},hourly,anchorages,
    westCoast:{bounds},westMarks:[],setoSurvey:{},kanmonTransits:[],westWeather:[],westBuildings:{}
  };
  const survey=load('light-survey');
  const packs={west:{
    westCoast,westBuildings:{roofs:load('west-buildings').roofs.filter(([,x,z])=>
      x===-801178&&z===143561||x===-801492&&z===143809)},westWeather:load('west-weather'),
    westMarks:[...load('west-marks'),...survey.west],setoSurvey:load('seto-fairways'),kanmonTransits:load('kanmon-transits'),
    'depth.grids':westGrid,'tide.stations':westStations,hourly:westHourly,anchorages:westAnchors
  }};
  for(const port of ['kanmon','kure']){
    const {samples,photo,...geometry}=load(port+'-terrain');
    initial[port+'Terrain']=geometry;
    initial[port+'City']={};
    packs[port]={[port+'Terrain']:{samples,photo},[port+'City']:{landmarks:load(port+'-city').landmarks}};
  }
  initial.world={};
  const files=readdirSync('data');
  for(const id of worldNames){
    if(!files.includes(id+'.json'))continue;
    const {bounds,...chart}=load(id);
    if(id==='ryukyu'){
      const extra=load('sakura-coast');
      Object.assign(chart,load('ryukyu-aids'),{buildings:load('ryukyu-roofs').concat(extra.buildings),sakuraRoads:extra.roads,sakuraTrees:extra.trees});
    }
    if(survey[id]?.length)chart.survey=survey[id];
    initial.world[id]={bounds};
    packs[id]={['world.'+id]:chart};
  }
  packs.kure.kureCity.ondo=load('ondo-shore');
  return {initial,packs};
}

// A data-only classic script also works when a downloaded docs/ directory
// is opened via file:. Keep its payload on the requesting element only.
export function packFile(id,payload){
  const body='document.currentScript.areaData='+JSON.stringify(payload)+';\n';
  const hash=createHash('sha384').update(body).digest();
  return {body,file:id+'-'+hash.toString('hex').slice(0,16)+'.js',integrity:'sha384-'+hash.toString('base64')};
}

export function bundleWithAreas(bundle){
  const {initial,packs}=splitAreas();
  const manifest={},artifacts=new Map();
  for(const [id,data] of Object.entries(packs)){
    const {file,integrity,body}=packFile(id,data);
    manifest[id]={file:'areas/'+file,integrity};
    artifacts.set(file,body);
  }
  for(const name of ['low','lights','high']){
    const uri='data:image/webp;base64,'+readFileSync('data/globe/'+name+'.webp').toString('base64');
    const {file,integrity,body}=packFile('earth'+name,uri);
    manifest['earth'+name]={file:'areas/'+file,integrity};
    artifacts.set(file,body);
  }
  // A separate payload keeps the extra orthophoto out of the launch page.
  const ortho=packFile('uragaphoto',load('uraga-photo'));
  manifest.uragaphoto={file:'areas/'+ortho.file,integrity:ortho.integrity};
  artifacts.set(ortho.file,ortho.body);
  const {photo,small,...area}=load('yokosuka-photo');
  for(const [name,image] of [['yokophoto',photo],['yokolite',small]]){
    const pack=packFile(name,{...area,photo:image});
    manifest[name]={file:'areas/'+pack.file,integrity:pack.integrity};
    artifacts.set(pack.file,pack.body);
  }
  const inner=packFile('bayphoto',load('bay-photo'));
  manifest.bayphoto={file:'areas/'+inner.file,integrity:inner.integrity};
  artifacts.set(inner.file,inner.body);
  const cover=packFile('baysurface',load('bay-surfaces'));
  manifest.baysurface={file:'areas/'+cover.file,integrity:cover.integrity};
  artifacts.set(cover.file,cover.body);
  const surface=packFile('ariake',load('ariake-ground'));
  manifest.ariake={file:'areas/'+surface.file,integrity:surface.integrity};
  artifacts.set(surface.file,surface.body);
  const masks={};
  const tiles=roofManifest(data=>{
    const {file,integrity,body}=packFile('roof',data);
    artifacts.set(file,body);
    return {file:'areas/'+file,integrity};
  },masks);
  const temp=mkdtempSync('.area-build-'),modulePath='./'+temp+'/data.mjs',roofModule='./'+temp+'/roofs.mjs';
  try{
    writeFileSync(roofModule,'const tiles='+JSON.stringify(tiles)+'; export const tilesFor=id=>tiles[id];');
    writeFileSync(modulePath,Object.entries({...initial,areaPacks:manifest})
      .map(([name,value])=>'export const '+name+'='+JSON.stringify(value)+';').join('\n'));
    const result=bundle(modulePath,roofModule,masks);
    mkdirSync('docs/areas',{recursive:true});
    for(const [file,data] of artifacts){
      writeFileSync('docs/areas/'+file,data);
      if(!file.startsWith('roof-'))console.log(file,Buffer.byteLength(data),'bytes');
    }
    for(const file of readdirSync('docs/areas')){
      if(['west','kanmon','kure','roof','uragaphoto','yokophoto','yokolite','bayphoto','baysurface',...worldNames].includes(file.split('-')[0])&&/-[a-f0-9]{16}\.js$/.test(file)&&!artifacts.has(file))unlinkSync('docs/areas/'+file);
    }
    return result;
  }finally{
    unlinkSync(modulePath);unlinkSync(roofModule);
    rmdirSync(temp);
  }
}
