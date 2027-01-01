import {readFileSync,writeFileSync,copyFileSync,mkdirSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {version} from './build-releases.mjs';

export function buildEmbassy(label){
  const bin=process.env.ESBUILD_BINARY_PATH??(process.platform==='win32'?'node_modules/@esbuild/win32-'+process.arch+'/esbuild.exe':'node_modules/.bin/esbuild');
  const compiled=spawnSync(bin,['src/embassy.js','--bundle','--format=iife','--minify','--charset=utf8','--target=es2022','--alias:three=./vendor/three.module.min.js'],{encoding:'utf8',maxBuffer:12000000});
  if(compiled.status!==0)throw new Error(compiled.stderr||compiled.error);
  const html=readFileSync('src/embassy.html','utf8').replaceAll('__VERSION__',label)
    .replace('__SCRIPT__',()=>compiled.stdout.replace(/[ \t]+$/gm,'').replace(/<\/script/gi,'<\\/script'));
  mkdirSync('docs/embassy',{recursive:true});
  for(const dir of ['assets/embassy','data/embassy-coasts']){
    for(const f of readdirSync(dir))if(/\.(glb|json)$/.test(f))copyFileSync(dir+'/'+f,'docs/embassy/'+f);
  }
  copyFileSync('data/globe/low.webp','docs/embassy/low.webp');
  writeFileSync('docs/embassy.html',html);
  console.log('embassy',label,Buffer.byteLength(html));
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)buildEmbassy(version(JSON.parse(readFileSync('releases.json','utf8'))[0].at));
