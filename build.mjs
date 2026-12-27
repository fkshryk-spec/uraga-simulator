import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {bundleWithAreas} from './build-areas.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>readFileSync(p,'utf8');
const binary=process.env.ESBUILD_BINARY_PATH??(process.platform==='win32'?'node_modules/@esbuild/win32-'+process.arch+'/esbuild.exe':'node_modules/.bin/esbuild');
const run=bundleWithAreas((areaModule,roofModule)=>{
  const result=spawnSync(binary,['src/main.js','--bundle','--format=iife','--minify','--target=es2022',
    '--alias:#area-data='+areaModule,
    '--alias:#roof-data='+roofModule,
    '--alias:three=./vendor/three.module.min.js','--alias:uraga-traffic=./src/training-traffic.js',
    '--legal-comments=inline'],{encoding:'utf8',maxBuffer:64*1024*1024});
  if(result.status!==0)throw result.error||Error(result.stderr);
  return result;
});
const template=read('src/shell.html');
const css=name=>read('src/'+name+'.css').replace('../data/title-sea.webp',
  'data:image/webp;base64,'+readFileSync('data/title-sea.webp').toString('base64'));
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
writeFileSync('docs/index.html',html);
writeFileSync('docs/.nojekyll','');
console.log('docs/index.html',Buffer.byteLength(html),'bytes');
