import {readFileSync,writeFileSync,mkdirSync,readdirSync,unlinkSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {globeAreas} from './src/globe-areas.js';
import {vesselLodPacks} from './src/vessel-lod.js';
import {bundleWithAreas} from './build-areas.mjs';
import {packGeometry} from './build-meshopt.mjs';
import {lengthsPage} from './build-lengths.mjs';
import {prepareHistory,version,historyPage} from './build-releases.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>readFileSync(p,'utf8');
const records=prepareHistory(JSON.parse(read('releases.json')),process.argv.slice(2));
import {buildEmbassy} from './build-embassy.mjs';
const label=version(records[0].at);
buildEmbassy(label);
const lengthSources=lengthsPage(label);
const history=historyPage(read('src/changelog.html'),records);
const binary=process.env.ESBUILD_BINARY_PATH??(process.platform==='win32'?'node_modules/@esbuild/win32-'+process.arch+'/esbuild.exe':'node_modules/.bin/esbuild');
// One shared catalogue of optional coastline packs. Neither the viewer
// metadata nor the regional meshes are in the initial page.
const polarBodies=new Map();
const regionPacks=Object.fromEntries(['ne','nw','is','fk','cu','ak','uk','no','me','cn','sa','af','jp'].map(k=>[k,
  polarPack(k,'document.currentScript.areaData="'+readFileSync('assets/north/'+k+'.gz').toString('base64')+'";','northland')]));
// The observer, including its stylesheet and map decoder, is only fetched on demand.
const watch=spawnSync(binary,['src/observer.js','--bundle','--format=iife','--minify',
  '--define:WATCH_LAND='+JSON.stringify(regionPacks),
  '--target=es2022','--loader:.css=text'],{encoding:'utf8'});
if(watch.status!==0)throw watch.error||Error(watch.stderr);
// Keep scenario metadata in the optional pack, without bundling the Node chart loader.
watch.stdout='document.currentScript.atlas='+JSON.stringify(globeAreas)+';\n'+watch.stdout;
const hash=createHash('sha384').update(watch.stdout).digest();
const observer={file:'areas/observer-'+hash.toString('hex').slice(0,16)+'.js',integrity:'sha384-'+hash.toString('base64')};
// The coastal detail pack shares the renderer and its geometries. No second
// copy of three.js or third-party JavaScript is fetched from map providers.
const coast=spawnSync(binary,['src/port-scenery.js','--bundle','--format=cjs','--minify',
  '--external:three','--target=es2022'],{encoding:'utf8'});
if(coast.status!==0)throw coast.error||Error(coast.stderr);
const js='document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;\n'+
  coast.stdout+'\nreturn module.exports.coastal(ctx)};';
const digest=createHash('sha384').update(js).digest();
// Keep the local height field and harbour geometry out of the common pack.
const ha=spawnSync(binary,['src/havana.js','--bundle','--format=cjs','--minify','--target=es2022'],{encoding:'utf8'});
if(ha.status!==0)throw ha.error||Error(ha.stderr);
const harborCode='document.currentScript.areaData=function(ctx){const module={exports:{}};\n'+ha.stdout+'\nreturn module.exports.havana(ctx)};';
const digestHA=createHash('sha384').update(harborCode).digest();
const havana={file:'areas/havana-'+digestHA.toString('hex').slice(0,16)+'.js',integrity:'sha384-'+digestHA.toString('base64')};
const scenery={file:'areas/scenery-'+digest.toString('hex').slice(0,16)+'.js',integrity:'sha384-'+digest.toString('base64'),havana};
// Separate script packs also work in the offline file:// distribution.
function polarPack(name,body,family='polar'){
  const hash=createHash('sha384').update(body).digest();
  const file='areas/'+family+'-'+name+'-'+hash.toString('hex').slice(0,16)+'.js';
  polarBodies.set(file,body);
  return {file,integrity:'sha384-'+hash.toString('base64')};
}
function modelPack(name,family='polar',format='glb'){
  const bytes=readFileSync('assets/'+family+'/'+name+'.'+format);
  const data=(format==='glb'?gzipSync(packGeometry(bytes),{level:9}):bytes).toString('base64');
  return polarPack(name,'document.currentScript.areaData="'+data+'";',family);
}
function modelLoader(family,src,entry,assets){
  const result=spawnSync(binary,['src/'+src+'.js','--bundle','--format=cjs','--minify',
    '--external:three','--target=es2022','--loader:.css=text',...Object.entries(assets).map(([key,value])=>
      '--define:'+key+'='+JSON.stringify(value))],{encoding:'utf8',maxBuffer:8*1024*1024});
  if(result.status!==0)throw result.error||Error(result.stderr);
  const notice=family==='models'?'/*\n'+read('node_modules/meshoptimizer/LICENSE.md')+'\n*/\n':'';
  // Keep esbuild's short names (including "T") out of the loader's scope.
  return polarPack('scene',notice+'document.currentScript.areaData=function(T,ctx){const module={exports:{}},require=()=>T;\n(function(){\n'+
    result.stdout+'\n})();return module.exports.'+entry+'(T,ctx)};',family);
}
const runtime=modelLoader('models','model-runtime','modelRuntime',{NAV_FORM_GLB:{navigationTokyo:modelPack('tokyo-signals','surfaces'),navigation:modelPack('navigation','surfaces'),navigationWest:modelPack('navigation-west','surfaces'),navigationWorld:modelPack('navigation-world','surfaces')}, LAND_FORM_GLB:modelPack('landform','surfaces'), ICE_FORM_GLB:modelPack('iceform','surfaces'),MARINE_ATLAS:modelPack('marine','surfaces','webp')});
const ships=Object.fromEntries(readdirSync('assets/fleet').filter(n=>/^[a-z0-9-]+\.glb$/i.test(n)).sort().map(n=>{
  const key=n.slice(0,-4);return [key,modelPack(key,'fleet')];
}));
// Articulated school ships must keep the Blender hierarchy through decoding.
// Share the hashed file format, but never hand a bark to the single-mesh loader.
const cadets=Object.fromEntries(['cadetGinga','cadetSeiun','cadetNippon','cadetKaiwo','pinnace'].map(key=>[key,modelPack(key,'cadets')]));
ships.icebreaker=modelPack('icebreaker');
for(const key of ['harborTug36','airProp','airBusiness','airTurbo','airNarrow','airWide','airQuad','airHeli','traffic','deckair',...vesselLodPacks]){
  ships[key]=modelPack(key,'vehicles');
}
const fleet=modelLoader('fleet','fleet-model','fleetModel',{FLEET_GLB:ships});
const equipment=modelLoader('equipment','equipment-model','equipmentModel',{EQUIPMENT_GLB:modelPack('kit','equipment')});
const shibaura=modelLoader('shibaura','shibaura','shibauraModel',{SHIBAURA_GLB:modelPack('loop','shibaura')});
const tokyoWorks=modelLoader('tokyo-port','tokyo-works','tokyoWorks',{TOKYO_WORKS_GLB:modelPack('tokyo-port','shibaura')});
const tatsumi=modelLoader('tatsumi','tatsumi-scene','tatsumiModel',{TATSUMI_GLB:modelPack('quay','tatsumi')});
const isePorts=modelLoader('ise','ise-ports','isePorts',{ISE_GLB:{Toba:modelPack('ise-toba','harbor'),Irago:modelPack('ise-irago','harbor')}});
const ogata=modelLoader('ogata','ogata','ogata',{OGATA_GLB:modelPack('ogata','ogata')});
const atata=modelLoader('atata','atata','atata',{ATATA_GLB:modelPack('atata','atata')});
const shodoPorts=modelLoader('shodo','shodo-ports','shodoPorts',{
  SHODO_GLB:Object.fromEntries(['tonosho','ikeda','sakate','fukuda'].map(k=>[k,modelPack(k,'shodo')]))
});
const shodoSights=modelLoader('shodoSights','shodo-sights','shodoSights',{SHODO_SIGHTS_GLB:modelPack('sights','shodosights')});
const nagoya=modelLoader('nagoya','irago-waterfront','nagoyaModel',{
  NAGOYA_GLB:modelPack('harbor','nagoya'),
  NAGOYA_YARDS:Object.fromEntries(Object.keys(JSON.parse(read('assets/nagoya/sites.json'))).map(key=>[key,modelPack(key,'nagoya')]))
});
const osakaGLB=modelPack('osaka','harbor');
const osaka=modelLoader('osaka','osaka-landmarks','osakaModel',{OSAKA_GLB:osakaGLB});
const ferryPorts=JSON.parse(read('assets/ryukyu/ports.json'));
const ryukyuHarbors=modelLoader('ryukyu','ryukyu-harbor','ryukyuHarbors',{
  RYUKYU_GLB:{yoshinobu:modelPack('yoshinobu','ryukyu'),yoshinobuDem:modelPack('yoshinobu-dem','ryukyu','gz'),
      ...Object.fromEntries(ferryPorts.map(({key})=>[key,modelPack(key,'ryukyu')])),
    inobe:modelPack('inobe','ryukyu'),chabana:modelPack('chabana','ryukyu'),nishi:modelPack('nishi','ryukyu'),minami:modelPack('minami','ryukyu'),
    sakuraPorts:modelPack('sakura-ports','harbor'),sakuraNature:modelPack('sakura-nature','ryukyu'),sakuraDem:modelPack('sakura-dem','ryukyu','gz')}
});
const polar=modelLoader('polar','polar-scene','polarScene',{POLAR_SHIP:modelPack('icebreaker'),POLAR_BASE:modelPack('syowa')});
const crew=modelLoader('crew','crew-model','crewModel',{CREW_GLB:modelPack('mooring','crew')});
const pierGLB=modelPack('pier','harbor');
const fittingsGLB=modelPack('fittings','crew');
const hoseGLB=modelPack('bunker','crew');
const raftGLB=modelPack('raft','harbor');
const harborKit=modelLoader('harbor','harbor-kit','harborKit',{HARBOR_GLB:modelPack('kit','harbor'),
  URAGA_GLB:modelPack('uraga','harbor'),HARBOR_TEXTURE:modelPack('materials','harbor','webp')});
const north=modelLoader('north','north','openNorth',{
  PIER_GLB:pierGLB, MOORING_GLB:fittingsGLB,
  RAFT_GLB:raftGLB,
  OSAKA_GLB:osakaGLB,
  SUPPLY_GLB:modelPack('supply','harbor'),
  BRITAIN_GLB:modelPack('britain','harbor'),
  COASTAL_GLB:modelPack('coastal','harbor'),
  MURORAN_GLB:modelPack('muroran','muroran'),
  TOMAWEST_GLB:modelPack('west','tomakomai'),
  TOMAEAST_GLB:modelPack('east','tomakomai'),
  ATLANTIC_GLB:modelPack('atlantic','harbor'),
  WIND_LNG_MODEL:modelPack('wind-lng'),
  BREAKER_MODEL:modelPack('icebreaker'),
  RED_SEA_RELIEF:polarPack('red-sea','document.currentScript.areaData="'+readFileSync('data/red-sea.bin.gz').toString('base64')+'";','north'),
  STRAIT_RELIEF:polarPack('relief','document.currentScript.areaData="'+readFileSync('data/musandam.bin.gz').toString('base64')+'";','north'),
  NORTH_LAND:regionPacks
});
// Independent, versioned packs. No chart downloads until the chart is opened.
const chartIndex={},chartBodies=new Map();
for(const kind of ['depth','details']){
  const dir='data/chart-'+kind;
  if(!existsSync(dir))continue;
  for(const name of readdirSync(dir).filter(s=>/^[a-z][\da-z-]*\.json$/i.test(s))){
    const body='document.currentScript.areaData='+JSON.stringify(JSON.parse(read(dir+'/'+name)))+';';
    const sum=createHash('sha384').update(body).digest();
    const file='areas/chart-'+kind+'-'+sum.toString('hex').slice(0,16)+'.js';
    chartBodies.set(file,body);
    chartIndex[kind+'/'+name.slice(0,-5)]={file,integrity:'sha384-'+sum.toString('base64')};
  }
}
const run=bundleWithAreas((areaModule,roofModule,masks)=>{
  const result=spawnSync(binary,['src/main.js','--bundle','--format=iife','--minify','--charset=utf8','--target=es2022',
    '--define:OBSERVER_PACK='+JSON.stringify(observer),'--define:NORTH_PACK='+JSON.stringify(north),'--define:OGATA_PACK='+JSON.stringify(ogata),'--define:ATATA_PACK='+JSON.stringify(atata),
    '--define:FISHERY_PACK='+JSON.stringify(modelLoader('fisheries','fishery-layer','fisheryLayer',{})),'--define:SHODO_PORTS='+JSON.stringify(shodoPorts),'--define:SHODO_SIGHTS='+JSON.stringify(shodoSights),'--define:NAGOYA_PACK='+JSON.stringify(nagoya),'--alias:#area-data='+areaModule,
    '--define:POLAR_PACK='+JSON.stringify(polar),'--define:YARD_MASKS='+JSON.stringify(masks),
    '--define:SITE_FORM_GLB='+JSON.stringify(Object.fromEntries(['kanmon','kure','tokyo','yokohama','chiba','uraga','haneda','gantry'].map(k=>[k,modelPack(k+'-scenes','surfaces')]))),
    '--define:ARIAKE_GLB='+JSON.stringify(modelPack('ariake','harbor')),
    '--define:ONDO_GLB='+JSON.stringify(modelPack('ondo','harbor')),
    '--define:AIS_WHITE_GLB='+JSON.stringify(modelPack('ais-white','harbor')),
    '--define:RESCUE_GLB='+JSON.stringify(modelPack('rescue','crew')),
    ...['FUNA_GLB:funako','OPPA_GLB:oppama','YOSHI_GLB:yoshikura','TENDER_GLB:tender'].map(pair=>{
      const [key,file]=pair.split(':');return '--define:'+key+'='+JSON.stringify(modelPack(file,'harbor'));
    }),
    '--define:VERNY_GLB='+JSON.stringify(modelPack('verny','harbor')),'--define:YARD_GLB='+JSON.stringify(modelPack('service-yard','harbor')),
    '--define:WINTER_WOOD_GLB='+JSON.stringify(modelPack('visit-wood','harbor')),
    '--define:WINTER_BUILDINGS_GLB='+JSON.stringify(modelPack('visit-buildings','harbor')),
    '--define:SHORE_EDGES_GLB='+JSON.stringify(modelPack('visit-edges','harbor')),
    '--define:WINTER_OPV_GLB='+JSON.stringify(ships.opv90),
    '--define:WINTER_FLEET_GLB='+JSON.stringify(modelPack('visit-fleet','harbor')),
    '--define:WINTER_LAUNCH_GLB='+JSON.stringify(modelPack('visit-launch','harbor')),
    '--define:WINTER_QUAY_GLB='+JSON.stringify(modelPack('visit-quay','harbor')),
    '--define:WINTER_STERN_GLB='+JSON.stringify(modelPack('visit-stern','harbor')),
    '--define:WINTER_TOOLS_GLB='+JSON.stringify(modelPack('winter-tools','harbor')),
    '--define:VISITOR_LANDING_GLB='+JSON.stringify(modelPack('visitor-landing','harbor')),
    '--define:LANDING_FACADE_GLB='+JSON.stringify(modelPack('landing-facade','harbor')),
    '--define:CIVIL_SARU_GLB='+JSON.stringify(modelPack('civil-saru','harbor')),
    '--define:CIVIL_RUN_GLB='+JSON.stringify(modelPack('civil-run','harbor')),
    '--define:MARTIS_CAPE_GLB='+JSON.stringify(modelPack('martis-cape','harbor')),
    '--define:MARTIS_CIVIC_GLB='+JSON.stringify(modelPack('martis-civic','harbor')),
    '--define:PIER_GLB='+JSON.stringify(pierGLB),'--define:HOSE_GLB='+JSON.stringify(hoseGLB),'--define:MOORING_GLB='+JSON.stringify(fittingsGLB),
    '--define:CREW_PACK='+JSON.stringify(crew),'--define:HARBOR_PACK='+JSON.stringify(harborKit),
    '--define:RAFT_GLB='+JSON.stringify(raftGLB),
    '--define:MODEL_RUNTIME='+JSON.stringify(runtime),'--define:FLEET_PACK='+JSON.stringify(fleet),
    '--define:CADET_GLB='+JSON.stringify(cadets),
    '--define:EQUIPMENT_PACK='+JSON.stringify(equipment),
    '--define:SHIBAURA_PACK='+JSON.stringify(shibaura),
    '--define:TOKYO_WORKS_PACK='+JSON.stringify(tokyoWorks),
    '--define:TATSUMI_PACK='+JSON.stringify(tatsumi),
    '--define:OSAKA_PACK='+JSON.stringify(osaka),
    '--define:ISE_PORTS='+JSON.stringify(isePorts),
    '--define:RYUKYU_HARBORS='+JSON.stringify(ryukyuHarbors),
    '--define:SCENERY_PACK='+JSON.stringify(scenery),'--define:CHART_PACKS='+JSON.stringify(chartIndex),'--alias:#roof-data='+roofModule,
    '--alias:three=./vendor/three.module.min.js','--alias:uraga-traffic=./src/training-traffic.js',
    '--legal-comments=inline'],{encoding:'utf8',maxBuffer:64*1024*1024});
  if(result.status!==0)throw result.error||Error(result.stderr);
  return result;
});
// The first card is inline and can paint before the main CSS and simulation.
const allReadings=JSON.parse(read('data/reading.json'));
const firstReadings=JSON.stringify(allReadings.filter(row=>!row.extra));
const moreReadings=JSON.stringify(allReadings.filter(row=>row.extra));
const extraHash=createHash('sha256').update(moreReadings).digest('hex').slice(0,16);
if(gzipSync(firstReadings).length>10240)throw Error('Move supplementary cards out of the initial set');
const boot=spawnSync(binary,['--bundle','--format=iife','--minify','--charset=utf8','--target=es2022',
  '--sourcefile=reading-boot.js','--define:OPTIONAL_READINGS='+JSON.stringify('reading-extra.json?v='+extraHash)],
  {input:read('src/reading-boot.js').replace("from './reading-deck.js'","from './src/reading-deck.js'")
    .replace('FIRST_READINGS',()=>firstReadings),encoding:'utf8'});
if(boot.status!==0)throw boot.error||Error(boot.stderr);
const template=read('src/shell.html').replaceAll('__VERSION__',label)
  .replace('<!-- READING_BOOT -->',()=>'<script>'+boot.stdout.replace(/<\/script/gi,'<\\/script')+'</script>');
const css=name=>{
  const out=spawnSync(binary,['--loader=css','--minify','--target=es2022','--legal-comments=inline'],
    {input:read('src/'+name+'.css'),encoding:'utf8'});
  if(out.status!==0)throw out.error||Error(out.stderr);
  return out.stdout.replace('../data/title-sea.webp',()=>
    'data:image/webp;base64,'+readFileSync('data/title-sea.webp').toString('base64'));
};
const html=template.replace(/<link rel="stylesheet" href="\/src\/([\w-]+)\.css">/g,
  (_,name)=>'<style>'+css(name)+'</style>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>
    '<!--\nOriginal program code only (excludes third-party code, names, logos, data and images)\n'+
    read('LICENSE')+'\nThree.js\n'+read('THREE-LICENSE.txt')+'-->\n<script>'+
    run.stdout.replace(/<\/script/gi,'<\\/script')+'</script>');
for(const required of ['data-edition="public"','connect-src https://ais.openwaters.io','https://ais.openwaters.io/v1/vessels?bbox=',
   'Data: AISHub contributors','<script>','data:image/webp;base64,','実航海には使用不可'])
  if(!html.includes(required))throw Error('Missing release asset or notice: '+required);
if(/personal-traffic|ais-snapshot|<script[^>]+\bsrc=|<link[^>]+\/src\/|[?&]api_?key=|(?:[A-Z]:[\\/]|file:\/{3})Users[\\/]/i.test(html))
  throw Error('Unexpected non-public input or external script');
mkdirSync('docs',{recursive:true});
mkdirSync('docs/atlas',{recursive:true});
mkdirSync('docs/audio',{recursive:true});
for(const phase of ['hull','flight','landing']){
  const file='audio/foil-'+phase+'.mp3';
  writeFileSync('docs/'+file,readFileSync('assets/'+file));
}
for(const name of JSON.parse(read('data/atlas-photos.json'))){
  if(!/^[a-zA-Z0-9-]+$/.test(name))throw Error('Unexpected atlas asset');
  writeFileSync('docs/atlas/'+name+'.webp',readFileSync('assets/atlas/'+name+'.webp'));
}
writeFileSync('docs/changelog.html',history);
writeFileSync('docs/guide-tides.json',readFileSync('data/tide.json'));
writeFileSync('docs/islands-jp.json',readFileSync('data/islands-jp.json'));
writeFileSync('docs/island-names-osm.json',readFileSync('data/island-names-osm.json'));
writeFileSync('docs/port-atlas.json',readFileSync('data/port-atlas.json'));
writeFileSync('docs/reading-extra.json',moreReadings);
writeFileSync('docs/index.html',html);
writeFileSync('docs/.nojekyll','');
writeFileSync('docs/'+observer.file,watch.stdout);
writeFileSync('docs/'+scenery.file,js);
for(const [name,body] of polarBodies)writeFileSync('docs/'+name,body);
for(const file of readdirSync('docs/areas'))
  if(/^(polar-(icebreaker|syowa|scene|wind-lng)|crew-(scene|rescue|mooring|fittings|bunker)|vehicles-[a-zA-Z0-9-]+|ise-scene|harbor-(visit-(fleet|launch|quay|stern)|winter-tools|ise-toba|ise-irago|scene|sakura-ports|ais-white|funako|oppama|yoshikura|tender|verny|service-yard|ariake|ondo|pier|kit|materials|atlantic|coastal|osaka|supply|britain|uraga)|models-scene|surfaces-((tokyo|kanmon|kure|yokohama|chiba|uraga|haneda|gantry)-scenes|marine|navigation(-west|-world)?|landform|iceform)|fleet-[a-zA-Z0-9-]+|cadets-[a-zA-Z0-9-]+|equipment-(kit|scene)|shibaura-(loop|scene|tokyo-port)|tokyo-port-scene|tatsumi-(quay|scene)|ryukyu-(scene|yoshinobu|yoshinobu-dem|sakura-dem|sakura-nature|kagoshima|naze|kametoku|wadomari|yoron|motobu|naha))-[a-f0-9]{16}\.js$/.test(file)&&!polarBodies.has('areas/'+file))unlinkSync('docs/areas/'+file);
writeFileSync('docs/'+havana.file,harborCode);
for(const file of readdirSync('docs/areas'))
  if(/^(northland-(ne|nw|is|fk|cu|ak|uk|no|me|jp|af|sa|cn)|north-(scene|relief|red-sea)|fisheries-scene|atata-(scene|atata)|ogata-(scene|ogata)|shodoSights-scene|shodosights-sights|shodo-(scene|tonosho|ikeda|sakate|fukuda)|nagoya-(harbor|scene|sorami|kinjo|ncb|tcb|garden))-[a-f0-9]{16}\.js$/.test(file)&&!polarBodies.has('areas/'+file))unlinkSync('docs/areas/'+file);
for(const [file,body] of chartBodies)writeFileSync('docs/'+file,body);
for(const file of readdirSync('docs/areas'))
  if(/^chart-(depth|details)-[a-f0-9]{16}\.js$/.test(file)&&!chartBodies.has('areas/'+file))unlinkSync('docs/areas/'+file);
for(const name of readdirSync('docs/areas'))
  if(/^havana-[a-f0-9]{16}\.js$/.test(name)&&'areas/'+name!==havana.file)unlinkSync('docs/areas/'+name);
for(const name of readdirSync('docs/areas'))
  if(/^scenery-[a-f0-9]{16}\.js$/.test(name)&&'areas/'+name!==scenery.file)unlinkSync('docs/areas/'+name);
for(const name of readdirSync('docs/areas'))
  if(/^observer-[a-f0-9]{16}\.js$/.test(name)&&'areas/'+name!==observer.file)unlinkSync('docs/areas/'+name);
writeFileSync('docs/ship-lengths.html',lengthSources);
if(process.argv[2]==='--release')writeFileSync('releases.json',JSON.stringify(records,null,2)+'\n');
console.log(label,'docs/index.html',Buffer.byteLength(html),'bytes');
// An unavailable optional guide must not prevent a simulator release.
try{
  writeFileSync('docs/portal-version.json',JSON.stringify({at:records[0].at,version:label})+'\n');
  const {buildPortal}=await import('./build-portal.mjs');
  console.log('portal',await buildPortal(records));
}catch(error){
  console.warn('Portal not refreshed:',error.message);
  const warning=label+' / '+records[0].at+' JST — 説明書を更新できませんでした。選べる海域と船は本体で確認してください。実航海には使えません。';
  try{
    mkdirSync('docs/ai',{recursive:true});
    for(const key of ['play','japan','world','ships','groups','updates','sources','library'])
      writeFileSync('docs/ai/'+key+'.txt',warning+'\n');
    writeFileSync('docs/llms.txt',warning+'\nhttps://uraga-sim-dev.github.io/uraga-simulator/\n');
    writeFileSync('docs/portal.html','<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>浦賀水道シミュレーター</title><h1>浦賀水道シミュレーター</h1><p>'+warning+'</p><a href="index.html">遊ぶ</a></html>\n');
  }catch(writeError){console.warn('Guide not writable:',writeError.message)}
}
