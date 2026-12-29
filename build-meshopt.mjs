import {MeshoptEncoder as encoder, MeshoptDecoder as decoder} from 'meshoptimizer';
await Promise.all([encoder.ready,decoder.ready]);

// Blender exports a single embedded buffer. Preserve all coordinates, labels,
// pivots and colours, including the original index order. No quantisation or
// triangle reordering: some moving components refer to exact vertex indices.
const ext='EXT_meshopt_compression';
const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const pad=n=>(4-(n%4))%4;
export function packGeometry(glb){
  if(glb.toString('ascii',0,4)!=='glTF'||glb.readUInt32LE(4)!==2||glb.readUInt32LE(8)!==glb.length)throw Error('Invalid GLB');
  const end=20+glb.readUInt32LE(12),doc=JSON.parse(glb.toString('utf8',20,end));
  if(doc.buffers.length!==1||doc.buffers[0].uri||doc.extensionsUsed?.includes(ext)||
    glb.readUInt32LE(end+4)!==0x004e4942)throw Error('Expected one embedded Blender buffer');
  const bin=glb.subarray(end+8);
  const parts=[];
  let length=0;
  function append(data){
    const location={buffer:0,byteOffset:length,byteLength:data.length};
    const n=pad(data.length);
    parts.push(data,Buffer.alloc(n));
    length+=data.length+n;
    return location;
  }
  for(const [i,v] of doc.bufferViews.entries()){
    const a=doc.accessors.find(a=>a.bufferView===i);
    const offset=v.byteOffset??0,raw=bin.subarray(offset,offset+v.byteLength);
    if(!a){Object.assign(v,append(raw));continue;}
    const stride=v.byteStride??(bytes[a.componentType]*components[a.type]);
    const count=v.byteLength/stride;
    const mode=v.target===34963?'INDICES':'ATTRIBUTES';
    if(!Number.isInteger(count)||count<1||raw.length!==v.byteLength)throw Error('Invalid GLB view '+i);
    const packed=encoder.encodeGltfBuffer(raw,count,stride,mode);
    const check=Buffer.alloc(raw.length);
    decoder.decodeGltfBuffer(check,count,stride,packed,mode);
    if(!check.equals(raw))throw Error('Meshopt roundtrip failed for view '+i);
    v.buffer=1;
    v.extensions={...v.extensions,[ext]:{...append(packed),byteStride:stride,count,mode}};
  }
  doc.buffers=[{byteLength:length},{byteLength:bin.length,extensions:{[ext]:{fallback:true}}}];
  doc.extensionsUsed=[...(doc.extensionsUsed??[]),ext];
  doc.extensionsRequired=[...(doc.extensionsRequired??[]),ext];
  const json=Buffer.from(JSON.stringify(doc)),n=pad(json.length);
  const header=Buffer.from(glb.subarray(0,20)),chunk=Buffer.from(glb.subarray(end,end+8));
  header.writeUInt32LE(28+json.length+n+length,8);
  header.writeUInt32LE(json.length+n,12);
  chunk.writeUInt32LE(length,0);
  return Buffer.concat([header,json,Buffer.alloc(n,32),chunk,...parts]);
}
